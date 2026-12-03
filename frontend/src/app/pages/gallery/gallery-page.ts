import { ContentService } from '../../core/content/content.service';
import { EditSection } from '../../core/content/edit-section.directive';
import { Reveal } from '../../shared/reveal/reveal';
import { Component, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { Gallery, GalleryImage } from '../../sections/gallery/gallery';

/**
 * Pagina „Galerie” (în tema originală: pagina Gallery).
 * Pentru blog: poze din proiecte, din atelier, înainte/după etc.
 */
@Component({
  selector: 'app-gallery-page',
  imports: [Gallery, RouterLink, Reveal, EditSection],
  templateUrl: './gallery-page.html',
  styleUrl: './gallery-page.scss',
})
export class GalleryPage {
  protected readonly c = inject(ContentService);
  // Pozele sunt temporare: le înlocuiești cu ale tale din public/images/.
  protected readonly images: GalleryImage[] = Array.from({ length: 8 }, (_, i) => ({
    src: `/images/post-${i + 1}.svg`,
    alt: `Poză temporară ${i + 1}`,
  }));
}
