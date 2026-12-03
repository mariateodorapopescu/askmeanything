import { Component } from '@angular/core';
import { ImageBanner } from '../../sections/image-banner/image-banner';
import { ImageWithText } from '../../sections/image-with-text/image-with-text';
import { Marquee } from '../../sections/marquee/marquee';
import { Reveal } from '../../shared/reveal/reveal';

/**
 * Pagina „Despre”. Observă că refolosește aceleași secțiuni ca pagina principală,
 * doar cu alte date. Asta e marele avantaj al componentelor.
 */
@Component({
  selector: 'app-about',
  imports: [ImageBanner, ImageWithText, Marquee, Reveal],
  templateUrl: './about.html',
  styleUrl: './about.scss',
})
export class About {
  protected readonly values = [
    { title: 'Încet', text: 'Proiecte care se fac fără grabă, cu ce ai prin casă.', image: '/images/category-1.svg' },
    { title: 'Simplu', text: 'Pași clari, fotografii reale, fără termeni complicați.', image: '/images/category-2.svg' },
    { title: 'Cu grijă', text: 'Materiale naturale și lucruri care țin mult.', image: '/images/category-3.svg' },
  ];
}
