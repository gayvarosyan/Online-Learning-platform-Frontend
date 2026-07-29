import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { API_BASE } from './api.config';
import { CommunityQuery, PageResponse, User, UserRequest, UserUpdateRequest } from './models';

@Injectable({ providedIn: 'root' })
export class UserService {
  private readonly http = inject(HttpClient);
  private readonly url = `${API_BASE}/users`;

  list(): Observable<User[]> {
    return this.http.get<User[]>(this.url);
  }

  searchCommunity(query: CommunityQuery = {}): Observable<PageResponse<User>> {
    let params = new HttpParams();
    if (query.search) {
      params = params.set('search', query.search);
    }
    params = params.set('page', query.page ?? 0).set('size', query.size ?? 12);
    return this.http.get<PageResponse<User>>(`${this.url}/community`, { params });
  }

  updateBio(id: number, bio: string): Observable<User> {
    return this.http.patch<User>(`${this.url}/${id}/bio`, { bio });
  }

  getById(id: number): Observable<User> {
    return this.http.get<User>(`${this.url}/${id}`);
  }

  register(request: UserRequest): Observable<User> {
    return this.http.post<User>(this.url, request);
  }

  createManaged(request: UserRequest): Observable<User> {
    return this.http.post<User>(`${this.url}/admin`, request);
  }

  update(id: number, request: UserUpdateRequest): Observable<User> {
    return this.http.put<User>(`${this.url}/${id}`, request);
  }

  delete(id: number): Observable<void> {
    return this.http.delete<void>(`${this.url}/${id}`);
  }

  uploadProfilePicture(id: number, file: File): Observable<User> {
    const formData = new FormData();
    formData.append('file', file);
    return this.http.post<User>(`${this.url}/${id}/profile-picture`, formData);
  }

  deleteProfilePicture(id: number): Observable<User> {
    return this.http.delete<User>(`${this.url}/${id}/profile-picture`);
  }
}
