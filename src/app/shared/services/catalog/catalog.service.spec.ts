import { TestBed } from '@angular/core/testing';
import { CatalogService } from './catalog.service';
import { seedCatalog } from '../../../testing/test-providers';

describe('CatalogService', () => {
  let catalog: CatalogService;
  beforeEach(() => (catalog = seedCatalog()));

  it('has a unique id for every product', () => {
    const ids = new Set(catalog.products.map(p => p.id));
    expect(ids.size).toBe(catalog.products.length);
  });

  it('works out discounted prices', () => {
    for (const p of catalog.products) {
      if (p.discount_type === 'price') expect(p.final_price).toBe(p.price - (p.discount_amount ?? 0));
      else if (p.discount_type === 'percentage') expect(p.final_price).toBe(Math.round((p.price - p.price * (p.discount_amount ?? 0) / 100) * 100) / 100);
      else expect(p.final_price).toBe(p.price);
    }
  });

  it('gives every image alt text and its size', () => {
    for (const p of catalog.products) {
      for (const img of p.images) {
        expect(img.alt.length).toBeGreaterThan(10);
        expect(img.width).toBeGreaterThan(0);
        expect(img.height).toBeGreaterThan(0);
      }
    }
  });

  it('filters by category, gender, sale and size together', () => {
    const res = catalog.search({ category: 4, gender: 'women', sale: true });
    expect(res.length).toBeGreaterThan(0);
    expect(res.every(p => p.category_id === 4 && p.gender !== 'men' && !!p.discount_type)).toBe(true);
    const inM = catalog.search({ size: 'M' });
    expect(inM.every(p => p.sizes.includes('M') && !p.sold_out.includes('M'))).toBe(true);
  });

  it('shows unisex pieces to both women and men', () => {
    expect(catalog.search({ gender: 'men' }).some(p => p.gender === 'unisex')).toBe(true);
    expect(catalog.search({ gender: 'women' }).some(p => p.gender === 'unisex')).toBe(true);
  });

  it('searches by words in any order', () => {
    expect(catalog.search({ q: 'coat camel' }).map(p => p.id)).toEqual([16]);
  });

  it('sorts by price', () => {
    const prices = catalog.search({ sort: 'price-asc' }).map(p => p.final_price);
    expect(prices).toEqual([...prices].sort((a, b) => a - b));
  });

  it('only lists collection products that exist', () => {
    for (const c of catalog.collections) {
      expect(catalog.byIds(c.product_ids).length).toBe(c.product_ids.length);
    }
  });

  it('filters by price range', () => {
    const list = catalog.search({ price: '50-100' });
    expect(list.length).toBeGreaterThan(0);
    expect(list.every(p => p.final_price >= 50 && p.final_price < 100)).toBe(true);
  });

  it('finds a piece by a second colour, and checks sizes in that colour', () => {
    expect(catalog.search({ colour: 'Charcoal' }).map(p => p.id)).toContain(1);
    expect(catalog.search({ colour: 'Black', size: 'S' }).map(p => p.id)).not.toContain(14);
  });
});
