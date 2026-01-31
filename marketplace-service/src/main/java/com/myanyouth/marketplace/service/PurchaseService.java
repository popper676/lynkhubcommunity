package com.myanyouth.marketplace.service;

import com.myanyouth.marketplace.entity.*;
import com.myanyouth.marketplace.repository.*;
import com.myanyouth.marketplace.service.payment.KPayGateway;
import com.myanyouth.marketplace.service.payment.StripeGateway;
import com.myanyouth.marketplace.service.payment.WaveMoneyGateway;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.util.List;

/**
 * Handles purchases: Courses, Community Entry, Projects.
 * Applies 10% commission, routes 90% to seller/COMMUNITY_OWNER.
 */
@Service
public class PurchaseService {

    private final CommissionService commissionService;
    private final WalletService walletService;
    private final TransactionRepository transactionRepository;
    private final ProjectListingRepository projectRepository;
    private final ProjectPurchaseRepository projectPurchaseRepository;
    private final List<PaymentGateway> gateways;

    public PurchaseService(CommissionService commissionService, WalletService walletService,
                           TransactionRepository transactionRepository,
                           ProjectListingRepository projectRepository,
                           ProjectPurchaseRepository projectPurchaseRepository,
                           KPayGateway kPay, WaveMoneyGateway wave, StripeGateway stripe) {
        this.commissionService = commissionService;
        this.walletService = walletService;
        this.transactionRepository = transactionRepository;
        this.projectRepository = projectRepository;
        this.projectPurchaseRepository = projectPurchaseRepository;
        this.gateways = List.of(kPay, wave, stripe);
    }

    @Transactional
    public Transaction processPurchase(Long buyerUserId, Long sellerUserId, BigDecimal amount,
                                       String referenceType, Long referenceId, String paymentProvider, String region) {
        PaymentGateway gateway = gateways.stream()
                .filter(g -> g.getName().equalsIgnoreCase(paymentProvider))
                .filter(g -> g.isAvailableForRegion(region != null ? region : "MM"))
                .findFirst()
                .orElse(gateways.get(0));

        var result = gateway.processPayment(buyerUserId, amount, "MMK", referenceType + "-" + referenceId);
        if (!result.success()) {
            throw new IllegalStateException("Payment failed: " + result.message());
        }

        Transaction tx = new Transaction();
        tx.setType(Transaction.TransactionType.PURCHASE);
        tx.setAmount(amount);
        tx.setBuyerUserId(buyerUserId);
        tx.setSellerUserId(sellerUserId);
        tx.setReferenceType(referenceType);
        tx.setReferenceId(referenceId);
        tx.setExternalPaymentId(result.transactionId());
        tx.setPaymentProvider(Transaction.PaymentProvider.valueOf(paymentProvider.toUpperCase()));
        tx.setStatus(Transaction.TransactionStatus.CONFIRMED);

        commissionService.applyCommission(tx);
        walletService.creditWallet(sellerUserId, tx.getSellerAmount());
        return transactionRepository.save(tx);
    }

    @Transactional
    public Transaction purchaseProject(Long buyerUserId, Long projectId, String paymentProvider, String region) {
        ProjectListing project = projectRepository.findById(projectId)
                .orElseThrow(() -> new IllegalArgumentException("Project not found"));
        if (!project.isActive()) throw new IllegalArgumentException("Project not available");
        if (projectPurchaseRepository.existsByProjectIdAndBuyerUserId(projectId, buyerUserId)) {
            throw new IllegalStateException("Already purchased");
        }

        Transaction tx = processPurchase(buyerUserId, project.getSellerUserId(), project.getPrice(),
                "PROJECT", projectId, paymentProvider, region);

        ProjectPurchase pp = new ProjectPurchase();
        pp.setProjectId(projectId);
        pp.setBuyerUserId(buyerUserId);
        pp.setTransactionId(tx.getId());
        projectPurchaseRepository.save(pp);

        return tx;
    }

    public boolean canDownloadProject(Long userId, Long projectId) {
        return projectPurchaseRepository.existsByProjectIdAndBuyerUserId(projectId, userId);
    }

    /** LynkHub Creator Subscription: $15/mo or $120/yr. 100% platform. */
    @Transactional
    public Transaction processCreatorSubscription(Long userId, String tier, String paymentProvider, String region) {
        BigDecimal amount = "YEARLY".equalsIgnoreCase(tier) ? new BigDecimal("120") : new BigDecimal("15");
        PaymentGateway gateway = gateways.stream()
                .filter(g -> g.getName().equalsIgnoreCase(paymentProvider))
                .filter(g -> g.isAvailableForRegion(region != null ? region : "MM"))
                .findFirst()
                .orElse(gateways.get(0));

        var result = gateway.processPayment(userId, amount, "USD", "CREATOR_SUB-" + userId);
        if (!result.success()) {
            throw new IllegalStateException("Payment failed: " + result.message());
        }

        Transaction tx = new Transaction();
        tx.setType(Transaction.TransactionType.PURCHASE);
        tx.setAmount(amount);
        tx.setBuyerUserId(userId);
        tx.setSellerUserId(null);
        tx.setReferenceType("CREATOR_SUBSCRIPTION");
        tx.setReferenceId(userId);
        tx.setPlatformFee(amount);
        tx.setSellerAmount(BigDecimal.ZERO);
        tx.setExternalPaymentId(result.transactionId());
        tx.setPaymentProvider(Transaction.PaymentProvider.valueOf(paymentProvider.toUpperCase()));
        tx.setStatus(Transaction.TransactionStatus.CONFIRMED);
        return transactionRepository.save(tx);
    }
}
