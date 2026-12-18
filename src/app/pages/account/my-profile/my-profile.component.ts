import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { NonNullableFormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { AuthService } from '../../../shared/services/auth/auth.service';
import { UserService } from '../../../shared/services/user/user.service';
import { ToastService } from '../../../shared/services/toast.service';
import { RevealDirective } from '../../../shared/directives/reveal.directive';

const LETTER_SIZES = ['XS', 'S', 'M', 'L', 'XL'];
const WAIST_SIZES = ['26', '28', '30', '32', '34'];

@Component({
  selector: 'app-my-profile',
  imports: [RevealDirective, ReactiveFormsModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  styleUrls: ['../account.scss', './my-profile.component.scss'],
  templateUrl: './my-profile.component.html',
})
export class MyProfileComponent {
  protected readonly auth = inject(AuthService);
  private readonly users = inject(UserService);
  private readonly toast = inject(ToastService);
  private readonly fb = inject(NonNullableFormBuilder);

  protected readonly letterSizes = LETTER_SIZES;
  protected readonly waistSizes = WAIST_SIZES;
  protected readonly busy = signal<'details' | 'prefs' | null>(null);
  protected readonly detailsTried = signal(false);

  private readonly user = this.auth.user();
  protected readonly details = this.fb.group({
    first_name: [this.user?.first_name ?? '', Validators.required],
    last_name: [this.user?.last_name ?? '', Validators.required],
    phone: [this.user?.phone ?? '', Validators.pattern(/^[+0-9 ()-]{7,20}$/)],
  });
  protected readonly prefs = this.fb.group({
    letter: [this.user?.preferences.sizes.letter ?? ''],
    waist: [this.user?.preferences.sizes.waist ?? ''],
    newsletter: [this.user?.preferences.newsletter ?? false],
  });

  protected saveDetails(): void {
    this.detailsTried.set(true);
    if (this.details.invalid || this.busy()) return;
    this.busy.set('details');
    const v = this.details.getRawValue();
    this.users.updateProfile({ first_name: v.first_name.trim(), last_name: v.last_name.trim(), phone: v.phone.trim() }).subscribe(res => {
      this.busy.set(null);
      if (res.data) this.toast.show('Your details are saved.');
      else this.toast.error(res.message ?? "We couldn't save your details.");
    });
  }

  protected savePrefs(): void {
    if (this.busy()) return;
    this.busy.set('prefs');
    const v = this.prefs.getRawValue();
    this.users.updatePreferences({ newsletter: v.newsletter, sizes: { letter: v.letter || undefined, waist: v.waist || undefined } }).subscribe(res => {
      this.busy.set(null);
      if (res.data) this.toast.show('Your preferences are saved.');
      else this.toast.error(res.message ?? "We couldn't save your preferences.");
    });
  }
}
