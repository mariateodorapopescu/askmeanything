import { Component } from '@angular/core';
import { SITE } from '../../core/site.config';
import { Marquee } from '../../sections/marquee/marquee';

/** Banda subțire de anunțuri din capul paginii. Refolosește componenta Marquee. */
@Component({
  selector: 'app-announcement-bar',
  imports: [Marquee],
  template: `<app-marquee [items]="announcements" tone="accent" size="small" />`,
})
export class AnnouncementBar {
  protected readonly announcements = SITE.announcements;
}
