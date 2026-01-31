package com.myanyouth.marketplace.service.payment;

import com.myanyouth.marketplace.service.PaymentGateway;
import org.springframework.stereotype.Component;

import java.math.BigDecimal;
import java.util.UUID;

@Component
public class KPayGateway implements PaymentGateway {

    @Override
    public String getName() { return "KPay"; }

    @Override
    public PaymentResult processPayment(Long userId, BigDecimal amount, String currency, String reference) {
        // Mock: always succeeds for local Myanmar payments
        String txId = "kpay_" + UUID.randomUUID().toString().replace("-", "").substring(0, 16);
        return new PaymentResult(true, txId, "Payment successful via KPay");
    }

    @Override
    public boolean isAvailableForRegion(String region) {
        return "MM".equalsIgnoreCase(region);
    }
}
