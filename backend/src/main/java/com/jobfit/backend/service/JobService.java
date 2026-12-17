package com.jobfit.backend.service;

import com.jobfit.backend.dto.JobRequest;
import com.jobfit.backend.dto.JobResponse;
import com.jobfit.backend.entity.Job;
import com.jobfit.backend.repository.JobRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

@Service
public class JobService {

    private final JobRepository jobRepository;

    public JobService(JobRepository jobRepository) {
        this.jobRepository = jobRepository;
    }

    @Transactional(readOnly = true)
    public List<JobResponse> getAllJobs() {
        return jobRepository.findAllByOrderByIdAsc().stream()
                .map(JobService::toResponse)
                .toList();
    }

    @Transactional
    public JobResponse createJob(JobRequest request) {
        Job job = new Job();
        applyRequest(job, request);
        return toResponse(jobRepository.save(job));
    }

    @Transactional
    public JobResponse updateJob(Long id, JobRequest request) {
        Job job = findJob(id);
        applyRequest(job, request);
        return toResponse(job);
    }

    @Transactional
    public void deleteJob(Long id) {
        jobRepository.delete(findJob(id));
    }

    private Job findJob(Long id) {
        return jobRepository.findById(id).orElseThrow(JobNotFoundException::new);
    }

    private static void applyRequest(Job job, JobRequest request) {
        job.setCompanyName(request.companyName());
        job.setTitle(request.title());
        job.setLocation(request.location());
        job.setSalary(request.salary());
        job.setRequiredExperience(request.requiredExperience());
        job.setJapaneseLevel(request.japaneseLevel());
        job.setRequiredSkills(request.requiredSkills());
    }

    private static JobResponse toResponse(Job job) {
        return new JobResponse(
                job.getId(),
                job.getCompanyName(),
                job.getTitle(),
                job.getLocation(),
                job.getSalary(),
                job.getRequiredExperience(),
                job.getJapaneseLevel(),
                List.copyOf(job.getRequiredSkills())
        );
    }

    public static class JobNotFoundException extends RuntimeException {
    }
}
