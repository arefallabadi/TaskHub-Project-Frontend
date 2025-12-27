import { Injectable } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Comment } from '../models/comment.model';
import { PaginationParams } from '../models/pagination.model';

@Injectable({
  providedIn: 'root'
})
export class CommentService {
  private apiUrl = '/api/comments';

  constructor(private http: HttpClient) {}

  getAll(pagination: PaginationParams, taskId?: number) {
    let params = new HttpParams()
      .set('pageNumber', pagination.pageNumber.toString())
      .set('pageSize', pagination.pageSize.toString());
    if (taskId) {
      params = params.set('taskId', taskId.toString());
    }
    return this.http.get<Comment[]>(this.apiUrl, { params });
  }

  create(comment: Partial<Comment>) {
    return this.http.post(this.apiUrl, comment);
  }

  delete(id: number) {
    return this.http.delete(`${this.apiUrl}/${id}`);
  }
}
