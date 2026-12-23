#!/usr/bin/env bash
# PG X-Ray lab: build, start and stop the signal-emitting Postgres.
#
#   postgres/lab.sh build    download PostgreSQL, apply pgxray.patch, compile
#   postgres/lab.sh start    create a private cluster on first use, then start
#   postgres/lab.sh restart  restart, which also empties shared buffers
#   postgres/lab.sh stop
#
# Everything lands in postgres/{src,install,data}, which git ignores. The server
# listens on a unix socket inside postgres/data only, never on TCP.
set -euo pipefail
HERE="$(cd "$(dirname "$0")" && pwd)"
SRC="$HERE/src"
BIN="$HERE/install/bin"
DATA="$HERE/data"
# The commit pgxray.patch was made against (PostgreSQL 17.12, REL_17_STABLE)
COMMIT=3777cd1a47a08a17d8548fa7d6bb55bf880f5d97
PORT=54317

build() {
  if [ ! -f "$SRC/src/include/utils/pgxray.h" ]; then
    echo "Downloading PostgreSQL..."
    git init -q "$SRC"
    git -C "$SRC" fetch -q --depth 1 https://github.com/postgres/postgres "$COMMIT"
    git -C "$SRC" checkout -q -f FETCH_HEAD
    git -C "$SRC" apply "$HERE/pgxray.patch"
  fi
  cd "$SRC"
  echo "Compiling. This takes a few minutes..."
  [ -f config.status ] || ./configure --prefix="$HERE/install" --enable-depend \
    --without-icu --without-readline --without-zlib CFLAGS="-O1 -g"
  local jobs; jobs="$(getconf _NPROCESSORS_ONLN)"
  make -s -j"$jobs"
  make -s install
  make -s -C contrib/pageinspect install   # the portal shows which row slots are in use
}

init() {
  "$BIN/initdb" -D "$DATA" -U postgres --auth=trust --no-locale -E UTF8 >/dev/null
  cat >> "$DATA/postgresql.conf" <<CONF

# --- PG X-Ray lab ---
xray_signals = on
listen_addresses = ''
unix_socket_directories = '$DATA'
unix_socket_permissions = 0700
port = $PORT
autovacuum = off              # nothing moves unless you ask
checkpoint_timeout = 1d       # CHECKPOINT happens when you run it
bgwriter_lru_maxpages = 0     # only the checkpointer writes table pages
wal_sync_method = fdatasync   # the Linux default; makes the WAL sync a separate step
CONF
}

start() {
  [ -x "$BIN/postgres" ] || { echo "Not built yet. Run: postgres/lab.sh build" >&2; exit 1; }
  [ -d "$DATA" ] || init
  if ! "$BIN/pg_ctl" -D "$DATA" status >/dev/null 2>&1; then
    "$BIN/pg_ctl" -D "$DATA" -l "$DATA/server.log" -w start >/dev/null
  fi
  # Statements run as "learner", who is not a superuser.
  PGOPTIONS='-c xray_signals=off' "$BIN/psql" -X -q -v ON_ERROR_STOP=1 -h "$DATA" -p $PORT -U postgres postgres <<'SQL'
SET client_min_messages = warning;
SELECT 'CREATE ROLE learner LOGIN' WHERE NOT EXISTS (SELECT FROM pg_roles WHERE rolname = 'learner') \gexec
GRANT pg_checkpoint TO learner;
SELECT 'CREATE DATABASE xray OWNER learner' WHERE NOT EXISTS (SELECT FROM pg_database WHERE datname = 'xray') \gexec
SQL
  PGOPTIONS='-c xray_signals=off' "$BIN/psql" -X -q -v ON_ERROR_STOP=1 -h "$DATA" -p $PORT -U postgres xray <<'SQL'
SET client_min_messages = warning;
CREATE EXTENSION IF NOT EXISTS pageinspect SCHEMA pg_catalog;
ALTER ROLE learner SET statement_timeout = '10s';
SQL
  echo "PG X-Ray lab is up: $BIN/psql -h $DATA -p $PORT -U learner xray"
}

case "${1:-}" in
  build) build ;;
  start) start ;;
  restart) "$BIN/pg_ctl" -D "$DATA" -l "$DATA/server.log" -w restart >/dev/null ;;
  stop) "$BIN/pg_ctl" -D "$DATA" -w stop ;;
  *) sed -n '2,11p' "$0"; exit 2 ;;
esac
