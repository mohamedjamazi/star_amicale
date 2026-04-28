import { UserRole } from './admin.model';
import { ManagedPermission } from './user.model';

export interface AuthenticatedUser {
  id: number;
  matricule: string;
  email: string;
  role: UserRole;
  userPermissions: ManagedPermission[];
}

export interface LoginPayload {
  matricule: string;
  password: string;
}

export interface AuthResponse {
  token: string;
  expiresAt: number;
  user: AuthenticatedUser;
}

export interface ProfileUpdatePayload {
  email: string;
  currentPassword: string;
  newPassword: string;
}

export interface ForgotPasswordPayload {
  email: string;
}

export interface ResetPasswordPayload {
  token: string;
  newPassword: string;
}
