import { ChangeDetectionStrategy, Component, ElementRef, inject, signal } from '@angular/core';
import { DatePipe } from '@angular/common';
import { NavigationEnd, Router, RouterLink } from '@angular/router';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { filter } from 'rxjs';
import { AppNotification } from '../../../core/models';
import { AuthService } from '../../services/auth/auth.service';
import { NOTIFICATION_ICON, NotificationService } from '../../services/inbox/notification.service';
import { IconComponent } from '../icon/icon.component';
import { ToastService } from '../../services/toast.service';

@Component({
  selector: 'app-inbox-menu',
  imports: [RouterLink, DatePipe, IconComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    '(document:click)': 'outside($event)',
    '(document:keydown.escape)': 'close(true)',
  },
  templateUrl: './inbox-menu.component.html',
  styleUrls: ['./inbox-menu.component.scss'],
})
export class InboxMenuComponent {
  protected readonly auth = inject(AuthService);
  protected readonly inbox = inject(NotificationService);
  private readonly host = inject(ElementRef<HTMLElement>);
  private readonly toast = inject(ToastService);
  protected readonly icon = NOTIFICATION_ICON;
  protected readonly open = signal(false);

  constructor() {
    inject(Router).events.pipe(filter(e => e instanceof NavigationEnd), takeUntilDestroyed()).subscribe(() => this.open.set(false));
  }

  protected toggle(): void {
    const next = !this.open();
    this.open.set(next);
    if (next) {
      this.inbox.loadLatest();
      this.inbox.getUnreadCount();
    }
  }

  protected close(focus = false): void {
    if (!this.open()) return;
    this.open.set(false);
    if (focus) (this.host.nativeElement as HTMLElement).querySelector<HTMLElement>('.icon-btn')?.focus();
  }

  protected outside(e: Event): void {
    if (this.open() && !(this.host.nativeElement as HTMLElement).contains(e.target as Node)) this.open.set(false);
  }

  protected openItem(n: AppNotification): void {
    if (!n.is_read) this.inbox.setRead(n, true).subscribe();
    this.open.set(false);
  }

  protected toggleRead(n: AppNotification): void {
    this.inbox.setRead(n, !n.is_read).subscribe(res => {
      if (!res.data) this.toast.error(res.message ?? "We couldn't update that.");
    });
  }

  protected readAll(): void {
    this.inbox.readAll().subscribe(res => {
      if (!res.data) this.toast.error(res.message ?? "We couldn't update your inbox.");
    });
  }
}
