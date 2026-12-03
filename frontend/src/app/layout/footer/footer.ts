import { Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { SITE, navQuery } from '../../core/site.config';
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
  protected readonly links = SITE.footerLinks;
  protected readonly navQuery = navQuery;
  protected readonly year = new Date().getFullYear();
  // „Ask Me Anything” → „AMA”
  protected readonly initials = SITE.name.split(' ').map((w) => w[0]).join('');
  // Textul care merge de jur împrejurul insignei.
  protected readonly badgeText = `${SITE.name} ✶ întrebări ✶ povești ✶ school ✶`.toUpperCase();
}
