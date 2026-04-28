package com.star.staramicale.service;

import com.star.staramicale.dto.UserRequest;
import com.star.staramicale.dto.UserResponse;
import com.star.staramicale.dto.UserUpdateRequest;
import com.star.staramicale.dto.ProfileUpdateRequest;

import java.util.List;

public interface UserService {

    UserResponse createUser(UserRequest request);

    UserResponse updateUser(Long id, UserUpdateRequest request);

    void deleteUser(Long id, Long authenticatedUserId);

    List<UserResponse> getAllUsers();

    UserResponse getUserById(Long id);

    List<UserResponse> getAdminUsers();

    UserResponse getAdminById(Long id);

    UserResponse createAdmin(UserRequest request);

    UserResponse updateAdmin(Long id, UserUpdateRequest request);

    void deleteAdmin(Long id, Long authenticatedUserId);

    UserResponse getProfileById(Long id);

    UserResponse updateOwnProfile(Long id, ProfileUpdateRequest request);
}

