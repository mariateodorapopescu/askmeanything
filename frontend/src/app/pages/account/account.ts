import { Component, inject, OnDestroy, OnInit } from '@angular/core';
import { Meta } from '@angular/platform-browser';
import { Router, RouterLink } from '@angular/router';
import { AuthService } from '../../core/auth/auth.service';
import { Icon } from '../../shared/icon/icon';
import { Reveal } from '../../shared/reveal/reveal';

/**
 * Pagina contului, după pagina „Account” din temă.
 * În temă: istoricul comenzilor și detaliile contului. La noi: articolele tale
 * și detaliile contului. În Faza 2, aici vor apărea articolele din MongoDB,
 * cu linkuri spre editor, iar pagina va cere să fii logată (JWT).
 */
@Component({
  selector: 'app-account',
  imports: [RouterLink, Icon, Reveal],
  template: `
    <section class="account container" appReveal>
      <h1>Contul meu</h1>
      <button type="button" class="account__logout" (click)="logout()">
        <app-icon name="user" [size]="20" /> <span>Ieși din cont</span>
      </button>

      <div class="account__grid">
        <div>
          <h2>Articolele tale</h2>
          <p>Adaugă, editează sau șterge articolele blogului.</p>
          <a class="account__link" routerLink="/cont/articole">Gestionează articolele</a>
        </div>
        <div class="account__details">
          <h2>Detaliile contului</h2>
          <p>România</p>
          <a class="account__link" routerLink="/cont">Editează profilul</a>
        </div>
      </div>
    </section>
  `,
  styles: `
    .account { padding-block: 48px 88px; }
    h1 { margin-bottom: 1.5rem; font-size: var(--text-2xl); }
    h2 { margin-bottom: 1rem; font-size: clamp(1.6rem, 2.3vw, 2.1rem); }
    .account__logout, .account__link { color: var(--color-text); text-underline-offset: 4px; }
    .account__logout { display: inline-flex; align-items: center; gap: 0.6rem; padding: 0; border: 0; background: none; cursor: pointer; }
    .account__logout span { text-decoration: underline; }
    // Două coloane: articolele în stânga, detaliile lipite de dreapta (ca în demo).
    .account__grid { display: flex; justify-content: space-between; gap: 3rem; margin-top: 4rem; }
    .account__details { min-width: 220px; }
    @media (max-width: 749px) { .account__grid { flex-direction: column; margin-top: 2.5rem; } }
  `,
})
export class Account implements OnInit, OnDestroy {
  private readonly meta = inject(Meta);
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);

  protected logout(): void {
    this.auth.logout();
    this.router.navigate(['/autentificare']);
  }

  ngOnInit(): void {
    this.meta.updateTag({ name: 'robots', content: 'noindex' });
  }

  ngOnDestroy(): void {
    this.meta.removeTag("name='robots'");
  }
}
