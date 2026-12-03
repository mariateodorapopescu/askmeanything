import { afterNextRender, Component, inject } from '@angular/core';
import { SeoService } from '../../core/seo/seo.service';
import { Faq, FaqItem } from '../../sections/faq/faq';

/** Pagina „Întrebări” (în tema originală: pagina FAQ). Răspunsurile sunt temporare. */
@Component({
  selector: 'app-faq-page',
  imports: [Faq],
  template: `
    <!-- Titlul paginii: invizibil pe ecran (ca în demo), dar citit de Google și de cititoarele de ecran. -->
    <h1 class="visually-hidden">Întrebări frecvente</h1>
    <div class="container groups">
      <app-faq heading="Întrebări despre blog" [items]="blog" />
      <app-faq heading="Întrebări despre colaborări" [items]="collaborations" />
    </div>
  `,
  styles: `
    // Panourile stau în container, cu spațiu mare între ele (ca în demo).
    .groups { display: grid; gap: 172px; padding-block: 88px; }
    @media (max-width: 749px) { .groups { gap: 48px; padding-block: 40px; } }
  `,
})
export class FaqPage {
  constructor() {
    // FAQPage: întrebările și răspunsurile ca date structurate. Google nu le mai arată
    // ca „rich result” din 2026, dar ajută alți asistenți AI să găsească răspunsul exact.
    // afterNextRender: le punem după ce pagina e afișată (după ce s-a terminat schimbarea de pagină).
    const seo = inject(SeoService);
    afterNextRender(() => {
      seo.setJsonLd('faq', {
        '@type': 'FAQPage',
        mainEntity: [...this.blog, ...this.collaborations].map((item) => ({
          '@type': 'Question',
          name: item.question,
          acceptedAnswer: { '@type': 'Answer', text: item.answer },
        })),
      });
    });
  }

  protected readonly blog: FaqItem[] = [
    { question: 'Cât de des apar articole noi?', answer: 'Aici scrii ritmul tău, de exemplu un articol nou în fiecare joi. Textul este temporar.' },
    { question: 'Pot folosi pozele de pe blog?', answer: 'Spune ce permiți: de exemplu, poți distribui pozele cu link către articol.' },
    { question: 'Cum mă abonez la newsletter?', answer: 'Scrii adresa de email în câmpul din josul paginii și primești un email pe săptămână.' },
    { question: 'Pot propune un subiect?', answer: 'Da, îmi poți scrie pe pagina de contact. Citesc toate mesajele.' },
    { question: 'De unde sunt produsele din articole?', answer: 'Aici explici cum alegi lucrurile despre care scrii și dacă unele linkuri sunt afiliate.' },
    { question: 'Pot comenta la articole?', answer: 'Răspunsul depinde de ce alegi mai târziu. Comentariile pot veni în Faza 2, cu Flask.' },
  ];

  protected readonly collaborations: FaqItem[] = [
    { question: 'Ce fel de colaborări accepți?', answer: 'Descrie pe scurt proiectele care ți se potrivesc. Textul este temporar.' },
    { question: 'Cât durează un atelier?', answer: 'De exemplu: două ore, cu toate materialele incluse.' },
    { question: 'Cum te contactez pentru o colaborare?', answer: 'Prin pagina de contact. Spune-mi pe scurt ce ai în minte și când.' },
    { question: 'Lucrezi și online?', answer: 'Aici spui dacă oferi consultanță online și cum se desfășoară.' },
  ];
}
