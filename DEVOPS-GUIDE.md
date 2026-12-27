# MERN Notepad DevOps Pipeline and Demo Guide

This guide documents the Docker deployment, CI/CD stages, commands, Jenkins setup, and a short demonstration for the existing MERN Notepad application.

> **Credential safety:** Never show or commit `.env` or paste its values into screenshots, Jenkins logs, GitHub, or a class presentation. Credentials appeared in a previously shared diagnostic log; replace those credentials before a public demonstration.

## 1. Architecture

```text
GitHub push
    |
    v
Jenkins Pipeline (Linux Docker-capable agent)
    | checkout -> lint/build -> Docker image build
    | deploy -> smoke tests
    v
Docker Compose (exactly 4 application services)
    Browser -> Nginx :8081
                  | /
                  +----------------> web :4000 (Vite static files + Express API)
                                       |                     |
                                       v                     v
                               MongoDB :27017          Redis :6379
                               persistent volume       persistent volume
```

| Compose service | Purpose | Published to host |
|---|---|---|
| `nginx` | Single public entry; forwards API and health requests to `web` | `8081` |
| `web` | Existing Express backend plus built Vite frontend in one container | No |
| `mongodb` | MongoDB data store | No |
| `redis` | User-isolated notes-list cache | No |

`web` intentionally combines the frontend and backend to meet the four-container requirement. The browser uses `/api`; Nginx forwards `/api` and `/health` to Express. MongoDB and Redis are available only on the Compose network. MongoDB and Redis data survive ordinary `docker compose down` because named volumes are used.

## 2. Important project configuration

- [docker-compose.yml](./docker-compose.yml): four services, dependencies, health checks, private network, persistent volumes, and host port `8081`.
- [web/Dockerfile](./web/Dockerfile): multi-stage frontend/backend build and one non-root runtime image.
- [nginx/nginx.conf](./nginx/nginx.conf): `/` frontend proxy, `/api` API proxy, and `/health` proxy.
- [backend/src/server.ts](./backend/src/server.ts): MongoDB connection; credentials are URL-encoded when composing the connection URI.
- [backend/src/services/cache.service.ts](./backend/src/services/cache.service.ts): Redis connection and note-list cache operations.
- [backend/src/controllers/notes.controller.ts](./backend/src/controllers/notes.controller.ts): per-user/query caching and note mutation invalidation.
- [tests/smoke_test.sh](./tests/smoke_test.sh): retries the endpoint and database/cache smoke checks.
- [Jenkinsfile](./Jenkinsfile): declarative Jenkins stages and secret-file credential use.
- [.env.example](./.env.example): variable names and placeholder values only.

The local `.env` should contain:

```dotenv
MONGO_ROOT_USERNAME=your_mongo_admin_name
MONGO_ROOT_PASSWORD=your_new_random_mongo_password
REDIS_PASSWORD=your_new_random_redis_password
JWT_SECRET=your_long_random_access_secret
JWT_REFRESH_SECRET=your_different_long_random_refresh_secret
```

Use unique random values, replace every placeholder, and do not commit `.env`. Mongo/Redis passwords with punctuation are accepted by the application configuration. If rotating Mongo credentials after MongoDB has already initialized its persistent volume, update the existing MongoDB user password as well; changing `.env` alone does not rewrite the database user.

## 3. Local run and verification (Windows PowerShell)

Prerequisites: Docker Desktop running with Linux containers, Git for Windows (for Bash smoke tests), and Node.js/npm for local build checks.

From the repository root:

```powershell
Copy-Item .env.example .env
notepad .env
docker compose config --quiet
docker compose up -d --build
docker compose ps
```

`docker compose ps` should list exactly `nginx`, `web`, `mongodb`, and `redis`, all healthy. Open `http://localhost:8081` and `http://localhost:8081/health`. Expected health response:

```json
{"status":"ok","mongo":"ok","redis":"ok"}
```

Run the frontend lint/build and backend TypeScript build:

```powershell
Push-Location frontend
npm ci
npm run lint
npm run build
Pop-Location

Push-Location backend
npm ci
npm run build
Pop-Location
```

The Redis client was added to the existing backend with:

```powershell
Push-Location backend
npm install redis
Pop-Location
```

That dependency is already recorded in `backend/package.json` and `backend/package-lock.json`; normal installs and Jenkins use `npm ci` instead.

Run all smoke checks with Git Bash. This reads the Redis password into the process environment without printing it:

```powershell
$redisLine = Get-Content .env | Where-Object { $_ -match '^REDIS_PASSWORD=' } | Select-Object -First 1
if (-not $redisLine) { throw 'REDIS_PASSWORD is missing from .env' }
$env:REDIS_PASSWORD = $redisLine.Substring('REDIS_PASSWORD='.Length)
& 'C:\Program Files\Git\bin\bash.exe' tests/smoke_test.sh
```

Expected output ends with `All smoke tests passed.` The script tests Nginx, the frontend, backend health, MongoDB authentication, and Redis. To investigate a failure:

```powershell
docker compose ps
docker compose logs --tail=100 nginx
docker compose logs --tail=100 web
docker compose logs --tail=100 mongodb
docker compose logs --tail=100 redis
```

Useful day-to-day commands:

```powershell
docker compose up -d
docker compose logs -f
docker compose down
```

`docker compose down` keeps database/cache data. **Do not run `docker compose down -v` for a normal deployment or demo**; `-v` deletes the named data volumes.

For the functional demo, use the browser to register, log in, create/edit a note, refresh, then archive/delete/restore it. Confirm existing data remains after `docker compose down` followed by `docker compose up -d`. The health and smoke checks prove service connectivity; they do not replace the manual authentication/CRUD demonstration.

## 4. Jenkins agent and credentials

The Jenkinsfile uses Linux `sh` steps and pins execution to the label `docker-linux`. Configure a Jenkins agent with that label and install/provide:

- Git
- Node.js 22 and npm
- Docker CLI and Docker Compose v2 (`docker compose`)
- Bash and curl
- Permission to use the Docker daemon that will host the application

Docker access is not automatic. On the build agent, verify `docker version` and `docker compose version` while logged in as the Jenkins agent account. If using Docker Desktop, Jenkins needs access to its Linux engine. A native Windows agent cannot run this Jenkinsfile's `sh` commands; use a Linux agent or deliberately port the pipeline to Windows PowerShell.

Create a Jenkins **Secret file** credential containing the deployment `.env`:

1. Open **Manage Jenkins > Credentials** and add it to the correct store/domain.
2. Select **Secret file** and upload the private deployment `.env`.
3. Use credential ID `notepad-compose-env` (or update the ID in the Jenkinsfile).
4. Do not print the credential or its contents in pipeline logs.

The pipeline copies this file into the checked-out workspace, runs Compose, then removes the workspace `.env` in the `always` post action. Do not add a real `.env` to Git.

## 5. Jenkins job setup and stages

Install/use these plugins as needed:

- Pipeline
- Git
- GitHub
- GitHub Branch Source (for Multibranch Pipeline)
- Credentials Binding

Create a **Pipeline** job configured as **Pipeline script from SCM**:

1. SCM: Git; repository URL: the existing GitHub repository.
2. Credentials: repository credentials if it is private.
3. Branch specifier: the branch to deploy (currently `feature-3`, unless changed).
4. Script path: `Jenkinsfile`.
5. Enable **GitHub hook trigger for GITScm polling**.
6. Ensure the job uses a node/agent labeled `docker-linux`.
7. Run **Build Now** once and inspect the Console Output.

The declarative pipeline stages:

1. **Checkout** — `checkout scm`; copies the bound secret file to `.env`.
2. **Install Dependencies and Validate** — `npm ci`, frontend ESLint and production build, backend TypeScript build.
3. **Build Docker Images** — `docker compose build`.
4. **Deploy Containers** — `docker compose down --remove-orphans`, then `docker compose up -d --build`. Named database/cache volumes are not removed. There is a brief service interruption during deployment.
5. **Smoke Testing** — loads `.env` for the smoke test and checks frontend, Nginx, backend, MongoDB, and Redis.
6. **Deployment Result** — success message; on failure prints Compose status and recent service logs; always removes the temporary `.env` copy.

The current Jenkins pipeline runs lint/build validation and deployed smoke tests; it does not run the existing database-backed Jest tests. Those tests connect to MongoDB and include database cleanup, so run them only against a disposable test database, never the deployed persistent database.

## 6. GitHub push automation

GitHub must be able to reach Jenkins. `localhost:8080` is not reachable from GitHub.

1. Give Jenkins a secure, publicly reachable HTTPS URL or use an approved secure tunnel.
2. In GitHub, open **Repository > Settings > Webhooks > Add webhook**.
3. Payload URL: `https://YOUR-JENKINS-HOST/github-webhook/`.
4. Content type: `application/json`.
5. Configure a webhook secret and the corresponding GitHub/Jenkins integration settings.
6. Select **Just the push event** and save.
7. Check the webhook's **Recent Deliveries** after a test push.

If GitHub cannot reach a local Jenkins, use SCM polling as a fallback (configure in the job or add a Jenkins `pollSCM` trigger). Polling is not an instant webhook and only works while the job/agent can contact GitHub.

## 7. Teacher presentation: a 5-minute demo

Keep the screen recording/demo focused and never display `.env`, passwords, tokens, or credential settings.

1. **Explain the architecture** using the table/diagram in this guide: four Compose services; one `web` image contains the existing frontend and backend; Nginx is the public entry.
2. **Show source configuration**: open `docker-compose.yml`, `web/Dockerfile`, `nginx/nginx.conf`, and `Jenkinsfile`. Point out the service health checks, private DB/cache ports, persistent volumes, CI stages, and secret-file credential ID.
3. **Show local deployment**: run `docker compose ps`; show four services healthy; visit the app and `/health`.
4. **Show functionality**: register/login and create/edit a note; refresh to show it persists.
5. **Trigger CI/CD**: make a harmless change on the configured branch and push it. Show the GitHub webhook delivery, then the Jenkins build page/Stage View and Console Output for each stage.
6. **Show verification**: display Jenkins smoke-test success and `docker compose ps` with the four healthy services.
7. **Explain persistence and rollback safety**: normal `docker compose down` preserves the volumes; do not use `-v`.

If the webhook cannot be reached from GitHub, be honest in the demo: run **Build Now** manually or demonstrate the configured polling fallback, and explain the network limitation rather than presenting a manual run as an automatic webhook trigger.

## 8. Suggested evidence for submission

- Screenshot of the Jenkins pipeline stages all green.
- Console Output showing validation and smoke-test pass messages (with no secrets).
- Screenshot of `docker compose ps` showing exactly four healthy application services.
- Browser screenshot of the running Notepad app and health JSON.
- Screenshot of GitHub webhook delivery success, if public Jenkins access is configured.
- A short explanation of the four containers, persistent volumes, and secret handling.

## 9. Troubleshooting quick reference

```powershell
docker compose config --quiet
docker compose ps
docker compose logs --tail=100
Invoke-RestMethod http://localhost:8081/health
```

- **MongoDB unhealthy/authentication failed:** ensure `.env` credentials match the user already initialized in the MongoDB volume; init variables do not reset an existing user.
- **Jenkins stuck waiting for an executor:** ensure an online Linux agent has label `docker-linux`.
- **Docker permission error in Jenkins:** verify daemon access as the Jenkins agent account; do not assume the desktop user's Docker access carries over to Jenkins.
- **Webhook does not trigger:** check Jenkins is publicly reachable, the webhook delivery result, the configured branch, and the job's GitHub trigger.
- **Port conflict:** free host port `8081` or change the `nginx` port mapping in Compose.
- **Smoke script cannot run in PowerShell:** invoke it using Git Bash as shown above; the Windows `bash.exe` shim may instead try to launch an unavailable WSL distribution.
