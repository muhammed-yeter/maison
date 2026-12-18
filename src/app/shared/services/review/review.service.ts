import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { HttpClient } from '@angular/common/http';
import { environment } from '../../../../environments/environment';
import { ApiResponse, MyReview, MyReviewState } from '../../../core/models';

@Injectable({ providedIn: 'root' })
export class ReviewService {
    getMyReviewUrl = environment.get_my_review_url;
  createReviewUrl = environment.create_review_url;

  private readonly http = inject(HttpClient);

  getMyReview(product_id: number): Observable<ApiResponse<MyReviewState>> {
    return this.http.get<ApiResponse<MyReviewState>>(this.getMyReviewUrl, { params: { product_id } });
  }

  createReview(product_id: number, review: { rating: number; title: string; body: string }): Observable<ApiResponse<MyReview>> {
    return this.http.post<ApiResponse<MyReview>>(this.createReviewUrl, { product_id, ...review });
  }
}
