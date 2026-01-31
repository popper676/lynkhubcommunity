package com.myanyouth.marketplace.repository;

import com.myanyouth.marketplace.entity.JobApplication;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;

public interface JobApplicationRepository extends JpaRepository<JobApplication, Long> {
    List<JobApplication> findByJobId(Long jobId);
    List<JobApplication> findByApplicantUserId(Long applicantUserId);
}
