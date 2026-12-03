import { Component, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { AuthService } from '../../core/auth/auth.service';

/**
 * „Resetează parola”, după pagina „Reset your password” din temă.
 * Flask trimite un email cu un link de resetare, valabil o oră.
 */
@Component({
  selector: 'app-reset-password',
  imports: [ReactiveFormsModule, RouterLink],
  template: `
    <form class="account-form" [formGroup]="form" (ngSubmit)="submit()" novalidate>
      <h1>Resetează parola</h1>
      <p class="reset__intro">Îți trimitem un email ca să îți resetezi parola.</p>

      @if (sent()) {
        <p class="account-form__note" role="status">{{ sent() }}</p>
      }
      @if (error()) { <p class="account-form__error" role="alert">{{ error() }}</p> }

      <div class="field" [class.is-invalid]="showError()">
        <input class="field__input" id="reset-email" type="email" formControlName="email" placeholder=" "
               autocomplete="email" [attr.aria-invalid]="showError()" aria-describedby="reset-email-error" />
        <label class="field__label" for="reset-email">Email</label>
      </div>
      @if (showError()) { <p class="account-form__error" id="reset-email-error">Scrie o adresă de email validă.</p> }

      <button type="submit" class="btn" [disabled]="sending()">Trimite</button>
      <a class="account-form__link account-form__center" routerLink="/autentificare">Anulează</a>
    </form>
  `,
  styles: `.reset__intro { margin: -1.5rem 0 0.5rem; text-align: center; }`,
})
export class ResetPassword {
  protected readonly form = inject(FormBuilder).nonNullable.group({
    email: ['', [Validators.required, Validators.email]],
  });
  private readonly auth = inject(AuthService);
  protected readonly sent = signal('');
  protected readonly sending = signal(false);
  protected readonly error = signal('');



  protected submit(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    this.sending.set(true);
    this.error.set('');
    this.auth.forgotPassword(this.form.controls.email.value).subscribe({
      next: (message) => {
        this.sent.set(message);
        this.sending.set(false);
      },
      error: (err: Error) => {
        this.error.set(err.message);
        this.sending.set(false);
      },
    });
  }

  protected showError(): boolean {
    const c = this.form.controls.email;
    return c.invalid && c.touched;
  }
}
