import { CurrencyPipe } from '@angular/common';
import { Component, OnInit, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { CourseService } from '../../core/course.service';
import { UserService } from '../../core/user.service';
import { Avatar } from '../../core/avatar';
import { EmptyState } from '../../core/empty-state';
import { computeInitials } from '../../core/initials.util';
import { Course, CourseRequest, User } from '../../core/models';
import { extractErrorMessage } from '../../core/error.util';
import { TranslatePipe } from '../../core/i18n/translate.pipe';
import { TranslationService } from '../../core/i18n/translation.service';

@Component({
  selector: 'app-courses',
  imports: [FormsModule, CurrencyPipe, Avatar, EmptyState, TranslatePipe],
  templateUrl: './courses.html'
})
export class Courses implements OnInit {
  private readonly courseService = inject(CourseService);
  private readonly userService = inject(UserService);
  private readonly i18n = inject(TranslationService);

  readonly courses = signal<Course[]>([]);
  readonly loading = signal(false);
  readonly error = signal('');
  readonly success = signal('');
  readonly saving = signal(false);
  readonly deletingId = signal<number | null>(null);

  form: CourseRequest = this.emptyForm();

  readonly instructorResults = signal<User[]>([]);
  readonly searchingInstructors = signal(false);
  readonly instructorDropdownOpen = signal(false);

  ngOnInit(): void {
    this.load();
  }

  initialsFor(user: User): string {
    return computeInitials(user.fullName);
  }

  openInstructorDropdown(): void {
    this.instructorDropdownOpen.set(true);
    this.searchInstructors();
  }

  closeInstructorDropdown(): void {
    this.instructorDropdownOpen.set(false);
  }

  searchInstructors(): void {
    this.searchingInstructors.set(true);
    this.userService.searchCommunity({ search: this.form.instructorName, size: 50 }).subscribe({
      next: (page) => {
        this.instructorResults.set(page.content.filter((u) => u.role === 'INSTRUCTOR'));
        this.searchingInstructors.set(false);
      },
      error: (err) => {
        this.error.set(extractErrorMessage(err));
        this.searchingInstructors.set(false);
      }
    });
  }

  selectInstructor(user: User): void {
    this.form.instructorName = user.fullName;
    this.instructorDropdownOpen.set(false);
  }

  load(): void {
    this.loading.set(true);
    this.error.set('');
    this.courseService.list({ size: 100 }).subscribe({
      next: (page) => {
        this.courses.set(page.content);
        this.loading.set(false);
      },
      error: (err) => {
        this.error.set(extractErrorMessage(err));
        this.loading.set(false);
      }
    });
  }

  create(): void {
    this.saving.set(true);
    this.error.set('');
    this.success.set('');
    this.courseService.create(this.form).subscribe({
      next: (course) => {
        this.success.set(this.i18n.translate('adminCourses.createdNotice', { code: course.code, id: course.id }));
        this.form = this.emptyForm();
        this.saving.set(false);
        this.load();
      },
      error: (err) => {
        this.error.set(extractErrorMessage(err));
        this.saving.set(false);
      }
    });
  }

  deleteCourse(course: Course): void {
    if (!confirm(this.i18n.translate('adminCourses.deleteConfirm', { title: course.title }))) {
      return;
    }
    this.deletingId.set(course.id);
    this.courseService.delete(course.id).subscribe({
      next: () => {
        this.deletingId.set(null);
        this.load();
      },
      error: (err) => {
        this.error.set(extractErrorMessage(err));
        this.deletingId.set(null);
      }
    });
  }

  private emptyForm(): CourseRequest {
    return { code: '', title: '', description: '', instructorName: '', category: 'General', price: 0, published: true };
  }
}
