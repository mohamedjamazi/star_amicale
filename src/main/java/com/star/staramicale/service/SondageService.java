package com.star.staramicale.service;

import com.star.staramicale.dto.SondageRequest;
import com.star.staramicale.dto.SondageResponse;

import java.util.List;

public interface SondageService {

    SondageResponse createSondage(SondageRequest request);

    SondageResponse updateSondage(Long id, SondageRequest request);

    void deleteSondage(Long id);

    List<SondageResponse> getAllSondages();

    List<SondageResponse> getDashboardSondages(String authorizationHeader);

    SondageResponse getSondageById(Long id);

    SondageResponse vote(Long sondageId, String selectedOption, String authorizationHeader);
}

