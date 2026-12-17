package com.jobfit.backend.service;

import com.jobfit.backend.dto.JobResponse;
import com.jobfit.backend.dto.MatchResponse;
import com.jobfit.backend.dto.UserProfileResponse;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.ArrayList;
import java.util.Comparator;
import java.util.List;
import java.util.Optional;
import java.util.Set;
import java.util.TreeSet;

@Service
public class MatchingService {

    private static final int SKILLS = 45;
    private static final int EXPERIENCE = 20;
    private static final int JAPANESE = 15;
    private static final int LOCATION = 10;
    private static final int SALARY = 10;
    private static final List<String> LEVELS = List.of("N5", "N4", "N3", "N2", "N1");

    private final UserProfileService profileService;
    private final JobService jobService;

    public MatchingService(UserProfileService profileService, JobService jobService) {
        this.profileService = profileService;
        this.jobService = jobService;
    }

    @Transactional(readOnly = true)
    public Optional<List<MatchResponse>> getMatches(String email) {
        return profileService.getProfile(email).map(profile -> {
            var skills = new TreeSet<>(String.CASE_INSENSITIVE_ORDER);
            skills.addAll(profile.skills());
            return jobService.getAllJobs().stream()
                    .map(job -> match(profile, skills, job))
                    .sorted(Comparator.comparingInt(MatchResponse::score).reversed())
                    .toList();
        });
    }

    private static MatchResponse match(UserProfileResponse profile, Set<String> skills, JobResponse job) {
        var matched = new ArrayList<String>();
        var missing = new ArrayList<String>();
        for (String required : job.requiredSkills()) {
            if (skills.contains(required.strip())) {
                matched.add(required);
            } else {
                missing.add(required);
            }
        }

        double skillPoints = job.requiredSkills().isEmpty() ? 0
                : (double) SKILLS * matched.size() / job.requiredSkills().size();
        int experience = profile.experienceYears() >= job.requiredExperience() ? EXPERIENCE : 0;
        int requiredLevel = LEVELS.indexOf(job.japaneseLevel().strip());
        int japanese = requiredLevel >= 0 && LEVELS.indexOf(profile.japaneseLevel()) >= requiredLevel
                ? JAPANESE : 0;

        int possible = SKILLS + EXPERIENCE + JAPANESE;
        double earned = skillPoints + experience + japanese;
        Integer location = null;
        if (profile.preferredLocation() != null) {
            location = job.location().strip().startsWith(profile.preferredLocation()) ? LOCATION : 0;
            possible += LOCATION;
            earned += location;
        }
        Integer salary = null;
        if (profile.minMonthlySalary() != null) {
            salary = job.salary() >= profile.minMonthlySalary() ? SALARY : 0;
            possible += SALARY;
            earned += salary;
        }

        int score = (int) Math.round(earned * 100 / possible);
        var breakdown = new MatchResponse.Breakdown(skillPoints, experience, japanese, location, salary, possible);
        return new MatchResponse(job.id(), score, matched, missing, breakdown);
    }
}
