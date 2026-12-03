import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { Injectable, computed, inject, signal } from '@angular/core';
import { Observable, catchError, map, of, shareReplay, tap, throwError } from 'rxjs';

export interface SessionUser {
  email?: string;
  role: 'admin' | 'reader';
}

/**
 * Contul: autentificare, cont nou, confirmare, resetarea parolei.
 *
 * Sesiunea stă în cookie-uri httpOnly puse de Flask: JavaScript-ul din pagină nu le poate
 * citi (deci nici un script străin nu le poate fura). Ca să știm dacă ești logată,
 * întrebăm serverul: GET /api/auth/me.
 */
@Injectable({ providedIn: 'root' })
export class AuthService {
  private readonly http = inject(HttpClient);

  readonly user = signal<SessionUser | null>(null);
  readonly loggedIn = computed(() => this.user() !== null);
  readonly isAdmin = computed(() => this.user()?.role === 'admin');

  private session$?: Observable<boolean>;

  /** Află o singură dată (la prima pagină privată) dacă există o sesiune deschisă. */
  ensureSession(): Observable<boolean> {
    if (this.user()) return of(true);
    this.session$ ??= this.http.get<{ role: SessionUser['role'] }>('/api/auth/me').pipe(
      tap((res) => this.user.set({ role: res.role })),
      map(() => true),
      catchError(() => of(false)),
      shareReplay(1),
    );
    return this.session$;
  }

  login(email: string, password: string): Observable<SessionUser> {
    return this.http.post<SessionUser>('/api/auth/login', { email, password }).pipe(
      tap((user) => this.user.set(user)),
      catchError((err) => throwError(() => this.error(err))),
    );
  }

  logout(): Observable<unknown> {
    this.user.set(null);
    this.session$ = undefined;
    return this.http.post('/api/auth/logout', null).pipe(catchError(() => of(null)));
  }

  /** Sesiunea a expirat (serverul a spus 401): o uităm. */
  forget(): void {
    this.user.set(null);
    this.session$ = undefined;
  }

  register(email: string, password: string, name: string): Observable<string> {
    return this.message('/api/auth/register', { email, password, name });
  }

  verify(token: string): Observable<string> {
    return this.message('/api/auth/verify', { token });
  }

  forgotPassword(email: string): Observable<string> {
    return this.message('/api/auth/forgot', { email });
  }

  resetPassword(token: string, password: string): Observable<string> {
    return this.message('/api/auth/reset', { token, password }).pipe(tap(() => this.forget()));
  }

  private message(url: string, body: object): Observable<string> {
    return this.http.post<{ message: string }>(url, body).pipe(
      map((res) => res.message),
      catchError((err) => throwError(() => this.error(err))),
    );
  }

  private error(err: HttpErrorResponse): Error {
    if (err.status === 0) return new Error('Serverul nu răspunde. Încearcă puțin mai târziu.');
    if (err.status === 429) return new Error('Prea multe încercări. Așteaptă un minut și încearcă din nou.');
    if (err.status === 422) return new Error('Verifică datele: emailul trebuie să fie întreg, iar parola de cel puțin 12 caractere.');
    return new Error(err.error?.eroare ?? 'A apărut o eroare. Încearcă din nou.');
  }
}
