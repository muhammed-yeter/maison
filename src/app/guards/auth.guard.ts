import { Injectable, inject } from '@angular/core';
import { ActivatedRouteSnapshot, CanActivate, CanActivateChild, Router, RouterStateSnapshot, UrlTree } from '@angular/router';
import { AuthService } from '../shared/services/auth/auth.service';

const GUEST_ROUTES = ['auth/sign-in', 'auth/sign-up'];

@Injectable({ providedIn: 'root' })
export class AuthGuard implements CanActivate, CanActivateChild {
  authService = inject(AuthService);
  router = inject(Router);

  canActivate(route: ActivatedRouteSnapshot, state: RouterStateSnapshot): boolean | UrlTree {
    const isGuestRoute = GUEST_ROUTES.includes(route.routeConfig?.path ?? '');
    const isLoggedIn = this.authService.isLoggedIn();
    if (isGuestRoute && isLoggedIn) return this.router.createUrlTree(['/account']);
    if (!isGuestRoute && !isLoggedIn) return this.router.createUrlTree(['/auth/sign-in'], { queryParams: { returnUrl: state.url } });
    return true;
  }

  canActivateChild(route: ActivatedRouteSnapshot, state: RouterStateSnapshot): boolean | UrlTree {
    return this.canActivate(route, state);
  }
}

export function safeReturnUrl(url: string | null | undefined, fallback = '/account'): string {
  return url && url.startsWith('/') && !url.startsWith('//') && !url.startsWith('/\\') ? url : fallback;
}
