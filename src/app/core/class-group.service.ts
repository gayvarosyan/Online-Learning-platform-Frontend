import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { API_BASE } from './api.config';
import { ClassGroup, ClassGroupMember, ClassGroupRequest, MyClassGroup } from './models';

@Injectable({ providedIn: 'root' })
export class ClassGroupService {
  private readonly http = inject(HttpClient);
  private readonly url = `${API_BASE}/courses`;

  create(courseId: number, request: ClassGroupRequest): Observable<ClassGroup> {
    return this.http.post<ClassGroup>(`${this.url}/${courseId}/class-groups`, request);
  }

  getByCourse(courseId: number): Observable<ClassGroup[]> {
    return this.http.get<ClassGroup[]>(`${this.url}/${courseId}/class-groups`);
  }

  getByInstructor(instructorId: number): Observable<ClassGroup[]> {
    return this.http.get<ClassGroup[]>(`${this.url}/class-groups`, { params: new HttpParams().set('instructorId', instructorId) });
  }

  getAll(): Observable<ClassGroup[]> {
    return this.http.get<ClassGroup[]>(`${this.url}/class-groups`);
  }

  getById(groupId: number): Observable<ClassGroup> {
    return this.http.get<ClassGroup>(`${this.url}/class-groups/${groupId}`);
  }

  update(groupId: number, request: ClassGroupRequest): Observable<ClassGroup> {
    return this.http.put<ClassGroup>(`${this.url}/class-groups/${groupId}`, request);
  }

  delete(groupId: number): Observable<void> {
    return this.http.delete<void>(`${this.url}/class-groups/${groupId}`);
  }

  invite(groupId: number, userId: number): Observable<ClassGroupMember> {
    return this.http.post<ClassGroupMember>(`${this.url}/class-groups/${groupId}/members`, { userId });
  }

  getMembers(groupId: number): Observable<ClassGroupMember[]> {
    return this.http.get<ClassGroupMember[]>(`${this.url}/class-groups/${groupId}/members`);
  }

  removeMember(groupId: number, userId: number): Observable<void> {
    return this.http.delete<void>(`${this.url}/class-groups/${groupId}/members/${userId}`);
  }

  respond(groupId: number, userId: number, accept: boolean): Observable<ClassGroupMember> {
    return this.http.patch<ClassGroupMember>(`${this.url}/class-groups/${groupId}/members/${userId}/respond`, { accept });
  }

  getMine(userId: number): Observable<MyClassGroup[]> {
    return this.http.get<MyClassGroup[]>(`${this.url}/class-groups/mine`, { params: new HttpParams().set('userId', userId) });
  }
}
