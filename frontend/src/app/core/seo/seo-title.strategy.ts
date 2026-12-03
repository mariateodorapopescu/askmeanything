import { inject, Injectable } from '@angular/core';
import { ActivatedRouteSnapshot, RouterStateSnapshot, TitleStrategy } from '@angular/router';
import { SITE } from '../site.config';
import { SeoService } from './seo.service';

/**
 * La fiecare schimbare de pagină, Angular cheamă această clasă.
 * Luăm din app.routes.ts titlul (title) și datele SEO (data: { description, noindex })
 * și le punem în <head> prin SeoService.
 *
 * Paginile care știu mai mult despre ele (articolul) pun singure SEO-ul lor
 * și au în rută `data: { seoFromPage: true }`, ca să nu le suprascriem aici.
 */
@Injectable()
export class SeoTitleStrategy extends TitleStrategy {
  private readonly seo = inject(SeoService);

  override updateTitle(state: RouterStateSnapshot): void {
    let route: ActivatedRouteSnapshot = state.root;
    while (route.firstChild) route = route.firstChild;

    if (route.data['seoFromPage']) return;
    this.seo.clearPageJsonLd(); // datele structurate ale paginii anterioare nu mai sunt valabile

    this.seo.setPage({
      title: this.buildTitle(state) ?? SITE.name,
      description: route.data['description'],
      path: state.url.split('?')[0].split('#')[0],
      noindex: route.data['noindex'],
    });
  }
}
