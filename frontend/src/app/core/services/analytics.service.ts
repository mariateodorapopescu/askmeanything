import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { NavigationEnd, Router } from '@angular/router';
import { filter } from 'rxjs';
import { AuthService } from '../auth/auth.service';

/**
 * Statistici proprii, fără cookie-uri și fără date personale.
 *
 * La fiecare pagină deschisă trimitem la server: adresa paginii și, doar pentru prima
 * pagină a vizitei, de unde a venit cititorul (document.referrer și parametrii UTM din link).
 * Nimic nu se scrie pe calculatorul cititorului; sursa vizitei stă doar în memorie,
 * cât timp tab-ul e deschis.
 */
@Injectable({ providedIn: 'root' })
export class AnalyticsService {
  private readonly http = inject(HttpClient);
  private readonly router = inject(Router);
  private readonly auth = inject(AuthService);

  private landing = true;
  /** Sursa vizitei (ex. „instagram”), păstrată ca să știm de unde vin abonații. */
  private visitSource = '';

  /** Pornit o singură dată, din App. */
  start(): void {
    this.router.events.pipe(filter((e): e is NavigationEnd => e instanceof NavigationEnd)).subscribe((e) => this.pageview(e.urlAfterRedirects));
  }

  /** De unde a venit cititorul (pentru formularul de newsletter). */
  source(): string {
    return this.visitSource;
  }

  click(slug: string): void {
    this.send({ type: 'click', path: location.pathname, slug });
  }

  private pageview(url: string): void {
    const [path, query = ''] = url.split('?');
    // Paginile tale private (cont, editor) și vizitele tale de admin nu intră în statistici.
    if (/^\/(cont|autentificare|inregistrare|resetare-parola|newsletter)/.test(path) || this.auth.isAdmin()) return;

    const params = new URLSearchParams(query);
    const slug = path.match(/^\/blog\/([a-z0-9-]+)$/)?.[1];
    const event: Record<string, unknown> = { type: 'view', path: path.slice(0, 200), slug };
    if (this.landing) {
      event['landing'] = true;
      event['referrer'] = document.referrer.slice(0, 500);
      event['utm_source'] = params.get('utm_source') ?? '';
      event['utm_medium'] = params.get('utm_medium') ?? '';
      event['utm_campaign'] = params.get('utm_campaign') ?? '';
      this.visitSource = (params.get('utm_source') || this.referrerHost() || 'direct').slice(0, 40);
      this.landing = false;
    }
    this.send(event);
  }

  private referrerHost(): string {
    try {
      const host = document.referrer ? new URL(document.referrer).hostname.replace(/^www\./, '') : '';
      return host === location.hostname ? '' : host;
    } catch {
      return '';
    }
  }

  private send(event: Record<string, unknown>): void {
    // Dacă serverul nu răspunde, statisticile nu trebuie să strice pagina.
    this.http.post('/api/events', event).subscribe({ error: () => undefined });
  }
}
