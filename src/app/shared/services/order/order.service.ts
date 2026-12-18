import { Injectable, inject, signal } from '@angular/core';
import { Observable, of, tap } from 'rxjs';
import { HttpClient } from '@angular/common/http';
import { environment } from '../../../../environments/environment';
import { ApiResponse, CreateOrderRequest, Order, OrderDraft, PromoCheck } from '../../../core/models';
import { BasketService } from '../basket/basket.service';
import { AuthService } from '../auth/auth.service';
import { AddressService } from '../address/address.service';

const signedOut = <T>(): Observable<ApiResponse<T>> => of({ status: false, code: 401, message: 'Sign in to see your orders.' });

@Injectable({ providedIn: 'root' })
export class OrderService {
    placeOrderUrl = environment.site_create_order_url;
  checkPromoCodeUrl = environment.check_promo_code_url;
  cancelOrderUrl = environment.cancel_order_url;
  getOrdersUrl = environment.get_orders_url;
  getOrderUrl = environment.get_order_url;

  private readonly http = inject(HttpClient);
  private readonly basketService = inject(BasketService);
  private readonly auth = inject(AuthService);
  private readonly addresses = inject(AddressService);

  readonly lastOrder = signal<Order | null>(null);

  postPlaceOrder(draft: OrderDraft): Observable<ApiResponse<Order>> {
    const body: CreateOrderRequest = {
      email: draft.ship_to.email,
      delivery: draft.delivery,
      ship_to: draft.ship_to,
      items: this.basketService.items().map(({ product_id, colour, size, quantity }) => ({ product_id, colour, size, quantity })),
      save_address: draft.save_address && this.auth.isLoggedIn(),
      ...(draft.promo_code ? { promo_code: draft.promo_code } : {}),
    };
    return this.http.post<ApiResponse<Order>>(this.placeOrderUrl, body).pipe(
      tap(res => {
        if (!res.data) return;
        this.lastOrder.set(res.data);
        this.basketService.emptyAfterOrder();
        if (body.save_address) this.addresses.invalidate();
      }),
    );
  }

  checkPromoCode(code: string, subtotal: number, email: string): Observable<ApiResponse<PromoCheck>> {
    return this.http.post<ApiResponse<PromoCheck>>(this.checkPromoCodeUrl, { code, subtotal, ...(email ? { email } : {}) });
  }

  cancelOrder(number: string): Observable<ApiResponse<Order>> {
    const user = this.auth.user_id();
    return user === null ? signedOut() : this.http.post<ApiResponse<Order>>(this.cancelOrderUrl, { order_number: number });
  }

  getOrders(): Observable<ApiResponse<Order[]>> {
    const user = this.auth.user_id();
    return user === null ? signedOut() : this.http.get<ApiResponse<Order[]>>(this.getOrdersUrl);
  }

  getOrder(number: string): Observable<ApiResponse<Order>> {
    const user = this.auth.user_id();
    return user === null ? signedOut() : this.http.get<ApiResponse<Order>>(this.getOrderUrl, { params: { order_number: number } });
  }
}
