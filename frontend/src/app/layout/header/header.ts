import { Component, ElementRef, HostListener, inject, signal } from '@angular/core';
import { NavigationEnd, Router, RouterLink, RouterLinkActive } from '@angular/router';
import { filter } from 'rxjs';
import { SITE } from '../../core/site.config';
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
  protected readonly menuOpen = signal(false);
  protected readonly searchOpen = signal(false);
  protected readonly scrolled = signal(false);
  // Ce dropdown e deschis acum (eticheta lui), sau null dacă niciunul.
  protected readonly openSubmenu = signal<string | null>(null);
  private readonly host = inject(ElementRef<HTMLElement>);

  constructor() {
    // Închidem meniul mobil după ce utilizatorul a ales o pagină.
    inject(Router)
      .events.pipe(filter((e) => e instanceof NavigationEnd))
      .subscribe(() => {
        this.menuOpen.set(false);
        this.searchOpen.set(false);
        this.openSubmenu.set(null);
      });
  }

  @HostListener('window:scroll')
  protected onScroll(): void {
    this.scrolled.set(window.scrollY > 10);
  }

  @HostListener('document:keydown.escape')
  protected onEscape(): void {
    this.menuOpen.set(false);
    this.searchOpen.set(false);
    this.openSubmenu.set(null);
  }

  /** Un click oriunde în afara header-ului închide dropdown-ul. */
  @HostListener('document:click', ['$event'])
  protected onDocumentClick(event: MouseEvent): void {
    if (!this.host.nativeElement.contains(event.target as Node)) this.openSubmenu.set(null);
  }

  protected toggleSubmenu(label: string): void {
    this.openSubmenu.set(this.openSubmenu() === label ? null : label);
  }
}
