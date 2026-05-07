Team Task Manager
=================

Full-stack Team Task Manager built with Express, MongoDB, JWT authentication,
and a static browser frontend served by the backend.

Features
--------
- User registration and login with JWT authentication
- Project creation
- Project creator becomes project admin
- Admins can update project details, add/remove members, and create/delete tasks
- Members can view assigned projects
- Members can view and update only their assigned task status
- Dashboard metrics for total projects, total tasks, tasks by status, tasks per user, and overdue tasks
- Role-based access control for admins and members

Tech Stack
----------
- Frontend: HTML, CSS, JavaScript
- Backend: Node.js, Express
- Database: MongoDB with Mongoose
- Authentication: JWT
- Deployment target: Railway

Run Locally
-----------
1. Install dependencies:
   npm install

2. Create backend/.env:
   PORT=5001
   MONGO_URI=your-mongodb-uri
   JWT_SECRET=your-jwt-secret

3. Start the app:
   npm start

4. Open:
   http://localhost:5001

Health Check
------------
http://localhost:5001/api/health

Expected response when MongoDB is connected:
{"status":"ok","database":"connected"}

API Summary
-----------
POST   /api/auth/register
POST   /api/auth/login
GET    /api/auth/me
GET    /api/projects
POST   /api/projects
GET    /api/projects/:projectId
PATCH  /api/projects/:projectId
POST   /api/projects/:projectId/members
DELETE /api/projects/:projectId/members/:memberId
GET    /api/projects/:projectId/tasks
POST   /api/projects/:projectId/tasks
PATCH  /api/tasks/:taskId
DELETE /api/tasks/:taskId
GET    /api/dashboard

Railway Deployment
------------------
Deploy from the repository root and set these Railway environment variables:
- MONGO_URI
- JWT_SECRET

PORT can be omitted because Railway injects it automatically.
