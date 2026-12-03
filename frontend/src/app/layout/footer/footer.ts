import { Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { NAV_LINKS, SITE } from '../../core/site.config';
import { Newsletter } from '../../sections/newsletter/newsletter';
import { Icon } from '../../shared/icon/icon';

/** Footer-ul bej-maro: linkuri, câteva vorbe despre blog, insigna rotundă, newsletter, rețele sociale. */
@Component({
  selector: 'app-footer',
  imports: [RouterLink, Newsletter, Icon],
  templateUrl: './footer.html',
  styleUrl: './footer.scss',
})
export class Footer {
  protected readonly site = SITE;
  protected readonly links = NAV_LINKS;
  protected readonly year = new Date().getFullYear();
  // „Jurnal Boho” → „JB”
  protected readonly initials = SITE.name.split(' ').map((w) => w[0]).join('');
  // Textul care merge de jur împrejurul insignei.
  protected readonly badgeText = `${SITE.name} ✶ casă ✶ stil ✶ handmade ✶`.toUpperCase();
}
