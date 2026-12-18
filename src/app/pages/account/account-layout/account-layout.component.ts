import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { Router, RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { AuthService } from '../../../shared/services/auth/auth.service';
import { ToastService } from '../../../shared/services/toast.service';
import { IconComponent } from '../../../shared/components/icon/icon.component';
import { RevealDirective } from '../../../shared/directives/reveal.directive';

@Component({
  selector: 'app-account-layout',
  imports: [RevealDirective, RouterLink, RouterLinkActive, RouterOutlet, IconComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './account-layout.component.html',
  styleUrls: ['./account-layout.component.scss'],
})
export class AccountLayoutComponent {
  protected readonly auth = inject(AuthService);
  private readonly router = inject(Router);
  private readonly toast = inject(ToastService);

  protected readonly links = [
    { path: '/account', label: 'Overview', exact: true },
    { path: '/account/orders', label: 'Orders', exact: false },
    { path: '/account/inbox', label: 'Inbox', exact: false },
    { path: '/account/addresses', label: 'Addresses', exact: false },
    { path: '/account/profile', label: 'Profile & preferences', exact: false },
  ];

  protected signOut(): void {
    this.auth.signOut();
    this.toast.info("You're signed out. Your bag and wishlist stay saved on your account.");
    this.router.navigateByUrl('/');
  }
}
