import { ContentService } from '../../core/content/content.service';
import { EditSection } from '../../core/content/edit-section.directive';
import { Component, computed, inject } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { PostsService } from '../../core/services/posts.service';
import { CollectionCards } from '../../sections/collection-cards/collection-cards';
import { FeaturedPosts } from '../../sections/featured-posts/featured-posts';
import { Hero, HeroSlide } from '../../sections/hero/hero';
import { ImageBanner } from '../../sections/image-banner/image-banner';
import { ImageWithText } from '../../sections/image-with-text/image-with-text';
import { Marquee } from '../../sections/marquee/marquee';
import { Newsletter } from '../../sections/newsletter/newsletter';
import { Testimonial, Testimonials } from '../../sections/testimonials/testimonials';
import { VideoBanner } from '../../sections/video-banner/video-banner';

/**
 * Pagina principală. Nu are stil propriu: doar așază secțiunile una sub alta,
 * în aceeași ordine ca în tema originală, și le dă datele.
 *
 * toSignal() transformă Observable-ul primit de la serviciu într-un signal,
 * pe care șablonul îl poate citi direct: latest().
 */
@Component({
  selector: 'app-home',
  imports: [Hero, Marquee, FeaturedPosts, ImageWithText, CollectionCards, ImageBanner, Testimonials, VideoBanner, Newsletter, EditSection],
  templateUrl: './home.html',
})
export class Home {
  private readonly postsService = inject(PostsService);
  protected readonly c = inject(ContentService);
  protected readonly latest = toSignal(this.postsService.getLatest(4), { initialValue: [] });
  protected readonly categories = toSignal(this.postsService.getCategories(), { initialValue: [] });

  // Ca în demo: un singur banner, doar cu titlul, fără săgeți și fără puncte.
  // Dacă adaugi mai multe obiecte în listă, apar automat săgețile și slideshow-ul.
  protected readonly slides = computed<HeroSlide[]>(() => [
    {
      image: '/images/post-2.svg',
      sideImages: ['/images/post-5.svg', '/images/post-7.svg'],
      title: this.c.t('home.hero.title'),
      sideLinks: [
        { label: 'Citește acum', link: '/blog' },
        { label: 'Citește acum', link: '/blog/primele-voastre-intrebari' },
      ],
    },
  ]);

  protected readonly testimonials: Testimonial[] = [
    { quote: 'Rezumatele de laborator m-au salvat înainte de colocviu.', name: 'Cititoare 1', image: '/images/reader-1.svg' },
    { quote: 'Răspunsurile sunt sincere și explicate pe înțelesul tuturor.', name: 'Cititoare 2', image: '/images/reader-2.svg' },
    { quote: 'Tutorialele chiar merg din prima, pas cu pas.', name: 'Cititor 3', image: '/images/reader-3.svg' },
  ];
}
