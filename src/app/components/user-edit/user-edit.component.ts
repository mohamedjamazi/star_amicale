import { CommonModule } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { Component, computed, effect, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';

import { ManagedPermission, ManagedUserRole, UserUpdatePayload } from '../../models/user.model';
import { ToastService } from '../../services/toast.service';
import { UserService } from '../../services/user.service';

@Component({
  selector: 'app-user-edit',
  imports: [CommonModule, ReactiveFormsModule, RouterLink],
  templateUrl: './user-edit.component.html',
  styleUrl: './user-edit.component.scss'
})
export class UserEditComponent {
  private readonly formBuilder = inject(FormBuilder);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly userService = inject(UserService);
  private readonly toastService = inject(ToastService);

  readonly userId = Number(this.route.snapshot.paramMap.get('id'));
  readonly loading = signal(true);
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
    password: ['', [Validators.minLength(6)]],
    role: this.formBuilder.nonNullable.control<ManagedUserRole>(this.roleOptions[0], {
      validators: [Validators.required]
    }),
    permissions: this.formBuilder.nonNullable.control<ManagedPermission[]>([])
  });

  readonly isMembreAmicale = computed(() => this.selectedRole() === 'MEMBRE_AMICALE');

  constructor() {
    this.loadUser();

    effect(() => {
      if (!this.isMembreAmicale()) {
        this.form.controls.permissions.setValue([], { emitEvent: false });
      }
    });
  }

  loadUser(): void {
    this.loading.set(true);
    this.errorMessage.set('');

    this.userService.getUserById(this.userId).subscribe({
      next: (user) => {
        this.selectedRole.set(user.role);
        this.form.patchValue({
          matricule: user.matricule,
          email: user.email,
          password: '',
          role: user.role,
          permissions: user.role === 'MEMBRE_AMICALE' ? user.userPermissions : []
        });
        this.loading.set(false);
      },
      error: (error: HttpErrorResponse) => {
        this.errorMessage.set(
          this.extractErrorMessage(error, `Impossible de charger l'utilisateur #${this.userId}.`)
        );
        this.loading.set(false);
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
    const payload: UserUpdatePayload = {
      matricule: formValue.matricule,
      email: formValue.email,
      password: formValue.password.trim(),
      role: formValue.role,
      userPermissions: this.isMembreAmicale() ? formValue.permissions : []
    };
    this.saving.set(true);
    this.errorMessage.set('');

    this.userService.updateUser(this.userId, payload).subscribe({
      next: () => {
        this.saving.set(false);
        this.toastService.success('Modification enregistree', `Le compte #${this.userId} a ete mis a jour.`);
        void this.router.navigate(['/users']);
      },
      error: (error: HttpErrorResponse) => {
        this.saving.set(false);
        this.errorMessage.set(
          this.extractErrorMessage(error, "La mise a jour de l'utilisateur a echoue. Verifie les donnees saisies.")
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
