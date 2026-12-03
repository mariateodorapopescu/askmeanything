import { ContentService } from '../../core/content/content.service';
import { EditSection } from '../../core/content/edit-section.directive';
import { Component, computed, inject } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { Category } from '../../core/models/post';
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
  private readonly categories = toSignal(this.postsService.getCategories(), { initialValue: [] });

  // Banda care curge: câte un text pe rând (Contul meu → Pagini → Acasă).
  protected readonly marqueeItems = computed(() =>
    this.c.t('home.marquee.items').split('\n').map((s) => s.trim()).filter(Boolean),
  );

  // Cele trei carduri de categorii: linkul rămâne spre categorie, textele și poza le schimbi tu.
  protected readonly cards = computed<Category[]>(() =>
    this.categories()
      .filter((cat) => ['qa', 'blog', 'school'].includes(cat.slug))
      .map((cat, i) => ({
        ...cat,
        name: this.c.t(`home.cards.items.${i + 1}.title`),
        description: this.c.t(`home.cards.items.${i + 1}.text`),
        image: this.c.t(`home.cards.items.${i + 1}.image`),
      })),
  );

  // Ca în demo: un singur banner, doar cu titlul, fără săgeți și fără puncte.
  // Dacă adaugi mai multe obiecte în listă, apar automat săgețile și slideshow-ul.
  protected readonly slides = computed<HeroSlide[]>(() => [
    {
      image: this.c.t('home.hero.image'),
      sideImages: [this.c.t('home.hero.side1'), this.c.t('home.hero.side2')],
      title: this.c.t('home.hero.title'),
      sideLinks: [
        { label: this.c.t('home.hero.link1'), link: '/blog' },
        { label: this.c.t('home.hero.link2'), link: '/blog/primele-voastre-intrebari' },
      ],
    },
  ]);

  // Părerile cititorilor: textele se schimbă din Contul meu → Pagini → Acasă (sau direct pe pagină).
  protected readonly testimonials = computed<Testimonial[]>(() =>
    [1, 2, 3].map((n) => ({
      quote: this.c.t(`home.reviews.items.${n}.quote`),
      name: this.c.t(`home.reviews.items.${n}.name`),
      image: this.c.t(`home.reviews.items.${n}.image`),
    })),
  );
}
