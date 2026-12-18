import { ChangeDetectionStrategy, Component, DestroyRef, inject } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { HeaderComponent } from './shared/components/header/header.component';
import { FooterComponent } from './shared/components/footer/footer.component';
import { BasketDrawerComponent } from './shared/modals/basket-drawer/basket-drawer.component';
import { SearchModalComponent } from './shared/modals/search-modal/search-modal.component';
import { ToastsComponent } from './shared/components/toasts/toasts.component';
import { PLACEHOLDER_IMAGE } from './core/models';

@Component({
  selector: 'app-root',
  imports: [RouterOutlet, HeaderComponent, FooterComponent, BasketDrawerComponent, SearchModalComponent, ToastsComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './app.component.html',
  styleUrls: ['./app.component.scss'],
})
export class AppComponent {
  constructor() {
    if (typeof document === 'undefined') return;
    const onError = (e: Event) => {
      const img = e.target;
      if (!(img instanceof HTMLImageElement) || img.dataset['fallback']) return;
      img.dataset['fallback'] = '1';
      img.removeAttribute('srcset');
      img.src = PLACEHOLDER_IMAGE;
    };
    document.addEventListener('error', onError, true);
    inject(DestroyRef).onDestroy(() => document.removeEventListener('error', onError, true));
  }
}
