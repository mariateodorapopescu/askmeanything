import { Routes } from '@angular/router';
import { adminGuard, authGuard } from './core/auth/auth.guard';
import { Home } from './pages/home/home';

/**
 * Harta site-ului: ce componentă se afișează pentru fiecare adresă.
 * loadComponent încarcă pagina abia când e vizitată (fișier JS mai mic la început).
 *
 * SEO: `title` ajunge în tab și în Google (adăugăm singuri „· Ask Me Anything”),
 * iar `data.description` e textul de sub titlu în rezultatele căutării (140–160 de caractere).
 * `data.noindex: true` = Google să nu arate pagina (paginile private).
 */
export const routes: Routes = [
  {
    path: '',
    component: Home,
    title: 'Ask Me Anything',
    data: { description: 'Blogul unei studente la master la Poli: întrebări și răspunsuri, story time, citate, tutoriale și rezumate ale laboratoarelor pe care le predau.' },
  },
  {
    path: 'blog',
    loadComponent: () => import('./pages/blog-list/blog-list').then((m) => m.BlogList),
    title: 'Blog',
    data: { description: 'Toate articolele din Ask Me Anything: Q & A, story time, quotes, tutoriale și laboratoare de la Facultate, filtrate pe categorii.' },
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
    data: { description: 'Cine scrie Ask Me Anything: studentă la master la Poli, pasionată de psihologie, baze de date, AI și dezvoltare web.' },
  },
  {
    path: 'colaborari',
    loadComponent: () => import('./pages/collaborations/collaborations').then((m) => m.Collaborations),
    title: 'Colaborări',
    data: { description: 'Ateliere, consultanță și colaborări cu branduri: cum poți lucra cu Ask Me Anything și cum decurge o colaborare, pas cu pas.' },
  },
  {
    path: 'galerie',
    loadComponent: () => import('./pages/gallery/gallery-page').then((m) => m.GalleryPage),
    title: 'Galerie',
    data: { description: 'Galeria Ask Me Anything: proiecte, design și lucruri pe care le fac în timpul liber.' },
  },
  {
    path: 'intrebari',
    loadComponent: () => import('./pages/faq/faq-page').then((m) => m.FaqPage),
    title: 'Întrebări frecvente',
    data: { description: 'Răspunsuri la întrebările frecvente despre blog, newsletter și colaborări cu Ask Me Anything.' },
  },
  {
    path: 'contact',
    loadComponent: () => import('./pages/contact/contact').then((m) => m.Contact),
    title: 'Contact',
    data: { description: 'Scrie-mi pe Ask Me Anything: întrebări, idei de articole sau propuneri de colaborare. Răspuns în câteva zile.' },
  },

  // ── Paginile private: nu apar în meniu și nici în Google ──
  { path: 'newsletter/confirmare', loadComponent: () => import('./pages/newsletter/confirm').then((m) => m.NewsletterConfirm), title: 'Confirmă abonarea', data: { noindex: true } },
  { path: 'newsletter/dezabonare', loadComponent: () => import('./pages/newsletter/unsubscribe').then((m) => m.NewsletterUnsubscribe), title: 'Dezabonare', data: { noindex: true } },
  { path: 'autentificare', loadComponent: () => import('./pages/account/login').then((m) => m.Login), title: 'Autentificare', data: { noindex: true } },
  { path: 'inregistrare', loadComponent: () => import('./pages/account/register').then((m) => m.Register), title: 'Creează cont', data: { noindex: true } },
  { path: 'resetare-parola', loadComponent: () => import('./pages/account/reset-password').then((m) => m.ResetPassword), title: 'Resetează parola', data: { noindex: true } },
  { path: 'resetare-parola/noua', loadComponent: () => import('./pages/account/new-password').then((m) => m.NewPassword), title: 'Parolă nouă', data: { noindex: true } },
  { path: 'cont/confirmare', loadComponent: () => import('./pages/account/verify-account').then((m) => m.VerifyAccount), title: 'Confirmă contul', data: { noindex: true } },
  // canActivate: [authGuard] = pagina se deschide doar dacă ești logată; [adminGuard] = doar ca administratoare.
  { path: 'cont/articole/nou', canActivate: [adminGuard], loadComponent: () => import('./pages/account/post-editor').then((m) => m.PostEditor), title: 'Articol nou', data: { noindex: true } },
  { path: 'cont/articole/:slug/editeaza', canActivate: [adminGuard], loadComponent: () => import('./pages/account/post-editor').then((m) => m.PostEditor), title: 'Editează articolul', data: { noindex: true } },
  { path: 'cont/mesaje', canActivate: [adminGuard], loadComponent: () => import('./pages/account/messages').then((m) => m.Messages), title: 'Mesaje', data: { noindex: true } },
  { path: 'cont/pagini', canActivate: [adminGuard], loadComponent: () => import('./pages/account/pages-editor').then((m) => m.PagesEditor), title: 'Pagini', data: { noindex: true } },
  { path: 'cont/chei-api', canActivate: [adminGuard], loadComponent: () => import('./pages/account/api-keys').then((m) => m.ApiKeys), title: 'Chei API', data: { noindex: true } },
  { path: 'cont/statistici', canActivate: [adminGuard], loadComponent: () => import('./pages/account/stats').then((m) => m.StatsPage), title: 'Statistici', data: { noindex: true } },
  { path: 'cont/articole', canActivate: [adminGuard], loadComponent: () => import('./pages/account/my-posts').then((m) => m.MyPosts), title: 'Articolele mele', data: { noindex: true } },
  { path: 'cont', canActivate: [authGuard], loadComponent: () => import('./pages/account/account').then((m) => m.Account), title: 'Contul meu', data: { noindex: true } },

  { path: '**', loadComponent: () => import('./pages/not-found/not-found').then((m) => m.NotFound), title: 'Pagina nu există', data: { noindex: true } },
];
