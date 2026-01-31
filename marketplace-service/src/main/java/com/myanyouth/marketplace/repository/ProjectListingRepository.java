package com.myanyouth.marketplace.repository;

import com.myanyouth.marketplace.entity.ProjectListing;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;

public interface ProjectListingRepository extends JpaRepository<ProjectListing, Long> {
    List<ProjectListing> findByIsActiveTrue();
    List<ProjectListing> findBySellerUserIdAndIsActiveTrue(Long sellerUserId);
}
