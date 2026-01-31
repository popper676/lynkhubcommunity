package com.myanyouth.marketplace.service;

import com.myanyouth.marketplace.entity.Transaction;

import java.math.BigDecimal;

/**
 * Payment gateway interface - implemented by KPay, WaveMoney, Stripe mocks.
 */
public interface PaymentGateway {

    String getName();

    PaymentResult processPayment(Long userId, BigDecimal amount, String currency, String reference);

    boolean isAvailableForRegion(String region);  // MM for Myanmar, US for international

    record PaymentResult(boolean success, String transactionId, String message) {}
}
