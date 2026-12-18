import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { WishlistService } from '../../shared/services/wishlist/wishlist.service';
import { CatalogService } from '../../shared/services/catalog/catalog.service';
import { AuthService } from '../../shared/services/auth/auth.service';
import { ProductCardComponent } from '../../shared/components/product-card/product-card.component';
import { IconComponent } from '../../shared/components/icon/icon.component';
import { RevealDirective } from '../../shared/directives/reveal.directive';

@Component({
  selector: 'app-wishlist',
  imports: [RevealDirective, RouterLink, ProductCardComponent, IconComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './wishlist.component.html',
  styleUrls: ['./wishlist.component.scss'],
})
export class WishlistComponent {
  private readonly wishlist = inject(WishlistService);
  private readonly catalog = inject(CatalogService);
  protected readonly auth = inject(AuthService);
  protected readonly items = computed(() => this.catalog.byIds(this.wishlist.ids()));
}
