import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { NavigationEnd, Router, RouterLink } from '@angular/router';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { filter } from 'rxjs';
import { SheetComponent } from '../sheet/sheet.component';
import { IconComponent } from '../../components/icon/icon.component';
import { MoneyPipe } from '../../pipes/money.pipe';
import { ImgLoadDirective } from '../../directives/img-load.directive';
import { CatalogService } from '../../services/catalog/catalog.service';
import { SearchService } from '../../services/search/search.service';
import { FitToBoxDirective } from '../../directives/fit-to-box.directive';

const MAX_RESULTS = 6;

@Component({
  selector: 'app-search-modal',
  imports: [SheetComponent, IconComponent, MoneyPipe, ImgLoadDirective, FormsModule, RouterLink, FitToBoxDirective],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { '(document:keydown)': 'onKey($event)' },
  templateUrl: './search-modal.component.html',
  styleUrls: ['./search-modal.component.scss'],
})
export class SearchModalComponent {
  protected readonly search = inject(SearchService);
  private readonly catalog = inject(CatalogService);
  private readonly router = inject(Router);

  protected readonly max = MAX_RESULTS;
  protected readonly categories = this.catalog.categories;
  protected readonly term = signal('');
  protected readonly typing = computed(() => this.term().trim().length > 1);
  protected readonly results = computed(() => (this.typing() ? this.catalog.search({ q: this.term() }) : []));
  protected readonly status = computed(() =>
    this.typing() ? `${this.results().length} ${this.results().length === 1 ? 'result' : 'results'}` : '',
  );

  constructor() {
    this.router.events.pipe(filter(e => e instanceof NavigationEnd), takeUntilDestroyed()).subscribe(() => this.search.open.set(false));
  }

  protected submit(): void {
    const q = this.term().trim();
    this.search.remember(q);
    this.router.navigate(['/shop'], { queryParams: q ? { q } : {} });
    this.close();
  }

  protected pick(): void {
    this.search.remember(this.term());
    this.close();
  }

  protected close(): void {
    this.search.open.set(false);
  }

  protected onKey(e: KeyboardEvent): void {
    if (e.key !== '/' || e.metaKey || e.ctrlKey || e.altKey || this.search.open()) return;
    const t = e.target as HTMLElement | null;
    if (t && (t.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName))) return;
    e.preventDefault();
    this.search.open.set(true);
  }
}
