# Backend Developer Intern Assignment

Scalable REST API with JWT authentication, role-based access control, task CRUD, Swagger documentation, and a small vanilla HTML/CSS/JS frontend.

## Tech Stack

- Python, FastAPI, SQLAlchemy, Pydantic
- JWT auth with bcrypt password hashing
- PostgreSQL for deployment; SQLite default for quick local testing
- Vanilla HTML, CSS, JavaScript frontend

## Project Structure

```text
backend/app/
  core/          config, database, security helpers
  models/        SQLAlchemy database models
  routers/       versioned API routes
  schemas/       request/response validation
frontend/        static UI
docs/            Postman collection and database schema
```

## Quick Start

```bash
python -m venv .venv
.venv\Scripts\activate
pip install -r requirements.txt
cd backend
uvicorn app.main:app --reload
```

Open:

- API health: `http://127.0.0.1:8000/health`
- Swagger docs: `http://127.0.0.1:8000/docs`
- Frontend: open `frontend/index.html` in a browser

The API defaults to SQLite at `backend/app.db` so reviewers can run it immediately.

## PostgreSQL Setup

Copy the sample environment file:

```bash
copy .env.example .env
```

Update `DATABASE_URL` and `JWT_SECRET_KEY`, then run:

```bash
docker compose up --build
```

The schema reference is in `docs/database_schema.sql`.

## Admin User

Set these values in `.env` before starting the API:

```env
FIRST_ADMIN_EMAIL=admin@example.com
FIRST_ADMIN_PASSWORD=AdminPass123
FIRST_ADMIN_NAME=System Admin
```

On startup, the app creates the first admin if that email does not already exist. Normal registration creates `user` accounts.

## Main Endpoints

All business routes are versioned under `/api/v1`.

| Method | Endpoint | Auth | Description |
| --- | --- | --- | --- |
| POST | `/api/v1/auth/register` | No | Create user |
| POST | `/api/v1/auth/login` | No | Get JWT token |
| GET | `/api/v1/auth/me` | Yes | Current user |
| GET | `/api/v1/tasks` | Yes | List own tasks; admins see all |
| POST | `/api/v1/tasks` | Yes | Create task |
| GET | `/api/v1/tasks/{id}` | Yes | Read task |
| PUT | `/api/v1/tasks/{id}` | Yes | Update task |
| DELETE | `/api/v1/tasks/{id}` | Yes | Delete task |
| GET | `/api/v1/admin/stats` | Admin | Admin-only stats |

## Security Notes

- Passwords are hashed with bcrypt through Passlib.
- JWTs include subject, role, and expiration.
- Protected endpoints require `Authorization: Bearer <token>`.
- Users can only access their own tasks; admins can access all tasks.
- Inputs are validated with Pydantic and trimmed before persistence.
- CORS is configurable through environment settings.

## API Documentation

- Swagger UI is available at `/docs`.
- OpenAPI JSON is available at `/api/v1/openapi.json`.
- A Postman collection is included at `docs/postman_collection.json`.
- In Swagger's **Authorize** popup, enter your email in the `username` field and your password in the `password` field.

## Scalability Note

The project uses a modular package structure so new modules can be added as separate routers, schemas, and models. For production, run the FastAPI app behind Nginx or an API gateway, use PostgreSQL with managed backups, rotate JWT secrets, add Alembic migrations, and deploy multiple API replicas behind a load balancer. Redis can be added for token denylisting, rate limiting, and caching frequently-read data. Background jobs such as email notifications or analytics can be moved to Celery/RQ workers. For larger systems, auth, task management, notifications, and analytics can be split into separate services with event-driven communication.

## How to Use the Frontend

### Register
1. Open the frontend in your browser.
2. Navigate to the **Register** form.
3. Use the following sample details to register:
   - **Full Name**: admin
   - **Email**: admin123@example.com
   - **Password**: admin123

### Login
1. Navigate to the **Login** form.
2. Use the registered email and password to log in.

### Features
- **Register**: Create a new account.
- **Login**: Authenticate and access the dashboard.
- **Task Management**: Add, view, and manage tasks.
- **Admin Stats**: View admin statistics (if applicable).

Ensure all features are functional by testing the following:
- Registering a new user.
- Logging in with valid credentials.
- Adding and managing tasks.
- Viewing admin stats (if you have admin privileges).
