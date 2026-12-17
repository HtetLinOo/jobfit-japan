package com.jobfit.backend.service;

import com.jobfit.backend.dto.RegisterRequest;
import com.jobfit.backend.dto.RegisterResponse;
import com.jobfit.backend.entity.AppUser;
import com.jobfit.backend.repository.AppUserRepository;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;

import java.util.Optional;

@Service
public class AuthService {

    private final AppUserRepository userRepository;
    private final PasswordEncoder passwordEncoder;

    public AuthService(AppUserRepository userRepository, PasswordEncoder passwordEncoder) {
        this.userRepository = userRepository;
        this.passwordEncoder = passwordEncoder;
    }

    public RegisterResponse register(RegisterRequest request) {
        String email = request.email();
        if (userRepository.existsByEmail(email)) {
            throw new DuplicateEmailException();
        }

        String passwordHash = passwordEncoder.encode(request.password());
        AppUser user = new AppUser(request.name().strip(), email, passwordHash);
        try {
            AppUser saved = userRepository.saveAndFlush(user);
            return toResponse(saved);
        } catch (DataIntegrityViolationException ex) {
            // Another request may have registered this email after the initial check.
            if (userRepository.existsByEmail(email)) {
                throw new DuplicateEmailException();
            }
            throw ex;
        }
    }

    public Optional<RegisterResponse> currentUser(String email) {
        return userRepository.findByEmail(email).map(AuthService::toResponse);
    }

    private static RegisterResponse toResponse(AppUser user) {
        return new RegisterResponse(user.getId(), user.getName(), user.getEmail(), user.getRole());
    }

    public static class DuplicateEmailException extends RuntimeException {
    }
}
