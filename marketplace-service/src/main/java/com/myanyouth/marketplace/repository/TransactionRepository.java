package com.myanyouth.marketplace.repository;

import com.myanyouth.marketplace.entity.Transaction;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;

public interface TransactionRepository extends JpaRepository<Transaction, Long> {
    List<Transaction> findByBuyerUserIdOrderByCreatedAtDesc(Long buyerUserId);
    List<Transaction> findBySellerUserIdOrderByCreatedAtDesc(Long sellerUserId);
}
