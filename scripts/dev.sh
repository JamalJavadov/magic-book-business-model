#!/usr/bin/env bash

set -euo pipefail

ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
BACKEND_DIR="$ROOT_DIR/backend"
FRONTEND_DIR="$ROOT_DIR/frontend"

cd "$ROOT_DIR"

ensure_env_file() {
  local example_file="$1"
  local target_file="$2"

  if [[ ! -f "$target_file" ]]; then
    cp "$example_file" "$target_file"
    echo "[dev] Created $target_file from $example_file"
  fi
}

ensure_env_file "$ROOT_DIR/.env.example" "$ROOT_DIR/.env"
ensure_env_file "$FRONTEND_DIR/.env.example" "$FRONTEND_DIR/.env"

trim() {
  local value="$1"
  # Trim leading and trailing whitespace.
  value="${value#"${value%%[![:space:]]*}"}"
  value="${value%"${value##*[![:space:]]}"}"
  printf '%s' "$value"
}

import_dotenv() {
  local env_file="$1"
  local line key value

  while IFS= read -r line || [[ -n "$line" ]]; do
    line="$(trim "$line")"
    [[ -z "$line" || "$line" == \#* ]] && continue

    if [[ "$line" == export\ * ]]; then
      line="$(trim "${line#export }")"
    fi

    [[ "$line" != *=* ]] && continue

    key="$(trim "${line%%=*}")"
    value="$(trim "${line#*=}")"

    if [[ "${#value}" -ge 2 ]]; then
      if [[ "$value" == \"*\" && "$value" == *\" ]]; then
        value="${value:1:${#value}-2}"
      elif [[ "$value" == \'*\' && "$value" == *\' ]]; then
        value="${value:1:${#value}-2}"
      fi
    fi

    export "$key=$value"
  done < "$env_file"
}

import_dotenv "$ROOT_DIR/.env"

export SERVER_PORT="${SERVER_PORT:-8097}"
export FRONTEND_PORT="${FRONTEND_PORT:-5177}"
export CORS_ALLOWED_ORIGINS="${CORS_ALLOWED_ORIGINS:-http://localhost:$FRONTEND_PORT,http://127.0.0.1:$FRONTEND_PORT}"

if [[ ! -d "$FRONTEND_DIR/node_modules" ]]; then
  echo "[dev] frontend/node_modules missing. Installing frontend dependencies..."
  (cd "$FRONTEND_DIR" && npm install)
fi

if [[ ! -d "$BACKEND_DIR/target" ]]; then
  echo "[dev] backend/target missing. Running Maven package (skip tests)..."
  (cd "$BACKEND_DIR" && mvn -q -DskipTests package)
fi

echo "[dev] Starting services..."
echo "[dev] Backend URL:  http://localhost:$SERVER_PORT"
echo "[dev] Frontend URL: http://localhost:$FRONTEND_PORT"

BACKEND_PID=""
FRONTEND_PID=""
CLEANUP_DONE=0

cleanup() {
  if [[ "$CLEANUP_DONE" -eq 1 ]]; then
    return
  fi
  CLEANUP_DONE=1

  echo
  echo "[dev] Stopping services..."

  if [[ -n "${BACKEND_PID}" ]] && kill -0 "$BACKEND_PID" 2>/dev/null; then
    kill "$BACKEND_PID" 2>/dev/null || true
  fi

  if [[ -n "${FRONTEND_PID}" ]] && kill -0 "$FRONTEND_PID" 2>/dev/null; then
    kill "$FRONTEND_PID" 2>/dev/null || true
  fi

  if [[ -n "${BACKEND_PID}" ]]; then
    wait "$BACKEND_PID" 2>/dev/null || true
  fi
  if [[ -n "${FRONTEND_PID}" ]]; then
    wait "$FRONTEND_PID" 2>/dev/null || true
  fi
}

trap 'exit 130' INT TERM
trap cleanup EXIT

(cd "$BACKEND_DIR" && mvn spring-boot:run) &
BACKEND_PID=$!

(cd "$FRONTEND_DIR" && npm run dev -- --port "$FRONTEND_PORT" --strictPort) &
FRONTEND_PID=$!

exit_code=0
while true; do
  if ! kill -0 "$BACKEND_PID" 2>/dev/null; then
    wait "$BACKEND_PID" || exit_code=$?
    echo "[dev] Backend process exited."
    break
  fi

  if ! kill -0 "$FRONTEND_PID" 2>/dev/null; then
    wait "$FRONTEND_PID" || exit_code=$?
    echo "[dev] Frontend process exited."
    break
  fi

  sleep 1
done

exit "$exit_code"
