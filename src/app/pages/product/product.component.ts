import { ChangeDetectionStrategy, Component, computed, effect, inject, input, signal } from '@angular/core';
import { DatePipe } from '@angular/common';
import { Router, RouterLink } from '@angular/router';
import { CatalogService } from '../../shared/services/catalog/catalog.service';
import { BasketService } from '../../shared/services/basket/basket.service';
import { WishlistService } from '../../shared/services/wishlist/wishlist.service';
import { AuthService } from '../../shared/services/auth/auth.service';
import { ToastService } from '../../shared/services/toast.service';
import { base_price, colourImages, colourway, colourways, isDiscounted, unit_price } from '../../core/models';
import { ContentService } from '../../core/services/content.service';
import { SITE } from '../../core/data/site';
import { ProductCardComponent } from '../../shared/components/product-card/product-card.component';
import { IconComponent } from '../../shared/components/icon/icon.component';
import { SheetComponent } from '../../shared/modals/sheet/sheet.component';
import { SizeTableComponent } from '../../shared/components/size-table/size-table.component';
import { RatingComponent } from '../../shared/components/rating/rating.component';
import { MoneyPipe } from '../../shared/pipes/money.pipe';
import { NotFoundComponent } from '../not-found/not-found.component';
import { ReviewFormComponent } from './review-form/review-form.component';
import { ImgLoadDirective } from '../../shared/directives/img-load.directive';
import { RevealDirective } from '../../shared/directives/reveal.directive';
import { SettingsService } from '../../shared/services/settings/settings.service';
import { FitToBoxDirective } from '../../shared/directives/fit-to-box.directive';

@Component({
  selector: 'app-product',
  imports: [RevealDirective, ImgLoadDirective, RouterLink, DatePipe, ProductCardComponent, IconComponent, SheetComponent, SizeTableComponent, RatingComponent, MoneyPipe, NotFoundComponent, ReviewFormComponent, FitToBoxDirective],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './product.component.html',
  styleUrls: ['./product.component.scss'],
})
export class ProductComponent {
  private readonly catalog = inject(CatalogService);
  private readonly basketService = inject(BasketService);
  private readonly wishlist = inject(WishlistService);
  private readonly auth = inject(AuthService);
  private readonly toast = inject(ToastService);
  private readonly router = inject(Router);
  private readonly content = inject(ContentService);

  readonly id = input<string>();
  readonly colourParam = input<string>(undefined, { alias: 'colour' });

  protected readonly site = SITE;
  protected readonly store = inject(SettingsService).settings;
  protected readonly product = computed(() => this.catalog.byId(Number(this.id())));
  protected readonly category = computed(() => this.catalog.categoryById(this.product()?.category_id));
  protected readonly related = computed(() => (this.product() ? this.catalog.related(this.product()!) : []));
  protected readonly saved = computed(() => !!this.product() && this.wishlist.ids().includes(this.product()!.id));
  protected readonly colours = computed(() => (this.product() ? colourways(this.product()!) : []));
  protected readonly colour = computed(() => {
    const p = this.product();
    return p ? (colourway(p, this.colourParam()) ?? this.colours()[0]) : null;
  });
  protected readonly price = computed(() => {
    const p = this.product();
    return p ? unit_price(p, this.colour()?.name) : 0;
  });
  protected readonly wasPrice = computed(() => {
    const p = this.product();
    return p ? base_price(p, this.colour()?.name) : 0;
  });
  protected readonly onSale = computed(() => { const p = this.product(); return !!p && isDiscounted(p); });
  protected readonly images = computed(() => {
    const p = this.product();
    return p ? colourImages(p, this.colour()?.name) : [];
  });
  protected readonly shownImage = computed(() => this.images()[this.activeImage()] ?? this.images()[0]);
  protected readonly photosOfOther = computed(() => {
    const p = this.product();
    const c = this.colour();
    return !!p && !!c && c.name !== p.colour.name && !c.images?.length;
  });
  protected readonly preferred = signal(false);
  protected readonly sizeTable = computed(() => {
    const p = this.product();
    if (!p) return this.content.sizeTable('women');
    if (this.category()?.name.toLowerCase() === 'denim') return this.content.sizeTable('denim');
    return this.content.sizeTable(p.gender === 'men' ? 'men' : 'women');
  });

  protected readonly activeImage = signal(0);
  protected readonly size = signal<string | null>(null);
  protected readonly sizeError = signal(false);
  protected readonly added = signal(false);
  protected readonly guideOpen = signal(false);

  constructor() {
    effect(() => {
      const p = this.product();
      this.activeImage.set(0);
      this.sizeError.set(false);
      this.added.set(false);
      if (!p) return this.size.set(null);
      const sold_out = colourway(p, this.colourParam())?.sold_out ?? p.sold_out;
      const only = p.sizes.length === 1 ? p.sizes[0] : null;
      const pref = this.auth.preferredSize(p.sizes);
      const start = [only, pref].find(s => !!s && !sold_out.includes(s)) ?? null;
      this.size.set(start);
      this.preferred.set(!!pref && start === pref && !only);
    });
  }

  protected few_left(size: string): number {
    return this.colour()?.few_left?.[size] ?? 0;
  }

  protected isSoldOut(size: string): boolean {
    return this.colour()?.sold_out.includes(size) ?? true;
  }

  protected pickColour(name: string): void {
    const p = this.product();
    if (!p || name === this.colour()?.name) return;
    this.added.set(false);
    this.activeImage.set(0);
    const size = this.size();
    if (size && colourway(p, name)?.sold_out.includes(size)) {
      this.size.set(null);
      this.toast.info(`Size ${size} is sold out in ${name}. Choose another size.`);
    }
    this.router.navigate([], { queryParams: { colour: name === p.colour.name ? null : name }, queryParamsHandling: 'merge', replaceUrl: true });
  }

  protected pick(size: string): void {
    this.size.set(size);
    this.sizeError.set(false);
    this.added.set(false);
    this.preferred.set(false);
  }

  protected addToBag(): void {
    const p = this.product();
    const colour = this.colour();
    const size = this.size();
    if (!p || !colour) return;
    if (!size) {
      this.sizeError.set(true);
      return;
    }
    const res = this.basketService.add(p.id, colour.name, size);
    if (res.ok) {
      this.added.set(true);
      this.basketService.drawerOpen.set(true);
      this.toast.show(`${p.name}, ${colour.name}, size ${size}, added to your bag`, {
        label: 'Undo',
        run: () => {
          this.basketService.undoAdd(p.id, colour.name, size, res.added);
          this.added.set(false);
        },
      }, 6000);
    } else if (res.reason === 'max') {
      this.toast.info(`You have the most we can send of this piece in size ${size}.`, { label: 'View bag', path: '/cart' });
    } else {
      this.toast.error(`Size ${size} in ${colour.name} isn't available right now.`);
    }
  }

  protected toggleSaved(): void {
    const p = this.product();
    if (!p) return;
    const added = this.wishlist.toggle(p.id);
    if (added) this.toast.show(`${p.name} saved to your wishlist`, { label: 'View wishlist', path: '/wishlist' });
    else this.toast.info(`${p.name} removed from your wishlist`);
  }
}
