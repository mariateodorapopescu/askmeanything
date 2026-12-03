import { DatePipe } from '@angular/common';
import { Component, inject, OnDestroy, OnInit, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Meta } from '@angular/platform-browser';
import { RouterLink } from '@angular/router';
import { Post } from '../../core/models/post';
import { PostsService } from '../../core/services/posts.service';
import { Reveal } from '../../shared/reveal/reveal';

/**
 * „Articolele mele”: pagina de adrese din temă, refolosită pentru articole.
 *   temă: „Add a new address” → la noi: „Adaugă un articol nou”
 *   temă: o adresă cu Edit / Delete → la noi: un articol cu Editează / Șterge
 *   temă: „Set as default address” → la noi: „Recomandat pe prima pagină”
 *
 * Faza 1: modificările stau doar în memorie și dispar la refresh.
 * Faza 2: se salvează în MongoDB prin Flask, iar pagina cere să fii logată.
 */
@Component({
  selector: 'app-my-posts',
  imports: [ReactiveFormsModule, RouterLink, DatePipe, Reveal],
  templateUrl: './my-posts.html',
  styleUrl: './my-posts.scss',
})
export class MyPosts implements OnInit, OnDestroy {
  private readonly postsService = inject(PostsService);
  private readonly meta = inject(Meta);

  protected readonly categories = toSignal(this.postsService.getCategories(), { initialValue: [] });
  protected readonly posts = signal<Post[]>([]);

  // Formularul e ascuns până apeși „Adaugă” sau „Editează”.
  protected readonly formOpen = signal(false);
  // Slug-ul articolului pe care îl editezi, sau null dacă adaugi unul nou.
  protected readonly editing = signal<string | null>(null);

  protected readonly form = inject(FormBuilder).nonNullable.group({
    title: ['', Validators.required],
    category: ['', Validators.required],
    excerpt: ['', Validators.required],
    content: ['', [Validators.required, Validators.minLength(20)]],
    image: ['/images/post-1.svg'],
    readingMinutes: [5, [Validators.required, Validators.min(1)]],
    featured: [false],
  });

  ngOnInit(): void {
    this.meta.updateTag({ name: 'robots', content: 'noindex' });
    this.reload();
  }

  ngOnDestroy(): void {
    this.meta.removeTag("name='robots'");
  }

  protected openNew(): void {
    this.editing.set(null);
    this.form.reset();
    this.formOpen.set(true);
  }

  protected openEdit(post: Post): void {
    this.editing.set(post.slug);
    this.form.setValue({
      title: post.title,
      category: post.category,
      excerpt: post.excerpt,
      content: post.content.join('\n\n'), // paragrafele, despărțite de un rând gol
      image: post.image,
      readingMinutes: post.readingMinutes,
      featured: !!post.featured,
    });
    this.formOpen.set(true);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  protected cancel(): void {
    this.formOpen.set(false);
    this.editing.set(null);
  }

  protected save(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    const v = this.form.getRawValue();
    const original = this.posts().find((p) => p.slug === this.editing());
    const post: Post = {
      slug: original?.slug ?? PostsService.slugify(v.title),
      title: v.title,
      category: v.category,
      excerpt: v.excerpt,
      content: v.content.split(/\n\s*\n/).map((p) => p.trim()).filter(Boolean),
      image: v.image || '/images/post-1.svg',
      imageAlt: v.title,
      publishedAt: original?.publishedAt ?? new Date().toISOString().slice(0, 10),
      readingMinutes: v.readingMinutes,
      author: original?.author ?? 'Autoarea',
      featured: v.featured,
    };
    this.postsService.savePost(post, this.editing() ?? undefined).subscribe(() => {
      this.cancel();
      this.reload();
    });
  }

  protected remove(post: Post): void {
    // confirm() e fereastra simplă a browserului cu „OK / Anulează”.
    if (!confirm(`Ștergi articolul „${post.title}”?`)) return;
    this.postsService.deletePost(post.slug).subscribe(() => this.reload());
  }

  protected categoryName(slug: string): string {
    return this.categories().find((c) => c.slug === slug)?.name ?? slug;
  }

  protected showError(field: 'title' | 'category' | 'excerpt' | 'content' | 'readingMinutes'): boolean {
    const c = this.form.controls[field];
    return c.invalid && c.touched;
  }

  private reload(): void {
    this.postsService.getPosts().subscribe((list) => this.posts.set([...list]));
  }
}
