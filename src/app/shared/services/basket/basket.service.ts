import { Injectable, computed, inject, signal } from '@angular/core';
import { Observable } from 'rxjs';
import { HttpClient } from '@angular/common/http';
import { environment } from '../../../../environments/environment';
import { SyncQueue } from '../../../core/services/sync-queue';
import { ApiResponse, CartDto, CartLine, CartLineView, base_price, colourImages, colourway, inStock, unit_price } from '../../../core/models';
import { SettingsService } from '../settings/settings.service';
import { CatalogService } from '../catalog/catalog.service';
import { AuthService, UserChange } from '../auth/auth.service';
import { StorageService } from '../../../core/services/storage.service';
import { ToastService } from '../toast.service';

export const MAX_QTY = 10;
const GUEST_KEY = 'cart.v3.guest';
const LEGACY_KEY = 'cart.v2';
export const lineKey = (l: Pick<CartLine, 'product_id' | 'colour' | 'size'>) => `${l.product_id}::${l.colour}::${l.size}`;

export type AddResult = { ok: true; quantity: number; added: number } | { ok: false; reason: 'unknown' | 'colour' | 'size' | 'sold-out' | 'max' };
export type ChangeResult =
  | { ok: true; merged: boolean; quantity: number; capped: boolean }
  | { ok: false; reason: 'missing' | 'colour' | 'size' | 'sold-out' };

@Injectable({ providedIn: 'root' })
export class BasketService {
  private readonly catalog = inject(CatalogService);
  private readonly store = inject(StorageService);
  private readonly auth = inject(AuthService);
    getBasketUrl = environment.get_basket_url;
  addItemUrl = environment.basket_add_item_url;
  updateItemUrl = environment.basket_update_item_url;
  removeItemUrl = environment.basket_remove_item_url;
  basketClearUrl = environment.basket_clear_url;
  basketMergeUrl = environment.basket_merge_url;

  private readonly http = inject(HttpClient);
  private readonly toast = inject(ToastService);

  private owner: number | null = this.auth.user_id();
  private server: CartLine[] = [];
  private readonly lines = signal<CartLine[]>(this.owner === null ? this.loadGuest() : []);
  private readonly sync = new SyncQueue<CartDto>((res, owner, settled) => this.onAnswer(res, owner, settled));

  readonly status = signal<'ready' | 'loading' | 'error'>('ready');
  readonly drawerOpen = signal(false);

  readonly items = computed<CartLineView[]>(() =>
    this.lines().flatMap(line => {
      const product = this.catalog.byId(line.product_id);
      const colour = product && colourway(product, line.colour);
      if (!product || !colour) return [];
      const price = unit_price(product, line.colour);
      return [{
        ...line, key: lineKey(line), product, colourHex: colour.hex, image: colourImages(product, line.colour)[0], base_price: base_price(product, line.colour), unit_price: price,
        line_total: round(price * line.quantity), available: inStock(product, line.colour, line.size),
      }];
    }),
  );
  readonly count = computed(() => this.items().reduce((n, l) => n + l.quantity, 0));
  readonly subtotal = computed(() => round(this.items().reduce((s, l) => s + l.line_total, 0)));
  readonly isEmpty = computed(() => this.items().length === 0);
  private readonly storeSettings = inject(SettingsService);
  readonly freeShippingGap = computed(() => Math.max(0, round(this.storeSettings.settings().free_shipping_from - this.subtotal())));
  readonly unavailable = computed(() => this.items().filter(l => !l.available));

  constructor() {
    this.auth.userChanged$.subscribe(change => this.switchOwner(change));
    if (this.owner !== null) this.reload();
  }

  add(product_id: number, colour: string, size: string, quantity = 1): AddResult {
    const product = this.catalog.byId(product_id);
    if (!product) return { ok: false, reason: 'unknown' };
    if (!colourway(product, colour)) return { ok: false, reason: 'colour' };
    if (!product.sizes.includes(size)) return { ok: false, reason: 'size' };
    if (!inStock(product, colour, size)) return { ok: false, reason: 'sold-out' };

    const key = lineKey({ product_id, colour, size });
    const existing = this.lines().find(l => lineKey(l) === key);
    if (existing && existing.quantity >= MAX_QTY) return { ok: false, reason: 'max' };
    const next = clampQty((existing?.quantity ?? 0) + quantity);
    this.commit(existing
      ? this.lines().map(l => (l === existing ? { ...l, quantity: next } : l))
      : [...this.lines(), { product_id, colour, size, quantity: next }]);
    this.send(() => this.http.post<ApiResponse<CartDto>>(this.addItemUrl, { product_id, colour, size, quantity }));
    return { ok: true, quantity: next, added: next - (existing?.quantity ?? 0) };
  }

  undoAdd(product_id: number, colour: string, size: string, added: number): void {
    const key = lineKey({ product_id, colour, size });
    const line = this.lines().find(l => lineKey(l) === key);
    if (!line || added <= 0) return;
    const left = line.quantity - added;
    if (left > 0) this.setQuantity(key, left);
    else this.remove(key);
  }

  setQuantity(key: string, quantity: number): void {
    if (quantity <= 0) {
      this.remove(key);
      return;
    }
    const qty = clampQty(quantity);
    this.commit(this.lines().map(l => (lineKey(l) === key ? { ...l, quantity: qty } : l)));
    this.send(() => this.updateItem(key, { quantity: qty }));
  }

  changeVariant(key: string, change: { colour?: string; size?: string }): ChangeResult {
    const line = this.lines().find(l => lineKey(l) === key);
    const product = line && this.catalog.byId(line.product_id);
    if (!line || !product) return { ok: false, reason: 'missing' };
    const colour = change.colour ?? line.colour;
    const size = change.size ?? line.size;
    if (!colourway(product, colour)) return { ok: false, reason: 'colour' };
    if (!product.sizes.includes(size)) return { ok: false, reason: 'size' };
    if (colour === line.colour && size === line.size) return { ok: true, merged: false, quantity: line.quantity, capped: false };
    if (!inStock(product, colour, size)) return { ok: false, reason: 'sold-out' };

    const twin = this.lines().find(l => l !== line && lineKey(l) === lineKey({ product_id: line.product_id, colour, size }));
    const sum = line.quantity + (twin?.quantity ?? 0);
    const quantity = clampQty(sum);
    this.commit(this.lines().filter(l => l !== twin).map(l => (l === line ? { ...l, colour, size, quantity, id: l.id } : l)));
    this.send(() => this.updateItem(key, { colour, size }));
    return { ok: true, merged: !!twin, quantity, capped: sum > MAX_QTY };
  }

  remove(key: string): CartLine | null {
    const line = this.lines().find(l => lineKey(l) === key) ?? null;
    if (!line) return null;
    this.commit(this.lines().filter(l => l !== line));
    this.send(() => {
      const cart_item_id = this.idOf(key);
      return cart_item_id ? this.http.post<ApiResponse<CartDto>>(this.removeItemUrl, { cart_item_id }) : this.getBasket();
    });
    return line;
  }

  restore(line: CartLine): void {
    if (this.lines().some(l => lineKey(l) === lineKey(line))) return;
    const { id: _old, ...fresh } = line;
    this.commit([...this.lines(), fresh]);
    this.send(() => this.http.post<ApiResponse<CartDto>>(this.addItemUrl, { product_id: fresh.product_id, colour: fresh.colour, size: fresh.size, quantity: fresh.quantity }));
  }

  clear(): void {
    this.commit([]);
    this.send(() => this.http.post<ApiResponse<CartDto>>(this.basketClearUrl, {}));
  }

  emptyAfterOrder(): void {
    this.server = [];
    this.commit([]);
  }

  reload(): void {
    if (this.owner === null) return;
    if (!this.lines().length) this.status.set('loading');
    this.send(() => this.getBasket());
  }

  private getBasket(): Observable<ApiResponse<CartDto>> {
    return this.http.get<ApiResponse<CartDto>>(this.getBasketUrl);
  }

  private updateItem(key: string, body: object): Observable<ApiResponse<CartDto>> {
    const cart_item_id = this.idOf(key);
    return cart_item_id ? this.http.post<ApiResponse<CartDto>>(this.updateItemUrl, { cart_item_id, ...body }) : this.getBasket();
  }

  private idOf(key: string): number | undefined {
    return this.server.find(l => lineKey(l) === key)?.id;
  }

  private send(request: () => Observable<ApiResponse<CartDto>>): void {
    const owner = this.owner;
    if (owner !== null) this.sync.push(owner, request);
  }

  private onAnswer(res: ApiResponse<CartDto>, owner: number, settled: boolean): void {
    if (owner !== this.owner) return;
    if (res.data) {
      this.server = fromDto(res.data);
      if (settled) {
        this.lines.set(this.server);
        this.status.set('ready');
      }
      return;
    }
    if (res.code === 401) return;
    if (this.status() === 'loading') {
      this.status.set('error');
      return;
    }
    this.toast.error(res.message ?? "We couldn't update your bag.");
    this.reload();
  }

  private commit(lines: CartLine[]): void {
    this.lines.set(lines);
    if (this.owner === null) this.store.set(GUEST_KEY, lines.map(({ id: _id, ...l }) => l));
  }

  private switchOwner({ from, to }: UserChange): void {
    this.owner = to;
    this.server = [];
    if (to === null) {
      this.status.set('ready');
      this.lines.set(this.loadGuest());
      return;
    }
    const guest = from === null ? this.lines() : [];
    this.store.remove(GUEST_KEY);
    this.lines.set(guest);
    this.status.set(guest.length ? 'ready' : 'loading');
    this.send(() => guest.length
      ? this.http.post<ApiResponse<CartDto>>(this.basketMergeUrl, { items: guest.map(({ product_id, colour, size, quantity }) => ({ product_id, colour, size, quantity })) })
      : this.getBasket());
  }

  private loadGuest(): CartLine[] {
    let saved = this.store.get<unknown>(GUEST_KEY, null);
    if (saved === null) saved = this.migrateLegacy();
    if (!Array.isArray(saved)) return [];
    return saved
      .filter((l): l is CartLine =>
        !!l && typeof l.product_id === 'number' && typeof l.colour === 'string' && typeof l.size === 'string' &&
        typeof l.quantity === 'number' && l.quantity > 0)
      .map(l => ({ product_id: l.product_id, colour: l.colour, size: l.size, quantity: clampQty(l.quantity) }));
  }

  private migrateLegacy(): CartLine[] | null {
    const old = this.store.get<unknown>(LEGACY_KEY, null);
    if (!Array.isArray(old)) return null;
    this.store.remove(LEGACY_KEY);
    return old.flatMap(l => {
      const product = l && typeof l.product_id === 'number' ? this.catalog.byId(l.product_id) : undefined;
      return product ? [{ product_id: product.id, colour: product.colour.name, size: String(l.size), quantity: Number(l.quantity) || 1 }] : [];
    });
  }
}

const fromDto = (dto: CartDto): CartLine[] =>
  dto.items.map(i => ({ id: i.cart_item_id, product_id: i.product_id, colour: i.colour, size: i.size, quantity: i.quantity }));
const clampQty = (n: number) => Math.min(MAX_QTY, Math.max(1, Math.floor(n)));
const round = (n: number) => Math.round(n * 100) / 100;
