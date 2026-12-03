import { Component, inject, input, signal } from '@angular/core';
import { AbstractControl, FormBuilder, ReactiveFormsModule, ValidationErrors, Validators } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { AuthService } from '../../core/auth/auth.service';

/** Cele două parole trebuie să fie la fel. */
function samePasswords(group: AbstractControl): ValidationErrors | null {
  return group.get('password')?.value === group.get('repeat')?.value ? null : { different: true };
}

/**
 * /resetare-parola/noua?token=...  Pagina deschisă din emailul de resetare.
 * Alegi parola nouă; serverul închide toate sesiunile vechi.
 */
@Component({
  selector: 'app-new-password',
  imports: [ReactiveFormsModule, RouterLink],
  template: `
    <form class="account-form" [formGroup]="form" (ngSubmit)="submit()" novalidate>
      <h1>Parolă nouă</h1>

      @if (done()) {
        <p class="account-form__note" role="status">{{ done() }}</p>
        <a class="btn" routerLink="/autentificare">Intră în cont</a>
      } @else {
        <div class="field" [class.is-invalid]="showError('password')">
          <input class="field__input" id="np-password" type="password" formControlName="password" placeholder=" "
                 autocomplete="new-password" aria-describedby="np-password-error" />
          <label class="field__label" for="np-password">Parola nouă</label>
        </div>
        @if (showError('password')) { <p class="account-form__error" id="np-password-error">Cel puțin 12 caractere.</p> }

        <div class="field" [class.is-invalid]="mismatch()">
          <input class="field__input" id="np-repeat" type="password" formControlName="repeat" placeholder=" "
                 autocomplete="new-password" aria-describedby="np-repeat-error" />
          <label class="field__label" for="np-repeat">Repetă parola</label>
        </div>
        @if (mismatch()) { <p class="account-form__error" id="np-repeat-error">Parolele nu se potrivesc.</p> }

        @if (error()) {
          <p class="account-form__error" role="alert">{{ error() }}</p>
          <a class="account-form__link account-form__center" routerLink="/resetare-parola">Cere un link nou</a>
        }

        <button type="submit" class="btn" [disabled]="sending()">Salvează parola</button>
      }
    </form>
  `,
})
export class NewPassword {
  private readonly auth = inject(AuthService);
  readonly token = input<string>(); // din adresă: ?token=...

  protected readonly form = inject(FormBuilder).nonNullable.group(
    {
      password: ['', [Validators.required, Validators.minLength(12)]],
      repeat: ['', Validators.required],
    },
    { validators: samePasswords },
  );
  protected readonly sending = signal(false);
  protected readonly done = signal('');
  protected readonly error = signal('');

  protected submit(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    this.sending.set(true);
    this.error.set('');
    this.auth.resetPassword(this.token() ?? '', this.form.controls.password.value).subscribe({
      next: (message) => this.done.set(message),
      error: (err: Error) => {
        this.error.set(err.message);
        this.sending.set(false);
      },
    });
  }

  protected showError(field: 'password'): boolean {
    const c = this.form.controls[field];
    return c.invalid && c.touched;
  }

  protected mismatch(): boolean {
    return !!this.form.errors?.['different'] && this.form.controls.repeat.touched;
  }
}
