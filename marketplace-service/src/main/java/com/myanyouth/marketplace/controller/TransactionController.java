package com.myanyouth.marketplace.controller;

import com.myanyouth.marketplace.entity.Transaction;
import com.myanyouth.marketplace.repository.TransactionRepository;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.math.BigDecimal;
import java.util.Map;

/**
 * Transaction verification for Django - used when joining paid communities.
 */
@RestController
@RequestMapping("/api/transactions")
public class TransactionController {

    private final TransactionRepository transactionRepository;

    public TransactionController(TransactionRepository transactionRepository) {
        this.transactionRepository = transactionRepository;
    }

    @GetMapping("/{id}/verify")
    public ResponseEntity<Map<String, Object>> verify(
            @PathVariable Long id,
            @RequestParam(required = false) Long communityId,
            @RequestParam(required = false) Long courseId,
            @RequestParam(required = false) Long userId,
            @RequestParam(required = false) String amount,
            @RequestParam(required = false) String referenceType
    ) {
        return transactionRepository.findById(id)
                .filter(tx -> tx.getStatus() == Transaction.TransactionStatus.CONFIRMED)
                .filter(tx -> {
                    if ("CREATOR_SUBSCRIPTION".equals(referenceType)) {
                        return "CREATOR_SUBSCRIPTION".equals(tx.getReferenceType())
                                && userId != null && userId.equals(tx.getBuyerUserId());
                    }
                    if (communityId != null) {
                        return "COMMUNITY_ENTRY".equals(tx.getReferenceType()) && communityId.equals(tx.getReferenceId());
                    }
                    if (courseId != null) {
                        return "COURSE".equals(tx.getReferenceType()) && courseId.equals(tx.getReferenceId());
                    }
                    return false;
                })
                .filter(tx -> userId == null || userId.equals(tx.getBuyerUserId()))
                .filter(tx -> {
                    if (amount == null || amount.isBlank()) return true;
                    try {
                        BigDecimal requested = new BigDecimal(amount.trim());
                        return tx.getAmount().compareTo(requested) == 0;
                    } catch (Exception e) {
                        return false;
                    }
                })
                .map(tx -> ResponseEntity.ok(Map.<String, Object>of("valid", true)))
                .orElse(ResponseEntity.ok(Map.of("valid", false)));
    }
}
