#!/usr/bin/env bash
set -euo pipefail

ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
COMPOSE_FILE="${COMPOSE_FILE:-${ROOT_DIR}/docker-compose.prod.yml}"
ENV_FILE="${ENV_FILE:-${ROOT_DIR}/.env.prod}"
PREV_TAG_FILE="${ROOT_DIR}/.previous_image_tag"

usage() {
  cat <<'EOF'
Usage:
  ./scripts/deploy.sh up [image_tag] [--auto-rollback]
  ./scripts/deploy.sh rollback [target_tag]
  ./scripts/deploy.sh restart [service]
EOF
}

require_env_file() {
  if [ ! -f "${ENV_FILE}" ]; then
    echo "Error: ${ENV_FILE} not found. Copy .env.prod.example to .env.prod and fill required secrets." >&2
    exit 1
  fi
}

# Parse KEY=VALUE directly instead of sourcing so unquoted '&' in SAS URLs is never interpreted by bash.
get_env_val() {
  local key="$1"
  local raw
  raw="$(grep -E "^${key}=" "${ENV_FILE}" | tail -n 1 | cut -d= -f2- || true)"
  raw="${raw%\"}"
  raw="${raw#\"}"
  raw="${raw%\'}"
  raw="${raw#\'}"
  printf '%s' "${raw}"
}

set_env_val() {
  local key="$1"
  local val="$2"
  local tmp
  tmp="$(mktemp "${ENV_FILE}.tmp.XXXXXX")"
  awk -v k="${key}" -v v="${val}" '
    BEGIN { updated = 0 }
    index($0, k "=") == 1 { print k "=" v; updated = 1; next }
    { print }
    END { if (!updated) print k "=" v }
  ' "${ENV_FILE}" > "${tmp}"
  chmod 600 "${tmp}"
  mv "${tmp}" "${ENV_FILE}"
}

compose() {
  docker compose -f "${COMPOSE_FILE}" --env-file "${ENV_FILE}" "$@"
}

maybe_login_ghcr() {
  local user token
  user="$(get_env_val GHCR_USERNAME)"
  token="$(get_env_val GHCR_READ_TOKEN)"
  if [ -n "${user}" ] && [ -n "${token}" ]; then
    printf '%s' "${token}" | docker login ghcr.io -u "${user}" --password-stdin >/dev/null
  fi
}

cmd_up() {
  local new_tag=""
  local auto_rollback="false"

  for arg in "$@"; do
    case "${arg}" in
      --auto-rollback) auto_rollback="true" ;;
      -*) echo "Unknown option: ${arg}" >&2; usage >&2; exit 1 ;;
      *)
        if [ -z "${new_tag}" ]; then
          new_tag="${arg}"
        else
          echo "Unexpected argument: ${arg}" >&2
          usage >&2
          exit 1
        fi
        ;;
    esac
  done

  require_env_file
  chmod 600 "${ENV_FILE}" 2>/dev/null || true
  maybe_login_ghcr

  local current_tag
  current_tag="$(get_env_val IMAGE_TAG)"
  if [ -n "${new_tag}" ] && [ "${new_tag}" != "${current_tag}" ]; then
    if [ -n "${current_tag}" ]; then
      printf '%s\n' "${current_tag}" > "${PREV_TAG_FILE}"
    fi
    set_env_val IMAGE_TAG "${new_tag}"
  fi

  local active_tag
  active_tag="$(get_env_val IMAGE_TAG)"
  echo "[deploy] Pulling images for tag: ${active_tag}"
  compose pull

  echo "[deploy] Running migrations, catalog sync, and starting services"
  compose up -d --wait --remove-orphans

  echo "[deploy] Running post-deploy smoke test"
  if ! COMPOSE_FILE="${COMPOSE_FILE}" ENV_FILE="${ENV_FILE}" "${ROOT_DIR}/scripts/monitor.sh" smoke; then
    echo "[error] Smoke test failed for tag ${active_tag}." >&2
    if [ "${auto_rollback}" = "true" ] && [ -s "${PREV_TAG_FILE}" ]; then
      echo "[deploy] Triggering automatic rollback" >&2
      cmd_rollback
      exit 1
    fi
    echo "Run './scripts/deploy.sh rollback' to revert to the previous image tag." >&2
    exit 1
  fi

  docker image prune -f >/dev/null 2>&1 || true
  echo "[ok] Deployment healthy on tag: ${active_tag}"
}

cmd_rollback() {
  local target_tag="${1:-}"
  require_env_file
  maybe_login_ghcr

  if [ -z "${target_tag}" ]; then
    if [ ! -s "${PREV_TAG_FILE}" ]; then
      echo "Error: no previous tag recorded in ${PREV_TAG_FILE}; pass a target tag explicitly." >&2
      exit 1
    fi
    target_tag="$(head -n 1 "${PREV_TAG_FILE}" | tr -d '[:space:]')"
  fi

  echo "[rollback] Reverting IMAGE_TAG to ${target_tag}"
  set_env_val IMAGE_TAG "${target_tag}"
  compose pull
  compose up -d --wait --remove-orphans

  COMPOSE_FILE="${COMPOSE_FILE}" ENV_FILE="${ENV_FILE}" "${ROOT_DIR}/scripts/monitor.sh" smoke
  echo "[ok] Rollback verified on tag: ${target_tag}"
}

cmd_restart() {
  local svc="${1:-}"
  require_env_file
  if [ -n "${svc}" ]; then
    echo "[restart] Restarting service: ${svc}"
    compose restart "${svc}"
  else
    echo "[restart] Restarting all services"
    compose restart
  fi
  compose up -d --wait
  echo "[ok] Services healthy"
}

subcmd="${1:-}"
shift || true

case "${subcmd}" in
  up) cmd_up "$@" ;;
  rollback) cmd_rollback "$@" ;;
  restart) cmd_restart "$@" ;;
  -h|--help|"") usage; [ -n "${subcmd}" ] && exit 0 || exit 1 ;;
  *) echo "Unknown command: ${subcmd}" >&2; usage >&2; exit 1 ;;
esac
