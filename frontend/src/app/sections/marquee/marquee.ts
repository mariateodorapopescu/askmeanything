import { Component, ElementRef, afterNextRender, computed, effect, inject, input } from '@angular/core';

/**
 * Bandă cu text care defilează continuu și se oprește la hover.
 * Refolosită și de bara de anunț de sus.
 *   <app-marquee [items]="['Text 1', 'Text 2']" tone="accent" />
 *
 * Trucul: punem lista de două ori, una după alta, și mutăm totul spre stânga
 * cu exact 50%. Când animația o ia de la capăt, a doua copie stă exact
 * unde era prima, deci mișcarea pare fără sfârșit.
 *
 * Viteza e în pixeli pe secundă (ca în temă: ~26 px/s bara de sus, ~141 px/s banda mare).
 * După ce banda apare pe ecran, îi măsurăm lățimea și calculăm cât durează o tură:
 *   durată = lățimea unei copii / viteză
 */
@Component({
  selector: 'app-marquee',
  templateUrl: './marquee.html',
  styleUrl: './marquee.scss',
  host: { '[class]': '"tone-" + tone() + " size-" + size()' },
})
export class Marquee {
  readonly items = input.required<readonly string[]>();
  readonly tone = input<'accent' | 'dark' | 'plain'>('accent');
  readonly size = input<'small' | 'large'>('large');
  readonly speed = input(141); // pixeli pe secundă
  readonly symbol = input('✶'); // semnul dintre texte; 'burst' desenează steluța mare de pe pagina Despre din temă
  // Repetăm lista ca să umple ecranele late.
  protected readonly row = computed(() => [...this.items(), ...this.items(), ...this.items()]);

  private readonly host = inject(ElementRef<HTMLElement>);

  constructor() {
    // afterNextRender rulează după ce Angular a desenat componenta în pagină,
    // deci putem măsura cât de lată e.
    // Așteptăm și fonturile (document.fonts.ready), pentru că lățimea textului depinde de ele.
    afterNextRender(() => this.measure());
    // Dacă textele se schimbă (ex. le-ai editat din cont), măsurăm din nou, ca viteza să rămână aceeași.
    effect(() => {
      this.items();
      setTimeout(() => this.measure());
    });
  }

  private async measure(): Promise<void> {
    await document.fonts?.ready;
    const group = this.host.nativeElement.querySelector('.marquee__group') as HTMLElement | null;
    if (!group) return;
    const seconds = group.offsetWidth / this.speed();
    this.host.nativeElement.style.setProperty('--marquee-duration', `${seconds}s`);
  }
}
