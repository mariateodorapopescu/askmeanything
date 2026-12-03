import { Component, computed, input } from '@angular/core';

/**
 * Bandă cu text care defilează continuu și se oprește la hover.
 * Refolosită și de bara de anunț de sus.
 *   <app-marquee [items]="['Text 1', 'Text 2']" tone="accent" />
 *
 * Trucul: punem lista de două ori, una după alta, și mutăm totul spre stânga
 * cu exact 50%. Când animația o ia de la capăt, a doua copie stă exact
 * unde era prima, deci mișcarea pare fără sfârșit.
 */
@Component({
  selector: 'app-marquee',
  templateUrl: './marquee.html',
  styleUrl: './marquee.scss',
  host: { '[class]': '"tone-" + tone() + " size-" + size()' },
})
export class Marquee {
  readonly items = input.required<readonly string[]>();
  readonly tone = input<'accent' | 'dark' | 'plain'>('accent');
  readonly size = input<'small' | 'large'>('large');
  // Repetăm lista ca să umple ecranele late.
  protected readonly row = computed(() => [...this.items(), ...this.items(), ...this.items()]);
}
