package com.jobfit.backend.entity;

import jakarta.persistence.CollectionTable;
import jakarta.persistence.Column;
import jakarta.persistence.ElementCollection;
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.OrderColumn;
import jakarta.persistence.Table;

import java.util.ArrayList;
import java.util.List;

@Entity
@Table(name = "jobs")
public class Job {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    private String companyName;
    private String title;
    private String location;
    private Integer salary;
    private Integer requiredExperience;
    private String japaneseLevel;

    @ElementCollection
    @CollectionTable(name = "job_skills", joinColumns = @JoinColumn(name = "job_id"))
    @OrderColumn(name = "skill_order")
    @Column(name = "skill")
    private List<String> requiredSkills = new ArrayList<>();

    public Job() {
    }

    public Job(String companyName, String title, String location, Integer salary,
               Integer requiredExperience, String japaneseLevel, List<String> requiredSkills) {
        this.companyName = companyName;
        this.title = title;
        this.location = location;
        this.salary = salary;
        this.requiredExperience = requiredExperience;
        this.japaneseLevel = japaneseLevel;
        setRequiredSkills(requiredSkills);
    }

    public Long getId() {
        return id;
    }

    public void setId(Long id) {
        this.id = id;
    }

    public String getCompanyName() {
        return companyName;
    }

    public void setCompanyName(String companyName) {
        this.companyName = companyName;
    }

    public String getTitle() {
        return title;
    }

    public void setTitle(String title) {
        this.title = title;
    }

    public String getLocation() {
        return location;
    }

    public void setLocation(String location) {
        this.location = location;
    }

    public Integer getSalary() {
        return salary;
    }

    public void setSalary(Integer salary) {
        this.salary = salary;
    }

    public Integer getRequiredExperience() {
        return requiredExperience;
    }

    public void setRequiredExperience(Integer requiredExperience) {
        this.requiredExperience = requiredExperience;
    }

    public String getJapaneseLevel() {
        return japaneseLevel;
    }

    public void setJapaneseLevel(String japaneseLevel) {
        this.japaneseLevel = japaneseLevel;
    }

    public List<String> getRequiredSkills() {
        return requiredSkills;
    }

    public void setRequiredSkills(List<String> requiredSkills) {
        if (this.requiredSkills == requiredSkills) {
            return;
        }
        this.requiredSkills.clear();
        if (requiredSkills != null) {
            this.requiredSkills.addAll(requiredSkills);
        }
    }
}
