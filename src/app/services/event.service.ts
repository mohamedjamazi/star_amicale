import { HttpClient, HttpHeaders } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { Observable } from 'rxjs';

import { EventCreatePayload, EventItem, EventUpdatePayload } from '../models/event.model';
import { AuthSessionService } from './auth-session.service';

@Injectable({
  providedIn: 'root'
})
export class EventService {
  private readonly http = inject(HttpClient);
  private readonly authSessionService = inject(AuthSessionService);

  readonly apiBaseUrl = 'http://localhost:8080';
  private readonly eventsUrl = `${this.apiBaseUrl}/api/events`;

  getEvents(): Observable<EventItem[]> {
    return this.http.get<EventItem[]>(this.eventsUrl);
  }

  getEventById(eventId: number): Observable<EventItem> {
    return this.http.get<EventItem>(`${this.eventsUrl}/${eventId}`);
  }

  createEvent(payload: EventCreatePayload, images: File[]): Observable<EventItem> {
    return this.http.post<EventItem>(this.eventsUrl, this.buildEventFormData(payload, images), {
      headers: this.buildAuthHeaders()
    });
  }

  deleteEvent(eventId: number): Observable<string> {
    return this.http.delete(`${this.eventsUrl}/${eventId}`, {
      headers: this.buildAuthHeaders(),
      responseType: 'text'
    });
  }

  updateEvent(eventId: number, payload: EventUpdatePayload, images: File[]): Observable<EventItem> {
    return this.http.put<EventItem>(`${this.eventsUrl}/${eventId}`, this.buildEventFormData(payload, images), {
      headers: this.buildAuthHeaders()
    });
  }

  registerToEvent(eventId: number, token: string): Observable<string> {
    return this.http.post(`${this.eventsUrl}/${eventId}/register`, null, {
      headers: new HttpHeaders({
        Authorization: `Bearer ${token}`
      }),
      responseType: 'text'
    });
  }

  private buildEventFormData(payload: EventCreatePayload | EventUpdatePayload, images: File[]): FormData {
    const formData = new FormData();
    formData.append('event', new Blob([JSON.stringify(payload)], { type: 'application/json' }));

    for (const image of images) {
      formData.append('images', image);
    }

    return formData;
  }

  private buildAuthHeaders(): HttpHeaders {
    return new HttpHeaders({
      Authorization: `Bearer ${this.authSessionService.token()}`
    });
  }
}
