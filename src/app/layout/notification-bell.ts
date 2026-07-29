import { Component, ElementRef, HostListener, OnDestroy, OnInit, computed, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { Subscription } from 'rxjs';
import { AuthService } from '../core/auth.service';
import { NotificationService } from '../core/notification.service';
import { Icon } from '../core/icon';
import { TranslatePipe } from '../core/i18n/translate.pipe';
import { RelativeTimePipe } from '../core/relative-time.pipe';
import { Notification } from '../core/models';

const LAST_SEEN_KEY = 'learnhub.notifications.lastSeen';

@Component({
  selector: 'app-notification-bell',
  imports: [RouterLink, Icon, RelativeTimePipe, TranslatePipe],
  templateUrl: './notification-bell.html'
})
export class NotificationBell implements OnInit, OnDestroy {
  private readonly notificationService = inject(NotificationService);
  private readonly auth = inject(AuthService);
  private readonly host = inject(ElementRef);

  readonly open = signal(false);
  readonly notifications = signal<Notification[]>([]);
  private readonly lastSeen = signal(Number(localStorage.getItem(LAST_SEEN_KEY) ?? 0));
  private streamSubscription?: Subscription;

  readonly recent = computed(() => this.notifications().slice(0, 6));
  readonly unread = computed(() => this.notifications().filter((item) => item.id > this.lastSeen()).length);

  ngOnInit(): void {
    this.refresh();
    this.listen();
  }

  ngOnDestroy(): void {
    this.streamSubscription?.unsubscribe();
  }

  refresh(): void {
    const user = this.auth.currentUser();
    if (!user) {
      return;
    }
    this.notificationService.listByUser(user.id).subscribe({
      next: (list) => this.notifications.set([...list].sort((a, b) => b.id - a.id)),
      error: () => undefined
    });
  }

  private listen(): void {
    const user = this.auth.currentUser();
    if (!user) {
      return;
    }
    this.streamSubscription = this.notificationService.stream(user.id).subscribe({
      next: (incoming) => this.receive(incoming),
      error: () => undefined
    });
  }

  private receive(incoming: Notification): void {
    this.notifications.update((list) =>
      list.some((item) => item.id === incoming.id)
        ? list
        : [incoming, ...list].sort((a, b) => b.id - a.id)
    );
  }

  toggle(): void {
    const next = !this.open();
    this.open.set(next);
    if (next) {
      this.markAllSeen();
      this.refresh();
    }
  }

  close(): void {
    this.open.set(false);
  }

  iconFor(type: string): string {
    switch (type) {
      case 'USER_WELCOME':
        return 'user';
      case 'ENROLLMENT_CONFIRMATION':
        return 'check';
      case 'CLASS_GROUP_INVITE':
        return 'users';
      default:
        return 'payment';
    }
  }

  @HostListener('document:click', ['$event'])
  onOutsideClick(event: MouseEvent): void {
    if (this.open() && !this.host.nativeElement.contains(event.target)) {
      this.open.set(false);
    }
  }

  private markAllSeen(): void {
    const maxId = this.notifications().reduce((max, item) => Math.max(max, item.id), this.lastSeen());
    this.lastSeen.set(maxId);
    localStorage.setItem(LAST_SEEN_KEY, String(maxId));
  }
}
