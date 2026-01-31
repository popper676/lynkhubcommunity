package com.myanyouth.marketplace.config;

import com.myanyouth.marketplace.entity.JobPosting;
import com.myanyouth.marketplace.repository.JobPostingRepository;
import org.springframework.boot.CommandLineRunner;
import org.springframework.context.annotation.Profile;
import org.springframework.stereotype.Component;

/**
 * Seeds 5 job postings with required skill badges on startup (dev profile).
 */
@Component
@Profile("!test")
public class JobSeedRunner implements CommandLineRunner {

    private final JobPostingRepository jobRepository;

    public JobSeedRunner(JobPostingRepository jobRepository) {
        this.jobRepository = jobRepository;
    }

    @Override
    public void run(String... args) {
        if (jobRepository.count() > 0) return;

        seedJob("Senior Python Developer", "TechCorp MM", "Build scalable backend systems",
                "Yangon", "FULL_TIME", "5+ years Python, Django", "python-expert");

        seedJob("React Frontend Engineer", "StartupXYZ", "Create beautiful UIs",
                "Remote", "FULL_TIME", "React, TypeScript, 3+ years", "react-pro");

        seedJob("Data Scientist", "DataDriven Co", "ML models and analytics",
                "Yangon", "FULL_TIME", "Python, Pandas, sklearn", "data-science,python-expert");

        seedJob("Cloud DevOps Engineer", "CloudFirst", "Manage AWS infrastructure",
                "Remote", "FULL_TIME", "AWS, Terraform, CI/CD", "aws-certified");

        seedJob("UX/UI Designer", "DesignStudio", "User research and prototyping",
                "Yangon", "PART_TIME", "Figma, design systems", "ui-ux-designer");
    }

    private void seedJob(String title, String company, String desc, String location,
                         String type, String requirements, String requiredBadges) {
        JobPosting j = new JobPosting();
        j.setTitle(title);
        j.setCompany(company);
        j.setDescription(desc);
        j.setLocation(location);
        j.setEmploymentType(type);
        j.setRequirements(requirements);
        j.setRequiredSkillBadges(requiredBadges);
        j.setRecruiterUserId(1L);
        jobRepository.save(j);
    }
}
