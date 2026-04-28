export type UserRole = 'ADMIN' | 'SUPERADMIN' | 'MEMBRE_AMICALE' | 'ADHERENT';

export interface AdminItem {
  id: number;
  matricule: string;
  email: string;
  role: UserRole;
}

export interface AdminCreatePayload {
  matricule: string;
  password: string;
  email: string;
  role: Extract<UserRole, 'ADMIN' | 'SUPERADMIN'>;
}

export interface AdminUpdatePayload {
  matricule: string;
  password: string;
  email: string;
  role: Extract<UserRole, 'ADMIN' | 'SUPERADMIN'>;
}
