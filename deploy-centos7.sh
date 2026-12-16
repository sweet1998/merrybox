#!/usr/bin/env bash
set -euo pipefail
export PATH="/usr/local/bin:$PATH"

REPO_URL="${REPO_URL:-https://github.com/sweet1998/merrybox.git}"
USE_PREBUILT="${USE_PREBUILT:-1}"
DEPLOY_BRANCH="${DEPLOY_BRANCH:-deploy-bundle}"
TARGET_BRANCH="${TARGET_BRANCH:-main}"
if [ "$USE_PREBUILT" = "1" ]; then
  TARGET_BRANCH="$DEPLOY_BRANCH"
fi
TARBALL_URL="${TARBALL_URL:-https://github.com/sweet1998/merrybox/archive/refs/heads/${TARGET_BRANCH}.tar.gz}"
APP_DIR="${APP_DIR:-/opt/merrybox}"
NODE_VERSION="v20.18.1"
NODE_TARBALL="node-${NODE_VERSION}-linux-x64-glibc-217.tar.xz"
NODE_URL="https://unofficial-builds.nodejs.org/download/release/${NODE_VERSION}/${NODE_TARBALL}"

echo ">>> [1/6] Checking system tools (git, curl, tar, xz)..."
MISSING_PKGS=()
for cmd in curl tar xz git; do
  if ! command -v "$cmd" >/dev/null 2>&1; then
    if [ "$cmd" = "xz" ] && command -v apt-get >/dev/null 2>&1; then
      MISSING_PKGS+=("xz-utils")
    else
      MISSING_PKGS+=("$cmd")
    fi
  fi
done

if [ "${#MISSING_PKGS[@]}" -gt 0 ]; then
  if command -v yum >/dev/null 2>&1; then
    if command -v curl >/dev/null 2>&1 && command -v tar >/dev/null 2>&1 && command -v xz >/dev/null 2>&1; then
      yum install -y -q "${MISSING_PKGS[@]}" >/dev/null 2>&1 || yum install -y "${MISSING_PKGS[@]}" || true
    else
      yum install -y -q "${MISSING_PKGS[@]}" >/dev/null 2>&1 || yum install -y "${MISSING_PKGS[@]}"
    fi
  elif command -v apt-get >/dev/null 2>&1; then
    apt-get update -qq && apt-get install -y -qq "${MISSING_PKGS[@]}"
  fi
fi

echo ">>> [2/6] Checking Node.js (>= 18, CentOS 7.9 glibc 2.17 compatible)..."
NEED_NODE=1
if command -v node >/dev/null 2>&1; then
  NODE_MAJOR="$(node -v | sed -E 's/^v([0-9]+).*/\1/')"
  if [ "${NODE_MAJOR:-0}" -ge 18 ]; then
    NEED_NODE=0
    echo "Found $(node -v) at $(command -v node)"
  fi
fi

if [ "$NEED_NODE" -eq 1 ]; then
  echo "Installing Node ${NODE_VERSION} (glibc-2.17 build)..."
  TMP_DIR="$(mktemp -d)"
  curl -fsSL "$NODE_URL" -o "${TMP_DIR}/${NODE_TARBALL}"
  rm -rf /usr/local/node20
  mkdir -p /usr/local/node20
  tar -xJf "${TMP_DIR}/${NODE_TARBALL}" -C /usr/local/node20 --strip-components=1
  ln -sf /usr/local/node20/bin/node /usr/local/bin/node
  ln -sf /usr/local/node20/bin/npm /usr/local/bin/npm
  ln -sf /usr/local/node20/bin/npx /usr/local/bin/npx
  rm -rf "$TMP_DIR"
  echo "Installed $(node -v)"
fi

NODE_BIN="$(command -v node)"
echo "Using Node binary: ${NODE_BIN} ($(${NODE_BIN} -v))"

echo ">>> [3/6] Syncing ${TARGET_BRANCH} into ${APP_DIR}..."
CARDS_BACKUP=""
if [ -f "${APP_DIR}/.merrybox-cards.json" ]; then
  CARDS_BACKUP="$(mktemp)"
  cp "${APP_DIR}/.merrybox-cards.json" "$CARDS_BACKUP"
fi

if command -v git >/dev/null 2>&1; then
  if [ -d "${APP_DIR}/.git" ]; then
    cd "$APP_DIR"
    git fetch origin "$TARGET_BRANCH"
    git reset --hard FETCH_HEAD
  else
    rm -rf "$APP_DIR"
    git clone --depth 1 --branch "$TARGET_BRANCH" "$REPO_URL" "$APP_DIR"
    cd "$APP_DIR"
  fi
else
  echo "git not found; downloading source tarball..."
  TMP_SRC="$(mktemp -d)"
  curl -fsSL "$TARBALL_URL" -o "${TMP_SRC}/merrybox.tar.gz"
  rm -rf "$APP_DIR"
  mkdir -p "$APP_DIR"
  tar -xzf "${TMP_SRC}/merrybox.tar.gz" -C "$APP_DIR" --strip-components=1
  rm -rf "$TMP_SRC"
  cd "$APP_DIR"
fi

if [ -n "$CARDS_BACKUP" ]; then
  mv "$CARDS_BACKUP" "${APP_DIR}/.merrybox-cards.json"
fi

if [ "$USE_PREBUILT" = "1" ]; then
  echo ">>> [4/6] Using prebuilt bundle (skipping npm ci / vite build)..."
  rm -rf "${APP_DIR}/node_modules"
  test -f "${APP_DIR}/server.mjs"
  test -f "${APP_DIR}/dist/index.html"
else
  echo ">>> [4/6] Installing dependencies and building production bundle..."
  if [ -f package-lock.json ]; then
    npm ci
  else
    npm install
  fi
  npm run build
fi

echo ">>> [5/6] Detecting available web port & configuring systemd..."
PORT=80
EXISTING_80="$(ss -tlnp 2>/dev/null | grep -E ':80\b' || netstat -tlnp 2>/dev/null | grep -E ':80\b' || true)"
if [ -n "$EXISTING_80" ] && ! echo "$EXISTING_80" | grep -Eq 'node'; then
  PORT=3080
  echo "Port 80 is occupied by another service; running MerryBox on PORT=${PORT}."
fi

cat > /etc/systemd/system/merrybox.service <<EOF
[Unit]
Description=MerryBox Christmas Studio Server
After=network.target

[Service]
Type=simple
WorkingDirectory=${APP_DIR}
Environment=NODE_ENV=production
Environment=HOST=0.0.0.0
Environment=PORT=${PORT}
ExecStart=${NODE_BIN} ${APP_DIR}/server.mjs
Restart=always
RestartSec=3

[Install]
WantedBy=multi-user.target
EOF

systemctl daemon-reload
systemctl enable merrybox >/dev/null 2>&1 || true
systemctl restart merrybox

if command -v firewall-cmd >/dev/null 2>&1 && systemctl is-active --quiet firewalld; then
  firewall-cmd --permanent --add-port="${PORT}/tcp" >/dev/null 2>&1 || true
  firewall-cmd --reload >/dev/null 2>&1 || true
fi

if command -v iptables >/dev/null 2>&1; then
  BLOCK_RULES="$(iptables -L INPUT -n 2>/dev/null | grep -E 'DROP|REJECT' || true)"
  if [ -n "$BLOCK_RULES" ]; then
    echo "Notice: iptables INPUT contains DROP/REJECT rules (ensure tcp dpt:${PORT} is allowed):"
    echo "$BLOCK_RULES"
  fi
fi

echo ">>> [6/6] Verifying live health..."
sleep 2
curl -fsS "http://127.0.0.1:${PORT}/api/cards?health=1"
echo ""
PUBLIC_IP="$(curl -fsS --max-time 3 https://api.ipify.org 2>/dev/null || echo '38.226.195.145')"

echo "============================================================"
if [ "$PORT" -eq 80 ]; then
  echo "MerryBox deployed! Visit: http://${PUBLIC_IP}"
else
  echo "MerryBox running on port ${PORT}: http://${PUBLIC_IP}:${PORT}"
  echo "To serve via Nginx on port 80, add this location block to your Nginx server{}:"
  echo "  location / { proxy_pass http://127.0.0.1:${PORT}; proxy_set_header Host \$host; }"
fi
echo "============================================================"
