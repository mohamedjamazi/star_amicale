package com.star.staramicale.service;

import com.star.staramicale.entity.User;

public interface AccessControlService {

    User requireSuperAdmin(String authorizationHeader);

    User requireAdminOrSuperAdmin(String authorizationHeader);

    User requireEventManagement(String authorizationHeader);

    User requireSurveyManagement(String authorizationHeader);

    User requireElectionManagement(String authorizationHeader);

    User requireRegistrationManagement(String authorizationHeader);
}
