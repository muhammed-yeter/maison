import { ChangeDetectionStrategy, Component, effect, inject, signal } from '@angular/core';
import { NonNullableFormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { SITE } from '../../core/data/site';
import { AuthService } from '../../shared/services/auth/auth.service';
import { ContactService } from '../../shared/services/inbox/contact.service';
import { RevealDirective } from '../../shared/directives/reveal.directive';

@Component({
  selector: 'app-contact',
  imports: [RevealDirective, ReactiveFormsModule, RouterLink],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './contact.component.html',
  styleUrls: ['./contact.component.scss'],
})
export class ContactComponent {
  protected readonly site = SITE;
  protected readonly auth = inject(AuthService);
  private readonly contact = inject(ContactService);
  protected readonly topics = ['An order', 'Returns and exchanges', 'Sizing advice', 'Something else'];
  protected readonly tried = signal(false);
  protected readonly sending = signal(false);
  protected readonly error = signal('');
  protected readonly sent = signal<{ id: number; in_inbox: boolean } | null>(null);
  protected readonly form = inject(NonNullableFormBuilder).group({
    name: ['', [Validators.required, Validators.maxLength(120)]],
    email: ['', [Validators.required, Validators.email]],
    topic: ['An order'],
    subject: [''],
    message: ['', [Validators.required, Validators.minLength(10), Validators.maxLength(4000)]],
  });

  constructor() {
    effect(() => {
      const user = this.auth.user();
      if (!user) return;
      const c = this.form.controls;
      if (!c.name.value) c.name.setValue(`${user.first_name} ${user.last_name}`.trim());
      c.email.setValue(user.email);
    });
  }

  protected bad(name: string): boolean {
    const c = this.form.get(name);
    return !!c && c.invalid && (c.touched || this.tried());
  }

  protected submit(): void {
    this.tried.set(true);
    if (this.form.invalid || this.sending()) return;
    const v = this.form.getRawValue();
    const extra = v.subject.trim();
    this.sending.set(true);
    this.error.set('');
    this.contact
      .createMessage({ name: v.name.trim(), email: v.email.trim(), subject: extra ? `${v.topic}: ${extra}` : v.topic, message: v.message.trim() })
      .subscribe(res => {
        this.sending.set(false);
        if (res.data) this.sent.set(res.data);
        else this.error.set(res.message ?? "We couldn't send your message. Please try again.");
      });
  }

  protected again(): void {
    this.sent.set(null);
    this.tried.set(false);
    this.form.controls.message.reset('');
    this.form.controls.subject.reset('');
  }
}
