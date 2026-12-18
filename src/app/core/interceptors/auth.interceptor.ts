import { HttpErrorResponse, HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { catchError, throwError } from 'rxjs';
import { environment } from '../../../environments/environment';
import { TokenStorage } from '../../shared/services/token.storage';

const CREDENTIAL_URLS = [environment.login_url, environment.register_url];

export const authInterceptor: HttpInterceptorFn = (req, next) => {
  if (!req.url.startsWith(environment.url) || CREDENTIAL_URLS.includes(req.url.split('?')[0])) return next(req);
  const tokenStorage = inject(TokenStorage);
  const token = tokenStorage.getAccessToken();
  const sent = token ? req.clone({ setHeaders: { Authorization: `Bearer ${token}` } }) : req;
  return next(sent).pipe(
    catchError((err: unknown) => {
      if (token && token === tokenStorage.getAccessToken() && err instanceof HttpErrorResponse && err.status === 401) tokenStorage.expired$.next();
      return throwError(() => err);
    }),
  );
};
