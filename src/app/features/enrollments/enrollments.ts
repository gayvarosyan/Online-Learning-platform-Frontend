import { DatePipe } from '@angular/common';
import { Component, OnInit, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { CourseService } from '../../core/course.service';
import { EmptyState } from '../../core/empty-state';
import { EnrollmentService } from '../../core/enrollment.service';
import { UserService } from '../../core/user.service';
import { Course, Enrollment, User } from '../../core/models';
import { extractErrorMessage } from '../../core/error.util';
import { TranslatePipe } from '../../core/i18n/translate.pipe';
import { TranslationService } from '../../core/i18n/translation.service';

@Component({
  selector: 'app-enrollments',
  imports: [FormsModule, DatePipe, EmptyState, TranslatePipe],
  templateUrl: './enrollments.html'
})
export class Enrollments implements OnInit {
  private readonly enrollmentService = inject(EnrollmentService);
  private readonly userService = inject(UserService);
  private readonly courseService = inject(CourseService);
  private readonly i18n = inject(TranslationService);

  readonly users = signal<User[]>([]);
  readonly courses = signal<Course[]>([]);
  readonly enrollments = signal<Enrollment[]>([]);
  readonly error = signal('');
  readonly success = signal('');
  readonly saving = signal(false);
  readonly loadingEnrollments = signal(false);

  selectedUserId: number | null = null;
  selectedCourseId: number | null = null;

  ngOnInit(): void {
    this.userService.list().subscribe({
      next: (u) => this.users.set(u),
      error: (err) => this.error.set(extractErrorMessage(err))
    });
    this.courseService.list({ size: 100 }).subscribe({
      next: (page) => this.courses.set(page.content),
      error: (err) => this.error.set(extractErrorMessage(err))
    });
  }

  loadEnrollments(): void {
    if (this.selectedUserId == null) {
      this.enrollments.set([]);
      return;
    }
    this.error.set('');
    this.loadingEnrollments.set(true);
    this.enrollmentService.listByUser(this.selectedUserId).subscribe({
      next: (list) => {
        this.enrollments.set(list);
        this.loadingEnrollments.set(false);
      },
      error: (err) => {
        this.error.set(extractErrorMessage(err));
        this.loadingEnrollments.set(false);
      }
    });
  }

  enroll(): void {
    if (this.selectedUserId == null || this.selectedCourseId == null) {
      return;
    }
    this.saving.set(true);
    this.error.set('');
    this.success.set('');
    this.enrollmentService.enroll({ userId: this.selectedUserId, courseId: this.selectedCourseId }).subscribe({
      next: (enrollment) => {
        this.success.set(this.i18n.translate('enrollments.successNotice', { title: enrollment.courseTitle, id: enrollment.id }));
        this.selectedCourseId = null;
        this.saving.set(false);
        this.loadEnrollments();
      },
      error: (err) => {
        this.error.set(extractErrorMessage(err));
        this.saving.set(false);
      }
    });
  }
}
