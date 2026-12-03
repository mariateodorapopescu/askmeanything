import { Component, computed, input, output } from '@angular/core';
import { Icon } from '../icon/icon';

/**
 * Butoanele de pagină de sub lista de articole: ‹  1 … 28 29 30 … 112  ›
 * Cu sute de articole nu încap toate numerele, așa că arătăm doar prima și ultima pagină,
 * câteva pagini în jurul celei curente și „…” între ele. Pe telefon, mai puține.
 * output() trimite pagina aleasă către componenta-părinte.
 */
@Component({
  selector: 'app-pagination',
  imports: [Icon],
  template: `
    @if (totalPages() > 1) {
      <nav class="pagination" aria-label="Pagini">
        <button type="button" class="pagination__page pagination__arrow" [disabled]="current() === 1"
                (click)="go(current() - 1)" aria-label="Pagina anterioară">
          <app-icon name="arrow-left" [size]="16" />
        </button>
        @for (item of items(); track $index) {
          @if (item === null) {
            <span class="pagination__dots" aria-hidden="true">…</span>
          } @else {
            <button type="button" class="pagination__page" [class.is-active]="item === current()"
                    [class.is-far]="isFar(item)" [attr.aria-current]="item === current() ? 'page' : null"
                    [attr.aria-label]="'Pagina ' + item" (click)="go(item)">
              {{ item }}
            </button>
          }
        }
        <button type="button" class="pagination__page pagination__arrow" [disabled]="current() === totalPages()"
                (click)="go(current() + 1)" aria-label="Pagina următoare">
          <app-icon name="arrow-right" [size]="16" />
        </button>
      </nav>
      <p class="pagination__info">Pagina {{ current() }} din {{ totalPages() }}</p>
    }
  `,
  styles: `
    .pagination { display: flex; flex-wrap: wrap; justify-content: center; align-items: center; gap: 0.5rem; margin-top: 3rem; }
    .pagination__page {
      display: grid; place-items: center; min-width: 44px; min-height: 44px; padding: 0 0.5rem;
      border: var(--border-width) solid var(--color-border); border-radius: var(--radius);
      background: transparent; color: var(--color-text); font: inherit; cursor: pointer;
    }
    .pagination__page:hover:not(:disabled):not(.is-active) { border-color: var(--color-text); }
    .pagination__page:disabled { opacity: 0.35; cursor: default; }
    .pagination__page.is-active { background: var(--color-text); border-color: var(--color-text); color: var(--color-on-accent); }
    .pagination__dots { min-width: 1.5rem; color: var(--color-text-soft); text-align: center; }
    .pagination__info { margin: 0.75rem 0 0; color: var(--color-text-soft); font-size: var(--text-sm); text-align: center; }
    // Pe telefon ascundem paginile mai depărtate de cea curentă (rămân prima, ultima și vecinele).
    @media (max-width: 600px) {
      .pagination { gap: 0.35rem; }
      .pagination__page { min-width: 40px; min-height: 40px; }
      .pagination__page.is-far { display: none; }
    }
  `,
})
export class Pagination {
  readonly current = input.required<number>();
  readonly totalPages = input.required<number>();
  readonly pageChange = output<number>();

  /** Numerele de afișat; null = „…”. Ex.: 1 … 27 28 29 30 31 … 112 */
  protected readonly items = computed<(number | null)[]>(() => {
    const total = this.totalPages();
    const cur = this.current();
    const around = 2;
    const pages = new Set<number>([1, total]);
    for (let p = cur - around; p <= cur + around; p++) if (p >= 1 && p <= total) pages.add(p);
    // Aproape de capete, completăm, ca să fie mereu cam același număr de butoane.
    if (cur <= around + 2) for (let p = 1; p <= Math.min(total, 2 * around + 3); p++) pages.add(p);
    if (cur >= total - around - 1) for (let p = Math.max(1, total - 2 * around - 2); p <= total; p++) pages.add(p);
    const sorted = [...pages].sort((a, b) => a - b);
    const out: (number | null)[] = [];
    sorted.forEach((p, i) => {
      if (i > 0 && p - sorted[i - 1] > 1) out.push(p - sorted[i - 1] === 2 ? p - 1 : null);
      out.push(p);
    });
    return out;
  });

  /** Pe telefon: arătăm doar prima, ultima, curenta și vecinele ei directe. */
  protected isFar(page: number): boolean {
    return page !== 1 && page !== this.totalPages() && Math.abs(page - this.current()) > 1;
  }

  protected go(page: number): void {
    if (page >= 1 && page <= this.totalPages() && page !== this.current()) this.pageChange.emit(page);
  }
}
