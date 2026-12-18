# Ai — WarZ source audit + Cataclysm: DDA ที่คอมไพล์จากซอร์ส

รีโปนี้มีสองส่วน:

## 0) ไฟล์ `.exe` สำหรับ Windows (คอมไพล์บน GitHub Actions)

sandbox นี้เป็น Linux จึงสร้าง `.exe` เองไม่ได้ → ใช้ **GitHub Actions (windows-2022)** คอมไพล์ด้วย MSVC + vcpkg

- โหลด: **<https://github.com/famoh01/Ai/releases>** → `Cataclysm-DDA-Windows-x64.zip` (มี `Cataclysm.exe` + `data/` + `gfx/`)
- workflow: [`.github/workflows/build-cdda-windows.yml`](.github/workflows/build-cdda-windows.yml)
- คู่มือ: [`docs/WINDOWS-EXE-TH.md`](docs/WINDOWS-EXE-TH.md)

## 1) เกมที่คอมไพล์จากซอร์ส แล้วเล่นได้จริง → `Cataclysm: Dark Days Ahead`

เกมเอาชีวิตรอด/zombie แบบ turn-based (เปิดซอร์ส) คอมไพล์จากซอร์สในเซสชันนี้
แล้วเสิร์ฟเป็น **หน้าเว็บเทอร์มินัล** (xterm.js + PTY) → เล่นบน PC ผ่านเบราว์เซอร์ได้เลย

- 📄 วิธีเล่น + คีย์ลัด: [`docs/PLAY-CDDA-TH.md`](docs/PLAY-CDDA-TH.md)
- 🔧 คอมไพล์ซ้ำ: `bash tools/build_cdda_linux.sh 2`
- ▶️ รันเซิร์ฟเวอร์: `bash web/run.sh` (พอร์ต 8080)

รายละเอียดการคอมไพล์: g++ 12 · `-O1 -std=c++17` · ncurses 6.5 (static, คอมไพล์เอง) · zlib (static, คอมไพล์เอง)
· target `cataclysm` (`TILES=0 LOCALIZE=0 SOUND=0`) · 474 ไฟล์ C++ บน 2 คอร์

## 2) รายงานตรวจชุดซอร์ส WarZ / Infestation (จาก Google Drive)

ชุด `WarZ_Combined_Source_Check.zip` เป็น **ซอร์สอย่างเดียวของ client** — คอมไพล์เป็นเกมเล่นได้ไม่สำเร็จ
(ไม่มี `.lib` ให้ link, SDK หลายตัวเป็นเชิงพาณิชย์, ไม่มีข้อมูลเกม, ไม่มีเซิร์ฟเวอร์)

- 📄 รายงานเต็ม: [`docs/BUILD-REPORT-TH.md`](docs/BUILD-REPORT-TH.md)
- 🔎 สคริปต์ตรวจ: `python3 tools/audit_warz_source.py <โฟลเดอร์ที่แตก zip> -o audit-report.md`
- ตัวอย่างผลลัพธ์: [`docs/audit-example-github-mirror.md`](docs/audit-example-github-mirror.md)

## ไฟล์ในรีโป

| ไฟล์ | คืออะไร |
|---|---|
| `docs/WINDOWS-EXE-TH.md` | ได้ `.exe` จาก GitHub Actions ยังไง + วิธีเล่นบน Windows |
| `docs/PLAY-CDDA-TH.md` | วิธีเล่น CDDA + ปุ่มลัด + รายละเอียดการคอมไพล์ |
| `docs/BUILD-REPORT-TH.md` | รายงานตรวจซอร์ส WarZ |
| `docs/audit-example-github-mirror.md` | ตัวอย่างผลของสคริปต์ audit |
| `tools/build_cdda_linux.sh` | คอมไพล์ CDDA ทั้งหมดตั้งแต่ศูนย์ (ncurses/zlib/CDDA) |
| `tools/audit_warz_source.py` | ตรวจชุดซอร์ส WarZ ว่ามี/ขาดอะไร |
| `web/server.py` | HTTP + WebSocket + PTY (พอร์ตเดียว) |
| `web/index.html` | หน้าเว็บ xterm.js |
| `web/lib/` | xterm.js + addon-fit (vendored จาก npm, MIT) |
