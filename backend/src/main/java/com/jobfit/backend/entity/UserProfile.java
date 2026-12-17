package com.jobfit.backend.entity;

import jakarta.persistence.CollectionTable;
import jakarta.persistence.Column;
import jakarta.persistence.ElementCollection;
import jakarta.persistence.Entity;
import jakarta.persistence.FetchType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.MapsId;
import jakarta.persistence.OneToOne;
import jakarta.persistence.OrderColumn;
import jakarta.persistence.Table;

import java.util.ArrayList;
import java.util.List;
import java.util.TreeSet;

@Entity
@Table(name = "user_profiles")
public class UserProfile {

    @Id
    @Column(name = "user_id")
    private Long userId;

    @MapsId
    @OneToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "user_id")
    private AppUser user;

    @ElementCollection
    @CollectionTable(name = "user_profile_skills", joinColumns = @JoinColumn(name = "user_id"))
    @OrderColumn(name = "skill_order")
    @Column(name = "skill", nullable = false)
    private List<String> skills = new ArrayList<>();

    @Column(nullable = false)
    private Integer experienceYears;

    @Column(nullable = false, length = 2)
    private String japaneseLevel;

    private String preferredLocation;
    private Integer minMonthlySalary;

    protected UserProfile() {
    }

    public UserProfile(AppUser user) {
        this.user = user;
    }

    public void update(List<String> skills, Integer experienceYears, String japaneseLevel,
                       String preferredLocation, Integer minMonthlySalary) {
        this.skills.clear();
        var seen = new TreeSet<>(String.CASE_INSENSITIVE_ORDER);
        for (String skill : skills) {
            String trimmed = skill.strip();
            if (seen.add(trimmed)) {
                this.skills.add(trimmed);
            }
        }
        this.experienceYears = experienceYears;
        this.japaneseLevel = japaneseLevel;
        this.preferredLocation = preferredLocation == null || preferredLocation.isBlank()
                ? null : preferredLocation.strip();
        this.minMonthlySalary = minMonthlySalary;
    }

    public List<String> getSkills() {
        return List.copyOf(skills);
    }

    public Integer getExperienceYears() {
        return experienceYears;
    }

    public String getJapaneseLevel() {
        return japaneseLevel;
    }

    public String getPreferredLocation() {
        return preferredLocation;
    }

    public Integer getMinMonthlySalary() {
        return minMonthlySalary;
    }
}
