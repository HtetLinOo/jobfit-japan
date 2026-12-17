package com.jobfit.backend;

import com.jobfit.backend.entity.AppUser;
import com.jobfit.backend.repository.AppUserRepository;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.Arguments;
import org.junit.jupiter.params.provider.MethodSource;
import org.junit.jupiter.params.provider.ValueSource;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.http.MediaType;
import org.springframework.mock.web.MockHttpSession;
import org.springframework.security.crypto.password.Pbkdf2PasswordEncoder;
import org.springframework.test.json.JsonCompareMode;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.ResultActions;
import org.springframework.test.web.servlet.request.MockHttpServletRequestBuilder;
import tools.jackson.databind.ObjectMapper;

import java.util.Map;
import java.util.concurrent.Callable;
import java.util.concurrent.Executors;
import java.util.stream.Stream;

import static org.assertj.core.api.Assertions.assertThat;
import static org.hamcrest.Matchers.matchesPattern;
import static org.junit.jupiter.params.provider.Arguments.arguments;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.content;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@SpringBootTest(properties = "spring.datasource.url=jdbc:h2:mem:registration;DB_CLOSE_DELAY=-1")
@AutoConfigureMockMvc
class AuthControllerTests {

    private static final String REGISTER = "/api/auth/register";
    private static final String EMAIL = "taro@example.com";
    private static final String PASSWORD = "a".repeat(15);
    private static final Pbkdf2PasswordEncoder VERIFIER = new Pbkdf2PasswordEncoder(
            "", 16, 600_000, Pbkdf2PasswordEncoder.SecretKeyFactoryAlgorithm.PBKDF2WithHmacSHA256);

    @Autowired
    private MockMvc mvc;

    @Autowired
    private ObjectMapper json;

    @Autowired
    private AppUserRepository users;

    @AfterEach
    void clearTestUsers() {
        users.deleteAll();
    }

    @Test
    void registersOnlyAsUserAndReturnsOnlyPublicFields() throws Exception {
        var response = postRegistration(Map.of(
                "name", "山田太郎", "email", "  Taro@Example.COM ", "password", PASSWORD, "role", "ADMIN"))
                .andExpect(status().isCreated());

        assertThat(users.count()).isEqualTo(1);
        AppUser user = users.findAll().getFirst();
        assertThat(user.getRole()).isEqualTo(AppUser.Role.USER);
        assertThat(user.getEmail()).isEqualTo(EMAIL);
        response.andExpect(content().json("""
                {"id": %d, "name": "山田太郎", "email": "taro@example.com", "role": "USER"}
                """.formatted(user.getId()), JsonCompareMode.STRICT));
    }

    @Test
    void storesIndependentlySaltedPbkdf2Hashes() throws Exception {
        register("Taro", EMAIL, PASSWORD).andExpect(status().isCreated());
        register("Hana", "hana@example.com", PASSWORD).andExpect(status().isCreated());

        var hashes = users.findAll().stream().map(AppUser::getPasswordHash).toList();
        assertThat(hashes).hasSize(2).doesNotHaveDuplicates().doesNotContain(PASSWORD);
        for (String hash : hashes) {
            assertThat(VERIFIER.matches(PASSWORD, hash)).isTrue();
        }
    }

    @Test
    void acceptsMaximumLengthsAndPreservesPasswordWhitespace() throws Exception {
        String name = "𠮷".repeat(100);
        String password = " " + "あ".repeat(126) + " ";
        register(name, EMAIL, password).andExpect(status().isCreated());
        AppUser user = users.findAll().getFirst();
        assertThat(user.getName()).isEqualTo(name);
        assertThat(VERIFIER.matches(password, user.getPasswordHash())).isTrue();
    }

    @Test
    void rejectsDuplicateEmailAfterNormalization() throws Exception {
        register("Taro", EMAIL, PASSWORD).andExpect(status().isCreated());
        register("Hana", " TARO@EXAMPLE.COM ", PASSWORD)
                .andExpect(status().isConflict())
                .andExpect(content().json("""
                        {"message": "このメールアドレスは既に登録されています。"}
                        """, JsonCompareMode.STRICT));
        assertThat(users.count()).isEqualTo(1);
    }

    @Test
    void concurrentRegistrationsCreateOnlyOneAccount() throws Exception {
        Callable<Integer> request = () -> register("Taro", EMAIL, PASSWORD)
                .andReturn().getResponse().getStatus();
        try (var pool = Executors.newFixedThreadPool(2)) {
            var first = pool.submit(request);
            var second = pool.submit(request);
            assertThat(new int[]{first.get(), second.get()}).containsExactlyInAnyOrder(201, 409);
        }
        assertThat(users.count()).isEqualTo(1);
    }

    static Stream<Arguments> invalidRegistrations() {
        return Stream.of(
                arguments("   ", EMAIL, PASSWORD),
                arguments("山".repeat(101), EMAIL, PASSWORD),
                arguments("Taro", " ", PASSWORD),
                arguments("Taro", "invalid-email", PASSWORD),
                arguments("Taro", EMAIL, " ".repeat(15)),
                arguments("Taro", EMAIL, "a".repeat(14)),
                arguments("Taro", EMAIL, "😀".repeat(8)),
                arguments("Taro", EMAIL, "a".repeat(129))
        );
    }

    @ParameterizedTest(name = "invalid registration {index}")
    @MethodSource("invalidRegistrations")
    void rejectsInvalidFieldsInJapanese(String name, String email, String password) throws Exception {
        register(name, email, password)
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.message").value(matchesPattern(".*[ぁ-ん].*")))
                .andExpect(jsonPath("$.length()").value(1));
        assertThat(users.count()).isZero();
    }

    @ParameterizedTest
    @ValueSource(strings = {"name", "email", "password"})
    void rejectsEachMissingField(String field) throws Exception {
        var body = json.createObjectNode().put("name", "Taro").put("email", EMAIL).put("password", PASSWORD);
        body.remove(field);
        mvc.perform(registrationRequest().content(json.writeValueAsBytes(body)))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.message").value(matchesPattern(".*[ぁ-ん].*")));
        assertThat(users.count()).isZero();
    }

    @ParameterizedTest
    @ValueSource(strings = {"", "{", "{}", "null"})
    void rejectsMissingOrMalformedInputInJapanese(String body) throws Exception {
        mvc.perform(registrationRequest().content(body))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.message").value(matchesPattern(".*[ぁ-ん].*")));
        assertThat(users.count()).isZero();
    }

    @Test
    void jobsRemainPublic() throws Exception {
        mvc.perform(get("/api/jobs"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[0].requiredSkills[0]").value("Java"));
    }

    private ResultActions register(String name, String email, String password) throws Exception {
        return postRegistration(Map.of("name", name, "email", email, "password", password));
    }

    private ResultActions postRegistration(Map<String, String> body) throws Exception {
        return mvc.perform(registrationRequest().content(json.writeValueAsBytes(body)));
    }

    private MockHttpServletRequestBuilder registrationRequest() throws Exception {
        var session = new MockHttpSession();
        var response = mvc.perform(get("/api/auth/csrf").session(session))
                .andExpect(status().isOk())
                .andReturn().getResponse();
        var csrf = json.readTree(response.getContentAsByteArray());
        return post(REGISTER).session(session).contentType(MediaType.APPLICATION_JSON)
                .header(csrf.get("headerName").asString(), csrf.get("token").asString());
    }
}
