import { Injectable, signal } from '@angular/core';

export interface MessagePopup {
  id: number;
  senderId: number;
  senderName: string;
  avatarUrl: string | null;
  preview: string;
}

const AUTO_DISMISS_MS = 6000;

@Injectable({ providedIn: 'root' })
export class MessagePopupService {
  private counter = 0;
  readonly popups = signal<MessagePopup[]>([]);

  show(popup: Omit<MessagePopup, 'id'>): void {
    const id = ++this.counter;
    this.popups.update((list) => [...list, { ...popup, id }]);
    setTimeout(() => this.dismiss(id), AUTO_DISMISS_MS);
  }

  dismiss(id: number): void {
    this.popups.update((list) => list.filter((popup) => popup.id !== id));
  }
}
