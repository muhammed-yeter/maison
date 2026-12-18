import {
  ApplicationConfig, inject, provideAppInitializer, provideBrowserGlobalErrorListeners, provideZoneChangeDetection,
} from '@angular/core';
import { provideHttpClient, withFetch, withInterceptors } from '@angular/common/http';
import {
  ActivatedRouteSnapshot, TitleStrategy, ViewTransitionInfo,
  provideRouter, withComponentInputBinding, withInMemoryScrolling, withViewTransitions,
} from '@angular/router';
import { routes } from './app.routes';
import { SiteTitleStrategy } from './core/services/title-strategy';
import { ApiModeService } from './core/services/api-mode.service';
import { authInterceptor } from './core/interceptors/auth.interceptor';
import { errorInterceptor } from './core/interceptors/error.interceptor';
import { mockBackendInterceptor } from './core/mock/mock-backend.interceptor';
import { ProductService } from './shared/services/product/product.service';
import { AuthService } from './shared/services/auth/auth.service';
import { SettingsService } from './shared/services/settings/settings.service';
import { ContentService } from './core/services/content.service';

function leafPath(root: ActivatedRouteSnapshot): string {
  let node = root;
  while (node.firstChild) node = node.firstChild;
  return node.pathFromRoot.flatMap((r) => r.url.map((u) => u.path)).join('/');
}

function onViewTransitionCreated({ transition, from, to }: ViewTransitionInfo): void {
  const reduce = typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (reduce || leafPath(from) === leafPath(to)) transition.skipTransition();
}

export const appConfig: ApplicationConfig = {
  providers: [
    provideBrowserGlobalErrorListeners(),
    provideZoneChangeDetection({ eventCoalescing: true }),
    provideRouter(
      routes,
      withComponentInputBinding(),
      withInMemoryScrolling({ scrollPositionRestoration: 'enabled', anchorScrolling: 'enabled' }),
      withViewTransitions({ skipInitialTransition: true, onViewTransitionCreated }),
    ),
    { provide: TitleStrategy, useClass: SiteTitleStrategy },
    provideHttpClient(withFetch(), withInterceptors([errorInterceptor, authInterceptor, mockBackendInterceptor])),
    provideAppInitializer(() => {
      const mode = inject(ApiModeService);
      const auth = inject(AuthService);
      const products = inject(ProductService);
      const settings = inject(SettingsService);
      const content = inject(ContentService);
      return mode.detect().then(() => {
        auth.verify();
        return Promise.all([settings.load(), products.load(), content.load()]).then(() => undefined);
      });
    }),
  ],
};
