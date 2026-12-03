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
        <h2 class="head" appReveal data-field="heading">{{ heading() }}</h2>
        <div class="grid">
          @for (t of items(); track $index) {
            <figure class="quote" appReveal>
              <img [src]="t.image" alt="" width="120" height="120" loading="lazy" [attr.data-image]="'items.' + ($index + 1) + '.image'" />
              <p class="stars" aria-label="5 din 5 stele">★★★★★</p>
              <blockquote>„<span [attr.data-field]="'items.' + ($index + 1) + '.quote'">{{ t.quote }}</span>”</blockquote>
              <figcaption [attr.data-field]="'items.' + ($index + 1) + '.name'">{{ t.name }}</figcaption>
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
  readonly heading = input('Cititorii spun');
}
