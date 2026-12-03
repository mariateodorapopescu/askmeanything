/**
 * Un link din meniu. category = filtrul ?categorie= din lista de articole,
 * search = textul pus în ?cauta= (folosit la laboratoarele din School).
 * children = un al doilea nivel de dropdown (ex. School → laboratoare).
 */
export interface NavLink {
  label: string;
  path: string;
  category?: string;
  search?: string;
  subject?: string; // materia (School): filtrează după cuvântul cheie exact, ex. „uso”
  children?: NavLink[];
}

/** Un element din meniu: fie un link, fie un dropdown cu linkuri (children). */
export interface NavItem {
  label: string;
  path?: string;
  category?: string;
  children?: NavLink[];
}

/** Parametrii din adresă pentru un link de meniu (?categorie=...&cauta=...). */
export function navQuery(link: { category?: string; search?: string; subject?: string }): Record<string, string> | null {
  if (!link.category && !link.search && !link.subject) return null;
  return {
    ...(link.category && { categorie: link.category }),
    ...(link.search && { cauta: link.search }),
    ...(link.subject && { materie: link.subject }),
  };
}

/**
 * Textele generale ale site-ului (nume, meniu, linkuri), într-un singur loc.
 * Le schimbi aici și apar peste tot.
 */
export const SITE = {
  name: 'Ask Me Anything',
  tagline: 'Întrebări, povești, tutoriale și note de laborator',
  // Adresa finală a site-ului. SCHIMB-O când ai domeniul: o folosesc Google și rețelele sociale.
  url: 'https://askmeanythinganon.netlify.app',
  description:
    'Ask Me Anything: blogul unei studente la master la Poli. Întrebări și răspunsuri, story time, citate, tutoriale și rezumate ale laboratoarelor pe care le predau.',
  author: 'PMT', // numele tău, cum vrei să apară la articole
  defaultImage: '/images/og-default.jpg', // imaginea arătată când distribui un link (1200×630, JPG: rețelele nu arată SVG)
  // Textele din banda de sus: se schimbă din Contul meu → Pagini → „Pe toate paginile” (core/content/site-content.ts).
  // Textul din footer, la „Cine sunt eu?” (preluat de pe prima versiune a blogului).
  about:
    'Sunt o tânără creativă și ambițioasă, studentă la master la Poli, cu abilități interpersonale puternice. În timpul liber, îmi place să învăț despre psihologie, relațiile interumane, dar și despre baze de date, inteligență artificială și machine learning, dezvoltare software și web.',
  // „Articole” e un dropdown, iar „Facultate” e un dropdown în dropdown, cu laboratoarele.
  nav: [
    { label: 'Acasă', path: '/' },
    {
      label: 'Articole',
      children: [
        { label: 'Noutăți', path: '/blog' },
        { label: 'Q & A', path: '/blog', category: 'qa' },
        { label: 'Blog', path: '/blog', category: 'blog' },
        { label: 'Quotes', path: '/blog', category: 'quotes' },
        { label: 'Story time', path: '/blog', category: 'storytime' },
        { label: 'Tutoriale', path: '/blog', category: 'tutoriale' },
        {
          label: 'Facultate',
          path: '/blog',
          category: 'school',
          // Materiile la care predai laboratoare. subject = cuvântul cheie pus pe articolele lor
          // (un articol de laborator USO are cuvântul cheie „uso”).
          children: [
            { label: 'USO', path: '/blog', category: 'school', subject: 'uso' },
            { label: 'MPS', path: '/blog', category: 'school', subject: 'mps' },
            { label: 'AAD', path: '/blog', category: 'school', subject: 'aad' },
            { label: 'PCOM', path: '/blog', category: 'school', subject: 'pcom' },
            { label: 'ISI', path: '/blog', category: 'school', subject: 'isi' },
            { label: 'RL', path: '/blog', category: 'school', subject: 'rl' },
            { label: 'EP', path: '/blog', category: 'school', subject: 'ep' },
            { label: 'PL', path: '/blog', category: 'school', subject: 'pl' },
            { label: 'Toate laboratoarele', path: '/blog', category: 'school' },
          ],
        },
        { label: 'Toate articolele', path: '/blog' },
      ],
    },
    { label: 'Despre', path: '/despre' },
    { label: 'Galerie', path: '/galerie' },
    { label: 'FAQ', path: '/intrebari' },
    { label: 'Contact', path: '/contact' },
  ] as NavItem[],
  // Linkurile din footer (ca pe prima versiune: Acasă, Storytime, Postări, FAQ, Contact).
  footerLinks: [
    { label: 'Acasă', path: '/' },
    { label: 'Story time', path: '/blog', category: 'storytime' },
    { label: 'Postări', path: '/blog' },
    { label: 'Facultate', path: '/blog', category: 'school' },
    { label: 'Colaborări', path: '/colaborari' },
    { label: 'FAQ', path: '/intrebari' },
    { label: 'Contact', path: '/contact' },
  ] as NavLink[],
  social: [
    { label: 'Portofoliu', icon: 'globe' as const, url: 'https://heyitsmemariap.netlify.app/' },
    { label: 'CV', icon: 'document' as const, url: 'https://resumepmt.netlify.app/' },
    { label: 'GitHub', icon: 'github' as const, url: 'https://github.com/mariateodorapopescu' },
  ],
};

/** Materiile de la Facultate (din meniul de mai sus): eticheta și cuvântul cheie, ex. { label: 'USO', subject: 'uso' }. */
export const SUBJECTS = (function collect(items: (NavItem | NavLink)[]): { label: string; subject: string }[] {
  return items.flatMap((i) => [
    ...("subject" in i && i.subject ? [{ label: i.label, subject: i.subject }] : []),
    ...(i.children ? collect(i.children) : []),
  ]);
})(SITE.nav);

/**
 * Numele frumoase ale seriilor de articole (cuvântul cheie „serie-...” pus de import/doc_convert.py).
 * O serie care nu e aici apare cu numele făcut din cuvântul cheie (fără diacritice).
 */
export const SERIES_NAMES: Record<string, string> = {
  'serie-cum-stii-ca-o-relatie-o-sa-dureze': 'Cum știi că o relație o să dureze',
  'serie-importanta-angajamentului': 'Importanța angajamentului',
};
