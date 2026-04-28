import { CommonModule } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { Component, inject, signal } from '@angular/core';
import { FormArray, FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';

import { SurveyCreatePayload } from '../../models/survey.model';
import { SurveyService } from '../../services/survey.service';
import { ToastService } from '../../services/toast.service';

@Component({
  selector: 'app-survey-create',
  imports: [CommonModule, ReactiveFormsModule, RouterLink],
  templateUrl: './survey-create.component.html',
  styleUrl: './survey-create.component.scss'
})
export class SurveyCreateComponent {
  private readonly formBuilder = inject(FormBuilder);
  private readonly router = inject(Router);
  private readonly surveyService = inject(SurveyService);
  private readonly toastService = inject(ToastService);

  readonly saving = signal(false);
  readonly errorMessage = signal('');

  readonly form = this.formBuilder.nonNullable.group({
    title: ['', [Validators.required]],
    question: ['', [Validators.required]],
    options: this.formBuilder.array([
      this.createOptionControl(),
      this.createOptionControl()
    ]),
    startDate: ['', [Validators.required]],
    endDate: ['', [Validators.required]],
    active: [true, [Validators.required]]
  });

  get options(): FormArray {
    return this.form.controls.options;
  }

  addOption(): void {
    this.options.push(this.createOptionControl());
  }

  removeOption(index: number): void {
    if (this.options.length <= 2) {
      return;
    }

    this.options.removeAt(index);
  }

  submit(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      this.errorMessage.set('Merci de remplir correctement tous les champs obligatoires.');
      return;
    }

    const payload: SurveyCreatePayload = {
      ...this.form.getRawValue(),
      options: this.options.getRawValue()
        .map((option: string) => option.trim())
        .filter((option: string) => option.length > 0)
    };

    if (payload.options.length < 2) {
      this.errorMessage.set('Ajoute au moins deux choix de reponse pour ce sondage.');
      return;
    }

    this.saving.set(true);
    this.errorMessage.set('');

    this.surveyService.createSurvey(payload).subscribe({
      next: (survey) => {
        this.saving.set(false);
        this.toastService.success('Sondage cree', `Le sondage #${survey.id} a ete ajoute avec succes.`);
        void this.router.navigate(['/surveys']);
      },
      error: (error: HttpErrorResponse) => {
        this.saving.set(false);
        this.errorMessage.set(this.extractErrorMessage(error));
      }
    });
  }

  private createOptionControl() {
    return this.formBuilder.nonNullable.control('', Validators.required);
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
}
