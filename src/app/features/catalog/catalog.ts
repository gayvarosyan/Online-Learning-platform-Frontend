import { CurrencyPipe } from '@angular/common';
import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { AuthService } from '../../core/auth.service';
import { CourseService } from '../../core/course.service';
import { EmptyState } from '../../core/empty-state';
import { EnrollmentService } from '../../core/enrollment.service';
import { ToastService } from '../../core/toast.service';
import { Course, Enrollment } from '../../core/models';
import { extractErrorMessage } from '../../core/error.util';
import { TranslatePipe } from '../../core/i18n/translate.pipe';
import { TranslationService } from '../../core/i18n/translation.service';
import { paginatorNext, paginatorPrev } from '../../core/paginator.util';

@Component({
  selector: 'app-catalog',
  imports: [FormsModule, RouterLink, CurrencyPipe, EmptyState, TranslatePipe],
  templateUrl: './catalog.html'
})
export class Catalog implements OnInit {
  private readonly courseService = inject(CourseService);
  private readonly enrollmentService = inject(EnrollmentService);
  private readonly auth = inject(AuthService);
  private readonly toast = inject(ToastService);
  private readonly i18n = inject(TranslationService);

  readonly courses = signal<Course[]>([]);
  readonly categories = signal<string[]>([]);
  readonly enrollments = signal<Enrollment[]>([]);
  readonly loading = signal(false);
  readonly error = signal('');
  readonly enrollingId = signal<number | null>(null);

  readonly page = signal(0);
  readonly totalPages = signal(0);
  readonly totalElements = signal(0);

  search = '';
  category = '';

  readonly enrolledCourseIds = computed(() => new Set(this.enrollments().map((e) => e.courseId)));
  readonly isStudent = computed(() => this.auth.currentUser()?.role === 'STUDENT');

  ngOnInit(): void {
    this.courseService.getCategories().subscribe({
      next: (categories) => this.categories.set(categories),
      error: (err) => this.toast.error(extractErrorMessage(err))
    });
    this.refreshEnrollments();
    this.load();
  }

  load(): void {
    this.loading.set(true);
    this.error.set('');
    this.courseService.list({ search: this.search, category: this.category, page: this.page() }).subscribe({
      next: (res) => {
        this.courses.set(res.content);
        this.totalPages.set(res.totalPages);
        this.totalElements.set(res.totalElements);
        this.loading.set(false);
      },
      error: (err) => {
        this.error.set(extractErrorMessage(err));
        this.loading.set(false);
      }
    });
  }

  applyFilters(): void {
    this.page.set(0);
    this.load();
  }

  prev(): void {
    paginatorPrev(this.page, () => this.load());
  }

  next(): void {
    paginatorNext(this.page, this.totalPages, () => this.load());
  }

  enroll(course: Course): void {
    const user = this.auth.currentUser();
    if (!user) {
      return;
    }
    this.enrollingId.set(course.id);
    this.enrollmentService.enroll({ userId: user.id, courseId: course.id }).subscribe({
      next: () => {
        this.toast.success(this.i18n.translate('catalog.enrolledNotice', { title: course.title }));
        this.enrollingId.set(null);
        this.refreshEnrollments();
      },
      error: (err) => {
        this.toast.error(extractErrorMessage(err));
        this.enrollingId.set(null);
      }
    });
  }

  private refreshEnrollments(): void {
    const user = this.auth.currentUser();
    if (!user) {
      return;
    }
    this.enrollmentService.listByUser(user.id).subscribe({
      next: (list) => this.enrollments.set(list),
      error: (err) => this.toast.error(extractErrorMessage(err))
    });
  }
}
