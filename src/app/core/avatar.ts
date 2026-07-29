import { Component, input } from '@angular/core';

@Component({
  selector: 'app-avatar',
  template: `
    @if (url()) {
      <img class="avatar avatar-img" [class]="size()" [src]="url()" [alt]="initials()" />
    } @else {
      <span class="avatar" [class]="size()">{{ initials() }}</span>
    }
  `,
  styles: `
    :host { display: inline-flex; flex-shrink: 0; }
  `
})
export class Avatar {
  readonly url = input<string | null | undefined>(null);
  readonly initials = input.required<string>();
  readonly size = input<'' | 'lg' | 'xl'>('');
}
