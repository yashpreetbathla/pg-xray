#!/usr/bin/env bash
# Project-local Postgres 17 cluster for PG X-Ray. Never touches a system install.
set -euo pipefail
cd "$(dirname "$0")/.."

PGBIN="${PGBIN:-/opt/homebrew/opt/postgresql@17/bin}"
PGDATA="$PWD/.pgdata"
PORT=54329
export LC_ALL="en_US.UTF-8"

psql_() { "$PGBIN/psql" -h 127.0.0.1 -p "$PORT" -U xray -v ON_ERROR_STOP=1 -q "$@"; }

case "${1:-}" in
  init)
    if [ -d "$PGDATA" ]; then echo "cluster exists at $PGDATA"; exit 0; fi
    "$PGBIN/initdb" -D "$PGDATA" -U xray --auth=trust -E UTF8 >/dev/null
    cat >> "$PGDATA/postgresql.conf" <<CONF

# --- pg-xray ---
listen_addresses = '127.0.0.1'   # local only
port = $PORT
wal_level = logical              # lets you explore logical decoding later
track_commit_timestamp = on
wal_log_hints = on                # hint-bit changes get WAL-logged, so plain SELECTs can write WAL
wal_writer_delay = 20ms           # flush WAL quickly so the UI can read it right away
log_min_messages = warning
CONF
    "$0" start
    "$PGBIN/createdb" -h 127.0.0.1 -p "$PORT" -U xray xray
    psql_ -d xray -f db/seed.sql
    echo "ready: postgres://xray@127.0.0.1:$PORT/xray"
    ;;
  start)  "$PGBIN/pg_ctl" -D "$PGDATA" -l "$PGDATA/server.log" -w start >/dev/null && echo "postgres up on :$PORT" ;;
  stop)   "$PGBIN/pg_ctl" -D "$PGDATA" -w stop >/dev/null && echo "postgres stopped" ;;
  status) "$PGBIN/pg_ctl" -D "$PGDATA" status ;;
  psql)   shift; psql_ -d xray "$@" ;;
  seed)   psql_ -d xray -f db/seed.sql && echo "table reset" ;;
  destroy) "$0" stop || true; rm -rf "$PGDATA"; echo "cluster removed" ;;
  *) echo "usage: scripts/db.sh {init|start|stop|status|psql|seed|destroy}"; exit 1 ;;
esac
