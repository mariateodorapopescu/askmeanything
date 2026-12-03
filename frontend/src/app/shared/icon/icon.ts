import { Component, input } from '@angular/core';

/**
 * Icône simple, desenate de noi ca SVG (fără bibliotecă externă).
 * Folosire: <app-icon name="search" />
 */
export type IconName =
  | 'search' | 'menu' | 'close' | 'arrow-left' | 'arrow-right' | 'arrow-long'
  | 'instagram' | 'pinterest' | 'facebook' | 'share' | 'play' | 'pause' | 'caret' | 'check-box' | 'user';

@Component({
  selector: 'app-icon',
  template: `
    <svg viewBox="0 0 24 24" [attr.width]="size()" [attr.height]="size()" aria-hidden="true"
         fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round">
      @switch (name()) {
        @case ('search') { <circle cx="11" cy="11" r="7" /><path d="m20 20-4-4" /> }
        @case ('menu') { <path d="M3 6h18M3 12h18M3 18h18" /> }
        @case ('close') { <path d="M5 5l14 14M19 5 5 19" /> }
        @case ('arrow-left') { <path d="M15 5l-7 7 7 7" /> }
        @case ('arrow-right') { <path d="M9 5l7 7-7 7" /> }
        <!-- Săgeată întreagă: coada e o linie separată, ca să o putem lungi la hover. -->
        @case ('arrow-long') { <line class="arrow-shaft" x1="3" y1="12" x2="20" y2="12" /><path d="M14 6l6 6-6 6" /> }
        @case ('instagram') { <rect x="3" y="3" width="18" height="18" rx="5" /><circle cx="12" cy="12" r="4" /><circle cx="17.5" cy="6.5" r="0.6" fill="currentColor" /> }
        @case ('pinterest') { <circle cx="12" cy="12" r="9" /><path d="M11 8.5c3-1 5 .5 5 3s-2 4-3.5 3.5M12 10l-2.5 10" /> }
        @case ('facebook') { <path d="M14 8h3V4h-3a4 4 0 0 0-4 4v3H7v4h3v6h4v-6h3l1-4h-4V8z" /> }
        @case ('share') { <circle cx="18" cy="5" r="2.5" /><circle cx="6" cy="12" r="2.5" /><circle cx="18" cy="19" r="2.5" /><path d="m8.2 10.8 7.6-4.6M8.2 13.2l7.6 4.6" /> }
        @case ('play') { <path d="M8 5v14l11-7z" fill="currentColor" /> }
        @case ('check-box') { <rect x="3" y="3" width="18" height="18" /><path d="M7.5 12.5l3 3 6-7" /> }
        @case ('user') { <circle cx="12" cy="8" r="4" /><path d="M4 21c1.5-4 4.5-6 8-6s6.5 2 8 6" /> }
        @case ('caret') { <path d="M7 10l5 5 5-5" /> }
        @case ('pause') { <path d="M8 5v14M16 5v14" stroke-width="2.5" /> }
      }
    </svg>
  `,
  styles: `:host { display: inline-flex; }`,
})
export class Icon {
  readonly name = input.required<IconName>();
  readonly size = input(20);
}
