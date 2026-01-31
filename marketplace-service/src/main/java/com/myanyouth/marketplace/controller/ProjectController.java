package com.myanyouth.marketplace.controller;

import com.myanyouth.marketplace.entity.ProjectListing;
import com.myanyouth.marketplace.repository.ProjectListingRepository;
import com.myanyouth.marketplace.repository.ProjectPurchaseRepository;
import com.myanyouth.marketplace.service.PurchaseService;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;
import java.util.stream.Collectors;

@RestController
@RequestMapping("/api/projects")
public class ProjectController {

    private final ProjectListingRepository projectRepository;
    private final ProjectPurchaseRepository purchaseRepository;
    private final PurchaseService purchaseService;

    public ProjectController(ProjectListingRepository projectRepository,
                             ProjectPurchaseRepository purchaseRepository,
                             PurchaseService purchaseService) {
        this.projectRepository = projectRepository;
        this.purchaseRepository = purchaseRepository;
        this.purchaseService = purchaseService;
    }

    @GetMapping
    public List<Map<String, Object>> listProjects() {
        return projectRepository.findByIsActiveTrue().stream()
                .map(this::toDto)
                .collect(Collectors.toList());
    }

    @GetMapping("/{id}")
    public ResponseEntity<?> getProject(@PathVariable Long id) {
        return projectRepository.findById(id)
                .map(p -> ResponseEntity.ok(toDto(p)))
                .orElse(ResponseEntity.notFound().build());
    }

    @PostMapping
    public ResponseEntity<?> createProject(@RequestBody Map<String, Object> body) {
        ProjectListing p = new ProjectListing();
        p.setSellerUserId(Long.valueOf(body.get("sellerUserId").toString()));
        p.setTitle((String) body.get("title"));
        p.setDescription((String) body.get("description"));
        p.setProjectType((String) body.getOrDefault("projectType", "JAVA"));
        p.setPrice(new java.math.BigDecimal(body.get("price").toString()));
        p.setPreviewUrl((String) body.get("previewUrl"));
        projectRepository.save(p);
        return ResponseEntity.ok(toDto(p));
    }

    @PostMapping("/{id}/purchase")
    public ResponseEntity<?> purchase(@PathVariable Long id,
                                      @RequestParam Long userId,
                                      @RequestParam(defaultValue = "KPay") String paymentProvider,
                                      @RequestParam(defaultValue = "MM") String region) {
        try {
            var tx = purchaseService.purchaseProject(userId, id, paymentProvider, region);
            return ResponseEntity.ok(Map.of(
                    "transactionId", tx.getId(),
                    "status", tx.getStatus().name(),
                    "amount", tx.getAmount(),
                    "platformFee", tx.getPlatformFee(),
                    "sellerAmount", tx.getSellerAmount()
            ));
        } catch (Exception e) {
            return ResponseEntity.badRequest().body(Map.of("error", e.getMessage()));
        }
    }

    @GetMapping("/{id}/download")
    public ResponseEntity<?> getDownloadUrl(@PathVariable Long id, @RequestParam Long userId) {
        if (!purchaseService.canDownloadProject(userId, id)) {
            return ResponseEntity.status(403).body(Map.of("error", "Purchase required to download"));
        }
        return projectRepository.findById(id)
                .map(p -> ResponseEntity.ok(Map.of("downloadUrl", p.getDownloadUrl() != null ? p.getDownloadUrl() : "")))
                .orElse(ResponseEntity.notFound().build());
    }

    private Map<String, Object> toDto(ProjectListing p) {
        return Map.of(
                "id", p.getId(),
                "title", p.getTitle(),
                "description", p.getDescription() != null ? p.getDescription() : "",
                "projectType", p.getProjectType() != null ? p.getProjectType() : "JAVA",
                "price", p.getPrice(),
                "previewUrl", p.getPreviewUrl() != null ? p.getPreviewUrl() : "",
                "sellerUserId", p.getSellerUserId()
        );
    }
}
