import { ContentService } from '../../core/content/content.service';
import { EditSection } from '../../core/content/edit-section.directive';
import { Component, computed, inject } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { PostsService } from '../../core/services/posts.service';
import { CollageBanner } from '../../sections/collage-banner/collage-banner';
import { FeaturedPosts } from '../../sections/featured-posts/featured-posts';
import { ImageWithText } from '../../sections/image-with-text/image-with-text';
import { Marquee } from '../../sections/marquee/marquee';
import { TeamMember, Team } from '../../sections/team/team';
import { TextColumns } from '../../sections/text-columns/text-columns';
import { VideoBanner } from '../../sections/video-banner/video-banner';

/**
 * Pagina „Despre”, după pagina About din temă. Aproape toate secțiunile sunt
 * refolosite de pe alte pagini, doar cu alte date: asta e puterea componentelor.
 */
@Component({
  selector: 'app-about',
  imports: [CollageBanner, ImageWithText, Marquee, TextColumns, VideoBanner, Team, FeaturedPosts, EditSection],
  templateUrl: './about.html',
})
export class About {
  protected readonly c = inject(ContentService);
  protected readonly latest = toSignal(inject(PostsService).getLatest(4), { initialValue: [] });

  // Trei coloane cu ce găsești pe blog (în locul „echipei” din temă). Textele: Contul meu → Pagini.
  protected readonly team = computed<TeamMember[]>(() => [
    { name: this.c.t('about.team.items.1.title'), text: this.c.t('about.team.items.1.text'), image: '/images/default/qa.svg', link: '/blog', query: { categorie: 'qa' } },
    { name: this.c.t('about.team.items.2.title'), text: this.c.t('about.team.items.2.text'), image: '/images/default/storytime.svg', link: '/blog', query: { categorie: 'storytime' } },
    { name: this.c.t('about.team.items.3.title'), text: this.c.t('about.team.items.3.text'), image: '/images/default/school.svg', link: '/blog', query: { categorie: 'school' } },
  ]);
}
