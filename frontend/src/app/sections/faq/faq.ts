import { Reveal } from '../../shared/reveal/reveal';
import { Component, input } from '@angular/core';
import { Icon } from '../../shared/icon/icon';

export interface FaqItem {
  question: string;
  answer: string;
}

/**
 * Un panou bej-maro cu titlu și întrebări care se deschid la click
 * (în tema originală: pagina FAQ).
 *
 * Folosim elementele HTML <details> și <summary>: browserul se ocupă singur
 * de deschis/închis și de tastatură, fără JavaScript. Prima întrebare e deschisă.
 */
@Component({
  selector: 'app-faq',
  imports: [Icon, Reveal],
  template: `
    <section class="faq" appReveal>
      <h2 class="faq__heading" data-field="heading">{{ heading() }}</h2>
      <div class="faq__list">
        @for (item of items(); track item.question; let first = $first) {
          <details class="faq__item" [open]="first">
            <summary class="faq__question">
              <app-icon class="faq__check" name="check-box" [size]="28" />
              <span [attr.data-field]="'items.' + ($index + 1) + '.q'">{{ item.question }}</span>
              <app-icon class="faq__caret" name="caret" [size]="14" />
            </summary>
            <p class="faq__answer" [attr.data-field]="'items.' + ($index + 1) + '.a'">{{ item.answer }}</p>
          </details>
        }
      </div>
    </section>
  `,
  styleUrl: './faq.scss',
})
export class Faq {
  readonly heading = input.required<string>();
  readonly items = input.required<FaqItem[]>();
}
