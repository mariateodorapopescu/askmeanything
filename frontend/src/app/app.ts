import { Component } from '@angular/core';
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
  imports: [RouterOutlet, AnnouncementBar, Header, Footer],
  template: `
    <a class="skip-link" href="#main">Sari la conținut</a>
    <app-announcement-bar />
    <app-header />
    <main id="main" tabindex="-1">
      <router-outlet />
    </main>
    <app-footer />
  `,
  styles: `
    .skip-link { position: absolute; left: -9999px; top: 0; z-index: 100; padding: 0.75rem 1rem; background: var(--color-text); color: var(--color-on-accent); }
    .skip-link:focus { left: 1rem; }
    main:focus { outline: none; }
  `,
})
export class App {}
