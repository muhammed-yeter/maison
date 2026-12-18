import { ChangeDetectionStrategy, Component, inject, input, signal } from '@angular/core';
import { NonNullableFormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { AuthService } from '../../../shared/services/auth/auth.service';
import { ToastService } from '../../../shared/services/toast.service';
import { safeReturnUrl } from '../../../guards/auth.guard';
import { IconComponent } from '../../../shared/components/icon/icon.component';
import { RevealDirective } from '../../../shared/directives/reveal.directive';
import { SettingsService } from '../../../shared/services/settings/settings.service';

@Component({
  selector: 'app-sign-in',
  imports: [RevealDirective, ReactiveFormsModule, RouterLink, IconComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  styleUrls: ['../auth.scss', './sign-in.component.scss'],
  templateUrl: './sign-in.component.html',
})
export class SignInComponent {
  private readonly auth = inject(AuthService);
  protected readonly store = inject(SettingsService).settings;
  private readonly router = inject(Router);
  private readonly toast = inject(ToastService);

  readonly returnUrl = input<string>();

  protected readonly busy = signal(false);
  protected readonly tried = signal(false);
  protected readonly reveal = signal(false);
  protected readonly error = signal('');
  protected readonly form = inject(NonNullableFormBuilder).group({
    email: ['', [Validators.required, Validators.email]],
    password: ['', Validators.required],
    remember: [true],
  });

  protected show(name: 'email' | 'password'): boolean {
    const c = this.form.controls[name];
    return c.invalid && (c.touched || this.tried());
  }

  protected submit(): void {
    this.tried.set(true);
    this.error.set('');
    if (this.form.invalid || this.busy()) return;
    this.busy.set(true);
    this.auth.signIn(this.form.getRawValue()).subscribe(res => {
      this.busy.set(false);
      if (res.data) {
        this.toast.show(`Welcome back, ${res.data.user.first_name}.`);
        this.router.navigateByUrl(safeReturnUrl(this.returnUrl()));
      } else {
        this.form.controls.password.reset('');
        this.error.set(res.message ?? 'Sign-in failed. Please try again.');
      }
    });
  }
}
