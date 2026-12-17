package com.jobfit.backend.dto;

import java.util.List;

/** A job posting with monthly salary in yen and required experience in years. */
public record JobResponse(
        Long id,
        String companyName,
        String title,
        String location,
        Integer salary,
        Integer requiredExperience,
        String japaneseLevel,
        List<String> requiredSkills
) {
}
