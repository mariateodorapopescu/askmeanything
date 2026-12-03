import { Component, inject, OnDestroy, OnInit, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Meta } from '@angular/platform-browser';
import { Router, RouterLink } from '@angular/router';

/**
 * Pagina de autentificare, după pagina „Login” din temă (fără butonul „Sign in with shop”).
 *
 * E doar pentru tine, ca să intri în zona de administrare a blogului.
 * Nu apare în meniu: o deschizi direct, la /autentificare.
 *
 * ATENȚIE: deocamdată pagina doar arată și verifică câmpurile.
 * Protecția adevărată vine în Faza 2: Flask verifică parola și dă un token (JWT),
 * iar paginile de administrare cer acel token. O adresă ascunsă singură nu e o protecție.
 */
@Component({
  selector: 'app-login',
  imports: [ReactiveFormsModule, RouterLink],
  template: `
    <form class="account-form" [formGroup]="form" (ngSubmit)="submit()" novalidate>
      <h1>Autentificare</h1>

      @if (submitted()) {
        <p class="account-form__note" role="status">Formularul e completat corect. Intrarea în cont va funcționa în Faza 2, cu Flask.</p>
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

      <!-- Resetarea parolei vine în Faza 2; până atunci, linkul duce la Contact. -->
      <a class="account-form__link" routerLink="/contact">Ai uitat parola?</a>

      <button type="submit" class="btn">Intră</button>
      <a class="account-form__link account-form__center" routerLink="/inregistrare">Creează cont</a>
    </form>
  `,
})
export class Login implements OnInit, OnDestroy {
  protected readonly form = inject(FormBuilder).nonNullable.group({
    email: ['', [Validators.required, Validators.email]],
    password: ['', Validators.required],
  });
  protected readonly submitted = signal(false);
  private readonly meta = inject(Meta);
  private readonly router = inject(Router);

  ngOnInit(): void {
    // Îi spunem lui Google să nu pună pagina în rezultatele căutării.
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
    // Faza 1: nu verificăm încă parola, doar te ducem la pagina contului.
    // În Faza 2, aici trimitem emailul și parola la Flask și mergem mai departe doar dacă sunt corecte.
    this.router.navigate(['/cont']);
  }

  protected showError(field: 'email' | 'password'): boolean {
    const control = this.form.controls[field];
    return control.invalid && control.touched;
  }
}
