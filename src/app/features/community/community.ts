import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { AuthService } from '../../core/auth.service';
import { Avatar } from '../../core/avatar';
import { EmptyState } from '../../core/empty-state';
import { extractErrorMessage } from '../../core/error.util';
import { computeInitials } from '../../core/initials.util';
import { User } from '../../core/models';
import { paginatorNext, paginatorPrev } from '../../core/paginator.util';
import { UserService } from '../../core/user.service';
import { TranslatePipe } from '../../core/i18n/translate.pipe';
import { RoleLabelPipe } from '../../core/i18n/role-label.pipe';

@Component({
  selector: 'app-community',
  imports: [FormsModule, RouterLink, Avatar, EmptyState, TranslatePipe, RoleLabelPipe],
  templateUrl: './community.html'
})
export class Community implements OnInit {
  private readonly userService = inject(UserService);
  private readonly auth = inject(AuthService);

  readonly members = signal<User[]>([]);
  readonly loading = signal(false);
  readonly error = signal('');

  readonly page = signal(0);
  readonly totalPages = signal(0);
  readonly totalElements = signal(0);

  search = '';

  readonly skeletonRows = computed(() => Array.from({ length: 8 }, (_, i) => i));

  ngOnInit(): void {
    this.load();
  }

  load(): void {
    this.loading.set(true);
    this.error.set('');
    this.userService.searchCommunity({ search: this.search, page: this.page() }).subscribe({
      next: (res) => {
        this.members.set(res.content);
        this.totalPages.set(res.totalPages);
        this.totalElements.set(res.totalElements);
        this.loading.set(false);
      },
      error: (err) => {
        this.error.set(extractErrorMessage(err));
        this.loading.set(false);
      }
    });
  }

  applyFilters(): void {
    this.page.set(0);
    this.load();
  }

  prev(): void {
    paginatorPrev(this.page, () => this.load());
  }

  next(): void {
    paginatorNext(this.page, this.totalPages, () => this.load());
  }

  initialsFor(member: User): string {
    return computeInitials(member.fullName);
  }

  isSelf(member: User): boolean {
    return this.auth.currentUser()?.id === member.id;
  }
}
