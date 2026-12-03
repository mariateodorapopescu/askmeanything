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
  getPosts(category?: string): Observable<Post[]> {
    const posts = category ? POSTS.filter((p) => p.category === category) : POSTS;
    return of(posts);
  }

  getLatest(count: number): Observable<Post[]> {
    return of(POSTS.slice(0, count));
  }

  getFeatured(): Observable<Post[]> {
    return of(POSTS.filter((p) => p.featured).concat(POSTS.slice(1, 3)));
  }

  getPost(slug: string): Observable<Post | undefined> {
    return of(POSTS.find((p) => p.slug === slug));
  }

  getCategories(): Observable<Category[]> {
    return of(CATEGORIES);
  }
}
