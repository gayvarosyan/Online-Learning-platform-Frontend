import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { AuthService } from './auth.service';
import { Role } from './models';

export function defaultRouteFor(role: Role): string {
  if (role === 'ADMIN') {
    return '/dashboard';
  }
  if (role === 'INSTRUCTOR') {
    return '/class-groups';
  }
  return '/catalog';
}

export function roleGuard(...roles: Role[]): CanActivateFn {
  return () => {
    const auth = inject(AuthService);
    const router = inject(Router);
    const user = auth.currentUser();
    if (!user) {
      return router.createUrlTree(['/login']);
    }
    return roles.includes(user.role) ? true : router.createUrlTree([defaultRouteFor(user.role)]);
  };
}
