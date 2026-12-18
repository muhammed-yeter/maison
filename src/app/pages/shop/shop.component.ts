import { ChangeDetectionStrategy, Component, computed, inject, input, signal } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { CatalogService, PRICE_RANGES, SORT_OPTIONS, SortKey } from '../../shared/services/catalog/catalog.service';
import { Gender } from '../../core/models';
import { ProductCardComponent } from '../../shared/components/product-card/product-card.component';
import { SheetComponent } from '../../shared/modals/sheet/sheet.component';
import { IconComponent } from '../../shared/components/icon/icon.component';
import { ShopFiltersComponent } from './shop-filters/shop-filters.component';
import { RevealDirective } from '../../shared/directives/reveal.directive';

const GENDERS: Gender[] = ['women', 'men'];

@Component({
  selector: 'app-shop',
  imports: [RevealDirective, RouterLink, ProductCardComponent, SheetComponent, IconComponent, ShopFiltersComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './shop.component.html',
  styleUrls: ['./shop.component.scss'],
})
export class ShopComponent {
  private readonly catalog = inject(CatalogService);
  private readonly router = inject(Router);

  readonly category = input<string>();
  readonly gender = input<string>();
  readonly size = input<string>();
  readonly sale = input<string>();
  readonly price = input<string>();
  readonly colour = input<string>();
  readonly sort = input<string>();
  readonly q = input<string>();

  protected readonly categories = this.catalog.categories;
  protected readonly sortOptions = SORT_OPTIONS;
  protected readonly sizes = this.catalog.allSizes();
  protected readonly colours = this.catalog.allColours();
  protected readonly prices = PRICE_RANGES;
  protected readonly filtersOpen = signal(false);

  protected readonly current = computed(() => this.catalog.categoryById(this.category()));
  protected readonly state = computed(() => ({
    gender: GENDERS.includes(this.gender() as Gender) ? (this.gender() as Gender) : null,
    size: this.sizes.includes(this.size() ?? '') ? this.size()! : null,
    sale: this.sale() === 'true',
    price: PRICE_RANGES.some(r => r.key === this.price()) ? this.price()! : null,
    colour: this.colours.some(c => c.name === this.colour()) ? this.colour()! : null,
    sort: (SORT_OPTIONS.some(o => o.value === this.sort()) ? this.sort() : 'featured') as SortKey,
    q: this.q()?.trim() || null,
  }));
  protected readonly results = computed(() =>
    this.catalog.search({ ...this.state(), category: this.current()?.id ?? null }),
  );
  protected readonly activeCount = computed(() => {
    const s = this.state();
    return Number(!!s.gender) + Number(!!s.size) + Number(s.sale) + Number(!!s.price) + Number(!!s.colour);
  });
  protected readonly activeFilters = computed(() => {
    const s = this.state();
    const out: { key: string; label: string }[] = [];
    if (s.gender) out.push({ key: 'gender', label: s.gender === 'women' ? 'Women' : 'Men' });
    if (s.size) out.push({ key: 'size', label: `Size ${s.size}` });
    if (s.colour) out.push({ key: 'colour', label: s.colour });
    if (s.price) out.push({ key: 'price', label: PRICE_RANGES.find(r => r.key === s.price)!.label });
    if (s.sale) out.push({ key: 'sale', label: 'On sale' });
    return out;
  });
  protected readonly title = computed(() => {
    const s = this.state();
    if (s.q) return `Results for “${s.q}”`;
    if (this.current()) return this.current()!.name;
    if (s.sale) return 'Sale';
    if (s.gender) return s.gender === 'women' ? 'Women' : 'Men';
    if (s.sort === 'new') return 'New in';
    return 'All clothing';
  });

  protected setParam(key: string, value: string | null): void {
    this.router.navigate([], { queryParams: { [key]: value || null }, queryParamsHandling: 'merge', replaceUrl: true });
  }

  protected clearFilters(): void {
    this.router.navigate([], { queryParams: { gender: null, size: null, sale: null, price: null, colour: null }, queryParamsHandling: 'merge' });
  }

  protected clearSearch(): void {
    this.setParam('q', null);
  }
}
