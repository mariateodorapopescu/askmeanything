import { DOCUMENT } from '@angular/common';
import { inject, Injectable } from '@angular/core';
import { Meta, Title } from '@angular/platform-browser';
import { SITE } from '../site.config';

export interface PageSeo {
  title: string;           // fără „· Ask Me Anything”, îl adăugăm noi
  description?: string;    // 140–160 de caractere e ideal pentru Google
  path?: string;           // ex. „/blog/coronita-de-toamna”; folosit pentru canonical
  image?: string;          // imaginea de la distribuire (Facebook, WhatsApp...)
  type?: 'website' | 'article';
  publishedTime?: string;  // doar la articole (dată ISO)
  keywords?: string[];
  noindex?: boolean;       // true = Google să nu arate pagina (cont, autentificare...)
}

/**
 * SEO = cum te găsesc Google și asistenții AI. Serviciul ăsta scrie în <head>:
 *  - <title> și <meta name="description"> (ce apare în rezultatele căutării);
 *  - <link rel="canonical"> (adresa „oficială” a paginii, ca să nu apară dubluri);
 *  - Open Graph și Twitter (cum arată linkul distribuit pe rețele sociale);
 *  - date structurate JSON-LD (o descriere a paginii pe care o înțeleg mașinile).
 */
@Injectable({ providedIn: 'root' })
export class SeoService {
  private readonly meta = inject(Meta);
  private readonly title = inject(Title);
  private readonly document = inject(DOCUMENT);

  setPage(page: PageSeo): void {
    const fullTitle = page.title === SITE.name ? SITE.name : `${page.title} · ${SITE.name}`;
    const description = page.description ?? SITE.description;
    const url = SITE.url + (page.path ?? this.document.location.pathname);
    const image = this.absolute(page.image ?? SITE.defaultImage);

    this.title.setTitle(fullTitle);
    this.setName('description', description);
    this.setName('robots', page.noindex ? 'noindex, nofollow' : 'index, follow, max-image-preview:large');
    this.setCanonical(url);

    // Open Graph: Facebook, WhatsApp, LinkedIn, Pinterest citesc aceste etichete.
    this.setProperty('og:site_name', SITE.name);
    this.setProperty('og:locale', 'ro_RO');
    this.setProperty('og:type', page.type ?? 'website');
    this.setProperty('og:title', fullTitle);
    this.setProperty('og:description', description);
    this.setProperty('og:url', url);
    this.setProperty('og:image', image);
    this.setName('twitter:card', 'summary_large_image');
    this.setName('twitter:title', fullTitle);
    this.setName('twitter:description', description);
    this.setName('twitter:image', image);

    if (page.type === 'article' && page.publishedTime) {
      this.setProperty('article:published_time', page.publishedTime);
      this.setProperty('article:author', SITE.author);
    } else {
      this.meta.removeTag("property='article:published_time'");
      this.meta.removeTag("property='article:author'");
    }

    if (page.keywords?.length) {
      this.setName('keywords', page.keywords.join(', '));
    } else {
      this.meta.removeTag("name='keywords'");
    }
  }

  /**
   * Pune (sau înlocuiește) un bloc de date structurate JSON-LD.
   * `id` deosebește blocurile între ele (ex. „article”, „breadcrumbs”).
   */
  setJsonLd(id: string, data: object): void {
    let script = this.document.getElementById(`ld-${id}`) as HTMLScriptElement | null;
    if (!script) {
      script = this.document.createElement('script');
      script.type = 'application/ld+json';
      script.id = `ld-${id}`;
      this.document.head.appendChild(script);
    }
    script.textContent = JSON.stringify({ '@context': 'https://schema.org', ...data });
  }

  /** Scoate toate blocurile JSON-LD ale paginii anterioare (păstrăm doar „site”). */
  clearPageJsonLd(): void {
    this.document.head
      .querySelectorAll('script[type="application/ld+json"]:not(#ld-site)')
      .forEach((el) => el.remove());
  }

  absolute(path: string): string {
    return /^https?:\/\//.test(path) || path.startsWith('data:') ? path : SITE.url + path;
  }

  private setName(name: string, content: string): void {
    this.meta.updateTag({ name, content });
  }

  private setProperty(property: string, content: string): void {
    this.meta.updateTag({ property, content });
  }

  private setCanonical(url: string): void {
    let link = this.document.querySelector('link[rel="canonical"]') as HTMLLinkElement | null;
    if (!link) {
      link = this.document.createElement('link');
      link.rel = 'canonical';
      this.document.head.appendChild(link);
    }
    link.href = url;
  }
}
