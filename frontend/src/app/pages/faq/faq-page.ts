import { afterNextRender, Component, computed, inject } from '@angular/core';
import { ContentService } from '../../core/content/content.service';
import { EditSection } from '../../core/content/edit-section.directive';
import { SeoService } from '../../core/seo/seo.service';
import { Faq, FaqItem } from '../../sections/faq/faq';

/** Pagina „Întrebări” (în tema originală: pagina FAQ). Răspunsurile sunt temporare. */
@Component({
  selector: 'app-faq-page',
  imports: [Faq, EditSection],
  template: `
    <!-- Titlul paginii: invizibil pe ecran (ca în demo), dar citit de Google și de cititoarele de ecran. -->
    <h1 class="visually-hidden">Întrebări frecvente</h1>
    <div class="container groups">
      <app-faq [heading]="blogHeading()" [items]="blog()" appEditSection="faq.blog" />
      <app-faq [heading]="collabHeading()" [items]="collaborations()" appEditSection="faq.collab" />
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
        mainEntity: [...this.blog(), ...this.collaborations()].map((item) => ({
          '@type': 'Question',
          name: item.question,
          acceptedAnswer: { '@type': 'Answer', text: item.answer },
        })),
      });
    });
  }

  private readonly c = inject(ContentService);
  protected readonly blogHeading = computed(() => this.c.t('faq.blog.heading'));
  protected readonly collabHeading = computed(() => this.c.t('faq.collab.heading'));

  /** Întrebările și răspunsurile vin din content (editabile din Contul meu → Pagini sau de pe pagină). */
  private items(group: string, count: number): FaqItem[] {
    return Array.from({ length: count }, (_, i) => ({
      question: this.c.t(`faq.${group}.items.${i + 1}.q`),
      answer: this.c.t(`faq.${group}.items.${i + 1}.a`),
    }));
  }

  protected readonly blog = computed(() => this.items('blog', 6));
  protected readonly collaborations = computed(() => this.items('collab', 4));
}
