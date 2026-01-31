package com.myanyouth.marketplace.service;

import com.myanyouth.marketplace.entity.JobApplication;
import com.myanyouth.marketplace.entity.JobPosting;
import com.myanyouth.marketplace.repository.JobApplicationRepository;
import com.myanyouth.marketplace.repository.JobPostingRepository;
import org.springframework.stereotype.Service;

import java.util.Arrays;
import java.util.Set;
import java.util.stream.Collectors;

/**
 * Validates job applications - verifies user has required Skill Badges before applying.
 */
@Service
public class JobApplicationService {

    private final JobPostingRepository jobRepository;
    private final JobApplicationRepository applicationRepository;
    private final DjangoApiClient djangoApiClient;

    public JobApplicationService(JobPostingRepository jobRepository,
                                 JobApplicationRepository applicationRepository,
                                 DjangoApiClient djangoApiClient) {
        this.jobRepository = jobRepository;
        this.applicationRepository = applicationRepository;
        this.djangoApiClient = djangoApiClient;
    }

    public JobApplication apply(Long jobId, Long applicantUserId, String platformProfileLink, String coverLetter) {
        JobPosting job = jobRepository.findById(jobId)
                .orElseThrow(() -> new IllegalArgumentException("Job not found"));

        Set<String> requiredBadges = parseRequiredBadges(job.getRequiredSkillBadges());
        if (!requiredBadges.isEmpty()) {
            Set<String> userBadges = djangoApiClient.getUserSkillBadges(applicantUserId);
            Set<String> missing = requiredBadges.stream()
                    .filter(b -> !userBadges.contains(b))
                    .collect(Collectors.toSet());
            if (!missing.isEmpty()) {
                throw new IllegalStateException(
                        "Missing required skill badges: " + String.join(", ", missing) +
                        ". Complete the linked courses to earn these badges.");
            }
        }

        JobApplication app = new JobApplication();
        app.setJobId(jobId);
        app.setApplicantUserId(applicantUserId);
        app.setPlatformProfileLink(platformProfileLink);
        app.setCoverLetter(coverLetter != null ? coverLetter : "");
        return applicationRepository.save(app);
    }

    private Set<String> parseRequiredBadges(String s) {
        if (s == null || s.isBlank()) return Set.of();
        return Arrays.stream(s.split(","))
                .map(String::trim)
                .filter(b -> !b.isEmpty())
                .collect(Collectors.toSet());
    }
}
