import { ChangeDetectionStrategy, Component, DestroyRef, ElementRef, computed, effect, inject, signal, untracked } from '@angular/core';
import { forkJoin } from 'rxjs';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { NonNullableFormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { toSignal } from '@angular/core/rxjs-interop';
import { BasketService } from '../../shared/services/basket/basket.service';
import { OrderService } from '../../shared/services/order/order.service';
import { ProductService } from '../../shared/services/product/product.service';
import { Address, COUNTRIES, DeliveryMethod, PromoCheck } from '../../core/models';
import { AuthService } from '../../shared/services/auth/auth.service';
import { AddressService } from '../../shared/services/address/address.service';
import { ToastService } from '../../shared/services/toast.service';
import { ImgLoadDirective } from '../../shared/directives/img-load.directive';
import { SITE } from '../../core/data/site';
import { MoneyPipe } from '../../shared/pipes/money.pipe';
import { IconComponent } from '../../shared/components/icon/icon.component';
import { RevealDirective } from '../../shared/directives/reveal.directive';
import { SettingsService } from '../../shared/services/settings/settings.service';
import { StorageService } from '../../core/services/storage.service';
import { FitToBoxDirective } from '../../shared/directives/fit-to-box.directive';

@Component({
  selector: 'app-checkout',
  imports: [RevealDirective, ImgLoadDirective, ReactiveFormsModule, RouterLink, MoneyPipe, IconComponent, FitToBoxDirective],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './checkout.component.html',
  styleUrls: ['./checkout.component.scss'],
})
export class CheckoutComponent {
  protected readonly basketService = inject(BasketService);
  private readonly orders = inject(OrderService);
  private readonly router = inject(Router);
  private readonly host: ElementRef<HTMLElement> = inject(ElementRef);
  private readonly fb = inject(NonNullableFormBuilder);
  private readonly toast = inject(ToastService);
  private readonly products = inject(ProductService);
  private readonly destroyRef = inject(DestroyRef);
  protected readonly auth = inject(AuthService);
  protected readonly book = inject(AddressService);

  protected readonly site = SITE;
  private readonly settings = inject(SettingsService);
  private readonly storage = inject(StorageService);
  private static readonly PROMO_KEY = 'checkout.promo';
  protected readonly store = this.settings.settings;
  protected readonly countries = COUNTRIES;
  protected readonly submitted = signal(false);
  protected readonly busy = signal(false);
  protected readonly chosen = signal<number | 'new'>('new');
  protected readonly save_address = signal(true);

  protected readonly form = this.fb.group({
    email: ['', [Validators.required, Validators.email]],
    first_name: ['', Validators.required],
    last_name: ['', Validators.required],
    address: ['', Validators.required],
    city: ['', Validators.required],
    postcode: ['', [Validators.required, Validators.pattern(/^[A-Za-z0-9 -]{3,10}$/)]],
    country: ['Türkiye', Validators.required],
    phone: ['', Validators.pattern(/^[+0-9 ()-]{7,20}$/)],
    delivery: ['standard' as DeliveryMethod, Validators.required],
  });

  private readonly delivery = toSignal(this.form.controls.delivery.valueChanges, { initialValue: this.form.controls.delivery.value });
  protected readonly promoInput = signal('');
  protected readonly promo = signal<PromoCheck | null>(null);
  protected readonly promoError = signal('');
  protected readonly promoBusy = signal(false);
  protected readonly promoOpen = signal(false);
  protected readonly discount = computed(() => {
    const p = this.promo();
    const sub = this.basketService.subtotal();
    if (!p) return 0;
    const off = p.kind === 'percent' ? Math.round(sub * p.value) / 100 : p.value;
    return Math.min(sub, Math.round(off * 100) / 100);
  });
  private readonly afterDiscount = computed(() => Math.round((this.basketService.subtotal() - this.discount()) * 100) / 100);
  protected readonly standardCost = computed(() => this.settings.shippingFor(this.afterDiscount(), 'standard'));
  protected readonly shipping = computed(() => this.settings.shippingFor(this.afterDiscount(), this.delivery()));
  protected readonly total = computed(() => Math.round((this.afterDiscount() + this.shipping()) * 100) / 100);

  constructor() {
    effect(() => {
      const sub = this.basketService.subtotal();
      const code = untracked(() => this.promo()?.code);
      if (code) untracked(() => this.applyPromo(code, sub));
    });
    this.checkBag();
    const saved = this.storage.get<string>(CheckoutComponent.PROMO_KEY, '', 'session');
    if (saved) {
      this.promoInput.set(saved);
      this.promoOpen.set(true);
      this.applyPromo(saved);
    }
    const user = this.auth.user();
    if (user) {
      this.form.patchValue({ email: user.email, first_name: user.first_name, last_name: user.last_name, phone: user.phone });
      this.book.getAddresses().pipe(takeUntilDestroyed()).subscribe(() => {
        const def = this.book.defaultAddress();
        if (def) this.useAddress(def.id);
      });
    }
  }

  private checkBag(onFresh?: () => void): void {
    const ids = [...new Set(this.basketService.items().map(l => l.product_id))];
    if (!ids.length) return;
    const before = this.basketService.subtotal();
    const pieces = this.basketService.count();
    forkJoin(ids.map(id => this.products.getProduct(id))).pipe(takeUntilDestroyed(this.destroyRef)).subscribe(results => {
      const failed = results.some(r => !r.data && r.code !== 404);
      if (this.basketService.count() < pieces || this.basketService.unavailable().length) {
        this.toast.info('Some pieces in your bag sold out or are no longer sold. Check your bag before you order.');
        this.router.navigate(['/cart']);
        return;
      }
      if (this.basketService.subtotal() !== before) this.toast.info('Prices in your bag changed since you opened the shop. The total below is up to date.');
      if (!failed) onFresh?.();
    });
  }

  protected applyPromo(code = this.promoInput(), subtotal = this.basketService.subtotal()): void {
    const clean = code.replace(/\s+/g, '').toUpperCase();
    if (!clean) {
      this.promoError.set('Enter a promo code.');
      return;
    }
    this.promoBusy.set(true);
    this.promoError.set('');
    this.orders.checkPromoCode(clean, subtotal, this.form.controls.email.value.trim())
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe(res => {
        this.promoBusy.set(false);
        if (res.status && res.data) {
          this.promo.set(res.data);
          this.promoInput.set(res.data.code);
          this.storage.set(CheckoutComponent.PROMO_KEY, res.data.code, 'session');
        } else {
          const had = this.promo();
          this.promo.set(null);
          if (res.code && res.code >= 400 && res.code < 500) this.storage.remove(CheckoutComponent.PROMO_KEY, 'session');
          this.promoError.set(res.errors?.['promo_code'] ?? res.message ?? "We couldn't check that code. Please try again.");
          if (had) this.toast.info(`${had.code} no longer applies to your bag.`);
        }
      });
  }

  protected removePromo(): void {
    this.storage.remove(CheckoutComponent.PROMO_KEY, 'session');
    this.promo.set(null);
    this.promoInput.set('');
    this.promoError.set('');
  }

  protected useAddress(id: number): void {
    this.chosen.set(id);
    const a: Address | undefined = this.book.byId(id);
    if (!a) return;
    this.form.patchValue({
      first_name: a.first_name, last_name: a.last_name, phone: a.phone, address: a.address, city: a.city, postcode: a.postcode, country: a.country,
    });
  }

  protected readonly messages: Record<string, string> = {
    email: 'Enter an email address like name@example.com.',
    first_name: 'Enter your first name.',
    last_name: 'Enter your last name.',
    address: 'Enter your street address.',
    city: 'Enter your town or city.',
    postcode: 'Enter a postcode of 3 to 10 letters or numbers.',
    phone: 'Enter a phone number using digits, spaces and + only.',
  };

  protected showError(name: string): boolean {
    const c = this.form.get(name);
    return !!c && c.invalid && (c.touched || this.submitted());
  }

  protected placeOrder(): void {
    this.submitted.set(true);
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      queueMicrotask(() => this.host.nativeElement.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus());
      return;
    }
    if (this.busy()) return;
    const v = this.form.getRawValue();
    this.busy.set(true);
    this.orders.postPlaceOrder({
      ship_to: { email: v.email.trim(), first_name: v.first_name, last_name: v.last_name, phone: v.phone, address: v.address, city: v.city, postcode: v.postcode, country: v.country },
      delivery: v.delivery,
      save_address: this.auth.isLoggedIn() && this.chosen() === 'new' && this.save_address(),
      promo_code: this.promo()?.code,
    }).subscribe(res => {
      this.busy.set(false);
      if (res.data) {
        this.storage.remove(CheckoutComponent.PROMO_KEY, 'session');
        this.router.navigate(['/checkout/confirmation']);
        return;
      }
      if (res.errors?.['promo_code']) {
        this.promo.set(null);
        this.storage.remove(CheckoutComponent.PROMO_KEY, 'session');
        this.promoOpen.set(true);
        this.promoError.set(res.errors['promo_code']);
        this.toast.error(`${res.errors['promo_code']} Your order wasn't placed; the total now has no discount.`);
        return;
      }
      this.toast.error(res.message ?? "We couldn't place your order. Please try again.");
      if (res.code === 409 || res.code === 404) this.checkBag();
    });
  }
}
