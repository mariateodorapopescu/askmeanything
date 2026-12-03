import { defaultImageJpg } from '../../core/categories';
import { Post } from '../../core/models/post';
import { DatePipe } from '@angular/common';
import { Component, effect, inject, input, signal } from '@angular/core';
import { toObservable, toSignal } from '@angular/core/rxjs-interop';
import { RouterLink } from '@angular/router';
import { switchMap } from 'rxjs';
import { PostsService } from '../../core/services/posts.service';
import { SeoService } from '../../core/seo/seo.service';
import { SITE } from '../../core/site.config';
import { Icon } from '../../shared/icon/icon';

/**
 * Pagina unui articol: /blog/:slug
 * input() „slug” vine direct din adresă. Când slug-ul se schimbă,
 * switchMap cere automat articolul nou de la serviciu.
 */
/** Imaginea pentru distribuire: poza articolului sau, dacă e o ilustrație SVG, varianta JPG a categoriei. */
function shareImage(p: Post): string {
  if (p.image.endsWith('.svg')) return defaultImageJpg(p.category);
  // Pozele încărcate sunt WebP; serverul face la încărcare și o copie JPG (email.jpg).
  if (p.image.startsWith('/uploads/') && p.image.endsWith('.webp')) return p.image.replace(/[^/]+$/, 'email.jpg');
  return p.image;
}

@Component({
  selector: 'app-post',
  imports: [RouterLink, DatePipe, Icon],
  templateUrl: './post.html',
  styleUrl: './post.scss',
})
export class PostPage {
  private readonly postsService = inject(PostsService);
  readonly slug = input.required<string>();

  protected readonly post = toSignal(
    toObservable(this.slug).pipe(switchMap((slug) => this.postsService.getPost(slug))),
  );
  protected readonly copied = signal(false);

  constructor() {
    // effect() rulează din nou de fiecare dată când se schimbă articolul.
    const seo = inject(SeoService);
    effect(() => {
      const p = this.post();
      if (!p) {
        seo.setPage({ title: 'Articolul nu există', noindex: true });
        return;
      }
      this.postsService.recordView(p.slug); // +1 vizualizare

      const path = `/blog/${p.slug}`;
      seo.setPage({
        title: p.title,
        description: p.excerpt,
        path,
        // Rețelele sociale nu arată SVG: pentru imaginile implicite trimitem varianta JPG.
        image: shareImage(p),
        type: 'article',
        publishedTime: p.publishedAt,
        keywords: p.keywords,
      });

      // BlogPosting: spune clar că pagina e un articol, cine l-a scris, când și despre ce.
      seo.setJsonLd('article', {
        '@type': 'BlogPosting',
        '@id': `${SITE.url}${path}#article`,
        mainEntityOfPage: `${SITE.url}${path}`,
        headline: p.title,
        description: p.excerpt,
        image: seo.absolute(shareImage(p)),
        datePublished: p.publishedAt,
        dateModified: p.publishedAt,
        author: { '@id': `${SITE.url}/#author`, '@type': 'Person', name: p.author },
        publisher: { '@id': `${SITE.url}/#author` },
        inLanguage: 'ro-RO',
        keywords: p.keywords.join(', '),
        articleSection: p.category,
        wordCount: p.readingMinutes * 200,
        timeRequired: `PT${p.readingMinutes}M`,
      });

      // Firimituri (breadcrumbs): Acasă › Blog › Articol. Google le poate arăta în rezultate.
      seo.setJsonLd('breadcrumbs', {
        '@type': 'BreadcrumbList',
        itemListElement: [
          { '@type': 'ListItem', position: 1, name: 'Acasă', item: SITE.url },
          { '@type': 'ListItem', position: 2, name: 'Blog', item: `${SITE.url}/blog` },
          { '@type': 'ListItem', position: 3, name: p.title, item: `${SITE.url}${path}` },
        ],
      });
    });
  }

  /** Butonul de share: folosește meniul de partajare al telefonului sau copiază linkul. */
  protected async share(): Promise<void> {
    const url = window.location.href;
    if (navigator.share) {
      await navigator.share({ title: this.post()?.title, url }).catch(() => undefined);
    } else {
      await navigator.clipboard.writeText(url);
      this.copied.set(true);
      setTimeout(() => this.copied.set(false), 2000);
    }
  }
}
