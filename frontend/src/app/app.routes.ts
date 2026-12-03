import { Routes } from '@angular/router';
import { authGuard } from './core/auth/auth.guard';
import { Home } from './pages/home/home';

/**
 * Harta site-ului: ce componentă se afișează pentru fiecare adresă.
 * loadComponent încarcă pagina abia când e vizitată (fișier JS mai mic la început).
 */
export const routes: Routes = [
  { path: '', component: Home, title: 'Jurnal Boho' },
  { path: 'blog', loadComponent: () => import('./pages/blog-list/blog-list').then((m) => m.BlogList), title: 'Blog · Jurnal Boho' },
  { path: 'blog/:slug', loadComponent: () => import('./pages/post/post').then((m) => m.PostPage), title: 'Articol · Jurnal Boho' },
  { path: 'despre', loadComponent: () => import('./pages/about/about').then((m) => m.About), title: 'Despre · Jurnal Boho' },
  { path: 'colaborari', loadComponent: () => import('./pages/collaborations/collaborations').then((m) => m.Collaborations), title: 'Colaborări · Jurnal Boho' },
  { path: 'galerie', loadComponent: () => import('./pages/gallery/gallery-page').then((m) => m.GalleryPage), title: 'Galerie · Jurnal Boho' },
  { path: 'intrebari', loadComponent: () => import('./pages/faq/faq-page').then((m) => m.FaqPage), title: 'Întrebări · Jurnal Boho' },
  { path: 'contact', loadComponent: () => import('./pages/contact/contact').then((m) => m.Contact), title: 'Contact · Jurnal Boho' },
  // Paginile de cont nu apar în meniu: le deschizi direct, după adresă.
  { path: 'autentificare', loadComponent: () => import('./pages/account/login').then((m) => m.Login), title: 'Autentificare · Jurnal Boho' },
  { path: 'inregistrare', loadComponent: () => import('./pages/account/register').then((m) => m.Register), title: 'Creează cont · Jurnal Boho' },
  { path: 'resetare-parola', loadComponent: () => import('./pages/account/reset-password').then((m) => m.ResetPassword), title: 'Resetează parola · Jurnal Boho' },
  // canActivate: [authGuard] = pagina se deschide doar dacă ești logată.
  { path: 'cont/articole/nou', canActivate: [authGuard], loadComponent: () => import('./pages/account/post-editor').then((m) => m.PostEditor), title: 'Articol nou · Jurnal Boho' },
  { path: 'cont/articole/:slug/editeaza', canActivate: [authGuard], loadComponent: () => import('./pages/account/post-editor').then((m) => m.PostEditor), title: 'Editează articolul · Jurnal Boho' },
  { path: 'cont/articole', canActivate: [authGuard], loadComponent: () => import('./pages/account/my-posts').then((m) => m.MyPosts), title: 'Articolele mele · Jurnal Boho' },
  { path: 'cont', canActivate: [authGuard], loadComponent: () => import('./pages/account/account').then((m) => m.Account), title: 'Contul meu · Jurnal Boho' },
  { path: '**', loadComponent: () => import('./pages/not-found/not-found').then((m) => m.NotFound), title: 'Pagina nu există' },
];
