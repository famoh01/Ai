Cataclysm: Dark Days Ahead — Windows x64 (.exe ที่คอมไพล์จากซอร์ส)
====================================================================

ไฟล์นี้คือเกมที่คอมไพล์จากซอร์สจริง (ไม่ใช่ installer/ตัวที่แจกสำเร็จรูป)
ด้วย MSVC + vcpkg แบบ static link บน GitHub Actions (windows-2022)


วิธีเล่น
-------
1. แตกไฟล์ zip นี้ไว้ที่ไหนก็ได้ (เช่น C:\Games\Cataclysm) — ห้ามแยก .exe ออกจากโฟลเดอร์ data/ และ gfx/
2. ดับเบิลคลิก Cataclysm.exe
3. ถ้า Windows SmartScreen ขึ้นเตือน (ไฟล์คอมไพล์เองไม่มี code signing)
   → กด "More info" → "Run anyway"
4. ในเกม: New Game → Play Now! (Default Scenario) → กด y เพื่อยืนยัน

ต้องใช้: Windows 10/11 64-bit


คีย์ที่ต้องรู้
-------------
  ?            ดูคีย์ทั้งหมดในเกม (สำคัญที่สุด)
  ลูกศร/hjkl   เดิน / เลื่อนเคอร์เซอร์
  Enter, Esc   เข้า/ออกเมนู
  ,  หรือ g    หยิบของ
  i            กระเป๋า
  e            กิน/ดื่ม
  a            ใช้ไอเทม
  w / f / F    เลือกอาวุธ / ยิง / ยิงแบบเล็ง
  s            รอ หรือนอนตามเวลา
  Shift+Q      ออกจากเกม (แล้วกด y)

เกมเป็นแบบ turn-based — ศัตรูจะไม่ขยับจนกว่าคุณจะกดปุ่ม


เกี่ยวกับกราฟิก
--------------
ชุดนี้ใช้ฟอนต์/กราฟิกแบบ ASCII tileset ที่ติดมากับซอร์ส (gfx/ASCIITileset)
ถ้าอยากได้กราฟิกแบบภาพวาด (Ultica) ให้โหลด tileset แยกจากชุมชน CDDA
แล้ววางไว้ในโฟลเดอร์ gfx/ จากนั้นเลือกใน Settings → Graphics → Tileset


ข้อมูลการคอมไพล์
--------------
- ซอร์ส: CleverRaven/Cataclysm-DDA (commit ดูได้ใน BUILD-COMMIT.txt)
- เครื่องมือ: MSVC (Visual Studio 2022) + vcpkg (x64-windows-static)
- ไลบรารี: SDL3, SDL3_image, SDL3_ttf, SDL3_mixer, pdcurses, fmt, zstd, flatbuffers ฯลฯ (link แบบ static)
- ไม่ต้องติดตั้ง DLL เพิ่ม

สัญญาอนุญาต: CC-BY-SA 3.0 (ดู LICENSE.txt)
ซอร์สโค้ด: https://github.com/CleverRaven/Cataclysm-DDA
