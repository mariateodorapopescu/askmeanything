import { Reveal } from '../../shared/reveal/reveal';
import { Component, input, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { Icon } from '../../shared/icon/icon';

/**
 * Banner video, ca în temă: un clip scurt care rulează singur, fără sunet, în buclă.
 *
 * Până ai un video al tău, imaginea (poster) se mișcă încet, într-o buclă de 9 s
 * (zoom și deplasare ușoară), ca să dea aceeași senzație.
 * Când ai un clip, pune-l în public/videos/ și dă-i calea în [video], de ex.
 *   video="/videos/atelier.mp4"
 * Butonul din colț oprește mișcarea (util pentru cine nu vrea animații).
 */
@Component({
  selector: 'app-video-banner',
  imports: [Icon, RouterLink, Reveal],
  template: `
    <section class="vb">
      @if (video()) {
        <video #player class="vb__media" [src]="video()" [poster]="poster()" autoplay muted loop playsinline></video>
        <button type="button" class="vb__toggle" (click)="toggle(player)"
                [attr.aria-label]="playing() ? 'Oprește video-ul' : 'Pornește video-ul'">
          <app-icon [name]="playing() ? 'pause' : 'play'" [size]="16" />
        </button>
      } @else {
        <img class="vb__media vb__media--loop" [class.is-paused]="!playing()" [src]="poster()" alt="" loading="lazy" data-image="image" />
        <button type="button" class="vb__toggle" (click)="playing.set(!playing())"
                [attr.aria-label]="playing() ? 'Oprește animația' : 'Pornește animația'">
          <app-icon [name]="playing() ? 'pause' : 'play'" [size]="16" />
        </button>
      }
      <div class="vb__content" appReveal>
        <h2 data-field="heading">{{ heading() }}</h2>
        <p data-field="text">{{ text() }}</p>
        @if (cta()) {
          <a class="btn btn--outline" [routerLink]="link()" data-field="cta">{{ cta() }}</a>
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
