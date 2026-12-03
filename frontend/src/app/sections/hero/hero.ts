import { Reveal } from '../../shared/reveal/reveal';
import { Component, OnDestroy, OnInit, input, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { Icon } from '../../shared/icon/icon';

export interface HeroSlide {
  image: string;          // imaginea mare din mijloc (în formă de arcadă)
  sideImages: [string, string]; // cele două imagini mici din stânga și din dreapta
  title: string;
  // Cele două linkuri mari de lângă imaginile laterale (în temă: „SHOP NOW”).
  // Primul stă jos-stânga, al doilea sus-dreapta.
  sideLinks?: [HeroSideLink, HeroSideLink];
  // Opționale: în demo, banner-ul are doar titlul, fără alte texte sau linkuri.
  // Le poți completa mai târziu, când transformi hero-ul în „articolul recomandat”.
  eyebrow?: string;
  text?: string;
  cta?: string;
  link?: string;
}

export interface HeroSideLink {
  label: string;
  link: string;
}

/**
 * Slideshow de tip colaj: o imagine mare în formă de arcadă în mijloc,
 * două imagini mai mici pe laterale și titlul mare peste toate
 * (la noi: articolele recomandate). Schimbă singur slide-ul la 6 secunde,
 * se oprește la hover și are butoane înainte/înapoi.
 *
 * signal() ține o valoare care, când se schimbă, actualizează automat șablonul.
 */
@Component({
  selector: 'app-hero',
  imports: [RouterLink, Icon, Reveal],
  templateUrl: './hero.html',
  styleUrl: './hero.scss',
})
export class Hero implements OnInit, OnDestroy {
  readonly slides = input.required<HeroSlide[]>();
  protected readonly current = signal(0);
  private timer?: ReturnType<typeof setInterval>;

  ngOnInit(): void {
    const reduceMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    if (!reduceMotion) this.start();
  }

  ngOnDestroy(): void {
    this.stop();
  }

  protected go(index: number): void {
    const count = this.slides().length;
    this.current.set((index + count) % count); // % face ca după ultimul să vină primul
  }

  protected start(): void {
    this.stop();
    if (this.slides().length < 2) return; // un singur slide: nimic de rotit
    this.timer = setInterval(() => this.go(this.current() + 1), 6000);
  }

  protected stop(): void {
    clearInterval(this.timer);
  }
}
