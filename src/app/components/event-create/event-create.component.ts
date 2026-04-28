import { CommonModule } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { Component, inject, signal } from '@angular/core';
import { AbstractControl, FormBuilder, ReactiveFormsModule, ValidationErrors, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { startWith } from 'rxjs';

import { EventCreatePayload, PaymentMethod } from '../../models/event.model';
import { EventService } from '../../services/event.service';
import { ToastService } from '../../services/toast.service';

@Component({
  selector: 'app-event-create',
  imports: [CommonModule, ReactiveFormsModule, RouterLink],
  templateUrl: './event-create.component.html',
  styleUrl: './event-create.component.scss'
})
export class EventCreateComponent {
  private static readonly MAX_IMAGE_SIZE_BYTES = 900 * 1024;

  private readonly formBuilder = inject(FormBuilder);
  private readonly router = inject(Router);
  private readonly eventService = inject(EventService);
  private readonly toastService = inject(ToastService);

  readonly saving = signal(false);
  readonly errorMessage = signal('');
  readonly selectedImages = signal<File[]>([]);

  readonly form = this.formBuilder.nonNullable.group({
    name: ['', [Validators.required]],
    category: ['', [Validators.required]],
    description: ['', [Validators.required]],
    totalPlaces: [1, [Validators.required, Validators.min(1)]],
    price: [0, [Validators.required, Validators.min(0)]],
    allowCashPayment: [true],
    allowInstallmentPayment: [false],
    installmentMonths: [null as number | null],
    installmentAmount: [null as number | null],
    startDate: ['', [Validators.required]],
    endDate: ['', [Validators.required]],
    registrationStartDate: ['', [Validators.required]],
    registrationEndDate: ['', [Validators.required]]
  }, { validators: [EventCreateComponent.atLeastOnePaymentMethodValidator] });

  constructor() {
    this.form.controls.allowInstallmentPayment.valueChanges
      .pipe(startWith(this.form.controls.allowInstallmentPayment.getRawValue()))
      .subscribe((allowInstallmentPayment) => {
        const installmentMonthsControl = this.form.controls.installmentMonths;
        const installmentAmountControl = this.form.controls.installmentAmount;

        if (allowInstallmentPayment) {
          installmentMonthsControl.setValidators([Validators.required, Validators.min(1)]);
          installmentAmountControl.setValidators([Validators.required, Validators.min(0.01)]);
        } else {
          installmentMonthsControl.setValue(null);
          installmentMonthsControl.clearValidators();
          installmentAmountControl.setValue(null);
          installmentAmountControl.clearValidators();
        }

        installmentMonthsControl.updateValueAndValidity({ emitEvent: false });
        installmentAmountControl.updateValueAndValidity({ emitEvent: false });
        this.form.updateValueAndValidity({ emitEvent: false });
      });
  }

  onImagesSelected(event: Event): void {
    const input = event.target as HTMLInputElement;
    const files = Array.from(input.files ?? []);

    for (const file of files) {
      if (file.size > EventCreateComponent.MAX_IMAGE_SIZE_BYTES) {
        const message = `Le fichier "${file.name}" est trop lourd. Merci d utiliser des images de moins de 900 Ko.`;
        this.selectedImages.set([]);
        input.value = '';
        this.errorMessage.set(message);
        return;
      }
    }

    this.errorMessage.set('');
    this.selectedImages.set(files);
  }

  submit(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      this.errorMessage.set('Merci de remplir correctement tous les champs obligatoires.');
      return;
    }
    const formValue = this.form.getRawValue();
    const payload: EventCreatePayload = {
      ...formValue,
      paymentMethod: this.resolvePaymentMethod(formValue.allowCashPayment, formValue.allowInstallmentPayment),
      installmentMonths: formValue.allowInstallmentPayment ? formValue.installmentMonths : null,
      installmentAmount: formValue.allowInstallmentPayment ? formValue.installmentAmount : null
    };
    this.saving.set(true);
    this.errorMessage.set('');

    this.eventService.createEvent(payload, this.selectedImages()).subscribe({
      next: (event) => {
        this.saving.set(false);
        this.toastService.success('Evenement cree', `L'evenement "${event.name}" a ete ajoute avec succes.`);
        void this.router.navigate(['/events']);
      },
      error: (error: HttpErrorResponse) => {
        const message = this.extractErrorMessage(error);
        this.saving.set(false);
        this.errorMessage.set(message);
      }
    });
  }

  getSelectedImageNames(): string {
    return this.selectedImages().map((image) => image.name).join(', ');
  }

  private extractErrorMessage(error: HttpErrorResponse): string {
    if (typeof error.error === 'string' && error.error.trim()) {
      return error.error;
    }

    if (error.error?.message) {
      return error.error.message;
    }

    return 'La creation a echoue. Verifie les informations du formulaire.';
  }

  private resolvePaymentMethod(allowCashPayment: boolean, allowInstallmentPayment: boolean): PaymentMethod {
    if (allowCashPayment && allowInstallmentPayment) {
      return 'COMPTANT_ECHEANCE';
    }

    if (allowInstallmentPayment) {
      return 'ECHEANCE';
    }

    return 'COMPTANT';
  }

  private static atLeastOnePaymentMethodValidator(control: AbstractControl): ValidationErrors | null {
    const allowCashPayment = control.get('allowCashPayment')?.value;
    const allowInstallmentPayment = control.get('allowInstallmentPayment')?.value;
    return allowCashPayment || allowInstallmentPayment ? null : { paymentMethodRequired: true };
  }
}
