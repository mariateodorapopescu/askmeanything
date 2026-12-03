import { Directive, ElementRef, OnDestroy, OnInit, inject } from '@angular/core';

/**
 * O „directivă” adaugă un comportament unui element HTML existent.
 * Aceasta face elementul să apară lin când intră în ecran („fade-in up”):
 * pornește cu 2rem mai jos și aproape invizibil, apoi urcă și devine vizibil
 * în 0,6 secunde, ca în temă. Merge și la încărcarea paginii, pentru ce e deja pe ecran.
 *
 *   <div appReveal>...</div>
 *
 * Dacă mai multe elemente cu appReveal stau unul lângă altul (de ex. cardurile
 * dintr-un rând), fiecare pornește cu 75 ms după cel dinainte, ca în temă.
 * Folosește IntersectionObserver, un API al browserului care ne spune când
 * un element intră în ecran.
 */
@Directive({ selector: '[appReveal]', host: { class: 'reveal' } })
export class Reveal implements OnInit, OnDestroy {
  private readonly el = inject(ElementRef<HTMLElement>);
  private observer?: IntersectionObserver;

  ngOnInit(): void {
    const node = this.el.nativeElement;

    // Al câtelea element cu appReveal este printre frații lui? (0, 1, 2...)
    const siblings: Element[] = Array.from(node.parentElement?.children ?? []);
    const revealSiblings = siblings.filter((el) => el.classList.contains('reveal'));
    const order = Math.max(0, revealSiblings.indexOf(node));
    // Cel mult 4 pași de întârziere (300 ms), ca ultimele carduri să nu aștepte prea mult.
    node.style.setProperty('--reveal-delay', `${Math.min(order, 4) * 75}ms`);

    if (typeof IntersectionObserver === 'undefined') {
      node.classList.add('is-visible');
      return;
    }
    this.observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            node.classList.add('is-visible');
            this.observer?.disconnect();
          }
        }
      },
      { threshold: 0.15 },
    );
    this.observer.observe(node);
  }

  ngOnDestroy(): void {
    this.observer?.disconnect();
  }
}
