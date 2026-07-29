import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { API_BASE } from './api.config';
import { AnnouncementRequest, Notification } from './models';

@Injectable({ providedIn: 'root' })
export class NotificationService {
  private readonly http = inject(HttpClient);
  private readonly url = `${API_BASE}/notifications`;

  list(): Observable<Notification[]> {
    return this.http.get<Notification[]>(this.url);
  }

  sendAnnouncement(request: AnnouncementRequest): Observable<{ recipientCount: number }> {
    return this.http.post<{ recipientCount: number }>(`${this.url}/announcements`, request);
  }

  listByUser(userId: number): Observable<Notification[]> {
    return this.http.get<Notification[]>(this.url, { params: { userId } });
  }

  getById(id: number): Observable<Notification> {
    return this.http.get<Notification>(`${this.url}/${id}`);
  }

  stream(userId: number): Observable<Notification> {
    return new Observable<Notification>((subscriber) => {
      const source = new EventSource(`${this.url}/stream?userId=${userId}`);
      source.addEventListener('notification', (event) => {
        subscriber.next(JSON.parse((event as MessageEvent).data) as Notification);
      });
      return () => source.close();
    });
  }
}
