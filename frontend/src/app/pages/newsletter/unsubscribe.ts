import { Component, inject, input, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { NewsletterService, UnsubscribeReason } from '../../core/services/newsletter.service';

/**
 * /newsletter/dezabonare?token=...  Linkul din josul fiecărui email.
 * Motivul ales ajunge în statistici (de ce pleacă cititorii = „churn”).
 */
@Component({
  selector: 'app-newsletter-unsubscribe',
  imports: [FormsModule, RouterLink],
  template: `
    <section class="section container nlp">
      <span class="eyebrow">Newsletter</span>
      @if (done()) {
        <h1>Gata, te-am scos de pe listă</h1>
        <p>Nu mai primești emailuri de la mine. Dacă te răzgândești, te poți abona oricând din josul site-ului.</p>
        <a class="btn btn--outline" routerLink="/">Înapoi acasă</a>
      } @else {
        <h1>Te dezabonezi?</h1>
        <p>Îmi pare rău să te văd plecând. Îmi spui de ce? E opțional, dar mă ajută să scriu mai bine.</p>
        <form class="nlp__form" (ngSubmit)="submit()">
          <fieldset>
            <legend class="visually-hidden">Motivul dezabonării</legend>
            @for (r of reasons; track r.value) {
              <label class="nlp__option">
                <input type="radio" name="reason" [value]="r.value" [(ngModel)]="reason" /> {{ r.label }}
              </label>
            }
          </fieldset>
          <div class="field field--textarea">
            <textarea class="field__input" id="unsub-comment" name="comment" rows="3" maxlength="500" placeholder=" " [(ngModel)]="comment"></textarea>
            <label class="field__label" for="unsub-comment">Vrei să-mi spui mai multe? (opțional)</label>
          </div>
          @if (error()) { <p class="nlp__error" role="alert">{{ error() }}</p> }
          <button class="btn" type="submit" [disabled]="sending()">Dezabonează-mă</button>
        </form>
      }
    </section>
  `,
  styleUrl: './newsletter-page.scss',
})
export class NewsletterUnsubscribe {
  private readonly newsletter = inject(NewsletterService);
  readonly token = input<string>();

  protected readonly reasons: { value: UnsubscribeReason; label: string }[] = [
    { value: 'prea-multe', label: 'Primesc prea multe emailuri' },
    { value: 'nu-mai-e-relevant', label: 'Subiectele nu mă mai interesează' },
    { value: 'nu-m-am-abonat', label: 'Nu îmi amintesc să mă fi abonat' },
    { value: 'altul', label: 'Alt motiv' },
  ];
  protected reason: UnsubscribeReason = 'altul';
  protected comment = '';
  protected readonly sending = signal(false);
  protected readonly done = signal(false);
  protected readonly error = signal('');

  protected submit(): void {
    this.sending.set(true);
    this.error.set('');
    this.newsletter.unsubscribe(this.token() ?? '', this.reason, this.comment.trim()).subscribe({
      next: () => this.done.set(true),
      error: (err: Error) => {
        this.error.set(err.message);
        this.sending.set(false);
      },
    });
  }
}
