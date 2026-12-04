import { Routes } from '@angular/router';
import { MailLayout } from '../components/mail-layout/mail-layout';
import { EmailDetailPage } from '../pages/email-detail/email-detail';
import { EmailEditorPage } from '../pages/email-editor/email-editor';
import { EmailListPage } from '../pages/email-list/email-list';
import { LoginPage } from '../pages/login/login';
import { NotFoundPage } from '../pages/not-found/not-found';
import { RegisterPage } from '../pages/register/register';

/*
 * Order matters, the first matching route wins (lecture slide 137):
 * static paths first, then paths with parameters, the wildcard last.
 */
export const routes: Routes = [
  { path: 'login', component: LoginPage },
  { path: 'register', component: RegisterPage },
  { path: 'not-found', component: NotFoundPage },
  {
    path: 'emails',
    component: MailLayout,
    children: [
      { path: '', component: EmailListPage },
      { path: 'new', component: EmailEditorPage },
      { path: ':id', component: EmailDetailPage },
      { path: ':id/edit', component: EmailEditorPage },
    ],
  },
  { path: '', redirectTo: '/emails', pathMatch: 'full' },
  { path: '**', redirectTo: '/not-found' },
];
