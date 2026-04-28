import { HttpClient, HttpHeaders } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { Observable } from 'rxjs';

import { UserCreatePayload, UserItem, UserUpdatePayload } from '../models/user.model';
import { AuthSessionService } from './auth-session.service';

@Injectable({
  providedIn: 'root'
})
export class UserService {
  private readonly http = inject(HttpClient);
  private readonly authSessionService = inject(AuthSessionService);

  readonly apiBaseUrl = 'http://localhost:8080';
  private readonly usersUrl = `${this.apiBaseUrl}/api/users`;

  getUsers(): Observable<UserItem[]> {
    return this.http.get<UserItem[]>(this.usersUrl, {
      headers: this.buildAuthHeaders()
    });
  }

  getUserById(userId: number): Observable<UserItem> {
    return this.http.get<UserItem>(`${this.usersUrl}/${userId}`, {
      headers: this.buildAuthHeaders()
    });
  }

  createUser(payload: UserCreatePayload): Observable<UserItem> {
    return this.http.post<UserItem>(this.usersUrl, payload, {
      headers: this.buildAuthHeaders()
    });
  }

  updateUser(userId: number, payload: UserUpdatePayload): Observable<UserItem> {
    return this.http.put<UserItem>(`${this.usersUrl}/${userId}`, payload, {
      headers: this.buildAuthHeaders()
    });
  }

  deleteUser(userId: number): Observable<string> {
    return this.http.delete(`${this.usersUrl}/${userId}`, {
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
