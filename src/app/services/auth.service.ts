import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { tap } from 'rxjs/operators';
import { User } from '../models/user.model';

interface AuthResponse {
  token: string;
  role: string;
  message?: string;
}

@Injectable({
  providedIn: 'root'
})
export class AuthService {
  private tokenKey = 'taskhub_token';
  private roleKey = 'taskhub_role';
  private userIdKey = 'taskhub_userId';
  private apiUrl = '/api/auth';

  constructor(private http: HttpClient) {}

  login(username: string, password: string) {
    return this.http.post<AuthResponse>(`${this.apiUrl}/login`, { username, password })
      .pipe(tap(res => {
        localStorage.setItem(this.tokenKey, res.token);
        localStorage.setItem(this.roleKey, res.role);
        try {
          const payload = JSON.parse(atob(res.token.split('.')[1]));
          const userId = payload['http://schemas.xmlsoap.org/ws/2005/05/identity/claims/nameidentifier'] ||
                         payload['nameidentifier'] ||
                         payload['NameIdentifier'] ||
                         payload['sub'] ||
                         payload['userId'];
          if (userId) {
            localStorage.setItem(this.userIdKey, userId.toString());
          }
        } catch (error) {
        }
      }));
  }

  getTokenFromApi(username: string, password: string) {
    return this.http.post<{ token: string }>(`${this.apiUrl}/token`, { username, password })
      .pipe(tap(res => {
        localStorage.setItem(this.tokenKey, res.token);
        try {
          const payload = JSON.parse(atob(res.token.split('.')[1]));
          const role = payload['http://schemas.xmlsoap.org/ws/2005/05/identity/claims/role'] ||
                      payload['role'] ||
                      'User';
          localStorage.setItem(this.roleKey, role);
          
          const userId = payload['http://schemas.xmlsoap.org/ws/2005/05/identity/claims/nameidentifier'] ||
                         payload['nameidentifier'] ||
                         payload['NameIdentifier'] ||
                         payload['sub'] ||
                         payload['userId'];
          if (userId) {
            localStorage.setItem(this.userIdKey, userId.toString());
          }
        } catch (error) {
          localStorage.setItem(this.roleKey, 'User');
        }
      }));
  }

  logout() {
    localStorage.removeItem(this.tokenKey);
    localStorage.removeItem(this.roleKey);
    localStorage.removeItem(this.userIdKey);
  }

  isLoggedIn(): boolean {
    return !!localStorage.getItem(this.tokenKey);
  }

  isAdmin(): boolean {
    const role = localStorage.getItem(this.roleKey);
    return role === 'Admin';
  }

  getToken(): string | null {
    return localStorage.getItem(this.tokenKey);
  }

  getRole(): string | null {
    return localStorage.getItem(this.roleKey);
  }

  getUserId(): number | null {
    const storedUserId = localStorage.getItem(this.userIdKey);
    if (storedUserId) {
      const userId = parseInt(storedUserId, 10);
      if (!isNaN(userId)) {
        return userId;
      }
    }

    const token = this.getToken();
    if (!token) return null;

    try {
      const payload = JSON.parse(atob(token.split('.')[1]));
      const userId = payload['http://schemas.xmlsoap.org/ws/2005/05/identity/claims/nameidentifier'] ||
                     payload['nameidentifier'] ||
                     payload['NameIdentifier'] ||
                     payload['sub'] ||
                     payload['userId'];
      if (userId) {
        const parsedUserId = parseInt(userId, 10);
        if (!isNaN(parsedUserId)) {
          localStorage.setItem(this.userIdKey, parsedUserId.toString());
          return parsedUserId;
        }
      }
      return null;
    } catch (error) {
      return null;
    }
  }
}
