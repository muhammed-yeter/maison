import { ChangeDetectionStrategy, Component, OnInit, inject, input, signal } from '@angular/core';
import { NonNullableFormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { AuthService } from '../../../shared/services/auth/auth.service';
import { ToastService } from '../../../shared/services/toast.service';
import { safeReturnUrl } from '../../../guards/auth.guard';
import { IconComponent } from '../../../shared/components/icon/icon.component';
import { RevealDirective } from '../../../shared/directives/reveal.directive';
import { SettingsService } from '../../../shared/services/settings/settings.service';

type Field = 'first_name' | 'last_name' | 'email' | 'password';

@Component({
  selector: 'app-sign-up',
  imports: [RevealDirective, ReactiveFormsModule, RouterLink, IconComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  styleUrls: ['../auth.scss', './sign-up.component.scss'],
  templateUrl: './sign-up.component.html',
})
export class SignUpComponent implements OnInit {
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);
  private readonly toast = inject(ToastService);
  private readonly store = inject(SettingsService);

  readonly returnUrl = input<string>();
  readonly email = input<string>();

  protected readonly busy = signal(false);
  protected readonly tried = signal(false);
  protected readonly reveal = signal(false);
  protected readonly error = signal('');
  protected readonly form = inject(NonNullableFormBuilder).group({
    first_name: ['', Validators.required],
    last_name: ['', Validators.required],
    email: ['', [Validators.required, Validators.email]],
    password: ['', [Validators.required, Validators.minLength(8)]],
    newsletter: [false],
  });

  ngOnInit(): void {
    if (this.email()) this.form.controls.email.setValue(this.email()!);
  }

  protected show(name: Field): boolean {
    const c = this.form.controls[name];
    return c.invalid && (c.touched || this.tried());
  }

  protected submit(): void {
    this.tried.set(true);
    this.error.set('');
    if (this.form.invalid || this.busy()) return;
    this.busy.set(true);
    this.auth.register(this.form.getRawValue()).subscribe(res => {
      this.busy.set(false);
      if (res.data) {
        this.toast.show(`Welcome to ${this.store.settings().store_name}, ${res.data.user.first_name}.`);
        this.router.navigateByUrl(safeReturnUrl(this.returnUrl()));
      } else {
        this.error.set(res.message ?? "We couldn't create your account. Please try again.");
      }
    });
  }
}
