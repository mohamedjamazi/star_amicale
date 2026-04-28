import { Injectable, signal } from '@angular/core';

export type ToastType = 'success' | 'error' | 'info';

export interface ToastMessage {
  id: number;
  title: string;
  message: string;
  type: ToastType;
}

@Injectable({
  providedIn: 'root'
})
export class ToastService {
  readonly toasts = signal<ToastMessage[]>([]);
  private nextId = 1;

  show(title: string, message: string, type: ToastType = 'info', durationMs = 3500): void {
    const id = this.nextId++;
    const toast: ToastMessage = { id, title, message, type };

    this.toasts.update((current) => [...current, toast]);

    window.setTimeout(() => {
      this.dismiss(id);
    }, durationMs);
  }

  success(title: string, message: string, durationMs?: number): void {
    this.show(title, message, 'success', durationMs);
  }

  error(title: string, message: string, durationMs?: number): void {
    this.show(title, message, 'error', durationMs);
  }

  info(title: string, message: string, durationMs?: number): void {
    this.show(title, message, 'info', durationMs);
  }

  dismiss(id: number): void {
    this.toasts.update((current) => current.filter((toast) => toast.id !== id));
  }
}
