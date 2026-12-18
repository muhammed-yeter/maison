import { EnvironmentProviders, Provider } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideHttpClient, withInterceptors } from '@angular/common/http';
import { authInterceptor } from '../core/interceptors/auth.interceptor';
import { errorInterceptor } from '../core/interceptors/error.interceptor';
import { ApiModeService } from '../core/services/api-mode.service';
import { mockBackendInterceptor } from '../core/mock/mock-backend.interceptor';
import { CatalogService } from '../shared/services/catalog/catalog.service';
import { PRODUCTS } from '../core/data/products';
import { CATEGORIES } from '../core/data/categories';
import { COLLECTIONS } from '../core/data/collections';

export function testProviders(): (Provider | EnvironmentProviders)[] {
  const mockMode = (): ApiModeService => {
    const mode = new ApiModeService();
    mode.force('mock');
    return mode;
  };
  return [provideHttpClient(withInterceptors([errorInterceptor, authInterceptor, mockBackendInterceptor])), { provide: ApiModeService, useFactory: mockMode }];
}

export function seedCatalog(): CatalogService {
  const catalog = TestBed.inject(CatalogService);
  catalog.setData({ products: PRODUCTS, categories: CATEGORIES, collections: COLLECTIONS });
  return catalog;
}
