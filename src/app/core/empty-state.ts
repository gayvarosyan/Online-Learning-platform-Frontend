import { Component, input } from '@angular/core';
import { Icon } from './icon';

@Component({
  selector: 'app-empty-state',
  imports: [Icon],
  template: `
    <div class="empty-state">
      <span class="empty-state-icon"><app-icon [name]="icon()" /></span>
      <p>{{ message() }}</p>
      <ng-content />
    </div>
  `,
  styles: `
    :host { display: block; }
  `
})
export class EmptyState {
  readonly icon = input<string>('folder');
  readonly message = input.required<string>();
}
