import { Component, OnInit, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { AuthService } from '../../core/auth.service';
import { Icon } from '../../core/icon';
import { Logo } from '../../core/logo';
import { defaultRouteFor } from '../../core/role.guard';
import { TranslatePipe } from '../../core/i18n/translate.pipe';
import { TranslationService } from '../../core/i18n/translation.service';
import { LoginRequest } from '../../core/models';
import { extractErrorMessage } from '../../core/error.util';

@Component({
  selector: 'app-login',
  imports: [FormsModule, RouterLink, TranslatePipe, Logo, Icon],
  templateUrl: './login.html'
})
export class Login implements OnInit {
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);
  private readonly i18n = inject(TranslationService);

  readonly error = signal('');
  readonly notice = signal('');
  readonly submitting = signal(false);
  readonly showPassword = signal(false);

  form: LoginRequest = { username: '', password: '' };

  ngOnInit(): void {
    const user = this.auth.currentUser();
    if (user) {
      this.router.navigate([defaultRouteFor(user.role)]);
      return;
    }
    if (this.route.snapshot.queryParamMap.has('registered')) {
      this.notice.set(this.i18n.translate('auth.login.accountCreatedNotice'));
    }
  }

  submit(): void {
    this.submitting.set(true);
    this.error.set('');
    this.auth.login(this.form).subscribe({
      next: (res) => this.router.navigate([defaultRouteFor(res.user.role)]),
      error: (err) => {
        this.error.set(extractErrorMessage(err));
        this.submitting.set(false);
      }
    });
  }
}
