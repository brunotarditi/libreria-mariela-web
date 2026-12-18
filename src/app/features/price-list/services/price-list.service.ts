import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { environment } from '@environments/environment';
import { Observable } from 'rxjs';
import { CreatePriceListEntry, PriceListEntry } from '../models/price-list';

@Injectable({
  providedIn: 'root'
})
export class PriceListService {
  private readonly http = inject(HttpClient);
  private readonly api = environment.api;

  getAll(): Observable<PriceListEntry[]> {
    return this.http.get<PriceListEntry[]>(`${this.api}prices`);
  }

  create(price: CreatePriceListEntry): Observable<PriceListEntry> {
    return this.http.post<PriceListEntry>(`${this.api}prices`, price);
  }

  currentPricesByProduct(entries: PriceListEntry[], now = Date.now()): Map<number, PriceListEntry> {
    const currentPrices = new Map<number, PriceListEntry>();

    for (const entry of entries) {
      if ((entry.is_active ?? entry.IsActive) !== true) continue;

      const effectiveAt = this.effectiveTimestamp(entry);
      if (!Number.isFinite(effectiveAt) || effectiveAt > now) continue;

      const current = currentPrices.get(entry.product_id);
      if (!current) {
        currentPrices.set(entry.product_id, entry);
        continue;
      }

      const currentEffectiveAt = this.effectiveTimestamp(current);
      if (
        effectiveAt > currentEffectiveAt ||
        (effectiveAt === currentEffectiveAt && this.entryId(entry) > this.entryId(current))
      ) {
        currentPrices.set(entry.product_id, entry);
      }
    }

    return currentPrices;
  }

  effectiveTimestamp(entry: PriceListEntry): number {
    const timestamp = entry.effective_at || entry.EffectiveAt;
    return timestamp ? new Date(timestamp).getTime() : Number.NaN;
  }

  entryId(entry: PriceListEntry): number {
    return entry.ID ?? entry.id ?? 0;
  }
}
