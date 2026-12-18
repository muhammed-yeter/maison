import { ChangeDetectionStrategy, Component, DestroyRef, OnInit, computed, inject, input, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { DatePipe } from '@angular/common';
import { RouterLink } from '@angular/router';
import { ORDER_STATUS_LABELS, Order, OrderLine, OrderStatus } from '../../../core/models';
import { OrderService } from '../../../shared/services/order/order.service';
import { BasketService } from '../../../shared/services/basket/basket.service';
import { ToastService } from '../../../shared/services/toast.service';
import { MoneyPipe } from '../../../shared/pipes/money.pipe';
import { LoadingComponent } from '../../../shared/components/loading/loading.component';
import { IconComponent } from '../../../shared/components/icon/icon.component';
import { ImgLoadDirective } from '../../../shared/directives/img-load.directive';
import { RevealDirective } from '../../../shared/directives/reveal.directive';
import { FitToBoxDirective } from '../../../shared/directives/fit-to-box.directive';

const STEPS: { status: OrderStatus; label: string }[] = (['pending', 'processing', 'shipped', 'delivered'] as const)
  .map(status => ({ status, label: ORDER_STATUS_LABELS[status] }));

@Component({
  selector: 'app-order-detail',
  imports: [RevealDirective, ImgLoadDirective, RouterLink, DatePipe, MoneyPipe, LoadingComponent, IconComponent, FitToBoxDirective],
  changeDetection: ChangeDetectionStrategy.OnPush,
  styleUrls: ['../../account/account.scss', './order-detail.component.scss'],
  templateUrl: './order-detail.component.html',
})
export class OrderDetailComponent implements OnInit {
  private readonly orders = inject(OrderService);
  private readonly basketService = inject(BasketService);
  private readonly toast = inject(ToastService);
  private readonly destroyRef = inject(DestroyRef);

  readonly number = input.required<string>();

  protected readonly steps = STEPS;
  protected readonly labels = ORDER_STATUS_LABELS;
  protected readonly updates = computed(() => [...(this.order()?.history ?? [])].reverse());
  protected readonly order = signal<Order | null>(null);
  protected readonly loading = signal(true);
  protected readonly error = signal('');
  protected readonly confirming = signal(false);
  protected readonly cancelling = signal(false);
  protected readonly stepIndex = computed(() => STEPS.findIndex(s => s.status === this.order()?.status));

  ngOnInit(): void {
    this.orders.getOrder(this.number()).pipe(takeUntilDestroyed(this.destroyRef)).subscribe(res => {
      this.order.set(res.data ?? null);
      this.error.set(res.message ?? '');
      this.loading.set(false);
    });
  }

  protected cancel(o: Order): void {
    this.cancelling.set(true);
    this.orders.cancelOrder(o.number).pipe(takeUntilDestroyed(this.destroyRef)).subscribe(res => {
      this.cancelling.set(false);
      this.confirming.set(false);
      if (res.status && res.data) {
        this.order.set(res.data);
        this.toast.info(`Order ${o.number} is cancelled.`);
      } else {
        this.toast.error(res.message ?? "We couldn't cancel this order. Please try again.");
        if (res.code === 409) this.orders.getOrder(o.number).subscribe(r => r.data && this.order.set(r.data));
      }
    });
  }

  protected buyAgain(o: Order): void {
    const undo: (() => void)[] = [];
    for (const l of o.lines) {
      const id = l.product_id;
      if (id === null) continue;
      const res = this.basketService.add(id, l.colour, l.size, l.quantity);
      if (res.ok) undo.push(() => this.basketService.undoAdd(id, l.colour, l.size, res.added));
    }
    const added = undo.length;
    const actions = [{ label: 'Undo', run: () => undo.forEach(u => u()) }, { label: 'View bag', path: '/cart' }];
    if (added === o.lines.length) {
      this.toast.show('Everything from this order is back in your bag.', actions, 6000);
    } else if (added) {
      this.toast.info(`${added} of ${o.lines.length} pieces are back in your bag. The rest are sold out, no longer sold or at the limit.`, actions, 6000);
    } else {
      this.toast.error("None of these pieces can be added right now. They're sold out, no longer sold or already at the limit in your bag.");
    }
  }
}
