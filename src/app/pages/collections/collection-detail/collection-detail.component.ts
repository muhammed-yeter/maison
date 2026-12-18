import { ChangeDetectionStrategy, Component, computed, inject, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { CatalogService } from '../../../shared/services/catalog/catalog.service';
import { ProductCardComponent } from '../../../shared/components/product-card/product-card.component';
import { NotFoundComponent } from '../../not-found/not-found.component';
import { SITE } from '../../../core/data/site';
import { RevealDirective } from '../../../shared/directives/reveal.directive';
import { FitToBoxDirective } from '../../../shared/directives/fit-to-box.directive';

@Component({
  selector: 'app-collection-detail',
  imports: [RevealDirective, RouterLink, ProductCardComponent, NotFoundComponent, FitToBoxDirective],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './collection-detail.component.html',
  styleUrls: ['./collection-detail.component.scss'],
})
export class CollectionDetailComponent {
  private readonly catalog = inject(CatalogService);
  readonly id = input<string>();
  protected readonly site = SITE;
  protected readonly collection = computed(() => this.catalog.collectionById(this.id()));
  protected readonly products = computed(() => this.catalog.byIds(this.collection()?.product_ids ?? []));
  protected readonly others = computed(() => this.catalog.collections.filter(c => c.id !== Number(this.id())));
}
