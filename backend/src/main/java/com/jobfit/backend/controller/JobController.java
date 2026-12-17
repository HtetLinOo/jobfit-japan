package com.jobfit.backend.controller;

import com.jobfit.backend.dto.JobResponse;
import com.jobfit.backend.service.JobService;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

@RestController
public class JobController {

    private final JobService jobService;

    public JobController(JobService jobService) {
        this.jobService = jobService;
    }

    @GetMapping("/api/jobs")
    public List<JobResponse> getJobs() {
        return jobService.getAllJobs();
    }
}
