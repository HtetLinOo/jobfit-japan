package com.jobfit.backend.dto;

import com.jobfit.backend.entity.AppUser;

public record RegisterResponse(Long id, String name, String email, AppUser.Role role) {
}
