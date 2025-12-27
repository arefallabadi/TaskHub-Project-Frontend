import { Component, OnInit, AfterViewInit, ViewChild, ChangeDetectorRef } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { MatTableModule, MatTableDataSource } from '@angular/material/table';
import { MatPaginatorModule, MatPaginator, PageEvent } from '@angular/material/paginator';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { ConfirmationDialog } from '../confirmation-dialog/confirmation-dialog';
import { User } from '../../models/user.model';
import { AuthService } from '../../services/auth.service';
import { ToastService } from '../../services/toast.service';
import { UserService } from '../../services/user.service';

@Component({
  selector: 'app-users',
  imports: [
    CommonModule,
    FormsModule,
    MatTableModule,
    MatPaginatorModule,
    MatButtonModule,
    MatIconModule,
    ConfirmationDialog
  ],
  templateUrl: './users.html',
  styleUrl: './users.css',
})
export class Users implements OnInit, AfterViewInit {
  displayedColumns: string[] = ['id', 'username', 'name', 'role', 'actions'];
  dataSource = new MatTableDataSource<User>([]);
  @ViewChild(MatPaginator) paginator!: MatPaginator;
  
  users: User[] = [];
  totalUsers = 0;
  pageSize = 10;
  pageIndex = 0;
  private cachedTotalUsers: number | null = null;
  newUser: { username: string; name: string; password: string; role: string } = {
    username: '',
    name: '',
    password: '',
    role: 'User'
  };
  showCreateForm = false;
  
  editingUser: User | null = null;
  showEditForm = false;
  editUser: Partial<User & { password?: string }> = {};
  showDeleteDialog = false;
  userToDelete: number | null = null;

  constructor(
    private userService: UserService,
    private toastService: ToastService,
    public authService: AuthService,
    private cdr: ChangeDetectorRef
  ) {}

  ngOnInit(): void {
    this.loadUsers(this.pageIndex + 1, this.pageSize);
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
    this.loadUsers(event.pageIndex + 1, event.pageSize);
  }

  loadUsers(pageNumber: number = 1, pageSize: number = 10): void {
    this.pageSize = pageSize;
    
    this.userService.getAll({ pageNumber, pageSize })
      .subscribe({
        next: (users) => {
          this.users = Array.isArray(users) ? users : [];
          this.dataSource.data = this.users;
          
          if (this.users.length === 0) {
            this.totalUsers = 0;
            this.cachedTotalUsers = 0;
          } else if (this.users.length < pageSize) {
            this.totalUsers = ((pageNumber - 1) * pageSize) + this.users.length;
            this.cachedTotalUsers = this.totalUsers;
          } else {
            this.checkNextPageForTotal(pageNumber, pageSize);
            this.totalUsers = ((pageNumber - 1) * pageSize) + this.users.length + 1;
            return;
          }
          
          if (this.paginator) {
            this.paginator.length = this.totalUsers;
            this.paginator.pageSize = this.pageSize;
            this.paginator.pageIndex = this.pageIndex;
          }
          
          this.cdr.detectChanges();
        },
        error: (err) => {
          console.error('Error loading users:', err);
          this.users = [];
          this.dataSource.data = [];
          this.totalUsers = 0;
          
          let errorMessage = 'Failed to load users';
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
    this.userService.getAll({ pageNumber: currentPageNumber + 1, pageSize })
      .subscribe({
        next: (nextPageUsers) => {
          const nextUsers = Array.isArray(nextPageUsers) ? nextPageUsers : [];
          if (nextUsers.length === 0) {
            this.totalUsers = (currentPageNumber * pageSize);
            this.cachedTotalUsers = this.totalUsers;
          } else {
            if (nextUsers.length === pageSize) {
              this.totalUsers = ((currentPageNumber + 1) * pageSize) + 1;
            } else {
              this.totalUsers = (currentPageNumber * pageSize) + nextUsers.length;
              this.cachedTotalUsers = this.totalUsers;
            }
          }
          
          if (this.paginator) {
            this.paginator.length = this.totalUsers;
            this.paginator.pageSize = this.pageSize;
            this.paginator.pageIndex = this.pageIndex;
          }
          this.cdr.detectChanges();
        },
        error: () => {
          this.totalUsers = (currentPageNumber * pageSize);
          this.cachedTotalUsers = this.totalUsers;
          if (this.paginator) {
            this.paginator.length = this.totalUsers;
            this.paginator.pageSize = this.pageSize;
            this.paginator.pageIndex = this.pageIndex;
          }
          this.cdr.detectChanges();
        }
      });
  }

  confirmDelete(id: number): void {
    this.userToDelete = id;
    this.showDeleteDialog = true;
  }

  onDeleteConfirmed() {
    if (this.userToDelete !== null) {
      this.deleteUser(this.userToDelete);
      this.showDeleteDialog = false;
      this.userToDelete = null;
    }
  }

  onDeleteCancelled() {
    this.showDeleteDialog = false;
    this.userToDelete = null;
  }

  deleteUser(id: number): void {
    this.userService.delete(id).subscribe({
      next: () => {
        this.toastService.success('User deleted successfully');
        this.loadUsers(this.pageIndex + 1, this.pageSize);
      },
      error: (err) => {
        let errorMessage = 'Failed to delete user';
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

  toggleCreateForm(): void {
    this.showCreateForm = !this.showCreateForm;
    if (!this.showCreateForm) {
      this.newUser = {
        username: '',
        name: '',
        password: '',
        role: 'User'
      };
    }
  }

  createUser(): void {
    if (!this.newUser.username || !this.newUser.name || !this.newUser.password) {
      this.toastService.error('Username, name, and password are required');
      return;
    }

    this.userService.create(this.newUser).subscribe({
      next: (response: any) => {
        this.newUser = {
          username: '',
          name: '',
          password: '',
          role: 'User'
        };
        this.showCreateForm = false;
        const successMessage = response?.message || 'User created successfully';
        this.toastService.success(successMessage);
        this.loadUsers(this.pageIndex + 1, this.pageSize);
      },
      error: (err) => {
        let errorMessage = 'Failed to create user';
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

  openEditForm(user: User) {
    if (!this.canEditUser(user)) {
      this.toastService.error('You do not have permission to edit this user.');
      return;
    }
    this.editingUser = user;
    this.editUser = {
      id: user.id,
      name: user.name,
      role: user.role,
      password: ''
    };
    this.showEditForm = true;
  }

  canEditUser(user: User): boolean {
    if (this.authService.isAdmin()) {
      return true;
    }
    const currentUserId = this.authService.getUserId();
    return currentUserId ? user.id === currentUserId : false;
  }

  isEditingOwnProfile(): boolean {
    if (!this.authService.isAdmin() || !this.editingUser) {
      return false;
    }
    const currentUserId = this.authService.getUserId();
    return currentUserId ? this.editingUser.id === currentUserId : false;
  }

  closeEditForm() {
    this.showEditForm = false;
    this.editingUser = null;
    this.editUser = { password: '' };
  }

  updateUser() {
    if (!this.editUser.name) {
      this.toastService.error('Name is required');
      return;
    }

    if (!this.editingUser || !this.editingUser.id) {
      this.toastService.error('User ID not found');
      return;
    }

    if (!this.authService.isAdmin()) {
      const currentUserId = this.authService.getUserId();
      if (!currentUserId || this.editingUser.id !== currentUserId) {
        this.toastService.error('You can only edit your own profile');
        this.closeEditForm();
        return;
      }
      
      const updateData: any = {
        name: this.editUser.name
      };
      if (this.editUser.password && this.editUser.password.trim() !== '') {
        updateData.password = this.editUser.password;
      }

      this.userService.update(this.editingUser.id, updateData).subscribe({
        next: (response: any) => {
          let successMessage = 'User updated successfully';
          if (response && response.message) {
            successMessage = response.message;
          }
          this.toastService.success(successMessage);
          this.closeEditForm();
          this.loadUsers(this.pageIndex + 1, this.pageSize);
        },
        error: err => {
          let errorMessage = 'Failed to update user';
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

    const currentUserId = this.authService.getUserId();
    const isEditingSelf = currentUserId && this.editingUser.id === currentUserId;
    
    const adminUpdateData: any = {
      name: this.editUser.name
    };
    
    if (isEditingSelf) {
      adminUpdateData.role = this.editingUser.role;
    } else {
      adminUpdateData.role = this.editUser.role;
    }
    
    if (this.editUser.password && this.editUser.password.trim() !== '') {
      adminUpdateData.password = this.editUser.password;
    }

    this.userService.update(this.editingUser.id, adminUpdateData).subscribe({
      next: (response: any) => {
        let successMessage = 'User updated successfully';
        if (response && response.message) {
          successMessage = response.message;
        }
          this.toastService.success(successMessage);
          this.closeEditForm();
          this.loadUsers(this.pageIndex + 1, this.pageSize);
      },
      error: err => {
        let errorMessage = 'Failed to update user';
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
}
