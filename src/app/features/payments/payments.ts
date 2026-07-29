import { CurrencyPipe, DatePipe } from '@angular/common';
import { Component, OnInit, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { AuthService } from '../../core/auth.service';
import { CourseService } from '../../core/course.service';
import { EmptyState } from '../../core/empty-state';
import { PaymentService } from '../../core/payment.service';
import { UserService } from '../../core/user.service';
import { Course, Payment, User } from '../../core/models';
import { extractErrorMessage } from '../../core/error.util';
import { TranslatePipe } from '../../core/i18n/translate.pipe';
import { PaymentStatusPipe } from '../../core/i18n/payment-status.pipe';
import { TranslationService } from '../../core/i18n/translation.service';

@Component({
  selector: 'app-payments',
  imports: [FormsModule, DatePipe, CurrencyPipe, EmptyState, TranslatePipe, PaymentStatusPipe],
  templateUrl: './payments.html'
})
export class Payments implements OnInit {
  private readonly paymentService = inject(PaymentService);
  private readonly userService = inject(UserService);
  private readonly courseService = inject(CourseService);
  private readonly auth = inject(AuthService);
  private readonly i18n = inject(TranslationService);

  readonly users = signal<User[]>([]);
  readonly courses = signal<Course[]>([]);
  readonly payments = signal<Payment[]>([]);
  readonly error = signal('');
  readonly success = signal('');
  readonly saving = signal(false);
  readonly isAdmin = signal(false);
  readonly loadingPayments = signal(false);

  selectedUserId: number | null = null;
  selectedCourseId: number | null = null;
  amount = 0;

  ngOnInit(): void {
    const user = this.auth.currentUser();
    if (!user) {
      return;
    }
    this.courseService.list({ size: 100 }).subscribe({
      next: (page) => this.courses.set(page.content),
      error: (err) => this.error.set(extractErrorMessage(err))
    });

    if (user.role === 'ADMIN') {
      this.isAdmin.set(true);
      this.userService.list().subscribe({
        next: (list) => this.users.set(list),
        error: (err) => this.error.set(extractErrorMessage(err))
      });
    } else {
      this.selectedUserId = user.id;
      this.loadPayments();
    }
  }

  onCourseChange(): void {
    const course = this.courses().find((item) => item.id === this.selectedCourseId);
    if (course) {
      this.amount = course.price;
    }
  }

  loadPayments(): void {
    if (this.selectedUserId == null) {
      this.payments.set([]);
      return;
    }
    this.error.set('');
    this.loadingPayments.set(true);
    this.paymentService.listByUser(this.selectedUserId).subscribe({
      next: (list) => {
        this.payments.set(list);
        this.loadingPayments.set(false);
      },
      error: (err) => {
        this.error.set(extractErrorMessage(err));
        this.loadingPayments.set(false);
      }
    });
  }

  pay(): void {
    if (this.selectedUserId == null || this.selectedCourseId == null) {
      return;
    }
    this.saving.set(true);
    this.error.set('');
    this.success.set('');
    this.paymentService.pay({ userId: this.selectedUserId, courseId: this.selectedCourseId, amount: this.amount }).subscribe({
      next: (payment) => {
        this.success.set(this.i18n.translate('adminPayments.successNotice', { id: payment.id, status: this.translateStatus(payment.status) }));
        this.saving.set(false);
        this.loadPayments();
      },
      error: (err) => {
        this.error.set(extractErrorMessage(err));
        this.saving.set(false);
      }
    });
  }

  private translateStatus(status: string): string {
    const statusKeys: Record<string, string> = {
      PENDING: 'common.statusPending',
      COMPLETED: 'common.statusCompleted',
      FAILED: 'common.statusFailed'
    };
    const key = statusKeys[status];
    return key ? this.i18n.translate(key) : status;
  }
}
