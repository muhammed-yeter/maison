import { Injectable, inject } from '@angular/core';
import { Observable, of, tap } from 'rxjs';
import { HttpClient } from '@angular/common/http';
import { environment } from '../../../../environments/environment';
import { ApiResponse, Preferences, ProfileUpdate, User } from '../../../core/models';
import { AuthService } from '../auth/auth.service';

const signedOut = <T>(): Observable<ApiResponse<T>> => of({ status: false, message: 'Sign in to change your details.', code: 401 });

@Injectable({ providedIn: 'root' })
export class UserService {
    updateUserUrl = environment.update_user_url;
  updatePreferencesUrl = environment.update_preferences_url;
  newsletterSubscribeUrl = environment.newsletter_subscribe_url;

  private readonly http = inject(HttpClient);
  private readonly auth = inject(AuthService);

  updateProfile(patch: ProfileUpdate): Observable<ApiResponse<User>> {
    if (this.auth.user_id() === null) return signedOut();
    return this.http.post<ApiResponse<User>>(this.updateUserUrl, patch).pipe(tap(res => res.data && this.auth.setUser(res.data)));
  }

  updatePreferences(preferences: Preferences): Observable<ApiResponse<User>> {
    if (this.auth.user_id() === null) return signedOut();
    return this.http.post<ApiResponse<User>>(this.updatePreferencesUrl, preferences).pipe(tap(res => res.data && this.auth.setUser(res.data)));
  }

  subscribeNewsletter(email: string): Observable<ApiResponse<null>> {
    return this.http.post<ApiResponse<null>>(this.newsletterSubscribeUrl, { email }).pipe(
      tap(res => {
        const user = this.auth.user();
        if (res.status && user && user.email === email.trim().toLowerCase()) {
          this.auth.setUser({ ...user, preferences: { ...user.preferences, newsletter: true } });
        }
      }),
    );
  }
}
