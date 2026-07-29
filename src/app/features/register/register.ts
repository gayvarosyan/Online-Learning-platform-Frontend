import { Component, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { UserService } from '../../core/user.service';
import { Logo } from '../../core/logo';
import { TranslatePipe } from '../../core/i18n/translate.pipe';
import { Role, UserRequest } from '../../core/models';
import { extractErrorMessage } from '../../core/error.util';

@Component({
  selector: 'app-register',
  imports: [FormsModule, RouterLink, TranslatePipe, Logo],
  templateUrl: './register.html'
})
export class Register {
  private readonly userService = inject(UserService);
  private readonly router = inject(Router);

  readonly roles: Role[] = ['STUDENT', 'INSTRUCTOR'];
  readonly error = signal('');
  readonly submitting = signal(false);

  form: UserRequest = { username: '', email: '', fullName: '', password: '', role: 'STUDENT' };

  submit(): void {
    this.submitting.set(true);
    this.error.set('');
    this.userService.register(this.form).subscribe({
      next: () => this.router.navigate(['/login'], { queryParams: { registered: 1 } }),
      error: (err) => {
        this.error.set(extractErrorMessage(err));
        this.submitting.set(false);
      }
    });
  }
}
