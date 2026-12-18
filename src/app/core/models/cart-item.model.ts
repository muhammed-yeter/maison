import { Product, ProductImage } from './product.model';

export interface CartLine {
  id?: number;
  product_id: number;
  colour: string;
  size: string;
  quantity: number;
}

export interface CartLineView extends CartLine {
  key: string;
  product: Product;
  colourHex: string;
  image: ProductImage;
  base_price: number;
  unit_price: number;
  line_total: number;
  available: boolean;
}

export interface CartItemInput {
  product_id: number;
  colour: string;
  size: string;
  quantity: number;
}

export interface CartItemPatch {
  colour?: string;
  size?: string;
  quantity?: number;
}

export interface CartItemDto extends CartItemInput {
  cart_item_id: number;
  base_price: number;
  unit_price: number;
  line_total: number;
  available: boolean;
}

export interface CartDto {
  items: CartItemDto[];
  item_count: number;
  subtotal: number;
}

export interface WishlistItemDto {
  product_id: number;
  added_at: string;
}

export interface WishlistDto {
  items: WishlistItemDto[];
}
