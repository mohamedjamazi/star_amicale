import { CommonModule } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { Component, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';

import { ElectionCreatePayload } from '../../models/election.model';
import { UserItem } from '../../models/user.model';
import { ElectionService } from '../../services/election.service';
import { ToastService } from '../../services/toast.service';
import { UserService } from '../../services/user.service';

@Component({
  selector: 'app-election-create',
  imports: [CommonModule, ReactiveFormsModule, RouterLink],
  templateUrl: './election-create.component.html',
  styleUrl: './election-create.component.scss'
})
export class ElectionCreateComponent {
  private readonly formBuilder = inject(FormBuilder);
  private readonly router = inject(Router);
  private readonly electionService = inject(ElectionService);
  private readonly userService = inject(UserService);
  private readonly toastService = inject(ToastService);

  readonly saving = signal(false);
  readonly loadingMembers = signal(true);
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

    const payload: ElectionCreatePayload = this.form.getRawValue();
    this.saving.set(true);
    this.errorMessage.set('');

    this.electionService.createElection(payload).subscribe({
      next: (election) => {
        this.saving.set(false);
        this.toastService.success('Election creee', `L'election #${election.id} a ete ajoutee avec succes.`);
        void this.router.navigate(['/elections']);
      },
      error: (error: HttpErrorResponse) => {
        this.saving.set(false);
        this.errorMessage.set(this.extractErrorMessage(error));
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

    return "La creation de l'election a echoue. Verifie les informations du formulaire.";
  }
}
