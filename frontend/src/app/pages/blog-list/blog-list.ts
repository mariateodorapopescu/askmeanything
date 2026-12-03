import { Component, computed, inject, input, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { PostsService } from '../../core/services/posts.service';
import { CollageBanner } from '../../sections/collage-banner/collage-banner';
import { Pagination } from '../../shared/pagination/pagination';
import { PostCard } from '../../shared/post-card/post-card';

/**
 * Lista de articole, cu filtru pe categorie și paginare.
 * input() „categorie” vine direct din adresă (?categorie=casa), datorită
 * opțiunii withComponentInputBinding() din app.config.ts.
 */
@Component({
  selector: 'app-blog-list',
  imports: [CollageBanner, PostCard, Pagination],
  templateUrl: './blog-list.html',
  styleUrl: './blog-list.scss',
})
export class BlogList {
  private readonly postsService = inject(PostsService);
  readonly categorie = input<string>();
  readonly cauta = input<string>(); // textul căutat din header (?cauta=...)

  private readonly allPosts = toSignal(this.postsService.getPosts(), { initialValue: [] });
  protected readonly categories = toSignal(this.postsService.getCategories(), { initialValue: [] });

  protected readonly pageSize = 6; // articole pe pagină
  protected readonly page = signal(1);

  // computed() recalculează automat când se schimbă ce citește înăuntru.
  protected readonly filtered = computed(() => {
    const cat = this.categorie();
    const term = this.cauta()?.toLowerCase().trim();
    return this.allPosts()
      .filter((p) => !cat || p.category === cat)
      .filter((p) => !term || `${p.title} ${p.excerpt}`.toLowerCase().includes(term));
  });
  protected readonly totalPages = computed(() => Math.max(1, Math.ceil(this.filtered().length / this.pageSize)));
  protected readonly visible = computed(() => {
    const start = (this.page() - 1) * this.pageSize;
    return this.filtered().slice(start, start + this.pageSize);
  });
  protected readonly heading = computed(() => {
    if (this.cauta()) return `Rezultate pentru „${this.cauta()}”`;
    return this.categories().find((c) => c.slug === this.categorie())?.name ?? 'Din jurnal';
  });

  protected changePage(page: number): void {
    this.page.set(page);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }
}
