#!/usr/bin/env bash
# คอมไพล์ Cataclysm: Dark Days Ahead (TTY/ncurses) จากซอร์ส บน Linux ที่ไม่มี dev package
# ทดสอบแล้วบน Debian 12 / g++ 12 / 2 คอร์ (ไม่มี root, ไม่มี apt)
#
# สิ่งที่สคริปต์ทำ:
#   1) ดึง ncurses + zlib จาก GitHub มาคอมไพล์เองแบบ static (ไม่ต้องมี libncurses-dev)
#   2) ดึงซอร์ส CDDA แบบ sparse (ไม่เอา gfx กว่า 12 GB)
#   3) คอมไพล์เฉพาะ target `cataclysm` (ตัวเกมเทอร์มินัล)
#
# ใช้:  bash tools/build_cdda_linux.sh [จำนวนงาน]   # ค่าเริ่มต้น 2
set -euo pipefail

JOBS="${1:-2}"
WORK="${WORK:-/tmp/wz}"
PREFIX="$WORK/prefix"

mkdir -p "$WORK" "$PREFIX"

# ---------------------------------------------------------------- 1) ncurses
if [ ! -f "$PREFIX/lib/libncursesw.a" ]; then
  echo "==> building ncurses (static, wide-char)"
  mkdir -p "$WORK/ncur" && cd "$WORK/ncur"
  curl -sSL -o nc.tar.gz "https://codeload.github.com/ThomasDickey/ncurses-snapshots/tar.gz/refs/heads/master"
  tar xzf nc.tar.gz
  cd ncurses-snapshots-master
  ./configure --prefix="$PREFIX" --without-shared --with-normal --enable-widec \
              --without-debug --without-manpages --without-tests --without-ada >/dev/null
  make -j"$JOBS" >/dev/null
  make install >/dev/null
fi

# ---------------------------------------------------------------- 2) zlib
if [ ! -f "$PREFIX/lib/libz.a" ]; then
  echo "==> building zlib (static)"
  mkdir -p "$WORK/zlib" && cd "$WORK/zlib"
  curl -sSL -o z.tar.gz "https://codeload.github.com/madler/zlib/tar.gz/refs/heads/develop"
  tar xzf z.tar.gz
  cd zlib-develop
  ./configure --prefix="$PREFIX" --static >/dev/null
  make -j"$JOBS" >/dev/null && make install >/dev/null
fi

# ------------------------------------------- pkg-config shim (เครื่องนี้ไม่มี)
mkdir -p "$WORK/shim"
cat > "$WORK/shim/pkg-config" <<EOF
#!/bin/sh
case "\$*" in
  *--cflags*ncursesw*) echo "-I$PREFIX/include/ncursesw";;
  *--libs*ncursesw*)   echo "-L$PREFIX/lib -lncursesw";;
  *--modversion*ncursesw*) echo "6.5";;
  *) exit 1;;
esac
EOF
chmod +x "$WORK/shim/pkg-config"

# ---------------------------------------------------------------- 3) CDDA
cd "$WORK"
if [ ! -d cdda/src ]; then
  echo "==> cloning Cataclysm-DDA (sparse)"
  git clone --depth 1 --filter=blob:none --sparse https://github.com/CleverRaven/Cataclysm-DDA.git cdda
  cd cdda
  git sparse-checkout set src data doc tools build-scripts pch
else
  cd cdda
fi

# ---- workaround: gcc 12 ICE (nothrow_spec_p / NSDMI) ที่ src/debug_console.cpp:234
if grep -q 'std::function<std::string( const Row & )> text = {};' src/debug_console.cpp 2>/dev/null; then
  echo "==> patching gcc12 ICE workaround in src/debug_console.cpp"
  sed -i 's|std::function<std::string( const Row & )> text = {};|std::function<std::string( const Row \& )> text; // gcc12 ICE workaround|' src/debug_console.cpp
fi

echo "==> compiling (jobs=$JOBS) — ใช้เวลาประมาณ 1 ชั่วโมงบน 2 คอร์"
export PATH="$WORK/shim:$PATH"
export CPATH="$PREFIX/include"
export LIBRARY_PATH="$PREFIX/lib"
make -j"$JOBS" TILES=0 LOCALIZE=0 BACKTRACE=0 SOUND=0 ASTYLE=0 LINTJSON=0 \
     OPTLEVEL=-O1 DEBUGSYMS= WARNINGS= cataclysm

echo
echo "เสร็จแล้ว: $(pwd)/cataclysm"

# ------------------------------------------- 4) ประกอบโฟลเดอร์เล่นเกม
GAME="${GAME:-$WORK/game}"
mkdir -p "$GAME"
cp -f cataclysm "$GAME/"
if [ ! -d "$GAME/data" ]; then cp -r data "$GAME/"; fi
echo "โฟลเดอร์เล่นเกม: $GAME  (รันด้วย ./cataclysm)"
