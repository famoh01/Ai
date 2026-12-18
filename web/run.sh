#!/usr/bin/env bash
# รันหน้าเว็บเทอร์มินัลสำหรับ Cataclysm: DDA
# ต้องมี: ตัวเกมที่ /tmp/wz/game/cataclysm (ดู tools/build_cdda_linux.sh)
#        python3 + websockets
set -euo pipefail
cd "$(dirname "$0")/.."

GAME_DIR="${GAME_DIR:-/tmp/wz/game}"
GAME_BIN="${GAME_BIN:-$GAME_DIR/cataclysm}"
PORT="${PORT:-8080}"
PY="${PY:-/tmp/wz/venv/bin/python}"

if [ ! -x "$GAME_BIN" ]; then
  echo "ยังไม่พบตัวเกม: $GAME_BIN"
  echo "คอมไพล์ก่อนด้วย:  bash tools/build_cdda_linux.sh 2"
  exit 1
fi
if [ ! -x "$PY" ]; then PY=python3; fi

exec "$PY" web/server.py
