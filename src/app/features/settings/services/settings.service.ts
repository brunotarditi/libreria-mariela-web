import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { environment } from '@environments/environment';
import { Observable } from 'rxjs';
import { Settings } from '../models/settings';

@Injectable({
  providedIn: 'root'
})
export class SettingsService {
  private readonly http = inject(HttpClient);
  private readonly api = `${environment.api}settings`;

  getSettings(): Observable<Settings> {
    return this.http.get<Settings>(this.api);
  }

  updateSettings(settings: Settings): Observable<Settings> {
    return this.http.put<Settings>(this.api, settings);
  }
}
