package com.star.staramicale.controller;

import com.star.staramicale.dto.ElectionRequest;
import com.star.staramicale.dto.ElectionResponse;
import com.star.staramicale.dto.ElectionVoteRequest;
import com.star.staramicale.service.AccessControlService;
import com.star.staramicale.service.ElectionService;
import jakarta.validation.Valid;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/elections")
@CrossOrigin("*")
public class ElectionController {

    private final ElectionService electionService;
    private final AccessControlService accessControlService;

    public ElectionController(ElectionService electionService, AccessControlService accessControlService) {
        this.electionService = electionService;
        this.accessControlService = accessControlService;
    }

    @PostMapping
    public ResponseEntity<ElectionResponse> createElection(
            @Valid @RequestBody ElectionRequest request,
            @RequestHeader("Authorization") String authorizationHeader
    ) {
        requireElectionManagement(authorizationHeader);
        return ResponseEntity.ok(electionService.createElection(request));
    }

    @PutMapping("/{id}")
    public ResponseEntity<ElectionResponse> updateElection(
            @PathVariable Long id,
            @Valid @RequestBody ElectionRequest request,
            @RequestHeader("Authorization") String authorizationHeader
    ) {
        requireElectionManagement(authorizationHeader);
        return ResponseEntity.ok(electionService.updateElection(id, request));
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<String> deleteElection(
            @PathVariable Long id,
            @RequestHeader("Authorization") String authorizationHeader
    ) {
        requireElectionManagement(authorizationHeader);
        electionService.deleteElection(id);
        return ResponseEntity.ok("Election supprimee avec succes");
    }

    @GetMapping
    public ResponseEntity<List<ElectionResponse>> getAllElections() {
        return ResponseEntity.ok(electionService.getAllElections());
    }

    @GetMapping("/dashboard")
    public ResponseEntity<List<ElectionResponse>> getDashboardElections(
            @RequestHeader("Authorization") String authorizationHeader
    ) {
        return ResponseEntity.ok(electionService.getDashboardElections(authorizationHeader));
    }

    @GetMapping("/{id}")
    public ResponseEntity<ElectionResponse> getElectionById(@PathVariable Long id) {
        return ResponseEntity.ok(electionService.getElectionById(id));
    }

    @PostMapping("/{id}/vote")
    public ResponseEntity<ElectionResponse> vote(
            @PathVariable Long id,
            @Valid @RequestBody ElectionVoteRequest request,
            @RequestHeader("Authorization") String authorizationHeader
    ) {
        return ResponseEntity.ok(electionService.vote(id, request.getCandidateId(), authorizationHeader));
    }

    private void requireElectionManagement(String authorizationHeader) {
        accessControlService.requireElectionManagement(authorizationHeader);
    }
}
