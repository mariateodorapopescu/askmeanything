import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { AuthService } from './auth.service';

/**
 * Un „guard” (paznic) decide dacă o rută se poate deschide.
 * Dacă nu ești logată, te trimite la /autentificare și ține minte unde voiai să ajungi
 * (?inapoi=/cont/articole), ca după login să te ducă direct acolo.
 */
export const authGuard: CanActivateFn = (_route, state) => {
  if (inject(AuthService).loggedIn()) return true;
  return inject(Router).createUrlTree(['/autentificare'], { queryParams: { inapoi: state.url } });
};
