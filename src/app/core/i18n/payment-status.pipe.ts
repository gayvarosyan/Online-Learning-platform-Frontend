import { Pipe, PipeTransform, inject } from '@angular/core';
import { TranslationService } from './translation.service';

const STATUS_KEYS: Record<string, string> = {
  PENDING: 'common.statusPending',
  COMPLETED: 'common.statusCompleted',
  FAILED: 'common.statusFailed'
};

@Pipe({ name: 'paymentStatus', pure: false })
export class PaymentStatusPipe implements PipeTransform {
  private readonly i18n = inject(TranslationService);

  transform(status: string | null | undefined): string {
    if (!status) {
      return '';
    }
    const key = STATUS_KEYS[status];
    return key ? this.i18n.translate(key) : status;
  }
}
