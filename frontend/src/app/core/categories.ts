import { Category } from './models/post';

/**
 * Categoriile blogului. Stau aici, în cod, pentru că se schimbă rar.
 * Dacă adaugi una, adaug-o și în backend/app/schemas.py (lista „Category”),
 * altfel serverul refuză articolele din ea.
 */
// Primele trei apar ca „colecții” pe prima pagină; toate apar în filtre și în editor.
/** Imaginea pusă automat când un articol n-are poză: câte una desenată pentru fiecare categorie. */
export function defaultImage(category?: string | null): string {
  return CATEGORIES.some((c) => c.slug === category) ? `/images/default/${category}.svg` : '/images/default/articol.svg';
}

/** Aceeași imagine, în JPG (pentru rețele sociale și emailuri, care nu arată SVG). */
export function defaultImageJpg(category?: string | null): string {
  return defaultImage(category).replace('.svg', '-email.jpg');
}

export const CATEGORIES: Category[] = [
  { slug: 'qa', name: 'Q & A', description: 'Întrebările voastre și răspunsurile mele, fără filtru.', image: '/images/default/qa.svg' },
  { slug: 'blog', name: 'Blog', description: 'Articole mai lungi: gânduri, păreri și ce am învățat despre oameni și relații.', image: '/images/default/blog.svg' },
  { slug: 'school', name: 'Facultate', description: 'Rezumate ale laboratoarelor pe care le predau.', image: '/images/default/school.svg' },
  { slug: 'storytime', name: 'Story time', description: 'Întâmplări din facultate, de la muncă și din viața de zi cu zi.', image: '/images/default/storytime.svg' },
  { slug: 'quotes', name: 'Quotes', description: 'Citate care mi-au rămas în minte.', image: '/images/default/quotes.svg' },
  { slug: 'tutoriale', name: 'Tutoriale', description: 'Pași clari pentru lucruri tehnice și nu numai.', image: '/images/default/tutoriale.svg' },
];
