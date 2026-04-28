import { Component, inject, signal } from '@angular/core';
import { Router, RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { finalize } from 'rxjs';

import { AuthService } from '../../services/auth.service';
import { AuthSessionService } from '../../services/auth-session.service';
import { ToastService } from '../../services/toast.service';

@Component({
  selector: 'app-admin-layout',
  imports: [RouterOutlet, RouterLink, RouterLinkActive],
  templateUrl: './admin-layout.component.html',
  styleUrl: './admin-layout.component.scss'
})
export class AdminLayoutComponent {
  private static readonly SECTION_KEYS = [
    'events',
    'surveys',
    'users',
    'registrations',
    'elections',
    'account'
  ] as const;

  private readonly authService = inject(AuthService);
  private readonly authSessionService = inject(AuthSessionService);
  private readonly router = inject(Router);
  private readonly toastService = inject(ToastService);
  readonly sidebarCollapsed = signal(false);
  readonly profileMenuOpen = signal(false);
  readonly connectedMatricule = this.authSessionService.matricule;
  readonly connectedRole = this.authSessionService.profileType;
  readonly connectedPermissions = this.authSessionService.permissions;
  readonly openSections = signal<Record<string, boolean>>(this.buildSectionsState(null));
  readonly canManageEvents = () => this.hasManagementPermission('MANAGE_EVENTS');
  readonly canManageSurveys = () => this.hasManagementPermission('MANAGE_SURVEYS');
  readonly canManageAdmins = () => this.connectedRole() === 'SUPERADMIN';
  readonly canManageUsers = () => this.connectedRole() === 'ADMIN' || this.connectedRole() === 'SUPERADMIN';
  readonly canManageElections = () => this.connectedRole() === 'ADMIN' || this.connectedRole() === 'SUPERADMIN';
  readonly canManageRegistrations = () => this.hasManagementPermission('MANAGE_EVENTS');

  roleLabel(): string {
    switch (this.connectedRole()) {
      case 'SUPERADMIN':
        return 'Superadmin';
      case 'ADMIN':
        return 'Admin';
      case 'MEMBRE_AMICALE':
        return 'Membre amicale';
      case 'ADHERENT':
        return 'Adherent';
      default:
        return 'Compte';
    }
  }

  roleIcon(): string {
    switch (this.connectedRole()) {
      case 'SUPERADMIN':
        return 'workspace_premium';
      case 'ADMIN':
        return 'admin_panel_settings';
      case 'MEMBRE_AMICALE':
        return 'groups';
      case 'ADHERENT':
        return 'badge';
      default:
        return 'person';
    }
  }

  toggleSidebar(): void {
    this.sidebarCollapsed.update((value) => !value);
  }

  toggleSection(section: string): void {
    if (this.sidebarCollapsed()) {
      this.sidebarCollapsed.set(false);
    }

    this.openSections.update((sections) => ({
      ...sections,
      [section]: !sections[section]
    }));
  }

  isSectionOpen(section: string): boolean {
    return !!this.openSections()[section];
  }

  toggleProfileMenu(): void {
    this.profileMenuOpen.update((value) => !value);
  }

  logout(): void {
    const token = this.authSessionService.token().trim();

    const closeSession = () => {
      this.authSessionService.clear();
      this.profileMenuOpen.set(false);
      this.toastService.info('Deconnexion', 'Vous avez ete deconnecte avec succes.');
      void this.router.navigate(['/auth']);
    };

    if (!token) {
      closeSession();
      return;
    }

    this.authService.logout(token)
      .pipe(finalize(closeSession))
      .subscribe({
        error: () => undefined
      });
  }

  private hasManagementPermission(permission: 'MANAGE_EVENTS' | 'MANAGE_SURVEYS'): boolean {
    const role = this.connectedRole();

    if (role === 'ADMIN' || role === 'SUPERADMIN') {
      return true;
    }

    return role === 'MEMBRE_AMICALE' && this.connectedPermissions().includes(permission);
  }

  private buildSectionsState(activeSection: string | null): Record<string, boolean> {
    return AdminLayoutComponent.SECTION_KEYS.reduce<Record<string, boolean>>((sections, section) => {
      sections[section] = section === activeSection;
      return sections;
    }, {});
  }
}
