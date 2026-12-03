import { ContentService } from '../../core/content/content.service';
import { EditSection } from '../../core/content/edit-section.directive';
import { Component, inject } from '@angular/core';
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

  protected readonly team: TeamMember[] = [
    { name: 'Numele tău', text: 'Două-trei rânduri despre tine: ce scrii aici și ce îți place să faci.', image: '/images/reader-1.svg' },
    { name: 'Un colaborator', text: 'Dacă scrii cu cineva, aici spui cine e și ce face pe blog.', image: '/images/reader-2.svg' },
    { name: 'Încă un om', text: 'Fotograf, prietenă, editor: oricine te ajută să faci jurnalul.', image: '/images/reader-3.svg' },
  ];
}
