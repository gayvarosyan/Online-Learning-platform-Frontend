import { Component, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AuthService } from '../../core/auth.service';
import { TranslatePipe } from '../../core/i18n/translate.pipe';
import { defaultRouteFor } from '../../core/role.guard';

@Component({
  selector: 'app-not-found',
  imports: [RouterLink, TranslatePipe],
  templateUrl: './not-found.html'
})
export class NotFound {
  private readonly auth = inject(AuthService);
  private readonly user = this.auth.currentUser();
  readonly home = this.user ? defaultRouteFor(this.user.role) : '/login';
}
