import { ChangeDetectionStrategy, Component, DestroyRef, effect, inject, input, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { DatePipe } from '@angular/common';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { ContactThread } from '../../../core/models';
import { ContactService } from '../../../shared/services/inbox/contact.service';
import { NotificationService } from '../../../shared/services/inbox/notification.service';
import { LoadingComponent } from '../../../shared/components/loading/loading.component';
import { IconComponent } from '../../../shared/components/icon/icon.component';
import { RevealDirective } from '../../../shared/directives/reveal.directive';

@Component({
  selector: 'app-message-thread',
  imports: [RevealDirective, RouterLink, DatePipe, ReactiveFormsModule, LoadingComponent, IconComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  styleUrls: ['../../account/account.scss', '../inbox.scss', './message-thread.component.scss'],
  templateUrl: './message-thread.component.html',
})
export class MessageThreadComponent {
  private readonly contact = inject(ContactService);
  private readonly inbox = inject(NotificationService);
  private readonly destroyRef = inject(DestroyRef);

  readonly id = input<string>();

  protected readonly storeTeam = 'Customer care';
  protected readonly statusLabel = { open: 'Open', answered: 'Answered', closed: 'Closed' };
  protected readonly thread = signal<ContactThread | null>(null);
  protected readonly loading = signal(true);
  protected readonly error = signal('');
  protected readonly sending = signal(false);
  protected readonly sendError = signal('');
  protected readonly tried = signal(false);
  protected readonly reply = new FormControl('', { nonNullable: true, validators: [Validators.required, Validators.minLength(10), Validators.maxLength(4000)] });
  protected readonly form = new FormGroup({ reply: this.reply });

  constructor() {
    effect(() => {
      const id = Number(this.id());
      this.loading.set(true);
      this.contact.getMessage(id).pipe(takeUntilDestroyed(this.destroyRef)).subscribe(res => {
        this.loading.set(false);
        this.thread.set(res.data ?? null);
        this.error.set(res.message ?? '');
        if (res.data) this.markRepliesRead(id);
      });
    });
  }

  protected send(t: ContactThread): void {
    this.tried.set(true);
    if (this.reply.invalid || this.sending()) return;
    this.sending.set(true);
    this.sendError.set('');
    this.contact.replyMessage(t.id, this.reply.value.trim()).subscribe(res => {
      this.sending.set(false);
      if (!res.data) return this.sendError.set(res.message ?? "We couldn't send your reply. Please try again.");
      this.thread.set(res.data);
      this.reply.reset('');
      this.tried.set(false);
    });
  }

  private markRepliesRead(id: number): void {
    const link = `/account/inbox/messages/${id}`;
    this.inbox.getNotifications({ type: 'ticket_reply', unread: true, page_size: 50 }).subscribe(res => {
      for (const n of res.data?.items ?? []) if (n.link === link) this.inbox.setRead(n, true).subscribe();
    });
  }
}
