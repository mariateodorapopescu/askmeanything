import { Reveal } from '../../shared/reveal/reveal';
import { Component } from '@angular/core';
import { ImageWithText } from '../../sections/image-with-text/image-with-text';
import { Step, Steps } from '../../sections/steps/steps';

interface Offer {
  title: string;
  text: string;
  image: string;
}

/**
 * Pagina „Colaborări” (în tema originală: pagina Services).
 * Ce oferi pe lângă blog: ateliere, consultanță, colaborări cu branduri.
 * Toate textele sunt temporare.
 */
@Component({
  selector: 'app-collaborations',
  imports: [ImageWithText, Steps, Reveal],
  templateUrl: './collaborations.html',
  styleUrl: './collaborations.scss',
})
export class Collaborations {
  protected readonly offers: Offer[] = [
    { title: 'Ateliere', text: 'Aici descrii pe scurt primul lucru pe care îl oferi: ce face, pentru cine e și cât durează. Textul este temporar.', image: '/images/post-3.svg' },
    { title: 'Consultanță', text: 'Al doilea serviciu, în două-trei fraze. Spune ce primește omul la final și cum arată o întâlnire.', image: '/images/post-6.svg' },
    { title: 'Colaborări', text: 'Al treilea, de exemplu colaborări cu branduri: ce fel de proiecte accepți și cum te pot contacta.', image: '/images/post-1.svg' },
  ];

  protected readonly steps: Step[] = [
    { title: 'Pasul unu', text: 'Îmi scrii un mesaj pe pagina de contact și îmi spui ce te interesează.' },
    { title: 'Pasul doi', text: 'Stabilim împreună detaliile: data, durata și ce vrei să obții.' },
    { title: 'Pasul trei', text: 'Ne vedem, lucrăm împreună și primești un rezumat cu tot ce am discutat.' },
  ];
}
