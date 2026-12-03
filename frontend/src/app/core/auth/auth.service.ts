import { Injectable, signal } from '@angular/core';

const STORAGE_KEY = 'jurnal-boho-logged-in';

/**
 * Ține minte dacă ești logată.
 *
 * Faza 1 (acum): după ce completezi formularul de autentificare, scriem un semn în
 * sessionStorage (memoria tab-ului; dispare când închizi tab-ul). NU se verifică parola.
 *
 * Faza 2: login() trimite emailul și parola la Flask (POST /api/login), care răspunde
 * cu un token JWT. Păstrăm token-ul și îl trimitem la fiecare cerere de administrare.
 * Atunci serverul e cel care protejează datele, nu doar această pagină.
 */
@Injectable({ providedIn: 'root' })
export class AuthService {
  readonly loggedIn = signal(this.read());

  login(email: string): void {
    this.write(email);
    this.loggedIn.set(true);
  }

  logout(): void {
    try {
      sessionStorage.removeItem(STORAGE_KEY);
    } catch {
      // unele browsere (mod privat) nu permit sessionStorage; nu e grav
    }
    this.loggedIn.set(false);
  }

  private read(): boolean {
    try {
      return sessionStorage.getItem(STORAGE_KEY) !== null;
    } catch {
      return false;
    }
  }

  private write(email: string): void {
    try {
      sessionStorage.setItem(STORAGE_KEY, email);
    } catch {
      // fără sessionStorage, rămâi logată doar până la refresh
    }
  }
}
