import { Directive, ElementRef, OnDestroy, effect, inject, input } from '@angular/core';
import { PostsService } from '../services/posts.service';
import { ContentService } from './content.service';

/**
 * Pusă pe o secțiune (ex. <app-image-with-text appEditSection="about.intro">), face
 * editabile, în modul de editare, textele marcate în ea cu data-field="heading", „text”...
 * Cheia fiecărui text = prefixul + „.” + data-field, ex. „about.intro.heading”.
 *
 * Dacă elementul însuși are data-field (ex. <h1 appEditSection="contact" data-field="title">),
 * se editează și el.
 *
 * Pozele marcate cu data-image="image" se pot schimba: click pe poză → alegi alt fișier →
 * se încarcă pe server și apare imediat; se salvează odată cu textele („Salvează” din bara de jos).
 */
@Directive({ selector: '[appEditSection]' })
export class EditSection implements OnDestroy {
  readonly appEditSection = input.required<string>();

  private readonly host = inject(ElementRef<HTMLElement>).nativeElement as HTMLElement;
  private readonly content = inject(ContentService);
  private readonly posts = inject(PostsService);
  private cleanups: (() => void)[] = [];

  constructor() {
    effect(() => {
      const on = this.content.editMode();
      const prefix = this.appEditSection();
      this.off();
      // Așteptăm un pic, ca Angular să fi pus textele în pagină.
      if (on)
        setTimeout(() => {
          this.enable(prefix);
          this.enableImages(prefix);
        });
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

  /** Pozele: un click deschide alegerea fișierului, apoi poza nouă se încarcă și ia locul celei vechi. */
  private enableImages(prefix: string): void {
    // <img data-image> își schimbă src-ul; alt element cu data-image (ex. bannerul cu parallax) are poza ca fundal CSS.
    const images = Array.from(this.host.querySelectorAll<HTMLElement>('[data-image]'));
    for (const img of images) {
      const key = `${prefix}.${img.dataset['image']}`;
      img.classList.add('is-editable-image');
      img.title = 'Click ca să pui altă poză';
      const isImg = img instanceof HTMLImageElement;
      const onClick = (e: Event) => {
        // Pe un fundal, click-ul pe un text editabil rămâne pentru text.
        if (!isImg && (e.target as HTMLElement).closest('.is-editable')) return;
        e.preventDefault();
        e.stopPropagation();
        const picker = document.createElement('input');
        picker.type = 'file';
        picker.accept = 'image/jpeg,image/png,image/webp,image/gif';
        picker.onchange = () => {
          const file = picker.files?.[0];
          if (!file) return;
          img.classList.add('is-uploading');
          this.posts.uploadImage(file).subscribe({
            next: (src) => {
              img.classList.remove('is-uploading');
              if (img instanceof HTMLImageElement) {
                img.removeAttribute('srcset');
                img.src = src;
              } else {
                img.style.setProperty('--banner-image', `url(${src})`);
              }
              this.content.draft(key, src);
            },
            error: (err: Error) => {
              img.classList.remove('is-uploading');
              alert(err.message || 'Nu am putut încărca poza.');
            },
          });
        };
        picker.click();
      };
      img.addEventListener('click', onClick, isImg);
      this.cleanups.push(() => {
        img.classList.remove('is-editable-image', 'is-uploading');
        img.removeAttribute('title');
        img.removeEventListener('click', onClick, isImg);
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
