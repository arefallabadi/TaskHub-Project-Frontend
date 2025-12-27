import { Component, OnInit, ChangeDetectorRef } from '@angular/core';
import { CommonModule } from '@angular/common';
import { forkJoin, of } from 'rxjs';
import { catchError } from 'rxjs/operators';
import { User } from '../../models/user.model';
import { AuthService } from '../../services/auth.service';
import { UserService } from '../../services/user.service';
import { DashboardService } from '../../services/dashboard.service';

@Component({
  selector: 'app-dashboard',
  imports: [CommonModule],
  templateUrl: './dashboard.html',
  styleUrl: './dashboard.css',
  standalone: true
})
export class Dashboard implements OnInit {
  dashboard = {
    totalTasks: 0,
    toDo: 0,
    inProgress: 0,
    cancelled: 0,
    completed: 0,
    totalUsers: 0
  };
  currentUser: User | null = null;

  constructor(
    public authService: AuthService,
    private userService: UserService,
    private dashboardService: DashboardService,
    private cdr: ChangeDetectorRef
  ) {}

  ngOnInit(): void {
    this.loadAllData();
  }

  loadAllData(): void {
    const storedUserId = localStorage.getItem('taskhub_userId');
    const userId = storedUserId ? parseInt(storedUserId, 10) : null;
    
    const dashboardObs = this.dashboardService.getDashboard().pipe(
      catchError((err) => {
        console.error('Error loading dashboard statistics:', err);
        return of({
          totalTasks: 0,
          pendingTasks: 0,
          inProgressTasks: 0,
          cancelledTasks: 0,
          completedTasks: 0,
          totalUsers: null
        });
      })
    );

    const userObs = (userId && !isNaN(userId))
      ? this.userService.getById(userId).pipe(
          catchError((err) => {
            console.error('Error loading user data:', err);
            return of(null);
          })
        )
      : of(null);

    forkJoin({
      user: userObs,
      dashboard: dashboardObs
    }).subscribe({
      next: (results) => {
        this.currentUser = results.user;
        
        const dashboardData = results.dashboard;
        this.dashboard.totalTasks = dashboardData.totalTasks || 0;
        this.dashboard.toDo = dashboardData.pendingTasks || 0;
        this.dashboard.inProgress = dashboardData.inProgressTasks || 0;
        this.dashboard.cancelled = dashboardData.cancelledTasks || 0;
        this.dashboard.completed = dashboardData.completedTasks || 0;
        this.dashboard.totalUsers = dashboardData.totalUsers || 0;
        
        this.cdr.detectChanges();
      },
      error: (err) => {
        console.error('Error loading dashboard data:', err);
        this.currentUser = null;
        this.dashboard = {
          totalTasks: 0,
          toDo: 0,
          inProgress: 0,
          cancelled: 0,
          completed: 0,
          totalUsers: 0
        };
        this.cdr.detectChanges();
      }
    });
  }
}

