import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';

import { AuthSessionService } from './services/auth-session.service';
import { ManagedPermission } from './models/user.model';

export const authGuard: CanActivateFn = () => {
  const authSessionService = inject(AuthSessionService);
  const router = inject(Router);

  if (authSessionService.ensureValidSession()) {
    return true;
  }

  return router.createUrlTree(['/auth']);
};

export const guestGuard: CanActivateFn = () => {
  const authSessionService = inject(AuthSessionService);
  const router = inject(Router);

  if (!authSessionService.ensureValidSession()) {
    return true;
  }

  return router.createUrlTree(['/events']);
};

export const superAdminGuard: CanActivateFn = () => {
  const authSessionService = inject(AuthSessionService);
  const router = inject(Router);

  if (!authSessionService.ensureValidSession()) {
    return router.createUrlTree(['/auth']);
  }

  return authSessionService.profileType() === 'SUPERADMIN'
    ? true
    : router.createUrlTree(['/users']);
};

export const adminOrSuperAdminGuard: CanActivateFn = () => {
  const authSessionService = inject(AuthSessionService);
  const router = inject(Router);

  if (!authSessionService.ensureValidSession()) {
    return router.createUrlTree(['/auth']);
  }

  const profileType = authSessionService.profileType();
  return profileType === 'ADMIN' || profileType === 'SUPERADMIN'
    ? true
    : router.createUrlTree(['/events']);
};

const hasManagementPermission = (
  authSessionService: AuthSessionService,
  permission: ManagedPermission
): boolean => {
  const profileType = authSessionService.profileType();

  if (profileType === 'ADMIN' || profileType === 'SUPERADMIN') {
    return true;
  }

  return profileType === 'MEMBRE_AMICALE'
    && authSessionService.permissions().includes(permission);
};

export const eventManagementGuard: CanActivateFn = () => {
  const authSessionService = inject(AuthSessionService);
  const router = inject(Router);

  if (!authSessionService.ensureValidSession()) {
    return router.createUrlTree(['/auth']);
  }

  return hasManagementPermission(authSessionService, 'MANAGE_EVENTS')
    ? true
    : router.createUrlTree(['/event-catalog']);
};

export const surveyManagementGuard: CanActivateFn = () => {
  const authSessionService = inject(AuthSessionService);
  const router = inject(Router);

  if (!authSessionService.ensureValidSession()) {
    return router.createUrlTree(['/auth']);
  }

  return hasManagementPermission(authSessionService, 'MANAGE_SURVEYS')
    ? true
    : router.createUrlTree(['/surveys/vote']);
};

export const registrationManagementGuard: CanActivateFn = () => {
  const authSessionService = inject(AuthSessionService);
  const router = inject(Router);

  if (!authSessionService.ensureValidSession()) {
    return router.createUrlTree(['/auth']);
  }

  return hasManagementPermission(authSessionService, 'MANAGE_EVENTS')
    ? true
    : router.createUrlTree(['/my-registrations']);
};
