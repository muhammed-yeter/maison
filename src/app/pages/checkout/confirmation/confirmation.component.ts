import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { OrderService } from '../../../shared/services/order/order.service';
import { MoneyPipe } from '../../../shared/pipes/money.pipe';
import { ImgLoadDirective } from '../../../shared/directives/img-load.directive';
import { IconComponent } from '../../../shared/components/icon/icon.component';
import { SITE } from '../../../core/data/site';
import { RevealDirective } from '../../../shared/directives/reveal.directive';
import { FitToBoxDirective } from '../../../shared/directives/fit-to-box.directive';

@Component({
  selector: 'app-confirmation',
  imports: [RevealDirective, ImgLoadDirective, RouterLink, MoneyPipe, IconComponent, FitToBoxDirective],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './confirmation.component.html',
  styleUrls: ['./confirmation.component.scss'],
})
export class ConfirmationComponent {
  protected readonly order = inject(OrderService).lastOrder;
  protected readonly site = SITE;
}
