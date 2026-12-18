import { Injectable, inject } from '@angular/core';
import { Observable, of } from 'rxjs';
import { HttpClient } from '@angular/common/http';
import { environment } from '../../../../environments/environment';
import { ApiResponse, ContactRequest, ContactSent, ContactSummary, ContactThread } from '../../../core/models';
import { AuthService } from '../auth/auth.service';

const signedOut = <T>(): Observable<ApiResponse<T>> => of({ status: false, code: 401, message: 'Sign in to see your messages.' });

@Injectable({ providedIn: 'root' })
export class ContactService {
    createMessageUrl = environment.create_contact_message_url;
  getMessagesUrl = environment.get_contact_messages_url;
  getMessageUrl = environment.get_contact_message_url;
  replyMessageUrl = environment.reply_contact_message_url;

  private readonly http = inject(HttpClient);
  private readonly auth = inject(AuthService);

  createMessage(body: ContactRequest): Observable<ApiResponse<ContactSent>> {
    return this.http.post<ApiResponse<ContactSent>>(this.createMessageUrl, body);
  }

  getMessages(): Observable<ApiResponse<ContactSummary[]>> {
    const user = this.auth.user_id();
    return user === null ? signedOut() : this.http.get<ApiResponse<ContactSummary[]>>(this.getMessagesUrl);
  }

  getMessage(id: number): Observable<ApiResponse<ContactThread>> {
    const user = this.auth.user_id();
    return user === null ? signedOut() : this.http.get<ApiResponse<ContactThread>>(this.getMessageUrl, { params: { message_id: id } });
  }

  replyMessage(id: number, message: string): Observable<ApiResponse<ContactThread>> {
    const user = this.auth.user_id();
    return user === null ? signedOut() : this.http.post<ApiResponse<ContactThread>>(this.replyMessageUrl, { message_id: id, message });
  }
}
