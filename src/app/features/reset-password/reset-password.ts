import { Component, OnInit, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { AuthService } from '../../core/auth.service';
import { Logo } from '../../core/logo';
import { TranslatePipe } from '../../core/i18n/translate.pipe';
import { extractErrorMessage } from '../../core/error.util';

@Component({
  selector: 'app-reset-password',
  imports: [FormsModule, RouterLink, TranslatePipe, Logo],
  templateUrl: './reset-password.html'
})
export class ResetPassword implements OnInit {
  private readonly auth = inject(AuthService);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);

  readonly submitting = signal(false);
  readonly submitted = signal(false);
  readonly error = signal('');
  readonly missingToken = signal(false);

  newPassword = '';
  private token = '';

  ngOnInit(): void {
    const token = this.route.snapshot.queryParamMap.get('token');
    if (!token) {
      this.missingToken.set(true);
      return;
    }
    this.token = token;
  }

  submit(): void {
    this.submitting.set(true);
    this.error.set('');
    this.auth.resetPassword(this.token, this.newPassword).subscribe({
      next: () => {
        this.submitting.set(false);
        this.submitted.set(true);
        setTimeout(() => this.router.navigate(['/login']), 2500);
      },
      error: (err) => {
        this.error.set(extractErrorMessage(err));
        this.submitting.set(false);
      }
    });
  }
}
