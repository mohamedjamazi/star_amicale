import { HttpClient, HttpHeaders } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { Observable } from 'rxjs';

import { ElectionCreatePayload, ElectionItem, ElectionUpdatePayload } from '../models/election.model';
import { AuthSessionService } from './auth-session.service';

@Injectable({
  providedIn: 'root'
})
export class ElectionService {
  private readonly http = inject(HttpClient);
  private readonly authSessionService = inject(AuthSessionService);

  readonly apiBaseUrl = 'http://localhost:8080';
  private readonly electionsUrl = `${this.apiBaseUrl}/api/elections`;

  getElections(): Observable<ElectionItem[]> {
    return this.http.get<ElectionItem[]>(this.electionsUrl);
  }

  getElectionById(electionId: number): Observable<ElectionItem> {
    return this.http.get<ElectionItem>(`${this.electionsUrl}/${electionId}`);
  }

  getDashboardElections(token: string): Observable<ElectionItem[]> {
    return this.http.get<ElectionItem[]>(`${this.electionsUrl}/dashboard`, {
      headers: this.buildAuthHeaders(token)
    });
  }

  createElection(payload: ElectionCreatePayload): Observable<ElectionItem> {
    return this.http.post<ElectionItem>(this.electionsUrl, payload, {
      headers: this.buildAuthHeaders()
    });
  }

  updateElection(electionId: number, payload: ElectionUpdatePayload): Observable<ElectionItem> {
    return this.http.put<ElectionItem>(`${this.electionsUrl}/${electionId}`, payload, {
      headers: this.buildAuthHeaders()
    });
  }

  deleteElection(electionId: number): Observable<string> {
    return this.http.delete(`${this.electionsUrl}/${electionId}`, {
      headers: this.buildAuthHeaders(),
      responseType: 'text'
    });
  }

  vote(electionId: number, candidateId: number, token: string): Observable<ElectionItem> {
    return this.http.post<ElectionItem>(`${this.electionsUrl}/${electionId}/vote`, { candidateId }, {
      headers: this.buildAuthHeaders(token)
    });
  }

  private buildAuthHeaders(token?: string): HttpHeaders {
    return new HttpHeaders({
      Authorization: `Bearer ${token ?? this.authSessionService.token()}`
    });
  }
}
