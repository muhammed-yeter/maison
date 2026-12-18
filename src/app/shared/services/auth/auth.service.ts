import { Injectable, computed, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { Observable, Subject, tap } from 'rxjs';
import { HttpClient } from '@angular/common/http';
import { environment } from '../../../../environments/environment';
import { TokenStorage } from '../token.storage';
import { ApiResponse, AuthResult, RegisterRequest, SignInRequest, User } from '../../../core/models';

export interface UserChange { from: number | null; to: number | null }

@Injectable({ providedIn: 'root' })
export class AuthService {
    loginUrl = environment.login_url;
  registerUrl = environment.register_url;
  logoutUrl = environment.logout_url;
  meUrl = environment.me_url;

  private readonly http = inject(HttpClient);
  private readonly tokenStorage = inject(TokenStorage);

  private readonly current = signal<User | null>(this.tokenStorage.getUser());

  readonly user = this.current.asReadonly();
  readonly user_id = computed(() => this.current()?.id ?? null);
  readonly isLoggedIn = computed(() => !!this.current());
  readonly first_name = computed(() => this.current()?.first_name ?? '');
  readonly userChanged$ = new Subject<UserChange>();

  constructor() {
    if (this.tokenStorage.getSession() && !this.current()) this.tokenStorage.clear();
    this.tokenStorage.expired$.pipe(takeUntilDestroyed()).subscribe(() => this.end());
  }

  verify(): void {
    if (!this.tokenStorage.getAccessToken()) return;
    this.http.get<ApiResponse<User>>(this.meUrl).subscribe(res => {
      if (res.data) this.setUser(res.data);
    });
  }

  signIn(req: SignInRequest): Observable<ApiResponse<AuthResult>> {
    return this.http.post<ApiResponse<AuthResult>>(this.loginUrl, req).pipe(tap(res => res.data && this.start(res.data, req.remember)));
  }

  register(req: RegisterRequest, remember = true): Observable<ApiResponse<AuthResult>> {
    return this.http.post<ApiResponse<AuthResult>>(this.registerUrl, { ...req, remember }).pipe(tap(res => res.data && this.start(res.data, remember)));
  }

  signOut(): void {
    if (this.tokenStorage.getAccessToken()) this.http.post<ApiResponse<null>>(this.logoutUrl, {}).subscribe();
    this.end();
  }

  setUser(user: User): void {
    if (user.id !== this.current()?.id) return;
    this.current.set(user);
    this.tokenStorage.setUser(user);
  }

  preferredSize(sizes: string[]): string | null {
    const prefs = this.current()?.preferences.sizes;
    if (!prefs) return null;
    const pick = sizes.includes('26') ? prefs.waist : prefs.letter;
    return pick && sizes.includes(pick) ? pick : null;
  }

  private start(res: AuthResult, remember: boolean): void {
    const from = this.current()?.id ?? null;
    this.tokenStorage.setSession({ user_id: res.user.id, token: res.token, expires_at: res.expires_at }, res.user, remember);
    this.current.set(res.user);
    if (from !== res.user.id) this.userChanged$.next({ from, to: res.user.id });
  }

  private end(): void {
    const from = this.current()?.id ?? null;
    this.tokenStorage.clear();
    this.current.set(null);
    if (from !== null) this.userChanged$.next({ from, to: null });
  }
}
