import { Component, computed, input, output } from '@angular/core';

/**
 * Butoanele de pagină (1, 2, 3...) de sub lista de articole.
 * output() trimite pagina aleasă către componenta-părinte.
 */
@Component({
  selector: 'app-pagination',
  template: `
    @if (totalPages() > 1) {
      <nav class="pagination" aria-label="Pagini">
        @for (page of pages(); track page) {
          <button type="button" class="pagination__page" [class.is-active]="page === current()"
                  [attr.aria-current]="page === current() ? 'page' : null" (click)="pageChange.emit(page)">
            {{ page }}
          </button>
        }
      </nav>
    }
  `,
  styles: `
    .pagination { display: flex; justify-content: center; gap: 0.5rem; margin-top: 3rem; }
    .pagination__page {
      min-width: 44px; min-height: 44px; border: var(--border-width) solid var(--color-border);
      border-radius: var(--radius); background: transparent; cursor: pointer;
    }
    .pagination__page.is-active { background: var(--color-text); border-color: var(--color-text); color: var(--color-on-accent); }
  `,
})
export class Pagination {
  readonly current = input.required<number>();
  readonly totalPages = input.required<number>();
  readonly pageChange = output<number>();
  protected readonly pages = computed(() => Array.from({ length: this.totalPages() }, (_, i) => i + 1));
}
