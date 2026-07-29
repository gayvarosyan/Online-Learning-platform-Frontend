import { Pipe, PipeTransform, inject } from '@angular/core';
import { TranslationService } from './translation.service';

const ROLE_KEYS: Record<string, string> = {
  STUDENT: 'common.roleStudent',
  INSTRUCTOR: 'common.roleInstructor',
  ADMIN: 'common.roleAdmin'
};

@Pipe({ name: 'roleLabel', pure: false })
export class RoleLabelPipe implements PipeTransform {
  private readonly i18n = inject(TranslationService);

  transform(role: string | null | undefined): string {
    if (!role) {
      return '';
    }
    const key = ROLE_KEYS[role];
    return key ? this.i18n.translate(key) : role;
  }
}
