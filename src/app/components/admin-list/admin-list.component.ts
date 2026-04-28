import { CommonModule } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { Component, computed, effect, inject, signal } from '@angular/core';
import { Router } from '@angular/router';

import { AdminItem } from '../../models/admin.model';
import { AdminService } from '../../services/admin.service';
import { AuthSessionService } from '../../services/auth-session.service';
import { ToastService } from '../../services/toast.service';

@Component({
  selector: 'app-admin-list',
  imports: [CommonModule],
  templateUrl: './admin-list.component.html',
  styleUrl: './admin-list.component.scss'
})
export class AdminListComponent {
  private readonly adminService = inject(AdminService);
  private readonly router = inject(Router);
  private readonly toastService = inject(ToastService);
  private readonly authSessionService = inject(AuthSessionService);

  readonly admins = signal<AdminItem[]>([]);
  readonly loading = signal(true);
  readonly errorMessage = signal('');
  readonly deletingId = signal<number | null>(null);
  readonly deleteModalOpen = signal(false);
  readonly adminIdToDelete = signal<number | null>(null);
  readonly searchTerm = signal('');
  readonly currentPage = signal(1);

  readonly pageSize = 6;
  readonly currentProfileId = this.authSessionService.profileId;

  readonly superAdminCount = computed(() =>
    this.admins().filter((admin) => admin.role === 'SUPERADMIN').length
  );

  readonly filteredAdmins = computed(() => {
    const term = this.searchTerm().trim().toLowerCase();

    if (!term) {
      return this.admins();
    }

    return this.admins().filter((admin) =>
      admin.matricule.toLowerCase().includes(term) ||
      admin.email.toLowerCase().includes(term) ||
      admin.role.toLowerCase().includes(term)
    );
  });

  readonly totalPages = computed(() => Math.max(1, Math.ceil(this.filteredAdmins().length / this.pageSize)));

  readonly paginatedAdmins = computed(() => {
    const page = this.currentPage();
    const start = (page - 1) * this.pageSize;
    return this.filteredAdmins().slice(start, start + this.pageSize);
  });

  readonly pageNumbers = computed(() =>
    Array.from({ length: this.totalPages() }, (_, index) => index + 1)
  );

  constructor() {
    this.loadAdmins();

    effect(() => {
      this.searchTerm();
      this.currentPage.set(1);
    });

    effect(() => {
      const totalPages = this.totalPages();
      if (this.currentPage() > totalPages) {
        this.currentPage.set(totalPages);
      }
    });
  }

  loadAdmins(): void {
    this.loading.set(true);
    this.errorMessage.set('');

    this.adminService.getAdmins().subscribe({
      next: (admins) => {
        this.admins.set(admins);
        this.loading.set(false);
      },
      error: () => {
        this.errorMessage.set(
          'Impossible de charger les admins. Verifie que le backend Spring Boot tourne sur http://localhost:8080.'
        );
        this.loading.set(false);
      }
    });
  }

  createAdmin(): void {
    this.router.navigate(['/admins/create']);
  }

  editAdmin(adminId: number): void {
    this.router.navigate(['/admins', adminId, 'edit']);
  }

  requestDelete(adminId: number): void {
    if (this.isCurrentUser(adminId)) {
      this.errorMessage.set('Impossible de supprimer le compte de la session en cours');
      return;
    }

    this.adminIdToDelete.set(adminId);
    this.deleteModalOpen.set(true);
  }

  cancelDelete(): void {
    this.deleteModalOpen.set(false);
    this.adminIdToDelete.set(null);
  }

  goToPage(page: number): void {
    if (page < 1 || page > this.totalPages()) {
      return;
    }

    this.currentPage.set(page);
  }

  previousPage(): void {
    this.goToPage(this.currentPage() - 1);
  }

  nextPage(): void {
    this.goToPage(this.currentPage() + 1);
  }

  formatRole(role: string): string {
    switch (role) {
      case 'SUPERADMIN':
        return 'Super admin';
      case 'ADMIN':
        return 'Admin';
      default:
        return role;
    }
  }

  confirmDelete(): void {
    const adminId = this.adminIdToDelete();
    if (adminId === null) {
      return;
    }

    this.deleteModalOpen.set(false);
    this.deletingId.set(adminId);

    this.adminService.deleteAdmin(adminId).subscribe({
      next: () => {
        this.admins.update((admins) => admins.filter((admin) => admin.id !== adminId));
        this.deletingId.set(null);
        this.adminIdToDelete.set(null);
        this.toastService.success('Suppression reussie', `L'admin #${adminId} a bien ete supprime.`);
      },
      error: (error: HttpErrorResponse) => {
        this.errorMessage.set(this.getDeleteErrorMessage(error));
        this.deletingId.set(null);
        this.adminIdToDelete.set(null);
      }
    });
  }

  private getDeleteErrorMessage(error: HttpErrorResponse): string {
    const errorPayload = error.error;

    if (typeof errorPayload === 'string' && errorPayload.trim()) {
      try {
        const parsed = JSON.parse(errorPayload) as { message?: string };
        if (typeof parsed.message === 'string' && parsed.message.trim()) {
          return parsed.message;
        }
      } catch {
        return errorPayload;
      }
    }

    if (typeof errorPayload?.message === 'string' && errorPayload.message.trim()) {
      return errorPayload.message;
    }

    return 'La suppression a echoue. Merci de reessayer.';
  }

  isCurrentUser(adminId: number): boolean {
    return this.currentProfileId() === adminId;
  }
}
