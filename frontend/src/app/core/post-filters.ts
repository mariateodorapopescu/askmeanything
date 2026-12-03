import { Post } from './models/post';
import { SERIES_NAMES } from './site.config';

/**
 * Bucăți folosite de ambele liste de articole: cea publică (/blog) și „Articolele mele” din cont.
 */

/** Grupele de timp de citire. */
export const DURATIONS = [
  { id: 'scurte', label: 'Scurte (1 min)', min: 0, max: 1 },
  { id: 'medii', label: 'Medii (2–5 min)', min: 2, max: 5 },
  { id: 'lungi', label: 'Lungi (6–10 min)', min: 6, max: 10 },
  { id: 'foarte-lungi', label: 'Foarte lungi (peste 10 min)', min: 11, max: Infinity },
] as const;

export function inDuration(post: Post, id: string): boolean {
  const d = DURATIONS.find((x) => x.id === id);
  return !!d && post.readingMinutes >= d.min && post.readingMinutes <= d.max;
}

/** Litere mici și fără diacritice, ca „relatie” să găsească și „relație”. */
export function normalize(text: string): string {
  return text.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
}

/** Fiecare cuvânt căutat trebuie să apară undeva în textele date. */
export function matchesSearch(term: string, ...texts: string[]): boolean {
  const words = normalize(term).split(/\s+/).filter(Boolean);
  if (!words.length) return true;
  const haystack = normalize(texts.join(' '));
  return words.every((w) => haystack.includes(w));
}

/** „serie-cum-stii-ca” → „Cum stii ca” (dacă seria nu are nume în SERIES_NAMES). */
export function seriesName(keyword: string): string {
  if (SERIES_NAMES[keyword]) return SERIES_NAMES[keyword];
  const words = keyword.replace(/^serie-/, '').replace(/-/g, ' ');
  return words.charAt(0).toUpperCase() + words.slice(1);
}

/** Seriile din listă, cu câte părți are fiecare. */
export function listSeries(posts: Post[]): { keyword: string; name: string; count: number }[] {
  const counts = new Map<string, number>();
  for (const p of posts) for (const k of p.keywords) if (k.startsWith('serie-')) counts.set(k, (counts.get(k) ?? 0) + 1);
  return [...counts].map(([keyword, count]) => ({ keyword, name: seriesName(keyword), count }));
}
