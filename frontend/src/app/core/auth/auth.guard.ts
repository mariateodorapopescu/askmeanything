import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { map } from 'rxjs';
import { AuthService } from './auth.service';

/**
 * Un „guard” (paznic) decide dacă o rută se poate deschide.
 * Dacă nu ești logată, te trimite la /autentificare și ține minte unde voiai să ajungi
 * (?inapoi=/cont/articole), ca după login să te ducă direct acolo.
 *
 * Atenție: paznicul doar ascunde paginile. Protecția adevărată e pe server, care
 * refuză orice cerere de administrare fără sesiune de admin.
 */
export const authGuard: CanActivateFn = (_route, state) => {
  const router = inject(Router);
  return inject(AuthService)
    .ensureSession()
    .pipe(map((ok) => ok || router.createUrlTree(['/autentificare'], { queryParams: { inapoi: state.url } })));
};

/** Paginile cu articole: doar pentru administratoare. Un cititor logat ajunge la /cont. */
export const adminGuard: CanActivateFn = (_route, state) => {
  const router = inject(Router);
  const auth = inject(AuthService);
  return auth.ensureSession().pipe(
    map((ok) => {
      if (!ok) return router.createUrlTree(['/autentificare'], { queryParams: { inapoi: state.url } });
      return auth.isAdmin() || router.createUrlTree(['/cont']);
    }),
  );
};
