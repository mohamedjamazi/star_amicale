import { CommonModule } from '@angular/common';
import { Component, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';

import { AuthService } from '../../services/auth.service';
import { AuthSessionService } from '../../services/auth-session.service';
import { ToastService } from '../../services/toast.service';

@Component({
  selector: 'app-auth-page',
  imports: [CommonModule, ReactiveFormsModule, RouterLink],
  templateUrl: './auth-page.component.html',
  styleUrl: './auth-page.component.scss'
})
export class AuthPageComponent {
  private readonly formBuilder = inject(FormBuilder);
  private readonly router = inject(Router);
  private readonly authService = inject(AuthService);
  private readonly authSessionService = inject(AuthSessionService);
  private readonly toastService = inject(ToastService);

  readonly submitting = signal(false);
  readonly errorMessage = signal('');

  readonly form = this.formBuilder.nonNullable.group({
    matricule: ['', [Validators.required]],
    password: ['', [Validators.required, Validators.minLength(4)]]
  });

  submit(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      this.errorMessage.set('Merci de saisir un matricule et un mot de passe.');
      return;
    }

    this.submitting.set(true);
    this.errorMessage.set('');

    this.authService.login({
      matricule: this.form.controls.matricule.value.trim(),
      password: this.form.controls.password.value
    }).subscribe({
      next: ({ token, expiresAt, user }) => {
        this.authSessionService.login({
          matricule: user.matricule,
          profileId: user.id,
          profileType: user.role,
          permissions: user.userPermissions,
          token,
          expiresAt
        });
        this.submitting.set(false);
        this.toastService.success('Connexion reussie', 'Bienvenue dans votre espace.');
        void this.router.navigate(['/events']);
      },
      error: () => {
        this.submitting.set(false);
        this.errorMessage.set("Matricule ou mot de passe invalide.");
      }
    });
  }
}
