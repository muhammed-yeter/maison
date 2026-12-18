import { ChangeDetectionStrategy, Component, DestroyRef, computed, effect, inject, input, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { DatePipe } from '@angular/common';
import { Router, RouterLink } from '@angular/router';
import { AppNotification, ContactSummary, NotificationType } from '../../../core/models';
import { NOTIFICATION_ICON, NotificationService } from '../../../shared/services/inbox/notification.service';
import { ContactService } from '../../../shared/services/inbox/contact.service';
import { ToastService } from '../../../shared/services/toast.service';
import { LoadingComponent } from '../../../shared/components/loading/loading.component';
import { IconComponent } from '../../../shared/components/icon/icon.component';
import { RevealDirective } from '../../../shared/directives/reveal.directive';

type Tab = 'all' | 'messages' | 'orders' | 'collections';
const TABS: { id: Tab; label: string; type: NotificationType | null }[] = [
  { id: 'all', label: 'All', type: null },
  { id: 'messages', label: 'Messages', type: 'ticket_reply' },
  { id: 'orders', label: 'Orders', type: 'order_status' },
  { id: 'collections', label: 'New collections', type: 'collection_drop' },
];

@Component({
  selector: 'app-inbox-page',
  imports: [RevealDirective, RouterLink, DatePipe, LoadingComponent, IconComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  styleUrls: ['../../account/account.scss', '../inbox.scss', './inbox-page.component.scss'],
  templateUrl: './inbox-page.component.html',
})
export class InboxPageComponent {
  protected readonly inbox = inject(NotificationService);
  private readonly contact = inject(ContactService);
  private readonly toast = inject(ToastService);
  private readonly router = inject(Router);
  private readonly destroyRef = inject(DestroyRef);

  readonly tabParam = input<string>(undefined, { alias: 'tab' });

  protected readonly tabs = TABS;
  protected readonly icon = NOTIFICATION_ICON;
  protected readonly statusLabel = { open: 'Open', answered: 'Answered', closed: 'Closed' };
  protected readonly tab = computed<Tab>(() => (TABS.find(t => t.id === this.tabParam())?.id ?? 'all'));
  protected readonly unreadOnly = signal(false);

  protected readonly items = signal<AppNotification[]>([]);
  protected readonly total = signal(0);
  protected readonly page = signal(1);
  protected readonly loading = signal(true);
  protected readonly loadingMore = signal(false);
  protected readonly error = signal('');
  protected readonly convos = signal<ContactSummary[]>([]);
  protected readonly convosLoading = signal(false);
  protected readonly convosError = signal('');

  protected readonly emptyText = computed(() => {
    switch (this.tab()) {
      case 'messages': return 'When we answer one of your messages, the reply shows here.';
      case 'orders': return 'Updates on your orders show here, like when one is on its way.';
      case 'collections': return 'When a new collection arrives, you hear about it here.';
      default: return 'Replies to your messages, order updates and new collections show here.';
    }
  });

  constructor() {
    effect(() => {
      this.tab();
      this.unreadOnly();
      this.load();
    });
    effect(() => {
      if (this.tab() === 'messages') this.loadConvos();
    });
  }

  protected go(tab: Tab): void {
    this.router.navigate([], { queryParams: { tab: tab === 'all' ? null : tab }, replaceUrl: true });
  }

  protected load(): void {
    this.loading.set(true);
    this.error.set('');
    this.page.set(1);
    this.fetch(1, false);
  }

  protected more(): void {
    this.loadingMore.set(true);
    this.fetch(this.page() + 1, true);
  }

  private fetch(page: number, append: boolean): void {
    const type = TABS.find(t => t.id === this.tab())!.type;
    this.inbox.getNotifications({ type, unread: this.unreadOnly(), page, page_size: 20 })
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe(res => {
        this.loading.set(false);
        this.loadingMore.set(false);
        if (!res.data) {
          if (append) this.toast.error(res.message ?? "We couldn't load more.");
          else this.error.set(res.message ?? "We couldn't load your inbox.");
          return;
        }
        this.page.set(page);
        this.total.set(res.data.total);
        this.items.update(list => (append ? [...list, ...res.data!.items.filter(n => !list.some(x => x.id === n.id))] : res.data!.items));
      });
  }

  private loadConvos(): void {
    this.convosLoading.set(true);
    this.contact.getMessages().pipe(takeUntilDestroyed(this.destroyRef)).subscribe(res => {
      this.convosLoading.set(false);
      this.convos.set(res.data ?? []);
      this.convosError.set(res.data ? '' : res.message ?? "We couldn't load your messages.");
    });
  }

  protected open(n: AppNotification): void {
    if (!n.is_read) this.setRead(n, true);
  }

  protected toggle(n: AppNotification): void {
    this.setRead(n, !n.is_read);
  }

  private setRead(n: AppNotification, is_read: boolean): void {
    this.items.update(list => list.map(x => (x.id === n.id ? { ...x, is_read } : x)));
    this.inbox.setRead(n, is_read).subscribe(res => {
      if (res.data) return;
      this.items.update(list => list.map(x => (x.id === n.id ? { ...x, is_read: n.is_read } : x)));
      this.toast.error(res.message ?? "We couldn't update that.");
    });
  }

  protected readAll(): void {
    const type = TABS.find(t => t.id === this.tab())!.type;
    this.inbox.readAll(type).subscribe(res => {
      if (!res.data) return this.toast.error(res.message ?? "We couldn't update your inbox.");
      if (this.unreadOnly()) this.load();
      else this.items.update(list => list.map(x => ({ ...x, is_read: true })));
    });
  }

  protected remove(n: AppNotification): void {
    this.items.update(list => list.filter(x => x.id !== n.id));
    this.total.update(t => Math.max(0, t - 1));
    this.inbox.deleteNotification(n).subscribe(res => {
      if (res.status) return;
      this.toast.error(res.message ?? "We couldn't delete that.");
      this.load();
    });
  }
}
