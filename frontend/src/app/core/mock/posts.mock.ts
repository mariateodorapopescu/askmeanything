import { Category, Post } from '../models/post';

/**
 * Date INVENTATE, folosite cât timp nu avem încă Flask și MongoDB (Faza 1).
 * În Faza 2, scripts/seed.py din backend va muta aceste articole în Mongo,
 * iar fișierul acesta nu va mai fi folosit.
 */
const LOREM = [
  'Acesta este un paragraf temporar. Aici va sta textul tău adevărat, scris de tine, despre lucrurile care îți plac și despre felul în care le faci.',
  'Un articol bun începe cu o întrebare simplă și răspunde la ea pas cu pas. Fotografiile ajută, dar textul ține cititorul pe pagină.',
  'Încheie cu ceva ce cititorul poate face chiar azi: o idee de încercat, o listă de verificat sau un link către un articol înrudit.',
];

// Primele trei apar ca „colecții” pe prima pagină; toate apar în filtre și în editor.
export const CATEGORIES: Category[] = [
  { slug: 'qa', name: 'Q & A', description: 'Întrebările voastre și răspunsurile mele, fără filtru.', image: '/images/category-1.svg' },
  { slug: 'storytime', name: 'Story time', description: 'Întâmplări din facultate, de la muncă și din viața de zi cu zi.', image: '/images/category-2.svg' },
  { slug: 'school', name: 'School', description: 'Rezumate ale laboratoarelor pe care le predau.', image: '/images/category-3.svg' },
  { slug: 'blog', name: 'Blog', description: 'Gânduri, păreri și lucruri care m-au impresionat.', image: '/images/category-1.svg' },
  { slug: 'quotes', name: 'Quotes', description: 'Citate care mi-au rămas în minte.', image: '/images/category-2.svg' },
  { slug: 'tutoriale', name: 'Tutoriale', description: 'Pași clari pentru lucruri tehnice și nu numai.', image: '/images/category-3.svg' },
];

// Cuvinte cheie inventate, câte trei pentru fiecare articol (în aceeași ordine ca TITLES).
// La School, primul cuvânt cheie e materia: după el filtrează meniul (School → Baze de date).
const KEYWORDS: string[][] = [
  ['întrebări', 'ask me anything', 'despre mine'],
  ['baze de date', 'sql', 'laborator'],
  ['facultate', 'predare', 'poli'],
  ['react', 'vite', 'web'],
  ['programare web', 'html', 'laborator'],
  ['motivație', 'sesiune', 'citate'],
  ['inteligență artificială', 'machine learning', 'laborator'],
  ['blog', 'început', 'scris'],
];

// TEMPORAR: titluri de test, ca să vezi fiecare categorie cu ceva în ea.
const TITLES: [string, string, string][] = [
  ['primele-voastre-intrebari', 'Primele voastre întrebări, primele mele răspunsuri', 'qa'],
  ['laborator-interogari-sql-de-baza', 'Laborator: interogări SQL de bază', 'school'],
  ['cum-am-ajuns-sa-predau-laboratoare', 'Cum am ajuns să predau laboratoare', 'storytime'],
  ['primul-tau-site-cu-react-si-vite', 'Primul tău site cu React și Vite', 'tutoriale'],
  ['laborator-formulare-html-si-validare', 'Laborator: formulare HTML și validare', 'school'],
  ['citate-pentru-sesiune', 'Citatele care m-au ținut motivată în sesiune', 'quotes'],
  ['laborator-introducere-in-machine-learning', 'Laborator: introducere în machine learning', 'school'],
  ['de-ce-am-inceput-un-blog', 'De ce am început un blog', 'blog'],
];

export const POSTS: Post[] = TITLES.map(([slug, title, category], i) => ({
  slug,
  title,
  category,
  excerpt: 'Un rezumat scurt, de una-două fraze, care îl convinge pe cititor să deschidă articolul.',
  content: LOREM,
  image: `/images/post-${i + 1}.svg`,
  imageAlt: 'Ilustrație temporară',
  // O dată diferită pentru fiecare articol, cel mai nou primul.
  publishedAt: new Date(Date.UTC(2026, 10, 28 - i * 6)).toISOString().slice(0, 10),
  readingMinutes: 4 + (i % 4),
  author: 'PMT',
  featured: i === 0,
  keywords: KEYWORDS[i],
  status: 'published' as const,
  // Numere inventate, ca să ai ce vedea în „Articolele mele”.
  views: 1240 - i * 137,
  clicks: 312 - i * 31,
}));
