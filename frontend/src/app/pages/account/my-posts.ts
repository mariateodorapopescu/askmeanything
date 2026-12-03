import { DatePipe, DecimalPipe } from '@angular/common';
import { Component, computed, inject, OnInit, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { RouterLink } from '@angular/router';
import { Post } from '../../core/models/post';
import { PostsService } from '../../core/services/posts.service';
import { Reveal } from '../../shared/reveal/reveal';

type SortKey = 'newest' | 'views' | 'clicks';

/**
 * „Articolele mele”: pagina de adrese din temă, refolosită pentru articole.
 *   temă: „Add a new address” → la noi: „Adaugă un articol nou” (deschide editorul)
 *   temă: o adresă cu Edit / Delete → la noi: un articol cu Editează / Șterge
 * La fiecare articol vezi starea, cuvintele cheie, vizualizările și click-urile.
 */
@Component({
  selector: 'app-my-posts',
  imports: [RouterLink, DatePipe, DecimalPipe, Reveal],
  templateUrl: './my-posts.html',
  styleUrl: './my-posts.scss',
})
export class MyPosts implements OnInit {
  private readonly postsService = inject(PostsService);

  protected readonly categories = toSignal(this.postsService.getCategories(), { initialValue: [] });
  private readonly posts = signal<Post[]>([]);
  protected readonly sort = signal<SortKey>('newest');
  protected readonly loading = signal(true);
  /** Articolul la care se lucrează acum (butoanele lui sunt dezactivate). */
  protected readonly busy = signal('');
  protected readonly error = signal('');

  protected readonly sorted = computed(() => {
    const list = [...this.posts()];
    if (this.sort() === 'views') return list.sort((a, b) => b.views - a.views);
    if (this.sort() === 'clicks') return list.sort((a, b) => b.clicks - a.clicks);
    return list.sort((a, b) => b.publishedAt.localeCompare(a.publishedAt));
  });

  /** Totalurile de sus: câte vizualizări și click-uri au toate articolele împreună. */
  protected readonly totals = computed(() => ({
    views: this.posts().reduce((sum, p) => sum + p.views, 0),
    clicks: this.posts().reduce((sum, p) => sum + p.clicks, 0),
  }));

  ngOnInit(): void {
    this.reload();
  }


  protected remove(post: Post): void {
    // confirm() e fereastra simplă a browserului cu „OK / Anulează”.
    if (!confirm(`Ștergi articolul „${post.title}”? Nu se mai poate recupera.`)) return;
    this.busy.set(post.slug);
    this.postsService.deletePost(post.slug).subscribe({ next: () => this.reload(), error: (e: Error) => this.fail(e) });
  }

  /** Publică o ciornă sau retrage un articol publicat (redevine ciornă, nu mai apare pe site). */
  protected toggleStatus(post: Post): void {
    const next = post.status === 'published' ? 'draft' : 'published';
    if (next === 'published' && !confirm(`Publici „${post.title}”? La prima publicare, abonații primesc un email.`)) return;
    this.busy.set(post.slug);
    this.postsService.setStatus(post.slug, next).subscribe({ next: () => this.reload(), error: (e: Error) => this.fail(e) });
  }

  private fail(err: Error): void {
    this.error.set(err.message);
    this.busy.set('');
  }

  protected categoryName(slug: string): string {
    return this.categories().find((c) => c.slug === slug)?.name ?? slug;
  }

  /** Click-uri raportate la vizualizări, în procente (cât de des atrage cardul). */
  protected ctr(post: Post): number {
    return post.views ? Math.round((post.clicks / post.views) * 100) : 0;
  }

  private reload(): void {
    this.postsService.getAllPosts().subscribe({
      next: (list) => {
        this.posts.set(list);
        this.loading.set(false);
        this.busy.set('');
        this.error.set('');
      },
      error: (e: Error) => {
        this.loading.set(false);
        this.fail(e);
      },
    });
  }
}
