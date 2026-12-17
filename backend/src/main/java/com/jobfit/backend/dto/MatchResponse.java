package com.jobfit.backend.dto;

import java.util.List;

public record MatchResponse(
        Long jobId,
        int score,
        List<String> matchedSkills,
        List<String> missingSkills,
        Breakdown breakdown
) {
    /** Raw points before normalization. A null preference is excluded from possiblePoints. */
    public record Breakdown(
            double skills,
            int experience,
            int japanese,
            Integer location,
            Integer salary,
            int possiblePoints
    ) {
    }
}
