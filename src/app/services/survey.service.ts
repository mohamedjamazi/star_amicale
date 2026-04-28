import { HttpClient, HttpHeaders } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { Observable } from 'rxjs';

import { SurveyCreatePayload, SurveyItem, SurveyUpdatePayload, SurveyVotePayload } from '../models/survey.model';
import { AuthSessionService } from './auth-session.service';

@Injectable({
  providedIn: 'root'
})
export class SurveyService {
  private readonly http = inject(HttpClient);
  private readonly authSessionService = inject(AuthSessionService);

  readonly apiBaseUrl = 'http://localhost:8080';
  private readonly surveysUrl = `${this.apiBaseUrl}/api/surveys`;

  getSurveys(): Observable<SurveyItem[]> {
    return this.http.get<SurveyItem[]>(this.surveysUrl);
  }

  getSurveyById(surveyId: number): Observable<SurveyItem> {
    return this.http.get<SurveyItem>(`${this.surveysUrl}/${surveyId}`);
  }

  getDashboardSurveys(token: string): Observable<SurveyItem[]> {
    return this.http.get<SurveyItem[]>(`${this.surveysUrl}/dashboard`, {
      headers: this.buildAuthHeaders(token)
    });
  }

  createSurvey(payload: SurveyCreatePayload): Observable<SurveyItem> {
    return this.http.post<SurveyItem>(this.surveysUrl, payload, {
      headers: this.buildAuthHeaders()
    });
  }

  updateSurvey(surveyId: number, payload: SurveyUpdatePayload): Observable<SurveyItem> {
    return this.http.put<SurveyItem>(`${this.surveysUrl}/${surveyId}`, payload, {
      headers: this.buildAuthHeaders()
    });
  }

  deleteSurvey(surveyId: number): Observable<string> {
    return this.http.delete(`${this.surveysUrl}/${surveyId}`, {
      headers: this.buildAuthHeaders(),
      responseType: 'text'
    });
  }

  vote(surveyId: number, payload: SurveyVotePayload, token: string): Observable<SurveyItem> {
    return this.http.post<SurveyItem>(`${this.surveysUrl}/${surveyId}/vote`, payload, {
      headers: this.buildAuthHeaders(token)
    });
  }

  private buildAuthHeaders(token?: string): HttpHeaders {
    return new HttpHeaders({
      Authorization: `Bearer ${token ?? this.authSessionService.token()}`
    });
  }
}
