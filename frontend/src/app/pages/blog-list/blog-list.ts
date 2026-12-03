import { Reveal } from '../../shared/reveal/reveal';
import { Component, computed, effect, inject, input, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { Post } from '../../core/models/post';
import { PostsService } from '../../core/services/posts.service';
import { SERIES_NAMES, SUBJECTS } from '../../core/site.config';
import { CollageBanner } from '../../sections/collage-banner/collage-banner';
import { FilterDropdown } from '../../shared/filter-dropdown/filter-dropdown';
import { Icon } from '../../shared/icon/icon';
import { Pagination } from '../../shared/pagination/pagination';
import { PostCard } from '../../shared/post-card/post-card';

type SortOrder = 'newest' | 'oldest' | 'az' | 'za' | 'short' | 'long';

/** Grupele de timp de citire (bifezi una sau mai multe). */
const DURATIONS = [
  { id: 'scurte', label: 'Scurte (1 min)', min: 0, max: 1 },
  { id: 'medii', label: 'Medii (2–5 min)', min: 2, max: 5 },
  { id: 'lungi', label: 'Lungi (6–10 min)', min: 6, max: 10 },
  { id: 'foarte-lungi', label: 'Foarte lungi (peste 10 min)', min: 11, max: Infinity },
] as const;

/** Litere mici și fără diacritice, ca „relatie” să găsească și „relație”. */
function normalize(text: string): string {
  return text.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
}

/** „serie-cum-stii-ca” → „Cum stii ca” (dacă seria nu are nume în SERIES_NAMES). */
function seriesName(keyword: string): string {
  if (SERIES_NAMES[keyword]) return SERIES_NAMES[keyword];
  const words = keyword.replace(/^serie-/, '').replace(/-/g, ' ');
  return words.charAt(0).toUpperCase() + words.slice(1);
}

/**
 * Lista de articole: căutare, filtre (categorie, timp de citire, materie, serie),
 * sortare și paginare, ca pagina de produse a temei.
 *
 * input() „categorie”, „cauta” și „materie” vin direct din adresă (?categorie=qa, ?cauta=...),
 * datorită opțiunii withComponentInputBinding() din app.config.ts.
 * Totul se filtrează în browser: lista cu toate articolele (fără textul lor) vine o singură dată.
 */
@Component({
  selector: 'app-blog-list',
  imports: [CollageBanner, PostCard, Pagination, FilterDropdown, FormsModule, Icon, Reveal],
  templateUrl: './blog-list.html',
  styleUrl: './blog-list.scss',
})
export class BlogList {
  private readonly postsService = inject(PostsService);
  private readonly router = inject(Router);
  readonly categorie = input<string>();
  readonly cauta = input<string>(); // textul căutat (din header sau din căsuța de pe pagină)
  readonly materie = input<string>(); // Facultate → o materie: cuvântul cheie exact (ex. „uso”)

  private readonly allPosts = toSignal(this.postsService.getPosts(), { initialValue: [] });
  protected readonly categories = toSignal(this.postsService.getCategories(), { initialValue: [] });
  protected readonly durations = DURATIONS;

  // ── Starea filtrelor ──
  protected readonly term = signal('');
  protected readonly selectedCategories = signal<string[]>([]);
  protected readonly selectedDurations = signal<string[]>([]);
  protected readonly minMinutes = signal<number | null>(null);
  protected readonly maxMinutes = signal<number | null>(null);
  protected readonly selectedSubjects = signal<string[]>([]);
  protected readonly selectedSeries = signal<string[]>([]);
  protected readonly sort = signal<SortOrder>('newest');

  protected readonly pageSize = 6; // articole pe pagină
  protected readonly page = signal(1);
  private searchTimer?: ReturnType<typeof setTimeout>;

  constructor() {
    // Ce vine din adresă (meniu, căutarea din header) se bifează în filtre.
    effect(() => {
      const cat = this.categorie();
      this.selectedCategories.set(cat ? [cat] : []);
      this.page.set(1);
    });
    effect(() => {
      const subject = this.materie()?.toLowerCase();
      this.selectedSubjects.set(subject ? [subject] : []);
      this.page.set(1);
    });
    effect(() => {
      this.term.set(this.cauta() ?? '');
      this.page.set(1);
    });
  }

  // ── Opțiunile filtrelor, cu numărul de articole din paranteză ──
  private count(test: (p: Post) => boolean): number {
    return this.allPosts().filter(test).length;
  }

  protected readonly categoryCounts = computed(() => {
    const counts: Record<string, number> = {};
    for (const p of this.allPosts()) counts[p.category] = (counts[p.category] ?? 0) + 1;
    return counts;
  });

  protected readonly durationCounts = computed(() =>
    Object.fromEntries(DURATIONS.map((d) => [d.id, this.count((p) => p.readingMinutes >= d.min && p.readingMinutes <= d.max)])),
  );

  /** Materiile care au măcar un articol. */
  protected readonly subjects = computed(() =>
    SUBJECTS.map((s) => ({ ...s, count: this.count((p) => p.keywords.includes(s.subject)) })).filter((s) => s.count > 0),
  );

  /** Seriile (articole lungi sparte în mai multe părți), după cuvântul cheie „serie-...”. */
  protected readonly series = computed(() => {
    const counts = new Map<string, number>();
    for (const p of this.allPosts())
      for (const k of p.keywords) if (k.startsWith('serie-')) counts.set(k, (counts.get(k) ?? 0) + 1);
    return [...counts].map(([keyword, count]) => ({ keyword, name: seriesName(keyword), count }));
  });

  /** Cel mai lung articol, în minute (ca „The highest price is ...” din temă). */
  protected readonly longest = computed(() => Math.max(0, ...this.allPosts().map((p) => p.readingMinutes)));

  protected summary(n: number): string {
    return n === 0 ? 'Nimic bifat' : n === 1 ? '1 selectată' : `${n} selectate`;
  }

  // computed() recalculează automat când se schimbă ce citește înăuntru.
  protected readonly filtered = computed(() => {
    const cats = this.selectedCategories();
    const groups = DURATIONS.filter((d) => this.selectedDurations().includes(d.id));
    const min = this.minMinutes();
    const max = this.maxMinutes();
    const subjects = this.selectedSubjects();
    const series = this.selectedSeries();
    // Fiecare cuvânt căutat trebuie să apară undeva (titlu, rezumat, cuvinte cheie, categorie).
    const words = normalize(this.term()).split(/\s+/).filter(Boolean);
    const catName = (slug: string) => this.categories().find((c) => c.slug === slug)?.name ?? '';

    const result = this.allPosts()
      .filter((p) => cats.length === 0 || cats.includes(p.category))
      .filter((p) => groups.length === 0 || groups.some((d) => p.readingMinutes >= d.min && p.readingMinutes <= d.max))
      .filter((p) => min === null || p.readingMinutes >= min)
      .filter((p) => max === null || p.readingMinutes <= max)
      .filter((p) => subjects.length === 0 || subjects.some((s) => p.keywords.includes(s)))
      .filter((p) => series.length === 0 || series.some((s) => p.keywords.includes(s)))
      .filter((p) => {
        if (!words.length) return true;
        const haystack = normalize(`${p.title} ${p.excerpt} ${p.keywords.join(' ')} ${catName(p.category)}`);
        return words.every((w) => haystack.includes(w));
      });

    // Sortarea: facem o copie ([...]) ca să nu schimbăm lista originală.
    const sorters: Record<SortOrder, (a: Post, b: Post) => number> = {
      newest: (a, b) => b.publishedAt.localeCompare(a.publishedAt),
      oldest: (a, b) => a.publishedAt.localeCompare(b.publishedAt),
      az: (a, b) => a.title.localeCompare(b.title, 'ro'),
      za: (a, b) => b.title.localeCompare(a.title, 'ro'),
      short: (a, b) => a.readingMinutes - b.readingMinutes || b.publishedAt.localeCompare(a.publishedAt),
      long: (a, b) => b.readingMinutes - a.readingMinutes || b.publishedAt.localeCompare(a.publishedAt),
    };
    return [...result].sort(sorters[this.sort()]);
  });

  protected readonly totalPages = computed(() => Math.max(1, Math.ceil(this.filtered().length / this.pageSize)));
  protected readonly visible = computed(() => {
    const start = (this.page() - 1) * this.pageSize;
    return this.filtered().slice(start, start + this.pageSize);
  });
  protected readonly heading = computed(() => {
    const subjects = this.selectedSubjects();
    if (subjects.length === 1) return `Facultate: ${subjects[0].toUpperCase()}`;
    if (this.cauta()) return `Rezultate pentru „${this.cauta()}”`;
    const cats = this.selectedCategories();
    if (cats.length === 1) return this.categories().find((c) => c.slug === cats[0])?.name ?? 'Din blog';
    return 'Toate articolele';
  });

  /** Filtrele active, ca etichete cu „×” deasupra listei. */
  protected readonly chips = computed(() => {
    const chips: { label: string; remove: () => void }[] = [];
    if (this.term().trim()) chips.push({ label: `„${this.term().trim()}”`, remove: () => this.search('') });
    for (const slug of this.selectedCategories())
      chips.push({ label: this.categories().find((c) => c.slug === slug)?.name ?? slug, remove: () => this.toggle(this.selectedCategories, slug, false) });
    for (const id of this.selectedDurations())
      chips.push({ label: DURATIONS.find((d) => d.id === id)!.label, remove: () => this.toggle(this.selectedDurations, id, false) });
    if (this.minMinutes() !== null || this.maxMinutes() !== null)
      chips.push({ label: `${this.minMinutes() ?? 0}–${this.maxMinutes() ?? '…'} min`, remove: () => this.resetRange() });
    for (const s of this.selectedSubjects())
      chips.push({ label: s.toUpperCase(), remove: () => this.toggle(this.selectedSubjects, s, false) });
    for (const k of this.selectedSeries())
      chips.push({ label: `Seria: ${seriesName(k)}`, remove: () => this.toggle(this.selectedSeries, k, false) });
    return chips;
  });

  // ── Acțiunile filtrelor ──
  /** Bifează / debifează o opțiune dintr-un filtru. */
  protected toggle(list: ReturnType<typeof signal<string[]>>, value: string, checked: boolean): void {
    list.update((items) => (checked ? [...items, value] : items.filter((v) => v !== value)));
    this.page.set(1);
  }

  protected clear(list: ReturnType<typeof signal<string[]>>): void {
    list.set([]);
    this.page.set(1);
  }

  /** Căutarea de pe pagină: lista se schimbă imediat; adresa (?cauta=...) după o mică pauză. */
  protected search(value: string): void {
    this.term.set(value);
    this.page.set(1);
    clearTimeout(this.searchTimer);
    this.searchTimer = setTimeout(() => {
      this.router.navigate([], { queryParams: { cauta: value.trim() || null }, queryParamsHandling: 'merge', replaceUrl: true });
    }, 400);
  }

  protected setMinutes(which: 'min' | 'max', value: string): void {
    const n = value === '' ? null : Number(value);
    (which === 'min' ? this.minMinutes : this.maxMinutes).set(Number.isNaN(n) ? null : n);
    this.page.set(1);
  }

  protected resetDurations(): void {
    this.selectedDurations.set([]);
    this.resetRange();
  }

  protected resetRange(): void {
    this.minMinutes.set(null);
    this.maxMinutes.set(null);
    this.page.set(1);
  }

  protected resetAll(): void {
    for (const list of [this.selectedCategories, this.selectedDurations, this.selectedSubjects, this.selectedSeries]) list.set([]);
    this.resetRange();
    this.search('');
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
