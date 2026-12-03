import { DOCUMENT } from '@angular/common';
import { Reveal } from '../../shared/reveal/reveal';
import { Component, ElementRef, inject, input, signal, viewChild } from '@angular/core';
import { Icon } from '../../shared/icon/icon';

export interface GalleryImage {
  src: string;
  alt: string;
}

/**
 * Galerie de poze pătrate, 4 pe rând. La click, poza se deschide mare,
 * peste pagină („lightbox”), cu butoane înainte/înapoi și X pentru închidere.
 *
 * Din tastatură: săgețile stânga/dreapta schimbă poza, Esc închide.
 * Cât timp e deschisă, pagina din spate nu se mai derulează.
 */
@Component({
  selector: 'app-gallery',
  imports: [Icon, Reveal],
  templateUrl: './gallery.html',
  styleUrl: './gallery.scss',
  host: { '(document:keydown)': 'onKey($event)' },
})
export class Gallery {
  readonly heading = input('');
  readonly images = input.required<GalleryImage[]>();

  // Indexul pozei deschise, sau null când lightbox-ul e închis.
  protected readonly openIndex = signal<number | null>(null);

  private readonly document = inject(DOCUMENT);
  private readonly closeButton = viewChild<ElementRef<HTMLButtonElement>>('closeButton');
  private lastFocused: HTMLElement | null = null;

  protected open(index: number): void {
    this.lastFocused = this.document.activeElement as HTMLElement;
    this.openIndex.set(index);
    this.document.body.style.overflow = 'hidden';
    // Mutăm focusul pe butonul de închidere, ca tastatura să lucreze în lightbox.
    setTimeout(() => this.closeButton()?.nativeElement.focus());
  }

  protected close(): void {
    this.openIndex.set(null);
    this.document.body.style.overflow = '';
    this.lastFocused?.focus(); // revenim la poza pe care s-a dat click
  }

  protected step(direction: 1 | -1): void {
    const i = this.openIndex();
    if (i === null) return;
    const count = this.images().length;
    this.openIndex.set((i + direction + count) % count);
  }

  protected onKey(event: KeyboardEvent): void {
    if (this.openIndex() === null) return;
    if (event.key === 'Escape') this.close();
    if (event.key === 'ArrowRight') this.step(1);
    if (event.key === 'ArrowLeft') this.step(-1);
  }
}
