import { CommonModule } from '@angular/common';
import { Component, computed, effect, inject, signal } from '@angular/core';
import { Router } from '@angular/router';

import { SurveyItem } from '../../models/survey.model';
import { SurveyService } from '../../services/survey.service';
import { ToastService } from '../../services/toast.service';

@Component({
  selector: 'app-survey-list',
  imports: [CommonModule],
  templateUrl: './survey-list.component.html',
  styleUrl: './survey-list.component.scss'
})
export class SurveyListComponent {
  private readonly surveyService = inject(SurveyService);
  private readonly router = inject(Router);
  private readonly toastService = inject(ToastService);

  readonly surveys = signal<SurveyItem[]>([]);
  readonly loading = signal(true);
  readonly errorMessage = signal('');
  readonly deletingId = signal<number | null>(null);
  readonly deleteModalOpen = signal(false);
  readonly surveyIdToDelete = signal<number | null>(null);
  readonly searchTerm = signal('');
  readonly currentPage = signal(1);

  readonly pageSize = 6;

  readonly activeSurveys = computed(() =>
    this.surveys().filter((survey) => survey.active).length
  );

  readonly filteredSurveys = computed(() => {
    const term = this.searchTerm().trim().toLowerCase();

    if (!term) {
      return this.surveys();
    }

    return this.surveys().filter((survey) =>
      survey.title.toLowerCase().includes(term) ||
      survey.question.toLowerCase().includes(term)
    );
  });

  readonly totalPages = computed(() => Math.max(1, Math.ceil(this.filteredSurveys().length / this.pageSize)));

  readonly paginatedSurveys = computed(() => {
    const page = this.currentPage();
    const start = (page - 1) * this.pageSize;
    return this.filteredSurveys().slice(start, start + this.pageSize);
  });

  readonly pageNumbers = computed(() =>
    Array.from({ length: this.totalPages() }, (_, index) => index + 1)
  );

  constructor() {
    this.loadSurveys();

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

  loadSurveys(): void {
    this.loading.set(true);
    this.errorMessage.set('');

    this.surveyService.getSurveys().subscribe({
      next: (surveys) => {
        this.surveys.set(surveys);
        this.loading.set(false);
      },
      error: () => {
        const message =
          'Impossible de charger les sondages. Verifie que le backend Spring Boot tourne sur http://localhost:8080.';
        this.errorMessage.set(message);
        this.loading.set(false);
      }
    });
  }

  formatDate(value: string): string {
    return new Intl.DateTimeFormat('fr-FR', {
      day: '2-digit',
      month: 'short',
      year: 'numeric'
    }).format(new Date(value));
  }

  createSurvey(): void {
    this.router.navigate(['/surveys/create']);
  }

  editSurvey(surveyId: number): void {
    this.router.navigate(['/surveys', surveyId, 'edit']);
  }

  requestDelete(surveyId: number): void {
    this.surveyIdToDelete.set(surveyId);
    this.deleteModalOpen.set(true);
  }

  cancelDelete(): void {
    this.deleteModalOpen.set(false);
    this.surveyIdToDelete.set(null);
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
    const surveyId = this.surveyIdToDelete();
    if (surveyId === null) {
      return;
    }

    this.deleteModalOpen.set(false);
    this.deletingId.set(surveyId);

    this.surveyService.deleteSurvey(surveyId).subscribe({
      next: () => {
        this.surveys.update((surveys) => surveys.filter((survey) => survey.id !== surveyId));
        this.deletingId.set(null);
        this.surveyIdToDelete.set(null);
        this.toastService.success('Suppression reussie', `Le sondage #${surveyId} a bien ete supprime.`);
      },
      error: () => {
        this.errorMessage.set('La suppression a echoue. Merci de reessayer.');
        this.deletingId.set(null);
        this.surveyIdToDelete.set(null);
      }
    });
  }
}
