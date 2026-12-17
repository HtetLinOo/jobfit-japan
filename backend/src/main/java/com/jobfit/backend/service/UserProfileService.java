package com.jobfit.backend.service;

import com.jobfit.backend.dto.UserProfileRequest;
import com.jobfit.backend.dto.UserProfileResponse;
import com.jobfit.backend.entity.UserProfile;
import com.jobfit.backend.repository.AppUserRepository;
import com.jobfit.backend.repository.UserProfileRepository;
import org.springframework.security.core.userdetails.UsernameNotFoundException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.Optional;

@Service
public class UserProfileService {

    private final AppUserRepository users;
    private final UserProfileRepository profiles;

    public UserProfileService(AppUserRepository users, UserProfileRepository profiles) {
        this.users = users;
        this.profiles = profiles;
    }

    @Transactional(readOnly = true)
    public Optional<UserProfileResponse> getProfile(String email) {
        return profiles.findByUserEmail(email).map(UserProfileService::toResponse);
    }

    @Transactional
    public SaveResult saveProfile(String email, UserProfileRequest request) {
        // Lock the owner because concurrent first writes have no profile row to lock yet.
        var user = users.findForUpdateByEmail(email)
                .orElseThrow(() -> new UsernameNotFoundException("ユーザーが見つかりません。"));
        var existing = profiles.findById(user.getId());
        var profile = existing.orElseGet(() -> new UserProfile(user));
        profile.update(request.skills(), request.experienceYears(), request.japaneseLevel(),
                request.preferredLocation(), request.minMonthlySalary());
        if (existing.isEmpty()) {
            profiles.save(profile);
        }
        return new SaveResult(toResponse(profile), existing.isEmpty());
    }

    private static UserProfileResponse toResponse(UserProfile profile) {
        return new UserProfileResponse(profile.getSkills(), profile.getExperienceYears(),
                profile.getJapaneseLevel(), profile.getPreferredLocation(), profile.getMinMonthlySalary());
    }

    public record SaveResult(UserProfileResponse profile, boolean created) {
    }
}
