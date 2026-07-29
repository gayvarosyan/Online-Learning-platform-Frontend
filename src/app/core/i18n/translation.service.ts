import { Injectable, effect, signal } from '@angular/core';
import { en } from './en';
import { ru } from './ru';
import { hy } from './hy';

export type Lang = 'en' | 'ru' | 'hy';

const LANG_KEY = 'learnhub.lang';
const SUPPORTED: Lang[] = ['en', 'ru', 'hy'];
const DICTIONARIES: Record<Lang, unknown> = { en, ru, hy };

function detectInitialLang(): Lang {
  const stored = localStorage.getItem(LANG_KEY) as Lang | null;
  if (stored && SUPPORTED.includes(stored)) {
    return stored;
  }
  const browserLang = navigator.language?.slice(0, 2);
  if (browserLang === 'ru') return 'ru';
  if (browserLang === 'hy') return 'hy';
  return 'en';
}

function lookup(dict: unknown, key: string): string | undefined {
  let current: any = dict;
  for (const part of key.split('.')) {
    if (current == null) return undefined;
    current = current[part];
  }
  return typeof current === 'string' ? current : undefined;
}

@Injectable({ providedIn: 'root' })
export class TranslationService {
  readonly lang = signal<Lang>(detectInitialLang());

  readonly languages: { code: Lang; label: string }[] = [
    { code: 'en', label: 'EN' },
    { code: 'ru', label: 'RU' },
    { code: 'hy', label: 'HY' }
  ];

  constructor() {
    effect(() => {
      localStorage.setItem(LANG_KEY, this.lang());
    });
  }

  setLang(lang: Lang): void {
    this.lang.set(lang);
  }

  translate(key: string, params?: Record<string, string | number>): string {
    const text = lookup(DICTIONARIES[this.lang()], key) ?? lookup(DICTIONARIES.en, key) ?? key;
    if (!params) {
      return text;
    }
    return Object.entries(params).reduce(
      (result, [paramKey, value]) => result.replace(new RegExp(`{{${paramKey}}}`, 'g'), String(value)),
      text
    );
  }
}
