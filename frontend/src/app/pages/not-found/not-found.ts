import { Component } from '@angular/core';
import { RouterLink } from '@angular/router';

/** Pagina 404: orice adresă necunoscută ajunge aici. */
@Component({
  selector: 'app-not-found',
  imports: [RouterLink],
  template: `
    <section class="section container nf">
      <span class="eyebrow">Eroare 404</span>
      <h1>Pagina nu există</h1>
      <p>Adresa poate avea o greșeală, sau pagina a fost mutată.</p>
      <a class="btn" routerLink="/">Înapoi acasă</a>
    </section>
  `,
  styles: `.nf { min-height: 50vh; display: grid; place-content: center; text-align: center; }`,
})
export class NotFound {}
