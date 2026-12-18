import { DestroyRef, Injectable, effect, inject, signal } from '@angular/core';
import { Observable, of, tap } from 'rxjs';
import { HttpClient } from '@angular/common/http';
import { environment } from '../../../../environments/environment';
import { ApiResponse, AppNotification, NotificationPage, NotificationType } from '../../../core/models';
import { AuthService } from '../auth/auth.service';

const POLL_MS = 60_000;
export const NOTIFICATION_ICON: Record<NotificationType, string> = { ticket_reply: 'mail', order_status: 'truck', collection_drop: 'star' };

const signedOut = <T>(): Observable<ApiResponse<T>> => of({ status: false, code: 401, message: 'Sign in to see your inbox.' });

@Injectable({ providedIn: 'root' })
export class NotificationService {
    getNotificationsUrl = environment.get_notifications_url;
  getUnreadCountUrl = environment.get_unread_count_url;
  setReadUrl = environment.set_notification_read_url;
  readAllUrl = environment.read_all_notifications_url;
  deleteUrl = environment.delete_notification_url;

  private readonly http = inject(HttpClient);
  private readonly auth = inject(AuthService);

  readonly unread = signal(0);
  readonly latest = signal<AppNotification[]>([]);
  readonly latestStatus = signal<'idle' | 'loading' | 'ready' | 'error'>('idle');

  constructor() {
    effect(() => {
      const user = this.auth.user_id();
      this.latest.set([]);
      this.latestStatus.set('idle');
      this.unread.set(0);
      if (user !== null) this.getUnreadCount();
    });
    if (typeof window !== 'undefined') {
      const timer = setInterval(() => this.poll(), POLL_MS);
      const onShow = () => this.poll();
      document.addEventListener('visibilitychange', onShow);
      inject(DestroyRef).onDestroy(() => {
        clearInterval(timer);
        document.removeEventListener('visibilitychange', onShow);
      });
    }
  }

  getUnreadCount(): void {
    const user = this.auth.user_id();
    if (user === null) return;
    this.http.get<ApiResponse<{ count: number }>>(this.getUnreadCountUrl).subscribe(res => {
      if (res.data && this.auth.user_id() === user) this.unread.set(res.data.count);
    });
  }

  loadLatest(): void {
    if (this.auth.user_id() === null) return;
    if (!this.latest().length) this.latestStatus.set('loading');
    this.getNotifications({ page_size: 6 }).subscribe(res => {
      if (res.data) {
        this.latest.set(res.data.items);
        this.latestStatus.set('ready');
      } else if (!this.latest().length) {
        this.latestStatus.set('error');
      }
    });
  }

  getNotifications(query: { type?: NotificationType | null; unread?: boolean; page?: number; page_size?: number } = {}): Observable<ApiResponse<NotificationPage>> {
    const user = this.auth.user_id();
    if (user === null) return signedOut();
    const params: Record<string, string | number> = { page: query.page ?? 1, page_size: query.page_size ?? 20 };
    if (query.type) params['type'] = query.type;
    if (query.unread) params['unread'] = 'true';
    return this.http
      .get<ApiResponse<NotificationPage>>(this.getNotificationsUrl, { params })
      .pipe(tap(res => res.data && this.unread.set(res.data.unread_count)));
  }

  setRead(n: AppNotification, is_read: boolean): Observable<ApiResponse<AppNotification>> {
    const user = this.auth.user_id();
    if (user === null) return signedOut();
    if (n.is_read !== is_read) this.adjust(is_read ? -1 : 1);
    this.latest.update(list => list.map(x => (x.id === n.id ? { ...x, is_read } : x)));
    return this.http.post<ApiResponse<AppNotification>>(this.setReadUrl, { notification_id: n.id, is_read }).pipe(
      tap(res => { if (!res.data) this.getUnreadCount(); }),
    );
  }

  readAll(type?: NotificationType | null): Observable<ApiResponse<{ changed: number; unread_count: number }>> {
    const user = this.auth.user_id();
    if (user === null) return signedOut();
    return this.http.post<ApiResponse<{ changed: number; unread_count: number }>>(this.readAllUrl, type ? { type } : {}).pipe(
      tap(res => {
        if (!res.data) return;
        this.unread.set(res.data.unread_count);
        this.latest.update(list => list.map(x => (!type || x.type === type ? { ...x, is_read: true } : x)));
      }),
    );
  }

  deleteNotification(n: AppNotification): Observable<ApiResponse<null>> {
    const user = this.auth.user_id();
    if (user === null) return signedOut();
    if (!n.is_read) this.adjust(-1);
    this.latest.update(list => list.filter(x => x.id !== n.id));
    return this.http.post<ApiResponse<null>>(this.deleteUrl, { notification_id: n.id }).pipe(tap(res => { if (!res.status) this.getUnreadCount(); }));
  }

  private adjust(by: number): void {
    this.unread.update(n => Math.max(0, n + by));
  }

  private poll(): void {
    if (typeof document !== 'undefined' && document.visibilityState === 'hidden') return;
    this.getUnreadCount();
  }
}
