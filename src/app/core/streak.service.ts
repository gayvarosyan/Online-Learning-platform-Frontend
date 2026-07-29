import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { API_BASE } from './api.config';
import { Streak } from './models';

@Injectable({ providedIn: 'root' })
export class StreakService {
  private readonly http = inject(HttpClient);
  private readonly url = `${API_BASE}/streaks`;

  getStreak(userId: number): Observable<Streak> {
    return this.http.get<Streak>(this.url, { params: { userId } });
  }
}
