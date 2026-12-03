import { Component, inject } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { AuthService } from '../../core/auth/auth.service';
import { Icon } from '../../shared/icon/icon';
import { Reveal } from '../../shared/reveal/reveal';

/**
 * Pagina contului, după pagina „Account” din temă.
 * În temă: istoricul comenzilor și detaliile contului. La noi: articolele (doar pentru
 * administratoare) și detaliile contului. Pagina cere o sesiune validă (authGuard).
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
        @if (auth.isAdmin()) {
          <div>
            <h2>Articolele tale</h2>
            <p>Scrie, editează, publică, retrage sau șterge articolele blogului.</p>
            <a class="account__link" routerLink="/cont/articole">Gestionează articolele</a>
            <h2 class="account__second">Mesaje</h2>
            <p>Ce ți-au scris oamenii din formularul de contact. Le primești și pe email.</p>
            <a class="account__link" routerLink="/cont/mesaje">Vezi mesajele</a>
            <h2 class="account__second">Pagini</h2>
            <p>Textele de pe Acasă, Despre, Colaborări, FAQ, Contact și Galerie. Le schimbi aici sau direct pe pagină.</p>
            <a class="account__link" routerLink="/cont/pagini">Editează paginile</a>
            <h2 class="account__second">Statistici</h2>
            <p>Vizualizări, click-uri, de unde vin cititorii, abonați și churn.</p>
            <a class="account__link" routerLink="/cont/statistici">Vezi statisticile</a>
            <h2 class="account__second">Chei API</h2>
            <p>Pentru curl, Postman sau scripturi care publică articole fără browser.</p>
            <a class="account__link" routerLink="/cont/chei-api">Gestionează cheile</a>
          </div>
        } @else {
          <div>
            <h2>Bine ai venit!</h2>
            <p>Contul tău e activ. Primești noutățile și din newsletter, dacă te abonezi din josul paginii.</p>
            <a class="account__link" routerLink="/blog">Citește articolele</a>
          </div>
        }
        <div class="account__details">
          <h2>Detaliile contului</h2>
          <p>{{ auth.isAdmin() ? 'Administratoare' : 'Cititoare' }}</p>
          <a class="account__link" routerLink="/resetare-parola">Schimbă parola</a>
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
    .account__second { margin-top: 2.5rem; }
    @media (max-width: 749px) { .account__grid { flex-direction: column; margin-top: 2.5rem; } }
  `,
})
export class Account {
  protected readonly auth = inject(AuthService);
  private readonly router = inject(Router);

  protected logout(): void {
    this.auth.logout().subscribe(() => this.router.navigate(['/autentificare']));
  }


}
