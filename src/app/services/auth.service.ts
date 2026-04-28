import { HttpClient, HttpHeaders } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { Observable } from 'rxjs';

import { AuthResponse, ForgotPasswordPayload, LoginPayload, ProfileUpdatePayload, ResetPasswordPayload } from '../models/auth.model';
import { UserItem } from '../models/user.model';

@Injectable({
  providedIn: 'root'
})
export class AuthService {
  private readonly http = inject(HttpClient);

  readonly apiBaseUrl = 'http://localhost:8080';
  private readonly authUrl = `${this.apiBaseUrl}/api/auth`;

  login(payload: LoginPayload): Observable<AuthResponse> {
    return this.http.post<AuthResponse>(`${this.authUrl}/login`, payload);
  }

  requestPasswordReset(payload: ForgotPasswordPayload): Observable<string> {
    return this.http.post(`${this.authUrl}/forgot-password`, payload, {
      responseType: 'text'
    });
  }

  resetPassword(payload: ResetPasswordPayload): Observable<string> {
    return this.http.post(`${this.authUrl}/reset-password`, payload, {
      responseType: 'text'
    });
  }

  getCurrentProfile(token: string): Observable<UserItem> {
    return this.http.get<UserItem>(`${this.authUrl}/me`, {
      headers: this.buildAuthHeaders(token)
    });
  }

  updateCurrentProfile(token: string, payload: ProfileUpdatePayload): Observable<UserItem> {
    return this.http.put<UserItem>(`${this.authUrl}/me`, payload, {
      headers: this.buildAuthHeaders(token)
    });
  }

  logout(token: string): Observable<string> {
    return this.http.post(`${this.authUrl}/logout`, null, {
      headers: this.buildAuthHeaders(token),
      responseType: 'text'
    });
  }

  private buildAuthHeaders(token: string): HttpHeaders {
    return new HttpHeaders({
      Authorization: `Bearer ${token}`
    });
  }
}
