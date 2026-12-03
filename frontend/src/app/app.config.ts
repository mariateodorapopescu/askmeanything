import { registerLocaleData } from '@angular/common';
import { provideHttpClient, withFetch, withInterceptors, withXsrfConfiguration } from '@angular/common/http';
import { sessionInterceptor } from './core/auth/session.interceptor';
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
    // HttpClient: cererile către API-ul Flask.
    provideHttpClient(
      withFetch(),
      // Protecția CSRF: la cererile care schimbă ceva (POST, PUT, PATCH, DELETE), Angular
      // copiază valoarea din cookie-ul „csrf_access_token” (pus de Flask la login) în
      // antetul X-CSRF-TOKEN. Un alt site nu poate citi cookie-ul, deci nu poate falsifica antetul.
      withXsrfConfiguration({ cookieName: 'csrf_access_token', headerName: 'X-CSRF-TOKEN' }),
      withInterceptors([sessionInterceptor]),
    ),
    provideRouter(
      routes,
      // Parametrii din adresă (:slug, ?categorie=) ajung direct în input()-urile paginilor.
      withComponentInputBinding(),
      // La schimbarea paginii, revenim sus.
      withInMemoryScrolling({ scrollPositionRestoration: 'top', anchorScrolling: 'enabled' }),
    ),
    { provide: LOCALE_ID, useValue: 'ro' },
    // La fiecare pagină nouă, SeoTitleStrategy pune titlul, descrierea și restul în <head>.
    { provide: TitleStrategy, useClass: SeoTitleStrategy },
  ],
};
