import { Reveal } from '../../shared/reveal/reveal';
import { Component, input } from '@angular/core';
import { RouterLink } from '@angular/router';

/**
 * Imagine mare cu text deasupra (în tema originală: bannerul de reduceri).
 * Folosită și ca banner în capul paginilor Blog și Despre (size="small").
 */
@Component({
  selector: 'app-image-banner',
  imports: [RouterLink, Reveal],
  template: `
    <section class="banner" [class.banner--small]="size() === 'small'" [class.banner--parallax]="parallax()"
             [style.--banner-image]="'url(' + image() + ')'" [attr.data-image]="parallax() ? 'image' : null">
      @if (!parallax()) {
        <img class="banner__image" [src]="image()" alt="" loading="lazy" data-image="image" />
      }
      <div class="banner__content" appReveal>
        @if (eyebrow()) { <span class="eyebrow" data-field="eyebrow">{{ eyebrow() }}</span> }
        @if (size() === 'small') { <h1 data-field="heading">{{ heading() }}</h1> } @else { <h2 data-field="heading">{{ heading() }}</h2> }
        @if (text()) { <p data-field="text">{{ text() }}</p> }
        @if (cta()) { <a class="btn btn--outline" [routerLink]="link()" [queryParams]="query()" data-field="cta">{{ cta() }}</a> }
      </div>
    </section>
  `,
  styleUrl: './image-banner.scss',
})
export class ImageBanner {
  readonly image = input.required<string>();
  readonly heading = input.required<string>();
  readonly eyebrow = input('');
  readonly text = input('');
  readonly cta = input('');
  readonly link = input('/');
  /** Parametri opționali în adresă, ex. { categorie: 'school' }. */
  readonly query = input<Record<string, string> | null>(null);
  readonly size = input<'large' | 'small'>('large');
  // Efect parallax: imaginea stă pe loc în timp ce pagina se derulează.
  readonly parallax = input(false);
}
