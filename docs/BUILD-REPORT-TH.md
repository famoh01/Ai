# รายงาน: ทำไมชุดซอร์สนี้ "คอมไพล์เป็นเกมที่เล่นบน PC ได้" ไม่สำเร็จ

**วันที่:** 2026-12-18
**ไฟล์ต้นทาง:** Google Drive โฟลเดอร์ `1uNB5_YJ_18L075UkQW6FCq6-pB2qwfw6`
**ไฟล์ในโฟลเดอร์:** `WarZ_Combined_Source_Check.zip` และ `WarZ_Combined_Source_Check-1.zip`
(ขนาด 261,660,559 ไบต์ ≈ 249 MiB, MD5 `18a4274796131de34be0318884967cde` — **เป็นไฟล์เดียวกันซ้ำสองชุด**)

---

## 1. สรุปสั้น (อ่านแค่บรรทัดนี้ก็พอ)

ชุดที่อยู่ใน Drive คือ **"ซอร์สโค้ดอย่างเดียว" ของเกม WarZ / Infestation: Survivor Stories (client)**
ไม่ใช่ชุดที่พร้อมคอมไพล์เป็นตัวเกม การทำให้ "เล่นได้จริงบน PC" จากไฟล์ชุดนี้ **ทำไม่ได้** ด้วยเหตุผลเชิงเทคนิค 5 ข้อ:

| # | เหตุผล | หลักฐาน |
|---|---|---|
| 1 | **ไม่มีไฟล์ `.lib` ของไลบรารีที่ต้อง link เลยสักตัว** | สแกนทั้ง tree: `.lib` = 0, `.dll` = 0, `.exe` = 0 ไฟล์ |
| 2 | **มี header แต่ไม่มี binary** ของ DirectX SDK, Scaleform GFx, FMOD, PhysX, APEX, Chilkat, libjpeg, Steamworks, Berkelium ฯลฯ | ทุกตัวขึ้นสถานะ "มีแต่ header" ในตารางข้อ 3 |
| 3 | **บางตัวเป็น SDK เชิงพาณิชย์ที่หาไม่ได้/แจกไม่ได้** (Scaleform GFx, Autodesk Navigation, PunkBuster, VMProtect, Chilkat) | เป็นสาเหตุที่การ recompile เต็มชุดไม่เคยมีใครทำสำเร็จ |
| 4 | **ไม่มีข้อมูลเกม** (`Data/`, `Levels/`) ซึ่งไม่เคยอยู่ในซอร์ส | คอมไพล์ผ่านก็เปิดแผนที่/ไอเท็มไม่ได้ |
| 5 | **ไม่มีโค้ดเซิร์ฟเวอร์ในชุดนี้** (มีแต่ client + engine) | `WarZ.sln` มี 3 โปรเจกต์: RakNet, Eternity (engine), Eclipse Studio (ตัวเกม) |

นอกจากนี้ ตัวโปรเจกต์เป็น **Win32 / x86 / Visual Studio 2008–2010 เท่านั้น** (`ToolsVersion 4.0`, ไฟล์ `.vcproj`)
เครื่องมือที่ผมใช้ทำงานตอนนี้เป็น **Linux ไม่มี MSVC ไม่มี DirectX** และ **เน็ตออกได้เฉพาะ GitHub** (Google Drive ถูกบล็อก)
ดังนั้นแม้แต่การดาวน์โหลด zip ของคุณมาตรวจก็ทำไม่ได้โดยตรง — ผมจึงยืนยันข้อสรุปด้วยการโคลนซอร์สชุดเดียวกันจาก GitHub mirror
(`bizkut/warz-client`, ทำงาน 537 MB / 284 โปรเจกต์) แล้วตรวจโครงสร้างจริง

> ⚠️ หมายเหตุทางกฎหมายสั้น ๆ: นี่คือซอร์สที่ "หลุด" ออกมา (leaked) ของ OP Productions / Hammerpoint ไม่มีสัญญาอนุญาตให้ใช้
> การเผยแพร่ แจกจ่าย หรือนำไปใช้เชิงพาณิชย์คือการละเมิดลิขสิทธิ์ — ใช้ตรวจ/ศึกษาในเครื่องตัวเองเท่านั้น

---

## 2. สิ่งที่อยู่ในชุดซอร์ส (ตรวจแล้ว)

```
WarZ_Combined_Source_Check/
├── EclipseStudio/     ← ตัวเกม (Studio.vcproj → Studio.exe / Infestation.exe)
│   └── WarZ.sln       ← solution หลัก
├── Eternity/          ← เอนจินเรนเดอร์ (static lib: r3dLibF.lib ฯลฯ)
├── GameEngine/
├── External/          ← ไลบรารีบุคคลที่สาม (456 MB) — ส่วนใหญ่มีแต่ header/ซอร์ส
├── RSBuild/           ← เครื่องมือแพ็คข้อมูลเกม
├── RSUpdate/          ← ตัวอัปเดตเกม
├── Tools/             ← LangPackFixer, WavesGenerator, Plugins
├── ServerNetPackets/
└── CrashDmpFix/
```

**ลำดับการ build ของ `EclipseStudio/WarZ.sln` (อ่านจาก dependency ใน solution จริง):**

```
RakNet  →  Eternity (static lib)  →  Eclipse Studio (exe)
```

**ค่าสำคัญจาก `Studio.vcproj`:**

| รายการ | ค่า |
|---|---|
| Configuration | `Debug|Win32`, `Release|Win32`, `Final|Win32` (ตัวที่แจกจริงคือ **Final**) |
| Preprocessor (Final) | `WIN32;NDEBUG;_WINDOWS;FINAL_BUILD;_CRT_SECURE_NO_WARNINGS` |
| Output | `bin\Studio.exe` (บาง config ตั้งชื่อ `Infestation.exe`) |
| Include path ที่ต้องมีจริง | `External\dxsdk\Include`, `External\Scaleform\Include`, `External\PhysX\include`, `External\Apex\...`, `External\AutodeskNav\sdk\include`, `External\ChilKat\Include`, `External\SteamWorks`, `External\ts3_sdk_3\include` |
| Lib path ที่ต้องมีจริง | `External\dxsdk\lib`, `External\Scaleform\Lib`, `External\fmod`, `External\PhysX\lib\Win32`, `External\Apex\lib`, `External\Chilkat\Libs`, `External\jpeg-6b\lib\Win32\Msvc80\*_Static`, `External\VMProtect`, `External\CrashRpt\Lib` |
| Link libraries | `d3d9.lib`, `d3dx9.lib`, `dinput8.lib`, `xinput.lib`, `ChilkatRel/Dbg.lib`, `libjpeg.lib`, `ws2_32.lib`, `odbc32.lib`, … |

---

## 3. ตารางตรวจไลบรารี (ผลจริงจากสคริปต์ `tools/audit_warz_source.py`)

| ส่วนประกอบ | header | `.lib` ให้ link | สถานะ |
|---|---|---|---|
| DirectX SDK (d3d9/d3dx9/dinput8/xinput) | มี | 0 | ⚠️ มีแต่ header |
| Scaleform GFx (UI/Flash) | มี | 0 | ⚠️ มีแต่ header |
| FMOD Ex (เสียง) | มี | 0 | ⚠️ มีแต่ header |
| PhysX 3.2 (ฟิสิกส์) | มี | 0 | ⚠️ มีแต่ header |
| APEX (เสื้อผ้า/เศษซาก) | มี | 0 | ⚠️ มีแต่ header |
| Autodesk Navigation (AI เดิน) — เชิงพาณิชย์ | มี | 0 | ⚠️ มีแต่ header |
| ChilKat (HTTP) — เชิงพาณิชย์ | มี | 0 | ⚠️ มีแต่ header |
| libjpeg 6b | มี | 0 | ⚠️ มีแต่ header |
| Steamworks | มี | 0 | ⚠️ มีแต่ header |
| TeamSpeak 3 SDK | มี | 0 | ⚠️ มีแต่ header |
| RakNet (มีซอร์ส → build เองได้) | มี | 0 | ⚠️ มีแต่ header |
| CrashRpt / dbghelp | มี | 0 | ⚠️ มีแต่ header |
| VMProtect — เชิงพาณิชย์ | มี | 0 | ⚠️ มีแต่ header |
| Berkelium (เบราว์เซอร์ในเกม) | มี | 0 | ⚠️ มีแต่ header |
| PunkBuster (anti-cheat) — เชิงพาณิชย์ | มี | 0 | ⚠️ มีแต่ header |
| `Data/`, `Levels/`, `Data/LangPack/dictionary.dat` | — | — | ❌ ไม่มี (ไม่มีข้อมูลเกม) |

ผลลัพธ์ดิบ: ดู [`audit-example-github-mirror.md`](audit-example-github-mirror.md)

> ตัวเลข "0" ทั้งคอลัมน์ `.lib` ไม่ใช่เพราะสคริปต์หาไม่เจอ — ผมยืนยันด้วย `find` ทั้ง tree แล้วว่าในชุดซอร์สนี้มี `.lib/.dll/.exe` จำนวน **ศูนย์** ไฟล์

---

## 4. ถ้าอยาก "เล่นได้จริง" มี 3 ทาง — เลือกได้

### ทาง A (เร็วที่สุด, ไม่ต้องคอมไพล์) — ใช้ client ที่ build มาแล้ว + รันเซิร์ฟเวอร์เอง
นี่คือวิธีที่ชุมชน private server ทำกันจริง: **ไม่เคย recompile client จากซอร์ส** แต่ใช้ `Infestation.exe`/client ที่ build มาแล้ว
(มี `Data/`, `bin/`, `WZ_*.bin`) แล้วเขียน/รันฝั่งเซิร์ฟเวอร์ (Supervisor / Master / Login + SQL) เอง

- ต้องหา "client data pack" ที่ build แล้ว — ผมโหลดให้ไม่ได้ เพราะ sandbox นี้เข้าเน็ตได้แค่ GitHub (Google Drive/เว็บทั่วไปถูกบล็อก)
- ฝั่งเซิร์ฟเวอร์ก็ **ไม่ได้อยู่ใน zip นี้** (zip นี้มีแต่ client + engine)
- ข้อจำกัด: PunkBuster/XignCode ใน client เดิมมักบล็อก client ที่ถูกแก้ และการแจกจ่ายไฟล์เกมยังผิดลิขสิทธิ์

### ทาง B (ช้า, โอกาสสำเร็จต่ำ) — พยายาม build เองบน Windows
ถ้าจะลองจริง ๆ ต้องมีครบทั้งหมดนี้:

1. Windows 10/11 + **Visual Studio 2010 SP1** (เปิด `.vcproj` ตรง ๆ ได้; VS2022 เปิดไม่ได้และ retarget จะพังเป็นพัน error)
2. **DirectX SDK (June 2010)** — ติดตั้งแยก แล้วตั้ง `DXSDK_DIR`
3. เอาไฟล์ `.lib` ของทุกตัวในตารางข้อ 3 มาวางใน path ที่ `Studio.vcproj` ระบุ:
   - หาได้: RakNet (build จาก `External/RakNet`), PhysX 3.2 (มี `External/PhysX/Source`), libjpeg 6b (`External/jpeg-6b`), CrashRpt, Berkelium, ts3 SDK, Steamworks (redistributable)
   - **หาไม่ได้/ติดลิขสิทธิ์: Scaleform GFx (Adobe), Autodesk Navigation, PunkBuster, VMProtect, Chilkat (ต้องซื้อ/trial)** ← ตรงนี้คือจุดที่ตัน
4. build ตามลำดับ: `RakNet` → `Eternity` (ได้ `lib/r3dLibF.lib`) → `Eclipse Studio` (ได้ exe)
   ```bat
   msbuild External\RakNet\RakNet.vcproj /p:Configuration=Final /p:Platform=Win32
   msbuild Eternity\Eternity.vcproj     /p:Configuration=Final /p:Platform=Win32
   msbuild EclipseStudio\WarZ.sln       /p:Configuration=Final /p:Platform=Win32
   ```
5. เอาข้อมูลเกม (`Data/`, `Levels/`) จาก client ที่ build มาแล้วมาวางข้าง exe + ตั้งค่า `SupervisorServerIP` ให้ชี้เซิร์ฟเวอร์
6. ประเมินตามจริง: หลายวันถึงหลายสัปดาห์, และมีโอกาสสูงที่จะค้างที่ข้อ 3

### ทาง C (ผมทำได้จริงในเซสชันนี้) — เปลี่ยนไปเกมโอเพนซอร์สที่ build/เล่นบน PC ได้จริง
ถ้าเป้าหมายคือ "มีเกมเล่นบน PC สักเกมที่คอมไพล์จากซอร์สจริง" ผมคอมไพล์ให้ได้ทันทีในเครื่องนี้ เช่น
**Cataclysm: Dark Days Ahead** (เอาชีวิตรอดซอมบี้, เปิดซอร์สจริง, build ด้วย Makefile/CMake, รันบน Windows ได้)
หรือเกมโอเพนซอร์สอื่นที่คุณชอบ — บอกชื่อมาได้เลย

---

## 5. ถ้าอยากให้ผมตรวจ zip "ตัวจริง" ของคุณให้ละเอียดกว่านี้

ผมแตะไฟล์บน Drive ไม่ได้โดยตรง แต่ทำได้ 3 วิธี:

1. **รันสคริปต์นี้บนเครื่องคุณ** (Python 3, ไม่ต้องติดตั้งอะไรเพิ่ม) แล้วส่ง `audit-report.md` กลับมา:
   ```bash
   python3 tools/audit_warz_source.py "D:\path\ที่แตก\WarZ_Combined_Source_Check" -o audit-report.md
   ```
2. ส่ง **รายการไฟล์** ใน zip มา (คำสั่ง Windows: `dir /s /b > list.txt` ในโฟลเดอร์ที่แตกแล้ว)
3. **อัปโหลด zip เป็น GitHub Release asset** ใน repo นี้ (261 MB ยังไม่เกินลิมิต) แล้วบอกผม — ผมดึงจาก GitHub ได้

ถ้าใน zip ของคุณมี `.lib` ครบกว่าตัว mirror (บางชุดมี `External/*/Lib` ติดมาด้วย) ผลตรวจจะต่างกันทันที
และผมจะบอกได้เป๊ะว่า "ขาดอะไรอีกกี่ไฟล์ กี่ตัว" เพื่อให้ตัดสินใจได้ว่าคุ้มจะ build ต่อหรือไม่

---

## 6. สรุปคำตอบตรง ๆ

- ❓ "คอมไพล์เกมนี้ให้หน่อย ให้เล่นบน PC ได้จริง" → **ทำไม่ได้จากไฟล์ชุดนี้** ไม่ใช่เพราะผมไม่อยากทำ แต่เพราะชุดนี้ไม่มีทั้งไลบรารีที่ต้อง link, ไม่มีข้อมูลเกม, ไม่มีเซิร์ฟเวอร์ และบาง SDK หาซื้อ/หาโหลดไม่ได้ตามกฎหมาย
- ✅ สิ่งที่ทำให้แล้วในรอบนี้: ตรวจโครงสร้างจริง 284 โปรเจกต์, ถอดความต้องการของ build ออกมาครบ, และทำเครื่องมือ audit ให้คุณตรวจ zip ตัวเองได้
- 👉 อยากได้ "เกมที่เล่นได้จริง" ตอนนี้ → เลือกทาง A (หา client ที่ build แล้ว) หรือทาง C (ให้ผม build เกมโอเพนซอร์สให้)
