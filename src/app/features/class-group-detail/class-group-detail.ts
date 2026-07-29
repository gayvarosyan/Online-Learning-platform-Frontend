import { DatePipe } from '@angular/common';
import { Component, OnInit, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { ClassGroupService } from '../../core/class-group.service';
import { CourseService } from '../../core/course.service';
import { UserService } from '../../core/user.service';
import { ToastService } from '../../core/toast.service';
import { Avatar } from '../../core/avatar';
import { EmptyState } from '../../core/empty-state';
import { computeInitials } from '../../core/initials.util';
import { ClassGroup, ClassGroupMember, Lesson, LessonRequest, User } from '../../core/models';
import { extractErrorMessage } from '../../core/error.util';
import { TranslatePipe } from '../../core/i18n/translate.pipe';
import { TranslationService } from '../../core/i18n/translation.service';

@Component({
  selector: 'app-class-group-detail',
  imports: [FormsModule, DatePipe, RouterLink, Avatar, EmptyState, TranslatePipe],
  templateUrl: './class-group-detail.html',
  styleUrl: './class-group-detail.css'
})
export class ClassGroupDetail implements OnInit {
  private readonly route = inject(ActivatedRoute);
  private readonly classGroupService = inject(ClassGroupService);
  private readonly courseService = inject(CourseService);
  private readonly userService = inject(UserService);
  private readonly toast = inject(ToastService);
  private readonly i18n = inject(TranslationService);

  groupId = 0;

  readonly group = signal<ClassGroup | null>(null);
  readonly members = signal<ClassGroupMember[]>([]);
  readonly usersById = signal<Map<number, User>>(new Map());
  readonly lessons = signal<Lesson[]>([]);
  readonly loading = signal(false);
  readonly savingLesson = signal(false);

  search = '';
  readonly searchResults = signal<User[]>([]);
  readonly searching = signal(false);

  lessonForm: LessonRequest = this.emptyLessonForm();

  ngOnInit(): void {
    this.groupId = Number(this.route.snapshot.paramMap.get('id'));
    this.load();
  }

  load(): void {
    this.loading.set(true);
    this.classGroupService.getById(this.groupId).subscribe({
      next: (group) => {
        this.group.set(group);
        this.loading.set(false);
        this.courseService.getLessons(group.courseId).subscribe({
          next: (lessons) => this.lessons.set(lessons),
          error: (err) => this.toast.error(extractErrorMessage(err))
        });
      },
      error: (err) => {
        this.toast.error(extractErrorMessage(err));
        this.loading.set(false);
      }
    });
    this.classGroupService.getMembers(this.groupId).subscribe({
      next: (members) => {
        this.members.set(members);
        members.forEach((member) => this.ensureUserCached(member.userId));
      },
      error: (err) => this.toast.error(extractErrorMessage(err))
    });
  }

  userFor(userId: number): User | null {
    return this.usersById().get(userId) ?? null;
  }

  initialsFor(user: User | null): string {
    return computeInitials(user?.fullName);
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

  searchStudents(): void {
    if (!this.search.trim()) {
      this.searchResults.set([]);
      return;
    }
    this.searching.set(true);
    this.userService.searchCommunity({ search: this.search, size: 8 }).subscribe({
      next: (page) => {
        const memberIds = new Set(this.members().map((m) => m.userId));
        this.searchResults.set(page.content.filter((u) => u.role === 'STUDENT' && !memberIds.has(u.id)));
        this.searching.set(false);
      },
      error: (err) => {
        this.toast.error(extractErrorMessage(err));
        this.searching.set(false);
      }
    });
  }

  invite(user: User): void {
    this.classGroupService.invite(this.groupId, user.id).subscribe({
      next: () => {
        this.toast.success(this.i18n.translate('classGroups.invitedToast', { name: user.fullName }));
        this.searchResults.set(this.searchResults().filter((u) => u.id !== user.id));
        this.load();
      },
      error: (err) => this.toast.error(extractErrorMessage(err))
    });
  }

  removeMember(member: ClassGroupMember): void {
    const user = this.userFor(member.userId);
    if (!confirm(this.i18n.translate('classGroups.removeMemberConfirm', { name: user?.fullName ?? member.userId }))) {
      return;
    }
    this.classGroupService.removeMember(this.groupId, member.userId).subscribe({
      next: () => this.load(),
      error: (err) => this.toast.error(extractErrorMessage(err))
    });
  }

  addLesson(): void {
    const group = this.group();
    if (!group) {
      return;
    }
    this.savingLesson.set(true);
    this.courseService.addLesson(group.courseId, this.lessonForm).subscribe({
      next: () => {
        this.toast.success(this.i18n.translate('classGroups.lessonAddedToast', { title: this.lessonForm.title }));
        this.lessonForm = this.emptyLessonForm();
        this.savingLesson.set(false);
        this.courseService.getLessons(group.courseId).subscribe({
          next: (lessons) => this.lessons.set(lessons),
          error: (err) => this.toast.error(extractErrorMessage(err))
        });
      },
      error: (err) => {
        this.toast.error(extractErrorMessage(err));
        this.savingLesson.set(false);
      }
    });
  }

  private emptyLessonForm(): LessonRequest {
    return { title: '', content: '', orderIndex: this.lessons().length, durationMinutes: 0 };
  }
}
