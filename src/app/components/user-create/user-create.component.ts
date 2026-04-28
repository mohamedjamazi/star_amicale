import { CommonModule } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { Component, computed, effect, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';

import { ManagedPermission, ManagedUserRole, UserCreatePayload } from '../../models/user.model';
import { ToastService } from '../../services/toast.service';
import { UserService } from '../../services/user.service';

@Component({
  selector: 'app-user-create',
  imports: [CommonModule, ReactiveFormsModule, RouterLink],
  templateUrl: './user-create.component.html',
  styleUrl: './user-create.component.scss'
})
export class UserCreateComponent {
  private readonly formBuilder = inject(FormBuilder);
  private readonly router = inject(Router);
  private readonly userService = inject(UserService);
  private readonly toastService = inject(ToastService);

  readonly saving = signal(false);
  readonly errorMessage = signal('');
  readonly selectedRole = signal<ManagedUserRole>('MEMBRE_AMICALE');

  readonly roleOptions: ManagedUserRole[] = ['MEMBRE_AMICALE', 'ADHERENT'];
  readonly permissionOptions: { label: string; value: ManagedPermission }[] = [
    { label: 'Gerer les sondages', value: 'MANAGE_SURVEYS' },
    { label: 'Gerer les evenements', value: 'MANAGE_EVENTS' }
  ];

  readonly form = this.formBuilder.nonNullable.group({
    matricule: ['', [Validators.required]],
    email: ['', [Validators.required, Validators.email]],
    password: ['', [Validators.required, Validators.minLength(6)]],
    role: this.formBuilder.nonNullable.control<ManagedUserRole>(this.roleOptions[0], {
      validators: [Validators.required]
    }),
    permissions: this.formBuilder.nonNullable.control<ManagedPermission[]>([])
  });

  readonly isMembreAmicale = computed(() => this.selectedRole() === 'MEMBRE_AMICALE');

  constructor() {
    effect(() => {
      if (!this.isMembreAmicale()) {
        this.form.controls.permissions.setValue([], { emitEvent: false });
      }
    });
  }

  onRoleChange(role: string): void {
    this.selectedRole.set(role as ManagedUserRole);
  }

  togglePermission(permission: ManagedPermission, checked: boolean): void {
    const currentPermissions = this.form.controls.permissions.value;
    const nextPermissions = checked
      ? [...new Set([...currentPermissions, permission])]
      : currentPermissions.filter((currentPermission) => currentPermission !== permission);

    this.form.controls.permissions.setValue(nextPermissions);
  }

  hasPermission(permission: ManagedPermission): boolean {
    return this.form.controls.permissions.value.includes(permission);
  }

  submit(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      this.errorMessage.set('Merci de remplir correctement tous les champs obligatoires.');
      return;
    }

    if (this.isMembreAmicale() && this.form.controls.permissions.value.length === 0) {
      this.errorMessage.set('Selectionne au moins une permission pour un membre amicale.');
      return;
    }

    const formValue = this.form.getRawValue();
    const payload: UserCreatePayload = {
      matricule: formValue.matricule,
      email: formValue.email,
      password: formValue.password,
      role: formValue.role,
      userPermissions: this.isMembreAmicale() ? formValue.permissions : []
    };
    this.saving.set(true);
    this.errorMessage.set('');

    this.userService.createUser(payload).subscribe({
      next: (user) => {
        this.saving.set(false);
        this.toastService.success('Utilisateur cree', `Le compte #${user.id} a ete ajoute avec succes.`);
        void this.router.navigate(['/users']);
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

    return "La creation de l'utilisateur a echoue. Verifie les informations du formulaire.";
  }
}
