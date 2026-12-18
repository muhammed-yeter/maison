import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { BasketService } from '../../shared/services/basket/basket.service';
import { WishlistService } from '../../shared/services/wishlist/wishlist.service';
import { CatalogService } from '../../shared/services/catalog/catalog.service';
import { ToastService } from '../../shared/services/toast.service';
import { IconComponent } from '../../shared/components/icon/icon.component';
import { MoneyPipe } from '../../shared/pipes/money.pipe';
import { QtyStepperComponent } from '../../shared/components/qty-stepper/qty-stepper.component';
import { LineOptionsComponent } from '../../shared/components/line-options/line-options.component';
import { ProductCardComponent } from '../../shared/components/product-card/product-card.component';
import { CartLineView } from '../../core/models';
import { ImgLoadDirective } from '../../shared/directives/img-load.directive';
import { SITE } from '../../core/data/site';
import { RevealDirective } from '../../shared/directives/reveal.directive';
import { SettingsService } from '../../shared/services/settings/settings.service';
import { FitToBoxDirective } from '../../shared/directives/fit-to-box.directive';

@Component({
  selector: 'app-basket',
  imports: [RevealDirective, ImgLoadDirective, RouterLink, IconComponent, MoneyPipe, QtyStepperComponent, ProductCardComponent, LineOptionsComponent, FitToBoxDirective],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './basket.component.html',
  styleUrls: ['./basket.component.scss'],
})
export class BasketComponent {
  protected readonly basketService = inject(BasketService);
  private readonly wishlist = inject(WishlistService);
  private readonly toast = inject(ToastService);
  protected readonly site = SITE;
  protected readonly store = inject(SettingsService).settings;
  protected readonly suggestions = inject(CatalogService).search({ sort: 'rating' }).slice(0, 4);

  protected saveForLater(line: CartLineView): void {
    this.wishlist.add(line.product_id);
    this.basketService.remove(line.key);
    this.toast.show(`${line.product.name} moved to your wishlist`, { label: 'View wishlist', path: '/wishlist' });
  }

  protected remove(line: CartLineView): void {
    const removed = this.basketService.remove(line.key);
    if (removed) this.toast.info(`${line.product.name} removed from your bag`, { label: 'Undo', run: () => this.basketService.restore(removed) });
  }
}
