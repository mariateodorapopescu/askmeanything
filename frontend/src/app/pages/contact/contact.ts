import { Component, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ImageBanner } from '../../sections/image-banner/image-banner';

/**
 * Formularul de contact, făcut cu „Reactive Forms”: regulile de validare
 * (câmp obligatoriu, email valid) stau în TypeScript, nu în HTML.
 * În Faza 2, submit() trimite mesajul la Flask.
 */
@Component({
  selector: 'app-contact',
  imports: [ReactiveFormsModule, ImageBanner],
  templateUrl: './contact.html',
  styleUrl: './contact.scss',
})
export class Contact {
  protected readonly form = inject(FormBuilder).nonNullable.group({
    name: ['', Validators.required],
    email: ['', [Validators.required, Validators.email]],
    message: ['', [Validators.required, Validators.minLength(10)]],
  });
  protected readonly sent = signal(false);

  protected submit(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched(); // arată erorile la toate câmpurile
      return;
    }
    this.sent.set(true);
    this.form.reset();
  }

  protected showError(field: 'name' | 'email' | 'message'): boolean {
    const control = this.form.controls[field];
    return control.invalid && control.touched;
  }
}
