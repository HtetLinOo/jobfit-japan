package com.jobfit.backend;

import com.jobfit.backend.entity.AppUser;
import com.jobfit.backend.repository.AppUserRepository;
import com.jobfit.backend.repository.UserProfileRepository;
import org.junit.jupiter.api.AfterEach;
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
import org.springframework.test.json.JsonCompareMode;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.ResultActions;
import org.springframework.test.web.servlet.request.MockHttpServletRequestBuilder;
import tools.jackson.databind.ObjectMapper;
import tools.jackson.databind.node.ObjectNode;

import java.util.Collections;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import java.util.concurrent.Executors;
import java.util.stream.Stream;

import static org.assertj.core.api.Assertions.assertThat;
import static org.hamcrest.Matchers.matchesPattern;
import static org.junit.jupiter.params.provider.Arguments.arguments;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.content;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@SpringBootTest(properties = {
        "spring.datasource.url=jdbc:h2:mem:user_profile_api;DB_CLOSE_DELAY=-1",
        "spring.jpa.open-in-view=false"
})
@AutoConfigureMockMvc(print = MockMvcPrint.NONE)
class UserProfileApiTest {

    private static final String PROFILE = "/api/profile";
    private static final String FIRST = "first@example.com";
    private static final String SECOND = "second@example.com";
    private static final String ADMIN = "admin@example.com";
    private static final String PASSWORD = UUID.randomUUID().toString();
    private static final String FULL = """
            {"skills":["SQL","Java"],"experienceYears":3,"japaneseLevel":"N2",
             "preferredLocation":"東京都","minMonthlySalary":350000}
            """;
    private static final String BASIC = """
            {"skills":["Python"],"experienceYears":0,"japaneseLevel":"N5"}
            """;
    private static final String BASIC_RESPONSE = """
            {"skills":["Python"],"experienceYears":0,"japaneseLevel":"N5",
             "preferredLocation":null,"minMonthlySalary":null}
            """;

    @Autowired
    private MockMvc mvc;

    @Autowired
    private ObjectMapper json;

    @Autowired
    private UserProfileRepository profiles;

    @BeforeAll
    static void createAccounts(@Autowired AppUserRepository users, @Autowired PasswordEncoder encoder) {
        users.saveAll(List.of(
                new AppUser("山田", FIRST, encoder.encode(PASSWORD)),
                new AppUser("田中", SECOND, encoder.encode(PASSWORD)),
                AppUser.createAdmin("管理者", ADMIN, encoder.encode(PASSWORD))));
    }

    @AfterEach
    void clearProfiles() {
        profiles.deleteAll();
    }

    @Test
    void signupAndReadingAnAbsentProfileDoNotCreateOne() throws Exception {
        String email = "new@example.com";
        var registration = Map.of("name", "佐藤", "email", email, "password", PASSWORD);
        mvc.perform(withCsrf(new MockHttpSession(), post("/api/auth/register"))
                        .contentType(MediaType.APPLICATION_JSON).content(json.writeValueAsBytes(registration)))
                .andExpect(status().isCreated());
        assertThat(profiles.count()).isZero();

        mvc.perform(get(PROFILE).session(login(email)))
                .andExpect(status().isNoContent())
                .andExpect(content().string(""));
        assertThat(profiles.count()).isZero();
    }

    @Test
    void createReadAndReplacePreserveOnlyTheFiveProfileFields() throws Exception {
        var session = login(FIRST);
        save(session, """
                {"skills":[" SQL ","Java","sql","JAVA"," java "],"experienceYears":3,"japaneseLevel":"N2",
                 "preferredLocation":" 東京都 ","minMonthlySalary":350000}
                """)
                .andExpect(status().isCreated())
                .andExpect(content().json(FULL, JsonCompareMode.STRICT));
        expectProfile(session, FULL);

        save(session, BASIC).andExpect(status().isOk())
                .andExpect(content().json(BASIC_RESPONSE, JsonCompareMode.STRICT));
        expectProfile(session, BASIC_RESPONSE);
        assertThat(profiles.count()).isOne();
    }

    @Test
    void usersCannotSelectOrChangeAnotherOwnersProfile(@Autowired AppUserRepository users) throws Exception {
        var first = login(FIRST);
        var second = login(SECOND);
        var firstId = users.findByEmail(FIRST).orElseThrow().getId();
        save(first, FULL).andExpect(status().isCreated());
        mvc.perform(get(PROFILE).session(second).param("userId", firstId.toString()))
                .andExpect(status().isNoContent());

        var withOwner = json.readValue(BASIC, ObjectNode.class).put("userId", firstId);
        save(second, json.writeValueAsString(withOwner))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.message").value(matchesPattern(".*[ぁ-ん].*")));
        save(second, BASIC).andExpect(status().isCreated());
        expectProfile(first, FULL);
        expectProfile(second, BASIC_RESPONSE);

        save(second, """
                {"skills":[],"experienceYears":1,"japaneseLevel":"N1","minMonthlySalary":1}
                """).andExpect(status().isOk());
        expectProfile(first, FULL);
        expectProfile(second, """
                {"skills":[],"experienceYears":1,"japaneseLevel":"N1","preferredLocation":null,"minMonthlySalary":1}
                """);
        assertThat(profiles.count()).isEqualTo(2);
    }

    @Test
    void concurrentFirstWritesCreateOnlyOneProfile() throws Exception {
        var first = login(FIRST);
        var second = login(FIRST);
        try (var pool = Executors.newFixedThreadPool(2)) {
            var a = pool.submit(() -> save(first, FULL).andReturn().getResponse().getStatus());
            var b = pool.submit(() -> save(second, BASIC).andReturn().getResponse().getStatus());
            assertThat(new int[]{a.get(), b.get()}).containsExactlyInAnyOrder(201, 200);
            expectProfile(first, a.get() == 200 ? FULL : BASIC_RESPONSE);
        }
        assertThat(profiles.count()).isOne();
    }

    @Test
    void guestsAndAdminsCannotReadOrWriteProfiles() throws Exception {
        var guest = new MockHttpSession();
        var admin = login(ADMIN);
        mvc.perform(get(PROFILE).session(guest)).andExpect(status().isUnauthorized());
        save(guest, FULL).andExpect(status().isUnauthorized());
        mvc.perform(get(PROFILE).session(admin)).andExpect(status().isForbidden());
        save(admin, FULL).andExpect(status().isForbidden());
        assertThat(profiles.count()).isZero();
    }

    @Test
    void csrfAndValidationFailuresLeaveExistingDataUnchanged() throws Exception {
        var session = login(FIRST);
        save(session, FULL).andExpect(status().isCreated());
        mvc.perform(put(PROFILE).session(session).contentType(MediaType.APPLICATION_JSON).content(BASIC))
                .andExpect(status().isForbidden());
        save(session, "{}").andExpect(status().isBadRequest());
        save(session, "{").andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.message").value("リクエストの形式が正しくありません。"));
        expectProfile(session, FULL);
    }

    static Stream<Arguments> invalidFields() {
        return Stream.of(
                arguments("skills", null),
                arguments("skills", List.of("Java", "  ")),
                arguments("skills", Collections.singletonList(null)),
                arguments("skills", List.of("a".repeat(256))),
                arguments("experienceYears", null),
                arguments("experienceYears", -1),
                arguments("experienceYears", -0.5),
                arguments("japaneseLevel", null),
                arguments("japaneseLevel", "N0"),
                arguments("japaneseLevel", "N6"),
                arguments("japaneseLevel", "n3"),
                arguments("preferredLocation", "東".repeat(256)),
                arguments("minMonthlySalary", 0),
                arguments("minMonthlySalary", -1),
                arguments("minMonthlySalary", 1.5),
                arguments("minMonthlySalary", Long.MAX_VALUE)
        );
    }

    @ParameterizedTest
    @MethodSource("invalidFields")
    void rejectsInvalidValuesInJapanese(String field, Object value) throws Exception {
        var invalid = json.readValue(FULL, ObjectNode.class);
        invalid.set(field, json.valueToTree(value));
        save(login(FIRST), json.writeValueAsString(invalid))
                .andExpect(status().isBadRequest())
                .andExpect(content().contentTypeCompatibleWith(MediaType.APPLICATION_JSON))
                .andExpect(jsonPath("$.message").value(matchesPattern(".*[ぁ-ん].*")));
        assertThat(profiles.count()).isZero();
    }

    private void expectProfile(MockHttpSession session, String expected) throws Exception {
        mvc.perform(get(PROFILE).session(session))
                .andExpect(status().isOk())
                .andExpect(content().json(expected, JsonCompareMode.STRICT));
    }

    private ResultActions save(MockHttpSession session, String body) throws Exception {
        return mvc.perform(withCsrf(session, put(PROFILE)).contentType(MediaType.APPLICATION_JSON).content(body));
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
