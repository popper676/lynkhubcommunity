package com.myanyouth.marketplace.controller;

import com.myanyouth.marketplace.entity.JobApplication;
import com.myanyouth.marketplace.entity.JobPosting;
import com.myanyouth.marketplace.service.JobApplicationService;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;
import java.util.stream.Collectors;

@RestController
@RequestMapping("/api/jobs")
public class JobController {

    private final com.myanyouth.marketplace.repository.JobPostingRepository jobRepository;
    private final JobApplicationService jobApplicationService;

    public JobController(com.myanyouth.marketplace.repository.JobPostingRepository jobRepository,
                         JobApplicationService jobApplicationService) {
        this.jobRepository = jobRepository;
        this.jobApplicationService = jobApplicationService;
    }

    @GetMapping
    public List<Map<String, Object>> listJobs() {
        return jobRepository.findByIsActiveTrue().stream()
                .map(this::toDto)
                .collect(Collectors.toList());
    }

    @GetMapping("/{id}")
    public ResponseEntity<?> getJob(@PathVariable Long id) {
        return jobRepository.findById(id)
                .map(j -> ResponseEntity.ok(toDto(j)))
                .orElse(ResponseEntity.notFound().build());
    }

    @PostMapping
    public ResponseEntity<?> createJob(@RequestBody Map<String, Object> body) {
        JobPosting j = new JobPosting();
        j.setRecruiterUserId(Long.valueOf(body.get("recruiterUserId").toString()));
        j.setTitle((String) body.get("title"));
        j.setCompany((String) body.get("company"));
        j.setDescription((String) body.get("description"));
        j.setLocation((String) body.get("location"));
        j.setEmploymentType((String) body.getOrDefault("employmentType", "FULL_TIME"));
        j.setRequirements((String) body.get("requirements"));
        j.setRequiredSkillBadges((String) body.get("requiredSkillBadges"));
        jobRepository.save(j);
        return ResponseEntity.ok(toDto(j));
    }

    @PostMapping("/{id}/apply")
    public ResponseEntity<?> apply(@PathVariable Long id, @RequestBody Map<String, Object> body) {
        Long userId = Long.valueOf(body.get("applicantUserId").toString());
        String profileLink = (String) body.get("platformProfileLink");
        String coverLetter = (String) body.getOrDefault("coverLetter", "");

        if (profileLink == null || profileLink.isBlank()) {
            return ResponseEntity.badRequest().body(Map.of("error", "Platform profile link is required"));
        }

        try {
            JobApplication app = jobApplicationService.apply(id, userId, profileLink, coverLetter);
            return ResponseEntity.ok(Map.of(
                    "applicationId", app.getId(),
                    "status", "PENDING",
                    "message", "Application submitted successfully"
            ));
        } catch (IllegalStateException e) {
            return ResponseEntity.badRequest().body(Map.of("error", e.getMessage()));
        }
    }

    private Map<String, Object> toDto(JobPosting j) {
        return Map.of(
                "id", j.getId(),
                "title", j.getTitle(),
                "company", j.getCompany() != null ? j.getCompany() : "",
                "description", j.getDescription() != null ? j.getDescription() : "",
                "location", j.getLocation() != null ? j.getLocation() : "",
                "employmentType", j.getEmploymentType() != null ? j.getEmploymentType() : "FULL_TIME",
                "requirements", j.getRequirements() != null ? j.getRequirements() : "",
                "requiredSkillBadges", j.getRequiredSkillBadges() != null ? j.getRequiredSkillBadges() : "",
                "recruiterUserId", j.getRecruiterUserId()
        );
    }
}
