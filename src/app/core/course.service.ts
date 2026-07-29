import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { API_BASE } from './api.config';
import { Course, CourseQuery, CourseRequest, Lesson, LessonMaterial, LessonRequest, PageResponse } from './models';

@Injectable({ providedIn: 'root' })
export class CourseService {
  private readonly http = inject(HttpClient);
  private readonly url = `${API_BASE}/courses`;

  list(query: CourseQuery = {}): Observable<PageResponse<Course>> {
    let params = new HttpParams();
    if (query.search) {
      params = params.set('search', query.search);
    }
    if (query.category) {
      params = params.set('category', query.category);
    }
    params = params.set('page', query.page ?? 0).set('size', query.size ?? 9);
    return this.http.get<PageResponse<Course>>(this.url, { params });
  }

  getById(id: number): Observable<Course> {
    return this.http.get<Course>(`${this.url}/${id}`);
  }

  getCategories(): Observable<string[]> {
    return this.http.get<string[]>(`${this.url}/categories`);
  }

  getLessons(courseId: number): Observable<Lesson[]> {
    return this.http.get<Lesson[]>(`${this.url}/${courseId}/lessons`);
  }

  addLesson(courseId: number, request: LessonRequest): Observable<Lesson> {
    return this.http.post<Lesson>(`${this.url}/${courseId}/lessons`, request);
  }

  create(request: CourseRequest): Observable<Course> {
    return this.http.post<Course>(this.url, request);
  }

  update(id: number, request: CourseRequest): Observable<Course> {
    return this.http.put<Course>(`${this.url}/${id}`, request);
  }

  delete(id: number): Observable<void> {
    return this.http.delete<void>(`${this.url}/${id}`);
  }

  getMaterials(lessonId: number): Observable<LessonMaterial[]> {
    return this.http.get<LessonMaterial[]>(`${this.url}/lessons/${lessonId}/materials`);
  }

  uploadMaterial(lessonId: number, file: File): Observable<LessonMaterial> {
    const formData = new FormData();
    formData.append('file', file);
    return this.http.post<LessonMaterial>(`${this.url}/lessons/${lessonId}/materials`, formData);
  }

  deleteMaterial(materialId: number): Observable<void> {
    return this.http.delete<void>(`${this.url}/materials/${materialId}`);
  }
}
