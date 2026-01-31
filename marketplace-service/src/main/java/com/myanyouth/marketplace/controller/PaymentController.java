package com.myanyouth.marketplace.controller;

import java.util.List;
import java.util.Map;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/payments")
public class PaymentController {

    @GetMapping("/providers")
    public ResponseEntity<List<Map<String, String>>> listProviders() {
        return ResponseEntity.ok(List.of(
                Map.of("id", "KPay", "name", "KPay", "region", "MM"),
                Map.of("id", "WaveMoney", "name", "Wave Money", "region", "MM"),
                Map.of("id", "Stripe", "name", "Stripe (Card)", "region", "International")
        ));
    }
}
