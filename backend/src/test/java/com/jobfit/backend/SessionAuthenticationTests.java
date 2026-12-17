package com.jobfit.backend;

import com.jobfit.backend.entity.AppUser;
import com.jobfit.backend.repository.AppUserRepository;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.EnumSource;
import org.junit.jupiter.params.provider.ValueSource;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.test.web.server.LocalServerPort;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.security.core.GrantedAuthority;
import org.springframework.security.core.userdetails.UserDetailsService;
import tools.jackson.databind.ObjectMapper;
import tools.jackson.databind.node.ObjectNode;

import java.net.CookieManager;
import java.net.URI;
import java.net.URLEncoder;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.nio.charset.StandardCharsets;
import java.time.Duration;
import java.util.List;
import java.util.Map;

import static org.assertj.core.api.Assertions.assertThat;

@SpringBootTest(webEnvironment = SpringBootTest.WebEnvironment.RANDOM_PORT, properties = {
        "server.address=127.0.0.1",
        "spring.datasource.url=jdbc:h2:mem:session_tests;DB_CLOSE_DELAY=-1"
})
class SessionAuthenticationTests {

    private static final String EMAIL = "taro@example.com";
    private static final String PASSWORD = " セッション用のテスト + password& ";

    private final CookieManager cookies = new CookieManager();
    private final HttpClient client = HttpClient.newBuilder().cookieHandler(cookies)
            .followRedirects(HttpClient.Redirect.NEVER).build();

    @LocalServerPort
    private int port;

    @Autowired
    private ObjectMapper json;

    @Autowired
    private AppUserRepository users;

    @Autowired
    private UserDetailsService userDetails;

    @Autowired
    private JdbcTemplate jdbc;

    @AfterEach
    void cleanUp() {
        client.close();
        users.deleteAll();
    }

    @ParameterizedTest
    @EnumSource(AppUser.Role.class)
    void sessionCarriesTheRegisteredIdentityUntilLogout(AppUser.Role role) throws Exception {
        assertThat(users.count()).isZero();
        var registered = register();
        assertThat(send(request("me")).statusCode()).isEqualTo(401);
        if (role == AppUser.Role.ADMIN) {
            // Only the isolated test database has an administrator.
            jdbc.update("update app_users set role = 'ADMIN' where email = ?", EMAIL);
        }
        assertThat(userDetails.loadUserByUsername(EMAIL).getAuthorities())
                .extracting(GrantedAuthority::getAuthority).contains("ROLE_" + role);

        var beforeLogin = csrf();
        String anonymousSession = sessionId();
        var login = login(beforeLogin, " Taro@Example.COM ", PASSWORD);
        assertThat(login.statusCode()).isEqualTo(204);
        assertThat(login.body()).isEmpty();
        String authenticatedSession = sessionId();
        assertThat(authenticatedSession).isNotEqualTo(anonymousSession);

        var me = send(request("me"));
        assertThat(me.statusCode()).isEqualTo(200);
        registered.put("role", role.name());
        assertThat(json.readTree(me.body())).isEqualTo(registered);

        // Login rotates the CSRF token. A stale token must not log the user out.
        assertThat(send(post("logout", beforeLogin, "")).statusCode()).isEqualTo(403);
        assertThat(send(request("me")).statusCode()).isEqualTo(200);
        assertThat(send(post("logout", csrf(), "")).statusCode()).isEqualTo(204);
        assertThat(send(request("me")).statusCode()).isEqualTo(401);
        assertThat(send(request("me").header("Cookie", "JSESSIONID=" + authenticatedSession))
                .statusCode()).isEqualTo(401);
    }

    @Test
    void invalidCredentialsReturnTheSameJapaneseErrorWithoutAuthenticating() throws Exception {
        register();
        var wrongPassword = login(csrf(), EMAIL, "incorrect password");
        var unknownUser = login(csrf(), "unknown@example.com", PASSWORD);
        for (var result : List.of(wrongPassword, unknownUser)) {
            assertThat(result.statusCode()).isEqualTo(401);
            assertThat(result.headers().firstValue("Content-Type").orElseThrow()).startsWith("application/json");
            assertThat(json.readTree(result.body())).isEqualTo(json.readTree("""
                    {"message":"メールアドレスまたはパスワードが正しくありません。"}
                    """));
        }
        assertThat(send(request("me").header("Accept", "text/html")).statusCode()).isEqualTo(401);
    }

    @ParameterizedTest
    @ValueSource(strings = {"register", "login", "logout"})
    void postRequiresCsrfEvenWhenAnonymous(String path) throws Exception {
        var result = send(request(path).POST(HttpRequest.BodyPublishers.noBody()));
        assertThat(result.statusCode()).isEqualTo(403);
        assertThat(users.count()).isZero();
    }

    private ObjectNode register() throws Exception {
        var body = json.writeValueAsString(Map.of("name", "山田太郎", "email", EMAIL, "password", PASSWORD));
        var response = send(post("register", csrf(), body).header("Content-Type", "application/json"));
        assertThat(response.statusCode()).isEqualTo(201);
        var user = json.readValue(response.body(), ObjectNode.class);
        assertThat(user.size()).isEqualTo(4);
        assertThat(user.get("role").asString()).isEqualTo("USER");
        return user;
    }

    private HttpResponse<String> login(Csrf token, String email, String password) throws Exception {
        String form = "email=" + URLEncoder.encode(email, StandardCharsets.UTF_8)
                + "&password=" + URLEncoder.encode(password, StandardCharsets.UTF_8);
        return send(post("login", token, form).header("Content-Type", "application/x-www-form-urlencoded"));
    }

    private record Csrf(String headerName, String token) {
    }

    private Csrf csrf() throws Exception {
        var response = send(request("csrf"));
        assertThat(response.statusCode()).isEqualTo(200);
        var csrf = json.readValue(response.body(), Csrf.class);
        assertThat(csrf.headerName()).isNotBlank();
        assertThat(csrf.token()).isNotBlank();
        return csrf;
    }

    private String sessionId() {
        var cookie = cookies.getCookieStore().getCookies().stream()
                .filter(c -> c.getName().equals("JSESSIONID")).findFirst().orElseThrow();
        assertThat(cookie.isHttpOnly()).isTrue();
        return cookie.getValue();
    }

    private HttpRequest.Builder request(String path) {
        return HttpRequest.newBuilder(URI.create("http://127.0.0.1:" + port + "/api/auth/" + path))
                .timeout(Duration.ofSeconds(15));
    }

    private HttpRequest.Builder post(String path, Csrf csrf, String body) {
        return request(path).header(csrf.headerName(), csrf.token()).POST(HttpRequest.BodyPublishers.ofString(body));
    }

    private HttpResponse<String> send(HttpRequest.Builder request) throws Exception {
        var response = client.send(request.build(), HttpResponse.BodyHandlers.ofString());
        assertThat(response.headers().firstValue("Location")).isEmpty();
        return response;
    }
}
