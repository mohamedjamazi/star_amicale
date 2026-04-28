import { CommonModule } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { Component, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';

import { ElectionUpdatePayload } from '../../models/election.model';
import { UserItem } from '../../models/user.model';
import { ElectionService } from '../../services/election.service';
import { ToastService } from '../../services/toast.service';
import { UserService } from '../../services/user.service';

@Component({
  selector: 'app-election-edit',
  imports: [CommonModule, ReactiveFormsModule, RouterLink],
  templateUrl: './election-edit.component.html',
  styleUrl: './election-edit.component.scss'
})
export class ElectionEditComponent {
  private readonly formBuilder = inject(FormBuilder);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly electionService = inject(ElectionService);
  private readonly userService = inject(UserService);
  private readonly toastService = inject(ToastService);

  readonly electionId = Number(this.route.snapshot.paramMap.get('id'));
  readonly loading = signal(true);
  readonly loadingMembers = signal(true);
  readonly saving = signal(false);
  readonly errorMessage = signal('');
  readonly members = signal<UserItem[]>([]);

  readonly form = this.formBuilder.nonNullable.group({
    title: ['', [Validators.required]],
    description: [''],
    startDate: ['', [Validators.required]],
    endDate: ['', [Validators.required]],
    active: [true, [Validators.required]],
    memberIds: this.formBuilder.nonNullable.control<number[]>([])
  });

  constructor() {
    this.loadMembers();
    this.loadElection();
  }

  loadMembers(): void {
    this.loadingMembers.set(true);

    this.userService.getUsers().subscribe({
      next: (users) => {
        this.members.set(users.filter((user) => user.role === 'ADHERENT'));
        this.loadingMembers.set(false);
      },
      error: () => {
        this.errorMessage.set('Impossible de charger les adherents pour cette election.');
        this.loadingMembers.set(false);
      }
    });
  }

  loadElection(): void {
    this.loading.set(true);
    this.errorMessage.set('');

    this.electionService.getElectionById(this.electionId).subscribe({
      next: (election) => {
        this.form.patchValue({
          title: election.title,
          description: election.description ?? '',
          startDate: election.startDate,
          endDate: election.endDate,
          active: election.active,
          memberIds: election.members.map((member) => member.id)
        });
        this.loading.set(false);
      },
      error: (error: HttpErrorResponse) => {
        this.errorMessage.set(this.extractErrorMessage(error, `Impossible de charger l'election #${this.electionId}.`));
        this.loading.set(false);
      }
    });
  }

  toggleMember(memberId: number, checked: boolean): void {
    const currentIds = this.form.controls.memberIds.value;
    const nextIds = checked
      ? [...new Set([...currentIds, memberId])]
      : currentIds.filter((currentId) => currentId !== memberId);

    this.form.controls.memberIds.setValue(nextIds);
  }

  hasMember(memberId: number): boolean {
    return this.form.controls.memberIds.value.includes(memberId);
  }

  submit(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      this.errorMessage.set('Merci de remplir correctement tous les champs obligatoires.');
      return;
    }

    if (!this.form.controls.memberIds.value.length) {
      this.errorMessage.set('Selectionne au moins un candidat pour cette election.');
      return;
    }

    const payload: ElectionUpdatePayload = this.form.getRawValue();
    this.saving.set(true);
    this.errorMessage.set('');

    this.electionService.updateElection(this.electionId, payload).subscribe({
      next: () => {
        this.saving.set(false);
        this.toastService.success('Modification enregistree', `L'election #${this.electionId} a ete mise a jour.`);
        void this.router.navigate(['/elections']);
      },
      error: (error: HttpErrorResponse) => {
        this.saving.set(false);
        this.errorMessage.set(this.extractErrorMessage(error, "La mise a jour de l'election a echoue."));
      }
    });
  }

  private extractErrorMessage(error: HttpErrorResponse, fallback: string): string {
    if (typeof error.error === 'string' && error.error.trim()) {
      return error.error;
    }

    if (error.error?.message) {
      return error.error.message;
    }

    return fallback;
  }
}
