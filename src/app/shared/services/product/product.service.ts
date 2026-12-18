import { Injectable, inject, signal } from '@angular/core';
import { Observable, firstValueFrom, forkJoin, tap } from 'rxjs';
import { HttpClient } from '@angular/common/http';
import { environment } from '../../../../environments/environment';
import { ApiResponse, Category, Collection, Product, ProductComponent } from '../../../core/models';
import { PRODUCTS } from '../../../core/data/products';
import { CATEGORIES } from '../../../core/data/categories';
import { COLLECTIONS } from '../../../core/data/collections';
import { CatalogService } from '../catalog/catalog.service';

const PAGE_SIZE = 500;

@Injectable({ providedIn: 'root' })
export class ProductService {
    getProductsUrl = environment.get_products_url;
  getProductUrl = environment.get_product_url;
  getCategoriesUrl = environment.get_categories_url;
  getCollectionsUrl = environment.get_collections_url;

  private readonly http = inject(HttpClient);
  private readonly catalog = inject(CatalogService);

  readonly source = signal<'loading' | 'api' | 'fallback'>('loading');

  async load(): Promise<void> {
    const [products, categories, collections] = await firstValueFrom(
      forkJoin([
        this.http.get<ApiResponse<ProductComponent>>(this.getProductsUrl, { params: { page: 1, page_size: PAGE_SIZE } }),
        this.http.get<ApiResponse<Category[]>>(this.getCategoriesUrl),
        this.http.get<ApiResponse<Collection[]>>(this.getCollectionsUrl),
      ]),
    );
    if (products.data && categories.data && collections.data) {
      this.catalog.setData({ products: products.data.items, categories: categories.data, collections: collections.data });
      this.source.set('api');
    } else {
      console.warn('[ProductService] Catalogue API unavailable, showing the bundled sample catalogue.', products.message);
      this.catalog.setData({ products: PRODUCTS, categories: CATEGORIES, collections: COLLECTIONS });
      this.source.set('fallback');
    }
  }

  getProduct(id: number): Observable<ApiResponse<Product>> {
    return this.http.get<ApiResponse<Product>>(this.getProductUrl, { params: { product_id: id } }).pipe(tap(res => {
      if (res.data) this.catalog.upsert(res.data);
      else if (res.code === 404) this.catalog.remove(id);
    }));
  }
}
