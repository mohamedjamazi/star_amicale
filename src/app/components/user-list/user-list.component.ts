import { CommonModule } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { Component, computed, effect, inject, signal } from '@angular/core';
import { Router } from '@angular/router';

import { UserItem } from '../../models/user.model';
import { AuthSessionService } from '../../services/auth-session.service';
import { ToastService } from '../../services/toast.service';
import { UserService } from '../../services/user.service';

@Component({
  selector: 'app-user-list',
  imports: [CommonModule],
  templateUrl: './user-list.component.html',
  styleUrl: './user-list.component.scss'
})
export class UserListComponent {
  private readonly userService = inject(UserService);
  private readonly router = inject(Router);
  private readonly toastService = inject(ToastService);
  private readonly authSessionService = inject(AuthSessionService);

  readonly users = signal<UserItem[]>([]);
  readonly loading = signal(true);
  readonly errorMessage = signal('');
  readonly deletingId = signal<number | null>(null);
  readonly deleteModalOpen = signal(false);
  readonly userIdToDelete = signal<number | null>(null);
  readonly searchTerm = signal('');
  readonly currentPage = signal(1);

  readonly pageSize = 6;
  readonly currentProfileId = this.authSessionService.profileId;

  readonly membreCount = computed(() => this.users().filter((user) => user.role === 'MEMBRE_AMICALE').length);

  readonly filteredUsers = computed(() => {
    const term = this.searchTerm().trim().toLowerCase();

    if (!term) {
      return this.users();
    }

    return this.users().filter((user) =>
      user.matricule.toLowerCase().includes(term) ||
      user.email.toLowerCase().includes(term) ||
      this.formatRole(user.role).toLowerCase().includes(term)
    );
  });

  readonly totalPages = computed(() => Math.max(1, Math.ceil(this.filteredUsers().length / this.pageSize)));

  readonly paginatedUsers = computed(() => {
    const start = (this.currentPage() - 1) * this.pageSize;
    return this.filteredUsers().slice(start, start + this.pageSize);
  });

  readonly pageNumbers = computed(() => Array.from({ length: this.totalPages() }, (_, index) => index + 1));

  constructor() {
    this.loadUsers();

    effect(() => {
      this.searchTerm();
      this.currentPage.set(1);
    });

    effect(() => {
      if (this.currentPage() > this.totalPages()) {
        this.currentPage.set(this.totalPages());
      }
    });
  }

  loadUsers(): void {
    this.loading.set(true);
    this.errorMessage.set('');

    this.userService.getUsers().subscribe({
      next: (users) => {
        this.users.set(users);
        this.loading.set(false);
      },
      error: () => {
        this.errorMessage.set(
          'Impossible de charger les utilisateurs. Verifie que le backend Spring Boot tourne sur http://localhost:8080.'
        );
        this.loading.set(false);
      }
    });
  }

  createUser(): void {
    this.router.navigate(['/users/create']);
  }

  editUser(userId: number): void {
    this.router.navigate(['/users', userId, 'edit']);
  }

  requestDelete(userId: number): void {
    if (this.isCurrentUser(userId)) {
      this.errorMessage.set('Impossible de supprimer le compte de la session en cours');
      return;
    }

    this.userIdToDelete.set(userId);
    this.deleteModalOpen.set(true);
  }

  cancelDelete(): void {
    this.deleteModalOpen.set(false);
    this.userIdToDelete.set(null);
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

  formatRole(role: UserItem['role']): string {
    return role === 'MEMBRE_AMICALE' ? 'Membre amicale' : 'Adherent';
  }

  formatPermission(permission: string): string {
    return permission === 'MANAGE_SURVEYS' ? 'Sondages' : 'Evenements';
  }

  confirmDelete(): void {
    const userId = this.userIdToDelete();
    if (userId === null) {
      return;
    }

    this.deleteModalOpen.set(false);
    this.deletingId.set(userId);

    this.userService.deleteUser(userId).subscribe({
      next: () => {
        this.users.update((users) => users.filter((user) => user.id !== userId));
        this.deletingId.set(null);
        this.userIdToDelete.set(null);
        this.toastService.success('Suppression reussie', `L'utilisateur #${userId} a bien ete supprime.`);
      },
      error: (error: HttpErrorResponse) => {
        this.errorMessage.set(this.getDeleteErrorMessage(error));
        this.deletingId.set(null);
        this.userIdToDelete.set(null);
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

  isCurrentUser(userId: number): boolean {
    return this.currentProfileId() === userId;
  }
}
