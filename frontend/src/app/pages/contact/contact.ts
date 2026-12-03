import { ContentService } from '../../core/content/content.service';
import { EditSection } from '../../core/content/edit-section.directive';
import { Reveal } from '../../shared/reveal/reveal';
import { ViewportScroller } from '@angular/common';
import { Component, computed, inject, signal } from '@angular/core';
import { SITE } from '../../core/site.config';
import { MessagesService } from '../../core/services/messages.service';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { CollageBanner } from '../../sections/collage-banner/collage-banner';
import { Icon } from '../../shared/icon/icon';

interface InfoColumn {
  title: string;
  text: string;
  cta: string;
  link?: string; // o pagină de pe site
  href?: string; // un site extern
  fragment?: string; // un loc de pe aceeași pagină (#formular)
}

/**
 * Pagina „Contact”, după pagina Contact din temă: banner, „Completează formularul”,
 * formularul și trei coloane cu alte moduri de contact.
 *
 * Formularul e făcut cu „Reactive Forms”: regulile de validare (câmp obligatoriu,
 * email valid) stau în TypeScript, nu în HTML.
 * submit() trimite mesajul la Flask (POST /api/contact): se salvează și ajunge pe email.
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
    message: ['', [Validators.required, Validators.minLength(10), Validators.maxLength(5000)]],
    website: [''], // capcană pentru roboți: câmp ascuns, oamenii nu-l văd și nu-l completează
  });
  private readonly messages = inject(MessagesService);
  protected readonly sent = signal('');
  protected readonly sending = signal(false);
  protected readonly error = signal('');

  constructor() {
    // „Mergi la formular” (#formular): oprim derularea puțin mai sus, ca headerul lipit să nu acopere titlul.
    inject(ViewportScroller).setOffset([0, 140]);
  }

  // Cele trei carduri de jos. Textele se schimbă din Contul meu → Pagini → Contact (sau direct pe pagină);
  // linkurile rămân: portofoliul (site extern), formularul de mai sus și pagina Colaborări.
  protected readonly columns = computed<InfoColumn[]>(() =>
    [
      { href: SITE.social.find((s) => s.icon === 'globe')?.url ?? '' },
      { fragment: 'formular' },
      { link: '/colaborari' },
    ].map((target, i) => ({
      title: this.c.t(`contact.info.items.${i + 1}.title`),
      text: this.c.t(`contact.info.items.${i + 1}.text`),
      cta: this.c.t(`contact.info.items.${i + 1}.cta`),
      ...target,
    })),
  );

  protected submit(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched(); // arată erorile la toate câmpurile
      return;
    }
    this.sending.set(true);
    this.error.set('');
    this.sent.set('');
    this.messages.send(this.form.getRawValue()).subscribe({
      next: (reply) => {
        this.sending.set(false);
        this.sent.set(reply);
        this.form.reset();
      },
      error: (err: Error) => {
        this.sending.set(false);
        this.error.set(err.message);
      },
    });
  }

  protected showError(field: 'email' | 'message'): boolean {
    const control = this.form.controls[field];
    return control.invalid && control.touched;
  }
}
