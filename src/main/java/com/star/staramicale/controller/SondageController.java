package com.star.staramicale.controller;

import com.star.staramicale.dto.SondageRequest;
import com.star.staramicale.dto.SondageResponse;
import com.star.staramicale.dto.VoteSondageRequest;
import com.star.staramicale.service.AccessControlService;
import com.star.staramicale.service.SondageService;
import jakarta.validation.Valid;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.CrossOrigin;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestHeader;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

@RestController
@RequestMapping("/api/surveys")
@CrossOrigin("*")
public class SondageController {

    private final SondageService sondageService;
    private final AccessControlService accessControlService;

    public SondageController(SondageService sondageService, AccessControlService accessControlService) {
        this.sondageService = sondageService;
        this.accessControlService = accessControlService;
    }

    @PostMapping
    public ResponseEntity<SondageResponse> createSondage(
            @Valid @RequestBody SondageRequest request,
            @RequestHeader("Authorization") String authorizationHeader
    ) {
        requireSurveyManagement(authorizationHeader);
        return ResponseEntity.ok(sondageService.createSondage(request));
    }

    @PutMapping("/{id:\\d+}")
    public ResponseEntity<SondageResponse> updateSondage(
            @PathVariable Long id,
            @Valid @RequestBody SondageRequest request,
            @RequestHeader("Authorization") String authorizationHeader
    ) {
        requireSurveyManagement(authorizationHeader);
        return ResponseEntity.ok(sondageService.updateSondage(id, request));
    }

    @DeleteMapping("/{id:\\d+}")
    public ResponseEntity<String> deleteSondage(
            @PathVariable Long id,
            @RequestHeader("Authorization") String authorizationHeader
    ) {
        requireSurveyManagement(authorizationHeader);
        sondageService.deleteSondage(id);
        return ResponseEntity.ok("Sondage supprime avec succes");
    }

    @GetMapping
    public ResponseEntity<List<SondageResponse>> getAllSondages() {
        return ResponseEntity.ok(sondageService.getAllSondages());
    }

    @GetMapping("/dashboard")
    public ResponseEntity<List<SondageResponse>> getDashboardSondages(
            @RequestHeader("Authorization") String authorizationHeader
    ) {
        return ResponseEntity.ok(sondageService.getDashboardSondages(authorizationHeader));
    }

    @GetMapping("/{id:\\d+}")
    public ResponseEntity<SondageResponse> getSondageById(@PathVariable Long id) {
        return ResponseEntity.ok(sondageService.getSondageById(id));
    }

    @PostMapping("/{id:\\d+}/vote")
    public ResponseEntity<SondageResponse> vote(
            @PathVariable Long id,
            @Valid @RequestBody VoteSondageRequest request,
            @RequestHeader("Authorization") String authorizationHeader
    ) {
        return ResponseEntity.ok(sondageService.vote(id, request.getSelectedOption(), authorizationHeader));
    }

    private void requireSurveyManagement(String authorizationHeader) {
        accessControlService.requireSurveyManagement(authorizationHeader);
    }
}
