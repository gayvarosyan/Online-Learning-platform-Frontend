import { CurrencyPipe } from '@angular/common';
import { Component, ElementRef, OnInit, computed, inject, signal, viewChild } from '@angular/core';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { AuthService } from '../../core/auth.service';
import { CourseService } from '../../core/course.service';
import { EmptyState } from '../../core/empty-state';
import { EnrollmentService } from '../../core/enrollment.service';
import { ToastService } from '../../core/toast.service';
import { extractErrorMessage } from '../../core/error.util';
import { exceedsMaxSize, isAllowedFileType } from '../../core/file-validation.util';
import { Icon } from '../../core/icon';
import { TranslatePipe } from '../../core/i18n/translate.pipe';
import { TranslationService } from '../../core/i18n/translation.service';
import { Course, Lesson, LessonMaterial } from '../../core/models';

const MAX_FILE_SIZE_BYTES = 200 * 1024 * 1024;
const ALLOWED_TYPES = [
  'application/pdf',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  'application/vnd.openxmlformats-officedocument.presentationml.presentation',
  'application/zip',
  'application/x-zip-compressed',
  'image/jpeg',
  'image/png',
  'image/webp',
  'image/gif',
  'video/mp4',
  'video/webm',
  'video/quicktime'
];

@Component({
  selector: 'app-course-detail',
  imports: [CurrencyPipe, RouterLink, Icon, EmptyState, TranslatePipe],
  templateUrl: './course-detail.html'
})
export class CourseDetail implements OnInit {
  private readonly route = inject(ActivatedRoute);
  private readonly courseService = inject(CourseService);
  private readonly enrollmentService = inject(EnrollmentService);
  private readonly auth = inject(AuthService);
  private readonly toast = inject(ToastService);
  private readonly i18n = inject(TranslationService);

  private readonly fileInput = viewChild<ElementRef<HTMLInputElement>>('materialFileInput');

  readonly course = signal<Course | null>(null);
  readonly lessons = signal<Lesson[]>([]);
  readonly completed = signal<Set<number>>(new Set());
  readonly enrollmentId = signal<number | null>(null);
  readonly loading = signal(false);
  readonly error = signal('');
  readonly enrolling = signal(false);
  readonly busyLessonId = signal<number | null>(null);

  readonly materialsByLesson = signal<Map<number, LessonMaterial[]>>(new Map());
  readonly uploadingLessonId = signal<number | null>(null);
  private uploadTargetLessonId: number | null = null;

  courseId = 0;

  readonly isEnrolled = computed(() => this.enrollmentId() !== null);
  readonly isStudent = computed(() => this.auth.currentUser()?.role === 'STUDENT');
  readonly canManageMaterials = computed(() => {
    const role = this.auth.currentUser()?.role;
    return role === 'INSTRUCTOR' || role === 'ADMIN';
  });
  readonly percent = computed(() => {
    const total = this.lessons().length;
    return total === 0 ? 0 : Math.round((this.completed().size / total) * 100);
  });

  ngOnInit(): void {
    this.courseId = Number(this.route.snapshot.paramMap.get('id'));
    this.loading.set(true);
    this.courseService.getById(this.courseId).subscribe({
      next: (course) => {
        this.course.set(course);
        this.loading.set(false);
      },
      error: (err) => {
        this.error.set(extractErrorMessage(err));
        this.loading.set(false);
      }
    });
    this.courseService.getLessons(this.courseId).subscribe({
      next: (lessons) => {
        this.lessons.set(lessons);
        lessons.forEach((lesson) => this.loadMaterials(lesson.id));
      },
      error: (err) => this.toast.error(extractErrorMessage(err))
    });
    this.resolveEnrollment();
  }

  materialsFor(lessonId: number): LessonMaterial[] {
    return this.materialsByLesson().get(lessonId) ?? [];
  }

  triggerUpload(lessonId: number): void {
    this.uploadTargetLessonId = lessonId;
    this.fileInput()?.nativeElement.click();
  }

  onMaterialFileSelected(event: Event): void {
    const input = event.target as HTMLInputElement;
    const file = input.files?.[0];
    const lessonId = this.uploadTargetLessonId;
    input.value = '';
    if (!file || lessonId === null) {
      return;
    }

    if (!isAllowedFileType(file, ALLOWED_TYPES)) {
      this.toast.error(this.i18n.translate('courseDetail.unsupportedFileType'));
      return;
    }
    if (exceedsMaxSize(file, MAX_FILE_SIZE_BYTES)) {
      this.toast.error(this.i18n.translate('courseDetail.fileTooLarge'));
      return;
    }

    this.uploadingLessonId.set(lessonId);
    this.courseService.uploadMaterial(lessonId, file).subscribe({
      next: () => {
        this.uploadingLessonId.set(null);
        this.loadMaterials(lessonId);
      },
      error: (err) => {
        this.toast.error(extractErrorMessage(err));
        this.uploadingLessonId.set(null);
      }
    });
  }

  deleteMaterial(material: LessonMaterial): void {
    if (!confirm(this.i18n.translate('courseDetail.deleteMaterialConfirm', { name: material.fileName }))) {
      return;
    }
    this.courseService.deleteMaterial(material.id).subscribe({
      next: () => this.loadMaterials(material.lessonId),
      error: (err) => this.toast.error(extractErrorMessage(err))
    });
  }

  private loadMaterials(lessonId: number): void {
    this.courseService.getMaterials(lessonId).subscribe({
      next: (materials) => {
        const map = new Map(this.materialsByLesson());
        map.set(lessonId, materials);
        this.materialsByLesson.set(map);
      },
      error: (err) => this.toast.error(extractErrorMessage(err))
    });
  }

  enroll(): void {
    const user = this.auth.currentUser();
    const course = this.course();
    if (!user || !course) {
      return;
    }
    this.enrolling.set(true);
    this.enrollmentService.enroll({ userId: user.id, courseId: course.id }).subscribe({
      next: () => {
        this.toast.success(this.i18n.translate('catalog.enrolledNotice', { title: course.title }));
        this.enrolling.set(false);
        this.resolveEnrollment();
      },
      error: (err) => {
        this.toast.error(extractErrorMessage(err));
        this.enrolling.set(false);
      }
    });
  }

  toggle(lesson: Lesson): void {
    const enrollmentId = this.enrollmentId();
    if (enrollmentId === null) {
      return;
    }
    this.busyLessonId.set(lesson.id);
    const request = this.completed().has(lesson.id)
      ? this.enrollmentService.uncompleteLesson(enrollmentId, lesson.id)
      : this.enrollmentService.completeLesson(enrollmentId, lesson.id);
    request.subscribe({
      next: (ids) => {
        this.completed.set(new Set(ids));
        this.busyLessonId.set(null);
      },
      error: (err) => {
        this.toast.error(extractErrorMessage(err));
        this.busyLessonId.set(null);
      }
    });
  }

  private resolveEnrollment(): void {
    const user = this.auth.currentUser();
    if (!user) {
      return;
    }
    this.enrollmentService.listByUser(user.id).subscribe({
      next: (list) => {
        const match = list.find((enrollment) => enrollment.courseId === this.courseId);
        this.enrollmentId.set(match ? match.id : null);
        if (match) {
          this.enrollmentService.completedLessons(match.id).subscribe({
            next: (ids) => this.completed.set(new Set(ids)),
            error: (err) => this.toast.error(extractErrorMessage(err))
          });
        }
      },
      error: (err) => this.toast.error(extractErrorMessage(err))
    });
  }
}
