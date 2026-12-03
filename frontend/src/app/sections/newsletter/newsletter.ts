import { Reveal } from '../../shared/reveal/reveal';
import { Component, inject, input, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Icon } from '../../shared/icon/icon';
import { NewsletterService } from '../../core/services/newsletter.service';
import { AnalyticsService } from '../../core/services/analytics.service';

/**
 * Formular de abonare la newsletter.
 * Trimite adresa la POST /api/newsletter/subscribe. Serverul trimite apoi un email
 * de confirmare: abia după click pe linkul din el ești pe listă.
 */
@Component({
  selector: 'app-newsletter',
  imports: [FormsModule, Icon, Reveal],
  template: `
    <section class="nl" [class.nl--compact]="compact()">
      <div class="nl__inner" appReveal>
        @if (!compact()) {
          <span class="eyebrow">Newsletter</span>
          <h2 data-field="heading">{{ heading() }}</h2>
          <p data-field="text">{{ text() }}</p>
        }
        @if (done()) {
          <p class="nl__thanks" role="status">{{ done() }}</p>
        } @else {
          <!-- Câmpul din temă: un singur chenar, eticheta „Email” în interior,
               care urcă atunci când scrii, și o săgeată în loc de buton plin. -->
          <form class="nl__form" (ngSubmit)="submit()">
            <div class="field" [class.is-invalid]="error()">
              <!-- placeholder=" " (un spațiu) ne lasă să aflăm din CSS dacă e gol câmpul. -->
              <input class="field__input" [id]="inputId" type="email" name="email" [(ngModel)]="email" required
                     placeholder=" " autocomplete="email" [attr.aria-describedby]="error() ? inputId + '-err' : null" />
              <label class="field__label" [for]="inputId">Email</label>
              <button type="submit" class="field__button" aria-label="Abonează-te" [disabled]="sending()">
                <app-icon name="arrow-long" [size]="20" />
              </button>
            </div>
            <!-- Capcană pentru roboți: ascunsă pentru oameni, roboții o completează. -->
            <div class="nl__trap" aria-hidden="true">
              <label [for]="inputId + '-web'">Nu completa</label>
              <input [id]="inputId + '-web'" type="text" name="website" [(ngModel)]="website" tabindex="-1" autocomplete="off" />
            </div>
            @if (error()) {
              <p class="nl__error" [id]="inputId + '-err'" role="alert">{{ error() }}</p>
            }
          </form>
        }
      </div>
    </section>
  `,
  styleUrl: './newsletter.scss',
})
export class Newsletter {
  private readonly newsletter = inject(NewsletterService);
  private readonly analytics = inject(AnalyticsService);

  readonly heading = input('Primește articolele noi pe email');
  readonly text = input('Câte un email doar când apare un articol nou. Te poți dezabona oricând, dintr-un click.');
  readonly compact = input(false);
  /** De unde s-a abonat cititorul (apare în statistici): „pagina”, „footer”... */
  readonly source = input('pagina');

  protected email = '';
  protected website = '';
  protected readonly sending = signal(false);
  protected readonly done = signal('');
  protected readonly error = signal('');
  // Un id unic, ca eticheta să se lege de câmpul corect chiar dacă formularul apare de două ori.
  protected readonly inputId = 'nl-' + Math.random().toString(36).slice(2, 8);

  protected submit(): void {
    const email = this.email.trim();
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) {
      this.error.set('Scrie o adresă de email întreagă, de forma nume@exemplu.ro.');
      return;
    }
    this.error.set('');
    this.sending.set(true);
    this.newsletter.subscribe(email, this.website, `${this.compact() ? 'footer' : this.source()} · ${this.analytics.source() || 'direct'}`.slice(0, 60)).subscribe({
      next: (message) => this.done.set(message),
      error: (err: Error) => {
        this.error.set(err.message);
        this.sending.set(false);
      },
    });
  }
}
