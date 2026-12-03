import { Component, ElementRef, HostListener, effect, inject, signal } from '@angular/core';
import { NavigationEnd, Router, RouterLink, RouterLinkActive } from '@angular/router';
import { filter } from 'rxjs';
import { SITE, navQuery } from '../../core/site.config';
import { Icon } from '../../shared/icon/icon';

/**
 * Header lipicios (rămâne sus la scroll): meniu în stânga, numele blogului
 * în centru, căutare și rețele sociale în dreapta. Pe telefon, meniul
 * se deschide ca un panou lateral.
 */
@Component({
  selector: 'app-header',
  imports: [RouterLink, RouterLinkActive, Icon],
  templateUrl: './header.html',
  styleUrl: './header.scss',
})
export class Header {
  protected readonly site = SITE;
  protected readonly navQuery = navQuery;
  protected readonly menuOpen = signal(false);
  protected readonly searchOpen = signal(false);
  // Ce dropdown e deschis acum (eticheta lui), sau null dacă niciunul.
  protected readonly openSubmenu = signal<string | null>(null);
  /** Al doilea nivel (ex. Facultate → laboratoare). */
  protected readonly openNested = signal<string | null>(null);
  private readonly host = inject(ElementRef<HTMLElement>);

  private readonly router = inject(Router);

  constructor() {
    // Când se deschide căutarea, punem cursorul direct în câmp.
    effect(() => {
      if (this.searchOpen()) {
        setTimeout(() => (this.host.nativeElement.querySelector('#search-input') as HTMLInputElement | null)?.focus());
      }
    });

    // Închidem meniul mobil după ce utilizatorul a ales o pagină.
    this.router
      .events.pipe(filter((e) => e instanceof NavigationEnd))
      .subscribe(() => {
        this.menuOpen.set(false);
        this.searchOpen.set(false);
        this.openSubmenu.set(null);
        this.openNested.set(null);
      });
  }

  @HostListener('document:keydown.escape')
  protected onEscape(): void {
    this.menuOpen.set(false);
    this.searchOpen.set(false);
    this.openSubmenu.set(null);
    this.openNested.set(null);
  }

  /** Un click oriunde în afara header-ului închide dropdown-ul. */
  @HostListener('document:click', ['$event'])
  protected onDocumentClick(event: MouseEvent): void {
    if (!this.host.nativeElement.contains(event.target as Node)) this.openSubmenu.set(null);
  }

  /** Trimite căutarea: lista de blog filtrează articolele după ?cauta=... */
  protected search(event: Event, term: string): void {
    event.preventDefault();
    const q = term.trim();
    this.router.navigate(['/blog'], { queryParams: q ? { cauta: q } : {} });
  }

  protected toggleSubmenu(label: string): void {
    this.openSubmenu.set(this.openSubmenu() === label ? null : label);
    this.openNested.set(null);
  }

  protected toggleNested(label: string): void {
    this.openNested.set(this.openNested() === label ? null : label);
  }
}
