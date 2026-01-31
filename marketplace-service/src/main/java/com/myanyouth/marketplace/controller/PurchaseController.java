package com.myanyouth.marketplace.controller;

import com.myanyouth.marketplace.entity.Transaction;
import com.myanyouth.marketplace.service.PurchaseService;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.math.BigDecimal;
import java.util.Map;

/**
 * Handles course and community purchases. Apply 10% commission, creator receives 90%.
 * Frontend calls these after user clicks Buy Course or Join Community (paid).
 */
@RestController
@RequestMapping("/api/purchases")
public class PurchaseController {

    private final PurchaseService purchaseService;

    public PurchaseController(PurchaseService purchaseService) {
        this.purchaseService = purchaseService;
    }

    @PostMapping("/course")
    public ResponseEntity<?> purchaseCourse(@RequestBody Map<String, Object> body) {
        Long buyerUserId = Long.valueOf(body.get("buyerUserId").toString());
        Long creatorUserId = Long.valueOf(body.get("creatorUserId").toString());
        Long courseId = Long.valueOf(body.get("courseId").toString());
        BigDecimal amount = new BigDecimal(body.get("amount").toString());
        String paymentProvider = (String) body.getOrDefault("paymentProvider", "KPay");
        String region = (String) body.getOrDefault("region", "MM");

        try {
            Transaction tx = purchaseService.processPurchase(
                    buyerUserId, creatorUserId, amount,
                    "COURSE", courseId, paymentProvider, region
            );
            return ResponseEntity.ok(Map.of(
                    "transactionId", tx.getId(),
                    "status", tx.getStatus().name(),
                    "amount", tx.getAmount(),
                    "creatorReceived", tx.getSellerAmount(),
                    "platformFee", tx.getPlatformFee()
            ));
        } catch (Exception e) {
            return ResponseEntity.badRequest().body(Map.of("error", e.getMessage()));
        }
    }

    @PostMapping("/community-entry")
    public ResponseEntity<?> purchaseCommunityEntry(@RequestBody Map<String, Object> body) {
        Long buyerUserId = Long.valueOf(body.get("buyerUserId").toString());
        Long ownerUserId = Long.valueOf(body.get("ownerUserId").toString());
        Long communityId = Long.valueOf(body.get("communityId").toString());
        BigDecimal amount = new BigDecimal(body.get("amount").toString());
        String paymentProvider = (String) body.getOrDefault("paymentProvider", "KPay");
        String region = (String) body.getOrDefault("region", "MM");

        try {
            Transaction tx = purchaseService.processPurchase(
                    buyerUserId, ownerUserId, amount,
                    "COMMUNITY_ENTRY", communityId, paymentProvider, region
            );
            return ResponseEntity.ok(Map.of(
                    "transactionId", tx.getId(),
                    "status", tx.getStatus().name(),
                    "amount", tx.getAmount(),
                    "ownerReceived", tx.getSellerAmount(),
                    "platformFee", tx.getPlatformFee()
            ));
        } catch (Exception e) {
            return ResponseEntity.badRequest().body(Map.of("error", e.getMessage()));
        }
    }

    /** LynkHub Creator Subscription: Monthly $15, Yearly $120 */
    @PostMapping("/creator-subscription")
    public ResponseEntity<?> purchaseCreatorSubscription(@RequestBody Map<String, Object> body) {
        Long userId = Long.valueOf(body.get("userId").toString());
        String tier = (String) body.getOrDefault("tier", "MONTHLY");
        String paymentProvider = (String) body.getOrDefault("paymentProvider", "Stripe");
        String region = (String) body.getOrDefault("region", "GLOBAL");

        try {
            Transaction tx = purchaseService.processCreatorSubscription(userId, tier, paymentProvider, region);
            return ResponseEntity.ok(Map.of(
                    "transactionId", tx.getId(),
                    "status", tx.getStatus().name(),
                    "amount", tx.getAmount(),
                    "tier", tier
            ));
        } catch (Exception e) {
            return ResponseEntity.badRequest().body(Map.of("error", e.getMessage()));
        }
    }
}
