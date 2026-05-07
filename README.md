# Team Task Manager

Full-stack Team Task Manager built with Express, MongoDB, JWT authentication, and a static browser frontend served by the backend.

## Features

- Register and login with JWT authentication
- Create projects
- Project creator becomes project admin
- Admins can update project details, add/remove members, and create/delete tasks
- Members can view projects they belong to
- Members can view and update only their assigned task status
- Dashboard metrics for projects, total tasks, tasks by status, tasks per user, and overdue tasks

## Run Locally

```bash
npm install
npm start
```

Open:

```text
http://localhost:5001
```

Backend health check:

```text
http://localhost:5001/api/health
```

## Environment

Create `backend/.env` from `backend/.env.example`:

```env
PORT=5001
MONGO_URI=your-mongodb-uri
JWT_SECRET=your-jwt-secret
```

## API Summary

- `POST /api/auth/register`
- `POST /api/auth/login`
- `GET /api/auth/me`
- `GET /api/projects`
- `POST /api/projects`
- `GET /api/projects/:projectId`
- `PATCH /api/projects/:projectId`
- `POST /api/projects/:projectId/members`
- `DELETE /api/projects/:projectId/members/:memberId`
- `GET /api/projects/:projectId/tasks`
- `POST /api/projects/:projectId/tasks`
- `PATCH /api/tasks/:taskId`
- `DELETE /api/tasks/:taskId`
- `GET /api/dashboard`

## Railway

Deploy from the repository root. Set these Railway environment variables:

- `MONGO_URI`
- `JWT_SECRET`
- `PORT` can be omitted because Railway injects it automatically
