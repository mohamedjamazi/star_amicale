package com.star.staramicale.service;

import com.star.staramicale.entity.User;
import com.star.staramicale.entity.UserPermission;
import com.star.staramicale.entity.UserRole;
import com.star.staramicale.exception.ForbiddenException;
import org.springframework.stereotype.Service;

@Service
public class AccessControlServiceImpl implements AccessControlService {

    private final AuthService authService;

    public AccessControlServiceImpl(AuthService authService) {
        this.authService = authService;
    }

    @Override
    public User requireSuperAdmin(String authorizationHeader) {
        User user = authService.getAuthenticatedUser(authorizationHeader);
        if (user.getRole() != UserRole.SUPERADMIN) {
            throw new ForbiddenException("Acces refuse : seul le super administrateur peut effectuer cette action");
        }

        return user;
    }

    @Override
    public User requireAdminOrSuperAdmin(String authorizationHeader) {
        User user = authService.getAuthenticatedUser(authorizationHeader);
        if (user.getRole() != UserRole.ADMIN && user.getRole() != UserRole.SUPERADMIN) {
            throw new ForbiddenException("Acces refuse : cette action est reservee aux administrateurs");
        }

        return user;
    }

    @Override
    public User requireEventManagement(String authorizationHeader) {
        User user = authService.getAuthenticatedUser(authorizationHeader);
        if (canManageEverything(user)
                || hasPermission(user, UserPermission.MANAGE_EVENTS)) {
            return user;
        }

        throw new ForbiddenException("Acces refuse : vous n'avez pas la permission de gerer les evenements");
    }

    @Override
    public User requireSurveyManagement(String authorizationHeader) {
        User user = authService.getAuthenticatedUser(authorizationHeader);
        if (canManageEverything(user)
                || hasPermission(user, UserPermission.MANAGE_SURVEYS)) {
            return user;
        }

        throw new ForbiddenException("Acces refuse : vous n'avez pas la permission de gerer les sondages");
    }

    @Override
    public User requireElectionManagement(String authorizationHeader) {
        User user = authService.getAuthenticatedUser(authorizationHeader);
        if (canManageEverything(user)) {
            return user;
        }

        throw new ForbiddenException("Acces refuse : cette action est reservee aux administrateurs");
    }

    @Override
    public User requireRegistrationManagement(String authorizationHeader) {
        User user = authService.getAuthenticatedUser(authorizationHeader);
        if (canManageEverything(user)
                || hasPermission(user, UserPermission.MANAGE_EVENTS)) {
            return user;
        }

        throw new ForbiddenException("Acces refuse : vous n'avez pas la permission de gerer les inscriptions");
    }

    private boolean canManageEverything(User user) {
        return user.getRole() == UserRole.SUPERADMIN || user.getRole() == UserRole.ADMIN;
    }

    private boolean hasPermission(User user, UserPermission permission) {
        return user.getRole() == UserRole.MEMBRE_AMICALE && user.getUserPermissions().contains(permission);
    }
}
