import { Component, ElementRef, HostListener, computed, inject, signal } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { AuthService } from '../core/auth.service';
import { Avatar } from '../core/avatar';
import { Icon } from '../core/icon';
import { TranslatePipe } from '../core/i18n/translate.pipe';
import { RoleLabelPipe } from '../core/i18n/role-label.pipe';
import { computeInitials } from '../core/initials.util';

@Component({
  selector: 'app-user-menu',
  imports: [RouterLink, Icon, Avatar, TranslatePipe, RoleLabelPipe],
  templateUrl: './user-menu.html'
})
export class UserMenu {
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);
  private readonly host = inject(ElementRef);

  readonly user = this.auth.currentUser;
  readonly open = signal(false);

  readonly initials = computed(() => computeInitials(this.user()?.fullName));

  toggle(): void {
    this.open.update((value) => !value);
  }

  close(): void {
    this.open.set(false);
  }

  signOut(): void {
    this.open.set(false);
    this.auth.logout();
    this.router.navigate(['/login']);
  }

  @HostListener('document:click', ['$event'])
  onOutsideClick(event: MouseEvent): void {
    if (this.open() && !this.host.nativeElement.contains(event.target)) {
      this.open.set(false);
    }
  }
}
