import { Injectable, inject } from '@angular/core';
import { Subject } from 'rxjs';
import { Session, User } from '../../core/models';
import { StorageService } from '../../core/services/storage.service';

const SESSION_KEY = 'session';
const USER_KEY = 'session.user';

@Injectable({ providedIn: 'root' })
export class TokenStorage {
  private readonly store = inject(StorageService);
  private session: Session | null = this.read();

  readonly expired$ = new Subject<void>();

  getSession(): Session | null {
    if (this.session && Date.parse(this.session.expires_at) <= Date.now()) this.clear();
    return this.session;
  }

  getAccessToken(): string | null {
    return this.getSession()?.token ?? null;
  }

  getUser(): User | null {
    if (!this.getSession()) return null;
    const user = this.store.get<User | null>(USER_KEY, null, this.area());
    return user && user.id === this.session!.user_id ? user : null;
  }

  setSession(session: Session, user: User, remember: boolean): void {
    this.clear();
    this.session = session;
    const area = remember ? 'local' : 'session';
    this.store.set(SESSION_KEY, session, area);
    this.store.set(USER_KEY, user, area);
  }

  setUser(user: User): void {
    if (this.session?.user_id === user.id) this.store.set(USER_KEY, user, this.area());
  }

  clear(): void {
    this.session = null;
    this.store.remove(SESSION_KEY);
    this.store.remove(USER_KEY);
  }

  private area(): 'local' | 'session' {
    return this.store.get<Session | null>(SESSION_KEY, null, 'session') ? 'session' : 'local';
  }

  private read(): Session | null {
    const s = this.store.get<Session | null>(SESSION_KEY, null, 'session') ?? this.store.get<Session | null>(SESSION_KEY, null, 'local');
    return s && typeof s.user_id === 'number' && typeof s.token === 'string' ? s : null;
  }
}
