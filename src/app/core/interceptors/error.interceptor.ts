import { HttpErrorResponse, HttpInterceptorFn, HttpResponse } from '@angular/common/http';
import { catchError, of } from 'rxjs';
import { ApiResponse } from '../models';

export const errorInterceptor: HttpInterceptorFn = (req, next) =>
  next(req).pipe(
    catchError((error: unknown) => {
      const code = error instanceof HttpErrorResponse ? error.status : -1;
      const body = error instanceof HttpErrorResponse ? (error.error as Partial<ApiResponse<unknown>> | null) : null;
      const response: ApiResponse<unknown> = {
        status: false,
        message: typeof body?.message === 'string' ? body.message : fallbackMessage(code),
        errors: body?.errors,
        code,
      };
      return of(new HttpResponse({ status: 200, statusText: 'OK', url: req.url, body: response }));
    }),
  );

function fallbackMessage(code: number): string {
  if (code === 0) return "We couldn't reach the store. Check your connection and try again.";
  if (code === 401) return 'Your session has ended. Sign in again.';
  if (code === 403) return "That isn't part of your account.";
  if (code === 404) return "We couldn't find that.";
  if (code === -1) return 'Something went wrong. Please try again.';
  return 'Something went wrong on our side. Please try again.';
}
