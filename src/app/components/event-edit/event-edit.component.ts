import { CommonModule } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { Component, inject, signal } from '@angular/core';
import { AbstractControl, FormBuilder, ReactiveFormsModule, ValidationErrors, Validators } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { startWith } from 'rxjs';

import { EventUpdatePayload, PaymentMethod } from '../../models/event.model';
import { EventService } from '../../services/event.service';
import { ToastService } from '../../services/toast.service';

@Component({
  selector: 'app-event-edit',
  imports: [CommonModule, ReactiveFormsModule, RouterLink],
  templateUrl: './event-edit.component.html',
  styleUrl: './event-edit.component.scss'
})
export class EventEditComponent {
  private static readonly MAX_IMAGE_SIZE_BYTES = 900 * 1024;

  private readonly formBuilder = inject(FormBuilder);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly eventService = inject(EventService);
  private readonly toastService = inject(ToastService);

  readonly eventId = Number(this.route.snapshot.paramMap.get('id'));
  readonly loading = signal(true);
  readonly saving = signal(false);
  readonly errorMessage = signal('');
  readonly successMessage = signal('');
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
  }, { validators: [EventEditComponent.atLeastOnePaymentMethodValidator] });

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

    this.loadEvent();
  }

  loadEvent(): void {
    this.loading.set(true);
    this.errorMessage.set('');

    this.eventService.getEventById(this.eventId).subscribe({
      next: (event) => {
        const paymentSelection = this.resolvePaymentSelection(event.paymentMethod);
        this.form.patchValue({
          name: event.name,
          category: event.category ?? '',
          description: event.description,
          totalPlaces: event.totalPlaces,
          price: event.price,
          allowCashPayment: paymentSelection.allowCashPayment,
          allowInstallmentPayment: paymentSelection.allowInstallmentPayment,
          installmentMonths: paymentSelection.allowInstallmentPayment ? event.installmentMonths : null,
          installmentAmount: paymentSelection.allowInstallmentPayment ? event.installmentAmount : null,
          startDate: event.startDate,
          endDate: event.endDate,
          registrationStartDate: event.registrationStartDate ?? event.startDate,
          registrationEndDate: event.registrationEndDate ?? event.endDate
        });
        this.loading.set(false);
      },
      error: (error: HttpErrorResponse) => {
        const message = this.extractErrorMessage(error, `Impossible de charger l'evenement #${this.eventId}.`);
        this.errorMessage.set(message);
        this.loading.set(false);
      }
    });
  }

  onImagesSelected(event: Event): void {
    const input = event.target as HTMLInputElement;
    const files = Array.from(input.files ?? []);

    for (const file of files) {
      if (file.size > EventEditComponent.MAX_IMAGE_SIZE_BYTES) {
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
    const payload: EventUpdatePayload = {
      ...formValue,
      paymentMethod: this.resolvePaymentMethod(formValue.allowCashPayment, formValue.allowInstallmentPayment),
      installmentMonths: formValue.allowInstallmentPayment ? formValue.installmentMonths : null,
      installmentAmount: formValue.allowInstallmentPayment ? formValue.installmentAmount : null
    };
    this.saving.set(true);
    this.errorMessage.set('');
    this.successMessage.set('');

    this.eventService.updateEvent(this.eventId, payload, this.selectedImages()).subscribe({
      next: () => {
        this.saving.set(false);
        this.successMessage.set(`L'evenement #${this.eventId} a ete mis a jour.`);
        this.toastService.success('Modification enregistree', `L'evenement #${this.eventId} a ete mis a jour.`);
        void this.router.navigate(['/events']);
      },
      error: (error: HttpErrorResponse) => {
        this.saving.set(false);
        const message = this.extractErrorMessage(error, 'La mise a jour a echoue. Verifie les donnees saisies.');
        this.errorMessage.set(message);
      }
    });
  }

  getSelectedImageNames(): string {
    return this.selectedImages().map((image) => image.name).join(', ');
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

  private resolvePaymentMethod(allowCashPayment: boolean, allowInstallmentPayment: boolean): PaymentMethod {
    if (allowCashPayment && allowInstallmentPayment) {
      return 'COMPTANT_ECHEANCE';
    }

    if (allowInstallmentPayment) {
      return 'ECHEANCE';
    }

    return 'COMPTANT';
  }

  private resolvePaymentSelection(paymentMethod: PaymentMethod | null | undefined): { allowCashPayment: boolean; allowInstallmentPayment: boolean } {
    switch (paymentMethod) {
      case 'ECHEANCE':
        return { allowCashPayment: false, allowInstallmentPayment: true };
      case 'COMPTANT_ECHEANCE':
        return { allowCashPayment: true, allowInstallmentPayment: true };
      default:
        return { allowCashPayment: true, allowInstallmentPayment: false };
    }
  }

  private static atLeastOnePaymentMethodValidator(control: AbstractControl): ValidationErrors | null {
    const allowCashPayment = control.get('allowCashPayment')?.value;
    const allowInstallmentPayment = control.get('allowInstallmentPayment')?.value;
    return allowCashPayment || allowInstallmentPayment ? null : { paymentMethodRequired: true };
  }
}
