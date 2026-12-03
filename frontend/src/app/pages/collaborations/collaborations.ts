import { ContentService } from '../../core/content/content.service';
import { EditSection } from '../../core/content/edit-section.directive';
import { Reveal } from '../../shared/reveal/reveal';
import { Component, computed, inject } from '@angular/core';
import { ImageWithText } from '../../sections/image-with-text/image-with-text';
import { Step, Steps } from '../../sections/steps/steps';

/**
 * Pagina „Colaborări” (în tema originală: pagina Services).
 * Ce ofer pe lângă blog: pagini web, fotografie, grafică și editare de carte.
 * Toate textele sunt temporare.
 */
@Component({
  selector: 'app-collaborations',
  imports: [ImageWithText, Steps, Reveal, EditSection],
  templateUrl: './collaborations.html',
  styleUrl: './collaborations.scss',
})
export class Collaborations {
  protected readonly c = inject(ContentService);

  // Textele vin din content (editabile); pozele rămân aici.
  protected readonly offers = computed(() =>
    ['/images/post-3.svg', '/images/post-6.svg', '/images/post-1.svg', '/images/post-8.svg'].map((image, i) => ({
      key: `collab.offer${i + 1}`,
      title: this.c.t(`collab.offer${i + 1}.heading`),
      text: this.c.t(`collab.offer${i + 1}.text`),
      image,
    })),
  );

  protected readonly steps = computed<Step[]>(() =>
    [1, 2, 3].map((n) => ({ title: this.c.t(`collab.steps.items.${n}.title`), text: this.c.t(`collab.steps.items.${n}.text`) })),
  );
}
