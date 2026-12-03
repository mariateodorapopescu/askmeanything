import { Component, ElementRef, inject, input, output, signal } from '@angular/core';
import { Icon } from '../icon/icon';

/**
 * Un filtru cu dropdown, ca „Availability” / „Price” de pe pagina de produse a temei.
 * Butonul deschide un panou cu un rând de sus („2 selectate · Resetează”)
 * și conținutul pe care i-l dai între etichete (căsuțe, câmpuri etc.):
 *
 *   <app-filter-dropdown label="Categorie" summary="0 selectate" (reset)="...">
 *     ...conținutul panoului...
 *   </app-filter-dropdown>
 *
 * <ng-content> e locul în care Angular pune ce scrii între etichete.
 */
@Component({
  selector: 'app-filter-dropdown',
  imports: [Icon],
  host: {
    '(document:click)': 'onDocumentClick($event)',
    '(document:keydown.escape)': 'open.set(false)',
  },
  template: `
    <button type="button" class="fd__toggle" (click)="open.set(!open())" [attr.aria-expanded]="open()">
      {{ label() }} <app-icon class="fd__caret" name="caret" [size]="14" />
    </button>
    @if (open()) {
      <div class="fd__panel" role="group" [attr.aria-label]="label()">
        <div class="fd__head">
          <span>{{ summary() }}</span>
          <button type="button" class="fd__reset" (click)="reset.emit()">Resetează</button>
        </div>
        <div class="fd__body"><ng-content /></div>
      </div>
    }
  `,
  styleUrl: './filter-dropdown.scss',
})
export class FilterDropdown {
  readonly label = input.required<string>();
  readonly summary = input('');
  readonly reset = output<void>();

  protected readonly open = signal(false);
  private readonly host = inject(ElementRef<HTMLElement>);

  /** Un click în afara filtrului îl închide. */
  protected onDocumentClick(event: MouseEvent): void {
    if (!this.host.nativeElement.contains(event.target as Node)) this.open.set(false);
  }
}
