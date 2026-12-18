> ตัวอย่างผลลัพธ์จริง — รันกับซอร์สชุดเดียวกันจาก GitHub mirror (`bizkut/warz-client`) เพราะ sandbox เข้า Google Drive ไม่ได้

# รายงานตรวจสอบชุดซอร์ส WarZ / Infestation

โฟลเดอร์ที่ตรวจ: `/tmp/warz-client`

## ภาพรวมโปรเจกต์

- ไฟล์ solution (.sln): 75 → RSBuild.sln, RSUpdate.sln, CrashDmpFix/CrashDmpFix.sln, EclipseStudio/WarZ.sln, Eternity/Eternity.sln, External/NaturalMotion/morpheme/samples/tutorials/mrTutorials_Euphoria_WIN32.sln, External/NaturalMotion/morpheme/samples/tutorials/mrTutorials_Euphoria_WIN32.vs2008.sln, External/NaturalMotion/morpheme/samples/tutorials/mrTutorials_Euphoria_X64.sln
- โปรเจกต์ทั้งหมด: 284
- รูปแบบโปรเจกต์: ToolsVersion 4.0 จำนวน 138 โปรเจกต์ (-era Visual Studio 2010 — เป็น Win32/x86 เท่านั้น)

## สถานะไลบรารีบุคคลที่สาม (ตัวชี้ขาดว่าจะ link ผ่านไหม)

| ส่วนประกอบ | header | .lib ให้ link | สถานะ |
|---|---|---|---|
| DirectX SDK (d3d9/d3dx9/dinput8/xinput) | มี | 0 | ⚠️ มีแต่ header |
| Scaleform GFx (UI/Flash) | มี | 0 | ⚠️ มีแต่ header |
| FMOD Ex (เสียง) | มี | 0 | ⚠️ มีแต่ header |
| PhysX 3.2 (ฟิสิกส์) | มี | 0 | ⚠️ มีแต่ header |
| APEX (เสื้อผ้า/เศษซาก) | มี | 0 | ⚠️ มีแต่ header |
| Autodesk Navigation (AI เดิน) — SDK เชิงพาณิชย์ | มี | 0 | ⚠️ มีแต่ header |
| ChilKat (เครือข่าย/HTTP) — SDK เชิงพาณิชย์ | มี | 0 | ⚠️ มีแต่ header |
| libjpeg 6b | มี | 0 | ⚠️ มีแต่ header |
| Steamworks | มี | 0 | ⚠️ มีแต่ header |
| TeamSpeak 3 SDK | มี | 0 | ⚠️ มีแต่ header |
| RakNet (เน็ตเวิร์ก — มีซอร์ส ให้ build เองได้) | มี | 0 | ⚠️ มีแต่ header |
| CrashRpt / dbghelp | มี | 0 | ⚠️ มีแต่ header |
| VMProtect (ป้องกัน binary) — เชิงพาณิชย์ | มี | 0 | ⚠️ มีแต่ header |
| Berkelium (เบราว์เซอร์ในเกม) | มี | 0 | ⚠️ มีแต่ header |
| PunkBuster (anti-cheat) — เชิงพาณิชย์ | มี | 0 | ⚠️ มีแต่ header |

## ข้อมูลเกม (game data)

| path | มีไหม |
|---|---|
| `Data` | ไม่มี |
| `Levels` | ไม่มี |
| `Data/LangPack` | ไม่มี |
| `Data/ObjectsDepot` | ไม่มี |
| `Data/LangPack/dictionary.dat` | ไม่มี |
| `Data/CommonSettings.xml` | ไม่มี |

- ไฟล์ .exe/.dll ที่มีในชุดซอร์ส: 0 ไฟล์

## สรุปสิ่งกีดขวาง (ตรง ๆ)

- DirectX SDK (d3d9/d3dx9/dinput8/xinput): มี header แต่ไม่มี .lib ให้ link
- Scaleform GFx (UI/Flash): มี header แต่ไม่มี .lib ให้ link
- FMOD Ex (เสียง): มี header แต่ไม่มี .lib ให้ link
- PhysX 3.2 (ฟิสิกส์): มี header แต่ไม่มี .lib ให้ link
- APEX (เสื้อผ้า/เศษซาก): มี header แต่ไม่มี .lib ให้ link
- Autodesk Navigation (AI เดิน) — SDK เชิงพาณิชย์: มี header แต่ไม่มี .lib ให้ link
- ChilKat (เครือข่าย/HTTP) — SDK เชิงพาณิชย์: มี header แต่ไม่มี .lib ให้ link
- libjpeg 6b: มี header แต่ไม่มี .lib ให้ link
- Steamworks: มี header แต่ไม่มี .lib ให้ link
- TeamSpeak 3 SDK: มี header แต่ไม่มี .lib ให้ link
- RakNet (เน็ตเวิร์ก — มีซอร์ส ให้ build เองได้): มี header แต่ไม่มี .lib ให้ link
- CrashRpt / dbghelp: มี header แต่ไม่มี .lib ให้ link
- VMProtect (ป้องกัน binary) — เชิงพาณิชย์: มี header แต่ไม่มี .lib ให้ link
- Berkelium (เบราว์เซอร์ในเกม): มี header แต่ไม่มี .lib ให้ link
- PunkBuster (anti-cheat) — เชิงพาณิชย์: มี header แต่ไม่มี .lib ให้ link
- ถ้า `Data/` หรือ `Levels/` ไม่มี → คอมไพล์ผ่านก็ไม่มีแผนที่/ไอเท็มให้เล่น
- ถ้าไม่มี .exe เดิม → ต้อง build เอง 100% ซึ่งต้องมี SDK ที่ระบุด้านบน
