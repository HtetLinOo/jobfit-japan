package com.jobfit.backend.controller;

import com.jobfit.backend.dto.MatchResponse;
import com.jobfit.backend.service.MatchingService;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RestController;

import java.security.Principal;
import java.util.List;

@RestController
public class MatchController {

    private final MatchingService matchingService;

    public MatchController(MatchingService matchingService) {
        this.matchingService = matchingService;
    }

    @GetMapping("/api/matches")
    public ResponseEntity<List<MatchResponse>> getMatches(Principal principal) {
        return matchingService.getMatches(principal.getName())
                .map(ResponseEntity::ok)
                .orElseGet(() -> ResponseEntity.noContent().build());
    }
}
