import { Injectable, inject, signal } from '@angular/core';
import { StorageService } from '../../../core/services/storage.service';

const KEY = 'search.recent';
const MAX = 6;

@Injectable({ providedIn: 'root' })
export class SearchService {
  private readonly store = inject(StorageService);

  readonly open = signal(false);
  readonly recent = signal<string[]>(this.store.get<string[]>(KEY, []).filter(t => typeof t === 'string').slice(0, MAX));

  remember(term: string): void {
    const t = term.trim();
    if (t.length < 2) return;
    this.recent.update(list => [t, ...list.filter(x => x.toLowerCase() !== t.toLowerCase())].slice(0, MAX));
    this.store.set(KEY, this.recent());
  }

  forget(term: string): void {
    this.recent.update(list => list.filter(x => x !== term));
    this.store.set(KEY, this.recent());
  }

  clear(): void {
    this.recent.set([]);
    this.store.remove(KEY);
  }
}
