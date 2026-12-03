import { Component, OnInit, computed, inject, input, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { Post } from '../../core/models/post';
import { PostInput, PostsService } from '../../core/services/posts.service';
import { defaultImage } from '../../core/categories';

/**
 * Editorul de articole: /cont/articole/nou (articol nou) și
 * /cont/articole/<slug>/editeaza (articol existent).
 *
 * În stânga: textul articolului. În dreapta: setările (stare, categorie,
 * cuvinte cheie, imagine) și, la editare, statisticile.
 *
 * Articolul se salvează în MongoDB prin Flask (POST/PUT /api/admin/posts). Imaginea se
 * trimite separat (POST /api/admin/uploads): serverul o micșorează în WebP și întoarce adresa.
 */
@Component({
  selector: 'app-post-editor',
  imports: [ReactiveFormsModule, RouterLink],
  templateUrl: './post-editor.html',
  styleUrl: './post-editor.scss',
})
export class PostEditor implements OnInit {
  private readonly postsService = inject(PostsService);
  private readonly router = inject(Router);

  /** Vine din adresă (/cont/articole/<slug>/editeaza). Lipsește la articol nou. */
  readonly slug = input<string>();

  protected readonly categories = toSignal(this.postsService.getCategories(), { initialValue: [] });

  /** Articolul editat, așa cum e salvat pe server (undefined dacă e unul nou). */
  protected readonly original = signal<Post | undefined>(undefined);
  protected readonly saving = signal(false);
  protected readonly uploading = signal(false);
  protected readonly saveError = signal('');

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
  /** Poza încărcată ('' = fără poză: se folosește ilustrația categoriei). */
  protected readonly image = signal('');
  private readonly categoryValue = signal('');
  /** Ce se vede în previzualizare: poza ta sau imaginea implicită a categoriei. */
  protected readonly preview = computed(() => this.image() || defaultImage(this.categoryValue()));
  protected readonly imageError = signal('');
  protected readonly slugTaken = signal(false);

  // Cât timp n-ai schimbat tu adresa, ea se face singură din titlu.
  private slugEditedByHand = false;

  // Conținutul ca signal, ca să calculăm din el numărul de cuvinte.
  private readonly contentText = signal('');
  protected readonly wordCount = computed(() => this.contentText().trim().split(/\s+/).filter(Boolean).length);
  /** ~200 de cuvinte pe minut, minimum 1 minut. */
  protected readonly readingMinutes = computed(() => Math.max(1, Math.round(this.wordCount() / 200)));

  ngOnInit(): void {
    const slug = this.slug();
    if (!slug) return;
    // La editare: cerem articolul de la server și îl punem în formular.
    this.postsService.getAdminPost(slug).subscribe({
      next: (p) => this.fill(p),
      error: (err: Error) => this.saveError.set(err.message),
    });
  }

  private fill(p: Post): void {
    this.original.set(p);
    this.form.setValue({
      title: p.title,
      slug: p.slug,
      category: p.category,
      excerpt: p.excerpt,
      content: p.content,
      imageAlt: p.imageAlt,
      status: p.status,
      featured: !!p.featured,
    });
    this.keywords.set([...p.keywords]);
    // Imaginile implicite (ilustrațiile) nu se salvează: articolul rămâne „fără poză”.
    this.image.set(p.image.startsWith('/images/default/') ? '' : p.image);
    this.categoryValue.set(p.category);
    this.contentText.set(p.content);
    this.slugEditedByHand = true; // la editare, nu schimbăm adresa singuri
  }

  constructor() {
    this.form.controls.title.valueChanges.subscribe((title) => {
      if (!this.slugEditedByHand) this.form.controls.slug.setValue(PostsService.slugify(title));
    });
    this.form.controls.content.valueChanges.subscribe((v) => this.contentText.set(v));
    this.form.controls.category.valueChanges.subscribe((v) => this.categoryValue.set(v));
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
  /** Trimitem poza la server; o arătăm după ce serverul a micșorat-o și a salvat-o. */
  protected onImagePicked(event: Event): void {
    const input = event.target as HTMLInputElement;
    const file = input.files?.[0];
    this.imageError.set('');
    if (!file) return;
    if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) {
      this.imageError.set('Alege o poză JPG, PNG sau WebP.');
      return;
    }
    if (file.size > 10 * 1024 * 1024) {
      this.imageError.set('Imaginea e prea mare: cel mult 10 MB.');
      return;
    }
    this.uploading.set(true);
    this.postsService.uploadImage(file).subscribe({
      next: (src) => {
        this.image.set(src);
        this.uploading.set(false);
      },
      error: (err: Error) => {
        this.imageError.set(err.message);
        this.uploading.set(false);
      },
    });
    input.value = ''; // ca să poți alege din nou același fișier
  }

  // ── Salvare ──
  protected save(status: 'draft' | 'published'): void {
    this.form.controls.status.setValue(status);
    const v = this.form.getRawValue();

    this.slugTaken.set(false);
    this.saveError.set('');

    if (this.form.invalid) {
      this.form.markAllAsTouched();
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }

    const original = this.original();
    if (status === 'published' && original?.status !== 'published') {
      if (!confirm('Publici articolul? Abonații la newsletter primesc un email cu el.')) return;
    }
    const post: PostInput = {
      slug: v.slug,
      title: v.title,
      category: v.category,
      excerpt: v.excerpt,
      content: v.content,
      image: this.image().startsWith('/uploads/') || this.image().startsWith('/images/post-') ? this.image() : '',
      image_alt: v.imageAlt || v.title,
      featured: v.featured,
      keywords: this.keywords(),
      status,
    };
    this.saving.set(true);
    this.postsService.savePost(post, original?.slug).subscribe({
      next: () => this.router.navigate(['/cont/articole']),
      error: (err: Error) => {
        this.saving.set(false);
        if (err.message.includes('adresa')) this.slugTaken.set(true);
        else this.saveError.set(err.message);
        window.scrollTo({ top: 0, behavior: 'smooth' });
      },
    });
  }

  protected showError(field: keyof typeof this.form.controls): boolean {
    const c = this.form.controls[field];
    return c.invalid && c.touched;
  }
}
