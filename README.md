# Project & Task Tracking System

This is a simple full-stack internship project built from the task PDF you shared.

The app lets you:
- create projects
- add tasks inside a project
- update task status
- delete tasks and projects
- view a small dashboard with progress counts

## Why I kept it simple

I kept this version practical and easy to explain in an internship discussion.
The frontend is built in React, and the backend uses Node.js, Express, and MongoDB with Mongoose.

If you want to say what you will improve later, good next steps are:
- add edit forms for projects and tasks
- add login and user-based projects
- add filters, search, and better reporting

## Folder structure

```text
project-task-tracking-system/
├── backend/
│   ├── data/store.json
│   ├── config/db.js
│   ├── models/
│   ├── node_modules/
│   ├── package.json
│   └── server.js
├── node_modules/
├── public/
├── src/
│   ├── components/
│   ├── App.jsx
│   ├── index.css
│   └── main.jsx
├── index.html
├── package.json
└── vite.config.js
```

## Run the project

Run everything from the project root:

```bash
npm run dev
```

This now starts:
- the backend on `http://localhost:5003`
- the frontend on `http://localhost:5173`

If you still want to run them separately:

### Backend

```bash
cd backend
npm run dev
```

MongoDB URI used by default:

```bash
mongodb://127.0.0.1:27017/project-task-tracking-system
```

If MongoDB is not running, the backend now falls back automatically to `backend/data/store.json` so the app still works during local development.

### Frontend

```bash
npm run dev:client
```

The frontend runs on `http://localhost:5173`.

## Notes for submission

- On first run, sample data from `backend/data/store.json` is imported into MongoDB.
- MongoDB is the primary database, with automatic JSON fallback for offline local runs.
- The current version is made to be easy to present and explain.
