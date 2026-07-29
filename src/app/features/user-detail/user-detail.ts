import { DatePipe, Location } from '@angular/common';
import { Component, OnInit, inject, signal, computed } from '@angular/core';
import { ActivatedRoute } from '@angular/router';
import { Avatar } from '../../core/avatar';
import { EnrollmentService } from '../../core/enrollment.service';
import { extractErrorMessage } from '../../core/error.util';
import { computeInitials } from '../../core/initials.util';
import { PaymentService } from '../../core/payment.service';
import { User } from '../../core/models';
import { UserService } from '../../core/user.service';
import { TranslatePipe } from '../../core/i18n/translate.pipe';
import { RoleLabelPipe } from '../../core/i18n/role-label.pipe';

@Component({
  selector: 'app-user-detail',
  imports: [DatePipe, Avatar, TranslatePipe, RoleLabelPipe],
  templateUrl: './user-detail.html'
})
export class UserDetail implements OnInit {
  private readonly route = inject(ActivatedRoute);
  private readonly location = inject(Location);
  private readonly userService = inject(UserService);
  private readonly enrollmentService = inject(EnrollmentService);
  private readonly paymentService = inject(PaymentService);

  readonly user = signal<User | null>(null);
  readonly loading = signal(false);
  readonly error = signal('');
  readonly enrollmentCount = signal<number | null>(null);
  readonly paymentCount = signal<number | null>(null);

  readonly initials = computed(() => computeInitials(this.user()?.fullName));

  ngOnInit(): void {
    const id = Number(this.route.snapshot.paramMap.get('id'));
    this.load(id);
  }

  goBack(): void {
    this.location.back();
  }

  private load(id: number): void {
    this.loading.set(true);
    this.error.set('');
    this.userService.getById(id).subscribe({
      next: (user) => {
        this.user.set(user);
        this.loading.set(false);
        this.enrollmentService.listByUser(user.id).subscribe({
          next: (list) => this.enrollmentCount.set(list.length),
          error: () => undefined
        });
        this.paymentService.listByUser(user.id).subscribe({
          next: (list) => this.paymentCount.set(list.length),
          error: () => undefined
        });
      },
      error: (err) => {
        this.error.set(extractErrorMessage(err));
        this.loading.set(false);
      }
    });
  }
}
