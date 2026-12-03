import { Component, inject } from '@angular/core';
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
  imports: [Hero, Marquee, FeaturedPosts, ImageWithText, CollectionCards, ImageBanner, Testimonials, VideoBanner, Newsletter],
  templateUrl: './home.html',
})
export class Home {
  private readonly postsService = inject(PostsService);
  protected readonly latest = toSignal(this.postsService.getLatest(4), { initialValue: [] });
  protected readonly categories = toSignal(this.postsService.getCategories(), { initialValue: [] });

  protected readonly slides: HeroSlide[] = [
    { image: '/images/post-2.svg', sideImages: ['/images/post-5.svg', '/images/post-7.svg'], eyebrow: 'Articol recomandat', title: 'Zece idei pentru un living cald', text: 'Textile, lumină și câteva obiecte bine alese.', cta: 'Citește articolul', link: '/blog/zece-idei-pentru-un-living-cald' },
    { image: '/images/post-8.svg', sideImages: ['/images/post-3.svg', '/images/post-1.svg'], eyebrow: 'Stil', title: 'Paleta de culori a toamnei', text: 'Tonuri de pământ care se potrivesc cu orice.', cta: 'Citește articolul', link: '/blog/paleta-de-culori-a-toamnei' },
    { image: '/images/post-4.svg', sideImages: ['/images/post-6.svg', '/images/post-2.svg'], eyebrow: 'Handmade', title: 'Un coș din sfoară, într-o după-amiază', text: 'Un proiect simplu pentru un weekend liniștit.', cta: 'Citește articolul', link: '/blog/un-cos-din-sfoara-in-o-dupa-amiaza' },
  ];

  protected readonly testimonials: Testimonial[] = [
    { quote: 'Citesc fiecare articol cu o cafea în mână. M-a inspirat să-mi reamenajez camera.', name: 'Cititoare 1', image: '/images/reader-1.svg' },
    { quote: 'Ideile sunt simple și chiar se pot face acasă, fără bani mulți.', name: 'Cititoare 2', image: '/images/reader-2.svg' },
    { quote: 'Îmi place că totul e scris cu grijă și fără grabă.', name: 'Cititor 3', image: '/images/reader-3.svg' },
  ];
}
