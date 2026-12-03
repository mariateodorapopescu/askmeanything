import { HttpErrorResponse, HttpInterceptorFn, HttpRequest } from '@angular/common/http';
import { inject } from '@angular/core';
import { catchError, switchMap, throwError } from 'rxjs';
import { HttpClient } from '@angular/common/http';
import { AuthService } from './auth.service';

/** Citește un cookie pe care serverul l-a lăsat vizibil pentru JavaScript (cele CSRF). */
function cookie(name: string): string {
  const match = document.cookie.match(new RegExp(`(?:^|; )${name}=([^;]*)`));
  return match ? decodeURIComponent(match[1]) : '';
}

/**
 * Token-ul de acces expiră după 15 minute. Când serverul răspunde 401 la o cerere
 * de administrare, cerem un token nou (cu cel de reîmprospătare, valabil 7 zile)
 * și repetăm cererea o singură dată. Așa nu te scoate afară din editor la fiecare sfert de oră.
 */
export const sessionInterceptor: HttpInterceptorFn = (req, next) => {
  const http = inject(HttpClient);
  const auth = inject(AuthService);
  const retryable = req.url.startsWith('/api/admin/') && !req.headers.has('X-Retry');

  return next(req).pipe(
    catchError((err: HttpErrorResponse) => {
      if (err.status !== 401 || !retryable) return throwError(() => err);
      return http
        .post('/api/auth/refresh', null, { headers: { 'X-CSRF-TOKEN': cookie('csrf_refresh_token') } })
        .pipe(
          // Cererea repetată ia antetul CSRF nou (din cookie-ul tocmai primit).
          switchMap(() => next(withFreshCsrf(req))),
          catchError((refreshErr) => {
            auth.forget(); // nici reîmprospătarea n-a mers: sesiunea s-a terminat
            return throwError(() => (refreshErr instanceof HttpErrorResponse ? err : refreshErr));
          }),
        );
    }),
  );
};

function withFreshCsrf(req: HttpRequest<unknown>): HttpRequest<unknown> {
  const headers = req.headers.set('X-Retry', '1');
  const token = cookie('csrf_access_token');
  return req.clone({ headers: ['GET', 'HEAD'].includes(req.method) || !token ? headers : headers.set('X-CSRF-TOKEN', token) });
}
