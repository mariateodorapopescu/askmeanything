import { Directive, ElementRef, OnDestroy, effect, inject, input } from '@angular/core';
import { ContentService } from './content.service';

/**
 * Pusă pe o secțiune (ex. <app-image-with-text appEditSection="about.intro">), face
 * editabile, în modul de editare, textele marcate în ea cu data-field="heading", „text”...
 * Cheia fiecărui text = prefixul + „.” + data-field, ex. „about.intro.heading”.
 *
 * Dacă elementul însuși are data-field (ex. <h1 appEditSection="contact" data-field="title">),
 * se editează și el.
 */
@Directive({ selector: '[appEditSection]' })
export class EditSection implements OnDestroy {
  readonly appEditSection = input.required<string>();

  private readonly host = inject(ElementRef<HTMLElement>).nativeElement as HTMLElement;
  private readonly content = inject(ContentService);
  private cleanups: (() => void)[] = [];

  constructor() {
    effect(() => {
      const on = this.content.editMode();
      const prefix = this.appEditSection();
      this.off();
      // Așteptăm un pic, ca Angular să fi pus textele în pagină.
      if (on) setTimeout(() => this.enable(prefix));
    });
  }

  private enable(prefix: string): void {
    const fields = [
      ...(this.host.hasAttribute('data-field') ? [this.host] : []),
      ...Array.from(this.host.querySelectorAll<HTMLElement>('[data-field]')),
    ];
    for (const el of fields) {
      const key = `${prefix}.${el.dataset['field']}`;
      el.setAttribute('contenteditable', 'plaintext-only'); // doar text, fără formatare lipită din Word
      el.classList.add('is-editable');
      el.title = 'Click ca să schimbi textul';
      const onInput = () => this.content.draft(key, el.innerText.trim());
      // În modul de editare, linkurile și butoanele nu mai duc nicăieri: le poți edita textul.
      const stop = (e: Event) => {
        e.preventDefault();
        e.stopPropagation();
      };
      // Enter într-un titlu ar face un rând nou: îl tratăm ca „gata”.
      const onKey = (e: KeyboardEvent) => {
        if (e.key === 'Enter' && !e.shiftKey && el.tagName !== 'P') {
          e.preventDefault();
          el.blur();
        }
      };
      el.addEventListener('input', onInput);
      el.addEventListener('click', stop);
      el.addEventListener('keydown', onKey);
      this.cleanups.push(() => {
        el.removeAttribute('contenteditable');
        el.classList.remove('is-editable');
        el.removeAttribute('title');
        el.removeEventListener('input', onInput);
        el.removeEventListener('click', stop);
        el.removeEventListener('keydown', onKey);
      });
    }
  }

  private off(): void {
    this.cleanups.forEach((fn) => fn());
    this.cleanups = [];
  }

  ngOnDestroy(): void {
    this.off();
  }
}
