import { registerLocaleData } from '@angular/common';
import { provideHttpClient, withFetch } from '@angular/common/http';
import localeRo from '@angular/common/locales/ro';
import { ApplicationConfig, LOCALE_ID, provideBrowserGlobalErrorListeners } from '@angular/core';
import { provideRouter, TitleStrategy, withComponentInputBinding, withInMemoryScrolling } from '@angular/router';
import { SeoTitleStrategy } from './core/seo/seo-title.strategy';
import { routes } from './app.routes';

// Datele se afișează în română: „18 noiembrie 2026”.
registerLocaleData(localeRo);

export const appConfig: ApplicationConfig = {
  providers: [
    provideBrowserGlobalErrorListeners(),
    // HttpClient: cererile către API-ul Flask (newsletter acum, articolele mai târziu).
    provideHttpClient(withFetch()),
    provideRouter(
      routes,
      // Parametrii din adresă (:slug, ?categorie=) ajung direct în input()-urile paginilor.
      withComponentInputBinding(),
      // La schimbarea paginii, revenim sus.
      withInMemoryScrolling({ scrollPositionRestoration: 'top' }),
    ),
    { provide: LOCALE_ID, useValue: 'ro' },
    // La fiecare pagină nouă, SeoTitleStrategy pune titlul, descrierea și restul în <head>.
    { provide: TitleStrategy, useClass: SeoTitleStrategy },
  ],
};
