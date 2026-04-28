import { CommonModule } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { Component, computed, inject, signal } from '@angular/core';
import { ActivatedRoute, RouterLink } from '@angular/router';

import { EventItem } from '../../models/event.model';
import { RegistrationItem } from '../../models/registration.model';
import { AuthSessionService } from '../../services/auth-session.service';
import { EventService } from '../../services/event.service';
import { RegistrationService } from '../../services/registration.service';
import { ToastService } from '../../services/toast.service';

type EventTab = 'photos' | 'presentation' | 'infos' | 'services';

@Component({
  selector: 'app-event-details-page',
  imports: [CommonModule, RouterLink],
  templateUrl: './event-details-page.component.html',
  styleUrl: './event-details-page.component.scss'
})
export class EventDetailsPageComponent {
  private readonly route = inject(ActivatedRoute);
  private readonly authSessionService = inject(AuthSessionService);
  private readonly eventService = inject(EventService);
  private readonly registrationService = inject(RegistrationService);
  private readonly toastService = inject(ToastService);
  private readonly fallbackImageUrl =
    'https://images.unsplash.com/photo-1511578314322-379afb476865?auto=format&fit=crop&w=1200&q=80';

  readonly event = signal<EventItem | null>(null);
  readonly loading = signal(true);
  readonly errorMessage = signal('');
  readonly currentImageIndex = signal(0);
  readonly activeTab = signal<EventTab>('photos');
  readonly confirmingRegistration = signal(false);
  readonly registering = signal(false);
  readonly selectedPaymentMethod = signal<'COMPTANT' | 'ECHEANCE' | null>(null);
  readonly paymentSelectionError = signal('');
  readonly myRegistrations = signal<RegistrationItem[]>([]);

  readonly eventImages = computed(() => {
    const currentEvent = this.event();
    if (!currentEvent) {
      return [this.fallbackImageUrl];
    }

    const imageUrls = currentEvent.imageUrls?.length ? currentEvent.imageUrls : currentEvent.imageUrl ? [currentEvent.imageUrl] : [];
    return imageUrls.length
      ? imageUrls.map((imageUrl) => `${this.eventService.apiBaseUrl}${imageUrl}`)
      : [this.fallbackImageUrl];
  });

  readonly currentImage = computed(() => this.eventImages()[this.currentImageIndex()] ?? this.eventImages()[0]);

  readonly serviceBadges = computed(() => {
    const currentEvent = this.event();
    if (!currentEvent) {
      return [];
    }

    return [
      'Inscription simple',
      currentEvent.availablePlaces > 0 ? 'Places disponibles' : 'Complet',
      currentEvent.price > 0 ? `Tarif ${currentEvent.price} DT` : 'Acces libre',
      'Cadre amicale'
    ];
  });

  constructor() {
    const eventId = Number(this.route.snapshot.paramMap.get('id'));

    if (!Number.isFinite(eventId) || eventId <= 0) {
      this.errorMessage.set("L'evenement demande est introuvable.");
      this.loading.set(false);
      return;
    }

    this.loadEvent(eventId);
  }

  loadEvent(eventId: number): void {
    this.loading.set(true);
    this.errorMessage.set('');
    this.confirmingRegistration.set(false);

    this.eventService.getEventById(eventId).subscribe({
      next: (event) => {
        this.event.set(event);
        this.currentImageIndex.set(0);
        this.loading.set(false);
        this.loadMyRegistrations();
      },
      error: () => {
        this.errorMessage.set("Impossible de charger cette fiche evenement pour le moment.");
        this.loading.set(false);
      }
    });
  }

  setTab(tab: EventTab): void {
    this.activeTab.set(tab);
  }

  showPreviousImage(): void {
    const images = this.eventImages();
    const previousIndex = (this.currentImageIndex() - 1 + images.length) % images.length;
    this.currentImageIndex.set(previousIndex);
  }

  showNextImage(): void {
    const images = this.eventImages();
    const nextIndex = (this.currentImageIndex() + 1) % images.length;
    this.currentImageIndex.set(nextIndex);
  }

  selectImage(index: number): void {
    this.currentImageIndex.set(index);
  }

  register(): void {
    const currentEvent = this.event();
    const token = this.authSessionService.token().trim();

    if (!token) {
      this.toastService.error('Connexion requise', "Connecte-toi d'abord pour t'inscrire a cet evenement.");
      return;
    }

    if (
      !currentEvent
      || currentEvent.availablePlaces <= 0
      || this.registering()
      || !this.isRegistrationOpen(currentEvent)
      || this.hasActiveRegistration(currentEvent.id)
    ) {
      return;
    }

    this.selectedPaymentMethod.set(this.getDefaultPaymentMethod(currentEvent));
    this.paymentSelectionError.set('');
    this.confirmingRegistration.set(true);
  }

  closeRegistrationConfirmation(): void {
    if (this.registering()) {
      return;
    }

    this.confirmingRegistration.set(false);
    this.selectedPaymentMethod.set(null);
    this.paymentSelectionError.set('');
  }

  confirmRegistration(): void {
    const currentEvent = this.event();
    const token = this.authSessionService.token().trim();
    const paymentMethod = this.selectedPaymentMethod();

    if (!token) {
      this.confirmingRegistration.set(false);
      this.toastService.error('Connexion requise', "Connecte-toi d'abord pour t'inscrire a cet evenement.");
      return;
    }

    if (!currentEvent || currentEvent.availablePlaces <= 0 || this.registering() || !this.isRegistrationOpen(currentEvent)) {
      this.confirmingRegistration.set(false);
      return;
    }

    if (!paymentMethod) {
      this.paymentSelectionError.set('Choisis un mode de paiement avant de confirmer.');
      return;
    }

    this.registering.set(true);

    this.registrationService.createRegistration(currentEvent.id, paymentMethod, token).subscribe({
      next: () => {
        this.registering.set(false);
        this.confirmingRegistration.set(false);
        this.selectedPaymentMethod.set(null);
        this.paymentSelectionError.set('');
        this.loadMyRegistrations();
        this.toastService.success(
          'Demande envoyee',
          `Ton inscription pour "${currentEvent.name}" est en attente de confirmation.`
        );
      },
      error: (error: HttpErrorResponse) => {
        this.registering.set(false);
        this.confirmingRegistration.set(false);
        this.selectedPaymentMethod.set(null);
        this.paymentSelectionError.set('');
        this.toastService.error('Inscription impossible', this.extractErrorMessage(error));
      }
    });
  }

  formatLongDate(value: string): string {
    return new Intl.DateTimeFormat('fr-FR', {
      day: '2-digit',
      month: 'long',
      year: 'numeric'
    }).format(new Date(value));
  }

  isRegistrationOpen(event: EventItem): boolean {
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const startDate = new Date(event.registrationStartDate);
    startDate.setHours(0, 0, 0, 0);

    const endDate = new Date(event.registrationEndDate);
    endDate.setHours(0, 0, 0, 0);

    return today >= startDate && today <= endDate;
  }

  getRegistrationStatusLabel(event: EventItem): string {
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const startDate = new Date(event.registrationStartDate);
    startDate.setHours(0, 0, 0, 0);

    const endDate = new Date(event.registrationEndDate);
    endDate.setHours(0, 0, 0, 0);

    if (event.availablePlaces <= 0) {
      return 'Complet';
    }

    if (today < startDate) {
      return 'Inscriptions a venir';
    }

    if (today > endDate) {
      return 'Inscriptions fermees';
    }

    return 'Inscriptions ouvertes';
  }

  getRegistrationButtonLabel(event: EventItem): string {
    if (this.registering()) {
      return 'Inscription...';
    }

    const existingRegistration = this.getCurrentEventRegistration(event.id);
    if (existingRegistration) {
      return this.getExistingRegistrationLabel(existingRegistration);
    }

    if (event.availablePlaces <= 0) {
      return 'Evenement complet';
    }

    if (!this.isRegistrationOpen(event)) {
      return this.getRegistrationStatusLabel(event);
    }

    return 'Confirmer mon inscription';
  }

  getPaymentModeLabel(event: EventItem): string {
    if (event.paymentMethod === 'COMPTANT_ECHEANCE' && event.installmentMonths) {
      return `Comptant ou echeance sur ${event.installmentMonths} mois${event.installmentAmount ? ` (${event.installmentAmount} DT / mois)` : ''}`;
    }

    if (event.paymentMethod === 'ECHEANCE' && event.installmentMonths) {
      return `Echeance sur ${event.installmentMonths} mois${event.installmentAmount ? ` (${event.installmentAmount} DT / mois)` : ''}`;
    }

    return 'Comptant';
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

  hasActiveRegistration(eventId: number): boolean {
    return this.getCurrentEventRegistration(eventId) !== null;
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

  private loadMyRegistrations(): void {
    const token = this.authSessionService.token().trim();

    if (!token) {
      this.myRegistrations.set([]);
      return;
    }

    this.registrationService.getMyRegistrations(token).subscribe({
      next: (registrations) => {
        this.myRegistrations.set(registrations);
      },
      error: () => {
        this.myRegistrations.set([]);
      }
    });
  }

  private getCurrentEventRegistration(eventId: number): RegistrationItem | null {
    return this.myRegistrations().find((registration) =>
      registration.eventId === eventId
      && (
        registration.status === 'PENDING'
        || registration.status === 'CONFIRMED'
        || registration.cancellationStatus === 'REQUESTED'
        || registration.cancellationStatus === 'REJECTED'
      )
    ) ?? null;
  }

  private getExistingRegistrationLabel(registration: RegistrationItem): string {
    if (registration.cancellationStatus === 'REQUESTED') {
      return 'Annulation demandee';
    }

    if (registration.status === 'PENDING') {
      return 'En attente';
    }

    return 'Deja inscrit';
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
