import { Component, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { NotificationService } from '../../core/notification.service';
import { AnnouncementAudience, AnnouncementRequest } from '../../core/models';
import { extractErrorMessage } from '../../core/error.util';
import { TranslatePipe } from '../../core/i18n/translate.pipe';
import { TranslationService } from '../../core/i18n/translation.service';

@Component({
  selector: 'app-announcements',
  imports: [FormsModule, TranslatePipe],
  templateUrl: './announcements.html'
})
export class Announcements {
  private readonly notificationService = inject(NotificationService);
  private readonly i18n = inject(TranslationService);

  readonly sending = signal(false);
  readonly error = signal('');
  readonly success = signal('');

  form: AnnouncementRequest = this.emptyForm();

  send(): void {
    this.sending.set(true);
    this.error.set('');
    this.success.set('');
    this.notificationService.sendAnnouncement(this.form).subscribe({
      next: (res) => {
        this.success.set(this.i18n.translate('announcements.successNotice', { count: res.recipientCount }));
        this.form = this.emptyForm();
        this.sending.set(false);
      },
      error: (err) => {
        this.error.set(extractErrorMessage(err));
        this.sending.set(false);
      }
    });
  }

  private emptyForm(): AnnouncementRequest {
    return { subject: '', message: '', audience: 'ALL' as AnnouncementAudience };
  }
}
