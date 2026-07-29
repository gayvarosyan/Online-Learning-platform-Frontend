import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { DatePipe } from '@angular/common';
import { AchievementService } from '../../core/achievement.service';
import { AuthService } from '../../core/auth.service';
import { Icon } from '../../core/icon';
import { TranslatePipe } from '../../core/i18n/translate.pipe';
import { Achievement, User } from '../../core/models';
import { extractErrorMessage } from '../../core/error.util';

@Component({
  selector: 'app-achievements',
  imports: [DatePipe, Icon, TranslatePipe],
  templateUrl: './achievements.html'
})
export class Achievements implements OnInit {
  private readonly achievementService = inject(AchievementService);
  private readonly auth = inject(AuthService);

  readonly user = signal<User | null>(this.auth.currentUser());
  readonly achievements = signal<Achievement[]>([]);
  readonly loading = signal(false);
  readonly error = signal('');

  readonly earnedCount = computed(() => this.achievements().filter((a) => a.earned).length);
  readonly totalCount = computed(() => this.achievements().length);
  readonly skeletonSlots = computed(() => Array.from({ length: 6 }, (_, i) => i));

  ngOnInit(): void {
    const current = this.user();
    if (!current) {
      return;
    }
    this.loading.set(true);
    this.achievementService.listByUser(current.id).subscribe({
      next: (list) => {
        this.achievements.set(list);
        this.loading.set(false);
      },
      error: (err) => {
        this.error.set(extractErrorMessage(err));
        this.loading.set(false);
      }
    });
  }
}
