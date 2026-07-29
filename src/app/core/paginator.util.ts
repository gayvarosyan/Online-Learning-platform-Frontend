import { Signal, WritableSignal } from '@angular/core';

export function paginatorPrev(page: WritableSignal<number>, load: () => void): void {
  if (page() > 0) {
    page.update((value) => value - 1);
    load();
  }
}

export function paginatorNext(page: WritableSignal<number>, totalPages: Signal<number>, load: () => void): void {
  if (page() + 1 < totalPages()) {
    page.update((value) => value + 1);
    load();
  }
}
