import { inject, Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { environment } from '@environments/environment';
import { Observable } from 'rxjs';
import { CreateSellRequest, Sell } from '../models/sell';

export interface ProductStockInfo {
  id: number;
  product_id: number;
  quantity: number;
}

@Injectable({
  providedIn: 'root'
})
export class SellService {
  private readonly http = inject(HttpClient);
  private readonly api = environment.api;

  getAll(): Observable<Sell[]> {
    return this.http.get<Sell[]>(`${this.api}sells`);
  }

  getById(id: number): Observable<Sell> {
    return this.http.get<Sell>(`${this.api}sells/${id}`);
  }

  create(sell: CreateSellRequest): Observable<Sell> {
    return this.http.post<Sell>(`${this.api}sells`, sell);
  }

  delete(id: number): Observable<void> {
    return this.http.delete<void>(`${this.api}sells/${id}`);
  }

  getProductStocks(): Observable<ProductStockInfo[]> {
    return this.http.get<ProductStockInfo[]>(`${this.api}product-stocks`);
  }
}
