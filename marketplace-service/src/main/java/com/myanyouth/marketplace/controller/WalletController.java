package com.myanyouth.marketplace.controller;

import com.myanyouth.marketplace.entity.Wallet;
import com.myanyouth.marketplace.service.WalletService;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.Map;

@RestController
@RequestMapping("/api/wallets")
public class WalletController {

    private final WalletService walletService;

    public WalletController(WalletService walletService) {
        this.walletService = walletService;
    }

    @GetMapping("/{userId}")
    public ResponseEntity<?> getWallet(@PathVariable Long userId) {
        return walletService.getWallet(userId)
                .map(w -> ResponseEntity.ok(Map.of(
                        "id", w.getId(),
                        "userId", w.getUserId(),
                        "balance", w.getBalance(),
                        "totalEarnings", w.getTotalEarnings()
                )))
                .orElseGet(() -> {
                    Wallet w = walletService.getOrCreateWallet(userId);
                    return ResponseEntity.ok(Map.of(
                            "id", w.getId(),
                            "userId", w.getUserId(),
                            "balance", w.getBalance(),
                            "totalEarnings", w.getTotalEarnings()
                    ));
                });
    }
}
