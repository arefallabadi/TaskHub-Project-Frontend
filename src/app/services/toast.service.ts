import { Injectable } from '@angular/core';
import { BehaviorSubject, Observable } from 'rxjs';

export interface ToastMessage {
  id: number;
  message: string;
  type: 'success' | 'error' | 'warning' | 'info';
  duration?: number;
}

@Injectable({
  providedIn: 'root'
})
export class ToastService {
  private toasts: ToastMessage[] = [];
  private toastSubject = new BehaviorSubject<ToastMessage[]>([]);
  private idCounter = 0;

  getToasts(): Observable<ToastMessage[]> {
    return this.toastSubject.asObservable();
  }

  show(message: string, type: 'success' | 'error' | 'warning' | 'info' = 'info', duration: number = 7000) {
    const toast: ToastMessage = {
      id: this.idCounter++,
      message,
      type,
      duration
    };

    this.toasts.push(toast);
    this.toastSubject.next([...this.toasts]);

    if (duration > 0) {
      const toastId = toast.id;
      setTimeout(() => {
        this.remove(toastId);
      }, duration);
    }

    return toast.id;
  }

  success(message: string, duration?: number) {
    return this.show(message, 'success', duration ?? 7000);
  }

  error(message: string, duration?: number) {
    return this.show(message, 'error', duration ?? 7000);
  }

  warning(message: string, duration?: number) {
    return this.show(message, 'warning', duration ?? 7000);
  }

  info(message: string, duration?: number) {
    return this.show(message, 'info', duration ?? 7000);
  }

  remove(id: number) {
    this.toasts = this.toasts.filter(t => t.id !== id);
    this.toastSubject.next([...this.toasts]);
  }

  clear() {
    this.toasts = [];
    this.toastSubject.next([]);
  }
}

