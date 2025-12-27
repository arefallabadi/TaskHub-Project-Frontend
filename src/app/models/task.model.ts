export interface Task {
  id: number;
  title: string;
  description: string;
  status: string;
  assignedUserId: number;
  assignedUser?: string;
}
