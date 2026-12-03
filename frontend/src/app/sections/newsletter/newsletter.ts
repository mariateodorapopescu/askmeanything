import { Reveal } from '../../shared/reveal/reveal';
import { Component, input, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Icon } from '../../shared/icon/icon';

/**
 * Formular de abonare la newsletter.
 * Acum doar afișează un mesaj; în Faza 2 trimite adresa la POST /api/subscribe.
 */
@Component({
  selector: 'app-newsletter',
  imports: [FormsModule, Icon, Reveal],
  template: `
    <section class="nl" [class.nl--compact]="compact()">
      <div class="nl__inner" appReveal>
        @if (!compact()) {
          <span class="eyebrow">Newsletter</span>
          <h2>{{ heading() }}</h2>
          <p>{{ text() }}</p>
        }
        @if (sent()) {
          <p class="nl__thanks" role="status">Mulțumesc! Te-am trecut pe listă.</p>
        } @else {
          <!-- Câmpul din temă: un singur chenar, eticheta „Email” în interior,
               care urcă atunci când scrii, și o săgeată în loc de buton plin. -->
          <form class="nl__form" (ngSubmit)="submit()">
            <div class="field">
              <!-- placeholder=" " (un spațiu) ne lasă să aflăm din CSS dacă e gol câmpul. -->
              <input class="field__input" [id]="inputId" type="email" name="email" [(ngModel)]="email" required
                     placeholder=" " autocomplete="email" />
              <label class="field__label" [for]="inputId">Email</label>
              <button type="submit" class="field__button" aria-label="Abonează-te">
                <app-icon name="arrow-long" [size]="20" />
              </button>
            </div>
          </form>
        }
      </div>
    </section>
  `,
  styleUrl: './newsletter.scss',
})
export class Newsletter {
  readonly heading = input('Primește articolele noi pe email');
  readonly text = input('Un email pe săptămână, fără spam. Te poți dezabona oricând.');
  readonly compact = input(false);
  protected email = '';
  protected readonly sent = signal(false);
  // Un id unic, ca eticheta să se lege de câmpul corect chiar dacă formularul apare de două ori.
  protected readonly inputId = 'nl-' + Math.random().toString(36).slice(2, 8);

  protected submit(): void {
    if (this.email.includes('@')) this.sent.set(true);
  }
}
