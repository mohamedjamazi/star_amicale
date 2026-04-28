import { CommonModule } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { Component, computed, effect, inject, signal } from '@angular/core';
import { Router } from '@angular/router';

import { EventItem } from '../../models/event.model';
import { AuthSessionService } from '../../services/auth-session.service';
import { EventService } from '../../services/event.service';
import { RegistrationService } from '../../services/registration.service';
import { ToastService } from '../../services/toast.service';

@Component({
  selector: 'app-event-catalog',
  imports: [CommonModule],
  templateUrl: './event-catalog.component.html',
  styleUrl: './event-catalog.component.scss'
})
export class EventCatalogComponent {
  private readonly authSessionService = inject(AuthSessionService);
  private readonly eventService = inject(EventService);
  private readonly registrationService = inject(RegistrationService);
  private readonly router = inject(Router);
  private readonly toastService = inject(ToastService);
  private readonly fallbackImageUrl =
    'https://images.unsplash.com/photo-1511578314322-379afb476865?auto=format&fit=crop&w=1200&q=80';

  readonly events = signal<EventItem[]>([]);
  readonly loading = signal(true);
  readonly errorMessage = signal('');
  readonly registeringId = signal<number | null>(null);
  readonly registerModalOpen = signal(false);
  readonly eventIdToRegister = signal<number | null>(null);
  readonly searchTerm = signal('');
  readonly currentPage = signal(1);
  readonly currentImageIndexes = signal<Record<number, number>>({});
  readonly registeredEventIds = signal<number[]>([]);
  readonly selectedPaymentMethod = signal<'COMPTANT' | 'ECHEANCE' | null>(null);
  readonly paymentSelectionError = signal('');

  readonly pageSize = 6;
  readonly eventToRegister = computed(() =>
    this.events().find((event) => event.id === this.eventIdToRegister()) ?? null
  );

  readonly totalAvailablePlaces = computed(() =>
    this.events().reduce((total, event) => total + event.availablePlaces, 0)
  );

  readonly openRegistrationCount = computed(() =>
    this.events().filter((event) => this.isRegistrationOpen(event) && event.availablePlaces > 0).length
  );

  readonly registrationProgressRatio = computed(() => {
    const totalEvents = this.events().length;
    if (!totalEvents) {
      return 0;
    }

    return (this.openRegistrationCount() / totalEvents) * 100;
  });

  readonly nextClosingEvent = computed(() => {
    const today = this.getToday();

    return this.events()
      .filter((event) => this.isRegistrationOpen(event) && event.availablePlaces > 0)
      .map((event) => ({
        event,
        daysLeft: Math.ceil(
          (this.normalizeDate(event.registrationEndDate).getTime() - today.getTime()) / (1000 * 60 * 60 * 24)
        )
      }))
      .filter((entry) => entry.daysLeft >= 0)
      .sort((a, b) => a.daysLeft - b.daysLeft)[0] ?? null;
  });

  readonly filteredEvents = computed(() => {
    const term = this.searchTerm().trim().toLowerCase();

    if (!term) {
      return this.events();
    }

    return this.events().filter((event) =>
      event.name.toLowerCase().includes(term) ||
      event.description.toLowerCase().includes(term)
    );
  });

  readonly totalPages = computed(() => Math.max(1, Math.ceil(this.filteredEvents().length / this.pageSize)));

  readonly paginatedEvents = computed(() => {
    const page = this.currentPage();
    const start = (page - 1) * this.pageSize;
    return this.filteredEvents().slice(start, start + this.pageSize);
  });

  readonly pageNumbers = computed(() =>
    Array.from({ length: this.totalPages() }, (_, index) => index + 1)
  );

  constructor() {
    this.loadEvents();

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

  loadEvents(): void {
    this.loading.set(true);
    this.errorMessage.set('');

    this.eventService.getEvents().subscribe({
      next: (events) => {
        this.events.set(events);
        this.currentImageIndexes.set(
          events.reduce<Record<number, number>>((indexes, event) => {
            indexes[event.id] = 0;
            return indexes;
          }, {})
        );
        this.loading.set(false);
        this.loadMyRegistrations();
      },
      error: () => {
        this.errorMessage.set(
          'Impossible de charger les evenements. Verifie que le backend Spring Boot tourne sur http://localhost:8080.'
        );
        this.loading.set(false);
      }
    });
  }

  loadMyRegistrations(): void {
    const token = this.authSessionService.token().trim();
    if (!token) {
      this.registeredEventIds.set([]);
      return;
    }

    this.registrationService.getMyRegistrations(token).subscribe({
      next: (registrations) => {
        this.registeredEventIds.set(
          registrations
            .filter((registration) =>
              registration.status === 'PENDING'
              || registration.status === 'CONFIRMED'
              || registration.cancellationStatus === 'REQUESTED'
              || registration.cancellationStatus === 'REJECTED'
            )
            .map((registration) => registration.eventId)
        );
      },
      error: () => {
        this.registeredEventIds.set([]);
      }
    });
  }

  getEventImages(event: EventItem): string[] {
    const imageUrls = event.imageUrls?.length ? event.imageUrls : event.imageUrl ? [event.imageUrl] : [];
    return imageUrls.length
      ? imageUrls.map((imageUrl) => `${this.eventService.apiBaseUrl}${imageUrl}`)
      : [this.fallbackImageUrl];
  }

  getCurrentImageUrl(event: EventItem): string {
    const images = this.getEventImages(event);
    const currentIndex = this.currentImageIndexes()[event.id] ?? 0;
    return images[currentIndex] ?? images[0];
  }

  getCurrentImageIndex(event: EventItem): number {
    return this.currentImageIndexes()[event.id] ?? 0;
  }

  showPreviousImage(event: EventItem): void {
    const images = this.getEventImages(event);
    const currentIndex = this.getCurrentImageIndex(event);
    const previousIndex = (currentIndex - 1 + images.length) % images.length;
    this.setCurrentImageIndex(event.id, previousIndex);
  }

  showNextImage(event: EventItem): void {
    const images = this.getEventImages(event);
    const currentIndex = this.getCurrentImageIndex(event);
    const nextIndex = (currentIndex + 1) % images.length;
    this.setCurrentImageIndex(event.id, nextIndex);
  }

  selectImage(eventId: number, index: number): void {
    this.setCurrentImageIndex(eventId, index);
  }

  hasMultipleImages(event: EventItem): boolean {
    return this.getEventImages(event).length > 1;
  }

  formatDate(value: string): string {
    return new Intl.DateTimeFormat('fr-FR', {
      day: '2-digit',
      month: 'long',
      year: 'numeric'
    }).format(new Date(value));
  }

  formatDateRange(startDate: string, endDate: string): string {
    const formatter = new Intl.DateTimeFormat('fr-FR', {
      day: '2-digit',
      month: 'short'
    });

    return `${formatter.format(new Date(startDate))} - ${formatter.format(new Date(endDate))}`;
  }

  getAvailabilityLabel(event: EventItem): string {
    if (event.availablePlaces <= 5) {
      return 'Dernieres places';
    }

    if (event.availablePlaces <= 15) {
      return 'Places limitees';
    }

    return 'Places libres';
  }

  formatPrice(value: number): string {
    return value > 0 ? `${value} DT` : 'Gratuit';
  }

  viewEvent(eventId: number): void {
    this.router.navigate(['/evenements', eventId]);
  }

  isRegistered(eventId: number): boolean {
    return this.registeredEventIds().includes(eventId);
  }

  isRegistrationOpen(event: EventItem): boolean {
    const today = this.getToday();
    const startDate = this.normalizeDate(event.registrationStartDate);
    const endDate = this.normalizeDate(event.registrationEndDate);

    return today >= startDate && today <= endDate;
  }

  getRegistrationStatusLabel(event: EventItem): string {
    const today = this.getToday();
    const startDate = this.normalizeDate(event.registrationStartDate);
    const endDate = this.normalizeDate(event.registrationEndDate);

    if (today < startDate) {
      const daysBeforeOpen = Math.ceil((startDate.getTime() - today.getTime()) / (1000 * 60 * 60 * 24));
      return daysBeforeOpen <= 1 ? 'Inscription demain' : `Inscription dans ${daysBeforeOpen} jours`;
    }

    if (today > endDate) {
      return 'Inscriptions cloturees';
    }

    const daysLeft = Math.ceil((endDate.getTime() - today.getTime()) / (1000 * 60 * 60 * 24));
    if (daysLeft <= 0) {
      return "Dernier jour d'inscription";
    }

    return daysLeft === 1 ? '1 jour restant' : `${daysLeft} jours restants`;
  }

  getRegistrationProgress(event: EventItem): number {
    const today = this.getToday();
    const startDate = this.normalizeDate(event.registrationStartDate);
    const endDate = this.normalizeDate(event.registrationEndDate);
    const totalDays = Math.max(1, Math.ceil((endDate.getTime() - startDate.getTime()) / (1000 * 60 * 60 * 24)));

    if (today <= startDate) {
      return 0;
    }

    if (today >= endDate) {
      return 100;
    }

    const elapsedDays = Math.ceil((today.getTime() - startDate.getTime()) / (1000 * 60 * 60 * 24));
    return Math.min(100, Math.max(0, (elapsedDays / totalDays) * 100));
  }

  getHeroRegistrationTitle(): string {
    const openCount = this.openRegistrationCount();

    if (openCount === 0) {
      return 'Aucune inscription ouverte';
    }

    return openCount === 1 ? '1 inscription ouverte' : `${openCount} inscriptions ouvertes`;
  }

  getHeroRegistrationSubtitle(): string {
    const nextClosing = this.nextClosingEvent();

    if (!nextClosing) {
      return 'Aucun delai actif pour le moment';
    }

    if (nextClosing.daysLeft <= 0) {
      return `Cloture aujourd'hui pour ${nextClosing.event.name}`;
    }

    if (nextClosing.daysLeft === 1) {
      return `Cloture demain pour ${nextClosing.event.name}`;
    }

    return `Cloture dans ${nextClosing.daysLeft} jours pour ${nextClosing.event.name}`;
  }

  getRegistrationButtonLabel(event: EventItem): string {
    const today = this.getToday();
    const startDate = this.normalizeDate(event.registrationStartDate);
    const endDate = this.normalizeDate(event.registrationEndDate);

    if (this.registeringId() === event.id) {
      return 'Inscription...';
    }

    if (this.isRegistered(event.id)) {
      return 'Deja inscrit';
    }

    if (event.availablePlaces <= 0) {
      return 'Complet';
    }

    if (today < startDate) {
      return 'Inscriptions a venir';
    }

    if (today > endDate) {
      return 'Inscriptions fermees';
    }

    return "S'inscrire";
  }

  requestRegistration(eventId: number): void {
    const event = this.events().find((item) => item.id === eventId);

    if (!event || this.isRegistered(eventId) || this.registeringId() !== null || !this.isRegistrationOpen(event)) {
      return;
    }

    this.eventIdToRegister.set(eventId);
    this.selectedPaymentMethod.set(this.getDefaultPaymentMethod(event));
    this.paymentSelectionError.set('');
    this.registerModalOpen.set(true);
  }

  cancelRegistration(): void {
    if (this.registeringId() !== null) {
      return;
    }

    this.registerModalOpen.set(false);
    this.eventIdToRegister.set(null);
    this.selectedPaymentMethod.set(null);
    this.paymentSelectionError.set('');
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

  confirmRegistration(): void {
    const event = this.eventToRegister();
    const token = this.authSessionService.token().trim();
    const paymentMethod = this.selectedPaymentMethod();

    if (!event || !token) {
      this.cancelRegistration();
      return;
    }

    if (!paymentMethod) {
      this.paymentSelectionError.set('Choisis un mode de paiement avant de confirmer.');
      return;
    }

    this.registerModalOpen.set(false);
    this.registeringId.set(event.id);

    this.registrationService.createRegistration(event.id, paymentMethod, token).subscribe({
      next: () => {
        this.registeredEventIds.update((registeredIds) =>
          registeredIds.includes(event.id) ? registeredIds : [...registeredIds, event.id]
        );
        this.registeringId.set(null);
        this.eventIdToRegister.set(null);
        this.selectedPaymentMethod.set(null);
        this.paymentSelectionError.set('');
        this.toastService.success(
          'Demande envoyee',
          `Ton inscription pour "${event.name}" est en attente de confirmation.`
        );
      },
      error: (error: HttpErrorResponse) => {
        this.registeringId.set(null);
        this.eventIdToRegister.set(null);
        this.selectedPaymentMethod.set(null);
        this.paymentSelectionError.set('');
        this.toastService.error('Inscription impossible', this.extractErrorMessage(error));
      }
    });
  }

  supportsCashPayment(event: EventItem): boolean {
    return event.paymentMethod === 'COMPTANT' || event.paymentMethod === 'COMPTANT_ECHEANCE';
  }

  supportsInstallmentPayment(event: EventItem): boolean {
    return event.paymentMethod === 'ECHEANCE' || event.paymentMethod === 'COMPTANT_ECHEANCE';
  }

  getInstallmentPaymentLabel(event: EventItem): string {
    return event.installmentMonths
      ? `Echeance sur ${event.installmentMonths} mois${event.installmentAmount ? ` (${event.installmentAmount} DT / mois)` : ''}`
      : 'Echeance';
  }

  getCashPaymentLabel(event: EventItem): string {
    return event.price > 0 ? `Comptant (${event.price} DT)` : 'Comptant';
  }

  choosePaymentMethod(paymentMethod: 'COMPTANT' | 'ECHEANCE'): void {
    this.selectedPaymentMethod.set(paymentMethod);
    this.paymentSelectionError.set('');
  }

  private getDefaultPaymentMethod(event: EventItem): 'COMPTANT' | 'ECHEANCE' | null {
    if (this.supportsCashPayment(event)) {
      return 'COMPTANT';
    }

    if (this.supportsInstallmentPayment(event)) {
      return 'ECHEANCE';
    }

    return null;
  }

  private setCurrentImageIndex(eventId: number, index: number): void {
    this.currentImageIndexes.update((indexes) => ({
      ...indexes,
      [eventId]: index
    }));
  }

  private getToday(): Date {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    return today;
  }

  private normalizeDate(value: string): Date {
    const date = new Date(value);
    date.setHours(0, 0, 0, 0);
    return date;
  }

  private extractErrorMessage(error: HttpErrorResponse): string {
    if (typeof error.error === 'string' && error.error.trim()) {
      return error.error;
    }

    if (error.error?.message) {
      return error.error.message;
    }

    return "L'inscription n'a pas pu etre enregistree. Merci de reessayer.";
  }
}
