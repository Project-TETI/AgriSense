#!/usr/bin/env bash
set -euo pipefail

usage() {
  cat <<'EOF'
Usage:
  sudo bash scripts/provision-vm.sh
  sudo bash scripts/provision-vm.sh --init-tls <domain> <email>
EOF
}

if [ "$(id -u)" -ne 0 ]; then
  echo "Error: run this script with sudo or as root." >&2
  exit 1
fi

ensure_swap() {
  if swapon --show=NAME --noheadings | grep -qx "/swapfile"; then
    echo "[ok] /swapfile already active"
  else
    echo "[..] Creating 2 GiB /swapfile"
    if ! fallocate -l 2G /swapfile 2>/dev/null; then
      dd if=/dev/zero of=/swapfile bs=1M count=2048 status=none
    fi
    chmod 600 /swapfile
    mkswap /swapfile >/dev/null
    swapon /swapfile
    echo "[ok] Activated 2 GiB /swapfile"
  fi

  if ! grep -q '^/swapfile ' /etc/fstab; then
    echo '/swapfile none swap sw 0 0' >> /etc/fstab
  fi

  echo 'vm.swappiness=10' > /etc/sysctl.d/99-agrisense-swap.conf
  sysctl --system >/dev/null
}

ensure_directories() {
  mkdir -p /mnt/agrisense-data/postgres /var/www/certbot
  chmod 700 /mnt/agrisense-data/postgres

  if ! mountpoint -q /mnt/agrisense-data; then
    echo "[warn] /mnt/agrisense-data is not a separate mounted disk yet; attach and mount the Azure Managed Disk before production use." >&2
  else
    echo "[ok] /mnt/agrisense-data mountpoint verified"
  fi
}

ensure_packages_and_docker() {
  export DEBIAN_FRONTEND=noninteractive
  apt-get update -qq
  apt-get install -y -qq ca-certificates curl gnupg certbot ufw python3 >/dev/null

  if ! command -v docker >/dev/null 2>&1; then
    echo "[..] Installing Docker Engine and Compose plugin"
    install -m 0755 -d /etc/apt/keyrings
    curl -fsSL https://download.docker.com/linux/ubuntu/gpg -o /etc/apt/keyrings/docker.asc
    chmod a+r /etc/apt/keyrings/docker.asc

    # shellcheck source=/dev/null
    . /etc/os-release
    printf 'deb [arch=%s signed-by=/etc/apt/keyrings/docker.asc] https://download.docker.com/linux/ubuntu %s stable\n' \
      "$(dpkg --print-architecture)" "${VERSION_CODENAME}" > /etc/apt/sources.list.d/docker.list

    apt-get update -qq
    apt-get install -y -qq docker-ce docker-ce-cli containerd.io docker-buildx-plugin docker-compose-plugin >/dev/null
    systemctl enable --now docker
  fi

  if [ -n "${SUDO_USER:-}" ] && [ "${SUDO_USER}" != "root" ]; then
    usermod -aG docker "${SUDO_USER}"
  fi
  echo "[ok] Docker $(docker --version | awk '{print $3}') and Certbot ready"
}

configure_firewall() {
  ufw allow OpenSSH >/dev/null
  ufw allow 80/tcp >/dev/null
  ufw allow 443/tcp >/dev/null
  ufw --force enable >/dev/null
  echo "[ok] UFW enabled (allowed: 22/tcp, 80/tcp, 443/tcp)"
}

init_tls() {
  local domain="$1"
  local email="$2"
  local temp_http_pid=""

  mkdir -p /var/www/certbot/.well-known/acme-challenge

  # Serve /var/www/certbot temporarily when NGINX is not listening on :80 yet so Certbot stores webroot config natively.
  if ! ss -tln | awk '{print $4}' | grep -Eq '(^|:)80$'; then
    python3 -m http.server 80 --directory /var/www/certbot >/dev/null 2>&1 &
    temp_http_pid="$!"
    trap 'if [ -n "${temp_http_pid:-}" ]; then kill "${temp_http_pid}" 2>/dev/null || true; fi' EXIT
    sleep 1
  fi

  certbot certonly --webroot \
    -w /var/www/certbot \
    --non-interactive \
    --agree-tos \
    --keep-until-expiring \
    -m "${email}" \
    -d "${domain}"

  if [ -n "${temp_http_pid}" ]; then
    kill "${temp_http_pid}" 2>/dev/null || true
    wait "${temp_http_pid}" 2>/dev/null || true
    trap - EXIT
  fi

  mkdir -p /etc/letsencrypt/renewal-hooks/deploy
  cat > /etc/letsencrypt/renewal-hooks/deploy/reload-agrisense-nginx.sh <<'HOOK'
#!/usr/bin/env bash
set -euo pipefail
if docker ps --format '{{.Names}}' | grep -qx 'agrisense-nginx-1'; then
  docker exec agrisense-nginx-1 nginx -s reload
fi
HOOK
  chmod 755 /etc/letsencrypt/renewal-hooks/deploy/reload-agrisense-nginx.sh
  systemctl enable --now certbot.timer >/dev/null 2>&1 || true
  echo "[ok] TLS certificate ready for ${domain} with automatic NGINX reload hook"
}

if [ "${1:-}" = "--help" ] || [ "${1:-}" = "-h" ]; then
  usage
  exit 0
fi

if [ "${1:-}" = "--init-tls" ]; then
  if [ "$#" -ne 3 ]; then
    usage >&2
    exit 1
  fi
  ensure_directories
  init_tls "$2" "$3"
  exit 0
fi

if [ "$#" -ne 0 ]; then
  usage >&2
  exit 1
fi

ensure_swap
ensure_directories
ensure_packages_and_docker
configure_firewall
echo "[done] Host provisioning finished. Next: configure .env.prod, run '--init-tls <domain> <email>', then './scripts/deploy.sh up <tag>'."
