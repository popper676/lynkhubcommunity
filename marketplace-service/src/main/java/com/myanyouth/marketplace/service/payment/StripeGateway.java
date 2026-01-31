package com.myanyouth.marketplace.service.payment;

import com.myanyouth.marketplace.service.PaymentGateway;
import org.springframework.stereotype.Component;

import java.math.BigDecimal;
import java.util.UUID;

@Component
public class StripeGateway implements PaymentGateway {

    @Override
    public String getName() { return "Stripe"; }

    @Override
    public PaymentResult processPayment(Long userId, BigDecimal amount, String currency, String reference) {
        // Mock: international payments
        String txId = "pi_" + UUID.randomUUID().toString().replace("-", "").substring(0, 24);
        return new PaymentResult(true, txId, "Payment successful via Stripe");
    }

    @Override
    public boolean isAvailableForRegion(String region) {
        return true;  // International
    }
}
