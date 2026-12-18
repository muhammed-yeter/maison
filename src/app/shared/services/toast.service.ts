import { Injectable, signal } from '@angular/core';

export type ToastKind = 'ok' | 'info' | 'error';

export interface ToastAction {
  label: string;
  path?: string;
  run?: () => void;
}

export interface Toast { id: number; text: string; kind: ToastKind; actions: ToastAction[] }

type Actions = ToastAction | ToastAction[] | undefined;

@Injectable({ providedIn: 'root' })
export class ToastService {
  readonly toasts = signal<Toast[]>([]);
  private seq = 0;

  show(text: string, action?: Actions, ms = 4000): void {
    this.push('ok', text, action, ms);
  }

  info(text: string, action?: Actions, ms = 4000): void {
    this.push('info', text, action, ms);
  }

  error(text: string, action?: Actions, ms = 6000): void {
    this.push('error', text, action, ms);
  }

  dismiss(id: number): void {
    this.toasts.update(t => t.filter(x => x.id !== id));
  }

  private push(kind: ToastKind, text: string, action: Actions, ms: number): void {
    const id = ++this.seq;
    const actions = action === undefined ? [] : Array.isArray(action) ? action : [action];
    this.toasts.update(t => [...t.slice(-2), { id, text, kind, actions }]);
    setTimeout(() => this.dismiss(id), ms);
  }
}
