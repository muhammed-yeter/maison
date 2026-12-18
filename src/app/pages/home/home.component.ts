import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { CatalogService } from '../../shared/services/catalog/catalog.service';
import { ProductCardComponent } from '../../shared/components/product-card/product-card.component';
import { RevealDirective } from '../../shared/directives/reveal.directive';
import { IconComponent } from '../../shared/components/icon/icon.component';
import { SITE } from '../../core/data/site';
import { MoneyPipe } from '../../shared/pipes/money.pipe';
import { SettingsService } from '../../shared/services/settings/settings.service';
import { ContentService } from '../../core/services/content.service';
import { FitToBoxDirective } from '../../shared/directives/fit-to-box.directive';

@Component({
  selector: 'app-home',
  imports: [RouterLink, ProductCardComponent, IconComponent, RevealDirective, MoneyPipe, FitToBoxDirective],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './home.component.html',
  styleUrls: ['./home.component.scss'],
})
export class HomeComponent {
  private readonly catalog = inject(CatalogService);
  protected readonly site = SITE;
  protected readonly store = inject(SettingsService).settings;
  protected readonly categories = computed(() => this.catalog.categories.flatMap(c => {
    const piece = this.catalog.search({ category: c.id, sort: 'new' })[0];
    return piece ? [{ ...c, image: piece.images[0].src, image_fit_to_box: piece.images[0].fit_to_box }] : [];
  }));
  protected readonly newIn = computed(() => this.catalog.search({ sort: 'new' }).slice(0, 4));
  protected readonly onSale = computed(() => this.catalog.search({ sale: true }).slice(0, 4));
  private readonly content = inject(ContentService);
  protected readonly hero = computed(() => {
    const col = this.catalog.collectionById(this.content.hero().collection_id) ?? this.catalog.collections[0];
    return col ? { eyebrow: col.kicker, title: col.name, text: col.intro, image: col.hero, link: ['/collections', col.id], id: col.id } : null;
  });
  protected readonly feature = computed(() => {
    const b = this.content.feature();
    const col = b.is_active ? this.catalog.collectionById(b.collection_id) : undefined;
    return col ? { eyebrow: col.kicker, title: col.name, text: col.intro, image: col.hero, link: ['/collections', col.id] } : null;
  });
  protected readonly collections = computed(() => this.catalog.collections.filter(c => c.id !== this.hero()?.id));
}
