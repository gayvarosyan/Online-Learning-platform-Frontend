import { Component, OnInit, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { forkJoin } from 'rxjs';
import { CourseService } from '../../core/course.service';
import { Icon } from '../../core/icon';
import { TranslatePipe } from '../../core/i18n/translate.pipe';
import { NotificationService } from '../../core/notification.service';
import { UserService } from '../../core/user.service';

@Component({
  selector: 'app-dashboard',
  imports: [RouterLink, Icon, TranslatePipe],
  templateUrl: './dashboard.html'
})
export class Dashboard implements OnInit {
  private readonly userService = inject(UserService);
  private readonly courseService = inject(CourseService);
  private readonly notificationService = inject(NotificationService);

  readonly userCount = signal<number | null>(null);
  readonly courseCount = signal<number | null>(null);
  readonly notificationCount = signal<number | null>(null);
  readonly loading = signal(false);
  readonly offline = signal(false);

  ngOnInit(): void {
    this.loading.set(true);
    forkJoin({
      users: this.userService.list(),
      courses: this.courseService.list({ size: 1 }),
      notifications: this.notificationService.list()
    }).subscribe({
      next: ({ users, courses, notifications }) => {
        this.userCount.set(users.length);
        this.courseCount.set(courses.totalElements);
        this.notificationCount.set(notifications.length);
        this.loading.set(false);
      },
      error: () => {
        this.offline.set(true);
        this.loading.set(false);
      }
    });
  }
}
