#!/usr/bin/env bash
set -euo pipefail

ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
COMPOSE_FILE="${COMPOSE_FILE:-${ROOT_DIR}/docker-compose.prod.yml}"
ENV_FILE="${ENV_FILE:-${ROOT_DIR}/.env.prod}"
SERVICES=(postgres ml backend frontend nginx)

usage() {
  cat <<'EOF'
Usage:
  ./scripts/monitor.sh status
  ./scripts/monitor.sh smoke [base_url]
  ./scripts/monitor.sh logs [service|--errors] [since]
  ./scripts/monitor.sh check
  sudo ./scripts/monitor.sh install-cron
EOF
}

get_env_val() {
  local key="$1"
  if [ ! -f "${ENV_FILE}" ]; then
    return 0
  fi
  local raw
  raw="$(grep -E "^${key}=" "${ENV_FILE}" | tail -n 1 | cut -d= -f2- || true)"
  raw="${raw%\"}"
  raw="${raw#\"}"
  raw="${raw%\'}"
  raw="${raw#\'}"
  printf '%s' "${raw}"
}

compose() {
  if [ -f "${ENV_FILE}" ]; then
    docker compose -f "${COMPOSE_FILE}" --env-file "${ENV_FILE}" "$@"
  else
    docker compose -f "${COMPOSE_FILE}" "$@"
  fi
}

send_alert() {
  local message="$1"
  logger -t agrisense-monitor "${message}" 2>/dev/null || true
  printf '[ALERT] %s\n' "${message}" >&2

  local webhook
  webhook="$(get_env_val ALERT_WEBHOOK_URL)"
  if [ -n "${webhook}" ]; then
    local escaped
    escaped="$(printf '%s' "${message}" | sed 's/\\/\\\\/g; s/"/\\"/g; s/$/\\n/' | tr -d '\n')"
    escaped="${escaped%\\n}"
    curl -fsS -m 10 -H "Content-Type: application/json" \
      -d "{\"content\":\"${escaped}\",\"text\":\"${escaped}\"}" \
      "${webhook}" >/dev/null 2>&1 || true
  fi
}

check_containers_healthy() {
  local missing=()
  local cid state
  for svc in "${SERVICES[@]}"; do
    cid="$(compose ps -q "${svc}" 2>/dev/null || true)"
    if [ -z "${cid}" ]; then
      missing+=("${svc}:stopped")
      continue
    fi
    state="$(docker inspect --format '{{.State.Status}}:{{if .State.Health}}{{.State.Health.Status}}{{else}}none{{end}}' "${cid}")"
    if [ "${state}" != "running:healthy" ]; then
      missing+=("${svc}:${state}")
    fi
  done

  if [ "${#missing[@]}" -gt 0 ]; then
    printf 'Unhealthy services: %s' "${missing[*]}"
    return 1
  fi
  return 0
}

curl_app() {
  local url="$1"
  local domain="$2"
  # Resolve domain to 127.0.0.1 when testing from inside the Azure VM so Azure SDN hairpin NAT is bypassed while keeping TLS SNI validation.
  if [ -n "${domain}" ] && [[ "${url}" == "https://${domain}"* ]]; then
    curl -fsS --max-time 10 --resolve "${domain}:443:127.0.0.1" "${url}"
  else
    curl -fsS --max-time 10 "${url}"
  fi
}

cmd_status() {
  echo "=== Host Uptime & CPU Load ==="
  uptime
  echo
  echo "=== Memory & Swap (MiB) ==="
  free -m
  echo
  echo "=== Disk Usage ==="
  if [ -d /mnt/agrisense-data ]; then
    df -h / /mnt/agrisense-data | awk '!seen[$0]++'
  else
    df -h /
  fi
  echo
  echo "=== Compose Services ==="
  compose ps
  echo
  echo "=== Container Resource Snapshot ==="
  local cids
  mapfile -t cids < <(compose ps -q)
  if [ "${#cids[@]}" -gt 0 ]; then
    docker stats --no-stream "${cids[@]}"
  else
    echo "No running containers for ${COMPOSE_FILE}."
  fi
}

cmd_smoke() {
  local custom_url="${1:-}"
  local domain base_url

  domain="$(get_env_val DOMAIN)"
  if [ -n "${custom_url}" ]; then
    base_url="${custom_url%/}"
  elif [ -n "${domain}" ]; then
    base_url="https://${domain}"
  else
    base_url="http://127.0.0.1"
  fi

  local health_msg
  if ! health_msg="$(check_containers_healthy)"; then
    echo "[fail] ${health_msg}" >&2
    exit 1
  fi
  echo "[ok] All 5 containers running and healthy"

  for internal_pair in "frontend:3000" "backend:8080" "ml:8000" "postgres:5432"; do
    local svc="${internal_pair%%:*}"
    local port="${internal_pair##*:}"
    local published_port
    published_port="$(compose port "${svc}" "${port}" 2>/dev/null | tr -d '\r' || true)"
    if printf '%s\n' "${published_port}" | grep -Eq '^([0-9]+\.[0-9]+\.[0-9]+\.[0-9]+|\[?::\]?):[1-9][0-9]*$'; then
      echo "[fail] Internal port ${internal_pair} is exposed on the host (${published_port})" >&2
      exit 1
    fi
  done
  echo "[ok] Internal ports (3000, 8080, 8000, 5432) isolated from host"

  compose exec -T ml python -c "import urllib.request; urllib.request.urlopen('http://127.0.0.1:8000/api/v1/ml/health', timeout=5)" >/dev/null
  echo "[ok] Internal ML health endpoint reachable"

  compose exec -T nginx wget -qO- http://127.0.0.1/nginx-health >/dev/null
  echo "[ok] NGINX internal health endpoint reachable"

  if [[ "${base_url}" == https://* ]] && [ -z "${custom_url}" ] && [ -n "${domain}" ]; then
    local http_code
    http_code="$(curl -sS -o /dev/null -w '%{http_code}' --max-time 5 -H "Host: ${domain}" http://127.0.0.1/)"
    if [ "${http_code}" != "301" ]; then
      echo "[fail] Expected HTTP->HTTPS 301 redirect on :80, got ${http_code}" >&2
      exit 1
    fi
    echo "[ok] HTTP :80 redirects to HTTPS (301)"
  fi

  curl_app "${base_url}/" "${domain}" | grep -qi "<html"
  echo "[ok] Frontend SSR (${base_url}/) returned HTML"

  curl_app "${base_url}/api/v1/health" "${domain}" >/dev/null
  echo "[ok] Backend & DB health (${base_url}/api/v1/health) returned 200"

  curl_app "${base_url}/api/v1/plants" "${domain}" | grep -q '\['
  echo "[ok] Seeded catalog (${base_url}/api/v1/plants) returned JSON array"
}

cmd_logs() {
  local target="${1:-}"
  local since="${2:-15m}"

  if [ "${target}" = "--errors" ]; then
    echo "=== Filtered Stack Errors (last ${since}) ==="
    compose logs --no-color --since "${since}" \
      | grep -Ei '(\b5[0-9]{2}\b|panic:|fatal|traceback|typeerror:|referenceerror:|error:|unhandled)' \
      || echo "No matching errors in the last ${since}."
  elif [ -n "${target}" ]; then
    compose logs --tail=100 -f "${target}"
  else
    compose logs --tail=80
  fi
}

disk_usage_pct() {
  local path="$1"
  df -P "${path}" | awk 'NR==2 {gsub(/%/, "", $5); print $5}'
}

cmd_check() {
  local warn_pct
  warn_pct="$(get_env_val DISK_WARN_PCT)"
  warn_pct="${warn_pct:-80}"

  local failures=()

  local root_pct
  root_pct="$(disk_usage_pct /)"
  if [ "${root_pct}" -ge "${warn_pct}" ]; then
    failures+=("OS disk / at ${root_pct}% (threshold ${warn_pct}%)")
  fi

  if [ -d /mnt/agrisense-data ]; then
    local data_pct
    data_pct="$(disk_usage_pct /mnt/agrisense-data)"
    if [ "${data_pct}" -ge "${warn_pct}" ]; then
      failures+=("Data disk /mnt/agrisense-data at ${data_pct}% (threshold ${warn_pct}%)")
    fi
  fi

  local health_msg
  if ! health_msg="$(check_containers_healthy)"; then
    failures+=("${health_msg}")
  fi

  local domain base_url
  domain="$(get_env_val DOMAIN)"
  if [ -n "${domain}" ]; then
    base_url="https://${domain}"
  else
    base_url="http://127.0.0.1"
  fi

  if ! curl_app "${base_url}/api/v1/health" "${domain}" >/dev/null 2>&1; then
    failures+=("Endpoint ${base_url}/api/v1/health unreachable")
  fi

  if ! curl_app "${base_url}/" "${domain}" >/dev/null 2>&1; then
    failures+=("Frontend SSR ${base_url}/ unreachable")
  fi

  if [ "${#failures[@]}" -gt 0 ]; then
    local joined
    joined="$(printf '%s; ' "${failures[@]}")"
    send_alert "AgriSense host $(hostname): ${joined%; }"
    exit 1
  fi

  echo "[ok] Stack check passed (root disk: ${root_pct}%)"
}

cmd_install_cron() {
  if [ "$(id -u)" -ne 0 ]; then
    echo "Error: run 'sudo ./scripts/monitor.sh install-cron' as root." >&2
    exit 1
  fi
  cat > /etc/cron.d/agrisense-monitor <<EOF
SHELL=/bin/bash
PATH=/usr/local/sbin:/usr/local/bin:/usr/sbin:/usr/bin:/sbin:/bin
*/5 * * * * root COMPOSE_FILE=${COMPOSE_FILE} ENV_FILE=${ENV_FILE} ${ROOT_DIR}/scripts/monitor.sh check >/dev/null
EOF
  chmod 644 /etc/cron.d/agrisense-monitor
  echo "[ok] Installed /etc/cron.d/agrisense-monitor (every 5 minutes)"
}

subcmd="${1:-}"
shift || true

case "${subcmd}" in
  status) cmd_status "$@" ;;
  smoke) cmd_smoke "$@" ;;
  logs) cmd_logs "$@" ;;
  check) cmd_check "$@" ;;
  install-cron) cmd_install_cron "$@" ;;
  -h|--help|"") usage; [ -n "${subcmd}" ] && exit 0 || exit 1 ;;
  *) echo "Unknown command: ${subcmd}" >&2; usage >&2; exit 1 ;;
esac
