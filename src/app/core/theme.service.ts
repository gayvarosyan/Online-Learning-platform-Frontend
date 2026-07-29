import { Injectable, effect, signal } from '@angular/core';

type Theme = 'light' | 'dark' | 'pink';
const THEME_KEY = 'learnhub.theme';
const THEME_ORDER: Theme[] = ['light', 'dark', 'pink'];

@Injectable({ providedIn: 'root' })
export class ThemeService {
  readonly theme = signal<Theme>((localStorage.getItem(THEME_KEY) as Theme) ?? 'light');

  constructor() {
    effect(() => {
      const theme = this.theme();
      document.documentElement.setAttribute('data-theme', theme);
      localStorage.setItem(THEME_KEY, theme);
    });
  }

  toggle(): void {
    this.theme.update((current) => THEME_ORDER[(THEME_ORDER.indexOf(current) + 1) % THEME_ORDER.length]);
  }
}
