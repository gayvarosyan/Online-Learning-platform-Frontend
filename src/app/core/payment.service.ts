import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { API_BASE } from './api.config';
import { Payment, PaymentRequest } from './models';

@Injectable({ providedIn: 'root' })
export class PaymentService {
  private readonly http = inject(HttpClient);
  private readonly url = `${API_BASE}/payments`;

  listByUser(userId: number): Observable<Payment[]> {
    return this.http.get<Payment[]>(this.url, { params: { userId } });
  }

  getById(id: number): Observable<Payment> {
    return this.http.get<Payment>(`${this.url}/${id}`);
  }

  pay(request: PaymentRequest): Observable<Payment> {
    return this.http.post<Payment>(this.url, request);
  }
}
