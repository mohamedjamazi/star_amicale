import { CommonModule } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { Component, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { RouterLink } from '@angular/router';

import { UserItem } from '../../models/user.model';
import { AuthService } from '../../services/auth.service';
import { AuthSessionService } from '../../services/auth-session.service';
import { ToastService } from '../../services/toast.service';

@Component({
  selector: 'app-profile-page',
  imports: [CommonModule, ReactiveFormsModule, RouterLink],
  templateUrl: './profile-page.component.html',
  styleUrl: './profile-page.component.scss'
})
export class ProfilePageComponent {
  private readonly formBuilder = inject(FormBuilder);
  private readonly authService = inject(AuthService);
  private readonly authSessionService = inject(AuthSessionService);
  private readonly toastService = inject(ToastService);

  readonly loading = signal(true);
  readonly saving = signal(false);
  readonly errorMessage = signal('');
  readonly currentUser = signal<UserItem | null>(null);

  readonly form = this.formBuilder.nonNullable.group({
    matricule: [{ value: '', disabled: true }, [Validators.required]],
    email: ['', [Validators.required, Validators.email]],
    currentPassword: [''],
    newPassword: ['', [Validators.minLength(6)]]
  });

  constructor() {
    this.loadProfile();
  }

  loadProfile(): void {
    const token = this.authSessionService.token().trim();

    if (!token) {
      this.errorMessage.set("Aucun utilisateur connecte. Merci de te reconnecter.");
      this.loading.set(false);
      return;
    }

    this.authService.getCurrentProfile(token).subscribe({
      next: (profile) => {
        this.currentUser.set(profile);
        this.form.patchValue({
          matricule: profile.matricule,
          email: profile.email,
          currentPassword: '',
          newPassword: ''
        });
        this.loading.set(false);
      },
      error: () => {
        this.errorMessage.set("Le profil connecte est introuvable.");
        this.loading.set(false);
      }
    });
  }

  submit(): void {
    const profile = this.currentUser();
    const token = this.authSessionService.token().trim();

    if (!profile || !token) {
      this.errorMessage.set("Le profil connecte est introuvable.");
      return;
    }

    if (this.form.invalid) {
      this.form.markAllAsTouched();
      this.errorMessage.set("Merci de verifier les informations du formulaire.");
      return;
    }

    const currentPassword = this.form.controls.currentPassword.value.trim();
    const newPassword = this.form.controls.newPassword.value.trim();

    if (newPassword && !currentPassword) {
      this.form.controls.currentPassword.markAsTouched();
      this.errorMessage.set("Le mot de passe actuel est obligatoire pour definir un nouveau mot de passe.");
      return;
    }

    this.saving.set(true);
    this.errorMessage.set('');

    this.authService.updateCurrentProfile(token, {
      email: this.form.controls.email.value.trim(),
      currentPassword,
      newPassword
    }).subscribe({
      next: (updatedUser) => {
        this.currentUser.set(updatedUser);
        this.form.patchValue({
          matricule: updatedUser.matricule,
          email: updatedUser.email,
          currentPassword: '',
          newPassword: ''
        });
        this.saving.set(false);
        this.toastService.success('Profil mis a jour', 'Vos modifications ont ete enregistrees.');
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

    return "La mise a jour du profil a echoue.";
  }
}
