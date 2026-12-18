import { HttpErrorResponse, HttpEvent, HttpHeaders, HttpParams, HttpRequest, HttpResponse } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable, from, mergeMap, of, throwError, timer } from 'rxjs';
import { environment } from '../../../environments/environment';
import { StorageService } from '../services/storage.service';
import { PRODUCTS } from '../data/products';
import { CATEGORIES } from '../data/categories';
import { COLLECTIONS } from '../data/collections';
import { STORE_SETTINGS_FALLBACK } from '../data/store-settings';
import { SHOP_CONTENT_FALLBACK } from '../data/content';
import {
  Address, AddressInput, ApiResponse, AuthResult, CartDto, CartItemInput, CartItemPatch, CreateOrderRequest,
  DEFAULT_PREFERENCES, Order, OrderLine, Preferences, Product, ProductComponent, ProfileUpdate, RegisterRequest, User,
  WishlistDto, base_price, colourImages, colourway, colourways, inStock, isDiscounted, unit_price,
  AppNotification, ContactSummary, ContactThread, NotificationType, ThreadMessage, MyReview, PromoCheck,
} from '../models';
import { hashPassword, randomToken } from './password';

interface UserRow extends User { salt: string; passwordHash: string }
interface SessionRow { user_id: number; expires_at: string }
interface CartRow { cart_item_id: number; product_id: number; colour: string; size: string; quantity: number; added_at: string }
interface WishRow { product_id: number; added_at: string }
type AddressRow = Address;
type OrderRow = Order;
interface ContactRow { id: number; user_id: number | null; name: string; email: string; subject: string; message: string;
  status: ContactSummary['status']; created_at: string; updated_at: string; last_message_at: string; replies: ThreadMessage[] }
interface NoteRow extends AppNotification { user_id: number }
interface ReviewRow extends MyReview { user_id: number; product_id: number }

const T = {
  users: 'api.users', sessions: 'api.sessions', carts: 'api.carts', wishlists: 'api.wishlists',
  addresses: 'api.addresses', orders: 'api.orders', newsletter: 'api.newsletter', seq: 'api.seq',
  contact: 'api.contact', notes: 'api.notifications', reviews: 'api.reviews',
};
const OLD_KEYS = ['db.users', 'db.sessions', 'db.addresses', 'db.orders', 'db.newsletter'];

const MAX_QTY = 10;
const PROMOS = [{ code: 'WELCOME10', description: '10% off orders of 100 or more', kind: 'percent' as const, value: 10, min_subtotal: 100 }];
const NOT_BOUGHT = 'You can review a piece once an order with it has been delivered.';
const MIN_PASSWORD = 8;
const norm = (email: string) => String(email ?? '').trim().toLowerCase();
const round = (n: number) => Math.round(n * 100) / 100;
const now = () => new Date().toISOString();

interface Ctx {
  query: HttpParams;
  body: any;
  user_id: number | null;
  token: string | null;
}
interface Result { code: number; body: ApiResponse<unknown> }
type Handler = (ctx: Ctx) => Result | Promise<Result>;
interface Route { method: string; url: string; auth: 'none' | 'optional' | 'user'; fast?: boolean; run: Handler }

const ok = (data: unknown, code = 200): Result => ({ code, body: { status: true, data } });
const fail = (code: number, message: string, errors?: Record<string, string>): Result => ({ code, body: { status: false, message, errors } });

@Injectable({ providedIn: 'root' })
export class MockBackendService {
  private readonly store = inject(StorageService);
  private readonly routes: Route[] = [];

  constructor() {
    for (const k of OLD_KEYS) this.store.remove(k);
    this.defineRoutes();
  }

  handle(req: HttpRequest<unknown>): Observable<HttpEvent<unknown>> {
    const path = req.url.split('?')[0].replace(/\/+$/, '');
    const route = this.routes.find(r => r.method === req.method && r.url === path);
    const ms = route?.fast ? 0 : environment.mock_latency_ms;

    const run = async (): Promise<Result> => {
      if (!route) return fail(404, `No route for ${req.method} ${path}.`);
      const token = bearer(req.headers);
      const user_id = this.userFromToken(token);
      if (route.auth === 'user' && user_id === null) return fail(401, 'Your session has ended. Sign in again.');
      try {
        return await route.run({ query: req.params, body: req.body ?? {}, user_id, token });
      } catch (e) {
        return e instanceof Error && e.message === 'insecure-context'
          ? fail(500, 'Accounts need a secure connection. Open the store on localhost or over https.')
          : fail(500, 'Something went wrong on our side. Please try again.');
      }
    };

    return timer(ms).pipe(
      mergeMap(() => from(run())),
      mergeMap(({ code, body }) =>
        code < 400
          ? of(new HttpResponse({ status: code, body, url: req.url }))
          : throwError(() => new HttpErrorResponse({ status: code, error: body, url: req.url, statusText: 'Mock error' })),
      ),
    );
  }

  private on(method: string, url: string, auth: Route['auth'], run: Handler, fast = false): void {
    this.routes.push({ method, url, auth, run, fast });
  }

  private defineRoutes(): void {
    this.on('GET', environment.get_settings_url, 'none', () => ok(STORE_SETTINGS_FALLBACK), true);
    this.on('GET', environment.get_content_url, 'none', () => ok(SHOP_CONTENT_FALLBACK), true);

    this.on('POST', environment.register_url, 'none', c => this.register(c.body));
    this.on('POST', environment.login_url, 'none', c => this.login(c.body));
    this.on('POST', environment.logout_url, 'user', c => this.logout(c));
    this.on('GET', environment.me_url, 'user', c => ok(this.publicUser(this.user(c.user_id!)!)));
    this.on('POST', environment.update_user_url, 'user', c => this.updateProfile(c.user_id!, c.body));
    this.on('POST', environment.update_preferences_url, 'user', c => this.updatePreferences(c.user_id!, c.body));
    this.on('POST', environment.newsletter_subscribe_url, 'optional', c => this.subscribe(c.body));

    this.on('GET', environment.get_products_url, 'none', c => ok(this.products(c.query)), true);
    this.on('GET', environment.get_product_url, 'none', c => {
      const p = PRODUCTS.find(x => x.id === queryId(c, 'product_id'));
      return p ? ok(p) : fail(404, "We couldn't find that piece.");
    }, true);
    this.on('GET', environment.get_categories_url, 'none', () => ok(CATEGORIES), true);
    this.on('GET', environment.get_collections_url, 'none', () => ok(COLLECTIONS), true);
    this.on('GET', environment.get_collection_url, 'none', c => {
      const col = COLLECTIONS.find(x => x.id === queryId(c, 'collection_id'));
      return col ? ok(col) : fail(404, "We couldn't find that collection.");
    }, true);

    this.on('GET', environment.get_basket_url, 'user', c => ok(this.cartDto(c.user_id!)));
    this.on('POST', environment.basket_add_item_url, 'user', c => this.addToCart(c.user_id!, c.body));
    this.on('POST', environment.basket_update_item_url, 'user', c => this.patchCart(c.user_id!, bodyId(c, 'cart_item_id'), c.body));
    this.on('POST', environment.basket_remove_item_url, 'user', c => this.removeFromCart(c.user_id!, bodyId(c, 'cart_item_id')));
    this.on('POST', environment.basket_clear_url, 'user', c => { this.setCart(c.user_id!, []); return ok(this.cartDto(c.user_id!)); });
    this.on('POST', environment.basket_merge_url, 'user', c => this.mergeCart(c.user_id!, c.body));

    this.on('GET', environment.get_wishlist_url, 'user', c => ok(this.wishDto(c.user_id!)));
    this.on('POST', environment.wishlist_add_item_url, 'user', c => this.wish(c.user_id!, bodyId(c, 'product_id'), true));
    this.on('POST', environment.wishlist_remove_item_url, 'user', c => this.wish(c.user_id!, bodyId(c, 'product_id'), false));
    this.on('POST', environment.wishlist_merge_url, 'user', c => this.mergeWishlist(c.user_id!, c.body));

    this.on('GET', environment.get_addresses_url, 'user', c => ok(this.addresses(c.user_id!)));
    this.on('POST', environment.create_address_url, 'user', c => this.save_address(c.user_id!, c.body));
    this.on('POST', environment.update_address_url, 'user', c => this.save_address(c.user_id!, c.body, bodyId(c, 'address_id')));
    this.on('POST', environment.delete_address_url, 'user', c => this.removeAddress(c.user_id!, bodyId(c, 'address_id')));
    this.on('POST', environment.set_default_address_url, 'user', c => this.setDefault(c.user_id!, bodyId(c, 'address_id')));

    this.on('GET', environment.get_my_review_url, 'user', c => ok(this.myReview(c.user_id!, queryId(c, 'product_id'))));
    this.on('POST', environment.create_review_url, 'user', c => this.addReview(c.user_id!, bodyId(c, 'product_id'), c.body));

    this.on('POST', environment.check_promo_code_url, 'optional', c => {
      const r = this.promo(c.body.code, Number(c.body.subtotal) || 0);
      return 'error' in r ? r.error : ok(r.check);
    });

    this.on('POST', environment.site_create_order_url, 'optional', c => this.createOrder(c.user_id, c.body));
    this.on('POST', environment.cancel_order_url, 'user', c => this.cancelOrder(c.user_id!, String(c.body.order_number ?? '').trim().toUpperCase()));
    this.on('GET', environment.get_orders_url, 'user', c =>
      ok(this.orders().filter(o => o.user_id === c.user_id).map(withStatus)));
    this.on('GET', environment.get_order_url, 'user', c => {
      const number = (c.query.get('order_number') ?? '').trim().toUpperCase();
      const o = this.orders().find(x => x.user_id === c.user_id && x.number === number);
      return o ? ok(withStatus(o)) : fail(404, "We couldn't find that order on your account.");
    });

    this.on('POST', environment.create_contact_message_url, 'optional', c => this.createContact(c.user_id, c.body));
    this.on('GET', environment.get_contact_messages_url, 'user', c => ok(this.contactRows().filter(r => r.user_id === c.user_id)
      .sort((a, b) => b.last_message_at.localeCompare(a.last_message_at)).map(r => ({
        ...contactDto(r), reply_count: r.replies.length, last_from_staff: !!r.replies.at(-1)?.from_staff,
      }))));
    this.on('GET', environment.get_contact_message_url, 'user', c => {
      const r = this.contactRows().find(x => x.id === queryId(c, 'message_id') && x.user_id === c.user_id);
      return r ? ok(threadDto(r)) : fail(404, "We couldn't find that message.");
    });
    this.on('POST', environment.reply_contact_message_url, 'user', c => this.replyContact(c.user_id!, bodyId(c, 'message_id'), c.body));

    this.on('GET', environment.get_notifications_url, 'user', c => this.notifications(c.user_id!, c.query));
    this.on('GET', environment.get_unread_count_url, 'user', c => ok({ count: this.unreadCount(c.user_id!) }), true);
    this.on('POST', environment.set_notification_read_url, 'user', c => {
      const id = bodyId(c, 'notification_id');
      const rows = this.notes();
      const row = rows.find(n => n.id === id && n.user_id === c.user_id);
      if (!row) return fail(404, "We couldn't find that item in your inbox.");
      row.is_read = !!c.body.is_read;
      this.save(T.notes, rows);
      return ok(noteDto(row));
    }, true);
    this.on('POST', environment.read_all_notifications_url, 'user', c => {
      const type = c.body.type as NotificationType | undefined;
      let changed = 0;
      const rows = this.notes().map(n => {
        if (n.user_id !== c.user_id || n.is_read || (type && n.type !== type)) return n;
        changed++;
        return { ...n, is_read: true };
      });
      this.save(T.notes, rows);
      return ok({ changed, unread_count: this.unreadCount(c.user_id!) });
    }, true);
    this.on('POST', environment.delete_notification_url, 'user', c => {
      const id = bodyId(c, 'notification_id');
      const rows = this.notes();
      if (!rows.some(n => n.id === id && n.user_id === c.user_id)) return fail(404, "We couldn't find that item in your inbox.");
      this.save(T.notes, rows.filter(n => n.id !== id));
      return ok({ unread_count: this.unreadCount(c.user_id!) });
    }, true);
  }

  private unreadCount(user_id: number): number {
    return this.notes().filter(n => n.user_id === user_id && !n.is_read).length;
  }

  private contactRows(): ContactRow[] { return this.table<ContactRow[]>(T.contact, []); }
  private notes(): NoteRow[] { return this.table<NoteRow[]>(T.notes, []); }

  private createContact(user_id: number | null, b: { name?: string; email?: string; subject?: string; topic?: string; message?: string }): Result {
    const user = user_id === null ? undefined : this.user(user_id);
    const name = String(b.name ?? '').trim();
    const email = user ? user.email : norm(b.email ?? '');
    const subject = String(b.subject ?? b.topic ?? '').trim() || 'A question';
    const message = String(b.message ?? '').trim();
    const errors: Record<string, string> = {};
    if (!name) errors['name'] = 'Enter your name.';
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) errors['email'] = 'Enter a valid email address.';
    if (message.length < 10 || message.length > 4000) errors['message'] = 'Write a message of 10 to 4,000 characters.';
    if (Object.keys(errors).length) return fail(400, Object.values(errors)[0], errors);
    const at = now();
    const row: ContactRow = { id: this.nextId('contact'), user_id: user ? user.id : null, name: name.slice(0, 120), email,
      subject: subject.slice(0, 160), message, status: 'open', created_at: at, updated_at: at, last_message_at: at, replies: [] };
    this.save(T.contact, [...this.contactRows(), row]);
    return { code: 201, body: { status: true, data: { id: row.id, in_inbox: !!user },
      message: 'Thanks, your message is with us. We reply within one working day.' } };
  }

  private replyContact(user_id: number, id: number, b: { message?: string }): Result {
    const rows = this.contactRows();
    const row = rows.find(r => r.id === id && r.user_id === user_id);
    if (!row) return fail(404, "We couldn't find that message.");
    if (row.status === 'closed') return fail(409, 'This conversation is closed. Write to us again to start a new one.');
    const body = String(b.message ?? '').trim();
    if (body.length < 10 || body.length > 4000) return fail(400, 'Write a reply of 10 to 4,000 characters.', { message: 'Too short or too long.' });
    const user = this.user(user_id)!;
    const at = now();
    row.replies.push({ id: this.nextId('contactReply'), from_staff: false, author_name: `${user.first_name} ${user.last_name}`.trim(), body, created_at: at });
    row.status = 'open';
    row.updated_at = row.last_message_at = at;
    this.save(T.contact, rows);
    return ok(threadDto(row), 201);
  }

  private notifications(user_id: number, q: HttpParams): Result {
    const type = q.get('type');
    if (type && !['ticket_reply', 'order_status', 'collection_drop'].includes(type)) return fail(400, 'Unknown type.');
    const page = Math.max(1, Number(q.get('page')) || 1);
    const page_size = Math.min(50, Math.max(1, Number(q.get('page_size')) || 20));
    const mine = this.notes().filter(n => n.user_id === user_id);
    const list = mine.filter(n => (!type || n.type === type) && (q.get('unread') !== 'true' || !n.is_read)).sort((a, b) => b.id - a.id);
    return ok({ items: list.slice((page - 1) * page_size, page * page_size).map(noteDto), total: list.length, page, page_size,
      unread_count: mine.filter(n => !n.is_read).length });
  }

  private async register(b: RegisterRequest & { remember?: boolean }): Promise<Result> {
    const errors: Record<string, string> = {};
    const email = norm(b.email);
    if (!String(b.first_name ?? '').trim()) errors['first_name'] = 'Enter your first name.';
    if (!String(b.last_name ?? '').trim()) errors['last_name'] = 'Enter your last name.';
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) errors['email'] = 'Enter a valid email address.';
    if (String(b.password ?? '').length < MIN_PASSWORD) errors['password'] = `Use at least ${MIN_PASSWORD} characters.`;
    if (Object.keys(errors).length) return fail(400, Object.values(errors)[0], errors);
    const users = this.table<UserRow[]>(T.users, []);
    if (users.some(u => u.email === email)) return fail(409, 'An account with this email already exists. Sign in instead.');
    const salt = randomToken();
    const row: UserRow = {
      id: this.nextId('user'), email, first_name: b.first_name.trim(), last_name: b.last_name.trim(), phone: '',
      created_at: now(), preferences: { ...DEFAULT_PREFERENCES, newsletter: !!b.newsletter },
      salt, passwordHash: await hashPassword(b.password, salt),
    };
    this.save(T.users, [...users, row]);
    if (row.preferences.newsletter) this.setNewsletter(email, true);
    this.claimGuestOrders(row);
    return ok(this.openSession(row, b.remember !== false), 201);
  }

  private async login(b: { email: string; password: string; remember?: boolean }): Promise<Result> {
    const user = this.table<UserRow[]>(T.users, []).find(u => u.email === norm(b.email));
    const wrong = "That email and password don't match an account.";
    if (!user || (await hashPassword(String(b.password ?? ''), user.salt)) !== user.passwordHash) return fail(401, wrong);
    this.claimGuestOrders(user);
    return ok(this.openSession(user, !!b.remember));
  }

  private logout(c: Ctx): Result {
    const sessions = this.table<Record<string, SessionRow>>(T.sessions, {});
    if (c.token) delete sessions[c.token];
    this.save(T.sessions, sessions);
    return ok(null);
  }

  private updateProfile(user_id: number, b: ProfileUpdate): Result {
    if (!String(b.first_name ?? '').trim() || !String(b.last_name ?? '').trim()) {
      return fail(400, 'Enter your first and last name.', { first_name: 'Required.', last_name: 'Required.' });
    }
    return ok(this.patchUser(user_id, u => ({ ...u, first_name: b.first_name.trim(), last_name: b.last_name.trim(), phone: String(b.phone ?? '').trim() })));
  }

  private updatePreferences(user_id: number, b: Preferences): Result {
    const prefs: Preferences = { newsletter: !!b.newsletter, sizes: { letter: b.sizes?.letter || undefined, waist: b.sizes?.waist || undefined } };
    const user = this.patchUser(user_id, u => ({ ...u, preferences: prefs }));
    this.setNewsletter(user.email, prefs.newsletter);
    return ok(user);
  }

  private subscribe(b: { email: string }): Result {
    const email = norm(b.email);
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return fail(400, 'Enter a valid email address.', { email: 'Enter a valid email address.' });
    this.setNewsletter(email, true);
    const user = this.table<UserRow[]>(T.users, []).find(u => u.email === email);
    if (user) this.patchUser(user.id, u => ({ ...u, preferences: { ...u.preferences, newsletter: true } }));
    return ok(null, 201);
  }

  private products(q: HttpParams): ProductComponent {
    const text = (q.get('q') ?? '').trim().toLowerCase();
    const min = q.has('min_price') ? Number(q.get('min_price')) : -Infinity;
    const max = q.has('max_price') ? Number(q.get('max_price')) : Infinity;
    const colour = q.get('colour');
    const size = q.get('size');
    let list = PRODUCTS.filter(p => {
      if (q.get('category') && p.category_id !== Number(q.get('category'))) return false;
      if (q.get('gender') && p.gender !== q.get('gender') && p.gender !== 'unisex') return false;
      if (q.get('sale') === 'true' && !isDiscounted(p)) return false;
      if (p.final_price < min || p.final_price >= max) return false;
      const ways = colourways(p).filter(c => !colour || c.name === colour);
      if (!ways.length) return false;
      if (size && !(p.sizes.includes(size) && ways.some(c => !c.sold_out.includes(size)))) return false;
      if (text) {
        const hay = `${p.name} ${CATEGORIES.find(x => x.id === p.category_id)?.name ?? ''} ${colourways(p).map(c => c.name).join(' ')} ${p.description}`.toLowerCase();
        if (!text.split(/\s+/).every(w => hay.includes(w))) return false;
      }
      return true;
    });
    const sort = q.get('sort');
    if (sort === 'price-asc') list = [...list].sort((a, b) => a.final_price - b.final_price);
    if (sort === 'price-desc') list = [...list].sort((a, b) => b.final_price - a.final_price);
    if (sort === 'rating') list = [...list].sort((a, b) => b.rating - a.rating);
    if (sort === 'new') list = [...list].sort((a, b) => Number(!!b.is_new) - Number(!!a.is_new) || b.id - a.id);
    const page_size = Math.min(500, Math.max(1, Number(q.get('page_size') ?? 48)));
    const page = Math.max(1, Number(q.get('page') ?? 1));
    return { items: list.slice((page - 1) * page_size, page * page_size), total: list.length, page, page_size };
  }

  private carts() { return this.table<Record<string, CartRow[]>>(T.carts, {}); }
  private cart(user_id: number): CartRow[] { return this.carts()[user_id] ?? []; }
  private setCart(user_id: number, rows: CartRow[]): void {
    const all = this.carts();
    all[user_id] = rows;
    this.save(T.carts, all);
  }

  private cartDto(user_id: number): CartDto {
    const items = this.cart(user_id).flatMap(r => {
      const p = PRODUCTS.find(x => x.id === r.product_id);
      if (!p) return [];
      const price = unit_price(p, r.colour);
      return [{ cart_item_id: r.cart_item_id, product_id: r.product_id, colour: r.colour, size: r.size, quantity: r.quantity,
        base_price: base_price(p, r.colour), unit_price: price, line_total: round(price * r.quantity), available: inStock(p, r.colour, r.size) }];
    });
    return { items, item_count: items.reduce((n, i) => n + i.quantity, 0), subtotal: round(items.reduce((s, i) => s + i.line_total, 0)) };
  }

  private checkVariant(product_id: number, colour: string, size: string): Result | null {
    const p = PRODUCTS.find(x => x.id === product_id);
    if (!p) return fail(404, "We couldn't find that piece.");
    if (!colourway(p, colour)) return fail(400, `${p.name} doesn't come in ${colour}.`, { colour: 'Not offered.' });
    if (!p.sizes.includes(size)) return fail(400, `${p.name} doesn't come in size ${size}.`, { size: 'Not offered.' });
    if (!inStock(p, colour, size)) return fail(409, `${p.name} is sold out in ${colour}, size ${size}.`);
    return null;
  }

  private addToCart(user_id: number, b: CartItemInput): Result {
    const bad = this.checkVariant(Number(b.product_id), b.colour, b.size);
    if (bad) return bad;
    const qty = Math.floor(Number(b.quantity ?? 1));
    if (!(qty >= 1)) return fail(400, 'Quantity must be at least 1.', { quantity: 'At least 1.' });
    const rows = this.cart(user_id);
    const same = rows.find(r => r.product_id === Number(b.product_id) && r.colour === b.colour && r.size === b.size);
    if (same) same.quantity = Math.min(MAX_QTY, same.quantity + qty);
    else rows.push({ cart_item_id: this.nextId('cartItem'), product_id: Number(b.product_id), colour: b.colour, size: b.size, quantity: Math.min(MAX_QTY, qty), added_at: now() });
    this.setCart(user_id, rows);
    return ok(this.cartDto(user_id), same ? 200 : 201);
  }

  private patchCart(user_id: number, id: number, b: CartItemPatch): Result {
    let rows = this.cart(user_id);
    const row = rows.find(r => r.cart_item_id === id);
    if (!row) return fail(404, 'That item is no longer in your bag.');
    const colour = b.colour ?? row.colour;
    const size = b.size ?? row.size;
    if (colour !== row.colour || size !== row.size) {
      const bad = this.checkVariant(row.product_id, colour, size);
      if (bad) return bad;
    }
    if (b.quantity !== undefined && !(Math.floor(Number(b.quantity)) >= 1)) {
      return fail(400, 'Quantity must be at least 1. Remove the item instead.', { quantity: 'At least 1.' });
    }
    row.colour = colour;
    row.size = size;
    if (b.quantity !== undefined) row.quantity = Math.min(MAX_QTY, Math.floor(Number(b.quantity)));
    const twin = rows.find(r => r !== row && r.product_id === row.product_id && r.colour === colour && r.size === size);
    if (twin) {
      row.quantity = Math.min(MAX_QTY, row.quantity + twin.quantity);
      rows = rows.filter(r => r !== twin);
    }
    this.setCart(user_id, rows);
    return ok(this.cartDto(user_id));
  }

  private removeFromCart(user_id: number, id: number): Result {
    const rows = this.cart(user_id);
    if (!rows.some(r => r.cart_item_id === id)) return fail(404, 'That item is no longer in your bag.');
    this.setCart(user_id, rows.filter(r => r.cart_item_id !== id));
    return ok(this.cartDto(user_id));
  }

  private mergeCart(user_id: number, b: { items?: CartItemInput[] }): Result {
    for (const item of Array.isArray(b.items) ? b.items : []) {
      if (!this.checkVariant(Number(item.product_id), item.colour, item.size)) this.addToCart(user_id, item);
    }
    return ok(this.cartDto(user_id));
  }

  private wishes(user_id: number): WishRow[] { return this.table<Record<string, WishRow[]>>(T.wishlists, {})[user_id] ?? []; }
  private setWishes(user_id: number, rows: WishRow[]): void {
    const all = this.table<Record<string, WishRow[]>>(T.wishlists, {});
    all[user_id] = rows;
    this.save(T.wishlists, all);
  }
  private wishDto(user_id: number): WishlistDto { return { items: this.wishes(user_id) }; }

  private wish(user_id: number, product_id: number, on: boolean): Result {
    if (on && !PRODUCTS.some(p => p.id === product_id)) return fail(404, "We couldn't find that piece.");
    const rows = this.wishes(user_id).filter(r => r.product_id !== product_id);
    this.setWishes(user_id, on ? [{ product_id, added_at: now() }, ...rows] : rows);
    return ok(this.wishDto(user_id));
  }

  private mergeWishlist(user_id: number, b: { product_ids?: number[] }): Result {
    const rows = this.wishes(user_id);
    const add = (Array.isArray(b.product_ids) ? b.product_ids : [])
      .map(Number).filter(id => PRODUCTS.some(p => p.id === id) && !rows.some(r => r.product_id === id));
    this.setWishes(user_id, [...add.map(product_id => ({ product_id, added_at: now() })), ...rows]);
    return ok(this.wishDto(user_id));
  }

  private addresses(user_id: number): AddressRow[] { return this.table<Record<string, AddressRow[]>>(T.addresses, {})[user_id] ?? []; }
  private setAddresses(user_id: number, rows: AddressRow[]): AddressRow[] {
    const all = this.table<Record<string, AddressRow[]>>(T.addresses, {});
    all[user_id] = rows;
    this.save(T.addresses, all);
    return rows;
  }

  private save_address(user_id: number, b: AddressInput, id?: number): Result {
    const required: (keyof AddressInput)[] = ['first_name', 'last_name', 'address', 'city', 'postcode', 'country'];
    const errors: Record<string, string> = {};
    for (const k of required) if (!String(b[k] ?? '').trim()) errors[k] = 'Required.';
    if (Object.keys(errors).length) return fail(400, 'Fill in every required field.', errors);
    let rows = this.addresses(user_id);
    const existing = id !== undefined ? rows.find(a => a.id === id) : undefined;
    if (id !== undefined && !existing) return fail(404, 'That address no longer exists.');
    const is_default = !!b.is_default || rows.length === 0 || !!existing?.is_default;
    const row: AddressRow = {
      id: existing?.id ?? this.nextId('address'),
      label: String(b.label ?? '').trim() || String(b.city).trim(),
      first_name: b.first_name.trim(), last_name: b.last_name.trim(), phone: String(b.phone ?? '').trim(),
      address: b.address.trim(), city: b.city.trim(), postcode: b.postcode.trim(), country: b.country.trim(), is_default,
    };
    rows = existing ? rows.map(a => (a.id === row.id ? row : a)) : [...rows, row];
    if (is_default) rows = rows.map(a => ({ ...a, is_default: a.id === row.id }));
    return ok(this.setAddresses(user_id, rows), existing ? 200 : 201);
  }

  private removeAddress(user_id: number, id: number): Result {
    let rows = this.addresses(user_id);
    if (!rows.some(a => a.id === id)) return fail(404, 'That address no longer exists.');
    rows = rows.filter(a => a.id !== id);
    if (rows.length && !rows.some(a => a.is_default)) rows = rows.map((a, i) => ({ ...a, is_default: i === 0 }));
    return ok(this.setAddresses(user_id, rows));
  }

  private setDefault(user_id: number, id: number): Result {
    const rows = this.addresses(user_id);
    if (!rows.some(a => a.id === id)) return fail(404, 'That address no longer exists.');
    return ok(this.setAddresses(user_id, rows.map(a => ({ ...a, is_default: a.id === id }))));
  }

  private orders(): OrderRow[] { return this.table<OrderRow[]>(T.orders, []); }

  private createOrder(user_id: number | null, b: CreateOrderRequest): Result {
    const items = Array.isArray(b.items) ? b.items : [];
    if (!items.length) return fail(400, 'Your bag is empty.');
    const email = norm(b.email ?? b.ship_to?.email);
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return fail(400, 'Enter a valid email address.', { email: 'Enter a valid email address.' });
    const s = b.ship_to ?? ({} as CreateOrderRequest['ship_to']);
    for (const k of ['first_name', 'last_name', 'address', 'city', 'postcode', 'country'] as const) {
      if (!String(s[k] ?? '').trim()) return fail(400, 'Fill in every required delivery field.', { [k]: 'Required.' });
    }
    const lines: OrderLine[] = [];
    for (const i of items) {
      const bad = this.checkVariant(Number(i.product_id), i.colour, i.size);
      if (bad) return bad;
      const p = PRODUCTS.find(x => x.id === Number(i.product_id)) as Product;
      const qty = Math.min(MAX_QTY, Math.max(1, Math.floor(Number(i.quantity))));
      const price = unit_price(p, i.colour);
      lines.push({ product_id: p.id, name: p.name, colour: i.colour, size: i.size, quantity: qty,
        unit_price: price, line_total: round(price * qty), image: colourImages(p, i.colour)[0].src });
    }
    const subtotal = round(lines.reduce((t, l) => t + l.line_total, 0));
    let discount = 0;
    let promo_code: string | null = null;
    if (String(b.promo_code ?? '').trim()) {
      const r = this.promo(b.promo_code, subtotal);
      if ('error' in r) return r.error;
      discount = r.check.discount;
      promo_code = r.check.code;
    }
    const delivery = b.delivery === 'express' ? 'express' : 'standard';
    const store = STORE_SETTINGS_FALLBACK;
    const after = round(subtotal - discount);
    const shipping = delivery === 'express' ? store.shipping.express : after >= store.free_shipping_from ? 0 : store.shipping.standard;
    const order: OrderRow = {
      id: this.nextId('order'),
      number: `MS-${Date.now().toString(36).toUpperCase().slice(-5)}${randomToken(1).toUpperCase()}`,
      placed_at: now(), user_id, email, lines, subtotal, discount, promo_code, shipping, total: round(after + shipping), currency: store.currency, delivery, status: 'pending',
      ship_to: { first_name: s.first_name, last_name: s.last_name, email, phone: s.phone ?? '', address: s.address, city: s.city, postcode: s.postcode, country: s.country },
    };
    this.save(T.orders, [order, ...this.orders()]);
    if (user_id !== null) {
      this.setCart(user_id, []);
      if (b.save_address) {
        const same = this.addresses(user_id).some(a => a.address === s.address && a.postcode === s.postcode && a.last_name === s.last_name);
        if (!same) this.save_address(user_id, { label: s.city, first_name: s.first_name, last_name: s.last_name, phone: s.phone ?? '', address: s.address, city: s.city, postcode: s.postcode, country: s.country });
      }
    }
    return ok(withStatus(order), 201);
  }

  private cancelOrder(user_id: number, number: string): Result {
    const rows = this.orders();
    const o = rows.find(x => x.user_id === user_id && x.number === number);
    if (!o) return fail(404, "We couldn't find that order on your account.");
    const now_ = withStatus(o);
    if (now_.status === 'cancelled') return fail(409, 'This order is already cancelled.');
    if (now_.status !== 'pending') return fail(409, "We've already started on this order, so it can't be cancelled here. Contact us and we'll do our best.");
    o.status = 'cancelled';
    this.save(T.orders, rows);
    return ok(withStatus(o));
  }

  private promo(code: unknown, subtotal: number): { check: PromoCheck } | { error: Result } {
    const clean = String(code ?? '').replace(/\s+/g, '').toUpperCase();
    const bad = (m: string) => ({ error: fail(400, m, { promo_code: m }) });
    if (!clean) return bad('Enter a code.');
    const p = PROMOS.find(x => x.code === clean);
    if (!p) return bad("That code isn't valid.");
    if (subtotal < p.min_subtotal) return bad(`Spend ${p.min_subtotal.toFixed(2)} ${STORE_SETTINGS_FALLBACK.currency} or more to use this code.`);
    const off = p.kind === 'percent' ? Math.round(subtotal * p.value) / 100 : p.value;
    return { check: { code: p.code, description: p.description, kind: p.kind, value: p.value, discount: round(Math.min(subtotal, off)) } };
  }

  private reviews(): ReviewRow[] { return this.table<ReviewRow[]>(T.reviews, []); }

  private hasReceived(user_id: number, product_id: number): boolean {
    return this.orders().some(o => o.user_id === user_id && withStatus(o).status === 'delivered' && o.lines.some(l => l.product_id === product_id));
  }

  private myReview(user_id: number, product_id: number) {
    const r = this.reviews().find(x => x.user_id === user_id && x.product_id === product_id);
    if (r) return { can_review: false, reason: "You've reviewed this piece.", review: reviewDto(r) };
    if (!this.hasReceived(user_id, product_id)) return { can_review: false, reason: NOT_BOUGHT, review: null };
    return { can_review: true, reason: '', review: null };
  }

  private addReview(user_id: number, product_id: number, b: { rating?: unknown; title?: unknown; body?: unknown }): Result {
    if (!PRODUCTS.some(p => p.id === product_id)) return fail(404, "We couldn't find that piece.");
    const rating = Number(b.rating);
    const title = String(b.title ?? '').trim();
    const body = String(b.body ?? '').trim();
    const errors: Record<string, string> = {};
    if (!Number.isInteger(rating) || rating < 1 || rating > 5) errors['rating'] = 'Choose from 1 to 5 stars.';
    if (!title || title.length > 160) errors['title'] = 'Give your review a title of up to 160 characters.';
    if (body.length < 10 || body.length > 2000) errors['body'] = 'Write between 10 and 2,000 characters.';
    if (Object.keys(errors).length) return fail(400, 'Check the highlighted fields.', errors);
    if (!this.hasReceived(user_id, product_id)) return fail(403, NOT_BOUGHT);
    const rows = this.reviews();
    if (rows.some(x => x.user_id === user_id && x.product_id === product_id)) return fail(409, "You've already reviewed this piece.");
    const row: ReviewRow = { id: this.nextId('review'), user_id, product_id, rating, title, body, status: 'pending', date: now().slice(0, 10) };
    this.save(T.reviews, [...rows, row]);
    return ok(reviewDto(row), 201);
  }

  private userFromToken(token: string | null): number | null {
    const s = token ? this.table<Record<string, SessionRow>>(T.sessions, {})[token] : undefined;
    if (!s || Date.parse(s.expires_at) <= Date.now() || !this.user(s.user_id)) return null;
    return s.user_id;
  }

  private openSession(user: UserRow, remember: boolean): AuthResult {
    const ms = remember ? environment.remember_days * 864e5 : 864e5;
    const token = randomToken(24);
    const expires_at = new Date(Date.now() + ms).toISOString();
    const live = Object.fromEntries(Object.entries(this.table<Record<string, SessionRow>>(T.sessions, {})).filter(([, s]) => Date.parse(s.expires_at) > Date.now()));
    live[token] = { user_id: user.id, expires_at };
    this.save(T.sessions, live);
    return { user: this.publicUser(user), token, expires_at };
  }

  private user(id: number): UserRow | undefined {
    return this.table<UserRow[]>(T.users, []).find(u => u.id === id);
  }

  private publicUser(u: UserRow): User {
    const { salt: _s, passwordHash: _h, ...user } = u;
    return { ...user, preferences: { ...DEFAULT_PREFERENCES, ...user.preferences } };
  }

  private patchUser(id: number, change: (u: UserRow) => UserRow): User {
    const users = this.table<UserRow[]>(T.users, []);
    const next = change(users.find(u => u.id === id)!);
    this.save(T.users, users.map(u => (u.id === id ? next : u)));
    return this.publicUser(next);
  }

  private claimGuestOrders(user: User): void {
    const orders = this.orders();
    if (orders.some(o => o.user_id === null && norm(o.email) === user.email)) {
      this.save(T.orders, orders.map(o => (o.user_id === null && norm(o.email) === user.email ? { ...o, user_id: user.id } : o)));
    }
  }

  private setNewsletter(email: string, on: boolean): void {
    const list = new Set(this.table<string[]>(T.newsletter, []));
    if (on) list.add(norm(email));
    else list.delete(norm(email));
    this.save(T.newsletter, [...list]);
  }

  private nextId(table: string): number {
    const seq = this.table<Record<string, number>>(T.seq, {});
    seq[table] = (seq[table] ?? 0) + 1;
    this.save(T.seq, seq);
    return seq[table];
  }

  private table<V>(key: string, fallback: V): V { return this.store.get<V>(key, fallback); }
  private save(key: string, value: unknown): void { this.store.set(key, value); }
}

const queryId = (c: Ctx, key: string): number => Number(c.query.get(key));
const bodyId = (c: Ctx, key: string): number => Number(c.body?.[key]);

function bearer(headers: HttpHeaders): string | null {
  const auth = headers.get('Authorization') ?? '';
  return auth.startsWith('Bearer ') ? auth.slice(7) : null;
}

const contactDto = (r: ContactRow): Omit<ContactSummary, 'reply_count' | 'last_from_staff'> => ({
  id: r.id, subject: r.subject, name: r.name, email: r.email, status: r.status,
  created_at: r.created_at, updated_at: r.updated_at, last_message_at: r.last_message_at,
});
const threadDto = (r: ContactRow): ContactThread => ({
  ...contactDto(r),
  messages: [{ id: 0, from_staff: false, author_name: r.name, body: r.message, created_at: r.created_at }, ...r.replies],
});
const noteDto = ({ user_id: _u, ...n }: NoteRow): AppNotification => n;

function reviewDto(r: ReviewRow): MyReview {
  return { id: r.id, rating: r.rating, title: r.title, body: r.body, status: r.status, date: r.date };
}

function withStatus(o: Order): Order {
  const placed = Date.parse(o.placed_at);
  const hours = (Date.now() - placed) / 36e5;
  const at = (h: number) => new Date(placed + h * 36e5).toISOString();
  const history: Order['history'] = [{ status: 'pending', note: 'Order placed', changed_at: o.placed_at }];
  if (o.status === 'cancelled') return { ...o, status_changed_at: o.placed_at, history, can_cancel: false };
  if (hours > 1) history.push({ status: 'processing', note: '', changed_at: at(1) });
  if (hours > 24) history.push({ status: 'shipped', note: '', changed_at: at(24) });
  if (hours > 96) history.push({ status: 'delivered', note: '', changed_at: at(96) });
  const last = history[history.length - 1];
  return { ...o, status: last.status, status_changed_at: last.changed_at, history, can_cancel: last.status === 'pending' };
}
