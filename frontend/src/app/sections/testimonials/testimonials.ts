import { Component, input } from '@angular/core';
import { Reveal } from '../../shared/reveal/reveal';

export interface Testimonial {
  quote: string;
  name: string;
  image: string;
}

/** Trei carduri cu citate de la cititori (în tema originală: recenzii). */
@Component({
  selector: 'app-testimonials',
  imports: [Reveal],
  template: `
    <section class="section">
      <div class="container">
        <header class="head" appReveal>
          <span class="eyebrow">Cititorii spun</span>
          <h2>{{ heading() }}</h2>
        </header>
        <div class="grid">
          @for (t of items(); track t.name) {
            <figure class="quote" appReveal>
              <img [src]="t.image" alt="" width="96" height="96" loading="lazy" />
              <blockquote>„{{ t.quote }}”</blockquote>
              <figcaption>{{ t.name }}</figcaption>
            </figure>
          }
        </div>
      </div>
    </section>
  `,
  styleUrl: './testimonials.scss',
})
export class Testimonials {
  readonly items = input.required<Testimonial[]>();
  readonly heading = input('Câteva vorbe bune');
}
