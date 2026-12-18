export type Gender = 'women' | 'men' | 'unisex';
export type DiscountType = 'price' | 'percentage';

export const PLACEHOLDER_IMAGE = 'images/placeholder.svg';

export interface ProductImage {
  src: string;
  alt: string;
  width: number;
  height: number;
  fit_to_box?: boolean;
}

export interface Review {
  author: string;
  rating: number;
  title: string;
  body: string;
  date: string;
}

export interface ColourVariant {
  name: string;
  hex: string;
  sold_out: string[];
  price?: number;
  final_price?: number;
  images?: ProductImage[];
  few_left?: Record<string, number>;
}

export interface Product {
  id: number;
  name: string;
  category_id: number;
  gender: Gender;
  price: number;
  discount_type: DiscountType | null;
  discount_amount: number | null;
  final_price: number;
  colour: { name: string; hex: string };
  sizes: string[];
  sold_out: string[];
  few_left?: Record<string, number>;
  variants?: ColourVariant[];
  images: ProductImage[];
  description: string;
  details: string[];
  care: string;
  is_new?: boolean;
  collections: number[];
  rating: number;
  reviews: Review[];
}

export function colourways(p: Product): ColourVariant[] {
  return [{ name: p.colour.name, hex: p.colour.hex, sold_out: p.sold_out, images: p.images, few_left: p.few_left ?? {} }, ...(p.variants ?? [])];
}

export function colourImages(p: Product, colour: string | null | undefined): ProductImage[] {
  const own = colourway(p, colour)?.images;
  return own?.length ? own : p.images;
}

export function colourway(p: Product, name: string | null | undefined): ColourVariant | undefined {
  return colourways(p).find(c => c.name === name);
}

export function discountedPrice(base: number, type: DiscountType | null, amount: number | null): number {
  if (type === 'price' && amount != null) return Math.round((base - amount) * 100) / 100;
  if (type === 'percentage' && amount != null) return Math.round((base - (base * amount) / 100) * 100 + Number.EPSILON) / 100;
  return base;
}

export function isDiscounted(p: Product): boolean {
  return p.discount_type != null && p.discount_amount != null;
}

export function base_price(p: Product, colour: string | null | undefined): number {
  return colourway(p, colour)?.price ?? p.price;
}

export function unit_price(p: Product, colour: string | null | undefined): number {
  const way = colourway(p, colour);
  if (way?.price == null) return p.final_price ?? discountedPrice(p.price, p.discount_type, p.discount_amount);
  return way.final_price ?? discountedPrice(way.price, p.discount_type, p.discount_amount);
}

export function withFinalPrices<T extends Omit<Product, 'final_price' | 'discount_type' | 'discount_amount'> & Partial<Product>>(p: T): Product {
  const type = p.discount_type ?? null;
  const amount = p.discount_amount ?? null;
  return {
    ...p,
    discount_type: type,
    discount_amount: amount,
    final_price: discountedPrice(p.price, type, amount),
    ...(p.variants ? { variants: p.variants.map(v => (v.price == null ? v : { ...v, final_price: discountedPrice(v.price, type, amount) })) } : {}),
  } as Product;
}

export function inStock(p: Product, colour: string, size: string): boolean {
  const way = colourway(p, colour);
  return !!way && p.sizes.includes(size) && !way.sold_out.includes(size);
}
