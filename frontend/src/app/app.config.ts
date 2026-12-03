import { registerLocaleData } from '@angular/common';
import localeRo from '@angular/common/locales/ro';
import { ApplicationConfig, LOCALE_ID, provideBrowserGlobalErrorListeners } from '@angular/core';
import { provideRouter, withComponentInputBinding, withInMemoryScrolling } from '@angular/router';
import { routes } from './app.routes';

// Datele se afișează în română: „18 noiembrie 2026”.
registerLocaleData(localeRo);

export const appConfig: ApplicationConfig = {
  providers: [
    provideBrowserGlobalErrorListeners(),
    provideRouter(
      routes,
      // Parametrii din adresă (:slug, ?categorie=) ajung direct în input()-urile paginilor.
      withComponentInputBinding(),
      // La schimbarea paginii, revenim sus.
      withInMemoryScrolling({ scrollPositionRestoration: 'top' }),
    ),
    { provide: LOCALE_ID, useValue: 'ro' },
  ],
};
