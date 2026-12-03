import { Reveal } from '../../shared/reveal/reveal';
import { Component, input } from '@angular/core';
import { RouterLink } from '@angular/router';

/**
 * Banner-ul de sus de pe pagina Despre: imagine | panou cu titlu | imagine.
 * Peste marginea imaginii din stânga stă o insignă rotundă cu text pe cerc
 * (în temă: „SHOP NOW • SHOP NOW •”), care la noi e un link.
 * Proporțiile coloanelor (27,5% | 52% | 20,5%) sunt măsurate pe demo.
 *
 * layout="inset" e varianta de pe pagina Contact: o imagine mare în stânga (34%),
 * o poză mai mică pusă peste marginea ei, și panoul cu titlul în dreapta.
 */
@Component({
  selector: 'app-collage-banner',
  imports: [RouterLink, Reveal],
  templateUrl: './collage-banner.html',
  styleUrl: './collage-banner.scss',
})
export class CollageBanner {
  readonly leftImage = input.required<string>();
  readonly rightImage = input.required<string>();
  readonly kicker = input(''); // textul mic de deasupra titlului
  readonly heading = input.required<string>();
  readonly badgeText = input('Citește acum'); // textul de pe cercul insignei
  readonly badgeLink = input('/blog');
  readonly layout = input<'three' | 'inset'>('three');
  readonly headingIsH1 = input(true);
}
