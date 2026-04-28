package com.star.staramicale.service;

import com.star.staramicale.dto.UserRequest;
import com.star.staramicale.dto.UserResponse;
import com.star.staramicale.dto.UserUpdateRequest;
import com.star.staramicale.dto.ProfileUpdateRequest;
import com.star.staramicale.entity.User;
import com.star.staramicale.entity.UserPermission;
import com.star.staramicale.entity.UserRole;
import com.star.staramicale.exception.ResourceNotFoundException;
import com.star.staramicale.repository.UserRepository;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.stereotype.Service;

import java.util.LinkedHashSet;
import java.util.List;
import java.util.Set;
import java.util.stream.Collectors;

@Service
public class UserServiceImpl implements UserService {

    private static final Set<UserRole> ADMIN_ROLES = Set.of(UserRole.ADMIN, UserRole.SUPERADMIN);
    private static final Set<UserRole> MANAGED_USER_ROLES = Set.of(UserRole.MEMBRE_AMICALE, UserRole.ADHERENT);

    private final UserRepository userRepository;
    private final UserAccountEmailService userAccountEmailService;
    private final PasswordService passwordService;

    public UserServiceImpl(
            UserRepository userRepository,
            UserAccountEmailService userAccountEmailService,
            PasswordService passwordService
    ) {
        this.userRepository = userRepository;
        this.userAccountEmailService = userAccountEmailService;
        this.passwordService = passwordService;
    }

    @Override
    public UserResponse createUser(UserRequest request) {
        validateManagedUserRole(request.getRole());
        validatePermissions(request.getRole(), request.getUserPermissions());
        validateUniqueness(request.getMatricule(), request.getEmail(), null);

        User user = new User();
        String rawPassword = request.getPassword().trim();
        applyRequestToUser(
                user,
                request.getMatricule(),
                request.getPassword(),
                request.getEmail(),
                request.getRole(),
                request.getUserPermissions()
        );
        User savedUser = userRepository.save(user);
        userAccountEmailService.sendAccountCreatedEmail(savedUser, rawPassword);
        return mapToResponse(savedUser);
    }

    @Override
    public UserResponse updateUser(Long id, UserUpdateRequest request) {
        validateManagedUserRole(request.getRole());
        validatePermissions(request.getRole(), request.getUserPermissions());
        User user = findManagedUser(id);
        validateUniqueness(request.getMatricule(), request.getEmail(), id);
        applyRequestToUser(
                user,
                request.getMatricule(),
                request.getPassword(),
                request.getEmail(),
                request.getRole(),
                request.getUserPermissions()
        );

        return mapToResponse(userRepository.save(user));
    }

    @Override
    public void deleteUser(Long id, Long authenticatedUserId) {
        validateNotAuthenticatedUser(id, authenticatedUserId);
        User user = findManagedUser(id);
        deleteUserSafely(user, "Impossible de supprimer cet utilisateur, car il est lie a des inscriptions ou a d'autres donnees");
    }

    @Override
    public List<UserResponse> getAllUsers() {
        return userRepository.findByRoleIn(MANAGED_USER_ROLES)
                .stream()
                .map(this::mapToResponse)
                .collect(Collectors.toList());
    }

    @Override
    public UserResponse getUserById(Long id) {
        return mapToResponse(findManagedUser(id));
    }

    @Override
    public List<UserResponse> getAdminUsers() {
        return userRepository.findByRoleIn(ADMIN_ROLES)
                .stream()
                .map(this::mapToResponse)
                .collect(Collectors.toList());
    }

    @Override
    public UserResponse getAdminById(Long id) {
        return mapToResponse(findAdmin(id));
    }

    @Override
    public UserResponse createAdmin(UserRequest request) {
        validateAdminRole(request.getRole());
        validatePermissions(request.getRole(), request.getUserPermissions());
        validateUniqueness(request.getMatricule(), request.getEmail(), null);

        User user = new User();
        String rawPassword = request.getPassword().trim();
        applyRequestToUser(
                user,
                request.getMatricule(),
                request.getPassword(),
                request.getEmail(),
                request.getRole(),
                request.getUserPermissions()
        );
        User savedUser = userRepository.save(user);
        userAccountEmailService.sendAccountCreatedEmail(savedUser, rawPassword);
        return mapToResponse(savedUser);
    }

    @Override
    public UserResponse updateAdmin(Long id, UserUpdateRequest request) {
        validateAdminRole(request.getRole());
        validatePermissions(request.getRole(), request.getUserPermissions());
        User user = findAdmin(id);
        validateUniqueness(request.getMatricule(), request.getEmail(), id);
        applyRequestToUser(
                user,
                request.getMatricule(),
                request.getPassword(),
                request.getEmail(),
                request.getRole(),
                request.getUserPermissions()
        );

        return mapToResponse(userRepository.save(user));
    }

    @Override
    public void deleteAdmin(Long id, Long authenticatedUserId) {
        validateNotAuthenticatedUser(id, authenticatedUserId);
        User user = findAdmin(id);
        deleteUserSafely(user, "Impossible de supprimer cet administrateur, car il est lie a des inscriptions ou a d'autres donnees");
    }

    @Override
    public UserResponse getProfileById(Long id) {
        return mapToResponse(findUser(id));
    }

    @Override
    public UserResponse updateOwnProfile(Long id, ProfileUpdateRequest request) {
        User user = findUser(id);
        validateOwnProfileEmail(request.getEmail(), id);
        user.setEmail(request.getEmail().trim().toLowerCase());

        String newPassword = request.getNewPassword() == null ? "" : request.getNewPassword().trim();
        String currentPassword = request.getCurrentPassword() == null ? "" : request.getCurrentPassword().trim();

        if (!newPassword.isEmpty()) {
            if (newPassword.length() < 6) {
                throw new RuntimeException("Le nouveau mot de passe doit contenir au moins 6 caracteres");
            }

            if (currentPassword.isEmpty()) {
                throw new RuntimeException("Le mot de passe actuel est obligatoire pour definir un nouveau mot de passe");
            }

            if (!passwordService.matches(currentPassword, user.getPassword())) {
                throw new RuntimeException("Le mot de passe actuel est incorrect");
            }

            user.setPassword(passwordService.hash(newPassword));
        }

        return mapToResponse(userRepository.save(user));
    }

    private User findUser(Long id) {
        return userRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Utilisateur introuvable avec l'id : " + id));
    }

    private User findAdmin(Long id) {
        User user = findUser(id);
        validateAdminRole(user.getRole());
        return user;
    }

    private User findManagedUser(Long id) {
        User user = findUser(id);
        validateManagedUserRole(user.getRole());
        return user;
    }

    private void applyRequestToUser(
            User user,
            String matricule,
            String password,
            String email,
            UserRole role,
            Set<UserPermission> userPermissions
    ) {
        user.setMatricule(matricule.trim());
        if (password != null && !password.trim().isEmpty()) {
            user.setPassword(passwordService.hash(password.trim()));
        }
        user.setEmail(email.trim().toLowerCase());
        user.setRole(role);
        user.setUserPermissions(normalizePermissions(userPermissions));
    }

    private void validateUniqueness(String matricule, String email, Long currentUserId) {
        userRepository.findByMatricule(matricule.trim())
                .filter(user -> !user.getId().equals(currentUserId))
                .ifPresent(user -> {
                    throw new RuntimeException("Le matricule existe deja");
                });

        userRepository.findByEmail(email.trim().toLowerCase())
                .filter(user -> !user.getId().equals(currentUserId))
                .ifPresent(user -> {
                    throw new RuntimeException("L'email existe deja");
                });
    }

    private void validateOwnProfileEmail(String email, Long currentUserId) {
        userRepository.findByEmail(email.trim().toLowerCase())
                .filter(user -> !user.getId().equals(currentUserId))
                .ifPresent(user -> {
                    throw new RuntimeException("L'email existe deja");
                });
    }

    private void validateAdminRole(UserRole role) {
        if (!ADMIN_ROLES.contains(role)) {
            throw new RuntimeException("Le role doit etre ADMIN ou SUPERADMIN pour la gestion des admins");
        }
    }

    private void validateManagedUserRole(UserRole role) {
        if (!MANAGED_USER_ROLES.contains(role)) {
            throw new RuntimeException("Le role doit etre MEMBRE_AMICALE ou ADHERENT pour la gestion des utilisateurs");
        }
    }

    private void validatePermissions(UserRole role, Set<UserPermission> requestedPermissions) {
        Set<UserPermission> permissions = normalizePermissions(requestedPermissions);

        if (role == UserRole.MEMBRE_AMICALE && permissions.isEmpty()) {
            throw new RuntimeException("Un membre amicale doit avoir au moins une permission de gestion");
        }

        if (role != UserRole.MEMBRE_AMICALE && !permissions.isEmpty()) {
            throw new RuntimeException("Seul un membre amicale peut recevoir une permission de gestion");
        }
    }

    private Set<UserPermission> normalizePermissions(Set<UserPermission> permissions) {
        return permissions == null ? new LinkedHashSet<>() : new LinkedHashSet<>(permissions);
    }

    private void validateNotAuthenticatedUser(Long targetUserId, Long authenticatedUserId) {
        if (authenticatedUserId != null && authenticatedUserId.equals(targetUserId)) {
            throw new RuntimeException("Impossible de supprimer le compte de la session en cours");
        }
    }

    private void deleteUserSafely(User user, String constraintMessage) {
        try {
            userRepository.delete(user);
            userRepository.flush();
        } catch (DataIntegrityViolationException exception) {
            throw new RuntimeException(constraintMessage);
        }
    }

    private UserResponse mapToResponse(User user) {
        return new UserResponse(
                user.getId(),
                user.getMatricule(),
                user.getEmail(),
                user.getRole(),
                user.getUserPermissions()
        );
    }
}

