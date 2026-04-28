import { computed, Injectable, signal } from '@angular/core';

import { UserRole } from '../models/admin.model';
import { ManagedPermission } from '../models/user.model';

@Injectable({
  providedIn: 'root'
})
export class AuthSessionService {
  private readonly matriculeStorageKey = 'star_amicale_matricule';
  private readonly profileIdStorageKey = 'star_amicale_profile_id';
  private readonly profileTypeStorageKey = 'star_amicale_profile_type';
  private readonly permissionsStorageKey = 'star_amicale_permissions';
  private readonly tokenStorageKey = 'star_amicale_token';
  private readonly expiryStorageKey = 'star_amicale_token_expiry';
  private readonly sessionDurationMs = 12 * 60 * 60 * 1000;

  readonly matricule = signal(this.readStoredMatricule());
  readonly profileId = signal(this.readStoredProfileId());
  readonly profileType = signal(this.readStoredProfileType());
  readonly permissions = signal(this.readStoredPermissions());
  readonly token = signal(this.readStoredToken());
  readonly expiresAt = signal(this.readStoredExpiry());
  readonly isAuthenticated = computed(() => {
    const token = this.token();
    const matricule = this.matricule();
    const expiresAt = this.expiresAt();

    if (!token || !matricule || !expiresAt) {
      return false;
    }

    return Date.now() < expiresAt;
  });

  ensureValidSession(): boolean {
    const authenticated = this.isAuthenticated();

    if (!authenticated && (this.token() || this.matricule() || this.expiresAt())) {
      this.clear();
    }

    return authenticated;
  }

  login(session: {
    matricule: string;
    profileId: number;
    profileType: UserRole;
    permissions?: ManagedPermission[];
    token: string;
    expiresAt?: number;
  }): void {
    const normalized = session.matricule.trim();
    const token = session.token.trim();
    const expiresAt = session.expiresAt ?? Date.now() + this.sessionDurationMs;
    const permissions = this.normalizePermissions(session.permissions);

    this.matricule.set(normalized);
    this.profileId.set(session.profileId);
    this.profileType.set(session.profileType);
    this.permissions.set(permissions);
    this.token.set(token);
    this.expiresAt.set(expiresAt);

    localStorage.setItem(this.matriculeStorageKey, normalized);
    localStorage.setItem(this.profileIdStorageKey, String(session.profileId));
    localStorage.setItem(this.profileTypeStorageKey, session.profileType);
    localStorage.setItem(this.permissionsStorageKey, JSON.stringify(permissions));
    localStorage.setItem(this.tokenStorageKey, token);
    localStorage.setItem(this.expiryStorageKey, String(expiresAt));
  }

  clear(): void {
    this.matricule.set('');
    this.profileId.set(0);
    this.profileType.set(null);
    this.permissions.set([]);
    this.token.set('');
    this.expiresAt.set(0);
    localStorage.removeItem(this.matriculeStorageKey);
    localStorage.removeItem(this.profileIdStorageKey);
    localStorage.removeItem(this.profileTypeStorageKey);
    localStorage.removeItem(this.permissionsStorageKey);
    localStorage.removeItem(this.tokenStorageKey);
    localStorage.removeItem(this.expiryStorageKey);
  }

  private readStoredMatricule(): string {
    return localStorage.getItem(this.matriculeStorageKey) ?? '';
  }

  private readStoredToken(): string {
    return localStorage.getItem(this.tokenStorageKey) ?? '';
  }

  private readStoredProfileId(): number {
    const rawValue = localStorage.getItem(this.profileIdStorageKey);
    return rawValue ? Number(rawValue) : 0;
  }

  private readStoredProfileType(): UserRole | null {
    const rawValue = localStorage.getItem(this.profileTypeStorageKey);
    return rawValue === 'ADMIN'
      || rawValue === 'SUPERADMIN'
      || rawValue === 'MEMBRE_AMICALE'
      || rawValue === 'ADHERENT'
      ? rawValue
      : null;
  }

  private readStoredPermissions(): ManagedPermission[] {
    const rawValue = localStorage.getItem(this.permissionsStorageKey);

    if (!rawValue) {
      return [];
    }

    try {
      const parsedValue = JSON.parse(rawValue);
      return this.normalizePermissions(Array.isArray(parsedValue) ? parsedValue : []);
    } catch {
      return [];
    }
  }

  private readStoredExpiry(): number {
    const rawValue = localStorage.getItem(this.expiryStorageKey);
    return rawValue ? Number(rawValue) : 0;
  }

  private normalizePermissions(permissions?: unknown[]): ManagedPermission[] {
    const normalized = (permissions ?? []).filter(
      (permission): permission is ManagedPermission =>
        permission === 'MANAGE_EVENTS' || permission === 'MANAGE_SURVEYS'
    );

    return Array.from(new Set(normalized));
  }
}
