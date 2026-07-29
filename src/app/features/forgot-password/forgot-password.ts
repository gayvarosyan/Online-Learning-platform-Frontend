import { Component, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { AuthService } from '../../core/auth.service';
import { Logo } from '../../core/logo';
import { TranslatePipe } from '../../core/i18n/translate.pipe';
import { extractErrorMessage } from '../../core/error.util';

@Component({
  selector: 'app-forgot-password',
  imports: [FormsModule, RouterLink, TranslatePipe, Logo],
  templateUrl: './forgot-password.html'
})
export class ForgotPassword {
  private readonly auth = inject(AuthService);

  readonly submitting = signal(false);
  readonly submitted = signal(false);
  readonly error = signal('');

  email = '';

  submit(): void {
    this.submitting.set(true);
    this.error.set('');
    this.auth.forgotPassword(this.email).subscribe({

      next: () => {
        this.submitting.set(false);
        this.submitted.set(true);
      },
      error: (err) => {
        this.error.set(extractErrorMessage(err));
        this.submitting.set(false);
      }
    });
  }
}
