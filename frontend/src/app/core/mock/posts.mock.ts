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

export const CATEGORIES: Category[] = [
  { slug: 'casa', name: 'Casă', description: 'Idei pentru camere calde și luminoase.', image: '/images/category-1.svg' },
  { slug: 'stil', name: 'Stil', description: 'Haine, culori și combinații simple.', image: '/images/category-2.svg' },
  { slug: 'handmade', name: 'Handmade', description: 'Proiecte mici, făcute cu mâna.', image: '/images/category-3.svg' },
];

// Cuvinte cheie inventate, câte trei pentru fiecare articol (în aceeași ordine ca TITLES).
const KEYWORDS: string[][] = [
  ['living', 'decor', 'textile'],
  ['culori', 'toamnă', 'stil'],
  ['plante', 'interior', 'lumină'],
  ['sfoară', 'coș', 'diy'],
  ['garderobă', 'capsulă', 'haine'],
  ['lumină', 'camere mici', 'decor'],
  ['lumânări', 'ceară de soia', 'diy'],
  ['texturi', 'decor', 'stil'],
];

const TITLES: [string, string, string][] = [
  ['zece-idei-pentru-un-living-cald', 'Zece idei pentru un living cald', 'casa'],
  ['paleta-de-culori-a-toamnei', 'Paleta de culori a toamnei', 'stil'],
  ['cum-alegi-plantele-de-interior', 'Cum alegi plantele de interior', 'casa'],
  ['un-cos-din-sfoara-in-o-dupa-amiaza', 'Un coș din sfoară, într-o după-amiază', 'handmade'],
  ['garderoba-capsula-in-cinci-pasi', 'Garderoba capsulă în cinci pași', 'stil'],
  ['lumina-naturala-in-camere-mici', 'Lumina naturală în camere mici', 'casa'],
  ['lumanari-din-ceara-de-soia', 'Lumânări din ceară de soia', 'handmade'],
  ['texturi-care-se-potrivesc', 'Texturi care se potrivesc', 'stil'],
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
  author: 'Autoarea',
  featured: i === 0,
  keywords: KEYWORDS[i],
  status: 'published' as const,
  // Numere inventate, ca să ai ce vedea în „Articolele mele”.
  views: 1240 - i * 137,
  clicks: 312 - i * 31,
}));
