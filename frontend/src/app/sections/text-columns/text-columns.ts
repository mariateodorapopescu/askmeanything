import { Component, input } from '@angular/core';
import { Reveal } from '../../shared/reveal/reveal';

/**
 * Două coloane de text: în stânga un paragraf mare, în fontul titlurilor;
 * în dreapta un paragraf obișnuit (ca pe pagina About din temă, sub „THIS IS US”).
 */
@Component({
  selector: 'app-text-columns',
  imports: [Reveal],
  template: `
    <section class="tc container" appReveal>
      <p class="tc__lead" data-field="lead">{{ lead() }}</p>
      <p class="tc__body" data-field="body">{{ body() }}</p>
    </section>
  `,
  styles: `
    .tc {
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 8%;
      padding-block: 56px 72px;
    }
    .tc__lead {
      color: var(--color-text);
      font-family: var(--font-heading);
      font-size: clamp(1.5rem, 2.2vw, 2.1rem);
      line-height: 1.3;
    }
    @media (max-width: 749px) {
      .tc { grid-template-columns: 1fr; gap: 1rem; }
    }
  `,
})
export class TextColumns {
  readonly lead = input.required<string>();
  readonly body = input.required<string>();
}
