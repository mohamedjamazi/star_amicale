import { CommonModule } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { Component, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';

import { AdminUpdatePayload, UserRole } from '../../models/admin.model';
import { AdminService } from '../../services/admin.service';
import { ToastService } from '../../services/toast.service';

@Component({
  selector: 'app-admin-edit',
  imports: [CommonModule, ReactiveFormsModule, RouterLink],
  templateUrl: './admin-edit.component.html',
  styleUrl: './admin-edit.component.scss'
})
export class AdminEditComponent {
  private readonly formBuilder = inject(FormBuilder);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly adminService = inject(AdminService);
  private readonly toastService = inject(ToastService);

  private readonly adminRoleOptions: Extract<UserRole, 'ADMIN' | 'SUPERADMIN'>[] = ['ADMIN', 'SUPERADMIN'];

  readonly adminId = Number(this.route.snapshot.paramMap.get('id'));
  readonly loading = signal(true);
  readonly saving = signal(false);
  readonly errorMessage = signal('');

  readonly form = this.formBuilder.nonNullable.group({
    matricule: ['', [Validators.required]],
    email: ['', [Validators.required, Validators.email]],
    password: ['', [Validators.minLength(6)]],
    role: this.formBuilder.nonNullable.control<Extract<UserRole, 'ADMIN' | 'SUPERADMIN'>>(
      this.adminRoleOptions[0],
      { validators: [Validators.required] }
    )
  });

  constructor() {
    this.loadAdmin();
  }

  loadAdmin(): void {
    this.loading.set(true);
    this.errorMessage.set('');

    this.adminService.getAdminById(this.adminId).subscribe({
      next: (admin) => {
        const adminRole = admin.role === 'SUPERADMIN' ? 'SUPERADMIN' : 'ADMIN';
        this.form.patchValue({
          matricule: admin.matricule,
          email: admin.email,
          password: '',
          role: adminRole
        });
        this.loading.set(false);
      },
      error: (error: HttpErrorResponse) => {
        this.errorMessage.set(
          this.extractErrorMessage(error, `Impossible de charger l'admin #${this.adminId}.`)
        );
        this.loading.set(false);
      }
    });
  }

  submit(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      this.errorMessage.set('Merci de remplir correctement tous les champs obligatoires.');
      return;
    }

    const formValue = this.form.getRawValue();
    const payload: AdminUpdatePayload = {
      matricule: formValue.matricule,
      email: formValue.email,
      password: formValue.password.trim(),
      role: formValue.role
    };
    this.saving.set(true);
    this.errorMessage.set('');

    this.adminService.updateAdmin(this.adminId, payload).subscribe({
      next: () => {
        this.saving.set(false);
        this.toastService.success('Modification enregistree', `Le compte #${this.adminId} a ete mis a jour.`);
        void this.router.navigate(['/admins']);
      },
      error: (error: HttpErrorResponse) => {
        this.saving.set(false);
        this.errorMessage.set(
          this.extractErrorMessage(error, "La mise a jour de l'admin a echoue. Verifie les donnees saisies.")
        );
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
