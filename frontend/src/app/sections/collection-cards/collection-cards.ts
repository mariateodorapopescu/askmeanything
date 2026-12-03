import { Component, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { Category } from '../../core/models/post';
import { Icon } from '../../shared/icon/icon';
import { Reveal } from '../../shared/reveal/reveal';

/**
 * Trei coloane, câte una pe categorie: imagine, titlu, text și link cu săgeată
 * (în tema originală: coloanele „Bestsellers / On sale / New arrivals”).
 */
@Component({
  selector: 'app-collection-cards',
  imports: [RouterLink, Icon, Reveal],
  template: `
    <section class="section">
      <div class="container">
        <div class="cols">
          @for (cat of categories(); track cat.slug) {
            <div class="col" appReveal>
              <a class="col__media zoom-frame" routerLink="/blog" [queryParams]="{ categorie: cat.slug }" tabindex="-1" aria-hidden="true">
                <img [src]="cat.image" alt="" loading="lazy" width="800" height="1000" />
              </a>
              <h3 class="col__title">{{ cat.name }}</h3>
              <p class="col__text">{{ cat.description }}</p>
              <a class="arrow-link" routerLink="/blog" [queryParams]="{ categorie: cat.slug }">
                Vezi articolele <app-icon name="arrow-right" [size]="16" />
              </a>
            </div>
          }
        </div>
      </div>
    </section>
  `,
  styleUrl: './collection-cards.scss',
})
export class CollectionCards {
  readonly categories = input.required<readonly Category[]>();
}
