package com.myanyouth.marketplace.repository;

import com.myanyouth.marketplace.entity.ProjectPurchase;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.Optional;

public interface ProjectPurchaseRepository extends JpaRepository<ProjectPurchase, Long> {
    Optional<ProjectPurchase> findByProjectIdAndBuyerUserId(Long projectId, Long buyerUserId);
    boolean existsByProjectIdAndBuyerUserId(Long projectId, Long buyerUserId);
}
