import { CommonModule } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { Component, inject, signal } from '@angular/core';
import { FormArray, FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';

import { SurveyUpdatePayload } from '../../models/survey.model';
import { SurveyService } from '../../services/survey.service';
import { ToastService } from '../../services/toast.service';

@Component({
  selector: 'app-survey-edit',
  imports: [CommonModule, ReactiveFormsModule, RouterLink],
  templateUrl: './survey-edit.component.html',
  styleUrl: './survey-edit.component.scss'
})
export class SurveyEditComponent {
  private readonly formBuilder = inject(FormBuilder);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly surveyService = inject(SurveyService);
  private readonly toastService = inject(ToastService);

  readonly surveyId = Number(this.route.snapshot.paramMap.get('id'));
  readonly loading = signal(true);
  readonly saving = signal(false);
  readonly errorMessage = signal('');

  readonly form = this.formBuilder.nonNullable.group({
    title: ['', [Validators.required]],
    question: ['', [Validators.required]],
    options: this.formBuilder.array([]),
    startDate: ['', [Validators.required]],
    endDate: ['', [Validators.required]],
    active: [true, [Validators.required]]
  });

  get options(): FormArray {
    return this.form.controls.options;
  }

  constructor() {
    this.loadSurvey();
  }

  addOption(value = ''): void {
    this.options.push(this.formBuilder.nonNullable.control(value, Validators.required));
  }

  removeOption(index: number): void {
    if (this.options.length <= 2) {
      return;
    }

    this.options.removeAt(index);
  }

  loadSurvey(): void {
    this.loading.set(true);
    this.errorMessage.set('');

    this.surveyService.getSurveyById(this.surveyId).subscribe({
      next: (survey) => {
        while (this.options.length) {
          this.options.removeAt(0);
        }

        const normalizedOptions = this.normalizeOptions(survey.options);

        for (const option of normalizedOptions) {
          this.addOption(option);
        }

        if (this.options.length < 2) {
          this.addOption('Option 1');
          this.addOption('Option 2');
        }

        this.form.patchValue({
          title: survey.title,
          question: survey.question,
          startDate: survey.startDate,
          endDate: survey.endDate,
          active: survey.active
        });
        this.loading.set(false);
      },
      error: (error: HttpErrorResponse) => {
        this.errorMessage.set(
          this.extractErrorMessage(error, `Impossible de charger le sondage #${this.surveyId}.`)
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

    const payload: SurveyUpdatePayload = {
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

    this.surveyService.updateSurvey(this.surveyId, payload).subscribe({
      next: () => {
        this.saving.set(false);
        this.toastService.success('Modification enregistree', `Le sondage #${this.surveyId} a ete mis a jour.`);
        void this.router.navigate(['/surveys']);
      },
      error: (error: HttpErrorResponse) => {
        this.saving.set(false);
        this.errorMessage.set(
          this.extractErrorMessage(error, 'La mise a jour a echoue. Verifie les donnees saisies.')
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

  private normalizeOptions(options: unknown): string[] {
    if (!Array.isArray(options)) {
      return [];
    }

    return options
      .map((option, index) => {
        if (typeof option === 'string') {
          return option.trim();
        }

        if (option && typeof option === 'object' && 'label' in option) {
          const label = String((option as { label?: unknown }).label ?? '').trim();
          return label || `Option ${index + 1}`;
        }

        return `Option ${index + 1}`;
      })
      .filter((option) => option.length > 0);
  }
}
