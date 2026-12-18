import { ChangeDetectionStrategy, Component, ElementRef, computed, inject, signal, viewChild } from '@angular/core';
import { NavigationEnd, Router, RouterLink } from '@angular/router';
import { takeUntilDestroyed, toSignal } from '@angular/core/rxjs-interop';
import { filter, map } from 'rxjs';
import { IconComponent } from '../icon/icon.component';
import { SheetComponent } from '../../modals/sheet/sheet.component';
import { InboxMenuComponent } from '../inbox-menu/inbox-menu.component';
import { BasketService } from '../../services/basket/basket.service';
import { WishlistService } from '../../services/wishlist/wishlist.service';
import { AuthService } from '../../services/auth/auth.service';
import { SearchService } from '../../services/search/search.service';
import { NotificationService } from '../../services/inbox/notification.service';
import { CatalogService } from '../../services/catalog/catalog.service';
import { HEADER_NAV, NavGroup, SITE } from '../../../core/data/site';
import { SettingsService } from '../../services/settings/settings.service';
import { FitToBoxDirective } from '../../directives/fit-to-box.directive';

const CLOSE_DELAY = 160;

@Component({
  selector: 'app-header',
  imports: [RouterLink, IconComponent, SheetComponent, InboxMenuComponent, FitToBoxDirective],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './header.component.html',
  styleUrls: ['./header.component.scss'],
  host: {
    '(document:click)': 'onDocumentClick($event)',
    '(document:keydown.escape)': 'closeAll(true)',
  },
})
export class HeaderComponent {
  protected readonly basketService = inject(BasketService);
  protected readonly wishlist = inject(WishlistService);
  protected readonly auth = inject(AuthService);
  protected readonly search = inject(SearchService);
  protected readonly inbox = inject(NotificationService);
  private readonly catalog = inject(CatalogService);
  private readonly router = inject(Router);

  protected readonly site = SITE;
  protected readonly store = inject(SettingsService).settings;
  protected readonly nav = computed<NavGroup[]>(() => {
    const categories = this.catalog.categories.map(c => ({ label: c.name, path: `/shop/${c.id}` }));
    return HEADER_NAV.map(g => g.columns
      ? { ...g, columns: g.columns.map(col => (col.title === 'Category' ? { ...col, links: categories } : col)) }
      : g);
  });
  protected readonly menuOpen = signal(false);
  protected readonly openGroup = signal<string | null>(null);

  private readonly navEl = viewChild<ElementRef<HTMLElement>>('mainNav');
  private closeTimer: ReturnType<typeof setTimeout> | undefined;
  private readonly canHover = typeof matchMedia === 'function' && matchMedia('(hover: hover) and (pointer: fine)').matches;

  protected readonly url = toSignal(this.router.events.pipe(filter(e => e instanceof NavigationEnd), map(() => this.router.url)), { initialValue: this.router.url });

  constructor() {
    this.router.events.pipe(filter(e => e instanceof NavigationEnd), takeUntilDestroyed()).subscribe(() => {
      this.menuOpen.set(false);
      this.closeAll();
    });
  }

  protected feature(group: NavGroup) {
    if (!group.featureCollectionId) return undefined;
    return this.catalog.collectionById(group.featureCollectionId) ?? this.catalog.collections[0];
  }

  protected panelId(group: NavGroup): string {
    return `nav-panel-${group.label.toLowerCase().replace(/[^a-z]+/g, '-')}`;
  }

  protected isCurrent(path: string, query?: Record<string, string>): boolean {
    const tree = this.router.createUrlTree([path], { queryParams: query });
    return this.router.serializeUrl(tree) === this.url();
  }

  protected isGroupCurrent(group: NavGroup): boolean {
    const path = this.url().split(/[?#]/)[0];
    return (group.matches ?? []).some(m => path === m || path.startsWith(m + '/'));
  }

  protected toggle(group: NavGroup, event: MouseEvent): void {
    clearTimeout(this.closeTimer);
    if (this.canHover && event.detail > 0) {
      this.openGroup.set(group.label);
      return;
    }
    this.openGroup.update(open => (open === group.label ? null : group.label));
  }

  protected hoverOpen(group: NavGroup): void {
    if (!this.canHover || !group.panel) return;
    clearTimeout(this.closeTimer);
    this.openGroup.set(group.label);
  }

  protected hoverClose(): void {
    if (!this.canHover) return;
    clearTimeout(this.closeTimer);
    this.closeTimer = setTimeout(() => this.openGroup.set(null), CLOSE_DELAY);
  }

  protected onFocusOut(event: FocusEvent, group: NavGroup): void {
    const item = event.currentTarget as HTMLElement;
    const next = event.relatedTarget as Node | null;
    if (this.openGroup() === group.label && next && !item.contains(next)) this.openGroup.set(null);
  }

  protected closeAll(returnFocus = false): void {
    const open = this.openGroup();
    if (!open) return;
    clearTimeout(this.closeTimer);
    this.openGroup.set(null);
    if (returnFocus) {
      this.navEl()?.nativeElement.querySelector<HTMLElement>(`[data-group="${open}"]`)?.focus();
    }
  }

  protected onDocumentClick(event: MouseEvent): void {
    const nav = this.navEl()?.nativeElement;
    if (this.openGroup() && nav && !nav.contains(event.target as Node)) this.closeAll();
  }
}
