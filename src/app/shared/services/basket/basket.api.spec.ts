import { TestBed } from '@angular/core/testing';
import { firstValueFrom } from 'rxjs';
import { BasketService, lineKey } from './basket.service';
import { AuthService } from '../auth/auth.service';
import { HttpClient } from '@angular/common/http';
import { ApiResponse, CartDto } from '../../../core/models';
import { environment } from '../../../../environments/environment';
import { seedCatalog, testProviders } from '../../../testing/test-providers';

async function waitFor(done: () => boolean, ms = 8000): Promise<void> {
  const until = Date.now() + ms;
  while (!done()) {
    if (Date.now() > until) throw new Error('Timed out waiting for the mock API');
    await new Promise(r => setTimeout(r, 50));
  }
}

describe('BasketService with an account', () => {
  let cart: BasketService;
  let auth: AuthService;
  let http: HttpClient;
  let n = 0;
  const serverBag = async () => (await firstValueFrom(http.get<ApiResponse<CartDto>>(environment.get_basket_url))).data;
  const signUp = () =>
    firstValueFrom(auth.register({ first_name: 'Ada', last_name: 'Test', email: `ada${++n}@example.com`, password: 'longpassword1', newsletter: false }));

  beforeEach(() => {
    jasmine.DEFAULT_TIMEOUT_INTERVAL = 20000;
    localStorage.clear();
    sessionStorage.clear();
    TestBed.configureTestingModule({ providers: testProviders() });
    seedCatalog();
    cart = TestBed.inject(BasketService);
    auth = TestBed.inject(AuthService);
    http = TestBed.inject(HttpClient);
  });

  it('moves the guest bag into the account on sign-up', async () => {
    cart.add(4, 'White', 'M', 2);
    await signUp();
    expect(auth.isLoggedIn()).toBe(true);
    await waitFor(() => cart.items()[0]?.id !== undefined);
    const bag = await serverBag();
    expect(bag?.items).toEqual([jasmine.objectContaining({ product_id: 4, colour: 'White', size: 'M', quantity: 2 })]);
    expect(cart.count()).toBe(2);
  });

  it('saves a colour or size change on the server and combines matching lines there too', async () => {
    await signUp();
    await waitFor(() => cart.status() === 'ready');
    cart.add(1, 'Oat', 'M', 2);
    cart.add(1, 'Oat', 'L', 3);
    cart.changeVariant(lineKey({ product_id: 1, colour: 'Oat', size: 'L' }), { size: 'M' });
    expect(cart.count()).toBe(5);
    await waitFor(() => cart.items()[0]?.id !== undefined);
    expect(cart.items().length).toBe(1);
    const bag = await serverBag();
    expect(bag?.items.length).toBe(1);
    expect(bag?.items[0]).toEqual(jasmine.objectContaining({ size: 'M', quantity: 5 }));
  });

  it('goes back to an empty guest bag on sign-out', async () => {
    await signUp();
    cart.add(4, 'White', 'M');
    auth.signOut();
    expect(cart.isEmpty()).toBe(true);
  });
});
