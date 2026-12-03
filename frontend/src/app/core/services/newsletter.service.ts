import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable, catchError, map, throwError } from 'rxjs';

export type UnsubscribeReason = 'prea-multe' | 'nu-mai-e-relevant' | 'nu-m-am-abonat' | 'altul';

/**
 * Vorbește cu API-ul de newsletter din Flask (/api/newsletter/...).
 * În dezvoltare, proxy.conf.json trimite /api la http://localhost:5000.
 */
@Injectable({ providedIn: 'root' })
export class NewsletterService {
  private readonly http = inject(HttpClient);

  /** website = câmpul-capcană pentru roboți (oamenii nu îl văd, deci îl lasă gol). */
  subscribe(email: string, website: string, source: string): Observable<string> {
    return this.post('/api/newsletter/subscribe', { email, website, source });
  }

  confirm(token: string): Observable<string> {
    return this.post('/api/newsletter/confirm', { token });
  }

  unsubscribe(token: string, reason: UnsubscribeReason, comment: string): Observable<string> {
    return this.post('/api/newsletter/unsubscribe', { token, reason, comment });
  }

  /** Trimite cererea și întoarce mesajul de la server (sau o eroare cu un mesaj în română). */
  private post(url: string, body: object): Observable<string> {
    return this.http.post<{ message: string }>(url, body).pipe(
      map((res) => res.message),
      catchError((err: HttpErrorResponse) => {
        const message =
          err.status === 429
            ? 'Prea multe încercări. Mai încearcă peste un minut.'
            : err.status === 422
              ? 'Adresa de email nu pare corectă.'
              : (err.error?.eroare ?? 'Nu am putut trimite. Verifică legătura la internet și încearcă din nou.');
        return throwError(() => new Error(message));
      }),
    );
  }
}
