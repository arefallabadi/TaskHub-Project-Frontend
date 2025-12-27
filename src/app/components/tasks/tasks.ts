import { Component, OnInit, AfterViewInit, ViewChild, ChangeDetectorRef } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { MatTableModule, MatTableDataSource } from '@angular/material/table';
import { MatPaginatorModule, MatPaginator, PageEvent } from '@angular/material/paginator';
import { MatButtonModule } from '@angular/material/button';
import { forkJoin, of } from 'rxjs';
import { catchError, map } from 'rxjs/operators';
import { Task } from '../../models/task.model';
import { Comment } from '../../models/comment.model';
import { AuthService } from '../../services/auth.service';
import { TaskService } from '../../services/task.service';
import { UserService } from '../../services/user.service';
import { ToastService } from '../../services/toast.service';
import { CommentService } from '../../services/comment.service';
import { User } from '../../models/user.model';
import { ConfirmationDialog } from '../confirmation-dialog/confirmation-dialog';

@Component({
  selector: 'app-tasks',
  imports: [
    CommonModule, 
    FormsModule,
    MatTableModule,
    MatPaginatorModule,
    MatButtonModule,
    ConfirmationDialog
  ],
  templateUrl: './tasks.html',
  styleUrl: './tasks.css',
})
export class Tasks implements OnInit, AfterViewInit { 
  displayedColumns: string[] = ['id', 'title', 'description', 'status', 'assignedUser', 'actions'];
  dataSource = new MatTableDataSource<Task>([]);
  @ViewChild(MatPaginator) paginator!: MatPaginator;
  
  tasks: Task[] = [];
  totalTasks = 0;
  pageSize = 10;
  pageIndex = 0;
  private cachedTotalTasks: number | null = null;
  newTask: Partial<Task> = { status: 'ToDo' };
  showCreateForm = false;
  users: User[] = [];
  
  editingTask: Task | null = null;
  showEditForm = false;
  editTask: Partial<Task> = {};
  showDeleteDialog = false;
  taskToDelete: number | null = null;
  showDeleteCommentDialog = false;
  commentToDelete: number | null = null;
  showDetailsDialog = false;
  selectedTask: Task | null = null;
  comments: Comment[] = [];
  newComment: string = '';
  showAddCommentForm = false;
  private usersMap = new Map<number, string>();

  constructor(
    private taskService: TaskService,
    public authService: AuthService,
    private userService: UserService,
    private toastService: ToastService,
    private commentService: CommentService,
    private cdr: ChangeDetectorRef
  ) {}

  ngOnInit(): void {
    this.loadTasks(this.pageIndex + 1, this.pageSize);
    if (this.authService.isAdmin()) {
      this.loadUsers();
    }
  }

  ngAfterViewInit(): void {
    if (this.paginator) {
      this.paginator.pageSize = this.pageSize;
      this.paginator.pageIndex = this.pageIndex;
      this.cdr.detectChanges();
    }
  }

  onPageChange(event: PageEvent): void {
    this.pageIndex = event.pageIndex;
    this.pageSize = event.pageSize;
    this.loadTasks(event.pageIndex + 1, event.pageSize);
  }

  loadTasks(pageNumber: number = 1, pageSize: number = 10): void {
    this.pageSize = pageSize;
    
    this.taskService.getAll({ pageNumber, pageSize })
      .subscribe({
        next: (tasks) => {
          this.tasks = Array.isArray(tasks) ? tasks : [];
          this.processTasks(this.tasks);
          
          console.log('Loaded tasks:', this.tasks.length, 'tasks');
          
          if (this.tasks.length === 0) {
            this.totalTasks = 0;
            this.cachedTotalTasks = 0;
          } else if (this.tasks.length < pageSize) {
            this.totalTasks = ((pageNumber - 1) * pageSize) + this.tasks.length;
            this.cachedTotalTasks = this.totalTasks;
          } else {
            this.checkNextPageForTotal(pageNumber, pageSize);
            this.totalTasks = ((pageNumber - 1) * pageSize) + this.tasks.length + 1;
            return;
          }
          
          if (this.paginator) {
            this.paginator.length = this.totalTasks;
            this.paginator.pageSize = this.pageSize;
            this.paginator.pageIndex = this.pageIndex;
          }
          
          this.cdr.detectChanges();
        },
        error: (err) => {
          console.error('Error loading tasks:', err);
          this.tasks = [];
          this.dataSource.data = [];
          this.totalTasks = 0;
          if (this.paginator) {
            this.paginator.length = 0;
            this.paginator.pageSize = this.pageSize;
            this.paginator.pageIndex = this.pageIndex;
          }
          this.cdr.detectChanges();
        }
      });
  }

  private checkNextPageForTotal(currentPageNumber: number, pageSize: number): void {
    this.taskService.getAll({ pageNumber: currentPageNumber + 1, pageSize })
      .subscribe({
        next: (nextPageTasks) => {
          const nextTasks = Array.isArray(nextPageTasks) ? nextPageTasks : [];
          if (nextTasks.length === 0) {
            this.totalTasks = (currentPageNumber * pageSize);
            this.cachedTotalTasks = this.totalTasks;
          } else {
            if (nextTasks.length === pageSize) {
              this.totalTasks = ((currentPageNumber + 1) * pageSize) + 1;
            } else {
              this.totalTasks = (currentPageNumber * pageSize) + nextTasks.length;
              this.cachedTotalTasks = this.totalTasks;
            }
          }
          
          if (this.paginator) {
            this.paginator.length = this.totalTasks;
            this.paginator.pageSize = this.pageSize;
            this.paginator.pageIndex = this.pageIndex;
          }
          this.cdr.detectChanges();
        },
        error: () => {
          this.totalTasks = (currentPageNumber * pageSize);
          this.cachedTotalTasks = this.totalTasks;
          if (this.paginator) {
            this.paginator.length = this.totalTasks;
            this.paginator.pageSize = this.pageSize;
            this.paginator.pageIndex = this.pageIndex;
          }
          this.cdr.detectChanges();
        }
      });
  }

  getStatusName(status: number | string): string {
    if (typeof status === 'string') {
      return status;
    }
    
    const statusMap: { [key: number]: string } = {
      1: 'ToDo',
      2: 'InProgress',
      3: 'Cancelled',
      4: 'Completed'
    };
    
    return statusMap[status as number] || 'Unknown';
  }

  processTasks(tasks: Task[]): void {
    tasks.forEach(task => {
      if (typeof task.status === 'number') {
        task.status = this.getStatusName(task.status);
      }
    });
    
    const userIds = new Set<number>();
    tasks.forEach(task => {
      if (task.assignedUserId) {
        userIds.add(task.assignedUserId);
      }
    });
    
    if (userIds.size === 0) {
      tasks.forEach(task => {
        task.assignedUser = 'Unassigned';
      });
      this.dataSource.data = tasks;
      this.cdr.detectChanges();
      return;
    }
    
    const userObservables = Array.from(userIds).map(userId => {
      if (this.usersMap.has(userId)) {
        return of({ id: userId, name: this.usersMap.get(userId)! });
      }
      
      return this.userService.getById(userId).pipe(
        map(user => {
          if (user && user.name) {
            this.usersMap.set(userId, user.name);
            return { id: userId, name: user.name };
          }
          return { id: userId, name: 'Unknown User' };
        }),
        catchError(err => {
          console.error(`Error loading user ${userId}:`, err);
          return of({ id: userId, name: 'Unknown User' });
        })
      );
    });
    
    forkJoin(userObservables).subscribe({
      next: (userNames: { id: number; name: string }[]) => {
        tasks.forEach(task => {
          if (task.assignedUserId) {
            const userInfo = userNames.find((u: { id: number; name: string }) => u.id === task.assignedUserId);
            task.assignedUser = userInfo ? userInfo.name : 'Unknown User';
          } else {
            task.assignedUser = 'Unassigned';
          }
        });
        
        this.dataSource.data = tasks;
        this.cdr.detectChanges();
      },
      error: (err: any) => {
        console.error('Error loading user names:', err);
        tasks.forEach(task => {
          task.assignedUser = task.assignedUserId ? 'Unknown User' : 'Unassigned';
        });
        this.dataSource.data = tasks;
        this.cdr.detectChanges();
      }
    });
  }

  createTask() {
    if (!this.newTask.title || !this.newTask.description) {
      this.toastService.error('Title and description are required');
      return;
    }
    
    this.newTask.status = 1 as any;
    
    if (!this.authService.isAdmin()) {
      const userId = this.authService.getUserId();
      if (!userId) {
        this.toastService.error('User ID not found. Please login again.');
        return;
      }
      this.newTask.assignedUserId = userId;
    }
    
    if (!this.newTask.assignedUserId) {
      this.toastService.error('Assigned User is required');
      return;
    }
    
    this.taskService.create(this.newTask).subscribe({
      next: (response: any) => {
        console.log('Create task response:', response);
        console.log('Response type:', typeof response);
        console.log('Response keys:', response ? Object.keys(response) : 'null');
        
        let successMessage = 'Task created successfully';
        if (response) {
          if (typeof response === 'string') {
            successMessage = response;
          } else if (response.message) {
            successMessage = response.message;
          } else if (response.Message) {
            successMessage = response.Message;
          }
        }
        
        console.log('Final success message:', successMessage);
        
        this.toastService.success(successMessage);
        this.newTask = { status: 'ToDo' };
        this.showCreateForm = false;
        
        setTimeout(() => {
          this.pageIndex = 0;
          if (this.paginator) {
            this.paginator.pageIndex = 0;
          }
          this.loadTasks(1, this.pageSize);
        }, 100);
      },
      error: err => {
        let errorMessage = 'Failed to create task';
        if (err.error) {
          if (err.error.message) {
            errorMessage = err.error.message;
          } else if (typeof err.error === 'string') {
            errorMessage = err.error;
          } else if (err.error.error) {
            errorMessage = err.error.error;
          }
        }
        this.toastService.error(errorMessage);
      }
    });
  }

  deleteTask(id: number) {
    this.taskService.delete(id).subscribe({
      next: () => {
        this.toastService.success('Task deleted successfully');
        this.loadTasks(this.pageIndex + 1, this.pageSize);
      },
      error: err => {
        let errorMessage = 'Failed to delete task';
        if (err.error) {
          if (err.error.message) {
            errorMessage = err.error.message;
          } else if (typeof err.error === 'string') {
            errorMessage = err.error;
          } else if (err.error.error) {
            errorMessage = err.error.error;
          }
        }
        this.toastService.error(errorMessage);
      }
    });
  }

  confirmDelete(id: number) {
    this.taskToDelete = id;
    this.showDeleteDialog = true;
  }

  onDeleteConfirmed() {
    if (this.taskToDelete !== null) {
      this.deleteTask(this.taskToDelete);
      this.showDeleteDialog = false;
      this.taskToDelete = null;
    }
  }

  onDeleteCancelled() {
    this.showDeleteDialog = false;
    this.taskToDelete = null;
  }

  viewTaskDetails(task: Task) {
    this.selectedTask = task;
    this.showDetailsDialog = true;
    this.comments = [];
    this.newComment = '';
    this.showAddCommentForm = false;
    if (task.id) {
      this.loadComments(task.id);
    }
  }

  closeDetailsDialog() {
    this.showDetailsDialog = false;
    this.selectedTask = null;
    this.comments = [];
    this.newComment = '';
    this.showAddCommentForm = false;
  }

  formatDate(date: string | Date | undefined): string {
    if (!date) return '-';
    const dateObj = typeof date === 'string' ? new Date(date) : date;
    return new Intl.DateTimeFormat('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    }).format(dateObj);
  }

  loadComments(taskId: number): void {
    this.commentService.getAll({ pageNumber: 1, pageSize: 100 }, taskId)
      .subscribe({
        next: (comments) => {
          this.comments = Array.isArray(comments) ? comments : [];
          this.cdr.detectChanges();
        },
        error: (err) => {
          console.error('Error loading comments:', err);
          this.comments = [];
          this.cdr.detectChanges();
        }
      });
  }

  toggleAddCommentForm(): void {
    this.showAddCommentForm = !this.showAddCommentForm;
    if (!this.showAddCommentForm) {
      this.newComment = '';
    }
  }

  addComment(): void {
    if (!this.newComment.trim() || !this.selectedTask || !this.selectedTask.id) {
      this.toastService.error('Comment cannot be empty');
      return;
    }

    const currentUserId = this.authService.getUserId();
    if (!currentUserId) {
      this.toastService.error('User ID not found');
      return;
    }

    const comment: Partial<Comment> = {
      content: this.newComment.trim(),
      taskId: this.selectedTask.id,
      userId: currentUserId
    };

    this.showAddCommentForm = false;
    const commentText = this.newComment.trim();
    this.newComment = '';

    this.commentService.create(comment).subscribe({
      next: (response: any) => {
        const successMessage = response?.message || 'Comment added successfully';
        this.toastService.success(successMessage);
        if (this.selectedTask?.id) {
          this.loadComments(this.selectedTask.id);
        }
      },
      error: (err) => {
        let errorMessage = 'Failed to add comment';
        if (err.error) {
          if (err.error.message) {
            errorMessage = err.error.message;
          } else if (typeof err.error === 'string') {
            errorMessage = err.error;
          } else if (err.error.error) {
            errorMessage = err.error.error;
          }
        }
        this.toastService.error(errorMessage);
      }
    });
  }

  confirmDeleteComment(commentId: number): void {
    this.commentToDelete = commentId;
    this.showDeleteCommentDialog = true;
    this.showDetailsDialog = false;
  }

  onDeleteCommentConfirmed(): void {
    if (this.commentToDelete !== null) {
      this.deleteComment(this.commentToDelete);
      this.showDeleteCommentDialog = false;
      this.commentToDelete = null;
    }
  }

  onDeleteCommentCancelled(): void {
    this.showDeleteCommentDialog = false;
    this.commentToDelete = null;
    this.showDetailsDialog = true;
  }

  deleteComment(commentId: number): void {
    this.commentService.delete(commentId).subscribe({
      next: () => {
        this.toastService.success('Comment deleted successfully');
        if (this.selectedTask?.id) {
          this.loadComments(this.selectedTask.id);
        }
        this.showDetailsDialog = true;
      },
      error: (err) => {
        let errorMessage = 'Failed to delete comment';
        if (err.error) {
          if (err.error.message) {
            errorMessage = err.error.message;
          } else if (typeof err.error === 'string') {
            errorMessage = err.error;
          } else if (err.error.error) {
            errorMessage = err.error.error;
          }
        }
        this.toastService.error(errorMessage);
        this.showDetailsDialog = true;
      }
    });
  }

  canDeleteComment(comment: Comment): boolean {
    if (this.authService.isAdmin()) {
      return true;
    }
    const currentUserId = this.authService.getUserId();
    return currentUserId ? comment.userId === currentUserId : false;
  }

  openEditForm(task: Task) {
    if (!this.authService.isAdmin()) {
      const currentUserId = this.authService.getUserId();
      if (!currentUserId || task.assignedUserId !== currentUserId) {
        this.toastService.error('You can only edit your own tasks');
        return;
      }
    }
    
    this.editingTask = task;
    const statusNum = this.getStatusNumber(task.status);
    this.editTask = {
      id: task.id,
      title: task.title,
      description: task.description,
      status: statusNum as any,
      assignedUserId: task.assignedUserId
    };
    this.showEditForm = true;
    if (this.authService.isAdmin() && this.users.length === 0) {
      this.loadUsers();
    }
  }

  canEditTask(task: Task): boolean {
    if (this.authService.isAdmin()) {
      return true;
    }
    const currentUserId = this.authService.getUserId();
    return currentUserId ? task.assignedUserId === currentUserId : false;
  }

  closeEditForm() {
    this.showEditForm = false;
    this.editingTask = null;
    this.editTask = {};
  }

  updateTask() {
    if (!this.editTask.title || !this.editTask.description) {
      this.toastService.error('Title and description are required');
      return;
    }

    if (!this.editingTask || !this.editingTask.id) {
      this.toastService.error('Task ID not found');
      return;
    }

    if (!this.authService.isAdmin()) {
      const currentUserId = this.authService.getUserId();
      if (!currentUserId || this.editingTask.assignedUserId !== currentUserId) {
        this.toastService.error('You can only edit your own tasks');
        this.closeEditForm();
        return;
      }
      
      const updateData: Partial<Task> = {
        title: this.editTask.title,
        description: this.editTask.description
      };

      this.taskService.update(this.editingTask.id, updateData).subscribe({
        next: (response: any) => {
          let successMessage = 'Task updated successfully';
          if (response && response.message) {
            successMessage = response.message;
          }
          this.toastService.success(successMessage);
          this.closeEditForm();
          this.loadTasks(this.pageIndex + 1, this.pageSize);
        },
        error: err => {
          let errorMessage = 'Failed to update task';
          if (err.error) {
            if (err.error.message) {
              errorMessage = err.error.message;
            } else if (typeof err.error === 'string') {
              errorMessage = err.error;
            } else if (err.error.error) {
              errorMessage = err.error.error;
            }
          }
          this.toastService.error(errorMessage);
        }
      });
      return;
    }

    let statusNumber: number;
    if (typeof this.editTask.status === 'string') {
      const parsed = parseInt(this.editTask.status, 10);
      if (!isNaN(parsed)) {
        statusNumber = parsed;
      } else {
        statusNumber = this.getStatusNumber(this.editTask.status);
      }
    } else if (typeof this.editTask.status === 'number') {
      statusNumber = this.editTask.status;
    } else {
      const parsed = parseInt(String(this.editTask.status), 10);
      statusNumber = !isNaN(parsed) ? parsed : 1;
    }

    if (statusNumber < 1 || statusNumber > 4) {
      statusNumber = 1;
    }

    const adminUpdateData: any = {
      title: this.editTask.title,
      description: this.editTask.description,
      status: statusNumber,
      assignedUserId: this.editTask.assignedUserId
    };

    this.taskService.update(this.editingTask.id, adminUpdateData).subscribe({
      next: (response: any) => {
        let successMessage = 'Task updated successfully';
        if (response && response.message) {
          successMessage = response.message;
        }
          this.toastService.success(successMessage);
          this.closeEditForm();
          this.loadTasks(this.pageIndex + 1, this.pageSize);
      },
      error: err => {
        let errorMessage = 'Failed to update task';
        if (err.error) {
          if (err.error.message) {
            errorMessage = err.error.message;
          } else if (typeof err.error === 'string') {
            errorMessage = err.error;
          } else if (err.error.error) {
            errorMessage = err.error.error;
          }
        }
        this.toastService.error(errorMessage);
      }
    });
  }

  updateTaskStatus(task: Task, newStatus: string) {
    if (!this.authService.isAdmin()) {
      const currentUserId = this.authService.getUserId();
      if (!currentUserId || task.assignedUserId !== currentUserId) {
        this.toastService.error('You can only update status of your own tasks');
        return;
      }
    }

    const statusNum = this.getStatusNumber(newStatus);
    
    this.taskService.changeStatus(task.id, statusNum).subscribe({
      next: (response: any) => {
        let successMessage = 'Task status updated successfully';
        if (response && response.message) {
          successMessage = response.message;
        }
        this.toastService.success(successMessage);
        this.loadTasks(this.pageIndex + 1, this.pageSize);
      },
      error: err => {
        let errorMessage = 'Failed to update task status';
        if (err.error) {
          if (err.error.message) {
            errorMessage = err.error.message;
          } else if (typeof err.error === 'string') {
            errorMessage = err.error;
          } else if (err.error.error) {
            errorMessage = err.error.error;
          }
        }
        this.toastService.error(errorMessage);
      }
    });
  }

  getStatusNumber(status: string | number): number {
    if (typeof status === 'number') {
      return status;
    }
    
    const statusMap: { [key: string]: number } = {
      'ToDo': 1,
      'InProgress': 2,
      'Cancelled': 3,
      'Completed': 4
    };
    
    return statusMap[status] || 1;
  }

  getStatusOptions(): { value: number; label: string }[] {
    return [
      { value: 1, label: 'ToDo' },
      { value: 2, label: 'InProgress' },
      { value: 3, label: 'Cancelled' },
      { value: 4, label: 'Completed' }
    ];
  }


  toggleCreateForm() {
    this.showCreateForm = !this.showCreateForm;
    if (this.showCreateForm) {
      this.newTask = { status: 'ToDo' };
      if (!this.authService.isAdmin()) {
        const userId = this.authService.getUserId();
        if (userId) {
          this.newTask.assignedUserId = userId;
        }
      }
    } else {
      this.newTask = { status: 'ToDo' };
    }
  }

  loadUsers(): void {
    this.userService.getAll({ pageNumber: 1, pageSize: 100 })
      .subscribe({
        next: (users) => {
          this.users = Array.isArray(users) ? users : [];
        },
        error: (err) => {
          console.error('Error loading users:', err);
          this.users = [];
        }
      });
  }
}
