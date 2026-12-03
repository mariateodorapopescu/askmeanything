import { Routes } from '@angular/router';
import { authGuard } from './core/auth/auth.guard';
import { Home } from './pages/home/home';

/**
 * Harta site-ului: ce componentă se afișează pentru fiecare adresă.
 * loadComponent încarcă pagina abia când e vizitată (fișier JS mai mic la început).
 *
 * SEO: `title` ajunge în tab și în Google (adăugăm singuri „· Jurnal Boho”),
 * iar `data.description` e textul de sub titlu în rezultatele căutării (140–160 de caractere).
 * `data.noindex: true` = Google să nu arate pagina (paginile private).
 */
export const routes: Routes = [
  {
    path: '',
    component: Home,
    title: 'Jurnal Boho',
    data: { description: 'Un jurnal despre casă, stil și lucruri făcute cu grijă: idei de decor pentru casă, proiecte handmade simple și sfaturi de stil.' },
  },
  {
    path: 'blog',
    loadComponent: () => import('./pages/blog-list/blog-list').then((m) => m.BlogList),
    title: 'Blog',
    data: { description: 'Toate articolele din Jurnal Boho: idei de amenajare, proiecte handmade pas cu pas și sfaturi de stil, filtrate pe categorii.' },
  },
  {
    path: 'blog/:slug',
    loadComponent: () => import('./pages/post/post').then((m) => m.PostPage),
    data: { seoFromPage: true }, // pagina articolului își pune singură SEO-ul
  },
  {
    path: 'despre',
    loadComponent: () => import('./pages/about/about').then((m) => m.About),
    title: 'Despre',
    data: { description: 'Cine scrie Jurnal Boho, de ce a început blogul și ce găsești aici: casă, stil și lucruri făcute încet, cu grijă.' },
  },
  {
    path: 'colaborari',
    loadComponent: () => import('./pages/collaborations/collaborations').then((m) => m.Collaborations),
    title: 'Colaborări',
    data: { description: 'Ateliere, consultanță și colaborări cu branduri: cum poți lucra cu Jurnal Boho și cum decurge o colaborare, pas cu pas.' },
  },
  {
    path: 'galerie',
    loadComponent: () => import('./pages/gallery/gallery-page').then((m) => m.GalleryPage),
    title: 'Galerie',
    data: { description: 'Galerie foto Jurnal Boho: proiecte handmade, colțuri din casă și idei de decor surprinse în imagini.' },
  },
  {
    path: 'intrebari',
    loadComponent: () => import('./pages/faq/faq-page').then((m) => m.FaqPage),
    title: 'Întrebări frecvente',
    data: { description: 'Răspunsuri la întrebările frecvente despre blog, newsletter și colaborări cu Jurnal Boho.' },
  },
  {
    path: 'contact',
    loadComponent: () => import('./pages/contact/contact').then((m) => m.Contact),
    title: 'Contact',
    data: { description: 'Scrie-i autoarei Jurnal Boho: întrebări, idei de articole sau propuneri de colaborare. Răspuns în câteva zile.' },
  },

  // ── Paginile private: nu apar în meniu și nici în Google ──
  { path: 'autentificare', loadComponent: () => import('./pages/account/login').then((m) => m.Login), title: 'Autentificare', data: { noindex: true } },
  { path: 'inregistrare', loadComponent: () => import('./pages/account/register').then((m) => m.Register), title: 'Creează cont', data: { noindex: true } },
  { path: 'resetare-parola', loadComponent: () => import('./pages/account/reset-password').then((m) => m.ResetPassword), title: 'Resetează parola', data: { noindex: true } },
  // canActivate: [authGuard] = pagina se deschide doar dacă ești logată.
  { path: 'cont/articole/nou', canActivate: [authGuard], loadComponent: () => import('./pages/account/post-editor').then((m) => m.PostEditor), title: 'Articol nou', data: { noindex: true } },
  { path: 'cont/articole/:slug/editeaza', canActivate: [authGuard], loadComponent: () => import('./pages/account/post-editor').then((m) => m.PostEditor), title: 'Editează articolul', data: { noindex: true } },
  { path: 'cont/articole', canActivate: [authGuard], loadComponent: () => import('./pages/account/my-posts').then((m) => m.MyPosts), title: 'Articolele mele', data: { noindex: true } },
  { path: 'cont', canActivate: [authGuard], loadComponent: () => import('./pages/account/account').then((m) => m.Account), title: 'Contul meu', data: { noindex: true } },

  { path: '**', loadComponent: () => import('./pages/not-found/not-found').then((m) => m.NotFound), title: 'Pagina nu există', data: { noindex: true } },
];
