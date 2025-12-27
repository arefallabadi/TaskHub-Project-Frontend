import { Component, OnDestroy, OnInit, ChangeDetectorRef } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { Subject } from 'rxjs';
import { finalize, takeUntil } from 'rxjs/operators';
import { AuthService } from '../../services/auth.service';
import { ToastService } from '../../services/toast.service';
import { Logo } from '../logo/logo';

@Component({
  selector: 'app-login',
  imports: [FormsModule, CommonModule, Logo],
  templateUrl: './login.html',
  styleUrl: './login.css',
})
export class Login implements OnDestroy, OnInit {
  username = '';
  password = '';
  loading = false;
  showPassword = false;
  private destroy$ = new Subject<void>();

  constructor(
    private auth: AuthService, 
    private router: Router,
    private toastService: ToastService,
    private cdr: ChangeDetectorRef
  ) {
    document.body.style.overflow = 'hidden';
    document.body.style.height = '100vh';
  }

  ngOnInit(): void {
    if (this.auth.isLoggedIn()) {
      this.router.navigate(['/dashboard']);
    }
  }

  ngOnDestroy(): void {
    document.body.style.overflow = '';
    document.body.style.height = '';
    this.destroy$.next();
    this.destroy$.complete();
  }

  togglePassword(): void {
    this.showPassword = !this.showPassword;
  }

  login(): void {
    this.username = this.username.trim();
    this.password = this.password.trim();

    if (!this.username || !this.password) {
      this.toastService.error('Please enter both username and password');
      return;
    }

    if (this.loading) {
      return;
    }

    this.loading = true;
    
    this.auth.login(this.username, this.password)
      .pipe(
        takeUntil(this.destroy$),
        finalize(() => {
          this.loading = false;
          this.cdr.detectChanges();
        })
      )
      .subscribe({
        next: (response) => {
          const successMessage = response?.message || 'Login successful. Welcome!';
          this.toastService.success(successMessage);
          this.password = '';
          setTimeout(() => {
            this.router.navigate(['/dashboard']);
          }, 500);
        },
        error: (err) => {
          const errorMessage = this.extractErrorMessage(err);
          this.toastService.error(errorMessage);
        }
      });
  }

  private extractErrorMessage(err: any): string {
    let errorMessage = 'Login failed. Please check your credentials and try again.';

    if (!err) {
      return errorMessage;
    }

    if (err.error) {
      if (err.error.message && typeof err.error.message === 'string') {
        errorMessage = err.error.message;
      } else if (typeof err.error === 'string') {
        errorMessage = err.error;
      } else if (err.error.error) {
        if (typeof err.error.error === 'string') {
          errorMessage = err.error.error;
        } else if (err.error.error.message) {
          errorMessage = err.error.error.message;
        }
      } else if (err.error.errors && typeof err.error.errors === 'object') {
        const errors = err.error.errors;
        const firstErrorKey = Object.keys(errors)[0];
        if (firstErrorKey && Array.isArray(errors[firstErrorKey]) && errors[firstErrorKey].length > 0) {
          errorMessage = errors[firstErrorKey][0];
        }
      }
    } else if (err.message && typeof err.message === 'string') {
      errorMessage = err.message;
    }

    return errorMessage;
  }
}
