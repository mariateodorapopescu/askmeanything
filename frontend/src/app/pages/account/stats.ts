import { DatePipe, DecimalPipe } from '@angular/common';
import { HttpClient } from '@angular/common/http';
import { Component, computed, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { CATEGORIES } from '../../core/categories';

interface Row {
  name: string;
  n: number;
}

interface Stats {
  days: number;
  totals: {
    views: number;
    visits: number;
    clicks: number;
    pages_per_visit: number;
    views_change: number | null;
    conversion: number;
  };
  series: { day: string; n: number }[];
  posts: { slug: string; title: string; category: string | null; views: number; clicks: number }[];
  categories: Row[];
  sources: Row[];
  mediums: Row[];
  campaigns: Row[];
  devices: Row[];
  landing_pages: Row[];
  newsletter: {
    active: number;
    pending: number;
    joined: number;
    left: number;
    churn: number;
    net: number;
    reasons: Row[];
    sources: Row[];
  };
}

const REASONS: Record<string, string> = {
  'prea-multe': 'Prea multe emailuri',
  'nu-mai-e-relevant': 'Nu mai e interesant',
  'nu-m-am-abonat': 'Nu-și amintește abonarea',
  'one-click': 'Butonul din Gmail / Apple Mail',
  altul: 'Alt motiv',
};

/**
 * /cont/statistici  Pagina ta de statistici: câți oameni citesc, ce citesc,
 * de unde vin și cum merge newsletterul. Cifrele vin de la GET /api/admin/stats.
 */
@Component({
  selector: 'app-stats',
  imports: [RouterLink, DecimalPipe, DatePipe],
  templateUrl: './stats.html',
  styleUrl: './stats.scss',
})
export class StatsPage {
  private readonly http = inject(HttpClient);

  protected readonly periods = [
    { days: 7, label: '7 zile' },
    { days: 30, label: '30 de zile' },
    { days: 90, label: '3 luni' },
    { days: 365, label: 'un an' },
  ];
  protected readonly days = signal(30);
  protected readonly stats = signal<Stats | null>(null);
  protected readonly error = signal('');

  /** Cea mai mare valoare din grafic: barele se desenează în procente din ea. */
  protected readonly maxDay = computed(() => Math.max(1, ...(this.stats()?.series.map((d) => d.n) ?? [1])));

  /** Pe un an sunt prea multe bare: le adunăm pe săptămâni. */
  protected readonly bars = computed(() => {
    const series = this.stats()?.series ?? [];
    if (series.length <= 90) return series;
    const weeks: { day: string; n: number }[] = [];
    for (let i = 0; i < series.length; i += 7) {
      const chunk = series.slice(i, i + 7);
      weeks.push({ day: chunk[0].day, n: chunk.reduce((s, d) => s + d.n, 0) });
    }
    return weeks;
  });
  protected readonly maxBar = computed(() => Math.max(1, ...this.bars().map((d) => d.n)));

  constructor() {
    this.load(30);
  }

  protected load(days: number): void {
    this.days.set(days);
    this.error.set('');
    this.http.get<Stats>('/api/admin/stats', { params: { zile: days } }).subscribe({
      next: (s) => this.stats.set(s),
      error: () => this.error.set('Nu am putut încărca statisticile. Verifică dacă serverul e pornit și dacă ești logată.'),
    });
  }

  /** Lățimea unei bare dintr-o listă, în procente din cea mai mare. */
  protected width(row: Row, rows: Row[]): number {
    const max = Math.max(1, ...rows.map((r) => r.n));
    return Math.round((row.n / max) * 100);
  }

  protected categoryName(slug: string | null): string {
    return CATEGORIES.find((c) => c.slug === slug)?.name ?? slug ?? '';
  }

  protected reasonName(key: string): string {
    return REASONS[key] ?? key;
  }

  protected ctr(views: number, clicks: number): number {
    return views ? Math.round((clicks / views) * 100) : 0;
  }
}
