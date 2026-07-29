import { UpperCasePipe } from '@angular/common';
import { Component, ElementRef, HostListener, inject, signal } from '@angular/core';
import { Lang, TranslationService } from '../core/i18n/translation.service';

@Component({
  selector: 'app-language-switcher',
  imports: [UpperCasePipe],
  templateUrl: './language-switcher.html'
})
export class LanguageSwitcher {
  private readonly i18n = inject(TranslationService);
  private readonly host = inject(ElementRef);

  readonly lang = this.i18n.lang;
  readonly languages = this.i18n.languages;
  readonly open = signal(false);

  toggle(): void {
    this.open.update((value) => !value);
  }

  select(lang: Lang): void {
    this.i18n.setLang(lang);
    this.open.set(false);
  }

  @HostListener('document:click', ['$event'])
  onOutsideClick(event: MouseEvent): void {
    if (this.open() && !this.host.nativeElement.contains(event.target)) {
      this.open.set(false);
    }
  }
}
