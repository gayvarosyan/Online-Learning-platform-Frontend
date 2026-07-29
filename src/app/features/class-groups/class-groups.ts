import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { forkJoin } from 'rxjs';
import { AuthService } from '../../core/auth.service';
import { ClassGroupService } from '../../core/class-group.service';
import { CourseService } from '../../core/course.service';
import { UserService } from '../../core/user.service';
import { ToastService } from '../../core/toast.service';
import { Avatar } from '../../core/avatar';
import { EmptyState } from '../../core/empty-state';
import { computeInitials } from '../../core/initials.util';
import { ClassGroup, ClassGroupMember, ClassGroupRequest, Course, User } from '../../core/models';
import { extractErrorMessage } from '../../core/error.util';
import { TranslatePipe } from '../../core/i18n/translate.pipe';
import { TranslationService } from '../../core/i18n/translation.service';

@Component({
  selector: 'app-class-groups',
  imports: [FormsModule, RouterLink, Avatar, EmptyState, TranslatePipe],
  templateUrl: './class-groups.html'
})
export class ClassGroups implements OnInit {
  private readonly classGroupService = inject(ClassGroupService);
  private readonly courseService = inject(CourseService);
  private readonly userService = inject(UserService);
  private readonly auth = inject(AuthService);
  private readonly toast = inject(ToastService);
  private readonly i18n = inject(TranslationService);

  readonly groups = signal<ClassGroup[]>([]);
  readonly courses = signal<Course[]>([]);
  readonly loading = signal(false);
  readonly saving = signal(false);
  readonly deletingId = signal<number | null>(null);
  readonly isAdmin = computed(() => this.auth.currentUser()?.role === 'ADMIN');

  readonly usersById = signal<Map<number, User>>(new Map());
  readonly groupMembers = signal<Map<number, ClassGroupMember[]>>(new Map());

  form: ClassGroupRequest = this.emptyForm();
  selectedCourseId: number | null = null;

  readonly selectedInstructor = signal<User | null>(null);
  instructorSearch = '';
  readonly instructorResults = signal<User[]>([]);
  readonly searchingInstructors = signal(false);
  readonly instructorDropdownOpen = signal(false);

  studentSearch = '';
  readonly studentResults = signal<User[]>([]);
  readonly searchingStudents = signal(false);
  readonly studentDropdownOpen = signal(false);
  readonly pendingStudents = signal<User[]>([]);

  ngOnInit(): void {
    this.selectedInstructor.set(this.defaultInstructor());
    this.courseService.list({ size: 100 }).subscribe({
      next: (page) => this.courses.set(page.content),
      error: (err) => this.toast.error(extractErrorMessage(err))
    });
    this.load();
  }

  initialsFor(user: User | null): string {
    return computeInitials(user?.fullName);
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
    this.userService.searchCommunity({ search: this.instructorSearch, size: 50 }).subscribe({
      next: (page) => {
        this.instructorResults.set(page.content.filter((u) => u.role === 'INSTRUCTOR'));
        this.searchingInstructors.set(false);
      },
      error: (err) => {
        this.toast.error(extractErrorMessage(err));
        this.searchingInstructors.set(false);
      }
    });
  }

  selectInstructor(user: User): void {
    this.selectedInstructor.set(user);
    this.instructorResults.set([]);
    this.instructorSearch = '';
    this.instructorDropdownOpen.set(false);
  }

  openStudentDropdown(): void {
    this.studentDropdownOpen.set(true);
    this.searchStudents();
  }

  closeStudentDropdown(): void {
    this.studentDropdownOpen.set(false);
  }

  searchStudents(): void {
    this.searchingStudents.set(true);
    this.userService.searchCommunity({ search: this.studentSearch, size: 30 }).subscribe({
      next: (page) => {
        const pendingIds = new Set(this.pendingStudents().map((u) => u.id));
        this.studentResults.set(page.content.filter((u) => u.role === 'STUDENT' && !pendingIds.has(u.id)));
        this.searchingStudents.set(false);
      },
      error: (err) => {
        this.toast.error(extractErrorMessage(err));
        this.searchingStudents.set(false);
      }
    });
  }

  addPendingStudent(user: User): void {
    this.pendingStudents.update((list) => [...list, user]);
    this.studentResults.set(this.studentResults().filter((u) => u.id !== user.id));
  }

  removePendingStudent(user: User): void {
    this.pendingStudents.update((list) => list.filter((u) => u.id !== user.id));
  }

  load(): void {
    this.loading.set(true);
    const request$ = this.isAdmin() ? this.classGroupService.getAll() : this.classGroupService.getByInstructor(this.auth.currentUser()!.id);
    request$.subscribe({
      next: (groups) => {
        this.groups.set(groups);
        this.loading.set(false);
        this.loadGroupExtras(groups);
      },
      error: (err) => {
        this.toast.error(extractErrorMessage(err));
        this.loading.set(false);
      }
    });
  }

  instructorNameFor(group: ClassGroup): string {
    return this.usersById().get(group.instructorId)?.fullName ?? '…';
  }

  studentNamesFor(group: ClassGroup): string {
    const members = this.groupMembers().get(group.id);
    if (members === undefined) {
      return '…';
    }
    if (members.length === 0) {
      return this.i18n.translate('classGroups.noStudents');
    }
    return members.map((m) => this.usersById().get(m.userId)?.fullName ?? `#${m.userId}`).join(', ');
  }

  deleteGroup(group: ClassGroup): void {
    if (!confirm(this.i18n.translate('classGroups.deleteConfirm', { name: group.name }))) {
      return;
    }
    this.deletingId.set(group.id);
    this.classGroupService.delete(group.id).subscribe({
      next: () => {
        this.deletingId.set(null);
        this.load();
      },
      error: (err) => {
        this.toast.error(extractErrorMessage(err));
        this.deletingId.set(null);
      }
    });
  }

  private loadGroupExtras(groups: ClassGroup[]): void {
    groups.forEach((group) => {
      this.ensureUserCached(group.instructorId);
      this.classGroupService.getMembers(group.id).subscribe({
        next: (members) => {
          const map = new Map(this.groupMembers());
          map.set(group.id, members);
          this.groupMembers.set(map);
          members.forEach((m) => this.ensureUserCached(m.userId));
        },
        error: () => undefined
      });
    });
  }

  private ensureUserCached(userId: number): void {
    if (this.usersById().has(userId)) {
      return;
    }
    this.userService.getById(userId).subscribe({
      next: (user) => {
        const map = new Map(this.usersById());
        map.set(userId, user);
        this.usersById.set(map);
      },
      error: () => undefined
    });
  }

  create(): void {
    const instructor = this.selectedInstructor();
    if (this.selectedCourseId == null || !instructor) {
      return;
    }
    this.saving.set(true);
    this.form.instructorId = instructor.id;
    this.classGroupService.create(this.selectedCourseId, this.form).subscribe({
      next: (group) => {
        const invites = this.pendingStudents().map((student) => this.classGroupService.invite(group.id, student.id));
        const finish = () => {
          this.toast.success(this.i18n.translate('classGroups.createdToast', { name: group.name }));
          this.form = this.emptyForm();
          this.selectedCourseId = null;
          this.selectedInstructor.set(this.defaultInstructor());
          this.pendingStudents.set([]);
          this.saving.set(false);
          this.load();
        };
        if (invites.length > 0) {
          forkJoin(invites).subscribe({ next: finish, error: (err) => { this.toast.error(extractErrorMessage(err)); finish(); } });
        } else {
          finish();
        }
      },
      error: (err) => {
        this.toast.error(extractErrorMessage(err));
        this.saving.set(false);
      }
    });
  }

  private defaultInstructor(): User | null {
    const user = this.auth.currentUser();
    return user?.role === 'INSTRUCTOR' ? user : null;
  }

  private emptyForm(): ClassGroupRequest {
    return { instructorId: this.auth.currentUser()!.id, name: '', description: '' };
  }
}
