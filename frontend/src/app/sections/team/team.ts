import { Component, input } from '@angular/core';
import { Reveal } from '../../shared/reveal/reveal';

export interface TeamMember {
  name: string;
  text: string;
  image: string;
}

/** Trei oameni pe coloane: poză rotundă, nume, câteva rânduri (pagina About din temă). */
@Component({
  selector: 'app-team',
  imports: [Reveal],
  template: `
    <section class="section">
      <div class="container">
        <h2 class="team__heading" appReveal data-field="heading">{{ heading() }}</h2>
        <div class="team__grid">
          @for (m of members(); track m.name) {
            <div class="member" appReveal>
              <img [src]="m.image" alt="" width="170" height="170" loading="lazy" />
              <h3>{{ m.name }}</h3>
              <p>{{ m.text }}</p>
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
    .member h3 { font-size: var(--text-xl); }
    .member p { max-width: 36ch; margin-inline: auto; }
    @media (max-width: 749px) { .team__grid { grid-template-columns: 1fr; } }
  `,
})
export class Team {
  readonly heading = input.required<string>();
  readonly members = input.required<TeamMember[]>();
}
