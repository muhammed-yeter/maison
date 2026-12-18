import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { DatePipe } from '@angular/common';
import { RouterLink } from '@angular/router';
import { ORDER_STATUS_LABELS, Order } from '../../../core/models';
import { OrderService } from '../../../shared/services/order/order.service';
import { MoneyPipe } from '../../../shared/pipes/money.pipe';
import { LoadingComponent } from '../../../shared/components/loading/loading.component';
import { IconComponent } from '../../../shared/components/icon/icon.component';
import { ImgLoadDirective } from '../../../shared/directives/img-load.directive';
import { RevealDirective } from '../../../shared/directives/reveal.directive';
import { FitToBoxDirective } from '../../../shared/directives/fit-to-box.directive';

@Component({
  selector: 'app-orders-page',
  imports: [RevealDirective, ImgLoadDirective, RouterLink, DatePipe, MoneyPipe, LoadingComponent, IconComponent, FitToBoxDirective],
  changeDetection: ChangeDetectionStrategy.OnPush,
  styleUrls: ['../../account/account.scss', './orders-page.component.scss'],
  templateUrl: './orders-page.component.html',
})
export class OrdersPageComponent {
  protected readonly statusLabels = ORDER_STATUS_LABELS;
  protected readonly orders = signal<Order[]>([]);
  protected readonly loading = signal(true);
  protected readonly error = signal('');

  constructor() {
    inject(OrderService).getOrders().pipe(takeUntilDestroyed()).subscribe(res => {
      this.orders.set(res.data ?? []);
      this.error.set(res.data ? '' : res.message ?? "We couldn't load your orders.");
      this.loading.set(false);
    });
  }

  protected item_count(o: Order): number {
    return o.lines.reduce((n, l) => n + l.quantity, 0);
  }
}
