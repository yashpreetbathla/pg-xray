#!/usr/bin/env bash
# One command to run PG X-Ray: sets up Postgres if needed, starts everything, opens the browser.
set -euo pipefail
cd "$(dirname "$0")/.."

PGBIN="${PGBIN:-/opt/homebrew/opt/postgresql@17/bin}"
lemon=$'\033[38;2;251;255;201m'; dim=$'\033[38;2;136;137;127m'; off=$'\033[0m'
say() { printf '%s▪%s %s\n' "$lemon" "$off" "$1"; }

if [ ! -x "$PGBIN/postgres" ]; then
  say "Postgres 17 not found. Install it once with:"
  printf '    %sbrew install postgresql@17%s\n' "$dim" "$off"
  exit 1
fi

[ -d node_modules ] || { say "installing dependencies…"; npm install --silent; }

if [ ! -d .pgdata ]; then
  say "first run: creating a private Postgres cluster in ./.pgdata"
  scripts/db.sh init
elif ! "$PGBIN/pg_ctl" -D .pgdata status >/dev/null 2>&1; then
  say "starting Postgres on 127.0.0.1:54329"
  scripts/db.sh start
else
  say "Postgres already running"
fi

say "opening http://localhost:5173 ${dim}(Ctrl+C to stop the app; Postgres keeps running — npm run db:stop)${off}"
( sleep 2.5; open "http://localhost:5173" >/dev/null 2>&1 || true ) &
exec npm run dev
