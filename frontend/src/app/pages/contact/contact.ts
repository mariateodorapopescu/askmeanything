import { ContentService } from '../../core/content/content.service';
import { EditSection } from '../../core/content/edit-section.directive';
import { Reveal } from '../../shared/reveal/reveal';
import { Component, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { CollageBanner } from '../../sections/collage-banner/collage-banner';
import { Icon } from '../../shared/icon/icon';

interface InfoColumn {
  title: string;
  text: string;
  cta: string;
  link: string;
}

/**
 * Pagina „Contact”, după pagina Contact din temă: banner, „Completează formularul”,
 * formularul și trei coloane cu alte moduri de contact.
 *
 * Formularul e făcut cu „Reactive Forms”: regulile de validare (câmp obligatoriu,
 * email valid) stau în TypeScript, nu în HTML.
 * În Faza 2, submit() trimite mesajul la Flask (POST /api/contact).
 */
@Component({
  selector: 'app-contact',
  imports: [ReactiveFormsModule, CollageBanner, RouterLink, Icon, Reveal, EditSection],
  templateUrl: './contact.html',
  styleUrl: './contact.scss',
})
export class Contact {
  protected readonly c = inject(ContentService);
  protected readonly form = inject(FormBuilder).nonNullable.group({
    name: [''],
    email: ['', [Validators.required, Validators.email]], // doar emailul e obligatoriu, ca în temă
    phone: [''],
    message: ['', [Validators.required, Validators.minLength(10)]],
  });
  protected readonly sent = signal(false);

  protected readonly columns: InfoColumn[] = [
    { title: 'Unde mă găsești', text: 'Aici poți scrie orașul tău sau locul unde ții ateliere. Textul este temporar.', cta: 'Vezi atelierele', link: '/colaborari' },
    { title: 'Scrie-mi un email', text: 'Răspund de obicei în două-trei zile. Spune-mi pe scurt ce ai în minte.', cta: 'Trimite un email', link: '/contact' },
    { title: 'Programează o întâlnire', text: 'Pentru consultanță sau colaborări, alegem împreună o zi și o oră.', cta: 'Programează', link: '/colaborari' },
  ];

  protected submit(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched(); // arată erorile la toate câmpurile
      return;
    }
    this.sent.set(true);
    this.form.reset();
  }

  protected showError(field: 'email' | 'message'): boolean {
    const control = this.form.controls[field];
    return control.invalid && control.touched;
  }
}
