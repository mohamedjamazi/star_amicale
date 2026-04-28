import { CommonModule } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { Component, computed, effect, inject, signal } from '@angular/core';
import { Router } from '@angular/router';

import { ElectionItem, ElectionMemberItem } from '../../models/election.model';
import { ElectionService } from '../../services/election.service';
import { ToastService } from '../../services/toast.service';

type ElectionResultCandidate = ElectionMemberItem & { rank: number };
type ElectionResultSummary = {
  election: ElectionItem;
  candidates: ElectionResultCandidate[];
  winner: ElectionResultCandidate | null;
};

@Component({
  selector: 'app-election-list',
  imports: [CommonModule],
  templateUrl: './election-list.component.html',
  styleUrl: './election-list.component.scss'
})
export class ElectionListComponent {
  private readonly electionService = inject(ElectionService);
  private readonly router = inject(Router);
  private readonly toastService = inject(ToastService);

  readonly elections = signal<ElectionItem[]>([]);
  readonly loading = signal(true);
  readonly errorMessage = signal('');
  readonly deletingId = signal<number | null>(null);
  readonly deleteModalOpen = signal(false);
  readonly electionIdToDelete = signal<number | null>(null);
  readonly searchTerm = signal('');
  readonly currentPage = signal(1);

  readonly pageSize = 6;

  readonly activeElections = computed(() => this.elections().filter((election) => election.active).length);
  readonly finishedElectionResults = computed(() =>
    this.elections()
      .filter((election) => this.isElectionFinished(election))
      .sort((left, right) => new Date(right.endDate).getTime() - new Date(left.endDate).getTime())
      .map((election) => this.buildElectionResultSummary(election))
  );
  readonly latestFinishedElectionResult = computed(() => this.finishedElectionResults()[0] ?? null);

  readonly filteredElections = computed(() => {
    const term = this.searchTerm().trim().toLowerCase();
    if (!term) {
      return this.elections();
    }

    return this.elections().filter((election) =>
      election.title.toLowerCase().includes(term) ||
      (election.description ?? '').toLowerCase().includes(term)
    );
  });

  readonly totalPages = computed(() => Math.max(1, Math.ceil(this.filteredElections().length / this.pageSize)));
  readonly paginatedElections = computed(() => {
    const start = (this.currentPage() - 1) * this.pageSize;
    return this.filteredElections().slice(start, start + this.pageSize);
  });

  readonly pageNumbers = computed(() => Array.from({ length: this.totalPages() }, (_, index) => index + 1));

  constructor() {
    this.loadElections();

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

  loadElections(): void {
    this.loading.set(true);
    this.errorMessage.set('');

    this.electionService.getElections().subscribe({
      next: (elections) => {
        this.elections.set(elections);
        this.loading.set(false);
      },
      error: () => {
        this.errorMessage.set(
          'Impossible de charger les élections. Vérifie que le backend Spring Boot tourne sur http://localhost:8080.'
        );
        this.loading.set(false);
      }
    });
  }

  createElection(): void {
    this.router.navigate(['/elections/create']);
  }

  editElection(electionId: number): void {
    this.router.navigate(['/elections', electionId, 'edit']);
  }

  requestDelete(electionId: number): void {
    this.electionIdToDelete.set(electionId);
    this.deleteModalOpen.set(true);
  }

  cancelDelete(): void {
    this.deleteModalOpen.set(false);
    this.electionIdToDelete.set(null);
  }

  formatDate(value: string): string {
    return new Intl.DateTimeFormat('fr-FR', {
      day: '2-digit',
      month: 'short',
      year: 'numeric'
    }).format(new Date(value));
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
    const electionId = this.electionIdToDelete();
    if (electionId === null) {
      return;
    }

    this.deleteModalOpen.set(false);
    this.deletingId.set(electionId);

    this.electionService.deleteElection(electionId).subscribe({
      next: () => {
        this.elections.update((elections) => elections.filter((election) => election.id !== electionId));
        this.deletingId.set(null);
        this.electionIdToDelete.set(null);
        this.toastService.success('Suppression réussie', `L'élection #${electionId} a bien été supprimée.`);
      },
      error: (error: HttpErrorResponse) => {
        this.errorMessage.set(this.getDeleteErrorMessage(error));
        this.deletingId.set(null);
        this.electionIdToDelete.set(null);
      }
    });
  }

  private isElectionFinished(election: ElectionItem): boolean {
    return new Date(election.endDate).getTime() < Date.now();
  }

  private buildElectionResultSummary(election: ElectionItem): ElectionResultSummary {
    const candidates = [...election.members]
      .sort((left, right) => right.voteCount - left.voteCount || left.matricule.localeCompare(right.matricule))
      .map((candidate, index) => ({
        ...candidate,
        rank: index + 1
      }));

    return {
      election,
      candidates,
      winner: candidates[0] ?? null
    };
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

    return 'La suppression a échoué. Merci de réessayer.';
  }
}
