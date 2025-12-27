import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { DashboardData } from '../models/dashboard.model';
import { AuthService } from './auth.service';

@Injectable({
  providedIn: 'root'
})
export class DashboardService {
  private apiUrl = '/api/dashboard';

  constructor(
    private http: HttpClient,
    private authService: AuthService
  ) {}

  getDashboard() {
    const endpoint = this.authService.isAdmin() ? 'admin' : 'user';
    return this.http.get<DashboardData>(`${this.apiUrl}/${endpoint}`);
  }
}

