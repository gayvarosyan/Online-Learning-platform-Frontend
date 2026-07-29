import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { API_BASE } from './api.config';
import { AssistantMessage } from './models';

@Injectable({ providedIn: 'root' })
export class AssistantService {
  private readonly http = inject(HttpClient);
  private readonly url = `${API_BASE}/assistant`;

  listByUser(userId: number): Observable<AssistantMessage[]> {
    return this.http.get<AssistantMessage[]>(`${this.url}/history`, { params: { userId } });
  }

  chat(userId: number, message: string): Observable<AssistantMessage> {
    return this.http.post<AssistantMessage>(`${this.url}/chat`, { message }, { params: { userId } });
  }

  recommend(userId: number): Observable<AssistantMessage> {
    return this.http.post<AssistantMessage>(`${this.url}/recommend`, {}, { params: { userId } });
  }

  explainLesson(userId: number, courseId: number, lessonId: number): Observable<AssistantMessage> {
    return this.http.post<AssistantMessage>(`${this.url}/explain-lesson`, {}, { params: { userId, courseId, lessonId } });
  }

  summarizeMaterial(userId: number, lessonId: number, materialId: number): Observable<AssistantMessage> {
    return this.http.post<AssistantMessage>(`${this.url}/summarize-material`, {}, { params: { userId, lessonId, materialId } });
  }
}
