import { Injectable } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { User } from '../models/user.model';
import { PaginationParams } from '../models/pagination.model';

@Injectable({
  providedIn: 'root'
})
export class UserService {
  private apiUrl = '/api/users';

  constructor(private http: HttpClient) {}

  getAll(pagination: PaginationParams) {
    let params = new HttpParams()
      .set('pageNumber', pagination.pageNumber)
      .set('pageSize', pagination.pageSize);
    return this.http.get<User[]>(this.apiUrl, { params });
  }

  getById(id: number) {
    return this.http.get<User>(`${this.apiUrl}/${id}`);
  }

  create(user: Partial<User>) {
    return this.http.post(this.apiUrl, user);
  }

  update(id: number, user: Partial<User>) {
    return this.http.put(`${this.apiUrl}/${id}`, user);
  }

  delete(id: number) {
    return this.http.delete(`${this.apiUrl}/${id}`);
  }
}
