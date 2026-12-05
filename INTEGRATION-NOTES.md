# ResearchHub

ResearchHub is a collaborative research workspace built to help researchers organize projects, coordinate teams, manage research resources, and track project activity in one place.

The application uses a React, TypeScript and Vite frontend with an Express and MongoDB backend.

## Features

- **Authentication and profiles** — account registration and login, profile information, and supported authentication providers configured by the backend.
- **Projects** — create and manage research projects, view project details, and collaborate with project members.
- **Tasks** — create, assign, update and track project tasks.
- **Teams and invitations** — manage project collaboration and team invitations.
- **Milestones** — define project milestones, due dates and statuses, and view project progress.
- **Documents** — upload and manage research documents and document versions.
- **Datasets** — upload and manage project datasets.
- **References** — organize research references associated with projects.
- **Messages and collaboration** — communicate with other workspace members.
- **Activity** — view recorded workspace activity.
- **Contribution tracking** — view member contributions derived from project tasks and research resources.
- **Calendar** — view project-related dates and deadlines.
- **Analytics and AI assistance** — access the analytics and AI features enabled by the configured backend.
- **Administration** — authorized administrators can manage users, projects, teams, documents and platform activity.
- **Responsive interface** — dark-mode interface with desktop, tablet and mobile layout support.

> Available actions depend on the signed-in user's role and project-level permissions. Some features also depend on backend configuration and the data available in a project.

## Technology stack

### Frontend
- React
- TypeScript
- Vite
- Tailwind CSS
- React Router/state-driven application navigation
- Lucide icons
- Framer Motion

### Backend
- Node.js
- Express
- MongoDB
- Mongoose
- JWT-based API authentication

## Project structure

```text
ResearchHub/
├── backend/
│   ├── controllers/
│   ├── middleware/
│   ├── models/
│   ├── routes/
│   ├── .env.example
│   └── package.json
├── frontend/
│   ├── src/
│   │   ├── components/
│   │   ├── context/
│   │   ├── pages/
│   │   └── services/
│   ├── .env.example
│   └── package.json
└── README.md
```

## Requirements

- Node.js (LTS recommended)
- npm
- MongoDB database (local MongoDB or MongoDB Atlas)
- API keys and provider credentials for any optional integrations enabled in your backend

## Run the application locally

Run the backend and frontend in separate terminals.

### 1. Backend

```bash
cd backend
npm install
```

Create your local environment file from the example:

```bash
cp .env.example .env
```

On Windows PowerShell:

```powershell
Copy-Item .env.example .env
```

Fill in the required values in `backend/.env`, including your MongoDB connection string, a strong JWT secret, and any API/provider keys required by the backend.

Start the backend:

```bash
npm run dev
```

The API is configured to run at:

```text
http://localhost:5000
```

Use the port configured in your backend environment if it differs.

### 2. Frontend

Open a second terminal:

```bash
cd frontend
npm install
```

Create the frontend environment file:

```bash
cp .env.example .env
```

On Windows PowerShell:

```powershell
Copy-Item .env.example .env
```

Check that `VITE_API_URL` points to your backend API. For the default local setup:

```env
VITE_API_URL=http://localhost:5000/api
```

Start the frontend:

```bash
npm run dev
```

Open the local URL printed by Vite (usually `http://localhost:5173`).

## Environment variables and secrets

- Keep real credentials in local `.env` files.
- Commit only `.env.example` files containing placeholder values.
- Never commit MongoDB credentials, JWT secrets, OAuth client secrets, email credentials, API keys, access tokens, or private certificates.
- Rotate any credential that has previously been exposed.
- Configure optional services using the variable names documented in the backend's `.env.example` and the corresponding provider setup.

## Build the frontend

```bash
cd frontend
npm run build
```

To run the frontend development server:

```bash
npm run dev
```

## Before publishing or deploying

1. Confirm that `backend/.env` and `frontend/.env` are ignored by Git.
2. Check that `.env.example` contains placeholders only.
3. Rotate any previously exposed credentials.
4. Configure production MongoDB, JWT and third-party provider settings.
5. Set the frontend API URL to the deployed backend.
6. Configure CORS and HTTPS for the production domains.
7. Test authentication, role permissions and the main project workflows in the deployment environment.

## Notes

- The frontend and backend must both be running for API-backed features to work locally.
- Feature availability depends on the backend routes, environment configuration, permissions and stored data.
- The frontend README in `frontend/README.md` contains frontend-specific development commands.
