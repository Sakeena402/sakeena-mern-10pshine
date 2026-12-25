#!/usr/bin/env bash
set -euo pipefail

BASE_URL="${BASE_URL:-http://localhost:8081}"
COMPOSE_FILE="${COMPOSE_FILE:-docker-compose.yml}"
MAX_ATTEMPTS="${MAX_ATTEMPTS:-30}"

retry() {
  local description="$1"
  shift
  local attempt=1
  while (( attempt <= MAX_ATTEMPTS)); do
    if "$@"; then
      echo "PASS: ${description}"
      return 0
    fi
    echo "Waiting for ${description} (${attempt}/${MAX_ATTEMPTS})..."
    sleep 2
    attempt=$((attempt + 1))
  done
  echo "FAIL: ${description}" >&2
  return 1
}

check_nginx() {
  curl --fail --silent --show-error "${BASE_URL}/" >/dev/null
}

check_frontend() {
  local body
  body="$(curl --fail --silent --show-error "${BASE_URL}/")"
  grep -qiE '<div id="root"|<title>' <<<"${body}"
}

check_health() {
  local body
  body="$(curl --fail --silent --show-error "${BASE_URL}/health")"
  grep -q '"status":"ok"' <<<"${body}"
  grep -q '"mongo":"ok"' <<<"${body}"
  grep -q '"redis":"ok"' <<<"${body}"
}

check_mongodb() {
  docker compose -f "${COMPOSE_FILE}" exec -T mongodb \
    sh -lc 'mongosh --quiet --host 127.0.0.1 --username "$MONGO_INITDB_ROOT_USERNAME" --password "$MONGO_INITDB_ROOT_PASSWORD" --authenticationDatabase admin --eval "db.adminCommand(\"ping\").ok"' |
    grep -q '1'
}

check_redis() {
  if [[ -z "${REDIS_PASSWORD:-}" ]]; then
    echo "REDIS_PASSWORD is not set" >&2
    return 1
  fi
  docker compose -f "${COMPOSE_FILE}" exec -T redis \
    redis-cli -a "${REDIS_PASSWORD}" ping 2>/dev/null | grep -q PONG
}

retry "Nginx entry point" check_nginx
retry "Vite frontend" check_frontend
retry "backend health with MongoDB and Redis" check_health
retry "MongoDB connectivity" check_mongodb
retry "Redis connectivity" check_redis

echo "All smoke tests passed."
