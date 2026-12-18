import { Injectable, computed, signal } from '@angular/core';
import { CatalogData, Category, Collection, Gender, PLACEHOLDER_IMAGE, Product, colourways, isDiscounted } from '../../../core/models';

export type SortKey = 'featured' | 'new' | 'price-asc' | 'price-desc' | 'rating';

export interface CatalogQuery {
  category?: number | null;
  gender?: Gender | null;
  q?: string | null;
  sale?: boolean;
  size?: string | null;
  price?: string | null;
  colour?: string | null;
  sort?: SortKey;
}

export interface PriceRange { key: string; label: string; min: number; max: number }

export const PRICE_RANGES: PriceRange[] = [
  { key: '0-50', label: 'Under $50', min: 0, max: 50 },
  { key: '50-100', label: '$50 to $100', min: 50, max: 100 },
  { key: '100-200', label: '$100 to $200', min: 100, max: 200 },
  { key: '200-up', label: '$200 and over', min: 200, max: Infinity },
];

export const SORT_OPTIONS: { value: SortKey; label: string }[] = [
  { value: 'featured', label: 'Featured' },
  { value: 'new', label: 'Newest' },
  { value: 'price-asc', label: 'Price: low to high' },
  { value: 'price-desc', label: 'Price: high to low' },
  { value: 'rating', label: 'Top rated' },
];

function withPicture(p: Product): Product {
  return p.images?.length ? p : { ...p, images: [{ src: PLACEHOLDER_IMAGE, alt: '', width: 900, height: 1200 }] };
}

@Injectable({ providedIn: 'root' })
export class CatalogService {
  private readonly data = signal<CatalogData>({ products: [], categories: [], collections: [] });
  private readonly index = computed(() => new Map(this.data().products.map(p => [p.id, p])));

  get products(): Product[] { return this.data().products; }
  get categories(): Category[] { return this.data().categories; }
  get collections(): Collection[] { return this.data().collections; }

  setData(data: CatalogData): void {
    this.data.set({ ...data, products: data.products.map(withPicture) });
  }

  upsert(product: Product): void {
    product = withPicture(product);
    this.data.update(d => ({
      ...d,
      products: d.products.some(p => p.id === product.id) ? d.products.map(p => (p.id === product.id ? product : p)) : [...d.products, product],
    }));
  }

  remove(id: number): void {
    this.data.update(d => ({ ...d, products: d.products.filter(p => p.id !== id) }));
  }

  byId(id: number): Product | undefined {
    return this.index().get(id);
  }

  categoryById(id: number | string | null | undefined): Category | undefined {
    const n = Number(id);
    return id == null || id === '' ? undefined : this.categories.find(c => c.id === n);
  }

  collectionById(id: number | string | null | undefined): Collection | undefined {
    const n = Number(id);
    return id == null || id === '' ? undefined : this.collections.find(c => c.id === n);
  }

  byIds(ids: number[]): Product[] {
    return ids.map(id => this.byId(id)).filter((p): p is Product => !!p);
  }

  allSizes(): string[] {
    const order = ['XS', 'S', 'M', 'L', 'XL', '26', '28', '30', '32', '34', 'One size'];
    const set = new Set(this.products.flatMap(p => p.sizes));
    return order.filter(s => set.has(s));
  }

  allColours(): { name: string; hex: string }[] {
    const seen = new Map<string, string>();
    for (const p of this.products) for (const c of colourways(p)) if (!seen.has(c.name)) seen.set(c.name, c.hex);
    return [...seen].map(([name, hex]) => ({ name, hex }));
  }

  search(query: CatalogQuery): Product[] {
    const q = (query.q ?? '').trim().toLowerCase();
    const range = PRICE_RANGES.find(r => r.key === query.price);
    let list = this.products.filter(p => {
      if (query.category && p.category_id !== query.category) return false;
      if (query.gender && p.gender !== query.gender && p.gender !== 'unisex') return false;
      if (query.sale && !isDiscounted(p)) return false;
      const ways = colourways(p).filter(c => !query.colour || c.name === query.colour);
      if (!ways.length) return false;
      if (query.size && !(p.sizes.includes(query.size) && ways.some(c => !c.sold_out.includes(query.size!)))) return false;
      if (range && (p.final_price < range.min || p.final_price >= range.max)) return false;
      if (q) {
        const hay = `${p.name} ${this.categoryById(p.category_id)?.name ?? ''} ${colourways(p).map(c => c.name).join(' ')} ${p.description}`.toLowerCase();
        if (!q.split(/\s+/).every(word => hay.includes(word))) return false;
      }
      return true;
    });
    switch (query.sort ?? 'featured') {
      case 'new': list = [...list].sort((a, b) => Number(!!b.is_new) - Number(!!a.is_new) || b.id - a.id); break;
      case 'price-asc': list = [...list].sort((a, b) => a.final_price - b.final_price); break;
      case 'price-desc': list = [...list].sort((a, b) => b.final_price - a.final_price); break;
      case 'rating': list = [...list].sort((a, b) => b.rating - a.rating); break;
    }
    return list;
  }

  related(product: Product, count = 4): Product[] {
    const same = this.products.filter(p => p.id !== product.id && p.category_id === product.category_id);
    const shared = this.products.filter(p => p.id !== product.id && p.category_id !== product.category_id && p.collections.some(c => product.collections.includes(c)));
    return [...same, ...shared].slice(0, count);
  }
}
