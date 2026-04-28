import { HttpClient, HttpHeaders } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { Observable } from 'rxjs';

import { AdminCreatePayload, AdminItem, AdminUpdatePayload } from '../models/admin.model';
import { AuthSessionService } from './auth-session.service';

@Injectable({
  providedIn: 'root'
})
export class AdminService {
  private readonly http = inject(HttpClient);
  private readonly authSessionService = inject(AuthSessionService);

  readonly apiBaseUrl = 'http://localhost:8080';
  private readonly adminsUrl = `${this.apiBaseUrl}/api/admins`;

  getAdmins(): Observable<AdminItem[]> {
    return this.http.get<AdminItem[]>(this.adminsUrl, {
      headers: this.buildAuthHeaders()
    });
  }

  getAdminById(adminId: number): Observable<AdminItem> {
    return this.http.get<AdminItem>(`${this.adminsUrl}/${adminId}`, {
      headers: this.buildAuthHeaders()
    });
  }

  createAdmin(payload: AdminCreatePayload): Observable<AdminItem> {
    return this.http.post<AdminItem>(this.adminsUrl, payload, {
      headers: this.buildAuthHeaders()
    });
  }

  updateAdmin(adminId: number, payload: AdminUpdatePayload): Observable<AdminItem> {
    return this.http.put<AdminItem>(`${this.adminsUrl}/${adminId}`, payload, {
      headers: this.buildAuthHeaders()
    });
  }

  deleteAdmin(adminId: number): Observable<string> {
    return this.http.delete(`${this.adminsUrl}/${adminId}`, {
      headers: this.buildAuthHeaders(),
      responseType: 'text'
    });
  }

  private buildAuthHeaders(): HttpHeaders {
    const token = this.authSessionService.token();
    return new HttpHeaders({
      Authorization: `Bearer ${token}`
    });
  }
}
