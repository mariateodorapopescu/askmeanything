import { Component, input, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';

/**
 * Formular de abonare la newsletter.
 * Acum doar afișează un mesaj; în Faza 2 trimite adresa la POST /api/subscribe.
 */
@Component({
  selector: 'app-newsletter',
  imports: [FormsModule],
  template: `
    <section class="nl" [class.nl--compact]="compact()">
      <div class="nl__inner">
        @if (!compact()) {
          <span class="eyebrow">Newsletter</span>
          <h2>{{ heading() }}</h2>
          <p>{{ text() }}</p>
        }
        @if (sent()) {
          <p class="nl__thanks" role="status">Mulțumesc! Te-am trecut pe listă.</p>
        } @else {
          <form class="nl__form" (ngSubmit)="submit()">
            <label class="visually-hidden" [for]="inputId">Adresa de email</label>
            <input [id]="inputId" type="email" name="email" [(ngModel)]="email" required
                   placeholder="Adresa ta de email" autocomplete="email" />
            <button type="submit" class="btn">Abonează-te</button>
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
