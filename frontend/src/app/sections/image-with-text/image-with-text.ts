import { Component, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { Reveal } from '../../shared/reveal/reveal';

/** Imagine + text pe două coloane (în tema originală: „misiunea” brandului). */
@Component({
  selector: 'app-image-with-text',
  imports: [RouterLink, Reveal],
  template: `
    <section class="iwt" [class.iwt--reverse]="reverse()">
      <div class="iwt__media"><img [src]="image()" [alt]="imageAlt()" loading="lazy" width="900" height="1100" /></div>
      <div class="iwt__text" appReveal>
        <span class="eyebrow">{{ eyebrow() }}</span>
        <h2>{{ heading() }}</h2>
        <p>{{ text() }}</p>
        @if (cta()) {
          <a class="btn" [routerLink]="link()">{{ cta() }}</a>
        }
      </div>
    </section>
  `,
  styleUrl: './image-with-text.scss',
})
export class ImageWithText {
  readonly image = input.required<string>();
  readonly imageAlt = input('');
  readonly eyebrow = input('');
  readonly heading = input.required<string>();
  readonly text = input.required<string>();
  readonly cta = input('');
  readonly link = input('/');
  readonly reverse = input(false);
}
