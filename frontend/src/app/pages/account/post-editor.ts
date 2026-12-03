import { Component, computed, effect, inject, input, OnDestroy, OnInit, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Meta } from '@angular/platform-browser';
import { Router, RouterLink } from '@angular/router';
import { Post } from '../../core/models/post';
import { PostsService } from '../../core/services/posts.service';

/**
 * Editorul de articole: /cont/articole/nou (articol nou) și
 * /cont/articole/<slug>/editeaza (articol existent).
 *
 * În stânga: textul articolului. În dreapta: setările (stare, categorie,
 * cuvinte cheie, imagine) și, la editare, statisticile.
 *
 * Faza 1: salvăm în memorie (dispare la refresh), imaginea încărcată e citită
 * în browser. Faza 2: Flask primește articolul (POST/PUT /api/posts) și imaginea
 * (POST /api/uploads) și le salvează.
 */
@Component({
  selector: 'app-post-editor',
  imports: [ReactiveFormsModule, RouterLink],
  templateUrl: './post-editor.html',
  styleUrl: './post-editor.scss',
})
export class PostEditor implements OnInit, OnDestroy {
  private readonly postsService = inject(PostsService);
  private readonly router = inject(Router);
  private readonly meta = inject(Meta);

  /** Vine din adresă (/cont/articole/<slug>/editeaza). Lipsește la articol nou. */
  readonly slug = input<string>();

  protected readonly categories = toSignal(this.postsService.getCategories(), { initialValue: [] });
  private readonly allPosts = toSignal(this.postsService.getAllPosts(), { initialValue: [] as Post[] });

  /** Articolul editat (undefined dacă e unul nou). */
  protected readonly original = computed(() => this.allPosts().find((p) => p.slug === this.slug()));

  protected readonly form = inject(FormBuilder).nonNullable.group({
    title: ['', Validators.required],
    slug: ['', [Validators.required, Validators.pattern(/^[a-z0-9]+(?:-[a-z0-9]+)*$/)]],
    category: ['', Validators.required],
    excerpt: ['', [Validators.required, Validators.maxLength(200)]],
    content: ['', [Validators.required, Validators.minLength(20)]],
    imageAlt: [''],
    status: ['draft' as 'draft' | 'published'],
    featured: [false],
  });

  protected readonly keywords = signal<string[]>([]);
  protected readonly image = signal('/images/post-1.svg');
  protected readonly imageError = signal('');
  protected readonly slugTaken = signal(false);

  // Cât timp n-ai schimbat tu adresa, ea se face singură din titlu.
  private slugEditedByHand = false;

  // Conținutul ca signal, ca să calculăm din el numărul de cuvinte.
  private readonly contentText = signal('');
  protected readonly wordCount = computed(() => this.contentText().trim().split(/\s+/).filter(Boolean).length);
  /** ~200 de cuvinte pe minut, minimum 1 minut. */
  protected readonly readingMinutes = computed(() => Math.max(1, Math.round(this.wordCount() / 200)));

  constructor() {
    // Când se încarcă articolul de editat, punem datele lui în formular.
    effect(() => {
      const p = this.original();
      if (!p) return;
      this.form.setValue({
        title: p.title,
        slug: p.slug,
        category: p.category,
        excerpt: p.excerpt,
        content: p.content.join('\n\n'),
        imageAlt: p.imageAlt,
        status: p.status,
        featured: !!p.featured,
      });
      this.keywords.set([...p.keywords]);
      this.image.set(p.image);
      this.contentText.set(this.form.controls.content.value);
      this.slugEditedByHand = true; // la editare, nu schimbăm adresa singuri
    });

    this.form.controls.title.valueChanges.subscribe((title) => {
      if (!this.slugEditedByHand) this.form.controls.slug.setValue(PostsService.slugify(title));
    });
    this.form.controls.content.valueChanges.subscribe((v) => this.contentText.set(v));
  }

  ngOnInit(): void {
    this.meta.updateTag({ name: 'robots', content: 'noindex' });
  }

  ngOnDestroy(): void {
    this.meta.removeTag("name='robots'");
  }

  protected onSlugInput(): void {
    this.slugEditedByHand = true;
  }

  // ── Cuvinte cheie ──
  /** Enter sau virgulă adaugă cuvântul; Backspace pe câmp gol îl șterge pe ultimul. */
  protected onKeywordKey(event: KeyboardEvent, input: HTMLInputElement): void {
    if (event.key === 'Enter' || event.key === ',') {
      event.preventDefault();
      this.addKeyword(input);
    } else if (event.key === 'Backspace' && !input.value) {
      this.keywords.update((list) => list.slice(0, -1));
    }
  }

  protected addKeyword(input: HTMLInputElement): void {
    const word = input.value.trim().toLowerCase();
    if (word && !this.keywords().includes(word)) this.keywords.update((list) => [...list, word]);
    input.value = '';
  }

  protected removeKeyword(word: string): void {
    this.keywords.update((list) => list.filter((k) => k !== word));
  }

  // ── Imaginea ──
  /** Citim poza aleasă și o arătăm imediat (FileReader e un API al browserului). */
  protected onImagePicked(event: Event): void {
    const file = (event.target as HTMLInputElement).files?.[0];
    this.imageError.set('');
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      this.imageError.set('Alege un fișier imagine (JPG, PNG, WebP, SVG).');
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      this.imageError.set('Imaginea e prea mare: cel mult 5 MB.');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => this.image.set(reader.result as string);
    reader.readAsDataURL(file);
  }

  // ── Salvare ──
  protected save(status: 'draft' | 'published'): void {
    this.form.controls.status.setValue(status);
    const v = this.form.getRawValue();

    // Adresa trebuie să fie unică (în afară de articolul pe care îl editezi).
    this.slugTaken.set(this.allPosts().some((p) => p.slug === v.slug && p.slug !== this.original()?.slug));

    if (this.form.invalid || this.slugTaken()) {
      this.form.markAllAsTouched();
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }

    const original = this.original();
    const post: Post = {
      slug: v.slug,
      title: v.title,
      category: v.category,
      excerpt: v.excerpt,
      content: v.content.split(/\n\s*\n/).map((p) => p.trim()).filter(Boolean),
      image: this.image(),
      imageAlt: v.imageAlt || v.title,
      publishedAt: original?.publishedAt ?? new Date().toISOString().slice(0, 10),
      readingMinutes: this.readingMinutes(),
      author: original?.author ?? 'Autoarea',
      featured: v.featured,
      keywords: this.keywords(),
      status: v.status,
      views: original?.views ?? 0,
      clicks: original?.clicks ?? 0,
    };
    this.postsService.savePost(post, original?.slug).subscribe(() => this.router.navigate(['/cont/articole']));
  }

  protected showError(field: keyof typeof this.form.controls): boolean {
    const c = this.form.controls[field];
    return c.invalid && c.touched;
  }
}
