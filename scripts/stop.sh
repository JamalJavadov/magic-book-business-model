#!/usr/bin/env bash

set -euo pipefail

ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
ENV_FILE="$ROOT_DIR/.env"
BACKEND_PORT=8097
FRONTEND_PORT=5177

if [[ -f "$ENV_FILE" ]]; then
  env_backend_port="$(awk -F= '/^[[:space:]]*SERVER_PORT[[:space:]]*=/{gsub(/[[:space:]]/, "", $2); print $2}' "$ENV_FILE" | tail -n 1)"
  env_frontend_port="$(awk -F= '/^[[:space:]]*FRONTEND_PORT[[:space:]]*=/{gsub(/[[:space:]]/, "", $2); print $2}' "$ENV_FILE" | tail -n 1)"

  if [[ -n "${env_backend_port:-}" ]]; then
    BACKEND_PORT="$env_backend_port"
  fi

  if [[ -n "${env_frontend_port:-}" ]]; then
    FRONTEND_PORT="$env_frontend_port"
  fi
fi

detect_tool() {
  if command -v lsof >/dev/null 2>&1; then
    echo "lsof"
    return 0
  fi

  if command -v ss >/dev/null 2>&1; then
    echo "ss"
    return 0
  fi

  if command -v netstat >/dev/null 2>&1; then
    echo "netstat"
    return 0
  fi

  return 1
}

get_pids_with_lsof() {
  local port="$1"
  lsof -nP -ti "tcp:${port}" -sTCP:LISTEN 2>/dev/null || true
}

get_pids_with_ss() {
  local port="$1"
  ss -ltnp "sport = :${port}" 2>/dev/null \
    | awk '
      NR == 1 { next }
      {
        for (i = 1; i <= NF; i++) {
          if ($i ~ /pid=[0-9]+/) {
            pid = $i
            sub(/.*pid=/, "", pid)
            sub(/[^0-9].*/, "", pid)
            if (pid ~ /^[0-9]+$/) {
              print pid
            }
          }
        }
      }
    ' \
    | sort -u
}

get_pids_with_netstat() {
  local port="$1"

  if netstat -lntp >/dev/null 2>&1; then
    netstat -lntp 2>/dev/null \
      | awk -v port=":${port}" '
          $6 == "LISTEN" && $4 ~ (port "$") {
            split($7, parts, "/")
            if (parts[1] ~ /^[0-9]+$/) {
              print parts[1]
            }
          }
        ' \
      | sort -u
    return 0
  fi

  netstat -anv -p tcp 2>/dev/null \
    | awk -v port="\\.${port}$" '
        tolower($0) ~ /listen/ && $4 ~ port {
          if ($9 ~ /^[0-9]+$/) {
            print $9
          } else if ($10 ~ /^[0-9]+$/) {
            print $10
          }
        }
      ' \
    | sort -u
}

get_pids_for_port() {
  local port="$1"
  local tool="$2"

  case "$tool" in
    lsof)
      get_pids_with_lsof "$port"
      ;;
    ss)
      get_pids_with_ss "$port"
      ;;
    netstat)
      get_pids_with_netstat "$port"
      ;;
    *)
      return 1
      ;;
  esac
}

stop_port() {
  local label="$1"
  local port="$2"
  local tool="$3"
  local pids
  local status=0

  pids="$(get_pids_for_port "$port" "$tool" | awk 'NF' | sort -u)" || return 1

  if [[ -z "$pids" ]]; then
    echo "No process found on port ${port}"
    return 0
  fi

  while IFS= read -r pid; do
    [[ -z "$pid" ]] && continue
    echo "Stopping ${label} on ${port} (PID ${pid})"

    if ! kill -TERM "$pid" 2>/dev/null; then
      if kill -0 "$pid" 2>/dev/null; then
        echo "Failed to terminate PID ${pid} on port ${port}" >&2
        status=1
      fi
    fi
  done <<< "$pids"

  sleep 2

  while IFS= read -r pid; do
    [[ -z "$pid" ]] && continue
    if kill -0 "$pid" 2>/dev/null; then
      echo "Force killing ${label} on ${port} (PID ${pid})"
      if ! kill -KILL "$pid" 2>/dev/null; then
        if kill -0 "$pid" 2>/dev/null; then
          echo "Failed to force kill PID ${pid} on port ${port}" >&2
          status=1
        fi
      fi
    fi
  done <<< "$pids"

  return "$status"
}

main() {
  local detector
  local exit_code=0

  if ! detector="$(detect_tool)"; then
    echo "Error: unable to detect listening processes. Install lsof, ss, or netstat." >&2
    exit 1
  fi

  stop_port "backend" "$BACKEND_PORT" "$detector" || exit_code=1
  stop_port "frontend" "$FRONTEND_PORT" "$detector" || exit_code=1

  exit "$exit_code"
}

main "$@"
