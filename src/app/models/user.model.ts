export type ManagedUserRole = 'MEMBRE_AMICALE' | 'ADHERENT';
export type ManagedPermission = 'MANAGE_SURVEYS' | 'MANAGE_EVENTS';

export interface UserItem {
  id: number;
  matricule: string;
  email: string;
  role: ManagedUserRole;
  userPermissions: ManagedPermission[];
}

export interface UserCreatePayload {
  matricule: string;
  password: string;
  email: string;
  role: ManagedUserRole;
  userPermissions: ManagedPermission[];
}

export interface UserUpdatePayload {
  matricule: string;
  password: string;
  email: string;
  role: ManagedUserRole;
  userPermissions: ManagedPermission[];
}
