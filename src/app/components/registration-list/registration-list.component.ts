import { CommonModule } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { Component, computed, inject, signal } from '@angular/core';

import { RegistrationItem } from '../../models/registration.model';
import { RegistrationService } from '../../services/registration.service';
import { ToastService } from '../../services/toast.service';

@Component({
  selector: 'app-registration-list',
  imports: [CommonModule],
  templateUrl: './registration-list.component.html',
  styleUrl: './registration-list.component.scss'
})
export class RegistrationListComponent {
  private readonly registrationService = inject(RegistrationService);
  private readonly toastService = inject(ToastService);

  readonly registrations = signal<RegistrationItem[]>([]);
  readonly loading = signal(true);
  readonly errorMessage = signal('');
  readonly deletingId = signal<number | null>(null);
  readonly reviewingId = signal<number | null>(null);
  readonly deleteModalOpen = signal(false);
  readonly registrationToDelete = signal<RegistrationItem | null>(null);
  readonly exportingEventId = signal<number | null>(null);
  readonly searchTerm = signal('');
  readonly statusFilter = signal<'ALL' | 'PENDING' | 'CONFIRMED' | 'REJECTED'>('ALL');
  readonly openedEventIds = signal<number[]>([]);

  readonly pendingCount = computed(() =>
    this.registrations().filter((registration) => registration.status === 'PENDING').length
  );

  readonly confirmedCount = computed(() =>
    this.registrations().filter((registration) => registration.status === 'CONFIRMED').length
  );

  readonly cancelledCount = computed(() =>
    this.registrations().filter((registration) => registration.cancellationStatus === 'CANCELLED').length
  );

  readonly filteredRegistrations = computed(() => {
    const term = this.searchTerm().trim().toLowerCase();
    const status = this.statusFilter();

    return this.registrations().filter((registration) => {
      const matchesStatus = status === 'ALL' || registration.status === status;
      const matchesTerm = !term
        || registration.eventName.toLowerCase().includes(term)
        || registration.userMatricule.toLowerCase().includes(term)
        || registration.userEmail.toLowerCase().includes(term);

      return matchesStatus && matchesTerm;
    });
  });

  readonly groupedRegistrations = computed(() => {
    const groups = new Map<number, {
      eventId: number;
      eventName: string;
      startDate: string;
      endDate: string;
      price: number;
      registrations: RegistrationItem[];
    }>();

    for (const registration of this.filteredRegistrations()) {
      const existingGroup = groups.get(registration.eventId);

      if (existingGroup) {
        existingGroup.registrations.push(registration);
        continue;
      }

      groups.set(registration.eventId, {
        eventId: registration.eventId,
        eventName: registration.eventName,
        startDate: registration.startDate,
        endDate: registration.endDate,
        price: registration.price,
        registrations: [registration]
      });
    }

    return Array.from(groups.values()).sort((left, right) =>
      new Date(left.startDate).getTime() - new Date(right.startDate).getTime()
    );
  });

  constructor() {
    this.loadRegistrations();
  }

  loadRegistrations(): void {
    this.loading.set(true);
    this.errorMessage.set('');

    this.registrationService.getAllRegistrations().subscribe({
      next: (registrations) => {
        this.registrations.set(registrations);
        this.openedEventIds.set(
          Array.from(new Set(registrations.map((registration) => registration.eventId)))
        );
        this.loading.set(false);
      },
      error: () => {
        this.errorMessage.set("Impossible de charger les inscriptions pour le moment.");
        this.loading.set(false);
      }
    });
  }

  setStatusFilter(value: 'ALL' | 'PENDING' | 'CONFIRMED' | 'REJECTED'): void {
    this.statusFilter.set(value);
  }

  approveRegistration(registration: RegistrationItem): void {
    if (registration.status !== 'PENDING' || this.reviewingId() === registration.id) {
      return;
    }

    this.reviewingId.set(registration.id);
    this.registrationService.approveRegistration(registration.id).subscribe({
      next: (updatedRegistration) => {
        this.registrations.update((items) =>
          items.map((item) => item.id === updatedRegistration.id ? updatedRegistration : item)
        );
        this.reviewingId.set(null);
        this.toastService.success('Inscription acceptee', `La demande de ${registration.userMatricule} a ete acceptee.`);
      },
      error: (error: HttpErrorResponse) => {
        this.reviewingId.set(null);
        this.toastService.error('Action impossible', this.extractErrorMessage(error));
      }
    });
  }

  rejectRegistration(registration: RegistrationItem): void {
    if (registration.status !== 'PENDING' || this.reviewingId() === registration.id) {
      return;
    }

    this.reviewingId.set(registration.id);
    this.registrationService.rejectRegistration(registration.id).subscribe({
      next: (updatedRegistration) => {
        this.registrations.update((items) =>
          items.map((item) => item.id === updatedRegistration.id ? updatedRegistration : item)
        );
        this.reviewingId.set(null);
        this.toastService.success('Inscription refusee', `La demande de ${registration.userMatricule} a ete refusee.`);
      },
      error: (error: HttpErrorResponse) => {
        this.reviewingId.set(null);
        this.toastService.error('Action impossible', this.extractErrorMessage(error));
      }
    });
  }

  toggleEvent(eventId: number): void {
    this.openedEventIds.update((openedIds) =>
      openedIds.includes(eventId)
        ? openedIds.filter((id) => id !== eventId)
        : [...openedIds, eventId]
    );
  }

  isEventOpen(eventId: number): boolean {
    return this.openedEventIds().includes(eventId);
  }

  requestDelete(registration: RegistrationItem): void {
    this.registrationToDelete.set(registration);
    this.deleteModalOpen.set(true);
  }

  cancelDelete(): void {
    this.deleteModalOpen.set(false);
    this.registrationToDelete.set(null);
  }

  deleteRegistration(): void {
    const registration = this.registrationToDelete();

    if (!registration) {
      return;
    }

    if (this.deletingId() === registration.id) {
      return;
    }

    this.deleteModalOpen.set(false);
    this.deletingId.set(registration.id);

    this.registrationService.deleteRegistration(registration.id).subscribe({
      next: () => {
        this.registrations.update((items) => items.filter((item) => item.id !== registration.id));
        this.deletingId.set(null);
        this.registrationToDelete.set(null);
        this.toastService.success('Inscription supprimee', `L'inscription de ${registration.userMatricule} a ete retiree.`);
      },
      error: (error: HttpErrorResponse) => {
        this.deletingId.set(null);
        this.registrationToDelete.set(null);
        this.toastService.error('Suppression impossible', this.extractErrorMessage(error));
      }
    });
  }

  exportExcel(eventId: number, eventName: string): void {
    if (this.exportingEventId() === eventId) {
      return;
    }

    this.exportingEventId.set(eventId);

    this.registrationService.exportRegistrations(eventId).subscribe({
      next: (blob) => {
        const url = window.URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = url;
        link.download = `${eventName.replace(/\s+/g, '-').toLowerCase()}-inscriptions.xlsx`;
        link.click();
        window.URL.revokeObjectURL(url);
        this.exportingEventId.set(null);
        this.toastService.success('Export termine', `La liste Excel de "${eventName}" a ete telechargee.`);
      },
      error: (error: HttpErrorResponse) => {
        this.exportingEventId.set(null);
        this.toastService.error('Export impossible', this.extractErrorMessage(error));
      }
    });
  }

  formatDate(value: string): string {
    return new Intl.DateTimeFormat('fr-FR', {
      day: '2-digit',
      month: 'long',
      year: 'numeric'
    }).format(new Date(value));
  }

  formatDateTime(value: string): string {
    return new Intl.DateTimeFormat('fr-FR', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    }).format(new Date(value));
  }

  getStatusLabel(registration: RegistrationItem): string {
    if (registration.cancellationStatus === 'REQUESTED') {
      return 'Annulation en attente';
    }

    if (registration.cancellationStatus === 'REJECTED') {
      return 'Annulation refusee';
    }

    if (registration.cancellationStatus === 'CANCELLED') {
      return 'Annulee';
    }

    const { status } = registration;
    switch (status) {
      case 'CONFIRMED':
        return 'Confirmee';
      case 'PENDING':
        return 'En attente';
      case 'REJECTED':
        return 'Refusee';
      default:
        return status;
    }
  }

  getPaymentLabel(registration: RegistrationItem): string {
    if (registration.paymentMethod === 'ECHEANCE' && registration.installmentMonths) {
      return `Echeance sur ${registration.installmentMonths} mois${registration.installmentAmount ? ` (${registration.installmentAmount} DT / mois)` : ''}`;
    }

    return 'Comptant';
  }

  private extractErrorMessage(error: HttpErrorResponse): string {
    if (typeof error.error === 'string' && error.error.trim()) {
      return error.error;
    }

    if (error.error?.message) {
      return error.error.message;
    }

    return "L'operation sur l'inscription a echoue.";
  }
}
