import { Component, input } from '@angular/core';

let logoIdCounter = 0;

@Component({
  selector: 'app-logo',
  template: `
    <svg viewBox="0 0 24 24" fill="none" [class]="size()" xmlns="http://www.w3.org/2000/svg">
      <defs>
        <linearGradient [attr.id]="gradId" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" style="stop-color: var(--indigo)" />
          <stop offset="100%" style="stop-color: var(--indigo-dark)" />
        </linearGradient>
      </defs>
      <path [attr.fill]="'url(#' + gradId + ')'"
            d="M12 7.2C10 5.6 7 5 3.8 5.3V17c3.2-.3 6.2.2 8.2 1.9 2-1.7 5-2.2 8.2-1.9V5.3C17 5 14 5.6 12 7.2Z" />
      <path [attr.stroke]="'url(#' + gradId + ')'" stroke-width="1.3" stroke-linecap="round" d="M12 7.2V18.6" />
      <path class="logo-spark" [attr.fill]="'url(#' + gradId + ')'"
            d="M12 1.2l.85 2.15L15 4.2l-2.15.85L12 7.2l-.85-2.15L9 4.2l2.15-.85L12 1.2Z" />
    </svg>
  `,
  styles: `
    :host { display: inline-flex; align-items: center; justify-content: center; }
    svg { width: 1.6rem; height: 1.6rem; display: block; }
    svg.lg { width: 2.4rem; height: 2.4rem; }
    svg.xl { width: 4rem; height: 4rem; }

    .logo-spark {
      transform-origin: 12px 4.2px;
      animation: logo-spark-pulse 2.4s ease-in-out infinite;
    }

    @keyframes logo-spark-pulse {
      0%, 100% { transform: scale(1); opacity: 0.88; }
      50% { transform: scale(1.3); opacity: 1; }
    }

    @media (prefers-reduced-motion: reduce) {
      .logo-spark { animation: none; }
    }
  `
})
export class Logo {
  readonly size = input<'' | 'lg' | 'xl'>('');
  protected readonly gradId = `logo-grad-${++logoIdCounter}`;
}
