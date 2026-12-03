import { Component, input } from '@angular/core';
import { Reveal } from '../../shared/reveal/reveal';

export interface Step {
  title: string;
  text: string;
}

/**
 * Pașii „Cum funcționează”: titlu mare și coloane cu text, pe fundal terracotta
 * (în tema originală: secțiunea „How it works” de pe pagina Servicii).
 */
@Component({
  selector: 'app-steps',
  imports: [Reveal],
  template: `
    <section class="steps">
      <div class="container">
        <h2 class="steps__heading" appReveal data-field="heading">{{ heading() }}</h2>
        <div class="steps__grid">
          @for (step of steps(); track step.title) {
            <div class="step" appReveal>
              <h3 class="step__title" [attr.data-field]="'items.' + ($index + 1) + '.title'">{{ step.title }}</h3>
              <p [attr.data-field]="'items.' + ($index + 1) + '.text'">{{ step.text }}</p>
            </div>
          }
        </div>
      </div>
    </section>
  `,
  styleUrl: './steps.scss',
})
export class Steps {
  readonly heading = input.required<string>();
  readonly steps = input.required<Step[]>();
}
