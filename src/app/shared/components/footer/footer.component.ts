import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { FOOTER_NAV, SITE } from '../../../core/data/site';
import { AuthService } from '../../services/auth/auth.service';
import { UserService } from '../../services/user/user.service';
import { ToastService } from '../../services/toast.service';
import { RevealDirective } from '../../directives/reveal.directive';
import { SettingsService } from '../../services/settings/settings.service';

@Component({
  selector: 'app-footer',
  imports: [RevealDirective, RouterLink, FormsModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './footer.component.html',
  styleUrls: ['./footer.component.scss'],
})
export class FooterComponent {
  protected readonly site = SITE;
  protected readonly store = inject(SettingsService).settings;
  protected readonly columns = FOOTER_NAV;
  protected readonly year = new Date().getFullYear();
  protected readonly email = signal('');
  protected readonly state = signal<'idle' | 'invalid' | 'busy' | 'done'>('idle');
  protected readonly auth = inject(AuthService);
  private readonly users = inject(UserService);
  private readonly toast = inject(ToastService);

  protected subscribe(): void {
    const email = (this.email() || this.auth.user()?.email || '').trim();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return this.state.set('invalid');
    this.state.set('busy');
    this.users.subscribeNewsletter(email).subscribe(res => {
      if (res.status) {
        this.state.set('done');
      } else {
        this.state.set('idle');
        this.toast.error(res.message ?? 'That didn\'t work. Please try again.');
      }
    });
  }
}
