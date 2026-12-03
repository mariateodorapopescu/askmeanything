import { Component, inject, OnDestroy, OnInit, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Meta } from '@angular/platform-browser';
import { RouterLink } from '@angular/router';

/**
 * Pagina „Creează cont”, după pagina „Create account” din temă.
 * Deocamdată doar verifică câmpurile; contul se va salva în MongoDB în Faza 2.
 */
@Component({
  selector: 'app-register',
  imports: [ReactiveFormsModule, RouterLink],
  template: `
    <form class="account-form" [formGroup]="form" (ngSubmit)="submit()" novalidate>
      <h1>Creează cont</h1>

      @if (submitted()) {
        <p class="account-form__note" role="status">Formularul e completat corect. Contul se va salva în Faza 2, cu Flask și MongoDB.</p>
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
      @if (showError('password')) { <p class="account-form__error" id="reg-password-error">Parola are nevoie de cel puțin 8 caractere.</p> }

      <button type="submit" class="btn">Creează</button>
      <a class="account-form__link account-form__center" routerLink="/autentificare">Ai deja cont? Intră</a>
    </form>
  `,
})
export class Register implements OnInit, OnDestroy {
  protected readonly form = inject(FormBuilder).nonNullable.group({
    firstName: [''],
    lastName: [''],
    email: ['', [Validators.required, Validators.email]],
    password: ['', [Validators.required, Validators.minLength(8)]],
  });
  protected readonly submitted = signal(false);
  private readonly meta = inject(Meta);

  ngOnInit(): void {
    this.meta.updateTag({ name: 'robots', content: 'noindex' });
  }

  ngOnDestroy(): void {
    // Când pleci de pe pagină, scoatem eticheta, ca celelalte pagini să apară în Google.
    this.meta.removeTag("name='robots'");
  }

  protected submit(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    this.submitted.set(true);
  }

  protected showError(field: 'email' | 'password'): boolean {
    const control = this.form.controls[field];
    return control.invalid && control.touched;
  }
}
