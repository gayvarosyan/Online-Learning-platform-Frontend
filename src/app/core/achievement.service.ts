import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { API_BASE } from './api.config';
import { Achievement } from './models';

@Injectable({ providedIn: 'root' })
export class AchievementService {
  private readonly http = inject(HttpClient);
  private readonly url = `${API_BASE}/achievements`;

  listByUser(userId: number): Observable<Achievement[]> {
    return this.http.get<Achievement[]>(this.url, { params: { userId } });
  }
}
