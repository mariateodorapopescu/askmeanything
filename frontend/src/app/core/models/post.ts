/**
 * Cum arată un articol. O „interfață” TypeScript descrie forma unui obiect:
 * ce câmpuri are și de ce tip sunt. Dacă greșești un nume de câmp,
 * editorul îți arată eroarea înainte să rulezi codul.
 *
 * Flask trimite câmpurile cu „_” (published_at); PostsService le traduce în forma asta.
 */
export interface Post {
  slug: string;          // partea din adresă: /blog/<slug>
  title: string;
  excerpt: string;       // rezumatul scurt de pe card
  content: string;       // textul în Markdown (cum îl scrii în editor)
  contentHtml?: string;  // același text, transformat în HTML curat de server (doar la articolul deschis)
  image: string;
  imageAlt: string;
  category: string;      // slug-ul categoriei
  publishedAt: string;   // dată ISO, ex. "2026-11-18"
  readingMinutes: number;
  author: string;
  featured?: boolean;    // articolul recomandat din hero
  keywords: string[];    // cuvinte cheie: ajută la căutare și la Google
  status: 'draft' | 'published'; // ciornă (o vezi doar tu) sau publicat
  views: number;         // de câte ori a fost deschis articolul
  clicks: number;        // de câte ori s-a dat click pe el din liste (prima pagină, blog...)
}

export interface Category {
  slug: string;
  name: string;
  description: string;
  image: string;
}
