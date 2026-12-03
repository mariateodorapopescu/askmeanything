import { Component, computed, inject, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { NavigationEnd, Router, RouterLink } from '@angular/router';
import { filter, map } from 'rxjs';
import { AuthService } from '../../core/auth/auth.service';
import { ContentService } from '../../core/content/content.service';
import { CONTENT_PAGES } from '../../core/content/site-content';

/**
 * Bara de editare, jos pe ecran. O vezi doar tu (administratoare), doar pe paginile
 * care au texte editabile. „Editează pagina” → textele editabile primesc un chenar
 * punctat; dai click pe unul, scrii, apoi „Salvează”.
 */
@Component({
  selector: 'app-edit-bar',
  imports: [RouterLink],
  template: `
    @if (visible()) {
      <div class="eb" role="region" aria-label="Editarea paginii">
        @if (!content.editMode()) {
          <button type="button" class="eb__btn eb__btn--main" (click)="start()">✎ Editează pagina</button>
          <a class="eb__link" routerLink="/cont/pagini">Toate textele</a>
        } @else {
          <span class="eb__hint">
            {{ content.draftCount() === 1 ? '1 schimbare' : content.draftCount() ? content.draftCount() + ' schimbări' : 'Dă click pe un text sau pe o poză cu chenar punctat' }}
          </span>
          @if (error()) { <span class="eb__error" role="alert">{{ error() }}</span> }
          <button type="button" class="eb__btn eb__btn--main" (click)="save()" [disabled]="!content.draftCount() || saving()">
            {{ saving() ? 'Se salvează…' : 'Salvează' }}
          </button>
          <button type="button" class="eb__btn" (click)="cancel()">Renunță</button>
        }
      </div>
    }
  `,
  styleUrl: './edit-bar.scss',
})
export class EditBar {
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);
  protected readonly content = inject(ContentService);
  protected readonly saving = signal(false);
  protected readonly error = signal('');

  private readonly path = toSignal(
    this.router.events.pipe(
      filter((e): e is NavigationEnd => e instanceof NavigationEnd),
      map((e) => e.urlAfterRedirects.split('?')[0]),
    ),
    { initialValue: '/' },
  );

  /** Doar pentru admin, pe paginile publice care au texte în site-content.ts. */
  protected readonly visible = computed(
    () => this.auth.isAdmin() && CONTENT_PAGES.some((p) => p.path === this.path()),
  );

  constructor() {
    // Ca bara să apară și dacă deschizi direct o pagină publică fiind logată.
    this.auth.ensureSession().subscribe();
    // Schimbi pagina: ieși din modul de editare (modificările nesalvate se pierd).
    this.router.events.pipe(filter((e) => e instanceof NavigationEnd)).subscribe(() => {
      this.content.editMode.set(false);
      this.content.drafts.set({});
    });
  }

  protected start(): void {
    this.error.set('');
    this.content.editMode.set(true);
  }

  protected save(): void {
    this.saving.set(true);
    this.content.saveDrafts().subscribe({
      next: () => {
        this.saving.set(false);
        this.content.editMode.set(false);
      },
      error: () => {
        this.saving.set(false);
        this.error.set('Nu am putut salva. Ești încă logată?');
      },
    });
  }

  /** Renunță: reîncărcăm pagina, ca textele să revină exact ca înainte. */
  protected cancel(): void {
    this.content.drafts.set({});
    this.content.editMode.set(false);
    location.reload();
  }
}
