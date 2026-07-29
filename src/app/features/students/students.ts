import { DatePipe } from '@angular/common';
import { Component, OnInit, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { UserService } from '../../core/user.service';
import { ToastService } from '../../core/toast.service';
import { EmptyState } from '../../core/empty-state';
import { User, UserRequest } from '../../core/models';
import { extractErrorMessage } from '../../core/error.util';
import { TranslatePipe } from '../../core/i18n/translate.pipe';
import { TranslationService } from '../../core/i18n/translation.service';

@Component({
  selector: 'app-students',
  imports: [FormsModule, DatePipe, RouterLink, EmptyState, TranslatePipe],
  templateUrl: './students.html'
})
export class Students implements OnInit {
  private readonly userService = inject(UserService);
  private readonly toast = inject(ToastService);
  private readonly i18n = inject(TranslationService);

  readonly students = signal<User[]>([]);
  readonly loading = signal(false);
  readonly error = signal('');
  readonly saving = signal(false);

  form: UserRequest = this.emptyForm();

  ngOnInit(): void {
    this.load();
  }

  load(): void {
    this.loading.set(true);
    this.error.set('');
    this.userService.list().subscribe({
      next: (users) => {
        this.students.set(users.filter((user) => user.role === 'STUDENT'));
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
    this.userService.register(this.form).subscribe({
      next: (user) => {
        this.toast.success(this.i18n.translate('students.createdToast', { username: user.username }));
        this.form = this.emptyForm();
        this.saving.set(false);
        this.load();
      },
      error: (err) => {
        this.toast.error(extractErrorMessage(err));
        this.saving.set(false);
      }
    });
  }

  private emptyForm(): UserRequest {
    return { username: '', email: '', fullName: '', password: '', role: 'STUDENT' };
  }
}
