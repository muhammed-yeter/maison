import { Injectable, inject } from '@angular/core';
import { ActivatedRouteSnapshot, CanActivate, Router, UrlTree } from '@angular/router';
import { BasketService } from '../shared/services/basket/basket.service';
import { OrderService } from '../shared/services/order/order.service';

@Injectable({ providedIn: 'root' })
export class OrderGuard implements CanActivate {
  basketService = inject(BasketService);
  orderService = inject(OrderService);
  router = inject(Router);

  canActivate(route: ActivatedRouteSnapshot): boolean | UrlTree {
    if (route.routeConfig?.path === 'checkout/confirmation') {
      return this.orderService.lastOrder() ? true : this.router.createUrlTree(['/']);
    }
    const blocked = this.basketService.isEmpty() || this.basketService.unavailable().length > 0;
    return blocked ? this.router.createUrlTree(['/cart']) : true;
  }
}
