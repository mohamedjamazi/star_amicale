import { CommonModule } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { Component, computed, inject, signal } from '@angular/core';

import { SurveyItem, SurveyOptionItem } from '../../models/survey.model';
import { AuthSessionService } from '../../services/auth-session.service';
import { SurveyService } from '../../services/survey.service';
import { ToastService } from '../../services/toast.service';

@Component({
  selector: 'app-survey-vote',
  imports: [CommonModule],
  templateUrl: './survey-vote.component.html',
  styleUrl: './survey-vote.component.scss'
})
export class SurveyVoteComponent {
  private readonly authSessionService = inject(AuthSessionService);
  private readonly surveyService = inject(SurveyService);
  private readonly toastService = inject(ToastService);

  readonly surveys = signal<SurveyItem[]>([]);
  readonly loading = signal(true);
  readonly errorMessage = signal('');
  readonly votingId = signal<number | null>(null);
  readonly selectedOptions = signal<Record<number, string>>({});

  readonly eligibleSurveys = computed(() =>
    this.surveys().filter((survey) => survey.eligible)
  );

  readonly openSurveys = computed(() =>
    this.surveys().filter((survey) => survey.canVote)
  );

  readonly finishedSurveys = computed(() =>
    this.surveys().filter((survey) => this.isSurveyFinished(survey))
  );

  constructor() {
    this.loadSurveys();
  }

  loadSurveys(): void {
    const token = this.authSessionService.token().trim();
    if (!token) {
      this.errorMessage.set("Aucune session active. Merci de te reconnecter.");
      this.loading.set(false);
      return;
    }

    this.loading.set(true);
    this.errorMessage.set('');

    this.surveyService.getDashboardSurveys(token).subscribe({
      next: (surveys) => {
        this.surveys.set(surveys);
        this.selectedOptions.set(
          Object.fromEntries(
            surveys
              .filter((survey) => !!survey.selectedOption)
              .map((survey) => [survey.id, survey.selectedOption as string])
          )
        );
        this.loading.set(false);
      },
      error: (error: HttpErrorResponse) => {
        this.errorMessage.set(this.extractLoadErrorMessage(error));
        this.loading.set(false);
      }
    });
  }

  selectOption(surveyId: number, option: string): void {
    this.selectedOptions.update((items) => ({
      ...items,
      [surveyId]: option
    }));
  }

  vote(survey: SurveyItem): void {
    const token = this.authSessionService.token().trim();
    const selectedOption = this.selectedOptions()[survey.id];

    if (!token || !selectedOption || !survey.canVote || this.votingId() === survey.id) {
      return;
    }

    this.votingId.set(survey.id);

    this.surveyService.vote(survey.id, { selectedOption }, token).subscribe({
      next: (updatedSurvey) => {
        this.surveys.update((items) => items.map((item) => item.id === updatedSurvey.id ? updatedSurvey : item));
        this.selectedOptions.update((items) => ({
          ...items,
          [survey.id]: updatedSurvey.selectedOption ?? selectedOption
        }));
        this.votingId.set(null);
        this.toastService.success('Vote enregistre', `Ton choix pour "${survey.title}" a bien ete pris en compte.`);
      },
      error: (error: HttpErrorResponse) => {
        this.votingId.set(null);
        this.toastService.error('Vote impossible', this.extractErrorMessage(error));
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

  voteShare(count: number, total: number): number {
    if (!total) {
      return 0;
    }

    return Math.round((count / total) * 100);
  }

  isSurveyFinished(survey: SurveyItem): boolean {
    return new Date(survey.endDate).getTime() < Date.now();
  }

  sortedOptions(survey: SurveyItem): SurveyOptionItem[] {
    return [...(survey.options || [])].sort((left, right) => right.voteCount - left.voteCount);
  }

  winningOptions(survey: SurveyItem): SurveyOptionItem[] {
    const sortedOptions = this.sortedOptions(survey);
    const bestScore = sortedOptions[0]?.voteCount ?? 0;
    return sortedOptions.filter((option) => option.voteCount === bestScore);
  }

  isWinningOption(survey: SurveyItem, optionLabel: string): boolean {
    return this.winningOptions(survey).some((option) => option.label === optionLabel);
  }

  resultLabel(survey: SurveyItem): string {
    const winners = this.winningOptions(survey);

    if (!winners.length) {
      return 'Aucun vote enregistre';
    }

    if (winners.length === 1) {
      return `Option gagnante : ${winners[0].label}`;
    }

    return `Egalite : ${winners.map((option) => option.label).join(', ')}`;
  }

  private extractErrorMessage(error: HttpErrorResponse): string {
    if (typeof error.error === 'string' && error.error.trim()) {
      return error.error;
    }

    if (error.error?.message) {
      return error.error.message;
    }

    return "Le vote n'a pas pu etre enregistre.";
  }

  private extractLoadErrorMessage(error: HttpErrorResponse): string {
    if (error.status === 401) {
      return 'Session expiree ou invalide. Merci de vous reconnecter.';
    }

    if (typeof error.error === 'string' && error.error.trim()) {
      return error.error;
    }

    if (error.error?.message) {
      return error.error.message;
    }

    return "Impossible de charger les sondages accessibles pour le moment.";
  }
}
