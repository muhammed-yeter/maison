import { Injectable, computed, inject, signal } from '@angular/core';
import { Observable } from 'rxjs';
import { HttpClient } from '@angular/common/http';
import { environment } from '../../../../environments/environment';
import { SyncQueue } from '../../../core/services/sync-queue';
import { ApiResponse, WishlistDto } from '../../../core/models';
import { AuthService, UserChange } from '../auth/auth.service';
import { StorageService } from '../../../core/services/storage.service';
import { ToastService } from '../toast.service';

const GUEST_KEY = 'wishlist.v2.guest';
const LEGACY_KEY = 'wishlist.v1';

@Injectable({ providedIn: 'root' })
export class WishlistService {
  private readonly store = inject(StorageService);
  private readonly auth = inject(AuthService);
    getWishlistUrl = environment.get_wishlist_url;
  addItemUrl = environment.wishlist_add_item_url;
  removeItemUrl = environment.wishlist_remove_item_url;
  mergeUrl = environment.wishlist_merge_url;

  private readonly http = inject(HttpClient);
  private readonly toast = inject(ToastService);

  private owner: number | null = this.auth.user_id();
  private readonly saved = signal<number[]>(this.owner === null ? this.loadGuest() : []);
  private readonly sync = new SyncQueue<WishlistDto>((res, owner, settled) => this.onAnswer(res, owner, settled));

  readonly ids = this.saved.asReadonly();
  readonly count = computed(() => this.saved().length);
  readonly status = signal<'ready' | 'loading' | 'error'>('ready');

  constructor() {
    this.auth.userChanged$.subscribe(change => this.switchOwner(change));
    if (this.owner !== null) this.reload();
  }

  has(id: number): boolean {
    return this.saved().includes(id);
  }

  toggle(id: number): boolean {
    const adding = !this.has(id);
    if (adding) this.add(id);
    else this.remove(id);
    return adding;
  }

  add(id: number): void {
    if (this.has(id)) return;
    this.commit([id, ...this.saved()]);
    this.send(() => this.http.post<ApiResponse<WishlistDto>>(this.addItemUrl, { product_id: id }));
  }

  remove(id: number): void {
    if (!this.has(id)) return;
    this.commit(this.saved().filter(x => x !== id));
    this.send(() => this.http.post<ApiResponse<WishlistDto>>(this.removeItemUrl, { product_id: id }));
  }

  reload(): void {
    if (this.owner === null) return;
    if (!this.saved().length) this.status.set('loading');
    this.send(() => this.getWishlist());
  }

  private getWishlist(): Observable<ApiResponse<WishlistDto>> {
    return this.http.get<ApiResponse<WishlistDto>>(this.getWishlistUrl);
  }

  private send(request: () => Observable<ApiResponse<WishlistDto>>): void {
    const owner = this.owner;
    if (owner !== null) this.sync.push(owner, request);
  }

  private onAnswer(res: ApiResponse<WishlistDto>, owner: number, settled: boolean): void {
    if (owner !== this.owner) return;
    if (res.data) {
      if (settled) {
        this.saved.set(res.data.items.map(i => i.product_id));
        this.status.set('ready');
      }
      return;
    }
    if (res.code === 401) return;
    if (this.status() === 'loading') {
      this.status.set('error');
      return;
    }
    this.toast.error(res.message ?? "We couldn't update your wishlist.");
    this.reload();
  }

  private commit(ids: number[]): void {
    this.saved.set(ids);
    if (this.owner === null) this.store.set(GUEST_KEY, ids);
  }

  private switchOwner({ from, to }: UserChange): void {
    this.owner = to;
    if (to === null) {
      this.status.set('ready');
      this.saved.set(this.loadGuest());
      return;
    }
    const guest = from === null ? this.saved() : [];
    this.store.remove(GUEST_KEY);
    this.saved.set(guest);
    this.status.set(guest.length ? 'ready' : 'loading');
    this.send(() => guest.length
      ? this.http.post<ApiResponse<WishlistDto>>(this.mergeUrl, { product_ids: guest })
      : this.getWishlist());
  }

  private loadGuest(): number[] {
    let saved = this.store.get<unknown>(GUEST_KEY, null);
    if (saved === null) {
      saved = this.store.get<unknown>(LEGACY_KEY, null);
      this.store.remove(LEGACY_KEY);
    }
    return Array.isArray(saved) ? saved.filter((n): n is number => typeof n === 'number') : [];
  }
}
