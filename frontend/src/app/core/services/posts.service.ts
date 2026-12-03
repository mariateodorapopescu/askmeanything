import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { EMPTY, Observable, catchError, expand, map, of, reduce, shareReplay, throwError } from 'rxjs';
import { CATEGORIES, defaultImage } from '../categories';
import { AnalyticsService } from './analytics.service';
import { Category, Post } from '../models/post';

/** Așa trimite Flask un articol: cu „_” în nume (published_at), ca în Python. */
interface ApiPost {
  slug: string;
  title: string;
  excerpt: string;
  content?: string;
  content_html?: string;
  image: string;
  image_alt?: string;
  category: string;
  published_at: string;
  reading_minutes: number;
  author: string;
  featured?: boolean;
  keywords?: string[];
  status?: 'draft' | 'published';
  views?: number;
  clicks?: number;
}

interface ApiPage {
  articole: ApiPost[];
  pagina: number;
  pagini: number;
  total: number;
}

/** Ce trimite editorul la salvare (exact câmpurile pe care le acceptă serverul). */
export interface PostInput {
  title: string;
  slug: string;
  category: string;
  excerpt: string;
  content: string;
  keywords: string[];
  image: string;
  image_alt: string;
  status: 'draft' | 'published';
  featured: boolean;
}

/** Traduce forma de la Flask în forma folosită de componente. */
function toPost(p: ApiPost): Post {
  return {
    slug: p.slug,
    title: p.title,
    excerpt: p.excerpt,
    content: p.content ?? '',
    contentHtml: p.content_html,
    image: p.image || defaultImage(p.category), // fără poză: imaginea categoriei
    imageAlt: p.image_alt || p.title,
    category: p.category,
    publishedAt: p.published_at,
    readingMinutes: p.reading_minutes,
    author: p.author,
    featured: p.featured,
    keywords: p.keywords ?? [],
    status: p.status ?? 'published',
    views: p.views ?? 0,
    clicks: p.clicks ?? 0,
  };
}

/** Un mesaj de eroare în română, din răspunsul serverului. */
function friendlyError(err: HttpErrorResponse): Error {
  if (err.status === 0) return new Error('Serverul nu răspunde. Verifică dacă API-ul Flask e pornit.');
  if (err.status === 401) return new Error('Sesiunea a expirat. Intră din nou în cont.');
  if (err.status === 409) return new Error('Mai există un articol cu adresa asta. Alege alta.');
  if (err.status === 413) return new Error('Fișierul e prea mare (cel mult 10 MB).');
  if (err.status === 422) return new Error('Unele câmpuri nu sunt completate corect.');
  return new Error(err.error?.eroare ?? 'A apărut o eroare. Încearcă din nou.');
}

/**
 * SINGURUL loc din aplicație care știe de unde vin articolele: API-ul Flask.
 * Componentele primesc Observable-uri și nu știu nimic despre HTTP.
 */
@Injectable({ providedIn: 'root' })
export class PostsService {
  private readonly http = inject(HttpClient);
  private readonly analytics = inject(AnalyticsService);
  private published$?: Observable<Post[]>;

  /**
   * Toate articolele publicate (fără textul întreg), cerute o singură dată și ținute
   * minte (shareReplay). Serverul le dă câte 24 pe pagină, așa că cerem pagină după
   * pagină (expand) și le adunăm (reduce). Filtrele și sortarea se fac apoi în browser.
   */
  private published(): Observable<Post[]> {
    this.published$ ??= this.page(1).pipe(
      expand((res) => (res.pagina < res.pagini ? this.page(res.pagina + 1) : EMPTY)),
      reduce((all, res) => all.concat(res.articole.map(toPost)), [] as Post[]),
      catchError(() => of([] as Post[])), // fără server, site-ul arată „nu sunt articole”, nu se strică
      shareReplay(1),
    );
    return this.published$;
  }

  private page(n: number): Observable<ApiPage> {
    return this.http.get<ApiPage>('/api/posts', { params: { pagina: n, pe_pagina: 24 } });
  }

  /** După o modificare din admin, următoarea citire cere lista din nou. */
  private refresh(): void {
    this.published$ = undefined;
  }

  getPosts(category?: string): Observable<Post[]> {
    return this.published().pipe(map((posts) => (category ? posts.filter((p) => p.category === category) : posts)));
  }

  getLatest(count: number): Observable<Post[]> {
    return this.published().pipe(map((posts) => posts.slice(0, count)));
  }

  getFeatured(): Observable<Post[]> {
    return this.published().pipe(map((posts) => posts.filter((p) => p.featured).concat(posts.slice(1, 3))));
  }

  /** Un articol publicat, cu textul întreg (contentHtml). undefined dacă nu există. */
  getPost(slug: string): Observable<Post | undefined> {
    return this.http.get<ApiPost>(`/api/posts/${encodeURIComponent(slug)}`).pipe(
      map(toPost),
      catchError(() => of(undefined)),
    );
  }

  getCategories(): Observable<Category[]> {
    return of(CATEGORIES);
  }

  // ── Statistici: serverul adună cu $inc în MongoDB ──

  /** Cineva a deschis articolul. Numărăm o singură dată pe tab, ca refresh-ul să nu umfle cifra. */
  recordView(slug: string): void {
    const key = `viewed:${slug}`;
    try {
      if (sessionStorage.getItem(key)) return;
      sessionStorage.setItem(key, '1');
    } catch {
      // fără sessionStorage numărăm la fiecare deschidere
    }
    this.http.post(`/api/posts/${encodeURIComponent(slug)}/view`, null).subscribe({ error: () => undefined });
  }

  /** Cineva a dat click pe card (din prima pagină, blog etc.). */
  recordClick(slug: string): void {
    this.http.post(`/api/posts/${encodeURIComponent(slug)}/click`, null).subscribe({ error: () => undefined });
    this.analytics.click(slug); // și în statistici, cu pagina de pe care s-a dat click
  }

  // ── Administrare (cer să fii logată ca admin; cookie-ul și antetul CSRF merg automat) ──

  /** Toate articolele, inclusiv ciornele, cu statistici. */
  getAllPosts(): Observable<Post[]> {
    return this.http.get<ApiPost[]>('/api/admin/posts').pipe(
      map((list) => list.map(toPost)),
      catchError((err) => throwError(() => friendlyError(err))),
    );
  }

  /** Un articol pentru editor (cu textul Markdown, chiar dacă e ciornă). */
  getAdminPost(slug: string): Observable<Post> {
    return this.http.get<ApiPost>(`/api/admin/posts/${encodeURIComponent(slug)}`).pipe(
      map(toPost),
      catchError((err) => throwError(() => friendlyError(err))),
    );
  }

  /** Articol nou (fără originalSlug) sau editarea unuia existent. */
  savePost(post: PostInput, originalSlug?: string): Observable<Post> {
    const request = originalSlug
      ? this.http.put<ApiPost>(`/api/admin/posts/${encodeURIComponent(originalSlug)}`, post)
      : this.http.post<ApiPost>('/api/admin/posts', post);
    return this.done(request.pipe(map(toPost)));
  }

  /** Publică sau retrage (înapoi la ciornă) un articol. */
  setStatus(slug: string, status: 'draft' | 'published'): Observable<Post> {
    return this.done(this.http.patch<ApiPost>(`/api/admin/posts/${encodeURIComponent(slug)}/status`, { status }).pipe(map(toPost)));
  }

  deletePost(slug: string): Observable<void> {
    return this.done(this.http.delete<void>(`/api/admin/posts/${encodeURIComponent(slug)}`));
  }

  /** Trimite poza la server; primești adresa celei mai mari variante WebP. */
  uploadImage(file: File): Observable<string> {
    const body = new FormData();
    body.append('imagine', file);
    return this.http.post<{ src: string }>('/api/admin/uploads', body).pipe(
      map((res) => res.src),
      catchError((err) => throwError(() => friendlyError(err))),
    );
  }

  private done<T>(request: Observable<T>): Observable<T> {
    return request.pipe(
      map((value) => {
        this.refresh(); // lista publică s-a schimbat
        return value;
      }),
      catchError((err) => throwError(() => friendlyError(err))),
    );
  }

  /** Face din titlu o adresă: „Lumânări din ceară” → „lumanari-din-ceara”. */
  static slugify(title: string): string {
    return title
      .normalize('NFD') // desparte literele de diacritice (ă → a + ˘)
      .replace(/[̀-ͯ]/g, '') // și scoate diacriticele
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '');
  }
}
