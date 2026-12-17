package com.jobfit.backend.dto;

import java.util.List;

public record UserProfileResponse(
        List<String> skills,
        Integer experienceYears,
        String japaneseLevel,
        String preferredLocation,
        Integer minMonthlySalary
) {
}
