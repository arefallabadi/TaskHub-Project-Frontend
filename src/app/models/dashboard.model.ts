export interface DashboardData {
  totalTasks: number;
  completedTasks: number;
  pendingTasks: number;
  inProgressTasks: number;
  cancelledTasks: number;
  totalUsers?: number | null; // Only for Admin
}

