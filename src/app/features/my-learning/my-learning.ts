import { CurrencyPipe, DatePipe } from '@angular/common';
import { Component, OnInit, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AuthService } from '../../core/auth.service';
import { EmptyState } from '../../core/empty-state';
import { EnrollmentService } from '../../core/enrollment.service';
import { PaymentService } from '../../core/payment.service';
import { StreakService } from '../../core/streak.service';
import { Icon } from '../../core/icon';
import { TranslatePipe } from '../../core/i18n/translate.pipe';
import { RoleLabelPipe } from '../../core/i18n/role-label.pipe';
import { PaymentStatusPipe } from '../../core/i18n/payment-status.pipe';
import { Enrollment, Payment, Streak, User } from '../../core/models';
import { extractErrorMessage } from '../../core/error.util';

@Component({
  selector: 'app-my-learning',
  imports: [DatePipe, CurrencyPipe, RouterLink, Icon, EmptyState, TranslatePipe, RoleLabelPipe, PaymentStatusPipe],
  templateUrl: './my-learning.html'
})
export class MyLearning implements OnInit {
  private readonly enrollmentService = inject(EnrollmentService);
  private readonly paymentService = inject(PaymentService);
  private readonly streakService = inject(StreakService);
  private readonly auth = inject(AuthService);

  readonly user = signal<User | null>(this.auth.currentUser());
  readonly enrollments = signal<Enrollment[]>([]);
  readonly payments = signal<Payment[]>([]);
  readonly streak = signal<Streak | null>(null);
  readonly error = signal('');

  ngOnInit(): void {
    const current = this.user();
    if (!current) {
      return;
    }
    this.enrollmentService.listByUser(current.id).subscribe({
      next: (list) => this.enrollments.set(list),
      error: (err) => this.error.set(extractErrorMessage(err))
    });
    this.paymentService.listByUser(current.id).subscribe({
      next: (list) => this.payments.set(list),
      error: (err) => this.error.set(extractErrorMessage(err))
    });
    this.streakService.getStreak(current.id).subscribe({
      next: (result) => this.streak.set(result),
      error: (err) => this.error.set(extractErrorMessage(err))
    });
  }
}
