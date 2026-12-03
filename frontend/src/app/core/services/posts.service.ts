import { Injectable } from '@angular/core';
import { Observable, of } from 'rxjs';
import { CATEGORIES, POSTS } from '../mock/posts.mock';
import { Category, Post } from '../models/post';

/**
 * SINGURUL loc din aplicație care știe de unde vin articolele.
 *
 * Acum (Faza 1) le ia din posts.mock.ts. În Faza 2 schimbăm doar
 * interiorul metodelor, ca să ceară datele de la Flask cu HttpClient:
 *   return this.http.get<Post[]>('/api/posts');
 * Componentele care folosesc serviciul nu se schimbă deloc.
 *
 * Metodele returnează Observable (un „flux” de date care poate sosi mai târziu),
 * pentru că exact asta returnează și HttpClient.
 */
@Injectable({ providedIn: 'root' })
export class PostsService {
  /** Doar articolele publicate: ciornele nu apar pe site. */
  private published(): Post[] {
    return POSTS.filter((p) => p.status === 'published');
  }

  getPosts(category?: string): Observable<Post[]> {
    const posts = this.published();
    return of(category ? posts.filter((p) => p.category === category) : posts);
  }

  getLatest(count: number): Observable<Post[]> {
    return of(this.published().slice(0, count));
  }

  getFeatured(): Observable<Post[]> {
    const posts = this.published();
    return of(posts.filter((p) => p.featured).concat(posts.slice(1, 3)));
  }

  getPost(slug: string): Observable<Post | undefined> {
    return of(this.published().find((p) => p.slug === slug));
  }

  /** Toate articolele, inclusiv ciornele (pentru „Articolele mele” și editor). */
  getAllPosts(): Observable<Post[]> {
    return of(POSTS);
  }

  // ── Statistici ──
  // Faza 1: numărăm doar în memorie. Faza 2: POST /api/posts/<slug>/view și /click,
  // iar Flask adună în MongoDB (cu $inc, care mărește un număr direct în baza de date).

  /** Cineva a deschis articolul. Numărăm o singură dată pe tab, ca refresh-ul să nu umfle cifra. */
  recordView(slug: string): void {
    const key = `viewed:${slug}`;
    try {
      if (sessionStorage.getItem(key)) return;
      sessionStorage.setItem(key, '1');
    } catch {
      // fără sessionStorage numărăm la fiecare deschidere
    }
    const post = POSTS.find((p) => p.slug === slug);
    if (post) post.views++;
  }

  /** Cineva a dat click pe card (din prima pagină, blog etc.). */
  recordClick(slug: string): void {
    const post = POSTS.find((p) => p.slug === slug);
    if (post) post.clicks++;
  }

  getCategories(): Observable<Category[]> {
    return of(CATEGORIES);
  }

  // ── Pentru pagina „Articolele mele” ──
  // Faza 1: schimbăm doar lista din memorie, deci modificările dispar la refresh.
  // Faza 2: aceste metode vor trimite cereri la Flask (POST / PUT / DELETE /api/posts),
  // care salvează în MongoDB.

  /** Adaugă un articol nou (originalSlug lipsă) sau îl înlocuiește pe cel existent. */
  savePost(post: Post, originalSlug?: string): Observable<Post> {
    const index = originalSlug ? POSTS.findIndex((p) => p.slug === originalSlug) : -1;
    if (index >= 0) {
      POSTS[index] = post;
    } else {
      POSTS.unshift(post); // cel mai nou articol apare primul
    }
    return of(post);
  }

  deletePost(slug: string): Observable<void> {
    const index = POSTS.findIndex((p) => p.slug === slug);
    if (index >= 0) POSTS.splice(index, 1);
    return of(undefined);
  }

  /** Face din titlu o adresă: „Lumânări din ceară” → „lumanari-din-ceara”. */
  static slugify(title: string): string {
    return title
      .normalize('NFD') // desparte literele de diacritice (ă → a + ˘)
      .replace(/[\u0300-\u036f]/g, '') // și scoate diacriticele
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '');
  }
}
