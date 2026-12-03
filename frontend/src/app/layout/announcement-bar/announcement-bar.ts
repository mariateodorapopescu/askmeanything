import { Component, computed, inject } from '@angular/core';
import { ContentService } from '../../core/content/content.service';
import { Marquee } from '../../sections/marquee/marquee';

/**
 * Banda subțire de anunțuri din capul paginii. Refolosește componenta Marquee.
 * Textele: Contul meu → Pagini → „Pe toate paginile” → „Banda de sus” (câte unul pe rând).
 */
@Component({
  selector: 'app-announcement-bar',
  imports: [Marquee],
  template: `<app-marquee [items]="announcements()" tone="accent" size="small" [speed]="26" />`,
})
export class AnnouncementBar {
  private readonly content = inject(ContentService);
  protected readonly announcements = computed(() =>
    this.content.t('common.announcements').split('\n').map((t) => t.trim()).filter(Boolean),
  );
}
