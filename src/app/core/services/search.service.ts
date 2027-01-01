import { Injectable, inject, signal } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, of } from 'rxjs';
import { catchError } from 'rxjs/operators';
import { environment } from '@environments/environment';

export interface SearchItem {
  id: number;
  title: string;
  subtitle?: string;
  route?: string;
}

export interface GlobalSearchResult {
  products?: SearchItem[];
  brands?: SearchItem[];
  categories?: SearchItem[];
  suppliers?: SearchItem[];
  customers?: SearchItem[];
}

@Injectable({
  providedIn: 'root'
})
export class SearchService {
  private readonly http = inject(HttpClient);
  private readonly apiUrl = environment.api;

  readonly isOpen = signal<boolean>(false);

  open(): void {
    this.isOpen.set(true);
  }

  close(): void {
    this.isOpen.set(false);
  }

  toggle(): void {
    this.isOpen.update(val => !val);
  }

  search(query: string): Observable<GlobalSearchResult> {
    const trimmed = query.trim();
    if (!trimmed) {
      return of({
        products: [],
        brands: [],
        categories: [],
        suppliers: [],
        customers: []
      });
    }

    return this.http.get<GlobalSearchResult>(`${this.apiUrl}search`, {
      params: { q: trimmed }
    }).pipe(
      catchError(() => {
        return of({
          products: [],
          brands: [],
          categories: [],
          suppliers: [],
          customers: []
        });
      })
    );
  }
}
