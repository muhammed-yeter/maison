import { ChangeDetectionStrategy, Component, DestroyRef, OnInit, computed, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { DatePipe } from '@angular/common';
import { RouterLink } from '@angular/router';
import { ORDER_STATUS_LABELS, Order } from '../../../core/models';
import { AuthService } from '../../../shared/services/auth/auth.service';
import { AddressService } from '../../../shared/services/address/address.service';
import { OrderService } from '../../../shared/services/order/order.service';
import { WishlistService } from '../../../shared/services/wishlist/wishlist.service';
import { MoneyPipe } from '../../../shared/pipes/money.pipe';
import { LoadingComponent } from '../../../shared/components/loading/loading.component';
import { RevealDirective } from '../../../shared/directives/reveal.directive';

@Component({
  selector: 'app-account-page',
  imports: [RevealDirective, RouterLink, DatePipe, MoneyPipe, LoadingComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  styleUrls: ['../account.scss', './account-page.component.scss'],
  templateUrl: './account-page.component.html',
})
export class AccountPageComponent implements OnInit {
  protected readonly statusLabels = ORDER_STATUS_LABELS;
  protected readonly auth = inject(AuthService);
  protected readonly book = inject(AddressService);
  protected readonly wishlist = inject(WishlistService);
  private readonly orderService = inject(OrderService);
  private readonly destroyRef = inject(DestroyRef);

  protected readonly orders = signal<Order[]>([]);
  protected readonly loading = signal(true);
  protected readonly ordersError = signal('');
  protected readonly sizes = computed(() => {
    const s = this.auth.user()?.preferences.sizes ?? {};
    return [s.letter, s.waist && `waist ${s.waist}`].filter(Boolean).join(', ');
  });

  ngOnInit(): void {
    this.book.getAddresses().pipe(takeUntilDestroyed(this.destroyRef)).subscribe();
    this.orderService.getOrders().pipe(takeUntilDestroyed(this.destroyRef)).subscribe(res => {
      this.orders.set(res.data ?? []);
      this.ordersError.set(res.data ? '' : res.message ?? "We couldn't load your orders.");
      this.loading.set(false);
    });
  }
}
