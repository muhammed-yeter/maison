import { TestBed } from '@angular/core/testing';
import { Router, provideRouter, withComponentInputBinding } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { routes } from './app.routes';
import { BasketService } from './shared/services/basket/basket.service';
import { seedCatalog, testProviders } from './testing/test-providers';

describe('Routes', () => {
  beforeEach(() => {
    localStorage.clear();
    TestBed.configureTestingModule({ providers: [provideRouter(routes, withComponentInputBinding()), ...testProviders()] });
    seedCatalog();
  });

  const pages: [string, string][] = [
    ['/', 'The Quiet Season'],
    ['/shop', 'All clothing'],
    ['/shop/knitwear', 'Knitwear'],
    ['/shop?sale=true', 'Sale'],
    ['/shop?q=trench', 'Results for'],
    ['/product/6/tailored-black-blazer', 'Tailored Black Blazer'],
    ['/collections', 'Collections'],
    ['/collections/soft-tailoring', 'Soft Tailoring'],
    ['/cart', 'Your bag'],
    ['/auth/sign-in', 'Sign in'],
    ['/auth/sign-up', 'Create an account'],
    ['/wishlist', 'Wishlist'],
    ['/size-guide', 'Size guide'],
    ['/contact', 'Contact us'],
    ['/about', 'Clothes made to be kept'],
    ['/delivery-returns', 'Delivery & returns'],
    ['/faq', 'Frequently asked questions'],
    ['/privacy', 'Privacy policy'],
    ['/terms', 'Terms of sale'],
    ['/no-such-page', "This page doesn't exist"],
    ['/product/999', "We couldn't find that piece"],
  ];

  for (const [url, heading] of pages) {
    it(`renders ${url}`, async () => {
      const harness = await RouterTestingHarness.create();
      await harness.navigateByUrl(url);
      harness.detectChanges();
      expect((harness.routeNativeElement as HTMLElement).querySelector('h1')?.textContent).toContain(heading);
    });
  }

  it('redirects old product links', async () => {
    const harness = await RouterTestingHarness.create();
    await harness.navigateByUrl('/product/id/4');
    expect(TestBed.inject(Router).url).toBe('/product/4');
  });

  it('sends an empty bag from checkout back to the bag page', async () => {
    const harness = await RouterTestingHarness.create();
    await harness.navigateByUrl('/checkout');
    expect(TestBed.inject(Router).url).toBe('/cart');
  });

  it('opens checkout when the bag has something in it', async () => {
    TestBed.inject(BasketService).add(4, 'White', 'M');
    const harness = await RouterTestingHarness.create();
    await harness.navigateByUrl('/checkout');
    expect(TestBed.inject(Router).url).toBe('/checkout');
  });

  it('sends a signed-out visitor from the account to sign in and back', async () => {
    const harness = await RouterTestingHarness.create();
    await harness.navigateByUrl('/account/orders');
    expect(TestBed.inject(Router).url).toBe('/auth/sign-in?returnUrl=%2Faccount%2Forders');
  });

  it('keeps the confirmation page closed until an order is placed', async () => {
    const harness = await RouterTestingHarness.create();
    await harness.navigateByUrl('/checkout/confirmation');
    expect(TestBed.inject(Router).url).toBe('/');
  });
});
