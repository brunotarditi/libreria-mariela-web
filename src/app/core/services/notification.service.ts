import { Injectable, computed, inject, signal } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { environment } from '@environments/environment';
import { AuthService } from '@core/services/auth.service';
import { catchError, forkJoin, of, switchMap } from 'rxjs';

export interface AppNotification {
  id: number | string;
  title: string;
  message: string;
  timestamp: string;
  read: boolean;
  type: 'info' | 'warning' | 'success' | 'alert';
  icon: string;
  route?: string;
  userId: number | null;
}

export interface ApiNotificationItem {
  id: number;
  user_id?: number | null;
  title: string;
  message: string;
  type: 'info' | 'warning' | 'success' | 'alert';
  icon: string;
  route?: string;
  is_read: boolean;
  created_at: string;
}

export interface ApiNotificationResponse {
  data: ApiNotificationItem[];
  total: number;
  unread_count: number;
}

@Injectable({
  providedIn: 'root'
})
export class NotificationService {
  private readonly http = inject(HttpClient);
  private readonly authService = inject(AuthService);
  private readonly apiUrl = environment.api;

  private notificationsSignal = signal<AppNotification[]>([]);

  readonly notifications = this.notificationsSignal.asReadonly();
  readonly unreadCount = computed(() => this.notificationsSignal().filter(n => !n.read).length);

  constructor() {
    if (this.authService.isLogged()) {
      this.fetchNotifications();
    }
  }

  fetchNotifications(): void {
    if (!this.authService.isLogged()) {
      this.notificationsSignal.set([]);
      return;
    }

    this.http.get<ApiNotificationResponse>(`${this.apiUrl}notifications`).pipe(
      catchError(err => {
        console.warn('No se pudieron obtener notificaciones del servidor:', err);
        return of(null);
      })
    ).subscribe(res => {
      if (res) {
        this.setNotifications(res);
      } else {
        this.notificationsSignal.set([]);
      }
    });
  }

  markAsRead(id: number | string): void {
    if (typeof id !== 'number') {
      return;
    }

    this.http.patch(`${this.apiUrl}notifications/${id}/read`, {}).pipe(
      switchMap(() => this.http.get<ApiNotificationResponse>(`${this.apiUrl}notifications`)),
      catchError(err => {
        console.error('No se pudo actualizar la notificación:', err);
        this.fetchNotifications();
        return of(null);
      })
    ).subscribe(res => this.setNotifications(res));
  }

  markAllAsRead(): void {
    this.http.patch(`${this.apiUrl}notifications/read-all`, {}).pipe(
      switchMap(() => this.http.get<ApiNotificationResponse>(`${this.apiUrl}notifications`)),
      catchError(err => {
        console.error('No se pudieron marcar las notificaciones como leídas:', err);
        this.fetchNotifications();
        return of(null);
      })
    ).subscribe(res => this.setNotifications(res));
  }

  clearAll(): void {
    const globalDeletes = this.notificationsSignal()
      .filter(notification => notification.userId === null && typeof notification.id === 'number')
      .map(notification => this.http.delete(`${this.apiUrl}notifications/${notification.id}`));

    forkJoin({
      personal: this.http.delete(`${this.apiUrl}notifications`),
      global: globalDeletes.length > 0 ? forkJoin(globalDeletes) : of([])
    }).pipe(
      switchMap(() => this.http.get<ApiNotificationResponse>(`${this.apiUrl}notifications`)),
      catchError(err => {
        console.error('No se pudieron limpiar todas las notificaciones:', err);
        this.fetchNotifications();
        return of(null);
      })
    ).subscribe(res => this.setNotifications(res));
  }

  deleteNotification(id: number | string): void {
    if (typeof id !== 'number') {
      return;
    }

    this.http.delete(`${this.apiUrl}notifications/${id}`).pipe(
      switchMap(() => this.http.get<ApiNotificationResponse>(`${this.apiUrl}notifications`)),
      catchError(err => {
        console.error('No se pudo eliminar la notificación:', err);
        this.fetchNotifications();
        return of(null);
      })
    ).subscribe(res => this.setNotifications(res));
  }

  private setNotifications(res: ApiNotificationResponse | null): void {
    if (!res || !Array.isArray(res.data)) {
      return;
    }

    this.notificationsSignal.set(res.data.map(item => ({
      id: item.id,
      title: item.title,
      message: item.message,
      timestamp: item.created_at,
      read: item.is_read,
      type: item.type,
      icon: item.icon,
      route: item.route,
      userId: item.user_id ?? null
    })));
  }
}
