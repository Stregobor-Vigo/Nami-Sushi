#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/.."

nami_jar=${NAMI_E2E_JAR:-../../backend/target/sushi-0.0.1-SNAPSHOT.jar}
if [ ! -f "$nami_jar" ]; then
  (cd ../../backend && mvn -B -DskipTests package)
fi
nami_jar=$(cd "$(dirname "$nami_jar")" && pwd)/$(basename "$nami_jar")
nami_dir=$(mktemp -d)
nami_container="nami-e2e-$(openssl rand -hex 6)"
nami_pid=''
cleanup() {
  if [ -n "$nami_pid" ]; then kill "$nami_pid" 2>/dev/null || true; wait "$nami_pid" 2>/dev/null || true; fi
  docker stop "$nami_container" >/dev/null 2>&1 || true
  rm -f "$nami_dir/backend.log"
  rmdir "$nami_dir"
}
trap cleanup EXIT
export POSTGRES_DB=nami_e2e
export POSTGRES_USER=nami_e2e
export POSTGRES_PASSWORD=$(openssl rand -hex 24)
docker run -d --rm --name "$nami_container" --tmpfs /var/lib/postgresql/data \
  -p 127.0.0.1::5432 -e POSTGRES_DB -e POSTGRES_USER -e POSTGRES_PASSWORD postgres:16-alpine >/dev/null
for attempt in {1..40}; do
  if docker exec "$nami_container" pg_isready -h 127.0.0.1 -U "$POSTGRES_USER" -d "$POSTGRES_DB" >/dev/null 2>&1; then break; fi
  sleep 1
done
export DB_URL="jdbc:postgresql://$(docker port "$nami_container" 5432/tcp)/$POSTGRES_DB"
export DB_USER=$POSTGRES_USER DB_PASSWORD=$POSTGRES_PASSWORD
export SERVER_PORT=0
export JWT_SECRET=$(openssl rand -base64 32)
(cd "$nami_dir" && exec java -jar "$nami_jar" --server.address=127.0.0.1) > "$nami_dir/backend.log" 2>&1 &
nami_pid=$!
export BACKEND_ORIGIN=''
for attempt in {1..45}; do
  nami_port=$(sed -nE 's/.*Tomcat started on port ([0-9]+).*/\1/p' "$nami_dir/backend.log" | tail -1)
  if [ -n "$nami_port" ] && curl -fsS "http://127.0.0.1:$nami_port/api/v1/categories" >/dev/null; then
    export BACKEND_ORIGIN="http://127.0.0.1:$nami_port"
    break
  fi
  if ! kill -0 "$nami_pid" 2>/dev/null; then break; fi
  sleep 1
done
if [ -z "$BACKEND_ORIGIN" ]; then
  echo 'Изолированный Spring Boot не запустился.' >&2
  exit 1
fi
export NAMI_E2E_PASS=$(openssl rand -hex 18)
printf '{"username":"e2e_admin","email":"admin@example.test","name":"E2E Admin","password":"%s"}' "$NAMI_E2E_PASS" |
  curl -fsS -H 'Content-Type: application/json' --data-binary @- "$BACKEND_ORIGIN/api/v1/auth/register" >/dev/null
docker exec "$nami_container" psql -U "$POSTGRES_USER" -d "$POSTGRES_DB" -v ON_ERROR_STOP=1 \
  -c "UPDATE users SET role = 'ROLE_ADMIN' WHERE username = 'e2e_admin'" >/dev/null
export NAMI_E2E_ISOLATED=1
unset POSTGRES_PASSWORD DB_PASSWORD JWT_SECRET
npm run test:e2e -- "$@"
