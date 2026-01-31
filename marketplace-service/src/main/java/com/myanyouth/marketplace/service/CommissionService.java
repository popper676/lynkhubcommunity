package com.myanyouth.marketplace.service;

import com.myanyouth.marketplace.entity.Transaction;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;

import java.math.BigDecimal;
import java.math.RoundingMode;

/**
 * Handles 10% platform commission logic.
 * 90% goes to COMMUNITY_OWNER / seller, 10% to platform.
 */
@Service
public class CommissionService {

    @Value("${commission.rate:0.10}")
    private double commissionRate;

    public BigDecimal getPlatformFee(BigDecimal amount) {
        return amount.multiply(BigDecimal.valueOf(commissionRate)).setScale(2, RoundingMode.HALF_UP);
    }

    public BigDecimal getSellerAmount(BigDecimal amount, BigDecimal platformFee) {
        return amount.subtract(platformFee).setScale(2, RoundingMode.HALF_UP);
    }

    public void applyCommission(Transaction tx) {
        BigDecimal fee = getPlatformFee(tx.getAmount());
        BigDecimal sellerAmt = getSellerAmount(tx.getAmount(), fee);
        tx.setPlatformFee(fee);
        tx.setSellerAmount(sellerAmt);
    }
}
