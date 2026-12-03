import { Component, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { Reveal } from '../../shared/reveal/reveal';

/**
 * Imagine + text pe două coloane (în tema originală: secțiunea „bun venit”).
 * tone:
 *   "plain"  – fără fundal, text închis
 *   "accent" – toată secțiunea pe terracotta, text alb, buton alb
 *   "panel"  – textul stă într-un panou bej-maro lângă imagine (blocurile de pe pagina Servicii)
 * arch=true dă imaginii formă de arcadă.
 */
@Component({
  selector: 'app-image-with-text',
  imports: [RouterLink, Reveal],
  template: `
    <section class="iwt" [class.iwt--reverse]="reverse()" [class.iwt--accent]="tone() === 'accent'" [class.iwt--panel]="tone() === 'panel'" [class.iwt--arch]="arch()">
      <div class="iwt__media" appReveal><img [src]="image()" [alt]="imageAlt()" loading="lazy" width="900" height="1100" data-image="image" /></div>
      <div class="iwt__text" appReveal>
        @if (eyebrow()) { <span class="eyebrow" data-field="eyebrow">{{ eyebrow() }}</span> }
        <h2 data-field="heading">{{ heading() }}</h2>
        <p data-field="text">{{ text() }}</p>
        @if (cta()) {
          <a class="btn" [class.btn--light]="tone() === 'accent'" [routerLink]="link()" data-field="cta">{{ cta() }}</a>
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
  readonly tone = input<'plain' | 'accent' | 'panel'>('plain');
  readonly arch = input(false);
}
