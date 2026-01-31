package com.myanyouth.marketplace.service.payment;

import com.myanyouth.marketplace.service.PaymentGateway;
import org.springframework.stereotype.Component;

import java.math.BigDecimal;
import java.util.UUID;

@Component
public class WaveMoneyGateway implements PaymentGateway {

    @Override
    public String getName() { return "WaveMoney"; }

    @Override
    public PaymentResult processPayment(Long userId, BigDecimal amount, String currency, String reference) {
        // Mock: always succeeds for Myanmar
        String txId = "wave_" + UUID.randomUUID().toString().replace("-", "").substring(0, 16);
        return new PaymentResult(true, txId, "Payment successful via WaveMoney");
    }

    @Override
    public boolean isAvailableForRegion(String region) {
        return "MM".equalsIgnoreCase(region);
    }
}
