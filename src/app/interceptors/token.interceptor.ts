import { HttpInterceptorFn, HttpErrorResponse } from '@angular/common/http';
import { inject } from '@angular/core';
import { Router } from '@angular/router';
import { catchError, throwError } from 'rxjs';
import { AuthService } from '../services/auth.service';
import { ToastService } from '../services/toast.service';

export const tokenInterceptor: HttpInterceptorFn = (req, next) => {
  const auth = inject(AuthService);
  const router = inject(Router);
  const toastService = inject(ToastService);

  const isAuthEndpoint = req.url.includes('/api/auth/login') || 
                        req.url.includes('/api/auth/register') ||
                        req.url.includes('/api/auth/token');
  
  if (!isAuthEndpoint) {
    const token = auth.getToken();
    if (token) {
      req = req.clone({
        setHeaders: { 
          Authorization: `Bearer ${token}` 
        }
      });
    }
  }
  
  return next(req).pipe(
    catchError((error: HttpErrorResponse) => {
      if (!isAuthEndpoint) {
        if (error.status === 401) {
          auth.logout();
          toastService.error('Session expired. Please login again.');
          router.navigate(['/login']);
        } else if (error.status === 403) {
          toastService.error('You do not have permission to perform this action.');
        } else if (error.status >= 500) {
          toastService.error('Server error. Please try again later.');
        }
      }
      return throwError(() => error);
    })
  );
};
