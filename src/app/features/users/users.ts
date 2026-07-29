import { DatePipe } from '@angular/common';
import { Component, OnInit, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { EmptyState } from '../../core/empty-state';
import { UserService } from '../../core/user.service';
import { ToastService } from '../../core/toast.service';
import { Role, User, UserRequest, UserUpdateRequest } from '../../core/models';
import { extractErrorMessage } from '../../core/error.util';
import { TranslatePipe } from '../../core/i18n/translate.pipe';
import { TranslationService } from '../../core/i18n/translation.service';
import { RoleLabelPipe } from '../../core/i18n/role-label.pipe';

@Component({
  selector: 'app-users',
  imports: [FormsModule, DatePipe, RouterLink, EmptyState, TranslatePipe, RoleLabelPipe],
  templateUrl: './users.html'
})
export class Users implements OnInit {
  private readonly userService = inject(UserService);
  private readonly toast = inject(ToastService);
  private readonly i18n = inject(TranslationService);

  readonly manageableRoles: Role[] = ['STUDENT', 'INSTRUCTOR'];

  readonly users = signal<User[]>([]);
  readonly loading = signal(false);
  readonly error = signal('');
  readonly saving = signal(false);

  readonly editingId = signal<number | null>(null);
  editDraft: UserUpdateRequest = this.emptyEditDraft();

  form: UserRequest = this.emptyForm();

  ngOnInit(): void {
    this.load();
  }

  load(): void {
    this.loading.set(true);
    this.error.set('');
    this.userService.list().subscribe({
      next: (users) => {
        this.users.set(users);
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
    this.userService.createManaged(this.form).subscribe({
      next: (user) => {
        this.toast.success(this.i18n.translate('adminUsers.createdToast', { username: user.username }));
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

  startEdit(user: User): void {
    this.editingId.set(user.id);
    this.editDraft = { username: user.username, email: user.email, fullName: user.fullName, role: user.role };
  }

  cancelEdit(): void {
    this.editingId.set(null);
  }

  confirmEdit(user: User): void {
    this.userService.update(user.id, this.editDraft).subscribe({
      next: () => {
        this.toast.success(this.i18n.translate('adminUsers.updatedToast', { username: this.editDraft.username }));
        this.editingId.set(null);
        this.load();
      },
      error: (err) => this.toast.error(extractErrorMessage(err))
    });
  }

  deleteUser(user: User): void {
    const message = this.i18n.translate('adminUsers.deleteConfirm', { username: user.username });
    if (!confirm(message)) {
      return;
    }
    this.userService.delete(user.id).subscribe({
      next: () => {
        this.toast.success(this.i18n.translate('adminUsers.deletedToast', { username: user.username }));
        this.load();
      },
      error: (err) => this.toast.error(extractErrorMessage(err))
    });
  }

  private emptyForm(): UserRequest {
    return { username: '', email: '', fullName: '', password: '', role: 'STUDENT' };
  }

  private emptyEditDraft(): UserUpdateRequest {
    return { username: '', email: '', fullName: '', role: 'STUDENT' };
  }
}
