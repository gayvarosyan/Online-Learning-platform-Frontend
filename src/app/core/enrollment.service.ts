import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { API_BASE } from './api.config';
import { Enrollment, EnrollmentRequest } from './models';

@Injectable({ providedIn: 'root' })
export class EnrollmentService {
  private readonly http = inject(HttpClient);
  private readonly url = `${API_BASE}/enrollments`;

  listByUser(userId: number): Observable<Enrollment[]> {
    return this.http.get<Enrollment[]>(this.url, { params: { userId } });
  }

  getById(id: number): Observable<Enrollment> {
    return this.http.get<Enrollment>(`${this.url}/${id}`);
  }

  enroll(request: EnrollmentRequest): Observable<Enrollment> {
    return this.http.post<Enrollment>(this.url, request);
  }

  completedLessons(enrollmentId: number): Observable<number[]> {
    return this.http.get<number[]>(`${this.url}/${enrollmentId}/lessons/completed`);
  }

  completeLesson(enrollmentId: number, lessonId: number): Observable<number[]> {
    return this.http.post<number[]>(`${this.url}/${enrollmentId}/lessons/${lessonId}/complete`, {});
  }

  uncompleteLesson(enrollmentId: number, lessonId: number): Observable<number[]> {
    return this.http.delete<number[]>(`${this.url}/${enrollmentId}/lessons/${lessonId}/complete`);
  }
}
