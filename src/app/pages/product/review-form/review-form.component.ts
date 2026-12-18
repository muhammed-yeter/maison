import { ChangeDetectionStrategy, Component, effect, inject, input, signal } from '@angular/core';
import { DatePipe } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { AuthService } from '../../../shared/services/auth/auth.service';
import { ReviewService } from '../../../shared/services/review/review.service';
import { MyReviewState } from '../../../core/models';
import { RatingComponent } from '../../../shared/components/rating/rating.component';

@Component({
  selector: 'app-review-form',
  imports: [FormsModule, RouterLink, DatePipe, RatingComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './review-form.component.html',
  styleUrls: ['./review-form.component.scss'],
})
export class ReviewFormComponent {
  readonly product_id = input.required<number>();
  readonly returnUrl = input('/');

  protected readonly auth = inject(AuthService);
  private readonly reviews = inject(ReviewService);

  protected readonly stars = [1, 2, 3, 4, 5];
  protected readonly state = signal<MyReviewState | null>(null);
  protected readonly open = signal(false);
  protected readonly rating = signal(0);
  protected title = '';
  protected body = '';
  protected readonly sending = signal(false);
  protected readonly errors = signal<Record<string, string>>({});
  protected readonly message = signal('');

  constructor() {
    effect(() => {
      const id = this.product_id();
      const signedIn = this.auth.isLoggedIn();
      this.state.set(null);
      this.open.set(false);
      if (!signedIn) return;
      this.reviews.getMyReview(id).subscribe(res => {
        if (res.status && res.data && this.product_id() === id) this.state.set(res.data);
      });
    });
  }

  protected send(): void {
    const errors: Record<string, string> = {};
    if (!this.rating()) errors['rating'] = 'Choose from 1 to 5 stars.';
    if (!this.title.trim()) errors['title'] = 'Give your review a title.';
    if (this.body.trim().length < 10) errors['body'] = 'Write at least 10 characters.';
    this.errors.set(errors);
    this.message.set('');
    if (Object.keys(errors).length) return;
    const id = this.product_id();
    this.sending.set(true);
    this.reviews.createReview(id, { rating: this.rating(), title: this.title.trim(), body: this.body.trim() }).subscribe(res => {
      this.sending.set(false);
      if (res.status && res.data) {
        this.state.set({ can_review: false, reason: '', review: res.data });
        this.open.set(false);
      } else {
        this.errors.set(res.errors ?? {});
        this.message.set(res.errors ? '' : res.message ?? "We couldn't send your review. Please try again.");
      }
    });
  }
}
