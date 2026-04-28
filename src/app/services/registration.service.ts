import { HttpClient, HttpHeaders } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { Observable } from 'rxjs';

import { RegistrationItem } from '../models/registration.model';
import { AuthSessionService } from './auth-session.service';

@Injectable({
  providedIn: 'root'
})
export class RegistrationService {
  private readonly http = inject(HttpClient);
  private readonly authSessionService = inject(AuthSessionService);

  readonly apiBaseUrl = 'http://localhost:8080';
  private readonly registrationsUrl = `${this.apiBaseUrl}/api/registrations`;

  createRegistration(eventId: number, paymentMethod: 'COMPTANT' | 'ECHEANCE', token: string): Observable<RegistrationItem> {
    return this.http.post<RegistrationItem>(`${this.registrationsUrl}/events/${eventId}`, {
      paymentMethod
    }, {
      headers: this.buildAuthHeaders(token)
    });
  }

  getAllRegistrations(): Observable<RegistrationItem[]> {
    return this.http.get<RegistrationItem[]>(this.registrationsUrl, {
      headers: this.buildAuthHeaders()
    });
  }

  approveRegistration(registrationId: number): Observable<RegistrationItem> {
    return this.http.put<RegistrationItem>(`${this.registrationsUrl}/${registrationId}/approve`, null, {
      headers: this.buildAuthHeaders()
    });
  }

  rejectRegistration(registrationId: number): Observable<RegistrationItem> {
    return this.http.put<RegistrationItem>(`${this.registrationsUrl}/${registrationId}/reject`, null, {
      headers: this.buildAuthHeaders()
    });
  }

  getMyRegistrations(token: string): Observable<RegistrationItem[]> {
    return this.http.get<RegistrationItem[]>(`${this.registrationsUrl}/me`, {
      headers: this.buildAuthHeaders(token)
    });
  }

  approveCancellation(registrationId: number): Observable<RegistrationItem> {
    return this.http.put<RegistrationItem>(`${this.registrationsUrl}/${registrationId}/approve-cancellation`, null, {
      headers: this.buildAuthHeaders()
    });
  }

  rejectCancellation(registrationId: number): Observable<RegistrationItem> {
    return this.http.put<RegistrationItem>(`${this.registrationsUrl}/${registrationId}/reject-cancellation`, null, {
      headers: this.buildAuthHeaders()
    });
  }

  deleteRegistration(registrationId: number): Observable<string> {
    return this.http.delete(`${this.registrationsUrl}/${registrationId}`, {
      headers: this.buildAuthHeaders(),
      responseType: 'text'
    });
  }

  exportRegistrations(eventId: number): Observable<Blob> {
    return this.http.get(`${this.registrationsUrl}/export/events/${eventId}`, {
      headers: this.buildAuthHeaders(),
      responseType: 'blob'
    });
  }

  private buildAuthHeaders(token?: string): HttpHeaders {
    return new HttpHeaders({
      Authorization: `Bearer ${token ?? this.authSessionService.token()}`
    });
  }
}
