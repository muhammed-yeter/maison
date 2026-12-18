import { Injectable, computed, inject, signal } from '@angular/core';
import { Observable, of, tap } from 'rxjs';
import { HttpClient } from '@angular/common/http';
import { environment } from '../../../../environments/environment';
import { Address, AddressInput, ApiResponse } from '../../../core/models';
import { AuthService } from '../auth/auth.service';

const signedOut = <T>(): Observable<ApiResponse<T>> => of({ status: false, code: 401, message: 'Please sign in first.' });

@Injectable({ providedIn: 'root' })
export class AddressService {
    getAddressesUrl = environment.get_addresses_url;
  createAddressUrl = environment.create_address_url;
  updateAddressUrl = environment.update_address_url;
  deleteAddressUrl = environment.delete_address_url;
  setDefaultAddressUrl = environment.set_default_address_url;

  private readonly http = inject(HttpClient);
  private readonly auth = inject(AuthService);

  private readonly list = signal<Address[]>([]);
  private loadedFor: number | null = null;

  readonly addresses = this.list.asReadonly();
  readonly loading = signal(false);
  readonly error = signal<string | null>(null);
  readonly defaultAddress = computed(() => this.list().find(a => a.is_default) ?? this.list()[0] ?? null);

  constructor() {
    this.auth.userChanged$.subscribe(() => {
      this.list.set([]);
      this.loadedFor = null;
      this.error.set(null);
    });
  }

  getAddresses(force = false): Observable<ApiResponse<Address[]>> {
    const user = this.auth.user_id();
    if (user === null) return of({ status: true, data: [] });
    if (!force && this.loadedFor === user) return of({ status: true, data: this.list() });
    this.loading.set(true);
    this.error.set(null);
    return this.http.get<ApiResponse<Address[]>>(this.getAddressesUrl).pipe(tap(res => this.apply(res, user, true)));
  }

  invalidate(): void {
    this.loadedFor = null;
  }

  byId(id: number): Address | undefined {
    return this.list().find(a => a.id === id);
  }

  saveAddress(input: AddressInput, id?: number): Observable<ApiResponse<Address[]>> {
    const user = this.auth.user_id();
    if (user === null) return signedOut();
    const req = id === undefined
      ? this.http.post<ApiResponse<Address[]>>(this.createAddressUrl, input)
      : this.http.post<ApiResponse<Address[]>>(this.updateAddressUrl, { address_id: id, ...input });
    return req.pipe(tap(res => this.apply(res, user)));
  }

  deleteAddress(id: number): Observable<ApiResponse<Address[]>> {
    const user = this.auth.user_id();
    if (user === null) return signedOut();
    return this.http.post<ApiResponse<Address[]>>(this.deleteAddressUrl, { address_id: id }).pipe(tap(res => this.apply(res, user)));
  }

  setDefaultAddress(id: number): Observable<ApiResponse<Address[]>> {
    const user = this.auth.user_id();
    if (user === null) return signedOut();
    return this.http.post<ApiResponse<Address[]>>(this.setDefaultAddressUrl, { address_id: id }).pipe(tap(res => this.apply(res, user)));
  }

  private apply(res: ApiResponse<Address[]>, user: number, initial = false): void {
    if (initial) this.loading.set(false);
    if (this.auth.user_id() !== user) return;
    if (res.data) {
      this.list.set(res.data);
      this.loadedFor = user;
    } else if (initial) {
      this.error.set(res.message ?? "We couldn't load your addresses.");
    }
  }
}
