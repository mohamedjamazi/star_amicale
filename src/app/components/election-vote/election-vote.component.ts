import { CommonModule } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { Component, computed, inject, signal } from '@angular/core';

import { ElectionItem, ElectionMemberItem } from '../../models/election.model';
import { AuthSessionService } from '../../services/auth-session.service';
import { ElectionService } from '../../services/election.service';
import { ToastService } from '../../services/toast.service';

@Component({
  selector: 'app-election-vote',
  imports: [CommonModule],
  templateUrl: './election-vote.component.html',
  styleUrl: './election-vote.component.scss'
})
export class ElectionVoteComponent {
  private readonly authSessionService = inject(AuthSessionService);
  private readonly electionService = inject(ElectionService);
  private readonly toastService = inject(ToastService);

  readonly elections = signal<ElectionItem[]>([]);
  readonly loading = signal(true);
  readonly errorMessage = signal('');
  readonly votingId = signal<number | null>(null);
  readonly selectedCandidateIds = signal<Record<number, number>>({});

  readonly eligibleElections = computed(() =>
    this.elections().filter((election) => election.eligible)
  );

  readonly finishedElections = computed(() =>
    this.elections().filter((election) => this.isElectionFinished(election))
  );

  constructor() {
    this.loadElections();
  }

  loadElections(): void {
    const token = this.authSessionService.token().trim();
    if (!token) {
      this.errorMessage.set("Aucune session active. Merci de te reconnecter.");
      this.loading.set(false);
      return;
    }

    this.loading.set(true);
    this.errorMessage.set('');

    this.electionService.getDashboardElections(token).subscribe({
      next: (elections) => {
        this.elections.set(elections);
        this.loading.set(false);
      },
      error: (error: HttpErrorResponse) => {
        this.errorMessage.set(this.extractLoadErrorMessage(error));
        this.loading.set(false);
      }
    });
  }

  vote(election: ElectionItem): void {
    const token = this.authSessionService.token().trim();
    const candidateId = this.selectedCandidateIds()[election.id];

    if (!token || !candidateId || !election.canVote || this.votingId() === election.id) {
      return;
    }

    this.votingId.set(election.id);

    this.electionService.vote(election.id, candidateId, token).subscribe({
      next: (updatedElection) => {
        this.elections.update((items) => items.map((item) => item.id === updatedElection.id ? updatedElection : item));
        this.selectedCandidateIds.update((items) => {
          const nextItems = { ...items };
          delete nextItems[election.id];
          return nextItems;
        });
        this.votingId.set(null);
        this.toastService.success('Vote enregistre', `Ton vote pour "${election.title}" a bien ete pris en compte.`);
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

  selectCandidate(electionId: number, candidateId: number): void {
    this.selectedCandidateIds.update((items) => ({
      ...items,
      [electionId]: candidateId
    }));
  }

  isElectionFinished(election: ElectionItem): boolean {
    return new Date(election.endDate).getTime() < Date.now();
  }

  sortedMembers(election: ElectionItem): ElectionMemberItem[] {
    return [...election.members].sort((left, right) => right.voteCount - left.voteCount);
  }

  winningMembers(election: ElectionItem): ElectionMemberItem[] {
    const sortedMembers = this.sortedMembers(election);
    const bestScore = sortedMembers[0]?.voteCount ?? 0;
    return sortedMembers.filter((member) => member.voteCount === bestScore);
  }

  isWinningMember(election: ElectionItem, memberId: number): boolean {
    return this.winningMembers(election).some((member) => member.id === memberId);
  }

  resultLabel(election: ElectionItem): string {
    const winners = this.winningMembers(election);

    if (!winners.length) {
      return 'Aucun vote enregistre';
    }

    if (winners.length === 1) {
      return `Gagnant : ${winners[0].matricule}`;
    }

    return `Egalite : ${winners.map((member) => member.matricule).join(', ')}`;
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

    return "Impossible de charger les elections accessibles pour le moment.";
  }
}
