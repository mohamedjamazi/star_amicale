package com.star.staramicale.service;

import com.star.staramicale.dto.AuthResponse;
import com.star.staramicale.dto.ForgotPasswordRequest;
import com.star.staramicale.dto.LoginRequest;
import com.star.staramicale.dto.ProfileUpdateRequest;
import com.star.staramicale.dto.ResetPasswordRequest;
import com.star.staramicale.dto.UserResponse;
import com.star.staramicale.entity.User;

public interface AuthService {

    AuthResponse login(LoginRequest request);

    UserResponse getCurrentProfile(String authorizationHeader);

    UserResponse updateCurrentProfile(String authorizationHeader, ProfileUpdateRequest request);

    void requestPasswordReset(ForgotPasswordRequest request);

    void resetPassword(ResetPasswordRequest request);

    void logout(String authorizationHeader);

    User getAuthenticatedUser(String authorizationHeader);
}

