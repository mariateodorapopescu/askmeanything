import { Component, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { Reveal } from '../../shared/reveal/reveal';

export interface TeamMember {
  name: string;
  text: string;
  image: string;
  link?: string; // dacă există, poza și titlul duc acolo
  query?: Record<string, string>;
}

/** Trei coloane: poză rotundă, titlu, câteva rânduri (în temă: echipa; la noi: ce găsești pe blog). */
@Component({
  selector: 'app-team',
  imports: [Reveal, RouterLink],
  template: `
    <section class="section">
      <div class="container">
        <h2 class="team__heading" appReveal data-field="heading">{{ heading() }}</h2>
        <div class="team__grid">
          @for (m of members(); track $index) {
            <div class="member" appReveal>
              @if (m.link) {
                <a [routerLink]="m.link" [queryParams]="m.query ?? null" tabindex="-1" aria-hidden="true">
                  <img [src]="m.image" alt="" width="170" height="170" loading="lazy" />
                </a>
                <h3><a class="member__link" [routerLink]="m.link" [queryParams]="m.query ?? null"
                       [attr.data-field]="'items.' + ($index + 1) + '.title'">{{ m.name }}</a></h3>
              } @else {
                <img [src]="m.image" alt="" width="170" height="170" loading="lazy" />
                <h3 [attr.data-field]="'items.' + ($index + 1) + '.title'">{{ m.name }}</h3>
              }
              <p [attr.data-field]="'items.' + ($index + 1) + '.text'">{{ m.text }}</p>
            </div>
          }
        </div>
      </div>
    </section>
  `,
  styles: `
    .team__heading { margin-bottom: 3rem; text-align: center; }
    .team__grid { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: var(--grid-gap-x); }
    .member { text-align: center; }
    .member img { width: 170px; height: 170px; margin: 0 auto 1.5rem; border-radius: 50%; object-fit: cover; }
    .member h3 { font-size: var(--text-2xl); }
    .member__link { color: inherit; text-decoration: none; }
    .member__link:hover { text-decoration: underline; text-underline-offset: 6px; }
    .member p { max-width: 36ch; margin-inline: auto; }
    @media (max-width: 749px) { .team__grid { grid-template-columns: 1fr; } }
  `,
})
export class Team {
  readonly heading = input.required<string>();
  readonly members = input.required<TeamMember[]>();
}
