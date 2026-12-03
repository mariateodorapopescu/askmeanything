import { DatePipe } from '@angular/common';
import { Component, effect, inject, input, signal } from '@angular/core';
import { Title } from '@angular/platform-browser';
import { toObservable, toSignal } from '@angular/core/rxjs-interop';
import { RouterLink } from '@angular/router';
import { switchMap } from 'rxjs';
import { PostsService } from '../../core/services/posts.service';
import { Icon } from '../../shared/icon/icon';

/**
 * Pagina unui articol: /blog/:slug
 * input() „slug” vine direct din adresă. Când slug-ul se schimbă,
 * switchMap cere automat articolul nou de la serviciu.
 */
@Component({
  selector: 'app-post',
  imports: [RouterLink, DatePipe, Icon],
  templateUrl: './post.html',
  styleUrl: './post.scss',
})
export class PostPage {
  private readonly postsService = inject(PostsService);
  readonly slug = input.required<string>();

  protected readonly post = toSignal(
    toObservable(this.slug).pipe(switchMap((slug) => this.postsService.getPost(slug))),
  );
  protected readonly copied = signal(false);

  constructor() {
    // effect() rulează din nou de fiecare dată când se schimbă articolul:
    // punem titlul articolului în tab-ul browserului.
    const title = inject(Title);
    effect(() => {
      const p = this.post();
      if (p) {
        title.setTitle(`${p.title} · Jurnal Boho`);
        this.postsService.recordView(p.slug); // +1 vizualizare
      }
    });
  }

  /** Butonul de share: folosește meniul de partajare al telefonului sau copiază linkul. */
  protected async share(): Promise<void> {
    const url = window.location.href;
    if (navigator.share) {
      await navigator.share({ title: this.post()?.title, url }).catch(() => undefined);
    } else {
      await navigator.clipboard.writeText(url);
      this.copied.set(true);
      setTimeout(() => this.copied.set(false), 2000);
    }
  }
}
