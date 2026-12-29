# TaskHub - Frontend

The Angular web app for **TaskHub**, a full-stack system for creating, assigning and tracking team tasks.

The API lives in [TaskHub-Project-Backend](https://github.com/arefallabadi/TaskHub-Project-Backend), built with ASP.NET Core.

## Features

- Login with JWT, and pages protected by a route guard
- Dashboard with task statistics
- Create, assign and edit tasks, with paginated lists
- Comments on tasks
- User management for admins
- Confirmation dialogs and toast messages

## Tech stack

Angular 21, Angular Material, TypeScript, RxJS, Vitest

## Project structure

```
src/app
├── components      Pages and shared UI: login, dashboard, tasks, comments, users
├── services        API calls
├── guards          Route protection
├── interceptors    Adds the JWT to each request
└── models          TypeScript types
```

## Getting started

You need Node.js and a running [backend](https://github.com/arefallabadi/TaskHub-Project-Backend).

```bash
npm install
npm start
```

Then open `http://localhost:4200`.

| Command | What it does |
| --- | --- |
| `npm start` | Runs the development server |
| `npm run build` | Builds the app for production |
| `npm test` | Runs the unit tests |

## Author

**Aref Allabadi** - [Portfolio](https://arefallabadi.github.io/Portfolio/) - [LinkedIn](https://www.linkedin.com/in/arefallabadi/)
