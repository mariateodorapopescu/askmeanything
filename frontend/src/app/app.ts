import { EditBar } from './layout/edit-bar/edit-bar';
import { AnalyticsService } from './core/services/analytics.service';
import { Component, inject } from '@angular/core';
import { SITE } from './core/site.config';
import { SeoService } from './core/seo/seo.service';
import { RouterOutlet } from '@angular/router';
import { AnnouncementBar } from './layout/announcement-bar/announcement-bar';
import { Footer } from './layout/footer/footer';
import { Header } from './layout/header/header';

/**
 * Componenta rădăcină: ce apare pe FIECARE pagină.
 * <router-outlet> e locul în care Angular pune pagina curentă.
 */
@Component({
  selector: 'app-root',
  imports: [RouterOutlet, AnnouncementBar, Header, Footer, EditBar],
  template: `
    <a class="skip-link" href="#main">Sari la conținut</a>
    <app-announcement-bar />
    <app-header />
    <main id="main" tabindex="-1">
      <router-outlet />
    </main>
    <app-footer />
    <!-- Bara de editare: doar pentru administratoare, pe paginile cu texte editabile -->
    <app-edit-bar />
  `,
  styles: `
    .skip-link { position: absolute; left: -9999px; top: 0; z-index: 100; padding: 0.75rem 1rem; background: var(--color-text); color: var(--color-on-accent); }
    .skip-link:focus { left: 1rem; }
    main:focus { outline: none; }
  `,
})
export class App {
  constructor() {
    // Statisticile proprii: fiecare pagină deschisă (fără date personale).
    inject(AnalyticsService).start();
    // Date structurate pentru tot site-ul: ce e site-ul, cine îl scrie și cum se caută în el.
    // Google și asistenții AI le folosesc ca să înțeleagă despre ce e blogul.
    const seo = inject(SeoService);
    seo.setJsonLd('site', {
      '@graph': [
        {
          '@type': 'WebSite',
          '@id': `${SITE.url}/#website`,
          url: SITE.url,
          name: SITE.name,
          description: SITE.description,
          inLanguage: 'ro-RO',
          publisher: { '@id': `${SITE.url}/#author` },
          // Spune motoarelor de căutare cum se face o căutare pe site.
          potentialAction: {
            '@type': 'SearchAction',
            target: `${SITE.url}/blog?cauta={search_term_string}`,
            'query-input': 'required name=search_term_string',
          },
        },
        {
          '@type': 'Person',
          '@id': `${SITE.url}/#author`,
          name: SITE.author,
          url: `${SITE.url}/despre`,
          sameAs: SITE.social.map((s) => s.url),
        },
      ],
    });
  }
}
