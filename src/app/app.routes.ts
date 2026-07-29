import { Routes } from '@angular/router';
import { authGuard } from './core/auth.guard';
import { roleGuard } from './core/role.guard';

export const routes: Routes = [
  {
    path: '',
    pathMatch: 'full',
    title: 'LearnHub',
    loadComponent: () => import('./features/home/home').then((m) => m.Home)
  },
  {
    path: 'login',
    title: 'Sign in',
    loadComponent: () => import('./features/login/login').then((m) => m.Login)
  },
  {
    path: 'register',
    title: 'Create account',
    loadComponent: () => import('./features/register/register').then((m) => m.Register)
  },
  {
    path: 'forgot-password',
    title: 'Forgot password',
    loadComponent: () => import('./features/forgot-password/forgot-password').then((m) => m.ForgotPassword)
  },
  {
    path: 'reset-password',
    title: 'Reset password',
    loadComponent: () => import('./features/reset-password/reset-password').then((m) => m.ResetPassword)
  },
  {
    path: 'catalog',
    title: 'Browse Courses',
    canActivate: [roleGuard('STUDENT')],
    loadComponent: () => import('./features/catalog/catalog').then((m) => m.Catalog)
  },
  {
    path: 'course/:id',
    title: 'Course',
    canActivate: [authGuard],
    loadComponent: () => import('./features/course-detail/course-detail').then((m) => m.CourseDetail)
  },
  {
    path: 'my-learning',
    title: 'My Learning',
    canActivate: [roleGuard('STUDENT')],
    loadComponent: () => import('./features/my-learning/my-learning').then((m) => m.MyLearning)
  },
  {
    path: 'profile',
    title: 'My Profile',
    canActivate: [authGuard],
    loadComponent: () => import('./features/profile/profile').then((m) => m.Profile)
  },
  {
    path: 'payments',
    title: 'Payments',
    canActivate: [roleGuard('STUDENT')],
    loadComponent: () => import('./features/payments/payments').then((m) => m.Payments)
  },
  {
    path: 'notifications',
    title: 'Notifications',
    canActivate: [authGuard],
    loadComponent: () => import('./features/notifications/notifications').then((m) => m.Notifications)
  },
  {
    path: 'achievements',
    title: 'Achievements',
    canActivate: [roleGuard('STUDENT')],
    loadComponent: () => import('./features/achievements/achievements').then((m) => m.Achievements)
  },
  {
    path: 'assistant',
    title: 'AI Assistant',
    canActivate: [roleGuard('STUDENT', 'INSTRUCTOR', 'ADMIN')],
    loadComponent: () => import('./features/assistant/assistant').then((m) => m.Assistant)
  },
  {
    path: 'community',
    title: 'Community',
    canActivate: [roleGuard('STUDENT', 'INSTRUCTOR')],
    loadComponent: () => import('./features/community/community').then((m) => m.Community)
  },
  {
    path: 'chat',
    title: 'Messages',
    canActivate: [roleGuard('STUDENT', 'INSTRUCTOR')],
    loadComponent: () => import('./features/chat/chat').then((m) => m.Chat)
  },
  {
    path: 'courses',
    title: 'Create Course',
    canActivate: [roleGuard('INSTRUCTOR', 'ADMIN')],
    loadComponent: () => import('./features/courses/courses').then((m) => m.Courses)
  },
  {
    path: 'students',
    title: 'Students',
    canActivate: [roleGuard('INSTRUCTOR', 'ADMIN')],
    loadComponent: () => import('./features/students/students').then((m) => m.Students)
  },
  {
    path: 'resources',
    title: 'My Resources',
    canActivate: [roleGuard('INSTRUCTOR', 'ADMIN')],
    loadComponent: () => import('./features/resources/resources').then((m) => m.Resources)
  },
  {
    path: 'class-groups',
    title: 'Class Groups',
    canActivate: [roleGuard('INSTRUCTOR', 'ADMIN')],
    loadComponent: () => import('./features/class-groups/class-groups').then((m) => m.ClassGroups)
  },
  {
    path: 'class-groups/:id',
    title: 'Class Group',
    canActivate: [roleGuard('INSTRUCTOR', 'ADMIN')],
    loadComponent: () => import('./features/class-group-detail/class-group-detail').then((m) => m.ClassGroupDetail)
  },
  {
    path: 'my-groups',
    title: 'My Groups',
    canActivate: [roleGuard('STUDENT')],
    loadComponent: () => import('./features/my-groups/my-groups').then((m) => m.MyGroups)
  },
  {
    path: 'dashboard',
    title: 'Dashboard',
    canActivate: [roleGuard('ADMIN')],
    loadComponent: () => import('./features/dashboard/dashboard').then((m) => m.Dashboard)
  },
  {
    path: 'users',
    title: 'Users',
    canActivate: [roleGuard('ADMIN')],
    loadComponent: () => import('./features/users/users').then((m) => m.Users)
  },
  {
    path: 'users/:id',
    title: 'User Profile',
    canActivate: [roleGuard('INSTRUCTOR', 'ADMIN')],
    loadComponent: () => import('./features/user-detail/user-detail').then((m) => m.UserDetail)
  },
  {
    path: 'enrollments',
    title: 'Enrollments',
    canActivate: [roleGuard('ADMIN')],
    loadComponent: () => import('./features/enrollments/enrollments').then((m) => m.Enrollments)
  },
  {
    path: 'announcements',
    title: 'Announcements',
    canActivate: [roleGuard('ADMIN')],
    loadComponent: () => import('./features/announcements/announcements').then((m) => m.Announcements)
  },
  {
    path: 'not-found',
    title: 'Not found',
    loadComponent: () => import('./features/not-found/not-found').then((m) => m.NotFound)
  },
  { path: '**', redirectTo: 'not-found' }
];
