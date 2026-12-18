# ได้ไฟล์ `.exe` จริง — คอมไพล์บน GitHub Actions (Windows runner)

sandbox ที่ผมใช้เป็น Linux และไม่มี MSVC/mingw จึงสร้าง `.exe` ในเครื่องนี้ไม่ได้
แต่ **GitHub Actions มีเครื่อง Windows จริง (`windows-2022`) ให้ใช้ฟรี** → เราคอมไพล์ที่นั่นแล้วแนบไฟล์เป็น Release

## โหลดไฟล์

- Releases: <https://github.com/famoh01/Ai/releases>
- ไฟล์: `Cataclysm-DDA-Windows-x64.zip` (~130 MB) — มี `.exe` + `data/` + `gfx/` + `README-WINDOWS-TH.txt`
- Artifact (สำรอง, อายุ 30 วัน): แท็บ **Actions → Build Cataclysm DDA → run ล่าสุด → Artifacts**

### วิธีเล่น

1. ดาวน์โหลด zip → แตกไฟล์ (เช่น `C:\Games\Cataclysm`) **ห้ามแยก `Cataclysm.exe` ออกจาก `data/` และ `gfx/`**
2. ดับเบิลคลิก `Cataclysm.exe`
3. ถ้า SmartScreen เตือน (ไม่มี code signing) → **More info → Run anyway**
4. ในเกม: `New Game` → `Play Now! (Default Scenario)` → `y`

## เบื้องหลัง

workflow: [`.github/workflows/build-cdda-windows.yml`](../.github/workflows/build-cdda-windows.yml)

| ขั้นตอน | รายละเอียด |
|---|---|
| runner | `windows-2022` (x64, 4 คอร์) — ฟรีสำหรับ repo public |
| ซอร์ส | `CleverRaven/Cataclysm-DDA` ที่ commit `27d289f3e56a6e59515e639803498d7089a357fc` (ตัวเดียวกับที่คอมไพล์บน Linux) |
| toolchain | MSVC (VS 2022) + **vcpkg** จาก `msvc-full-features/Cataclysm-vcpkg-static.sln` — วิธีเดียวกับ CI ทางการของ CDDA |
| triplet | `x64-windows-static` (ตัด debug) → **link แบบ static ไม่ต้องแถม DLL** |
| ไลบรารี | SDL3, SDL3_image, SDL3_ttf, SDL3_mixer, pdcurses, fmt, zstd, flatbuffers, glslang, shadercross |
| ผลลัพธ์ | `Cataclysm-vcpkg-static-Release-x64.exe` → เปลี่ยนชื่อเป็น `Cataclysm.exe` |
| แพ็ก | exe + `data/` + `gfx/` + LICENSE + README → zip → artifact + release |

### รันซ้ำเองได้

```bash
gh workflow run build-cdda-windows.yml --ref main -f ref=<commit sha>
```
หรือกด **Run workflow** ในแท็บ Actions (เลือก commit ได้ถ้าอยากอัปเวอร์ชัน)

## เรื่องกราฟิก (tileset)

ซอร์ส CDDA ปัจจุบันมี tileset ติดมาแค่ `gfx/ASCIITileset` (+ overmap) → ในหน้าต่างเกมจะเห็นเป็นตัวอักษร ASCII
ถ้าอยากได้กราฟิกแบบภาพวาด (Ultica / Chibi Ultica) ให้โหลด tileset จากชุมชน CDDA
วางใน `gfx/<ชื่อ>/` แล้วเลือกที่ `Settings → Graphics → Tileset` — หรือบอกผมให้เพิ่มขั้นตอนดาวน์โหลด tileset เข้า workflow ก็ได้

## ทางเลือกอื่นที่ยังเปิดอยู่

| ทาง | สถานะ |
|---|---|
| เล่นในเบราว์เซอร์ (Linux build ที่คอมไพล์ในเครื่องนี้) | พร้อมใช้ — ดู [`PLAY-CDDA-TH.md`](PLAY-CDDA-TH.md) |
| `.exe` จาก GitHub Actions (หน้านี้) | กำลัง/เสร็จแล้ว — ดู Releases |
| build บนเครื่องคุณเอง | ใช้ MSYS2 + MSVC ตาม workflow นี้ (หรือ `tools/build_cdda_linux.sh` สำหรับ Linux) |
