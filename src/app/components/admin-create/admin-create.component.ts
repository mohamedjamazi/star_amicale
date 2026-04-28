import { CommonModule } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { Component, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';

import { AdminCreatePayload, UserRole } from '../../models/admin.model';
import { AdminService } from '../../services/admin.service';
import { ToastService } from '../../services/toast.service';

@Component({
  selector: 'app-admin-create',
  imports: [CommonModule, ReactiveFormsModule, RouterLink],
  templateUrl: './admin-create.component.html',
  styleUrl: './admin-create.component.scss'
})
export class AdminCreateComponent {
  private readonly formBuilder = inject(FormBuilder);
  private readonly router = inject(Router);
  private readonly adminService = inject(AdminService);
  private readonly toastService = inject(ToastService);

  private readonly adminRoleOptions: Extract<UserRole, 'ADMIN' | 'SUPERADMIN'>[] = ['ADMIN', 'SUPERADMIN'];

  readonly saving = signal(false);
  readonly errorMessage = signal('');

  readonly form = this.formBuilder.nonNullable.group({
    matricule: ['', [Validators.required]],
    email: ['', [Validators.required, Validators.email]],
    password: ['', [Validators.required, Validators.minLength(6)]],
    role: this.formBuilder.nonNullable.control<Extract<UserRole, 'ADMIN' | 'SUPERADMIN'>>(
      this.adminRoleOptions[0],
      { validators: [Validators.required] }
    )
  });

  submit(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      this.errorMessage.set('Merci de remplir correctement tous les champs obligatoires.');
      return;
    }

    const payload: AdminCreatePayload = this.form.getRawValue();
    this.saving.set(true);
    this.errorMessage.set('');

    this.adminService.createAdmin(payload).subscribe({
      next: (admin) => {
        this.saving.set(false);
        this.toastService.success('Admin cree', `Le compte #${admin.id} a ete ajoute avec succes.`);
        void this.router.navigate(['/admins']);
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

    return "La creation de l'admin a echoue. Verifie les informations du formulaire.";
  }
}
