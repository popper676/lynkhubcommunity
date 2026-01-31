package com.myanyouth.marketplace.service;

import com.myanyouth.marketplace.entity.Wallet;
import com.myanyouth.marketplace.repository.WalletRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.util.Optional;

@Service
public class WalletService {

    private final WalletRepository walletRepository;

    public WalletService(WalletRepository walletRepository) {
        this.walletRepository = walletRepository;
    }

    @Transactional
    public Wallet getOrCreateWallet(Long userId) {
        return walletRepository.findByUserId(userId)
                .orElseGet(() -> {
                    Wallet w = new Wallet();
                    w.setUserId(userId);
                    w.setBalance(BigDecimal.ZERO);
                    w.setTotalEarnings(BigDecimal.ZERO);
                    return walletRepository.save(w);
                });
    }

    public Optional<Wallet> getWallet(Long userId) {
        return walletRepository.findByUserId(userId);
    }

    @Transactional
    public void creditWallet(Long userId, BigDecimal amount) {
        Wallet w = getOrCreateWallet(userId);
        w.setBalance(w.getBalance().add(amount));
        w.setTotalEarnings(w.getTotalEarnings().add(amount));
        walletRepository.save(w);
    }

    @Transactional
    public void debitWallet(Long userId, BigDecimal amount) {
        Wallet w = getOrCreateWallet(userId);
        if (w.getBalance().compareTo(amount) < 0) {
            throw new IllegalStateException("Insufficient balance");
        }
        w.setBalance(w.getBalance().subtract(amount));
        walletRepository.save(w);
    }
}
