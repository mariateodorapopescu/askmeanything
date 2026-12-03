import { Component, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { Category } from '../../core/models/post';
import { Reveal } from '../../shared/reveal/reveal';

/** Trei carduri mari, câte unul pe categorie (în tema originală: colecții). */
@Component({
  selector: 'app-collection-cards',
  imports: [RouterLink, Reveal],
  template: `
    <section class="section">
      <div class="container">
        <header class="head" appReveal>
          <span class="eyebrow">Categorii</span>
          <h2>{{ heading() }}</h2>
        </header>
        <div class="cards">
          @for (cat of categories(); track cat.slug) {
            <a class="card" routerLink="/blog" [queryParams]="{ categorie: cat.slug }" appReveal>
              <div class="card__media zoom-frame"><img [src]="cat.image" alt="" loading="lazy" width="800" height="1000" /></div>
              <div class="card__overlay">
                <h3>{{ cat.name }}</h3>
                <p>{{ cat.description }}</p>
                <span class="btn btn--outline">Vezi articolele</span>
              </div>
            </a>
          }
        </div>
      </div>
    </section>
  `,
  styleUrl: './collection-cards.scss',
})
export class CollectionCards {
  readonly categories = input.required<readonly Category[]>();
  readonly heading = input('Ce găsești aici');
}
