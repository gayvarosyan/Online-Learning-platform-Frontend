import { DatePipe } from '@angular/common';
import { Component, ElementRef, OnInit, computed, inject, signal, viewChild } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { AuthService } from '../../core/auth.service';
import { Avatar } from '../../core/avatar';
import { EnrollmentService } from '../../core/enrollment.service';
import { extractErrorMessage } from '../../core/error.util';
import { exceedsMaxSize, isAllowedFileType } from '../../core/file-validation.util';
import { Icon } from '../../core/icon';
import { computeInitials } from '../../core/initials.util';
import { PaymentService } from '../../core/payment.service';
import { ToastService } from '../../core/toast.service';
import { UserService } from '../../core/user.service';
import { TranslatePipe } from '../../core/i18n/translate.pipe';
import { RoleLabelPipe } from '../../core/i18n/role-label.pipe';
import { TranslationService } from '../../core/i18n/translation.service';

const MAX_FILE_SIZE_BYTES = 5 * 1024 * 1024;
const ALLOWED_TYPES = ['image/jpeg', 'image/png', 'image/webp'];
const MAX_BIO_LENGTH = 280;

@Component({
  selector: 'app-profile',
  imports: [DatePipe, FormsModule, Avatar, Icon, TranslatePipe, RoleLabelPipe],
  templateUrl: './profile.html'
})
export class Profile implements OnInit {
  private readonly auth = inject(AuthService);
  private readonly enrollmentService = inject(EnrollmentService);
  private readonly paymentService = inject(PaymentService);
  private readonly userService = inject(UserService);
  private readonly toast = inject(ToastService);
  private readonly i18n = inject(TranslationService);

  private readonly fileInput = viewChild<ElementRef<HTMLInputElement>>('fileInput');

  readonly user = this.auth.currentUser;
  readonly enrollmentCount = signal<number | null>(null);
  readonly paymentCount = signal<number | null>(null);
  readonly pictureError = signal('');
  readonly pictureUploading = signal(false);
  readonly bioError = signal('');
  readonly bioSaving = signal(false);
  readonly maxBioLength = MAX_BIO_LENGTH;

  bioDraft = '';

  readonly initials = computed(() => computeInitials(this.user()?.fullName));

  ngOnInit(): void {
    const current = this.user();
    if (!current) {
      return;
    }
    this.bioDraft = current.bio ?? '';
    this.enrollmentService.listByUser(current.id).subscribe({
      next: (list) => this.enrollmentCount.set(list.length),
      error: (err) => this.toast.error(extractErrorMessage(err))
    });
    this.paymentService.listByUser(current.id).subscribe({
      next: (list) => this.paymentCount.set(list.length),
      error: (err) => this.toast.error(extractErrorMessage(err))
    });
  }

  saveBio(): void {
    const current = this.user();
    if (!current) {
      return;
    }
    this.bioError.set('');
    this.bioSaving.set(true);
    this.userService.updateBio(current.id, this.bioDraft.trim()).subscribe({
      next: (updated) => {
        this.auth.updateUser(updated);
        this.bioDraft = updated.bio ?? '';
        this.bioSaving.set(false);
      },
      error: (err) => {
        this.bioError.set(extractErrorMessage(err));
        this.bioSaving.set(false);
      }
    });
  }

  triggerFileSelect(): void {
    this.fileInput()?.nativeElement.click();
  }

  onFileSelected(event: Event): void {
    const input = event.target as HTMLInputElement;
    const file = input.files?.[0];
    input.value = '';
    if (!file) {
      return;
    }

    this.pictureError.set('');
    if (!isAllowedFileType(file, ALLOWED_TYPES)) {
      this.pictureError.set(this.i18n.translate('profile.unsupportedImageType'));
      return;
    }
    if (exceedsMaxSize(file, MAX_FILE_SIZE_BYTES)) {
      this.pictureError.set(this.i18n.translate('profile.imageTooLarge'));
      return;
    }

    const current = this.user();
    if (!current) {
      return;
    }
    this.pictureUploading.set(true);
    this.userService.uploadProfilePicture(current.id, file).subscribe({
      next: (updated) => {
        this.auth.updateUser(updated);
        this.pictureUploading.set(false);
      },
      error: (err) => {
        this.pictureError.set(extractErrorMessage(err));
        this.pictureUploading.set(false);
      }
    });
  }

  removePicture(): void {
    const current = this.user();
    if (!current) {
      return;
    }
    this.pictureError.set('');
    this.pictureUploading.set(true);
    this.userService.deleteProfilePicture(current.id).subscribe({
      next: (updated) => {
        this.auth.updateUser(updated);
        this.pictureUploading.set(false);
      },
      error: (err) => {
        this.pictureError.set(extractErrorMessage(err));
        this.pictureUploading.set(false);
      }
    });
  }
}
