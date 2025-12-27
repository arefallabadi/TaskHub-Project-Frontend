import { Component, OnInit } from '@angular/core';
import { CommonModule, DatePipe } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Comment } from '../../models/comment.model';
import { CommentService } from '../../services/comment.service';
import { ToastService } from '../../services/toast.service';

@Component({
  selector: 'app-comments',
  imports: [CommonModule, FormsModule, DatePipe],
  templateUrl: './comments.html',
  styleUrl: './comments.css',
})
export class Comments implements OnInit {
  comments: Comment[] = [];
  page = 1;
  pageSize = 10;
  newComment: Partial<Comment> = {};
  loading = false;

  constructor(
    private commentService: CommentService,
    private toastService: ToastService
  ) {}

  ngOnInit(): void {
    this.loadComments();
  }

  loadComments() {
    this.loading = true;
    this.commentService.getAll({ pageNumber: this.page, pageSize: this.pageSize })
      .subscribe({
        next: comments => {
          this.comments = comments;
          this.loading = false;
        },
        error: err => {
          this.loading = false;
          let errorMessage = 'Failed to load comments';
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

  createComment() {
    if (!this.newComment.content || !this.newComment.taskId) {
      this.toastService.error('Content and Task ID are required');
      return;
    }
    
    this.commentService.create(this.newComment).subscribe({
      next: (response: any) => {
        this.newComment = {};
        const successMessage = response?.message || 'Comment created successfully';
        this.toastService.success(successMessage);
        this.loadComments();
      },
      error: err => {
        let errorMessage = 'Failed to create comment';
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
    if (confirm('Are you sure you want to delete this comment?')) {
      this.deleteComment(id);
    }
  }

  deleteComment(id: number) {
    this.commentService.delete(id).subscribe({
      next: () => {
        this.toastService.success('Comment deleted successfully');
        this.loadComments();
      },
      error: err => {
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
      }
    });
  }

  previousPage() {
    if (this.page > 1) {
      this.page--;
      this.loadComments();
    }
  }

  nextPage() {
    this.page++;
    this.loadComments();
  }
}
