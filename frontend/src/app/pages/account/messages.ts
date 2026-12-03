import { DatePipe } from '@angular/common';
import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { ContactMessage, MessageStatus, MessagesService } from '../../core/services/messages.service';
import { matchesSearch } from '../../core/post-filters';

/**
 * /cont/mesaje  Mesajele din formularul de contact. Fiecare ajunge și pe email;
 * aici le vezi pe toate, le marchezi citite, le arhivezi sau le ștergi.
 * „Răspunde” deschide programul tău de email cu adresa vizitatorului completată.
 */
@Component({
  selector: 'app-messages',
  imports: [RouterLink, DatePipe],
  template: `
    <section class="msg container">
      <h1>Mesaje</h1>
      <p class="msg__links"><a routerLink="/cont">Înapoi la cont</a></p>

      <div class="msg__tools">
        <div class="msg__tabs" role="tablist">
          @for (tab of tabs; track tab.id) {
            <button type="button" role="tab" [attr.aria-selected]="view() === tab.id" [class.is-active]="view() === tab.id" (click)="show(tab.id)">
              {{ tab.label }} @if (tab.id === 'inbox' && unread()) { <span class="msg__count">{{ unread() }}</span> }
            </button>
          }
        </div>
        <input type="search" class="msg__search" placeholder="Caută după nume, email sau text…" aria-label="Caută în mesaje"
               [value]="term()" (input)="term.set($any($event.target).value)" />
      </div>

      @if (error()) { <p class="msg__error" role="alert">{{ error() }}</p> }

      <ul class="msg__list">
        @for (m of filtered(); track m.id) {
          <li class="msg__item" [class.is-new]="m.status === 'new'">
            <div class="msg__head">
              <strong>{{ m.name || '(fără nume)' }}</strong>
              <a [href]="'mailto:' + m.email">{{ m.email }}</a>
              @if (m.phone) { <span>{{ m.phone }}</span> }
              <time [attr.datetime]="m.createdAt">{{ m.createdAt | date: 'd MMMM y, HH:mm' : '' : 'ro' }}</time>
              @if (m.status === 'new') { <span class="msg__badge">nou</span> }
            </div>
            <p class="msg__text">{{ m.message }}</p>
            <div class="msg__actions">
              <a class="btn btn--outline" [href]="replyLink(m)" (click)="mark(m, 'read')">Răspunde</a>
              @if (m.status === 'new') {
                <button type="button" class="btn btn--outline" (click)="mark(m, 'read')" [disabled]="busy() === m.id">Marchează citit</button>
              } @else if (m.status === 'read') {
                <button type="button" class="btn btn--outline" (click)="mark(m, 'new')" [disabled]="busy() === m.id">Marchează necitit</button>
              }
              @if (m.status !== 'archived') {
                <button type="button" class="btn btn--outline" (click)="mark(m, 'archived')" [disabled]="busy() === m.id">Arhivează</button>
              } @else {
                <button type="button" class="btn btn--outline" (click)="mark(m, 'read')" [disabled]="busy() === m.id">Scoate din arhivă</button>
              }
              <button type="button" class="btn btn--outline" (click)="remove(m)" [disabled]="busy() === m.id">Șterge</button>
            </div>
          </li>
        } @empty {
          <li class="msg__empty">{{ loading() ? 'Se încarcă…' : term() ? 'Niciun mesaj nu se potrivește.' : view() === 'archived' ? 'Arhiva e goală.' : 'Nu ai mesaje deocamdată.' }}</li>
        }
      </ul>
    </section>
  `,
  styleUrl: './messages.scss',
})
export class Messages implements OnInit {
  private readonly service = inject(MessagesService);

  protected readonly tabs = [
    { id: 'inbox' as const, label: 'Primite' },
    { id: 'archived' as const, label: 'Arhivă' },
  ];
  protected readonly view = signal<'inbox' | 'archived'>('inbox');
  private readonly messages = signal<ContactMessage[]>([]);
  protected readonly unread = signal(0);
  protected readonly term = signal('');
  protected readonly loading = signal(true);
  protected readonly busy = signal('');
  protected readonly error = signal('');

  protected readonly filtered = computed(() =>
    this.messages().filter((m) => matchesSearch(this.term(), m.name, m.email, m.phone, m.message)),
  );

  ngOnInit(): void {
    this.reload();
  }

  protected show(view: 'inbox' | 'archived'): void {
    this.view.set(view);
    this.reload();
  }

  /** Linkul „mailto:” cu adresa, subiectul și mesajul vizitatorului citat. */
  protected replyLink(m: ContactMessage): string {
    const quoted = m.message.split('\n').map((line) => `> ${line}`).join('\n');
    return `mailto:${m.email}?subject=${encodeURIComponent('Re: mesajul tău de pe Ask Me Anything')}&body=${encodeURIComponent(`\n\n${quoted}`)}`;
  }

  protected mark(m: ContactMessage, status: MessageStatus): void {
    if (m.status === status) return;
    this.busy.set(m.id);
    this.service.setStatus(m.id, status).subscribe({ next: () => this.reload(), error: (e: Error) => this.fail(e) });
  }

  protected remove(m: ContactMessage): void {
    if (!confirm(`Ștergi mesajul de la ${m.name || m.email}? Nu se mai poate recupera.`)) return;
    this.busy.set(m.id);
    this.service.delete(m.id).subscribe({ next: () => this.reload(), error: (e: Error) => this.fail(e) });
  }

  private fail(err: Error): void {
    this.error.set(err.message);
    this.busy.set('');
  }

  private reload(): void {
    this.service.list(this.view() === 'archived' ? 'archived' : undefined).subscribe({
      next: ({ messages, unread }) => {
        this.messages.set(messages);
        this.unread.set(unread);
        this.loading.set(false);
        this.busy.set('');
        this.error.set('');
      },
      error: (e: Error) => {
        this.loading.set(false);
        this.fail(e);
      },
    });
  }
}
