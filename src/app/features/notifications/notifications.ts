import { DatePipe } from '@angular/common';
import { Component, OnInit, inject, signal } from '@angular/core';
import { AuthService } from '../../core/auth.service';
import { EmptyState } from '../../core/empty-state';
import { NotificationService } from '../../core/notification.service';
import { Notification } from '../../core/models';
import { extractErrorMessage } from '../../core/error.util';
import { TranslatePipe } from '../../core/i18n/translate.pipe';

@Component({
  selector: 'app-notifications',
  imports: [DatePipe, EmptyState, TranslatePipe],
  templateUrl: './notifications.html'
})
export class Notifications implements OnInit {
  private readonly notificationService = inject(NotificationService);
  private readonly auth = inject(AuthService);

  readonly notifications = signal<Notification[]>([]);
  readonly loading = signal(false);
  readonly error = signal('');
  readonly viewingAll = signal(false);

  ngOnInit(): void {
    this.load();
  }

  load(): void {
    const user = this.auth.currentUser();
    if (!user) {
      return;
    }
    const isAdmin = user.role === 'ADMIN';
    this.viewingAll.set(isAdmin);
    this.loading.set(true);
    this.error.set('');
    const request = isAdmin ? this.notificationService.list() : this.notificationService.listByUser(user.id);
    request.subscribe({
      next: (list) => {
        this.notifications.set([...list].sort((a, b) => b.id - a.id));
        this.loading.set(false);
      },
      error: (err) => {
        this.error.set(extractErrorMessage(err));
        this.loading.set(false);
      }
    });
  }

  badgeClass(type: string): string {
    switch (type) {
      case 'USER_WELCOME':
        return 'badge ok';
      case 'ENROLLMENT_CONFIRMATION':
      case 'CLASS_GROUP_INVITE':
        return 'badge';
      default:
        return 'badge muted-badge';
    }
  }
}
