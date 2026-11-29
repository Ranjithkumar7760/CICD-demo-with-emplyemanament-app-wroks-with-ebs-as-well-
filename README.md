# Peopleboard Employee Management System

A production-style employee directory with a React/Vite frontend, Express REST API, and PostgreSQL database. The application supports employee CRUD, search, filtering, pagination, dashboard metrics, validation, secure headers, rate limiting, structured error responses, and Docker deployment.

## Architecture

Local Docker: `Browser -> Nginx frontend -> Express API -> PostgreSQL container`

Server: `Browser -> Nginx frontend -> Express API -> PostgreSQL on Amazon RDS`

## Stack

- Frontend: React 18, Vite, React Router, Axios, Lucide
- Backend: Node.js 22, Express, pg, express-validator, Helmet, CORS, rate limiting, Morgan
- Database: PostgreSQL 14+ / Amazon RDS for PostgreSQL
- Operations: Docker, Docker Compose, Nginx

## Project structure

```text
employee-management-system/
  frontend/src/{components,pages,services}/
  backend/src/{config,controllers,db,middleware,routes,services,validators}/
  database/{schema.sql,seed.sql}
  docker-compose.yml
  .env.example
```

## Environment variables

Copy `.env.example` to `.env` at the project root. For an EC2/server deployment, use values like these and replace the example values:

```env
DB_HOST=your-rds-endpoint.amazonaws.com
DB_PORT=5432
DB_NAME=employee_management
DB_USER=employee_app
DB_PASSWORD=strong-password
DB_SSL=true
JWT_SECRET=replace-with-a-long-random-secret
CORS_ORIGIN=https://people.example.com
FRONTEND_PORT=80
```

The local Docker setup uses a separate PostgreSQL container and overrides the database and JWT settings in Compose; it does not use the database credentials from `.env`. Never commit `.env` or share database credentials.

## Server database setup (RDS)

Create the `employee_management` database in the RDS console, then connect to that database with `psql` or the AWS Query Editor and run the schema and seed files:

```bash
psql -h $DB_HOST -U $DB_USER -d employee_management -f database/schema.sql
psql -h $DB_HOST -U $DB_USER -d employee_management -f database/auth.sql
psql -h $DB_HOST -U $DB_USER -d employee_management -f database/seed.sql
```

The schema files only create tables and indexes; they do not create a database or switch connections. Set `JWT_SECRET` to a long random value in production.

## Run locally with Docker

Requirements: Docker with the Compose plugin.

```bash
docker compose -f docker-compose.yml -f docker-compose.local.yml up --build
```

Open http://localhost:5173. The local database is initialized with the schema, authentication table, and sample employees on its first start. Its data persists in the `local-db-data` volume. To stop the app, press Ctrl+C or run `docker compose -f docker-compose.yml -f docker-compose.local.yml down`.

If `.env` does not exist, copy `.env.example` to `.env` first (PowerShell: `Copy-Item .env.example .env`; macOS/Linux: `cp .env.example .env`). Do not overwrite an existing `.env`.

## Local development with Node.js

Requirements: Node.js 22+, npm, and a local PostgreSQL instance.

Create a local PostgreSQL role and `employee_management` database, then set the matching credentials in the root `.env` (`DB_HOST=localhost` and `DB_SSL=false`). Initialize the database:

```bash
psql -h localhost -U employee_app -d employee_management -f database/schema.sql
psql -h localhost -U employee_app -d employee_management -f database/auth.sql
psql -h localhost -U employee_app -d employee_management -f database/seed.sql
```

In separate terminals, start the API and frontend:

```bash
cd backend
npm install
npm run dev
```

```bash
cd frontend
npm install
npm run dev
```

Frontend: http://localhost:5173. API: http://localhost:5000/api/health. Vite proxies `/api` requests to the local API.

## Server Docker deployment

Set the root `.env` to the server's RDS credentials, `DB_SSL=true`, `NODE_ENV=production`, and the correct `CORS_ORIGIN` and `FRONTEND_PORT` before starting the server Compose file:

```bash
docker compose up --build -d
docker compose ps
docker compose logs --tail=100 backend frontend
```

The server Compose file uses the external database from `.env`; it does not start a PostgreSQL container. Nginx proxies `/api` to the private backend container, and only the frontend port is published. For EC2-specific setup, see [DEPLOY_EC2.md](DEPLOY_EC2.md). For AWS Elastic Beanstalk with Docker Compose and Amazon RDS, follow [DEPLOY_EB.md](DEPLOY_EB.md). Its EB-specific source ignore file excludes local `.env` credentials from deployment bundles.

For automated EC2 deployments, the GitHub Actions workflow tests the backend, builds and pushes Docker Hub images, then deploys over SSH using AWS access keys and the EC2 key-pair private key stored in GitHub Actions secrets. It discovers instances by tag and temporarily opens SSH from the GitHub runner's IP. Follow [DEPLOY_EC2.md](DEPLOY_EC2.md) to configure AWS, Docker Hub, and GitHub.

Standalone builds:

```bash
docker build -t employee-api ./backend
docker build -t employee-web ./frontend
```

## API documentation

All responses except health use `{ "success": true, "data": ... }`; errors use `{ "success": false, "message": "..." }`.

| Method | Endpoint | Purpose |
| --- | --- | --- |
| GET | `/api/health` | Health check |
| GET | `/api/employees?page=1&limit=10&search=John&department=IT&status=Active` | List/search/filter employees |
| GET | `/api/employees/:id` | Read one employee |
| GET | `/api/employees/dashboard` | Dashboard summary and recent employees |
| POST | `/api/employees` | Create employee, returns 201 |
| PUT | `/api/employees/:id` | Update employee |
| DELETE | `/api/employees/:id` | Delete employee, returns 204 |

Example create request:

```bash
curl -X POST http://localhost:5000/api/employees -H "Content-Type: application/json" -d '{"employee_id":"EMP-1011","first_name":"Taylor","last_name":"Stone","email":"taylor.stone@example.com","phone":"+1 555-0111","department":"Engineering","designation":"Developer Advocate","salary":95000,"joining_date":"2026-01-15","employment_status":"Active"}'
```

## AWS RDS guidance

Use a private RDS subnet where possible. The recommended flow is Internet -> application load balancer/application host -> backend container -> private RDS. Add an inbound security-group rule on the RDS security group for TCP 5432 with the backend host/container security group as the source. Do not allow `0.0.0.0/0` on port 5432. Enable RDS encryption, automated backups, TLS, and least-privilege database users. Set `DB_SSL=true`; the pool uses TLS with the RDS endpoint.

## Security and operations

Helmet, restricted CORS, request body limits, rate limiting, parameterized SQL, allowlisted sort fields, server-side validation, duplicate conflict handling, graceful pool shutdown, and production-safe error messages are included. Logs do not print credentials or request bodies.

## Testing and troubleshooting

```bash
cd backend
npm test
```

The backend tests cover the health contract and validation rejection without requiring a local database. For an end-to-end check, verify `GET /api/health`, confirm the RDS security group permits the backend source on 5432, run the schema/seed scripts, then create and list an employee from the UI.

Common issues:

- `ECONNREFUSED`: verify RDS endpoint, port, security group, subnet routing, and `.env`.
- CORS errors: set `CORS_ORIGIN` to the exact frontend origin.
- Empty dashboard: run `database/seed.sql` after creating the table.
- Docker frontend API errors: use the same-origin `/api` route through Nginx and verify the backend container is healthy.
