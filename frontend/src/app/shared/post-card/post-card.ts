import { DatePipe } from '@angular/common';
import { Component, inject, input } from '@angular/core';
import { PostsService } from '../../core/services/posts.service';
import { RouterLink } from '@angular/router';
import { Post } from '../../core/models/post';

/**
 * Cardul unui articol: imagine, dată, titlu, rezumat, link.
 * În tema originală, aici era cardul de produs (imagine, nume, preț, buton).
 * Primește articolul prin input(): <app-post-card [post]="p" />
 */
@Component({
  selector: 'app-post-card',
  imports: [RouterLink, DatePipe],
  templateUrl: './post-card.html',
  styleUrl: './post-card.scss',
})
export class PostCard {
  readonly post = input.required<Post>();
  readonly showExcerpt = input(true);
  // 'default' = cardul din lista de blog a temei: imagine lată într-o ramă subțire, titlu, dată, rezumat.
  // 'feature' = text centrat și buton pe toată lățimea, ca produsele din pagina principală a temei.
  readonly variant = input<'default' | 'feature'>('default');

  private readonly postsService = inject(PostsService);

  /** Numărăm click-ul înainte să se deschidă articolul. */
  protected trackClick(): void {
    this.postsService.recordClick(this.post().slug);
  }
}
