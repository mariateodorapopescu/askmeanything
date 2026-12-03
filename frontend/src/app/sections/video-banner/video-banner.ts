import { Component, input, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { Icon } from '../../shared/icon/icon';

/**
 * Banner video. Până ai un video al tău, afișează doar imaginea (poster).
 * Când ai unul, dă-i calea în [video]: pornește fără sunet, în buclă,
 * iar butonul îl oprește sau îl repornește.
 */
@Component({
  selector: 'app-video-banner',
  imports: [Icon, RouterLink],
  template: `
    <section class="vb">
      @if (video()) {
        <video #player class="vb__media" [src]="video()" [poster]="poster()" autoplay muted loop playsinline></video>
        <button type="button" class="vb__toggle" (click)="toggle(player)"
                [attr.aria-label]="playing() ? 'Oprește video-ul' : 'Pornește video-ul'">
          <app-icon [name]="playing() ? 'close' : 'play'" />
        </button>
      } @else {
        <img class="vb__media" [src]="poster()" alt="" loading="lazy" />
      }
      <div class="vb__content">
        <h2>{{ heading() }}</h2>
        <p>{{ text() }}</p>
        @if (cta()) {
          <a class="btn btn--outline" [routerLink]="link()">{{ cta() }}</a>
        }
      </div>
    </section>
  `,
  styleUrl: './video-banner.scss',
})
export class VideoBanner {
  readonly poster = input.required<string>();
  readonly video = input('');
  readonly heading = input.required<string>();
  readonly text = input('');
  readonly cta = input('');
  readonly link = input('/');
  protected readonly playing = signal(true);

  protected toggle(player: HTMLVideoElement): void {
    if (player.paused) {
      player.play();
      this.playing.set(true);
    } else {
      player.pause();
      this.playing.set(false);
    }
  }
}
