package com.jobfit.backend;

import com.jobfit.backend.config.AdminInitializer;
import com.jobfit.backend.entity.AppUser;
import com.jobfit.backend.repository.AppUserRepository;
import com.jobfit.backend.repository.JobRepository;
import jakarta.validation.Validator;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.boot.webmvc.test.autoconfigure.MockMvcPrint;
import org.springframework.http.MediaType;
import org.springframework.mock.env.MockEnvironment;
import org.springframework.mock.web.MockHttpSession;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.context.DynamicPropertyRegistry;
import org.springframework.test.context.DynamicPropertySource;
import org.springframework.test.json.JsonCompareMode;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.request.MockHttpServletRequestBuilder;
import org.springframework.transaction.annotation.Transactional;
import tools.jackson.databind.ObjectMapper;

import java.util.Map;
import java.util.UUID;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.content;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@SpringBootTest(properties = "spring.datasource.url=jdbc:h2:mem:admin_tests;DB_CLOSE_DELAY=-1")
@ActiveProfiles("local-admin")
@AutoConfigureMockMvc(print = MockMvcPrint.NONE)
class AdminAccessTests {

    private static final String ADMIN_EMAIL = "admin@example.com";
    private static final String ADMIN_PASSWORD = " " + UUID.randomUUID() + "${user.name} ";
    private static final String ADMIN_JOBS = "/api/admin/jobs";

    @DynamicPropertySource
    static void adminCredentials(DynamicPropertyRegistry properties) {
        properties.add("JOBFIT_ADMIN_EMAIL", () -> "  Admin@Example.COM ");
        properties.add("JOBFIT_ADMIN_PASSWORD", () -> ADMIN_PASSWORD);
    }

    @Autowired
    private MockMvc mvc;

    @Autowired
    private ObjectMapper json;

    @Autowired
    private AdminInitializer initializer;

    @Autowired
    private AppUserRepository users;

    @Autowired
    private JobRepository jobs;

    @Test
    void guestGetsJsonUnauthorized() throws Exception {
        mvc.perform(get(ADMIN_JOBS))
                .andExpect(status().isUnauthorized())
                .andExpect(content().contentTypeCompatibleWith(MediaType.APPLICATION_JSON))
                .andExpect(jsonPath("$.message").isNotEmpty());
    }

    @Test
    @Transactional
    void registrationCannotGrantAdminAccess() throws Exception {
        String email = "user@example.com";
        String password = UUID.randomUUID().toString();
        var session = new MockHttpSession();
        mvc.perform(postWithCsrf("/api/auth/register", session).contentType(MediaType.APPLICATION_JSON)
                        .content(json.writeValueAsBytes(Map.of("name", "山田", "email", email,
                                "password", password, "role", "ADMIN"))))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.role").value("USER"));

        login(session, email, password);
        mvc.perform(get(ADMIN_JOBS).session(session))
                .andExpect(status().isForbidden())
                .andExpect(content().contentTypeCompatibleWith(MediaType.APPLICATION_JSON))
                .andExpect(jsonPath("$.message").isNotEmpty());
    }

    @Test
    void initializedAdminCanReadAllJobsAndPublicJobsRemainAccessible() throws Exception {
        var publicJobs = mvc.perform(get("/api/jobs"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.length()").value(Math.toIntExact(jobs.count())))
                .andExpect(jsonPath("$[0].requiredSkills").isArray())
                .andReturn().getResponse().getContentAsString();

        var session = new MockHttpSession();
        login(session, ADMIN_EMAIL, ADMIN_PASSWORD);
        mvc.perform(get(ADMIN_JOBS).session(session))
                .andExpect(status().isOk())
                .andExpect(content().json(publicJobs, JsonCompareMode.STRICT));
    }

    @Test
    void rerunningInitializerPreservesTheOriginalAdmin() {
        var admin = users.findByEmail(ADMIN_EMAIL).orElseThrow();
        assertThat(admin.getName()).isEqualTo("管理者");
        assertThat(admin.getRole()).isEqualTo(AppUser.Role.ADMIN);

        initializer.run();

        assertThat(users.count()).isOne();
        var unchanged = users.findByEmail(ADMIN_EMAIL).orElseThrow();
        assertThat(unchanged.getId()).isEqualTo(admin.getId());
        assertThat(unchanged.getPasswordHash()).isEqualTo(admin.getPasswordHash());
    }

    @Test
    @Transactional
    void existingUserIsNeverPromotedOrOverwritten(@Autowired PasswordEncoder encoder) {
        users.deleteAllInBatch();
        String hash = encoder.encode(UUID.randomUUID().toString());
        var user = users.saveAndFlush(new AppUser("山田", ADMIN_EMAIL, hash));

        initializer.run();

        assertThat(users.count()).isOne();
        var unchanged = users.findByEmail(ADMIN_EMAIL).orElseThrow();
        assertThat(unchanged.getId()).isEqualTo(user.getId());
        assertThat(unchanged.getName()).isEqualTo("山田");
        assertThat(unchanged.getRole()).isEqualTo(AppUser.Role.USER);
        assertThat(unchanged.getPasswordHash()).isEqualTo(hash);
    }

    @Test
    void invalidSettingsFailWithoutExposingThePassword(@Autowired Validator validator,
                                                         @Autowired PasswordEncoder encoder) {
        var env = new MockEnvironment();
        var runner = new AdminInitializer(env, validator, users, encoder);
        assertThatThrownBy(runner::run).isInstanceOf(IllegalStateException.class);

        env.setProperty("JOBFIT_ADMIN_PASSWORD", ADMIN_PASSWORD);
        env.setProperty("JOBFIT_ADMIN_EMAIL", "invalid-email");
        assertThatThrownBy(runner::run).isInstanceOf(IllegalStateException.class)
                .hasMessageNotContaining(ADMIN_PASSWORD);

        String tooShort = UUID.randomUUID().toString().substring(0, 14);
        env.setProperty("JOBFIT_ADMIN_EMAIL", "new@example.com");
        env.setProperty("JOBFIT_ADMIN_PASSWORD", tooShort);
        assertThatThrownBy(runner::run).isInstanceOf(IllegalStateException.class)
                .hasMessageNotContaining(tooShort);
        assertThat(users.count()).isOne();
    }

    private void login(MockHttpSession session, String email, String password) throws Exception {
        mvc.perform(postWithCsrf("/api/auth/login", session)
                        .param("email", email).param("password", password))
                .andExpect(status().isNoContent());
    }

    private MockHttpServletRequestBuilder postWithCsrf(String path, MockHttpSession session) throws Exception {
        var response = mvc.perform(get("/api/auth/csrf").session(session))
                .andExpect(status().isOk())
                .andReturn().getResponse();
        var csrf = json.readTree(response.getContentAsByteArray());
        return post(path).session(session).header(csrf.get("headerName").asString(), csrf.get("token").asString());
    }
}
