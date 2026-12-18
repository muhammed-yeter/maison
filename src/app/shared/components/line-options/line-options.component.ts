import { ChangeDetectionStrategy, Component, booleanAttribute, computed, inject, input, linkedSignal } from '@angular/core';
import { CartLineView, colourways } from '../../../core/models';
import { BasketService } from '../../services/basket/basket.service';
import { ToastService } from '../../services/toast.service';

let nextId = 0;

@Component({
  selector: 'app-line-options',
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './line-options.component.html',
  styleUrls: ['./line-options.component.scss'],
})
export class LineOptionsComponent {
  private readonly basketService = inject(BasketService);
  private readonly toast = inject(ToastService);

  readonly line = input.required<CartLineView>();
  readonly compact = input(false, { transform: booleanAttribute });

  protected readonly uid = `line-opt-${nextId++}`;
  protected readonly colour = linkedSignal(() => this.line().colour);
  protected readonly needsSize = computed(() => this.colour() !== this.line().colour);

  protected readonly colours = computed(() =>
    colourways(this.line().product).map(c => ({ ...c, allSoldOut: this.line().product.sizes.every(s => c.sold_out.includes(s)) })),
  );
  protected readonly draftHex = computed(() => this.colours().find(c => c.name === this.colour())?.hex ?? this.line().colourHex);
  protected readonly sizes = computed(() => {
    const way = this.colours().find(c => c.name === this.colour());
    return this.line().product.sizes.map(size => ({ size, sold_out: !way || way.sold_out.includes(size) }));
  });

  protected pickColour(colour: string): void {
    const way = this.colours().find(c => c.name === colour);
    if (!way) return;
    if (way.sold_out.includes(this.line().size)) {
      this.colour.set(colour);
      return;
    }
    this.apply({ colour, size: this.line().size });
  }

  protected pickSize(size: string): void {
    if (size) this.apply({ colour: this.colour(), size });
  }

  private apply(change: { colour: string; size: string }): void {
    const l = this.line();
    const res = this.basketService.changeVariant(l.key, change);
    if (!res.ok) {
      this.colour.set(l.colour);
      this.toast.error(res.reason === 'sold-out' ? 'That colour and size has just sold out.' : "We couldn't change that item.");
      return;
    }
    if (res.merged) {
      this.toast.show(res.capped
        ? `${l.product.name} in ${change.colour}, size ${change.size} was already in your bag. We combined them at the limit of ${res.quantity}.`
        : `${l.product.name} in ${change.colour}, size ${change.size} was already in your bag, so we combined them (${res.quantity}).`);
    }
  }
}
