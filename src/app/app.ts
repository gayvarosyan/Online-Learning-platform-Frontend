import { Component, computed, effect, inject, signal } from '@angular/core';
import { Title } from '@angular/platform-browser';
import { NavigationEnd, Router, RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { filter } from 'rxjs';
import { AuthService } from './core/auth.service';
import { ChatService } from './core/chat.service';
import { MessagePopupService } from './core/message-popup.service';
import { ThemeService } from './core/theme.service';
import { ToastService } from './core/toast.service';
import { UserService } from './core/user.service';
import { Avatar } from './core/avatar';
import { computeInitials } from './core/initials.util';
import { ChatMessage } from './core/models';
import { Icon } from './core/icon';
import { Logo } from './core/logo';
import { TranslatePipe } from './core/i18n/translate.pipe';
import { NotificationBell } from './layout/notification-bell';
import { UserMenu } from './layout/user-menu';
import { LanguageSwitcher } from './layout/language-switcher';
import type { StompSubscription } from '@stomp/stompjs';

@Component({
  selector: 'app-root',
  imports: [RouterOutlet, RouterLink, RouterLinkActive, Icon, Logo, Avatar, NotificationBell, UserMenu, LanguageSwitcher, TranslatePipe],
  templateUrl: './app.html',
  styleUrl: './app.css'
})
export class App {
  private readonly auth = inject(AuthService);
  private readonly theme = inject(ThemeService);
  private readonly toast = inject(ToastService);
  private readonly chat = inject(ChatService);
  private readonly userService = inject(UserService);
  private readonly messagePopup = inject(MessagePopupService);
  private readonly router = inject(Router);
  private readonly title = inject(Title);

  readonly isLoggedIn = this.auth.isLoggedIn;
  readonly toasts = this.toast.toasts;
  readonly popups = this.messagePopup.popups;
  readonly themeMode = this.theme.theme;
  readonly sidebarOpen = signal(false);
  readonly pageTitle = signal('');

  private inboxSubscription?: StompSubscription;

  private readonly themeToggleIcons = { light: 'moon', dark: 'sparkle', pink: 'sun' } as const;
  readonly themeToggleIcon = computed(() => this.themeToggleIcons[this.themeMode()]);

  private readonly allLearnLinks = [
    { path: '/catalog', label: 'nav.catalog', icon: 'catalog' },
    { path: '/my-learning', label: 'nav.myLearning', icon: 'learning' },
    { path: '/achievements', label: 'nav.achievements', icon: 'trophy' },
    { path: '/assistant', label: 'nav.assistant', icon: 'chat' },
    { path: '/payments', label: 'nav.payments', icon: 'payment' },
    { path: '/notifications', label: 'nav.notifications', icon: 'bell' }
  ];

  private readonly instructorHiddenPaths = new Set(['/my-learning', '/achievements', '/payments', '/catalog']);
  private readonly adminHiddenPaths = new Set(['/my-learning', '/achievements', '/catalog', '/payments']);

  readonly learnLinks = computed(() => {
    const role = this.auth.currentUser()?.role;
    let links = this.allLearnLinks;
    if (role === 'INSTRUCTOR') {
      links = links.filter((link) => !this.instructorHiddenPaths.has(link.path));
    } else if (role === 'ADMIN') {
      links = links.filter((link) => !this.adminHiddenPaths.has(link.path));
    }
    if (role === 'STUDENT') {
      links = [...links, { path: '/my-groups', label: 'nav.myGroups', icon: 'community' }];
    }
    return role === 'STUDENT' || role === 'INSTRUCTOR'
      ? [...links,
          { path: '/community', label: 'nav.community', icon: 'community' },
          { path: '/chat', label: 'nav.chat', icon: 'chat' }]
      : links;
  });

  readonly teachLinks = computed(() => {
    const role = this.auth.currentUser()?.role;
    return role === 'INSTRUCTOR' || role === 'ADMIN'
      ? [
          { path: '/courses', label: 'nav.createCourse', icon: 'courses' },
          { path: '/class-groups', label: 'nav.classGroups', icon: 'community' },
          { path: '/students', label: 'nav.students', icon: 'students' },
          { path: '/resources', label: 'nav.myResources', icon: 'folder' }
        ]
      : [];
  });

  readonly adminLinks = computed(() =>
    this.auth.currentUser()?.role === 'ADMIN'
      ? [
          { path: '/dashboard', label: 'nav.dashboard', icon: 'home' },
          { path: '/users', label: 'nav.users', icon: 'users' },
          { path: '/enrollments', label: 'nav.enrollments', icon: 'enrollments' },
          { path: '/announcements', label: 'nav.announcements', icon: 'bell' }
        ]
      : []
  );

  constructor() {
    this.router.events.pipe(filter((event) => event instanceof NavigationEnd)).subscribe(() => {
      this.pageTitle.set(this.title.getTitle());
      this.sidebarOpen.set(false);
    });

    effect(() => {
      const user = this.auth.currentUser();
      if (user && (user.role === 'STUDENT' || user.role === 'INSTRUCTOR')) {
        this.chat.connect(() => {
          this.chat.markOnline(user.id);
          this.inboxSubscription?.unsubscribe();
          this.inboxSubscription = this.chat.subscribeToInbox(user.id, (message) => this.onIncomingMessage(message));
        });
      } else {
        this.inboxSubscription?.unsubscribe();
        this.chat.disconnect();
      }
    });
  }

  toggleTheme(): void {
    this.theme.toggle();
  }

  dismissToast(id: number): void {
    this.toast.dismiss(id);
  }

  initialsFor(name: string): string {
    return computeInitials(name);
  }

  dismissPopup(id: number): void {
    this.messagePopup.dismiss(id);
  }

  openPopup(popup: { id: number; senderId: number }): void {
    this.messagePopup.dismiss(popup.id);
    this.router.navigate(['/chat'], { queryParams: { with: popup.senderId } });
  }

  private onIncomingMessage(message: ChatMessage): void {
    if (this.router.url.startsWith('/chat')) {
      return;
    }
    this.userService.getById(message.senderId).subscribe({
      next: (user) => this.messagePopup.show({
        senderId: user.id,
        senderName: user.fullName,
        avatarUrl: user.profilePictureUrl,
        preview: message.content || (message.attachmentFileName ? `📎 ${message.attachmentFileName}` : '')
      }),
      error: () => undefined
    });
  }
}
