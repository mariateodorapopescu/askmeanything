import { HttpClient } from '@angular/common/http';
import { Injectable, computed, inject, signal } from '@angular/core';
import { Observable, map, tap } from 'rxjs';
import { CONTENT_DEFAULTS } from './site-content';

/**
 * Textele paginilor: valoarea implicită (din site-content.ts) sau ce ai schimbat tu
 * (salvat pe server). Ține și „modul de editare” de pe pagină.
 */
@Injectable({ providedIn: 'root' })
export class ContentService {
  private readonly http = inject(HttpClient);

  /** Textele schimbate de tine, venite de la server (cheie → text). */
  private readonly overrides = signal<Record<string, string>>({});
  /** Modificările făcute pe pagină, încă nesalvate. */
  readonly drafts = signal<Record<string, string>>({});
  readonly editMode = signal(false);
  readonly draftCount = computed(() => Object.keys(this.drafts()).length);

  constructor() {
    this.reload();
  }

  /** Textul pentru o cheie. Fiind citit dintr-un signal, pagina se actualizează singură. */
  t(key: string): string {
    return this.overrides()[key] ?? CONTENT_DEFAULTS[key] ?? '';
  }

  isChanged(key: string): boolean {
    return key in this.overrides();
  }

  reload(): void {
    this.http.get<Record<string, string>>('/api/content').subscribe({
      next: (values) => this.overrides.set(values),
      error: () => undefined, // fără server rămân textele implicite
    });
  }

  draft(key: string, value: string): void {
    this.drafts.update((d) => ({ ...d, [key]: value }));
  }

  /** Salvează textele. Un text gol = revino la valoarea implicită. */
  save(values: Record<string, string>): Observable<void> {
    // Trimitem o listă [{key, value}]: serverul refuză obiecte cu puncte în chei (protecție anti-injecție).
    const list = Object.entries(values).map(([key, value]) => ({ key, value }));
    return this.http.put<Record<string, string>>('/api/admin/content', { values: list }).pipe(
      tap((all) => {
        this.overrides.set(all);
        this.drafts.set({});
      }),
      map(() => undefined),
    );
  }

  saveDrafts(): Observable<void> {
    return this.save(this.drafts());
  }
}
