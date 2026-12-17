package com.jobfit.backend;

import com.jobfit.backend.entity.AppUser;
import com.jobfit.backend.repository.AppUserRepository;
import org.junit.jupiter.api.BeforeAll;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.Arguments;
import org.junit.jupiter.params.provider.MethodSource;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.boot.webmvc.test.autoconfigure.MockMvcPrint;
import org.springframework.http.MediaType;
import org.springframework.mock.web.MockHttpSession;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.ResultMatcher;
import org.springframework.test.web.servlet.request.MockHttpServletRequestBuilder;
import org.springframework.transaction.annotation.Transactional;
import tools.jackson.databind.ObjectMapper;
import tools.jackson.databind.node.ArrayNode;
import tools.jackson.databind.node.ObjectNode;

import java.util.Collections;
import java.util.List;
import java.util.UUID;
import java.util.stream.Stream;

import static org.assertj.core.api.Assertions.assertThat;
import static org.hamcrest.Matchers.matchesPattern;
import static org.junit.jupiter.params.provider.Arguments.arguments;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.content;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@SpringBootTest(properties = {
        "spring.datasource.url=jdbc:h2:mem:admin_job_crud;DB_CLOSE_DELAY=-1",
        "spring.jpa.open-in-view=false"
})
@AutoConfigureMockMvc(print = MockMvcPrint.NONE)
class AdminJobCrudTest {

    private static final String JOBS = "/api/admin/jobs";
    private static final String JOB = JOBS + "/{id}";
    private static final String ADMIN = "admin@example.com";
    private static final String USER = "user@example.com";
    private static final String PASSWORD = UUID.randomUUID().toString();
    private static final String NEW_JOB = """
            {"companyName":"テスト株式会社","title":"データ分析担当","location":"札幌市",
             "salary":280000,"requiredExperience":0,"japaneseLevel":"N3","requiredSkills":["SQL","Python"]}
            """;
    private static final String UPDATED_JOB = """
            {"companyName":"テスト技研株式会社","title":"データエンジニア","location":"福岡市",
             "salary":420000,"requiredExperience":3,"japaneseLevel":"N2","requiredSkills":["Spark"]}
            """;

    @Autowired
    private MockMvc mvc;

    @Autowired
    private ObjectMapper json;

    @BeforeAll
    static void createAccounts(@Autowired AppUserRepository users, @Autowired PasswordEncoder encoder) {
        users.saveAll(List.of(
                AppUser.createAdmin("管理者", ADMIN, encoder.encode(PASSWORD)),
                new AppUser("一般ユーザー", USER, encoder.encode(PASSWORD))));
    }

    @Test
    void adminChangesAreVisibleInPublicSearchAndLeaveSampleJobsUntouched() throws Exception {
        var samples = publicJobs();
        assertThat(samples.size()).isEqualTo(3);
        var admin = login(ADMIN);

        var created = mvc.perform(withCsrf(admin, post(JOBS)).contentType(MediaType.APPLICATION_JSON).content(NEW_JOB))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.id").isNumber())
                .andExpect(content().json(NEW_JOB))
                .andReturn().getResponse();
        var job = json.readTree(created.getContentAsByteArray());
        long id = job.get("id").asLong();
        assertThat(publicJobs()).isEqualTo(samples.deepCopy().add(job));

        var updated = mvc.perform(withCsrf(admin, put(JOB, id)).contentType(MediaType.APPLICATION_JSON).content(UPDATED_JOB))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.id").value(id))
                .andExpect(content().json(UPDATED_JOB))
                .andReturn().getResponse();
        var replacement = json.readTree(updated.getContentAsByteArray());
        assertThat(publicJobs()).isEqualTo(samples.deepCopy().add(replacement));

        mvc.perform(withCsrf(admin, delete(JOB, id)))
                .andExpect(status().isNoContent())
                .andExpect(content().string(""));
        assertThat(publicJobs()).isEqualTo(samples);
    }

    @Test
    void guestWithCsrfGetsUnauthorizedForEveryWrite() throws Exception {
        assertWritesRejected(new MockHttpSession(), true, status().isUnauthorized());
    }

    @Test
    void userWithCsrfGetsForbiddenForEveryWrite() throws Exception {
        assertWritesRejected(login(USER), true, status().isForbidden());
    }

    @Test
    void adminWithoutCsrfGetsForbiddenForEveryWrite() throws Exception {
        assertWritesRejected(login(ADMIN), false, status().isForbidden());
    }

    private void assertWritesRejected(MockHttpSession session, boolean includeCsrf, ResultMatcher expected)
            throws Exception {
        var before = publicJobs();
        for (var request : List.of(post(JOBS).content(NEW_JOB), put(JOB, Long.MAX_VALUE).content(UPDATED_JOB),
                delete(JOB, Long.MAX_VALUE))) {
            request.session(session).contentType(MediaType.APPLICATION_JSON);
            if (includeCsrf) {
                withCsrf(session, request);
            }
            mvc.perform(request)
                    .andExpect(expected)
                    .andExpect(content().contentTypeCompatibleWith(MediaType.APPLICATION_JSON))
                    .andExpect(jsonPath("$.message").isNotEmpty());
        }
        assertThat(publicJobs()).isEqualTo(before);
    }

    static Stream<Arguments> invalidFields() {
        return Stream.of(
                arguments("companyName", "  "),
                arguments("title", ""),
                arguments("location", null),
                arguments("salary", null),
                arguments("salary", 0),
                arguments("salary", -1),
                arguments("salary", 250000.5),
                arguments("salary", Long.MAX_VALUE),
                arguments("requiredExperience", null),
                arguments("requiredExperience", -1),
                arguments("requiredExperience", -0.5),
                arguments("japaneseLevel", " "),
                arguments("requiredSkills", null),
                arguments("requiredSkills", List.of()),
                arguments("requiredSkills", Collections.singletonList(null)),
                arguments("requiredSkills", List.of("SQL", "  ")),
                arguments("requiredSkills", List.of("あ".repeat(256)))
        );
    }

    @ParameterizedTest
    @MethodSource("invalidFields")
    @Transactional
    void invalidCreateAndUpdateReturnJapaneseErrors(String field, Object value) throws Exception {
        var admin = login(ADMIN);
        var before = publicJobs();
        var invalid = json.readValue(NEW_JOB, ObjectNode.class);
        invalid.set(field, json.valueToTree(value));
        for (var request : List.of(post(JOBS), put(JOB, Long.MAX_VALUE))) {
            mvc.perform(withCsrf(admin, request).contentType(MediaType.APPLICATION_JSON)
                            .content(json.writeValueAsBytes(invalid)))
                    .andExpect(status().isBadRequest())
                    .andExpect(jsonPath("$.message").value(matchesPattern(".*[ぁ-ん].*")));
        }
        assertThat(publicJobs()).isEqualTo(before);
    }

    @Test
    void missingJobReturnsJapaneseNotFoundForUpdateAndDelete() throws Exception {
        var admin = login(ADMIN);
        for (var request : List.of(put(JOB, Long.MAX_VALUE).content(UPDATED_JOB), delete(JOB, Long.MAX_VALUE))) {
            mvc.perform(withCsrf(admin, request).contentType(MediaType.APPLICATION_JSON))
                    .andExpect(status().isNotFound())
                    .andExpect(jsonPath("$.message").value("指定された求人が見つかりません。"));
        }
    }

    @Test
    void malformedJsonAndInvalidIdReturnJapaneseBadRequest() throws Exception {
        var admin = login(ADMIN);
        for (var request : List.of(post(JOBS).content("{"), delete(JOB, "invalid"))) {
            mvc.perform(withCsrf(admin, request).contentType(MediaType.APPLICATION_JSON))
                    .andExpect(status().isBadRequest())
                    .andExpect(jsonPath("$.message").value("リクエストの形式が正しくありません。"));
        }
    }

    private ArrayNode publicJobs() throws Exception {
        var response = mvc.perform(get("/api/jobs"))
                .andExpect(status().isOk())
                .andReturn().getResponse();
        return json.readValue(response.getContentAsByteArray(), ArrayNode.class);
    }

    private MockHttpSession login(String email) throws Exception {
        var session = new MockHttpSession();
        mvc.perform(withCsrf(session, post("/api/auth/login")).param("email", email).param("password", PASSWORD))
                .andExpect(status().isNoContent());
        return session;
    }

    private MockHttpServletRequestBuilder withCsrf(MockHttpSession session, MockHttpServletRequestBuilder request)
            throws Exception {
        var response = mvc.perform(get("/api/auth/csrf").session(session))
                .andExpect(status().isOk())
                .andReturn().getResponse();
        var csrf = json.readTree(response.getContentAsByteArray());
        return request.session(session).header(csrf.get("headerName").asString(), csrf.get("token").asString());
    }
}
