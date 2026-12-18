import { Injectable, computed, signal } from '@angular/core';
import { environment } from '../../../environments/environment';

export type ApiModeName = 'live' | 'mock';

@Injectable({ providedIn: 'root' })
export class ApiModeService {
  private readonly current = signal<ApiModeName>(environment.use_mock_api ? 'mock' : 'live');
  readonly mode = this.current.asReadonly();
  readonly useMock = computed(() => this.current() === 'mock');

  force(mode: ApiModeName): void {
    this.current.set(mode);
  }

  async detect(): Promise<ApiModeName> {
    if (environment.use_mock_api || typeof fetch !== 'function') return this.current();
    const abort = new AbortController();
    const timer = setTimeout(() => abort.abort(), environment.api_probe_ms);
    let healthy = false;
    try {
      const res = await fetch(environment.health_url, { signal: abort.signal, headers: { Accept: 'application/json' } });
      const body = res.ok ? await res.json() : null;
      healthy = body?.status === true;
    } catch {
      healthy = false;
    } finally {
      clearTimeout(timer);
    }
    if (!healthy && environment.mock_fallback) {
      console.warn(`[ApiMode] The API at ${environment.url} isn't answering, so this visit uses the in-browser mock data. Start the API and reload to use the database.`);
      this.current.set('mock');
    } else {
      this.current.set('live');
    }
    return this.current();
  }
}
