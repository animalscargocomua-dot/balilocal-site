#!/usr/bin/env bash
# One-command install of the BaliLocal Telegram userbot on Ubuntu/Debian:
#   curl -fsSL https://raw.githubusercontent.com/animalscargocomua-dot/balilocal-site/main/userbot/install.sh | sudo bash
set -euo pipefail
REF="${REF:-main}"
RAW="https://raw.githubusercontent.com/animalscargocomua-dot/balilocal-site/$REF/userbot"
DIR=/opt/balilocal-userbot
[ "$(id -u)" = 0 ] || { echo "Запустите через sudo"; exit 1; }

echo "== Ставлю Python"
if command -v apt-get >/dev/null; then apt-get update -qq && apt-get install -y -qq python3 python3-venv curl >/dev/null; fi
mkdir -p "$DIR" && chmod 700 "$DIR" && cd "$DIR"
for f in bot.py texts.py requirements.txt; do curl -fsSL "$RAW/$f" -o "$f"; done
[ -d venv ] || python3 -m venv venv
venv/bin/pip install -q --upgrade pip >/dev/null && venv/bin/pip install -q -r requirements.txt

if [ ! -f .env ]; then
  echo "== Данные с my.telegram.org (API development tools)"
  [ -n "${API_ID:-}" ] || read -rp "api_id: " API_ID </dev/tty
  [ -n "${API_HASH:-}" ] || read -rp "api_hash: " API_HASH </dev/tty
  LEADS="${LEADS_TO:-}"
  [ -n "$LEADS" ] || read -rp "Куда слать заявки (Enter = Избранное, или @username партнёра): " LEADS </dev/tty
  cat > .env <<ENV
API_ID=$API_ID
API_HASH=$API_HASH
PHONE=+6287768992943
LEADS_TO=${LEADS:-me}
REVIEW_URL=
HOLIDAYS=
ENV
  chmod 600 .env
fi

if [ ! -f account.session ]; then
  echo "== Вход в Telegram: введите код, который придёт в Telegram (и пароль, если включена двухэтапная защита)"
  ( set -a; . ./.env; set +a; venv/bin/python bot.py login </dev/tty )
  chmod 600 account.session
fi

cat > /etc/systemd/system/balilocal-userbot.service <<UNIT
[Unit]
Description=BaliLocal Telegram userbot
After=network-online.target
Wants=network-online.target

[Service]
WorkingDirectory=$DIR
EnvironmentFile=$DIR/.env
ExecStart=$DIR/venv/bin/python $DIR/bot.py
Restart=always
RestartSec=30

[Install]
WantedBy=multi-user.target
UNIT
systemctl daemon-reload
systemctl enable --now balilocal-userbot
sleep 5
systemctl --no-pager --lines=5 status balilocal-userbot || true
echo
echo "Готово. Бот работает и сам запустится после перезагрузки сервера."
echo "Логи: journalctl -u balilocal-userbot -f     Обновить: эта же команда ещё раз"
