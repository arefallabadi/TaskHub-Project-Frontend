export interface Comment {
  id: number;
  content: string;
  taskId: number;
  userId: number;
  userName?: string;
  createdAt: string;
}
