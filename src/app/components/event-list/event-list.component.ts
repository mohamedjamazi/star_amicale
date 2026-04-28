import { CommonModule } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { Component, computed, effect, inject, signal } from '@angular/core';
import { Router } from '@angular/router';

import { EventItem } from '../../models/event.model';
import { EventService } from '../../services/event.service';
import { ToastService } from '../../services/toast.service';

@Component({
  selector: 'app-event-list',
  imports: [CommonModule],
  templateUrl: './event-list.component.html',
  styleUrl: './event-list.component.scss'
})
export class EventListComponent {
  private readonly eventService = inject(EventService);
  private readonly router = inject(Router);
  private readonly toastService = inject(ToastService);
  private readonly fallbackImageUrl =
    'https://images.unsplash.com/photo-1511578314322-379afb476865?auto=format&fit=crop&w=900&q=80';

  readonly events = signal<EventItem[]>([]);
  readonly loading = signal(true);
  readonly errorMessage = signal('');
  readonly deletingId = signal<number | null>(null);
  readonly deleteModalOpen = signal(false);
  readonly eventIdToDelete = signal<number | null>(null);
  readonly searchTerm = signal('');
  readonly currentPage = signal(1);
  readonly currentImageIndexes = signal<Record<number, number>>({});

  readonly pageSize = 6;
  readonly totalAvailablePlaces = computed(() =>
    this.events().reduce((total, event) => total + event.availablePlaces, 0)
  );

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
      },
      error: () => {
        const message =
          'Impossible de charger les evenements. Verifie que le backend Spring Boot tourne sur http://localhost:8080.';
        this.errorMessage.set(message);
        this.loading.set(false);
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

  private setCurrentImageIndex(eventId: number, index: number): void {
    this.currentImageIndexes.update((indexes) => ({
      ...indexes,
      [eventId]: index
    }));
  }

  formatDate(value: string): string {
    return new Intl.DateTimeFormat('fr-FR', {
      day: '2-digit',
      month: 'short',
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

  viewEvent(eventId: number): void {
    this.router.navigate(['/evenements', eventId]);
  }

  editEvent(eventId: number): void {
    this.router.navigate(['/events', eventId, 'edit']);
  }

  createEvent(): void {
    this.router.navigate(['/events/create']);
  }

  requestDelete(eventId: number): void {
    this.eventIdToDelete.set(eventId);
    this.deleteModalOpen.set(true);
  }

  cancelDelete(): void {
    this.deleteModalOpen.set(false);
    this.eventIdToDelete.set(null);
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

  confirmDelete(): void {
    const eventId = this.eventIdToDelete();
    if (eventId === null) {
      return;
    }

    this.deleteModalOpen.set(false);
    this.deletingId.set(eventId);

    this.eventService.deleteEvent(eventId).subscribe({
      next: () => {
        this.events.update((events) => events.filter((event) => event.id !== eventId));
        this.deletingId.set(null);
        this.eventIdToDelete.set(null);
        this.toastService.success('Suppression reussie', `L'evenement #${eventId} a bien ete supprime.`);
      },
      error: (error: HttpErrorResponse) => {
        const message = this.extractErrorMessage(error);
        this.errorMessage.set(message);
        this.toastService.error('Suppression impossible', message);
        this.deletingId.set(null);
        this.eventIdToDelete.set(null);
      }
    });
  }

  private extractErrorMessage(error: HttpErrorResponse): string {
    if (typeof error.error === 'string' && error.error.trim()) {
      return error.error;
    }

    if (error.error?.message) {
      return error.error.message;
    }

    return 'La suppression a echoue. Merci de reessayer.';
  }

}
