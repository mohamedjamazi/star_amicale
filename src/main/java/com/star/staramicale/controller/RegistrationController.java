package com.star.staramicale.controller;

import com.star.staramicale.dto.RegistrationImportResultResponse;
import com.star.staramicale.dto.RegistrationCreateRequest;
import com.star.staramicale.dto.RegistrationResponse;
import com.star.staramicale.service.AccessControlService;
import com.star.staramicale.service.RegistrationService;
import jakarta.validation.Valid;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

import java.util.List;

@RestController
@RequestMapping("/api/registrations")
@CrossOrigin("*")
public class RegistrationController {

    private final RegistrationService registrationService;
    private final AccessControlService accessControlService;

    public RegistrationController(RegistrationService registrationService, AccessControlService accessControlService) {
        this.registrationService = registrationService;
        this.accessControlService = accessControlService;
    }

    @PostMapping("/events/{eventId}")
    public ResponseEntity<RegistrationResponse> registerToEvent(
            @PathVariable Long eventId,
            @Valid @RequestBody RegistrationCreateRequest request,
            @RequestHeader("Authorization") String authorizationHeader
    ) {
        return ResponseEntity.ok(registrationService.registerToEvent(eventId, request, authorizationHeader));
    }

    @GetMapping("/me")
    public ResponseEntity<List<RegistrationResponse>> getMyRegistrations(
            @RequestHeader("Authorization") String authorizationHeader
    ) {
        return ResponseEntity.ok(registrationService.getMyRegistrations(authorizationHeader));
    }

    @GetMapping
    public ResponseEntity<List<RegistrationResponse>> getAllRegistrations(
            @RequestHeader("Authorization") String authorizationHeader
    ) {
        accessControlService.requireRegistrationManagement(authorizationHeader);
        return ResponseEntity.ok(registrationService.getAllRegistrations());
    }

    @PutMapping("/{registrationId}/approve")
    public ResponseEntity<RegistrationResponse> approveRegistration(
            @PathVariable Long registrationId,
            @RequestHeader("Authorization") String authorizationHeader
    ) {
        accessControlService.requireRegistrationManagement(authorizationHeader);
        return ResponseEntity.ok(registrationService.approveRegistration(registrationId));
    }

    @PutMapping("/{registrationId}/reject")
    public ResponseEntity<RegistrationResponse> rejectRegistration(
            @PathVariable Long registrationId,
            @RequestHeader("Authorization") String authorizationHeader
    ) {
        accessControlService.requireRegistrationManagement(authorizationHeader);
        return ResponseEntity.ok(registrationService.rejectRegistration(registrationId));
    }

    @DeleteMapping("/{registrationId}")
    public ResponseEntity<String> deleteRegistration(
            @PathVariable Long registrationId,
            @RequestHeader("Authorization") String authorizationHeader
    ) {
        accessControlService.requireRegistrationManagement(authorizationHeader);
        registrationService.deleteRegistration(registrationId);
        return ResponseEntity.ok("Inscription supprimee avec succes");
    }

    @PostMapping("/import/events/{eventId}")
    public ResponseEntity<RegistrationImportResultResponse> importRegistrations(
            @PathVariable Long eventId,
            @RequestPart("file") MultipartFile file,
            @RequestHeader("Authorization") String authorizationHeader
    ) {
        accessControlService.requireRegistrationManagement(authorizationHeader);
        return ResponseEntity.ok(registrationService.importRegistrations(eventId, file));
    }

    @GetMapping("/export/events/{eventId}")
    public ResponseEntity<byte[]> exportRegistrations(
            @PathVariable Long eventId,
            @RequestHeader("Authorization") String authorizationHeader
    ) {
        accessControlService.requireRegistrationManagement(authorizationHeader);
        byte[] content = registrationService.exportRegistrations(eventId);

        return ResponseEntity.ok()
                .header(HttpHeaders.CONTENT_DISPOSITION, "attachment; filename=event-" + eventId + "-registrations.xlsx")
                .contentType(MediaType.parseMediaType("application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"))
                .body(content);
    }
}
