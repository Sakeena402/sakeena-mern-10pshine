# Sakeena MERN Notepad - Docker and CI/CD

This repository keeps the existing React, Express, Mongoose, authentication, and notes functionality. Docker runs the application through exactly four Compose services:

| Service | Responsibility |
|---|---|
| `nginx` | Public entry point on port `8081`; serves the frontend and proxies `/api` and `/health` to the web service |
| `web` | Runs the existing Express backend and serves the built Vite frontend from the same application container |
| `mongodb` | Official MongoDB database with persistent `mongodb-data` storage |
| `redis` | Official Redis cache with persistent `redis-data` storage |

The architecture is intentionally combined in `web` rather than split into separate frontend and backend containers. This preserves the requested four-container limit while keeping both frontend and backend as part of the existing MERN application.

## Local Docker deployment on Windows

Docker Desktop must be running in Linux containers mode.

```powershell
Copy-Item .env.example .env
# Edit .env and replace every placeholder secret.

docker compose up -d --build
docker compose ps
docker compose logs -f
```

Open:

- Application: http://localhost:8081
- Backend health: http://localhost:8081/health

Normal stop and restart commands preserve database and Redis data:

```powershell
docker compose down
docker compose up -d
```

Do not use `docker compose down -v` for normal operations. MongoDB credentials and passwords must not be committed.

## Smoke test

```powershell
chmod +x tests/smoke_test.sh
bash tests/smoke_test.sh
```

The smoke test checks Nginx, the Vite frontend, backend health, MongoDB, and Redis. Set `BASE_URL` to override the default `http://localhost:8081`.

## Redis caching

Redis caches the existing authenticated notes-list response for 60 seconds. Keys include the authenticated MongoDB user ID and request query, preventing cross-user cache reuse. Note create, update, archive, delete, restore, pin, favorite, duplicate, and PIN mutations invalidate that user's note-list cache entries. Authentication and profile responses are not cached.

## Jenkins setup

### Native Jenkins on Windows

1. Install Jenkins and ensure the Jenkins Windows service can run PowerShell and Git.
2. Install Git, Docker Desktop, and Docker Compose.
3. Enable Docker Desktop sharing/permission for the Jenkins user.
4. Use Docker Desktop with Linux containers and expose the Docker CLI to Jenkins.
5. Add Jenkins credentials for GitHub under **Manage Jenkins > Credentials**.

### Jenkins in Docker

Mount the Docker CLI or socket only if the Jenkins container is permitted to control Docker:

```powershell
docker run -d --name jenkins `
  -p 8080:8080 -p 50000:50000 `
  -v jenkins_home:C:\ProgramData\Jenkins\.jenkins `
  -v \\.\pipe\docker_engine:\\.\pipe\docker_engine `
  jenkins/jenkins:lts-jdk17
```

Docker Desktop socket mapping varies by Jenkins container image. If socket access is unavailable, run Jenkins natively or give Jenkins an isolated Docker host/build agent. The Jenkins user must have Docker CLI and Compose access; native Jenkins may require service credentials and Docker Desktop access.

Required plugins:

- Pipeline
- Git
- GitHub
- GitHub Branch Source
- Docker Pipeline
- Credentials Binding

### Pipeline job

1. Create a **Multibranch Pipeline** or **Pipeline** job.
2. Set SCM to the existing GitHub repository.
3. Select the `feature-3` branch or the branch you want Jenkins to deploy.
4. Set the script path to `Jenkinsfile`.
5. Add a Jenkins secret `.env` file or store Compose variables as Jenkins credentials. Jenkins deployment requires a root `.env` before Compose starts.
6. Build manually once to verify Docker access.

The pipeline performs checkout, dependency installation, frontend lint/build, backend TypeScript build, Docker image build, Compose deployment, and smoke tests.

## GitHub webhook

For Jenkins to receive a local webhook, GitHub must be able to reach the Jenkins machine.

1. In GitHub: **Repository > Settings > Webhooks > Add webhook**.
2. Payload URL:
   - Public Jenkins: `https://jenkins.example.com/github-webhook/`
   - Public tunnel or reverse proxy: `https://public-host/github-webhook/`
3. Content type: `application/json`.
4. Add a webhook secret and configure the matching secret in Jenkins.
5. Events: **Just the push event**.
6. In Jenkins, enable **GitHub hook trigger for GITScm polling**.

Do not claim that `localhost:8080` is reachable from GitHub. For a local-only Jenkins instance, expose Jenkins through a secure tunnel or use Jenkins SCM polling:

```groovy
triggers {
  pollSCM('H/5 * * * *')
}
```

Webhook delivery or polling will rebuild on a new commit pushed to the configured branch.

## Troubleshooting

```powershell
docker compose ps
docker compose logs nginx
docker compose logs web
docker compose logs mongodb
docker compose logs redis
docker compose exec mongodb mongosh
docker compose exec redis redis-cli
```

If port `8081` is occupied, stop the conflicting process or change the host port in [docker-compose.yml](/D:/notepad_app/sakeena-mern-10pshine/docker-compose.yml). MongoDB and Redis ports are intentionally not published.