import { ProductImage } from './product.model';

export interface Category {
  id: number;
  name: string;
  blurb: string;
}

export interface Collection {
  id: number;
  name: string;
  kicker: string;
  intro: string;
  story: string[];
  hero: ProductImage;
  product_ids: number[];
}
