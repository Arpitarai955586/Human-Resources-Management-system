# HRM

Next.js HR app with Prisma and PostgreSQL.

## Run with Docker

1. Install [Docker Desktop](https://www.docker.com/products/docker-desktop/).
2. In the `hrm` folder, start everything:

```bash
docker compose up --build
```

3. Open [http://localhost:3000](http://localhost:3000).

Useful checks:

```bash
# App + database
curl http://localhost:3000/api/health

# Seeded departments
curl http://localhost:3000/api/departments
```

Stop:

```bash
docker compose down
```

Reset database volume:

```bash
docker compose down -v
```

## Local development (hot reload)

Start only Postgres in Docker, then run Next.js on your machine:

```bash
docker compose up db -d
npm install
npx prisma generate
npx prisma migrate deploy
npm run dev
```

`.env` should be:

```
DATABASE_URL=postgresql://hrm:hrm@localhost:5432/hrm
```

## API

| Method | Path | Purpose |
| --- | --- | --- |
| GET | `/api/health` | App + database status |
| GET | `/api/auth/me` | Current signed-in user |
| POST | `/api/auth/login` | Sign in and set session cookie |
| POST | `/api/auth/logout` | Sign out |
| GET | `/api/departments` | List departments |
| POST | `/api/departments` | Create department |
| GET | `/api/employees` | List employees |
| POST | `/api/employees` | Create employee |
| PUT | `/api/employees/:id` | Update employee |
| DELETE | `/api/employees/:id` | Delete employee |
| GET | `/api/announcements` | List announcements |
| POST | `/api/announcements` | Create announcement |
| POST | `/api/auth/register` | Register a user |

Protected routes need the login cookie. Sign in first, then call the API from the same browser session.

Register:

```bash
curl -X POST http://localhost:3000/api/auth/register ^
  -H "Content-Type: application/json" ^
  -d "{\"name\":\"Ali\",\"email\":\"ali@example.com\",\"password\":\"secret1\",\"role\":\"ADMIN\"}"
```

Create employee (`departmentId` 1 = HR, 2 = Engineering, 3 = Finance, 4 = Operations):

```bash
curl -X POST http://localhost:3000/api/employees ^
  -H "Content-Type: application/json" ^
  -d "{\"name\":\"Sara\",\"email\":\"sara@example.com\",\"designation\":\"Engineer\",\"departmentId\":2}"
```
