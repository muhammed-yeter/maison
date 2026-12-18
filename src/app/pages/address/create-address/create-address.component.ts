import { ChangeDetectionStrategy, Component, ElementRef, OnInit, computed, inject, input, signal } from '@angular/core';
import { NonNullableFormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { COUNTRIES } from '../../../core/models';
import { AuthService } from '../../../shared/services/auth/auth.service';
import { AddressService } from '../../../shared/services/address/address.service';
import { ToastService } from '../../../shared/services/toast.service';
import { LoadingComponent } from '../../../shared/components/loading/loading.component';
import { IconComponent } from '../../../shared/components/icon/icon.component';
import { RevealDirective } from '../../../shared/directives/reveal.directive';

@Component({
  selector: 'app-create-address',
  imports: [RevealDirective, ReactiveFormsModule, RouterLink, LoadingComponent, IconComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './create-address.component.html',
  styleUrls: ['./create-address.component.scss'],
})
export class CreateAddressComponent implements OnInit {
  private readonly book = inject(AddressService);
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);
  private readonly toast = inject(ToastService);
  private readonly host: ElementRef<HTMLElement> = inject(ElementRef);

  readonly id = input<string>();
  protected readonly addressId = computed(() => (this.id() ? Number(this.id()) : undefined));
  protected readonly editing = computed(() => this.addressId() !== undefined);

  protected readonly countries = COUNTRIES;
  protected readonly loading = signal(false);
  protected readonly missing = signal(false);
  protected readonly busy = signal(false);
  protected readonly tried = signal(false);

  protected readonly fields: { name: Field; label: string; auto: string; error: string; wide?: boolean; optional?: boolean; type?: string; hint?: string }[] = [
    { name: 'label', label: 'Name this address', auto: 'off', error: 'Give it a short name, like Home or Studio.', wide: true, hint: 'For example Home or Studio.' },
    { name: 'first_name', label: 'First name', auto: 'given-name', error: 'Enter a first name.' },
    { name: 'last_name', label: 'Last name', auto: 'family-name', error: 'Enter a last name.' },
    { name: 'address', label: 'Street address', auto: 'street-address', error: 'Enter the street address.', wide: true },
    { name: 'city', label: 'Town or city', auto: 'address-level2', error: 'Enter a town or city.' },
    { name: 'postcode', label: 'Postcode', auto: 'postal-code', error: 'Enter a postcode of 3 to 10 letters or numbers.' },
    { name: 'phone', label: 'Phone', auto: 'tel', error: 'Use digits, spaces and + only.', optional: true, type: 'tel' },
  ];

  protected readonly form = inject(NonNullableFormBuilder).group({
    label: ['Home', Validators.required],
    first_name: [this.auth.user()?.first_name ?? '', Validators.required],
    last_name: [this.auth.user()?.last_name ?? '', Validators.required],
    address: ['', Validators.required],
    city: ['', Validators.required],
    postcode: ['', [Validators.required, Validators.pattern(/^[A-Za-z0-9 -]{3,10}$/)]],
    phone: [this.auth.user()?.phone ?? '', Validators.pattern(/^[+0-9 ()-]{7,20}$/)],
    country: ['Türkiye', Validators.required],
    is_default: [false],
  });

  ngOnInit(): void {
    const id = this.addressId();
    if (id === undefined) return;
    if (!Number.isInteger(id)) return this.missing.set(true);
    this.loading.set(true);
    this.book.getAddresses().subscribe(() => {
      this.loading.set(false);
      const a = this.book.byId(id);
      if (!a) return this.missing.set(true);
      this.form.patchValue(a);
    });
  }

  protected show(name: Field): boolean {
    const c = this.form.controls[name];
    return c.invalid && (c.touched || this.tried());
  }

  protected save(): void {
    this.tried.set(true);
    if (this.form.invalid) {
      queueMicrotask(() => this.host.nativeElement.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus());
      return;
    }
    if (this.busy()) return;
    this.busy.set(true);
    const v = this.form.getRawValue();
    this.book.saveAddress({ ...v, label: v.label.trim() }, this.addressId()).subscribe(res => {
      this.busy.set(false);
      if (res.data) {
        this.toast.show(this.editing() ? 'Address updated.' : 'Address saved.');
        this.router.navigate(['/account/addresses']);
      } else {
        this.toast.error(res.message ?? "We couldn't save the address.");
      }
    });
  }
}

type Field = 'label' | 'first_name' | 'last_name' | 'address' | 'city' | 'postcode' | 'phone';
