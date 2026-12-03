import { Component, computed, inject, signal } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { ContentService } from '../../core/content/content.service';
import { PostsService } from '../../core/services/posts.service';
import { CONTENT_PAGES, CONTENT_DEFAULTS } from '../../core/content/site-content';

/**
 * /cont/pagini  Toate textele paginilor, într-un singur loc: alegi pagina din stânga,
 * schimbi textele, apeși „Salvează”. „Implicit” readuce textul original.
 * Pentru editarea direct pe pagină: „Deschide pagina” → „Editează pagina” (bara de jos).
 */
@Component({
  selector: 'app-pages-editor',
  imports: [RouterLink],
  template: `
    <section class="pe container">
      <a class="pe__back" routerLink="/cont">← Contul meu</a>
      <h1>Pagini</h1>
      <p class="pe__intro">
        Schimbi textele aici sau direct pe pagină: deschizi pagina și apeși <strong>„Editează pagina”</strong> în bara de jos.
      </p>

      <div class="pe__layout">
        <nav class="pe__nav" aria-label="Pagini">
          @for (p of pages; track p.id) {
            <button type="button" class="pe__tab" [class.is-active]="p.id === pageId()" (click)="select(p.id)">
              {{ p.name }}
              @if (changedCount(p.id)) { <span class="pe__count">{{ changedCount(p.id) }}</span> }
            </button>
          }
        </nav>

        @if (page(); as p) {
          <form class="pe__form" (submit)="$event.preventDefault(); save()">
            <div class="pe__head">
              <h2>{{ p.name }}</h2>
              @if (p.id !== 'common') {
                <button type="button" class="pe__open" (click)="openPage(p.path)">Deschide pagina și editează pe ea ↗</button>
              }
            </div>

            @for (field of p.fields; track field.key) {
              <div class="pe__field">
                <div class="pe__label-row">
                  <label [for]="field.key">{{ field.label }}</label>
                  @if (value(field.key) !== defaults[field.key]) {
                    <button type="button" class="pe__reset" (click)="setValue(field.key, defaults[field.key])">Implicit</button>
                  }
                </div>
                @if (field.image) {
                  <div class="pe__image">
                    <img [src]="value(field.key)" alt="" />
                    <label class="btn btn--outline pe__upload" [class.is-busy]="uploading() === field.key">
                      {{ uploading() === field.key ? 'Se încarcă…' : 'Schimbă poza' }}
                      <input type="file" accept="image/jpeg,image/png,image/webp,image/gif" hidden
                             [disabled]="uploading() !== ''" (change)="upload(field.key, $event)" />
                    </label>
                  </div>
                } @else if (field.long) {
                  <textarea [id]="field.key" rows="4" maxlength="5000" [value]="value(field.key)"
                            (input)="setValue(field.key, $any($event.target).value)"></textarea>
                } @else {
                  <input [id]="field.key" maxlength="300" [value]="value(field.key)"
                         (input)="setValue(field.key, $any($event.target).value)" />
                }
              </div>
            }

            <div class="pe__actions">
              @if (saved()) { <span class="pe__saved" role="status">Salvat ✓</span> }
              @if (error()) { <span class="pe__error" role="alert">{{ error() }}</span> }
              <button type="submit" class="btn" [disabled]="!dirty() || saving()">{{ saving() ? 'Se salvează…' : 'Salvează' }}</button>
            </div>
          </form>
        }
      </div>
    </section>
  `,
  styleUrl: './pages-editor.scss',
})
export class PagesEditor {
  private readonly content = inject(ContentService);
  private readonly router = inject(Router);
  private readonly posts = inject(PostsService);
  /** Cheia pozei care se încarcă acum ('' = niciuna). */
  protected readonly uploading = signal('');

  protected readonly pages = CONTENT_PAGES;
  protected readonly defaults = CONTENT_DEFAULTS;
  protected readonly pageId = signal(CONTENT_PAGES[0].id);
  protected readonly page = computed(() => this.pages.find((p) => p.id === this.pageId()));

  /** Ce ai schimbat în formular, încă nesalvat (cheie → text). */
  private readonly edits = signal<Record<string, string>>({});
  protected readonly dirty = computed(() => Object.keys(this.edits()).length > 0);
  protected readonly saving = signal(false);
  protected readonly saved = signal(false);
  protected readonly error = signal('');

  protected value(key: string): string {
    return this.edits()[key] ?? this.content.t(key);
  }

  protected setValue(key: string, value: string): void {
    this.saved.set(false);
    this.edits.update((e) => ({ ...e, [key]: value }));
  }

  /** Câte texte ai schimbat (față de cele implicite) pe fiecare pagină. */
  protected changedCount(pageId: string): number {
    const p = this.pages.find((x) => x.id === pageId);
    return p ? p.fields.filter((field) => this.content.isChanged(field.key)).length : 0;
  }

  protected select(id: string): void {
    if (this.dirty() && !confirm('Ai modificări nesalvate. Le pierzi?')) return;
    this.edits.set({});
    this.saved.set(false);
    this.pageId.set(id);
  }

  protected save(): void {
    // Un text identic cu cel implicit = nu mai e nevoie să-l ținem pe server.
    const values = Object.fromEntries(
      Object.entries(this.edits()).map(([key, value]) => [key, value.trim() === this.defaults[key] ? '' : value]),
    );
    this.saving.set(true);
    this.error.set('');
    this.content.save(values).subscribe({
      next: () => {
        this.edits.set({});
        this.saving.set(false);
        this.saved.set(true);
      },
      error: () => {
        this.saving.set(false);
        this.error.set('Nu am putut salva. Ești încă logată?');
      },
    });
  }

  /** Poza aleasă se încarcă pe server; adresa ei devine valoarea câmpului (se salvează cu „Salvează”). */
  protected upload(key: string, event: Event): void {
    const input = event.target as HTMLInputElement;
    const file = input.files?.[0];
    input.value = '';
    if (!file) return;
    this.uploading.set(key);
    this.error.set('');
    this.posts.uploadImage(file).subscribe({
      next: (src) => {
        this.uploading.set('');
        this.setValue(key, src);
      },
      error: (err: Error) => {
        this.uploading.set('');
        this.error.set(err.message || 'Nu am putut încărca poza.');
      },
    });
  }

  protected openPage(path: string): void {
    if (this.dirty() && !confirm('Ai modificări nesalvate. Le pierzi?')) return;
    this.router.navigateByUrl(path).then(() => this.content.editMode.set(true));
  }
}
