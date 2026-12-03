import { Component, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { AuthService } from '../../core/auth/auth.service';

/**
 * Pagina „Creează cont”, după pagina „Create account” din temă.
 * Flask salvează contul și trimite un email de confirmare; fără click pe link, nu poți intra.
 */
@Component({
  selector: 'app-register',
  imports: [ReactiveFormsModule, RouterLink],
  template: `
    <form class="account-form" [formGroup]="form" (ngSubmit)="submit()" novalidate>
      <h1>Creează cont</h1>

      @if (done()) {
        <p class="account-form__note" role="status">{{ done() }}</p>
      }

      <div class="field">
        <input class="field__input" id="reg-first" formControlName="firstName" placeholder=" " autocomplete="given-name" />
        <label class="field__label" for="reg-first">Prenume</label>
      </div>

      <div class="field">
        <input class="field__input" id="reg-last" formControlName="lastName" placeholder=" " autocomplete="family-name" />
        <label class="field__label" for="reg-last">Nume</label>
      </div>

      <div class="field" [class.is-invalid]="showError('email')">
        <input class="field__input" id="reg-email" type="email" formControlName="email" placeholder=" "
               autocomplete="email" [attr.aria-invalid]="showError('email')" aria-describedby="reg-email-error" />
        <label class="field__label" for="reg-email">Email</label>
      </div>
      @if (showError('email')) { <p class="account-form__error" id="reg-email-error">Scrie o adresă de email validă.</p> }

      <div class="field" [class.is-invalid]="showError('password')">
        <input class="field__input" id="reg-password" type="password" formControlName="password" placeholder=" "
               autocomplete="new-password" [attr.aria-invalid]="showError('password')" aria-describedby="reg-password-error" />
        <label class="field__label" for="reg-password">Parolă</label>
      </div>
      @if (showError('password')) { <p class="account-form__error" id="reg-password-error">Parola are nevoie de cel puțin 12 caractere. O frază scurtă e ușor de ținut minte.</p> }

      @if (error()) { <p class="account-form__error" role="alert">{{ error() }}</p> }

      <button type="submit" class="btn" [disabled]="sending() || !!done()">Creează</button>
      <a class="account-form__link account-form__center" routerLink="/autentificare">Ai deja cont? Intră</a>
    </form>
  `,
})
export class Register {
  protected readonly form = inject(FormBuilder).nonNullable.group({
    firstName: [''],
    lastName: [''],
    email: ['', [Validators.required, Validators.email]],
    password: ['', [Validators.required, Validators.minLength(12)]],
  });
  private readonly auth = inject(AuthService);
  protected readonly sending = signal(false);
  protected readonly done = signal('');
  protected readonly error = signal('');



  protected submit(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    const v = this.form.getRawValue();
    this.sending.set(true);
    this.error.set('');
    this.auth.register(v.email, v.password, `${v.firstName} ${v.lastName}`.trim()).subscribe({
      next: (message) => this.done.set(message),
      error: (err: Error) => {
        this.error.set(err.message);
        this.sending.set(false);
      },
    });
  }

  protected showError(field: 'email' | 'password'): boolean {
    const control = this.form.controls[field];
    return control.invalid && control.touched;
  }
}
