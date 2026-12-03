import { Reveal } from '../../shared/reveal/reveal';
import { Component, computed, effect, inject, input, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { FormsModule } from '@angular/forms';
import { PostsService } from '../../core/services/posts.service';
import { CollageBanner } from '../../sections/collage-banner/collage-banner';
import { FilterDropdown } from '../../shared/filter-dropdown/filter-dropdown';
import { Icon } from '../../shared/icon/icon';
import { Pagination } from '../../shared/pagination/pagination';
import { PostCard } from '../../shared/post-card/post-card';

type SortOrder = 'newest' | 'oldest' | 'az' | 'za';

/**
 * Lista de articole, cu filtre (categorie, timp de citire), sortare și paginare,
 * ca pagina de produse a temei.
 *
 * input() „categorie” și „cauta” vin direct din adresă (?categorie=casa, ?cauta=...),
 * datorită opțiunii withComponentInputBinding() din app.config.ts.
 */
@Component({
  selector: 'app-blog-list',
  imports: [CollageBanner, PostCard, Pagination, FilterDropdown, FormsModule, Icon, Reveal],
  templateUrl: './blog-list.html',
  styleUrl: './blog-list.scss',
})
export class BlogList {
  private readonly postsService = inject(PostsService);
  readonly categorie = input<string>();
  readonly cauta = input<string>(); // textul căutat din header
  readonly materie = input<string>(); // School → o materie: cuvântul cheie exact (ex. „uso”)

  private readonly allPosts = toSignal(this.postsService.getPosts(), { initialValue: [] });
  protected readonly categories = toSignal(this.postsService.getCategories(), { initialValue: [] });

  // ── Starea filtrelor ──
  protected readonly selectedCategories = signal<string[]>([]);
  protected readonly minMinutes = signal<number | null>(null);
  protected readonly maxMinutes = signal<number | null>(null);
  protected readonly sort = signal<SortOrder>('newest');

  protected readonly pageSize = 6; // articole pe pagină
  protected readonly page = signal(1);

  constructor() {
    // Dacă ai ales o categorie din meniu (?categorie=casa), o bifăm în filtru.
    effect(() => {
      const cat = this.categorie();
      this.selectedCategories.set(cat ? [cat] : []);
      this.page.set(1);
    });
  }

  /** Câte articole are fiecare categorie (numărul din paranteză). */
  protected readonly categoryCounts = computed(() => {
    const counts: Record<string, number> = {};
    for (const p of this.allPosts()) counts[p.category] = (counts[p.category] ?? 0) + 1;
    return counts;
  });

  /** „1 selectată” / „2 selectate” (acordul corect în română). */
  protected readonly selectedSummary = computed(() => {
    const n = this.selectedCategories().length;
    return n === 1 ? '1 selectată' : `${n} selectate`;
  });

  /** Cel mai lung articol, în minute (ca „The highest price is ...” din temă). */
  protected readonly longest = computed(() => Math.max(0, ...this.allPosts().map((p) => p.readingMinutes)));

  // computed() recalculează automat când se schimbă ce citește înăuntru.
  protected readonly filtered = computed(() => {
    const cats = this.selectedCategories();
    const min = this.minMinutes();
    const max = this.maxMinutes();
    const term = this.cauta()?.toLowerCase().trim();

    const result = this.allPosts()
      .filter((p) => cats.length === 0 || cats.includes(p.category))
      .filter((p) => min === null || p.readingMinutes >= min)
      .filter((p) => max === null || p.readingMinutes <= max)
      .filter((p) => !term || `${p.title} ${p.excerpt} ${p.keywords.join(' ')}`.toLowerCase().includes(term))
      .filter((p) => !this.materie() || p.keywords.includes(this.materie()!.toLowerCase()));

    // Sortarea: facem o copie ([...]) ca să nu schimbăm lista originală.
    const sorters: Record<SortOrder, (a: (typeof result)[0], b: (typeof result)[0]) => number> = {
      newest: (a, b) => b.publishedAt.localeCompare(a.publishedAt),
      oldest: (a, b) => a.publishedAt.localeCompare(b.publishedAt),
      az: (a, b) => a.title.localeCompare(b.title, 'ro'),
      za: (a, b) => b.title.localeCompare(a.title, 'ro'),
    };
    return [...result].sort(sorters[this.sort()]);
  });

  protected readonly totalPages = computed(() => Math.max(1, Math.ceil(this.filtered().length / this.pageSize)));
  protected readonly visible = computed(() => {
    const start = (this.page() - 1) * this.pageSize;
    return this.filtered().slice(start, start + this.pageSize);
  });
  protected readonly heading = computed(() => {
    if (this.materie()) return `Facultate: ${this.materie()!.toUpperCase()}`;
    if (this.cauta()) return `Rezultate pentru „${this.cauta()}”`;
    const cats = this.selectedCategories();
    if (cats.length === 1) return this.categories().find((c) => c.slug === cats[0])?.name ?? 'Din blog';
    return 'Toate articolele';
  });

  // ── Acțiunile filtrelor ──
  protected toggleCategory(slug: string, checked: boolean): void {
    this.selectedCategories.update((list) => (checked ? [...list, slug] : list.filter((s) => s !== slug)));
    this.page.set(1);
  }

  protected setMinutes(which: 'min' | 'max', value: string): void {
    const n = value === '' ? null : Number(value);
    (which === 'min' ? this.minMinutes : this.maxMinutes).set(Number.isNaN(n) ? null : n);
    this.page.set(1);
  }

  protected resetCategories(): void {
    this.selectedCategories.set([]);
    this.page.set(1);
  }

  protected resetMinutes(): void {
    this.minMinutes.set(null);
    this.maxMinutes.set(null);
    this.page.set(1);
  }

  protected changeSort(value: SortOrder): void {
    this.sort.set(value);
    this.page.set(1);
  }

  protected changePage(page: number): void {
    this.page.set(page);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }
}
