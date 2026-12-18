import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { environment } from '@environments/environment';
import { Observable } from 'rxjs';
import { CreatePurchaseRequest, Purchase } from '../models/purchase';

@Injectable({
  providedIn: 'root'
})
export class PurchaseService {
  private readonly http = inject(HttpClient);
  private readonly api = environment.api;

  getAll(): Observable<Purchase[]> {
    return this.http.get<Purchase[]>(`${this.api}purchases`);
  }

  create(purchase: CreatePurchaseRequest): Observable<Purchase> {
    return this.http.post<Purchase>(`${this.api}purchases`, purchase);
  }

  delete(id: number): Observable<void> {
    return this.http.delete<void>(`${this.api}purchases/${id}`);
  }
}
