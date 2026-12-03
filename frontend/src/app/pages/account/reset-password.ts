import { Component, inject, OnDestroy, OnInit, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Meta } from '@angular/platform-browser';
import { RouterLink } from '@angular/router';

/**
 * „Resetează parola”, după pagina „Reset your password” din temă.
 * Faza 2: Flask trimite un email cu un link de resetare (valabil puțin timp).
 */
@Component({
  selector: 'app-reset-password',
  imports: [ReactiveFormsModule, RouterLink],
  template: `
    <form class="account-form" [formGroup]="form" (ngSubmit)="submit()" novalidate>
      <h1>Resetează parola</h1>
      <p class="reset__intro">Îți trimitem un email ca să îți resetezi parola.</p>

      @if (sent()) {
        <p class="account-form__note" role="status">Dacă adresa are un cont, vei primi un email în câteva minute. (Trimiterea funcționează din Faza 2.)</p>
      }

      <div class="field" [class.is-invalid]="showError()">
        <input class="field__input" id="reset-email" type="email" formControlName="email" placeholder=" "
               autocomplete="email" [attr.aria-invalid]="showError()" aria-describedby="reset-email-error" />
        <label class="field__label" for="reset-email">Email</label>
      </div>
      @if (showError()) { <p class="account-form__error" id="reset-email-error">Scrie o adresă de email validă.</p> }

      <button type="submit" class="btn">Trimite</button>
      <a class="account-form__link account-form__center" routerLink="/autentificare">Anulează</a>
    </form>
  `,
  styles: `.reset__intro { margin: -1.5rem 0 0.5rem; text-align: center; }`,
})
export class ResetPassword implements OnInit, OnDestroy {
  protected readonly form = inject(FormBuilder).nonNullable.group({
    email: ['', [Validators.required, Validators.email]],
  });
  protected readonly sent = signal(false);
  private readonly meta = inject(Meta);

  ngOnInit(): void {
    this.meta.updateTag({ name: 'robots', content: 'noindex' });
  }

  ngOnDestroy(): void {
    this.meta.removeTag("name='robots'");
  }

  protected submit(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    this.sent.set(true);
  }

  protected showError(): boolean {
    const c = this.form.controls.email;
    return c.invalid && c.touched;
  }
}
