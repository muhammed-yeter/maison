import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { SheetComponent } from '../sheet/sheet.component';
import { IconComponent } from '../../components/icon/icon.component';
import { MoneyPipe } from '../../pipes/money.pipe';
import { QtyStepperComponent } from '../../components/qty-stepper/qty-stepper.component';
import { LineOptionsComponent } from '../../components/line-options/line-options.component';
import { BasketService } from '../../services/basket/basket.service';
import { ToastService } from '../../services/toast.service';
import { CartLineView } from '../../../core/models';
import { ImgLoadDirective } from '../../directives/img-load.directive';
import { SettingsService } from '../../services/settings/settings.service';
import { FitToBoxDirective } from '../../directives/fit-to-box.directive';

@Component({
  selector: 'app-basket-drawer',
  imports: [ImgLoadDirective, SheetComponent, IconComponent, RouterLink, MoneyPipe, QtyStepperComponent, LineOptionsComponent, FitToBoxDirective],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './basket-drawer.component.html',
  styleUrls: ['./basket-drawer.component.scss'],
})
export class BasketDrawerComponent {
  protected readonly basketService = inject(BasketService);
  private readonly toast = inject(ToastService);

  protected remove(line: CartLineView): void {
    const removed = this.basketService.remove(line.key);
    if (removed) this.toast.info(`${line.product.name} removed from your bag`, { label: 'Undo', run: () => this.basketService.restore(removed) });
  }
  private readonly store = inject(SettingsService);

  protected progress(): number {
    const from = this.store.settings().free_shipping_from;
    return from > 0 ? Math.min(100, (this.basketService.subtotal() / from) * 100) : 100;
  }
}
