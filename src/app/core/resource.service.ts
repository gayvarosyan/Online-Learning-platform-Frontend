import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { API_BASE } from './api.config';
import { CreateFolderRequest, PageResponse, RenameResourceRequest, ResourceItem, ResourceQuery } from './models';

@Injectable({ providedIn: 'root' })
export class ResourceService {
  private readonly http = inject(HttpClient);
  private readonly url = `${API_BASE}/resources`;

  list(query: ResourceQuery): Observable<PageResponse<ResourceItem>> {
    let params = new HttpParams().set('ownerId', query.ownerId);
    if (query.parentId != null) {
      params = params.set('parentId', query.parentId);
    }
    if (query.search) {
      params = params.set('search', query.search);
    }
    params = params.set('page', query.page ?? 0).set('size', query.size ?? 20);
    return this.http.get<PageResponse<ResourceItem>>(this.url, { params });
  }

  createFolder(request: CreateFolderRequest): Observable<ResourceItem> {
    return this.http.post<ResourceItem>(`${this.url}/folders`, request);
  }

  uploadFile(ownerId: number, parentId: number | null, file: File): Observable<ResourceItem> {
    const formData = new FormData();
    formData.append('file', file);
    let params = new HttpParams().set('ownerId', ownerId);
    if (parentId != null) {
      params = params.set('parentId', parentId);
    }
    return this.http.post<ResourceItem>(`${this.url}/files`, formData, { params });
  }

  rename(ownerId: number, id: number, request: RenameResourceRequest): Observable<ResourceItem> {
    return this.http.patch<ResourceItem>(`${this.url}/${id}`, request, { params: { ownerId } });
  }

  delete(ownerId: number, id: number): Observable<void> {
    return this.http.delete<void>(`${this.url}/${id}`, { params: { ownerId } });
  }
}
