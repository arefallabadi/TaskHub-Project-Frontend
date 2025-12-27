import { Routes } from '@angular/router';
import { Users } from './components/users/users';
import { Tasks } from './components/tasks/tasks';
import { Comments } from './components/comments/comments';
import { Login } from './components/login/login';
import { Dashboard } from './components/dashboard/dashboard';
import { AuthGuard } from './guards/auth.guard';

export const routes: Routes = [
  { path: '', redirectTo: '/login', pathMatch: 'full' },
  { path: 'login', component: Login },
  { path: 'dashboard', component: Dashboard, canActivate: [AuthGuard] },
  { path: 'users', component: Users, canActivate: [AuthGuard] },
  { path: 'tasks', component: Tasks, canActivate: [AuthGuard] },
  { path: 'comments', component: Comments, canActivate: [AuthGuard] },
  { path: '**', redirectTo: '/dashboard' }
];
