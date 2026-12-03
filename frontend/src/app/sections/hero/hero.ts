import { Component, OnDestroy, OnInit, input, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { Icon } from '../../shared/icon/icon';

export interface HeroSlide {
  image: string;
  eyebrow: string;
  title: string;
  text: string;
  cta: string;
  link: string;
}

/**
 * Slideshow pe toată lățimea ecranului (în tema originală: imagini de produs;
 * la noi: articolele recomandate). Schimbă singur slide-ul la 6 secunde,
 * se oprește la hover și are butoane înainte/înapoi.
 *
 * signal() ține o valoare care, când se schimbă, actualizează automat șablonul.
 */
@Component({
  selector: 'app-hero',
  imports: [RouterLink, Icon],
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
    this.timer = setInterval(() => this.go(this.current() + 1), 6000);
  }

  protected stop(): void {
    clearInterval(this.timer);
  }
}
