import { Component, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { Post } from '../../core/models/post';
import { PostCard } from '../../shared/post-card/post-card';
import { Reveal } from '../../shared/reveal/reveal';

/** Grila cu ultimele articole (în tema originală: grila cu 4 produse). */
@Component({
  selector: 'app-featured-posts',
  imports: [PostCard, RouterLink, Reveal],
  template: `
    <section class="section">
      <div class="container">
        <header class="head" [class.head--left]="align() === 'left'" appReveal>
          @if (eyebrow()) { <span class="eyebrow" data-field="eyebrow">{{ eyebrow() }}</span> }
          <h2 data-field="heading">{{ heading() }}</h2>
        </header>
        <div class="grid">
          @for (post of posts(); track post.slug) {
            <app-post-card [post]="post" [variant]="cardVariant()" [showExcerpt]="cardVariant() === 'default'" appReveal />
          }
        </div>
        @if (showAllLink()) {
          <div class="foot"><a class="btn" routerLink="/blog" data-field="all">{{ allLabel() }}</a></div>
        }
      </div>
    </section>
  `,
  styleUrl: './featured-posts.scss',
})
export class FeaturedPosts {
  readonly posts = input.required<Post[]>();
  readonly eyebrow = input('Din jurnal');
  readonly heading = input('Ultimele articole');
  readonly showAllLink = input(true);
  readonly allLabel = input('Toate articolele');
  readonly cardVariant = input<'default' | 'feature'>('default');
  readonly align = input<'center' | 'left'>('center'); // alinierea titlului
}
