import { Category, Collection } from './category.model';
import { Product } from './product.model';

export interface ProductComponent {
  items: Product[];
  total: number;
  page: number;
  page_size: number;
}

export interface CatalogData {
  products: Product[];
  categories: Category[];
  collections: Collection[];
}
