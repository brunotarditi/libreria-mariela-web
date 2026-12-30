import { HttpClient, HttpParams } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { environment } from '@environments/environment';
import { Observable } from 'rxjs';
import {
  ConvertRestockToPurchaseRequest,
  ConvertRestockToPurchaseResult,
  CreateRestockListRequest,
  LowStockProduct,
  RestockList,
  UpdateRestockListRequest
} from '../models/restock';

@Injectable({
  providedIn: 'root'
})
export class RestockService {
  private readonly http = inject(HttpClient);
  private readonly api = `${environment.api}restock-lists`;

  getAll(status?: string): Observable<RestockList[]> {
    const params = status ? new HttpParams().set('status', status) : undefined;
    return this.http.get<RestockList[]>(this.api, { params });
  }

  getById(id: number): Observable<RestockList> {
    return this.http.get<RestockList>(`${this.api}/${id}`);
  }

  getLowStock(): Observable<LowStockProduct[]> {
    return this.http.get<LowStockProduct[]>(`${this.api}/low-stock`);
  }

  create(req: CreateRestockListRequest): Observable<RestockList> {
    return this.http.post<RestockList>(this.api, req);
  }

  update(id: number, req: UpdateRestockListRequest): Observable<RestockList> {
    return this.http.put<RestockList>(`${this.api}/${id}`, req);
  }

  toggleItem(listId: number, itemId: number, body: { checked: boolean }): Observable<RestockList> {
    return this.http.patch<RestockList>(`${this.api}/${listId}/items/${itemId}/toggle`, body);
  }

  convertToPurchase(
    listId: number,
    req: ConvertRestockToPurchaseRequest
  ): Observable<ConvertRestockToPurchaseResult> {
    return this.http.post<ConvertRestockToPurchaseResult>(`${this.api}/${listId}/convert-to-purchase`, req);
  }

  delete(id: number): Observable<void> {
    return this.http.delete<void>(`${this.api}/${id}`);
  }
}
