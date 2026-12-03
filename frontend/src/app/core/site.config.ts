/** Un link din meniu. category = filtrul ?categorie= din lista de articole. */
export interface NavLink {
  label: string;
  path: string;
  category?: string;
}

/** Un element din meniu: fie un link, fie un dropdown cu linkuri (children). */
export interface NavItem {
  label: string;
  path?: string;
  category?: string;
  children?: NavLink[];
}

/**
 * Textele generale ale site-ului (nume, meniu, linkuri), într-un singur loc.
 * Le schimbi aici și apar peste tot.
 */
export const SITE = {
  name: 'Jurnal Boho',
  tagline: 'Casă, stil și lucruri făcute cu grijă',
  // Adresa finală a site-ului. SCHIMB-O când ai domeniul: o folosesc Google și rețelele sociale.
  url: 'https://jurnalboho.ro',
  description: 'Un jurnal despre casă, stil și lucruri făcute cu grijă: idei de decor, proiecte handmade și sfaturi simple.',
  author: 'Autoarea', // numele tău, cum vrei să apară la articole
  defaultImage: '/images/hero-1.svg', // imaginea arătată când distribui un link (ideal 1200×630, JPG/PNG)
  announcements: ['Articol nou în fiecare joi', 'Abonează-te la newsletter', 'Idei de cadouri făcute de mână'],
  // „Categorii” e un dropdown, ca „Shop” din temă.
  nav: [
    { label: 'Acasă', path: '/' },
    { label: 'Blog', path: '/blog' },
    {
      label: 'Categorii',
      children: [
        { label: 'Casă', path: '/blog', category: 'casa' },
        { label: 'Stil', path: '/blog', category: 'stil' },
        { label: 'Handmade', path: '/blog', category: 'handmade' },
        { label: 'Toate articolele', path: '/blog' },
      ],
    },
    { label: 'Colaborări', path: '/colaborari' },
    { label: 'Despre', path: '/despre' },
    { label: 'Galerie', path: '/galerie' },
    { label: 'Întrebări', path: '/intrebari' },
    { label: 'Contact', path: '/contact' },
  ] as NavItem[],
  social: [
    { label: 'Instagram', icon: 'instagram' as const, url: 'https://instagram.com/' },
    { label: 'Pinterest', icon: 'pinterest' as const, url: 'https://pinterest.com/' },
    { label: 'Facebook', icon: 'facebook' as const, url: 'https://facebook.com/' },
  ],
};

/** Toate linkurile din meniu, fără dropdown-uri (pentru footer). */
export const NAV_LINKS: NavLink[] = SITE.nav.flatMap((item) =>
  item.children ?? (item.path ? [{ label: item.label, path: item.path, category: item.category }] : []),
);
