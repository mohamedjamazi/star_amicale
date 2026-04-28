import { CommonModule } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { Component, computed, inject, signal } from '@angular/core';

import { RegistrationItem } from '../../models/registration.model';
import { AuthSessionService } from '../../services/auth-session.service';
import { RegistrationService } from '../../services/registration.service';
import { ToastService } from '../../services/toast.service';

@Component({
  selector: 'app-my-registrations',
  imports: [CommonModule],
  templateUrl: './my-registrations.component.html',
  styleUrl: './my-registrations.component.scss'
})
export class MyRegistrationsComponent {
  private readonly authSessionService = inject(AuthSessionService);
  private readonly registrationService = inject(RegistrationService);
  private readonly toastService = inject(ToastService);

  readonly registrations = signal<RegistrationItem[]>([]);
  readonly loading = signal(true);
  readonly errorMessage = signal('');
  readonly downloadingPdfId = signal<number | null>(null);

  readonly activeRegistrations = computed(() =>
    this.registrations().filter((registration) =>
      registration.status === 'PENDING'
      || registration.status === 'CONFIRMED'
    )
  );

  constructor() {
    this.loadRegistrations();
  }

  loadRegistrations(): void {
    const token = this.authSessionService.token().trim();

    if (!token) {
      this.errorMessage.set("Aucune session active. Merci de te reconnecter.");
      this.loading.set(false);
      return;
    }

    this.loading.set(true);
    this.errorMessage.set('');

    this.registrationService.getMyRegistrations(token).subscribe({
      next: (registrations) => {
        this.registrations.set(registrations);
        this.loading.set(false);
      },
      error: (error: HttpErrorResponse) => {
        this.errorMessage.set(this.extractLoadErrorMessage(error));
        this.loading.set(false);
      }
    });
  }

  formatDate(value: string): string {
    return new Intl.DateTimeFormat('fr-FR', {
      day: '2-digit',
      month: 'long',
      year: 'numeric'
    }).format(new Date(value));
  }

  formatDateTime(value: string): string {
    return new Intl.DateTimeFormat('fr-FR', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    }).format(new Date(value));
  }

  getStatusLabel(registration: RegistrationItem): string {
    const { status } = registration;
    switch (status) {
      case 'CONFIRMED':
        return 'Confirmee';
      case 'PENDING':
        return 'En attente de confirmation';
      case 'REJECTED':
        return 'Refusee';
      default:
        return status;
    }
  }

  getRegistrationPaymentLabel(registration: RegistrationItem): string {
    if (registration.paymentMethod === 'ECHEANCE' && registration.installmentMonths) {
      return `Echeance sur ${registration.installmentMonths} mois${registration.installmentAmount ? ` (${registration.installmentAmount} DT / mois)` : ''}`;
    }

    return 'Comptant';
  }

  getOrganizerMailtoLink(registration: RegistrationItem): string {
    const email = registration.eventCreatorEmail?.trim();

    if (!email) {
      return '';
    }

    const subject = encodeURIComponent(`Inscription evenement - ${registration.eventName}`);
    const body = encodeURIComponent(
      `Bonjour,\n\nJe vous contacte au sujet de mon inscription a l'evenement "${registration.eventName}".\n\nMerci.`
    );

    return `mailto:${email}?subject=${subject}&body=${body}`;
  }

  getOrganizerAriaLabel(registration: RegistrationItem): string {
    return `Contacter l'organisateur de ${registration.eventName}`;
  }

  async downloadRegistrationPdf(registration: RegistrationItem): Promise<void> {
    if (this.downloadingPdfId() === registration.id) {
      return;
    }

    this.downloadingPdfId.set(registration.id);

    try {
      const { jsPDF } = await import('jspdf');
      const pdf = new jsPDF({
        orientation: 'portrait',
        unit: 'mm',
        format: 'a4'
      });

      const pageWidth = pdf.internal.pageSize.getWidth();
      const logoDataUrl = await this.loadLogoDataUrl();

      pdf.setFillColor(15, 91, 68);
      pdf.rect(0, 0, pageWidth, 38, 'F');

      if (logoDataUrl) {
        pdf.addImage(logoDataUrl, 'PNG', 14, 8, 28, 20, undefined, 'FAST');
      }

      pdf.setTextColor(255, 255, 255);
      pdf.setFont('helvetica', 'bold');
      pdf.setFontSize(20);
      pdf.text('Confirmation inscription', 50, 18);
      pdf.setFontSize(10);
      pdf.setFont('helvetica', 'normal');
      pdf.text('Star Amicale', 50, 25);

      pdf.setTextColor(22, 60, 47);
      pdf.setFont('helvetica', 'bold');
      pdf.setFontSize(16);
      pdf.text(registration.eventName, 14, 54);

      pdf.setDrawColor(15, 91, 68);
      pdf.setLineWidth(0.8);
      pdf.line(14, 58, pageWidth - 14, 58);

      pdf.setFont('helvetica', 'normal');
      pdf.setFontSize(11);

      const confirmationText =
        `Ce document confirme l'inscription de ${registration.userMatricule} a l'evenement "${registration.eventName}". ` +
        `Mode de paiement choisi : ${this.getRegistrationPaymentLabel(registration)}. ` +
          `Merci de presenter ce fichier ou une copie le jour de l'activite si necessaire.`;

      const wrappedText = pdf.splitTextToSize(confirmationText, pageWidth - 28);
      pdf.text(wrappedText, 14, 69);

      const detailsTop = 94;
      pdf.setFillColor(244, 248, 246);
      pdf.roundedRect(14, detailsTop, pageWidth - 28, 58, 4, 4, 'F');

      pdf.setFont('helvetica', 'bold');
      pdf.setFontSize(12);
      pdf.text('Details de l inscription', 18, detailsTop + 10);

      pdf.setFont('helvetica', 'normal');
      pdf.setFontSize(10.5);
      const lines = [
        `Numero d'inscription : #${registration.id}`,
        `Matricule : ${registration.userMatricule}`,
        `Email : ${registration.userEmail}`,
        `Date de debut : ${this.formatDate(registration.startDate)}`,
        `Date de fin : ${this.formatDate(registration.endDate)}`,
        `Date d'inscription : ${this.formatDateTime(registration.registeredAt)}`,
        `Montant : ${registration.price > 0 ? registration.price + ' DT' : 'Gratuit'}`,
        `Paiement : ${this.getRegistrationPaymentLabel(registration)}`,
        `Statut : ${this.getStatusLabel(registration)}`
      ];

      lines.forEach((line, index) => {
        pdf.text(line, 18, detailsTop + 20 + index * 6.5);
      });

      pdf.setFont('helvetica', 'italic');
      pdf.setFontSize(10);
      pdf.setTextColor(97, 119, 108);
      const footerText =
        'Document genere automatiquement par Star Amicale. Merci de verifier les informations avant utilisation.';
      pdf.text(pdf.splitTextToSize(footerText, pageWidth - 28), 14, 170);

      const fileName = `inscription-${registration.eventName.toLowerCase().replace(/[^a-z0-9]+/gi, '-')}-${registration.id}.pdf`;
      pdf.save(fileName);
    } catch {
      this.toastService.error('PDF impossible', "Le PDF de l'inscription n'a pas pu etre genere.");
    } finally {
      this.downloadingPdfId.set(null);
    }
  }

  private extractLoadErrorMessage(error: HttpErrorResponse): string {
    if (error.status === 401) {
      return 'Session expiree ou invalide. Merci de te reconnecter.';
    }

    if (typeof error.error === 'string' && error.error.trim()) {
      return error.error;
    }

    if (error.error?.message) {
      return error.error.message;
    }

    return "Impossible de charger tes inscriptions pour le moment.";
  }

  private async loadLogoDataUrl(): Promise<string | null> {
    try {
      const response = await fetch('/star.png');
      const blob = await response.blob();
      return await new Promise<string>((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(typeof reader.result === 'string' ? reader.result : '');
        reader.onerror = () => reject(new Error('logo-load-failed'));
        reader.readAsDataURL(blob);
      });
    } catch {
      return null;
    }
  }
}
