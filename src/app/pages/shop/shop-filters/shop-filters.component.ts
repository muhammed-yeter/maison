import { ChangeDetectionStrategy, Component, input, output } from '@angular/core';
import { Gender } from '../../../core/models';
import { PriceRange } from '../../../shared/services/catalog/catalog.service';

@Component({
  selector: 'app-shop-filters',
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './shop-filters.component.html',
  styleUrls: ['./shop-filters.component.scss'],
})
export class ShopFiltersComponent {
  readonly gender = input<Gender | null>(null);
  readonly size = input<string | null>(null);
  readonly sale = input(false);
  readonly sizes = input<string[]>([]);
  readonly price = input<string | null>(null);
  readonly colour = input<string | null>(null);
  readonly prices = input<PriceRange[]>([]);
  readonly colours = input<{ name: string; hex: string }[]>([]);
  readonly changed = output<{ key: string; value: string | null }>();
}
