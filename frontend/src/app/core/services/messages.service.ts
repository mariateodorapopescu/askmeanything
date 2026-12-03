import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable, catchError, map, throwError } from 'rxjs';

export type MessageStatus = 'new' | 'read' | 'archived';

export interface ContactMessage {
  id: string;
  name: string;
  email: string;
  phone: string;
  message: string;
  status: MessageStatus;
  createdAt: string;
}

interface ApiMessage {
  id: string;
  name: string;
  email: string;
  phone: string;
  message: string;
  status: MessageStatus;
  created_at: string;
}

function friendly(err: HttpErrorResponse): Error {
  if (err.status === 0) return new Error('Serverul nu răspunde. Încearcă din nou peste puțin timp.');
  if (err.status === 429) return new Error('Ai trimis deja câteva mesaje. Mai încearcă peste un minut.');
  if (err.status === 400 || err.status === 422) return new Error('Verifică emailul și mesajul (cel puțin 10 caractere).');
  if (err.status === 401) return new Error('Sesiunea a expirat. Intră din nou în cont.');
  return new Error(err.error?.eroare ?? 'Nu am putut trimite. Încearcă din nou.');
}

/** Formularul de contact (public) și mesajele primite (în cont, pentru administratoare). */
@Injectable({ providedIn: 'root' })
export class MessagesService {
  private readonly http = inject(HttpClient);

  send(data: { name: string; email: string; phone: string; message: string; website: string }): Observable<string> {
    return this.http.post<{ message: string }>('/api/contact', data).pipe(
      map((res) => res.message),
      catchError((err) => throwError(() => friendly(err))),
    );
  }

  list(status?: MessageStatus): Observable<{ messages: ContactMessage[]; unread: number }> {
    const params: Record<string, string> = status ? { stare: status } : {};
    return this.http.get<{ mesaje: ApiMessage[]; noi: number }>('/api/admin/messages', { params }).pipe(
      map((res) => ({
        unread: res.noi,
        messages: res.mesaje.map(({ created_at, ...m }) => ({ ...m, createdAt: created_at })),
      })),
      catchError((err) => throwError(() => friendly(err))),
    );
  }

  setStatus(id: string, status: MessageStatus): Observable<unknown> {
    return this.http.patch(`/api/admin/messages/${encodeURIComponent(id)}`, { status }).pipe(catchError((err) => throwError(() => friendly(err))));
  }

  delete(id: string): Observable<unknown> {
    return this.http.delete(`/api/admin/messages/${encodeURIComponent(id)}`).pipe(catchError((err) => throwError(() => friendly(err))));
  }
}
