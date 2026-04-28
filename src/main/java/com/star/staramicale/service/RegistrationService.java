package com.star.staramicale.service;

import com.star.staramicale.dto.RegistrationResponse;
import com.star.staramicale.dto.RegistrationCreateRequest;
import com.star.staramicale.dto.RegistrationImportResultResponse;
import org.springframework.web.multipart.MultipartFile;

import java.util.List;

public interface RegistrationService {

    RegistrationResponse registerToEvent(Long eventId, RegistrationCreateRequest request, String authorizationHeader);

    List<RegistrationResponse> getMyRegistrations(String authorizationHeader);

    List<RegistrationResponse> getAllRegistrations();

    RegistrationResponse approveRegistration(Long registrationId);

    RegistrationResponse rejectRegistration(Long registrationId);

    void deleteRegistration(Long registrationId);

    RegistrationImportResultResponse importRegistrations(Long eventId, MultipartFile file);

    byte[] exportRegistrations(Long eventId);
}
