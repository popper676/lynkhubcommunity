package com.myanyouth.marketplace.service;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Component;
import org.springframework.web.client.RestTemplate;

import java.util.*;

/**
 * Client to call Django API for skill badge verification.
 */
@Component
public class DjangoApiClient {

    private final RestTemplate restTemplate = new RestTemplate();

    @Value("${lynk.django.api.url:http://localhost:8000/api}")
    private String djangoApiUrl;

    @SuppressWarnings("unchecked")
    public Set<String> getUserSkillBadges(Long userId) {
        try {
            var response = restTemplate.getForObject(
                    djangoApiUrl + "/auth/users/" + userId + "/skill-badges/",
                    Map.class
            );
            if (response == null) return Set.of();
            var badges = (List<Map<String, Object>>) response.get("skill_badges");
            if (badges == null) return Set.of();
            Set<String> slugs = new HashSet<>();
            for (var b : badges) {
                Object slug = b.get("slug");
                if (slug != null) slugs.add(slug.toString());
            }
            return slugs;
        } catch (Exception e) {
            return Set.of();
        }
    }
}
