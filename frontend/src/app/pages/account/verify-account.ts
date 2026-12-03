import { Component, OnInit, inject, input, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AuthService } from '../../core/auth/auth.service';

/** /cont/confirmare?token=...  Pagina deschisă din emailul primit la crearea contului. */
@Component({
  selector: 'app-verify-account',
  imports: [RouterLink],
  template: `
    <section class="account-form">
      @switch (state()) {
        @case ('loading') { <h1>Confirm contul…</h1> }
        @case ('ok') {
          <h1>Cont confirmat</h1>
          <p class="account-form__note" role="status">{{ message() }}</p>
          <a class="btn" routerLink="/autentificare">Intră în cont</a>
        }
        @case ('error') {
          <h1>Linkul nu mai merge</h1>
          <p class="account-form__error" role="alert">{{ message() }}</p>
          <a class="btn btn--outline" routerLink="/inregistrare">Creează cont</a>
        }
      }
    </section>
  `,
})
export class VerifyAccount implements OnInit {
  private readonly auth = inject(AuthService);
  readonly token = input<string>();
  protected readonly state = signal<'loading' | 'ok' | 'error'>('loading');
  protected readonly message = signal('');

  ngOnInit(): void {
    this.auth.verify(this.token() ?? '').subscribe({
      next: (message) => {
        this.message.set(message);
        this.state.set('ok');
      },
      error: (err: Error) => {
        this.message.set(err.message);
        this.state.set('error');
      },
    });
  }
}
