package com.jobfit.backend.config;

import com.jobfit.backend.dto.RegisterRequest;
import com.jobfit.backend.entity.AppUser;
import com.jobfit.backend.repository.AppUserRepository;
import jakarta.validation.Validator;
import org.springframework.boot.CommandLineRunner;
import org.springframework.context.annotation.Profile;
import org.springframework.core.env.ConfigurableEnvironment;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;

@Component
@Profile("local-admin")
public class AdminInitializer implements CommandLineRunner {

    private final ConfigurableEnvironment environment;
    private final Validator validator;
    private final AppUserRepository users;
    private final PasswordEncoder passwordEncoder;

    public AdminInitializer(ConfigurableEnvironment environment, Validator validator, AppUserRepository users,
                            PasswordEncoder passwordEncoder) {
        this.environment = environment;
        this.validator = validator;
        this.users = users;
        this.passwordEncoder = passwordEncoder;
    }

    @Override
    public void run(String... args) {
        var request = new RegisterRequest("管理者", rawProperty("JOBFIT_ADMIN_EMAIL"),
                rawProperty("JOBFIT_ADMIN_PASSWORD"));
        var violations = validator.validate(request);
        if (!violations.isEmpty()) {
            throw new IllegalStateException("Check JOBFIT_ADMIN_EMAIL and JOBFIT_ADMIN_PASSWORD. "
                    + violations.iterator().next().getMessage());
        }

        if (users.existsByEmail(request.email())) {
            return;
        }

        String hash = passwordEncoder.encode(request.password());
        try {
            users.saveAndFlush(AppUser.createAdmin(request.name(), request.email(), hash));
        } catch (DataIntegrityViolationException ex) {
            // A concurrent registration may have claimed the email. Leave that account untouched.
            if (!users.existsByEmail(request.email())) {
                throw ex;
            }
        }
    }

    // Keep ${...} literal in credentials and out of Spring's placeholder resolution errors.
    private String rawProperty(String key) {
        for (var source : environment.getPropertySources()) {
            if (source.getProperty(key) instanceof String value) {
                return value;
            }
        }
        return null;
    }
}
