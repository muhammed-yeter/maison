import { Injectable } from '@angular/core';
import { environment } from '../../../environments/environment';

export type StorageArea = 'local' | 'session';

@Injectable({ providedIn: 'root' })
export class StorageService {
  private readonly prefix = `${environment.storage_prefix}.`;

  get<T>(key: string, fallback: T, area: StorageArea = 'local'): T {
    try {
      const raw = this.area(area)?.getItem(this.prefix + key);
      return raw ? (JSON.parse(raw) as T) : fallback;
    } catch {
      return fallback;
    }
  }

  set(key: string, value: unknown, area: StorageArea = 'local'): void {
    try {
      this.area(area)?.setItem(this.prefix + key, JSON.stringify(value));
    } catch {
    }
  }

  remove(key: string, area?: StorageArea): void {
    for (const a of area ? [area] : (['local', 'session'] as const)) {
      try {
        this.area(a)?.removeItem(this.prefix + key);
      } catch {
      }
    }
  }

  private area(area: StorageArea): Storage | undefined {
    return area === 'local' ? globalThis.localStorage : globalThis.sessionStorage;
  }
}
