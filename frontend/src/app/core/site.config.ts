/**
 * Textele generale ale site-ului (nume, meniu, linkuri), într-un singur loc.
 * Le schimbi aici și apar peste tot.
 */
export const SITE = {
  name: 'Jurnal Boho',
  tagline: 'Casă, stil și lucruri făcute cu grijă',
  announcements: ['Articol nou în fiecare joi', 'Abonează-te la newsletter', 'Idei de cadouri făcute de mână'],
  nav: [
    { label: 'Acasă', path: '/' },
    { label: 'Blog', path: '/blog' },
    { label: 'Casă', path: '/blog', category: 'casa' },
    { label: 'Stil', path: '/blog', category: 'stil' },
    { label: 'Handmade', path: '/blog', category: 'handmade' },
    { label: 'Despre', path: '/despre' },
    { label: 'Contact', path: '/contact' },
  ],
  social: [
    { label: 'Instagram', icon: 'instagram', url: 'https://instagram.com/' },
    { label: 'Pinterest', icon: 'pinterest', url: 'https://pinterest.com/' },
    { label: 'Facebook', icon: 'facebook', url: 'https://facebook.com/' },
  ],
} as const;
