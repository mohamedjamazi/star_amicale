package com.star.staramicale.service;

import com.star.staramicale.dto.ElectionRequest;
import com.star.staramicale.dto.ElectionResponse;

import java.util.List;

public interface ElectionService {

    ElectionResponse createElection(ElectionRequest request);

    ElectionResponse updateElection(Long id, ElectionRequest request);

    void deleteElection(Long id);

    List<ElectionResponse> getAllElections();

    ElectionResponse getElectionById(Long id);

    List<ElectionResponse> getDashboardElections(String authorizationHeader);

    ElectionResponse vote(Long electionId, Long candidateId, String authorizationHeader);
}

