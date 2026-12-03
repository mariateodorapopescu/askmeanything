import { DatePipe, DecimalPipe } from '@angular/common';
import { Component, computed, inject, OnInit, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { RouterLink } from '@angular/router';
import { Post } from '../../core/models/post';
import { PostsService } from '../../core/services/posts.service';
import { DURATIONS, inDuration, listSeries, matchesSearch } from '../../core/post-filters';
import { SUBJECTS } from '../../core/site.config';
import { Pagination } from '../../shared/pagination/pagination';
import { Reveal } from '../../shared/reveal/reveal';

type SortKey = 'newest' | 'oldest' | 'views' | 'clicks' | 'short' | 'long' | 'az';

/**
 * „Articolele mele”: pagina de adrese din temă, refolosită pentru articole.
 *   temă: „Add a new address” → la noi: „Adaugă un articol nou” (deschide editorul)
 *   temă: o adresă cu Edit / Delete → la noi: un articol cu Editează / Șterge
 * La fiecare articol vezi starea, cuvintele cheie, vizualizările și click-urile.
 */
@Component({
  selector: 'app-my-posts',
  imports: [RouterLink, DatePipe, DecimalPipe, Reveal, Pagination],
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

  // ── Căutare și filtre (totul în browser; '' = „toate”) ──
  protected readonly durations = DURATIONS;
  protected readonly term = signal('');
  protected readonly status = signal('');
  protected readonly category = signal('');
  protected readonly duration = signal('');
  protected readonly subject = signal('');
  protected readonly seriesFilter = signal('');
  protected readonly page = signal(1);
  protected readonly pageSize = 20;

  protected readonly subjects = computed(() => SUBJECTS.filter((s) => this.posts().some((p) => p.keywords.includes(s.subject))));
  protected readonly series = computed(() => listSeries(this.posts()));
  protected readonly counts = computed(() => ({
    published: this.posts().filter((p) => p.status === 'published').length,
    draft: this.posts().filter((p) => p.status === 'draft').length,
    review: this.posts().filter((p) => p.keywords.includes('de-revizuit')).length,
  }));

  protected readonly filtered = computed(() => {
    const status = this.status();
    const list = this.posts().filter(
      (p) =>
        (!status || (status === 'review' ? p.keywords.includes('de-revizuit') : p.status === status)) &&
        (!this.category() || p.category === this.category()) &&
        (!this.duration() || inDuration(p, this.duration())) &&
        (!this.subject() || p.keywords.includes(this.subject())) &&
        (!this.seriesFilter() || p.keywords.includes(this.seriesFilter())) &&
        matchesSearch(this.term(), p.title, p.excerpt, p.slug, p.keywords.join(' '), this.categoryName(p.category)),
    );
    const sorters: Record<SortKey, (a: Post, b: Post) => number> = {
      newest: (a, b) => b.publishedAt.localeCompare(a.publishedAt),
      oldest: (a, b) => a.publishedAt.localeCompare(b.publishedAt),
      views: (a, b) => b.views - a.views,
      clicks: (a, b) => b.clicks - a.clicks,
      short: (a, b) => a.readingMinutes - b.readingMinutes,
      long: (a, b) => b.readingMinutes - a.readingMinutes,
      az: (a, b) => a.title.localeCompare(b.title, 'ro'),
    };
    return list.sort(sorters[this.sort()]);
  });

  protected readonly totalPages = computed(() => Math.max(1, Math.ceil(this.filtered().length / this.pageSize)));
  protected readonly visible = computed(() => this.filtered().slice((this.page() - 1) * this.pageSize, this.page() * this.pageSize));
  protected readonly anyFilter = computed(
    () => !!(this.term() || this.status() || this.category() || this.duration() || this.subject() || this.seriesFilter()),
  );

  /** Schimbă un filtru și te întoarce la prima pagină. */
  protected set(filter: ReturnType<typeof signal<string>>, value: string): void {
    filter.set(value);
    this.page.set(1);
  }

  protected resetFilters(): void {
    for (const f of [this.term, this.status, this.category, this.duration, this.subject, this.seriesFilter]) f.set('');
    this.page.set(1);
  }

  protected changePage(page: number): void {
    this.page.set(page);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  /** „1 vizualizare” / „5 vizualizări” (acordul în română). */
  protected plural(n: number, one: string, many: string): string {
    return n === 1 ? one : many;
  }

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
