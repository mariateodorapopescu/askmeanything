import { DatePipe } from '@angular/common';
import { HttpClient } from '@angular/common/http';
import { Component, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';

interface ApiKey {
  id: string;
  name: string;
  scope: 'read' | 'write';
  start: string;
  created_at: string;
  last_used_at: string | null;
  revoked: boolean;
}

/**
 * /cont/chei-api  Cheile cu care programele (curl, Postman, scripturi) folosesc API-ul
 * în numele tău. O cheie se vede o singură dată, la creare: în baza de date stă doar amprenta ei.
 */
@Component({
  selector: 'app-api-keys',
  imports: [FormsModule, RouterLink, DatePipe],
  template: `
    <section class="keys container">
      <a class="keys__back" routerLink="/cont">← Contul meu</a>
      <h1>Chei API</h1>
      <p class="keys__intro">
        Pentru programe care scriu sau citesc articole fără browser: <code>curl</code>, Postman, un script de import.
        Trimiți cheia în antetul <code>Authorization: Bearer ama_…</code>. Documentația e în <code>docs/api.md</code>.
      </p>

      <form class="keys__new" (ngSubmit)="create()">
        <div class="field">
          <input class="field__input" id="key-name" name="name" [ngModel]="name()" (ngModelChange)="name.set($event)" maxlength="60" required placeholder=" " />
          <label class="field__label" for="key-name">La ce o folosești? (ex. „import din Notion”)</label>
        </div>
        <fieldset class="keys__scope">
          <legend class="visually-hidden">Drepturi</legend>
          <label><input type="radio" name="scope" value="read" [ngModel]="scope()" (ngModelChange)="scope.set($event)" /> Doar citire (statistici, liste)</label>
          <label><input type="radio" name="scope" value="write" [ngModel]="scope()" (ngModelChange)="scope.set($event)" /> Citire și scriere (creează, publică, șterge)</label>
        </fieldset>
        <button class="btn" type="submit" [disabled]="!name().trim()">Creează cheia</button>
      </form>

      @if (created(); as key) {
        <div class="keys__created" role="status">
          <p><strong>Copiaz-o acum.</strong> N-o mai vezi niciodată; dacă o pierzi, faci alta.</p>
          <code class="keys__secret">{{ key }}</code>
          <button type="button" class="btn btn--outline" (click)="copy(key)">{{ copied() ? 'Copiată' : 'Copiază' }}</button>
        </div>
      }
      @if (error()) { <p class="keys__error" role="alert">{{ error() }}</p> }

      <table class="keys__table">
        <thead><tr><th>Nume</th><th>Drepturi</th><th>Început</th><th>Creată</th><th>Folosită ultima dată</th><th></th></tr></thead>
        <tbody>
          @for (k of keys(); track k.id) {
            <tr [class.is-revoked]="k.revoked">
              <td>{{ k.name }}</td>
              <td>{{ k.scope === 'write' ? 'citire + scriere' : 'citire' }}</td>
              <td><code>{{ k.start }}…</code></td>
              <td>{{ k.created_at | date: 'd MMM y' : '' : 'ro' }}</td>
              <td>{{ k.last_used_at ? (k.last_used_at | date: 'd MMM y, HH:mm' : '' : 'ro') : 'niciodată' }}</td>
              <td>
                @if (k.revoked) { revocată } @else {
                  <button type="button" class="keys__revoke" (click)="revoke(k)">Revocă</button>
                }
              </td>
            </tr>
          } @empty {
            <tr><td colspan="6">Nu ai încă nicio cheie.</td></tr>
          }
        </tbody>
      </table>
    </section>
  `,
  styles: `
    .keys { padding-block: 48px 88px; }
    .keys__back { color: var(--color-text); font-size: var(--text-sm); text-underline-offset: 4px; }
    h1 { margin: 0.75rem 0 0.5rem; font-size: var(--text-2xl); }
    .keys__intro { max-width: 70ch; color: var(--color-text-soft); }
    .keys__new { display: grid; gap: 1rem; max-width: 560px; margin: 2rem 0; }
    .keys__scope { display: grid; gap: 0.5rem; margin: 0; padding: 0; border: 0; }
    .keys__scope label { display: flex; gap: 0.6rem; align-items: center; cursor: pointer; }
    .keys__scope input { accent-color: var(--color-text); }
    .keys__new .btn { justify-self: start; }
    .keys__created { display: grid; gap: 0.75rem; max-width: 720px; margin-bottom: 2rem; padding: 1.25rem; border: 1px solid var(--color-accent); background: var(--color-surface); }
    .keys__created .btn { justify-self: start; }
    .keys__secret { overflow-wrap: anywhere; padding: 0.6rem; background: rgba(35, 34, 34, 0.06); font-size: 0.9rem; }
    .keys__error { color: #8a2f1f; }
    .keys__table { display: block; width: 100%; overflow-x: auto; border-collapse: collapse; font-size: var(--text-sm); }
    .keys__table th, .keys__table td { padding: 0.55rem 0.75rem 0.55rem 0; border-bottom: 1px solid var(--color-border); text-align: left; white-space: nowrap; }
    .keys__table th { color: var(--color-text-soft); font-size: var(--text-xs); font-weight: 400; letter-spacing: 0.06em; text-transform: uppercase; }
    .is-revoked { opacity: 0.5; }
    .keys__revoke { padding: 0; border: 0; background: none; color: #8a2f1f; text-decoration: underline; cursor: pointer; font: inherit; }
  `,
})
export class ApiKeys {
  private readonly http = inject(HttpClient);

  // Signal-uri, ca butonul să se activeze imediat ce scrii (Angular reafișează ce depinde de ele).
  protected readonly name = signal('');
  protected readonly scope = signal<'read' | 'write'>('read');
  protected readonly keys = signal<ApiKey[]>([]);
  protected readonly created = signal('');
  protected readonly copied = signal(false);
  protected readonly error = signal('');

  constructor() {
    this.load();
  }

  protected create(): void {
    this.error.set('');
    this.http.post<ApiKey & { key: string }>('/api/admin/keys', { name: this.name().trim(), scope: this.scope() }).subscribe({
      next: (res) => {
        this.created.set(res.key);
        this.copied.set(false);
        this.name.set('');
        this.load();
      },
      error: (err) => this.error.set(err.error?.eroare ?? 'Nu am putut crea cheia.'),
    });
  }

  protected revoke(key: ApiKey): void {
    if (!confirm(`Revoci cheia „${key.name}”? Programele care o folosesc nu vor mai merge.`)) return;
    this.http.delete(`/api/admin/keys/${key.id}`).subscribe({ next: () => this.load(), error: () => this.error.set('Nu am putut revoca cheia.') });
  }

  protected copy(key: string): void {
    navigator.clipboard?.writeText(key).then(() => this.copied.set(true));
  }

  private load(): void {
    this.http.get<ApiKey[]>('/api/admin/keys').subscribe({
      next: (list) => this.keys.set(list),
      error: () => this.error.set('Nu am putut încărca cheile.'),
    });
  }
}
