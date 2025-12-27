import { Injectable } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Task } from '../models/task.model';
import { PaginationParams } from '../models/pagination.model';

@Injectable({
  providedIn: 'root'
})
export class TaskService {
  private apiUrl = '/api/tasks';

  constructor(private http: HttpClient) {}

  getAll(pagination: PaginationParams) {
    let params = new HttpParams()
      .set('pageNumber', pagination.pageNumber)
      .set('pageSize', pagination.pageSize);
    return this.http.get<Task[]>(this.apiUrl, { params });
  }

  getById(id: number) {
    return this.http.get<Task>(`${this.apiUrl}/${id}`);
  }

  create(task: Partial<Task>) {
    return this.http.post(this.apiUrl, task);
  }

  update(id: number, task: Partial<Task>) {
    return this.http.put(`${this.apiUrl}/${id}`, task);
  }

  delete(id: number) {
    return this.http.delete(`${this.apiUrl}/${id}`);
  }

  changeStatus(id: number, status: number) {
    return this.http.patch(`${this.apiUrl}/${id}/status`, status);
  }
}
