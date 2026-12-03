import { Component, inject, input, signal } from '@angular/core';
import { AuthService } from '../../core/auth/auth.service';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';

/**
 * Pagina de autentificare, după pagina „Login” din temă (fără butonul „Sign in with shop”).
 *
 * E doar pentru tine, ca să intri în zona de administrare a blogului.
 * Nu apare în meniu: o deschizi direct, la /autentificare.
 *
 * Flask verifică parola și pune sesiunea în cookie-uri sigure (JWT). Paginile de
 * administrare cer acea sesiune și pe server, nu doar aici.
 */
@Component({
  selector: 'app-login',
  imports: [ReactiveFormsModule, RouterLink],
  template: `
    <form class="account-form" [formGroup]="form" (ngSubmit)="submit()" novalidate>
      <h1>Autentificare</h1>

      @if (inapoi()) {
        <p class="account-form__note" role="status">Ca să deschizi pagina asta, intră întâi în cont.</p>
      }

      <div class="field" [class.is-invalid]="showError('email')">
        <input class="field__input" id="login-email" type="email" formControlName="email" placeholder=" "
               autocomplete="email" [attr.aria-invalid]="showError('email')" aria-describedby="login-email-error" />
        <label class="field__label" for="login-email">Email</label>
      </div>
      @if (showError('email')) { <p class="account-form__error" id="login-email-error">Scrie o adresă de email validă.</p> }

      <div class="field" [class.is-invalid]="showError('password')">
        <input class="field__input" id="login-password" type="password" formControlName="password" placeholder=" "
               autocomplete="current-password" [attr.aria-invalid]="showError('password')" aria-describedby="login-password-error" />
        <label class="field__label" for="login-password">Parolă</label>
      </div>
      @if (showError('password')) { <p class="account-form__error" id="login-password-error">Scrie parola.</p> }

      <a class="account-form__link" routerLink="/resetare-parola">Ai uitat parola?</a>

      @if (error()) { <p class="account-form__error" role="alert">{{ error() }}</p> }

      <button type="submit" class="btn" [disabled]="sending()">{{ sending() ? 'Se verifică…' : 'Intră' }}</button>
      <a class="account-form__link account-form__center" routerLink="/inregistrare">Creează cont</a>
    </form>
  `,
})
export class Login {
  protected readonly form = inject(FormBuilder).nonNullable.group({
    email: ['', [Validators.required, Validators.email]],
    password: ['', Validators.required],
  });
  protected readonly sending = signal(false);
  protected readonly error = signal('');
  private readonly router = inject(Router);
  private readonly auth = inject(AuthService);
  // Unde te duc după login (vine din adresă: ?inapoi=/cont/articole).
  readonly inapoi = input<string>();



  protected submit(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    this.sending.set(true);
    this.error.set('');
    const { email, password } = this.form.getRawValue();
    this.auth.login(email, password).subscribe({
      next: () => {
        // Acceptăm doar adrese din site (care încep cu „/”), nu linkuri spre alte site-uri.
        const target = this.inapoi();
        this.router.navigateByUrl(target?.startsWith('/') && !target.startsWith('//') ? target : '/cont');
      },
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
