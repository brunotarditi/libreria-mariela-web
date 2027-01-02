import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { environment } from '@environments/environment';
import { Product, ProductData } from '../model/product';
import { Observable } from 'rxjs';
import { AICommitItem, AICommitResponse, AIParseOptions, AIParseResponse } from '../models/ai-import';

@Injectable({
  providedIn: 'root'
})
export class ProductService {

  private api = environment.api;
  private httpClient = inject(HttpClient);

  getAll(): Observable<ProductData[]>{
    return this.httpClient.get<ProductData[]>(this.api + 'products')
  }

  getById(id: number): Observable<Product>{
    return this.httpClient.get<Product>(this.api + 'products/' + id)
  }

  save(product: Product): Observable<Product>{
    return this.httpClient.post<Product>(this.api + 'products', product)
  }

  saveMany(products: Product[]): Observable<Product[]>{
    return this.httpClient.post<Product[]>(this.api + 'products/list', products)
  }

  update(id:number, product: Product): Observable<Product>{
    return this.httpClient.put<Product>(this.api + 'products/' + id, product)
  }

  deleteById(id:number): Observable<string>{
    return this.httpClient.delete<string>(this.api + 'products/' + id)
  }

  bulkDelete(ids: number[]): Observable<{ success: boolean; message: string; deleted_count: number }> {
    return this.httpClient.post<{ success: boolean; message: string; deleted_count: number }>(this.api + 'products/bulk-delete', { ids });
  }

  exportExcel(): Observable<Blob> {
    return this.httpClient.get<Blob>(this.api + 'products/export', {
      responseType: 'blob' as 'json',
    })
  }

  importExcel(file: File): Observable<string> {
    const formData = new FormData();
    formData.append('file', file);
    return this.httpClient.post<string>(this.api + 'products/import', formData)
  }

  parseWithAI(file: File, options: AIParseOptions = {}): Observable<AIParseResponse> {
    const formData = new FormData();
    formData.append('file', file);
    if (options.defaultMargin !== undefined) {
      formData.append('default_margin', String(options.defaultMargin));
    }
    if (options.mode) {
      formData.append('mode', options.mode);
    }
    if (options.keywords?.trim()) {
      formData.append('keywords', options.keywords.trim());
    }
    if (options.pageRange?.trim()) {
      formData.append('page_range', options.pageRange.trim());
    }
    if (options.userHint?.trim()) {
      formData.append('user_hint', options.userHint.trim());
    }
    return this.httpClient.post<AIParseResponse>(this.api + 'products/ai-parse', formData);
  }

  commitAIImport(items: AICommitItem[]): Observable<AICommitResponse> {
    return this.httpClient.post<AICommitResponse>(this.api + 'products/ai-commit', { items });
  }
}
