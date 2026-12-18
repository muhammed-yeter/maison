import { ChangeDetectionStrategy, Component, computed, inject, input, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { Product, base_price, colourImages, colourway, colourways, isDiscounted, unit_price } from '../../../core/models';
import { BasketService } from '../../services/basket/basket.service';
import { WishlistService } from '../../services/wishlist/wishlist.service';
import { ToastService } from '../../services/toast.service';
import { IconComponent } from '../icon/icon.component';
import { MoneyPipe } from '../../pipes/money.pipe';
import { ImgLoadDirective } from '../../directives/img-load.directive';
import { RevealDirective } from '../../directives/reveal.directive';
import { FitToBoxDirective } from '../../directives/fit-to-box.directive';

@Component({
  selector: 'app-product-card',
  imports: [RouterLink, IconComponent, MoneyPipe, ImgLoadDirective, FitToBoxDirective],
  hostDirectives: [RevealDirective],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './product-card.component.html',
  styleUrls: ['./product-card.component.scss'],
})
export class ProductCardComponent {
  readonly product = input.required<Product>();
  readonly priority = input(false);

  private readonly basketService = inject(BasketService);
  private readonly wishlist = inject(WishlistService);
  private readonly toast = inject(ToastService);

  protected readonly saved = computed(() => this.wishlist.ids().includes(this.product().id));
  protected readonly link = computed(() => ['/product', this.product().id]);
  protected readonly onSale = computed(() => isDiscounted(this.product()));
  protected readonly price = computed(() => unit_price(this.product(), this.colour().name));
  protected readonly wasPrice = computed(() => base_price(this.product(), this.colour().name));
  protected readonly colours = computed(() => colourways(this.product()));
  private readonly picked = signal<string | null>(null);
  protected readonly colour = computed(() => colourway(this.product(), this.picked()) ?? this.colours()[0]);
  protected readonly images = computed(() => colourImages(this.product(), this.colour().name));
  protected readonly query = computed(() => (this.colour().name === this.product().colour.name ? {} : { colour: this.colour().name }));
  protected readonly allSoldOut = computed(() => this.product().sizes.every(s => this.colour().sold_out.includes(s)));

  protected isSoldOut(size: string): boolean {
    return this.colour().sold_out.includes(size);
  }

  protected pickColour(name: string): void {
    this.picked.set(name);
  }

  protected add(size: string): void {
    const p = this.product();
    const colour = this.colour().name;
    const res = this.basketService.add(p.id, colour, size);
    if (res.ok) {
      this.toast.show(`${p.name}, ${colour}, size ${size}, added to your bag`, [
        { label: 'Undo', run: () => this.basketService.undoAdd(p.id, colour, size, res.added) },
        { label: 'View bag', path: '/cart' },
      ], 6000);
    } else if (res.reason === 'max') {
      this.toast.info(`You already have the most we can send of ${p.name} in size ${size}.`);
    } else {
      this.toast.error(`Size ${size} isn't available right now.`);
    }
  }

  protected toggleSaved(): void {
    const p = this.product();
    const added = this.wishlist.toggle(p.id);
    if (added) this.toast.show(`${p.name} saved to your wishlist`, { label: 'View wishlist', path: '/wishlist' });
    else this.toast.info(`${p.name} removed from your wishlist`, { label: 'Undo', run: () => this.wishlist.add(p.id) });
  }
}
