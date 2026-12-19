#!/usr/bin/env bash
# Install / update the BaliLocal AI assistant (Telegram + WhatsApp) on Ubuntu/Debian.
#   curl -fsSL https://raw.githubusercontent.com/animalscargocomua-dot/balilocal-site/main/assistant/install.sh | sudo bash
# Optional env: REF (git branch), GROQ_API_KEY or ANTHROPIC_API_KEY, TG_API_ID, TG_API_HASH, LEADS_TO, SKIP_LOGIN=1
set -euo pipefail
REF="${REF:-main}"
RAW="https://raw.githubusercontent.com/animalscargocomua-dot/balilocal-site/$REF/assistant"
DIR=/opt/balilocal-assistant
[ "$(id -u)" = 0 ] || { echo "Запустите через sudo"; exit 1; }

if ! command -v node >/dev/null || [ "$(node -p 'process.versions.node.split(".")[0]')" -lt 20 ]; then
  echo "== Ставлю Node.js 22"
  curl -fsSL https://deb.nodesource.com/setup_22.x | bash - >/dev/null
  apt-get install -y -qq nodejs >/dev/null
fi
if [ "$(swapon --show | wc -l)" = 0 ] && [ ! -f /swapfile ]; then
  echo "== Добавляю 1 ГБ подкачки (на сервере её нет)"
  fallocate -l 1G /swapfile && chmod 600 /swapfile && mkswap /swapfile >/dev/null && swapon /swapfile
  grep -q '^/swapfile' /etc/fstab || echo '/swapfile none swap sw 0 0' >> /etc/fstab
fi

mkdir -p "$DIR/src" && chmod 700 "$DIR" && cd "$DIR"
for f in package.json src/index.js src/login.js src/core.js src/brain.js src/store.js src/telegram.js src/whatsapp.js; do
  curl -fsSL "$RAW/$f" -o "$f"
done
[ -f knowledge.md ] || curl -fsSL "$RAW/knowledge.md" -o knowledge.md   # your edits on the server are kept
echo "== Ставлю зависимости"
npm install --omit=dev --no-audit --no-fund --loglevel=error

if [ ! -f .env ]; then
  if [ -z "${GROQ_API_KEY:-}" ] && [ -z "${ANTHROPIC_API_KEY:-}" ]; then
    read -rp "Ключ Groq (gsk_..., console.groq.com) или Enter, чтобы ввести ключ Claude: " GROQ_API_KEY </dev/tty
    [ -n "$GROQ_API_KEY" ] || read -rp "Ключ Claude API (sk-ant-...): " ANTHROPIC_API_KEY </dev/tty
  fi
  [ -n "${TG_API_ID:-}" ] || read -rp "Telegram api_id: " TG_API_ID </dev/tty
  [ -n "${TG_API_HASH:-}" ] || read -rp "Telegram api_hash: " TG_API_HASH </dev/tty
  cat > .env <<ENV
GROQ_API_KEY=${GROQ_API_KEY:-}
ANTHROPIC_API_KEY=${ANTHROPIC_API_KEY:-}
TG_API_ID=$TG_API_ID
TG_API_HASH=$TG_API_HASH
PHONE=+6287768992943
TELEGRAM=1
WHATSAPP=1
LEADS_TO=${LEADS_TO:-me}
REVIEW_URL=
HOLIDAYS=
ENV
  chmod 600 .env
fi

if [ "${SKIP_LOGIN:-0}" != 1 ] && { [ ! -f data/tg.session ] || [ ! -f data/wa-auth/creds.json ]; }; then
  echo "== Вход: код из Telegram, потом QR или код для WhatsApp"
  set -a; . ./.env; set +a
  [ -f data/tg.session ] && ONLY=wa || ONLY=""
  [ -f data/wa-auth/creds.json ] && ONLY=tg
  node src/login.js $ONLY </dev/tty
fi

cat > /etc/systemd/system/balilocal-assistant.service <<UNIT
[Unit]
Description=BaliLocal AI assistant (Telegram + WhatsApp)
After=network-online.target
Wants=network-online.target

[Service]
WorkingDirectory=$DIR
EnvironmentFile=$DIR/.env
ExecStart=/usr/bin/node $DIR/src/index.js
Restart=always
RestartSec=20
MemoryMax=400M

[Install]
WantedBy=multi-user.target
UNIT
systemctl daemon-reload
systemctl enable balilocal-assistant >/dev/null
systemctl restart balilocal-assistant
sleep 8
journalctl -u balilocal-assistant -n 8 --no-pager || true
echo
echo "Готово. Логи: journalctl -u balilocal-assistant -f"
