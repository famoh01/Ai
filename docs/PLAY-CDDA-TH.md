# เล่น **Cataclysm: Dark Days Ahead** ที่คอมไพล์จากซอร์ส (ผ่านเบราว์เซอร์)

เกมเอาชีวิตรอด/zombie แบบ turn-based ที่เปิดซอร์สจริง — คอมไพล์จากซอร์สในเครื่อง sandbox นี้
แล้วเสิร์ฟเป็นหน้าเว็บเทอร์มินัล (xterm.js + PTY) จึงเล่นได้บน PC ทุกเครื่องผ่านเบราว์เซอร์ ไม่ต้องติดตั้งอะไร

## วิธีเล่น

1. เปิด **live preview** ของโปรเซส `Cataclysm DDA` (พอร์ต 8080) — จะเห็นหน้าจอเกม
2. คลิกที่หน้าจอหนึ่งครั้ง (ให้คีย์บอร์ดเข้าที่ terminal) แล้วพิมพ์ได้เลย
3. สร้างโลก/ตัวละคร: เลือก **New Game → New World** (หรือ preset ที่มีให้) แล้วกด `y` ยืนยัน

### ปุ่มที่ต้องรู้ (สรุปสั้น)

| ปุ่ม | ทำอะไร |
|---|---|
| `?` | ดูคีย์ทั้งหมดในเกม (สำคัญมาก) |
| `Enter`/`Esc` | เข้าเมนู / ออกเมนู |
| ลูกศร หรือ `hjkl` | เดิน/เลื่อนเคอร์เซอร์ |
| `,` หรือ `g` | หยิบของ |
| `i` | กระเป๋า, `e` | กิน/ดื่ม, `a` | ใช้ไอเทม |
| `w` | เลือกอาวุธ, `f` | ยิง, `F` | ยิงโหมดเล็ง |
| `s` | รอ/นอนตามเวลา, `Tab` | เปิด/ปิดหน้าต่างข้อมูล |
| `Shift+Q` แล้ว `y` | ออกจากเกม |

> เกมนี้เป็น **turn-based** — ศัตรูไม่ขยับจนกว่าคุณจะกดอะไร ไม่ต้องกังวลเรื่องรีบ

## ข้อมูลเบื้องหลังการคอมไพล์

| รายการ | ค่า |
|---|---|
| ซอร์ส | `CleverRaven/Cataclysm-DDA` (branch master, เวอร์ชันในซอร์ส = 0.J) |
| คอมไพเลอร์ | g++ 12.2.0, `-O1 -std=c++17`, 2 คอร์ |
| ncurses | คอมไพล์เองจากซอร์ส (`ThomasDickey/ncurses-snapshots`) แบบ **static wide-char** เพราะเครื่องไม่มี `libncurses-dev` |
| zlib | คอมไพล์เองจากซอร์ส (`madler/zlib`) แบบ static |
| target | `make TILES=0 LOCALIZE=0 SOUND=0 BACKTRACE=0` → ไบนารี `cataclysm` (TTY) |
| ส่วนที่เอาไว้เล่น | `cataclysm` + โฟลเดอร์ `data/` (120 MB ของ JSON เกม) |

### workaround ที่ต้องใช้จริงตอนคอมไพล์

1. **gcc 12 ทำ internal compiler error** ที่ `src/debug_console.cpp:234` (`std::function ... = {}` ใน template struct)
   → แก้เป็น default-init ธรรมดา (สคริปต์ `tools/build_cdda_linux.sh` แปะ patch นี้ให้อัตโนมัติ)
2. **ต้องมี `gfx/<ชื่อ>/tileset.txt` อย่างน้อย 1 ชุด** ไม่งั้นเกมจะ `cata_assert(!result.empty())` แล้ว crash
   (build แบบ TILES=0 ไม่ได้โหลดรูป แต่ยังต้องมีรายการ tileset ให้ตัวเลือก) — ใช้ไฟล์ 2 บรรทัด:
   ```
   NAME: ASCII
   VIEW: ASCII
   ```
3. **ncurses แบบ static ของเราไม่มี terminfo ในตัว** → ต้องตั้ง `TERMINFO_DIRS=/usr/lib/terminfo:/lib/terminfo:/usr/share/terminfo`

### เวลาโหลด

เกมโหลด JSON ทั้งหมดตอนเริ่ม (~40 วินาทีบน 2 คอร์) — หน้าเว็บจะแสดง overlay "กำลังโหลดข้อมูลเกม…" จนกว่าภาพแรกจะขึ้น

สคริปต์ที่ใช้ซ้ำได้: [`tools/build_cdda_linux.sh`](../tools/build_cdda_linux.sh)
(`bash tools/build_cdda_linux.sh 2`)

## ทำไมต้องเล่นผ่านเบราว์เซอร์

เครื่อง sandbox เป็น Linux ไม่มี GPU/หน้าต่างจริง และ **ไม่มี mingw/apt** จึงสร้าง `.exe` ของ Windows ให้ตรง ๆ ไม่ได้
วิธีที่ให้ผลเหมือนเกม PC คือ: ตัวเกม (native Linux binary) รันใน sandbox → ต่อ PTY → ส่งหน้าจอผ่าน WebSocket → แสดงในเบราว์เซอร์ด้วย xterm.js
คุณจึงได้หน้าจอ 256 สีเต็มรูปแบบเหมือนเปิด terminal เอง

## ถ้าอยากได้ตัวเกมจริง ๆ ลงเครื่อง Windows

ตัวโปรเจกต์มี build สำหรับ Windows ทางการ (ต้องมี MSVC หรือ MSYS2) — แต่ **ไม่ใช่สิ่งที่ sandbox นี้ทำได้**
ถ้าต้องการ ผมช่วยเขียนคู่มือ/สคริปต์ build บน Windows ให้ได้ หรือจะให้คอมไพล์เวอร์ชันอื่น (เช่น Brogue, NetHack ที่ไฟล์เล็กกว่า) ก็บอกได้

## ไฟล์ที่เกี่ยวข้อง

| ไฟล์ | หน้าที่ |
|---|---|
| `web/server.py` | เสิร์ฟหน้าเว็บ + WebSocket + สร้าง PTY รันตัวเกม (พอร์ตเดียว) |
| `web/index.html` | หน้าเว็บ xterm.js |
| `web/lib/` | xterm.js + addon-fit (vendored จาก npm, MIT) |
| `tools/build_cdda_linux.sh` | คอมไพล์ซ้ำได้ทั้งหมดตั้งแต่ศูนย์ |
