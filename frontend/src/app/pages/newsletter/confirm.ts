import { Component, OnInit, inject, input, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { NewsletterService } from '../../core/services/newsletter.service';

/**
 * /newsletter/confirmare?token=...  Pagina deschisă din emailul de confirmare.
 * Trimite token-ul la server; dacă e bun, abonarea devine activă.
 */
@Component({
  selector: 'app-newsletter-confirm',
  imports: [RouterLink],
  template: `
    <section class="section container nlp">
      <span class="eyebrow">Newsletter</span>
      @switch (state()) {
        @case ('loading') { <h1>Confirm abonarea…</h1> }
        @case ('ok') {
          <h1>Bine ai venit!</h1>
          <p>Abonarea e confirmată. Primești un email de fiecare dată când apare un articol nou.</p>
          <a class="btn" routerLink="/blog">Citește articolele</a>
        }
        @case ('error') {
          <h1>Linkul nu mai merge</h1>
          <p>{{ message() }}</p>
          <a class="btn btn--outline" routerLink="/">Înapoi acasă</a>
        }
      }
    </section>
  `,
  styleUrl: './newsletter-page.scss',
})
export class NewsletterConfirm implements OnInit {
  private readonly newsletter = inject(NewsletterService);
  readonly token = input<string>(); // vine din adresă (?token=...)
  protected readonly state = signal<'loading' | 'ok' | 'error'>('loading');
  protected readonly message = signal('');

  ngOnInit(): void {
    this.newsletter.confirm(this.token() ?? '').subscribe({
      next: () => this.state.set('ok'),
      error: (err: Error) => {
        this.message.set(err.message);
        this.state.set('error');
      },
    });
  }
}
