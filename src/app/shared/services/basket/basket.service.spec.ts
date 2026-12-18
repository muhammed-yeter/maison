import { TestBed } from '@angular/core/testing';
import { BasketService, MAX_QTY, lineKey } from './basket.service';
import { seedCatalog, testProviders } from '../../../testing/test-providers';

describe('BasketService', () => {
  let cart: BasketService;

  beforeEach(() => {
    localStorage.clear();
    sessionStorage.clear();
    TestBed.configureTestingModule({ providers: testProviders() });
    seedCatalog();
    cart = TestBed.inject(BasketService);
  });

  it('keeps the same product in two sizes as two lines', () => {
    cart.add(1, 'Oat', 'S');
    cart.add(1, 'Oat', 'M');
    expect(cart.items().length).toBe(2);
    expect(cart.count()).toBe(2);
  });

  it('keeps the same size in two colours as two lines', () => {
    cart.add(1, 'Oat', 'M');
    cart.add(1, 'Charcoal', 'M');
    expect(cart.items().map(l => l.colour)).toEqual(['Oat', 'Charcoal']);
  });

  it('adds to the quantity when the same colour and size is added again', () => {
    cart.add(4, 'White', 'M');
    const res = cart.add(4, 'White', 'M', 2);
    expect(res).toEqual({ ok: true, quantity: 3, added: 2 });
    expect(cart.items().length).toBe(1);
  });

  it('undoes one add: lowers the line, or removes it when the add created it', () => {
    cart.add(4, 'White', 'M');
    const more = cart.add(4, 'White', 'M', 2);
    if (more.ok) cart.undoAdd(4, 'White', 'M', more.added);
    expect(cart.count()).toBe(1);
    const fresh = cart.add(1, 'Oat', 'S');
    if (fresh.ok) cart.undoAdd(1, 'Oat', 'S', fresh.added);
    expect(cart.items().map(l => l.product_id)).toEqual([4]);
  });

  it('removes only the chosen line and can put it back', () => {
    cart.add(1, 'Oat', 'S');
    cart.add(1, 'Oat', 'M');
    const removed = cart.remove(lineKey({ product_id: 1, colour: 'Oat', size: 'S' }))!;
    expect(cart.items().map(l => l.size)).toEqual(['M']);
    cart.restore(removed);
    expect(cart.count()).toBe(2);
  });

  it('shows line totals and a correct subtotal', () => {
    cart.add(4, 'White', 'M', 3);
    cart.add(6, 'Black', 'S');
    expect(cart.items().find(l => l.product_id === 4)!.line_total).toBe(96);
    expect(cart.subtotal()).toBe(295);
  });

  it('refuses sold-out sizes, missing colours and unknown products, and says why', () => {
    expect(cart.add(1, 'Oat', 'XS')).toEqual({ ok: false, reason: 'sold-out' });
    expect(cart.add(1, 'Charcoal', 'XL')).toEqual({ ok: false, reason: 'sold-out' });
    expect(cart.add(1, 'Oat', 'XXL')).toEqual({ ok: false, reason: 'size' });
    expect(cart.add(1, 'Purple', 'M')).toEqual({ ok: false, reason: 'colour' });
    expect(cart.add(999, 'Black', 'M')).toEqual({ ok: false, reason: 'unknown' });
    expect(cart.isEmpty()).toBe(true);
  });

  it('caps the quantity and removes a line set to zero', () => {
    cart.add(4, 'White', 'M');
    const key = cart.items()[0].key;
    cart.setQuantity(key, 50);
    expect(cart.items()[0].quantity).toBe(MAX_QTY);
    expect(cart.add(4, 'White', 'M')).toEqual({ ok: false, reason: 'max' });
    cart.setQuantity(key, 0);
    expect(cart.isEmpty()).toBe(true);
  });

  it('works out how far the bag is from free delivery', () => {
    cart.add(4, 'White', 'M');
    expect(cart.freeShippingGap()).toBe(118);
    cart.add(14, 'Sand', 'M');
    expect(cart.freeShippingGap()).toBe(0);
  });

  it('restores a saved bag and ignores broken entries', () => {
    cart.add(4, 'White', 'M', 2);
    const key = Object.keys(localStorage).find(k => k.endsWith('cart.v3.guest'))!;
    const saved = JSON.parse(localStorage.getItem(key)!);
    localStorage.setItem(key, JSON.stringify([...saved, { nope: true }, 'x']));
    TestBed.resetTestingModule();
    TestBed.configureTestingModule({ providers: testProviders() });
    seedCatalog();
    expect(TestBed.inject(BasketService).count()).toBe(2);
  });

  it('changes the size of a line in place', () => {
    cart.add(4, 'White', 'M', 2);
    cart.add(1, 'Oat', 'S');
    const res = cart.changeVariant(lineKey({ product_id: 4, colour: 'White', size: 'M' }), { size: 'L' });
    expect(res).toEqual({ ok: true, merged: false, quantity: 2, capped: false });
    expect(cart.items().map(l => `${l.product_id}:${l.size}`)).toEqual(['4:L', '1:S']);
  });

  it('combines two lines when one is switched to the other\'s colour and size', () => {
    cart.add(1, 'Oat', 'M', 2);
    cart.add(1, 'Oat', 'L', 3);
    const res = cart.changeVariant(lineKey({ product_id: 1, colour: 'Oat', size: 'L' }), { size: 'M' });
    expect(res).toEqual({ ok: true, merged: true, quantity: 5, capped: false });
    expect(cart.items().length).toBe(1);
    expect(cart.items()[0]).toEqual(jasmine.objectContaining({ size: 'M', quantity: 5 }));
  });

  it('keeps a combined line within the quantity limit', () => {
    cart.add(1, 'Oat', 'M', 7);
    cart.add(1, 'Oat', 'L', 6);
    const res = cart.changeVariant(lineKey({ product_id: 1, colour: 'Oat', size: 'L' }), { size: 'M' });
    expect(res).toEqual({ ok: true, merged: true, quantity: MAX_QTY, capped: true });
    expect(cart.count()).toBe(MAX_QTY);
  });

  it('refuses a colour and size that has sold out, and leaves the line as it was', () => {
    cart.add(1, 'Oat', 'M');
    const key = cart.items()[0].key;
    expect(cart.changeVariant(key, { colour: 'Charcoal', size: 'XL' })).toEqual({ ok: false, reason: 'sold-out' });
    expect(cart.items()[0].key).toBe(key);
  });

  it('prices a line by its colour when that colour costs more', () => {
    cart.add(14, 'Sand', 'M');
    expect(cart.subtotal()).toBe(260);
    cart.changeVariant(cart.items()[0].key, { colour: 'Black' });
    expect(cart.items()[0].unit_price).toBe(275);
    expect(cart.subtotal()).toBe(275);
  });
});
