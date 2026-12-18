#!/usr/bin/env python3
"""
audit_warz_source.py — ตรวจสอบชุดซอร์ส WarZ / Infestation (Combined Source)
ว่า "คอมไพล์เป็นเกมที่เล่นได้" ได้หรือไม่ โดยดูจากของที่ต้องใช้ตอน link จริง

วิธีใช้:
    python3 tools/audit_wars_source.py <โฟลเดอร์ที่แตก zip ไว้>  [-o audit-report.md]

สคริปต์จะอ่าน path ที่โปรเจกต์จริงอ้างอิง (EclipseStudio/Studio.vcproj)
แล้วรายงานว่าอะไร "มี / ไม่มี" พร้อมสรุปสิ่งกีดขวางการ build
"""

import argparse
import os
import re
import sys
from collections import OrderedDict

# ---------------------------------------------------------------- dependencies
# component name -> list of directories that must contain usable binaries/headers
# อ้างอิงจาก AdditionalIncludeDirectories / AdditionalLibraryDirectories
# ใน EclipseStudio/Studio.vcproj
COMPONENTS = OrderedDict([
    ("DirectX SDK (d3d9/d3dx9/dinput8/xinput)", {
        "include": ["External/dxsdk/Include", "External/dxsdk/include"],
        "lib":     ["External/dxsdk/lib", "External/dxsdk/Lib"],
        "needed":  ["d3dx9.h", "d3d9.h"],
        "libnames": ["d3dx9.lib", "d3d9.lib", "dinput8.lib", "xinput.lib"],
        "fatal":   True,
    }),
    ("Scaleform GFx (UI/Flash)", {
        "include": ["External/Scaleform/Include"],
        "lib":     ["External/Scaleform/Lib", "External/Scaleform/lib"],
        "needed":  ["GFx_Player.h", "GFxEvent.h"],
        "libnames": ["*.lib"],
        "fatal":   True,
    }),
    ("FMOD Ex (เสียง)", {
        "include": ["External/fmod"],
        "lib":     ["External/fmod"],
        "needed":  ["fmod_event.h"],
        "libnames": ["fmod*.lib", "fmodex*.lib"],
        "fatal":   True,
    }),
    ("PhysX 3.2 (ฟิสิกส์)", {
        "include": ["External/PhysX/include"],
        "lib":     ["External/PhysX/lib/Win32", "External/PhysX/lib"],
        "needed":  ["PxPhysicsAPI.h", "PxPhysics.h"],
        "libnames": ["PhysX*.lib", "Px*.lib"],
        "fatal":   True,
    }),
    ("APEX (เสื้อผ้า/เศษซาก)", {
        "include": ["External/Apex/framework/public", "External/Apex/public"],
        "lib":     ["External/Apex/lib"],
        "needed":  ["NxApexSDK.h"],
        "libnames": ["APEX*.lib", "Nx*.lib"],
        "fatal":   True,
    }),
    ("Autodesk Navigation (AI เดิน) — SDK เชิงพาณิชย์", {
        "include": ["External/AutodeskNav/sdk/include", "External/AutodeskNav/integration"],
        "lib":     ["External/AutodeskNav/sdk/lib", "External/AutodeskNav/lib"],
        "needed":  ["gwnavgeneration.h"],
        "libnames": ["Kaim*.lib", "Nav*.lib", "gwnav*.lib"],
        "fatal":   True,
    }),
    ("ChilKat (เครือข่าย/HTTP) — SDK เชิงพาณิชย์", {
        "include": ["External/ChilKat/include", "External/ChilKat/Include"],
        "lib":     ["External/ChilKat/Libs"],
        "needed":  ["CkHttp.h"],
        "libnames": ["Chilkat*.lib"],
        "fatal":   True,
    }),
    ("libjpeg 6b", {
        "include": ["External/jpeg-6b"],
        "lib":     ["External/jpeg-6b/lib/Win32/Msvc80/Release_Static",
                    "External/jpeg-6b/lib/Win32/Msvc80/Debug_Static"],
        "needed":  ["jpeglib.h"],
        "libnames": ["libjpeg*.lib", "jpeg*.lib"],
        "fatal":   True,
    }),
    ("Steamworks", {
        "include": ["External/SteamWorks"],
        "lib":     ["External/SteamWorks", "External/SteamWorks/lib"],
        "needed":  ["steam_api.h"],
        "libnames": ["steam_api*.lib"],
        "fatal":   False,
    }),
    ("TeamSpeak 3 SDK", {
        "include": ["External/ts3_sdk_3/include"],
        "lib":     ["External/ts3_sdk_3/lib", "External/ts3_sdk_3/bin"],
        "needed":  ["clientlib.h", "ts3_functions.h"],
        "libnames": ["ts3*.lib"],
        "fatal":   False,
    }),
    ("RakNet (เน็ตเวิร์ก — มีซอร์ส ให้ build เองได้)", {
        "include": ["External/RakNet/Source", "External/RakNet"],
        "lib":     ["External/RakNet/Lib", "External/RakNet/lib"],
        "needed":  ["RakPeerInterface.h"],
        "libnames": ["RakNet*.lib"],
        "fatal":   False,
    }),
    ("CrashRpt / dbghelp", {
        "include": ["External/CrashRpt/Include", "External/dbghelp/include"],
        "lib":     ["External/CrashRpt/Lib", "External/dbghelp/lib"],
        "needed":  [],
        "libnames": ["*.lib"],
        "fatal":   False,
    }),
    ("VMProtect (ป้องกัน binary) — เชิงพาณิชย์", {
        "include": ["External/VMProtect"],
        "lib":     ["External/VMProtect"],
        "needed":  ["VMProtectSDK.h"],
        "libnames": ["VMProtect*.lib"],
        "fatal":   False,
    }),
    ("Berkelium (เบราว์เซอร์ในเกม)", {
        "include": ["External/Berkelium", "External/Berkelium/include"],
        "lib":     ["External/Berkelium/lib"],
        "needed":  ["berkelium.h", "Berkelium.hpp"],
        "libnames": ["*.lib"],
        "fatal":   False,
    }),
    ("PunkBuster (anti-cheat) — เชิงพาณิชย์", {
        "include": ["External/PunkBuster"],
        "lib":     ["External/PunkBuster"],
        "needed":  [],
        "libnames": ["*.lib"],
        "fatal":   False,
    }),
])

DATA_HINTS = ["Data", "Levels", "Data/LangPack", "Data/ObjectsDepot"]
DATA_FILES = ["Data/LangPack/dictionary.dat", "Data/CommonSettings.xml"]


def find_dir(root, candidates):
    for c in candidates:
        p = os.path.join(root, c)
        if os.path.isdir(p):
            return p
    return None


def dir_file_count(path, patterns):
    if not path or not os.path.isdir(path):
        return 0, []
    hits = []
    for dirpath, _dirnames, filenames in os.walk(path):
        for fn in filenames:
            for pat in patterns:
                if pat.startswith("*"):
                    if fn.lower().endswith(pat[1:].lower()):
                        hits.append(os.path.join(dirpath, fn))
                elif fn.lower() == pat.lower():
                    hits.append(os.path.join(dirpath, fn))
        if len(hits) > 400:  # พอแล้ว ไม่ต้องไล่ทั้ง tree
            break
    return len(hits), hits[:5]


def has_header(root, comp):
    for cand in comp["include"]:
        for hdr in comp["needed"]:
            p = os.path.join(root, cand, hdr)
            if os.path.isfile(p):
                return True
    # ค้นหาแบบหลวม ๆ เผื่อโครงสร้างต่างจากที่คาด
    for hdr in comp["needed"]:
        base = os.path.basename(hdr)
        for dirpath, _d, filenames in os.walk(os.path.join(root, "External")):
            if base.lower() in [f.lower() for f in filenames]:
                return True
    return bool(not comp["needed"])


def audit(root):
    out = {"root": root, "solutions": [], "projects": 0, "tools_version": {},
           "components": [], "data": [], "binaries": [], "blockers": []}

    for dirpath, _d, filenames in os.walk(root):
        if ".git" in dirpath:
            continue
        for fn in filenames:
            low = fn.lower()
            if low.endswith(".sln"):
                out["solutions"].append(os.path.relpath(os.path.join(dirpath, fn), root))
            elif low.endswith((".vcproj", ".vcxproj")):
                out["projects"] += 1
                if low.endswith(".vcxproj"):
                    try:
                        head = open(os.path.join(dirpath, fn), encoding="utf-8", errors="replace").read(2000)
                        m = re.search(r'ToolsVersion="([^"]+)"', head)
                        if m:
                            out["tools_version"][m.group(1)] = out["tools_version"].get(m.group(1), 0) + 1
                    except OSError:
                        pass

    for name, comp in COMPONENTS.items():
        hdr = has_header(root, comp)
        libdirs = [d for d in (find_dir(root, comp["lib"]),) if d]
        libcount, examples = 0, []
        for d in libdirs:
            n, ex = dir_file_count(d, comp["libnames"])
            libcount += n
            examples += [os.path.relpath(e, root) for e in ex]
        # .lib อาจวางปนกับโฟลเดอร์ include
        if libcount == 0:
            for cand in comp["include"]:
                n, ex = dir_file_count(os.path.join(root, cand), comp["libnames"])
                libcount += n
                examples += [os.path.relpath(e, root) for e in ex]

        status = "ok" if (hdr and libcount) else ("header-only" if hdr else "missing")
        if status != "ok":
            out["blockers"].append(
                f"{name}: {'ไม่มี header' if not hdr else 'มี header แต่ไม่มี .lib ให้ link'}"
            )
        out["components"].append({
            "name": name, "header": hdr, "libs": libcount,
            "examples": examples[:3], "status": status, "fatal": comp["fatal"],
        })

    for hint in DATA_HINTS:
        p = os.path.join(root, hint)
        out["data"].append((hint, os.path.isdir(p)))
    for f in DATA_FILES:
        out["data"].append((f, os.path.isfile(os.path.join(root, f))))

    exe_count = 0
    for dirpath, _d, filenames in os.walk(root):
        if ".git" in dirpath:
            continue
        for fn in filenames:
            if fn.lower().endswith((".exe", ".dll")) and "External" not in dirpath:
                if len(out["binaries"]) < 10:
                    out["binaries"].append(os.path.relpath(os.path.join(dirpath, fn), root))
                exe_count += 1
    out["exe_count"] = exe_count
    return out


def render(a):
    L = []
    add = L.append
    add("# รายงานตรวจสอบชุดซอร์ส WarZ / Infestation\n")
    add(f"โฟลเดอร์ที่ตรวจ: `{a['root']}`\n")
    add("## ภาพรวมโปรเจกต์\n")
    add(f"- ไฟล์ solution (.sln): {len(a['solutions'])} → {', '.join(a['solutions'][:8]) or '—'}")
    add(f"- โปรเจกต์ทั้งหมด: {a['projects']}")
    if a["tools_version"]:
        tv = ", ".join(f"ToolsVersion {k} จำนวน {v} โปรเจกต์" for k, v in sorted(a["tools_version"].items()))
        add(f"- รูปแบบโปรเจกต์: {tv} (-era Visual Studio 2010 — เป็น Win32/x86 เท่านั้น)")
    add("")

    add("## สถานะไลบรารีบุคคลที่สาม (ตัวชี้ขาดว่าจะ link ผ่านไหม)\n")
    add("| ส่วนประกอบ | header | .lib ให้ link | สถานะ |")
    add("|---|---|---|---|")
    for c in a["components"]:
        mark = {"ok": "✅ ครบ", "header-only": "⚠️ มีแต่ header", "missing": "❌ ไม่มี"}[c["status"]]
        add(f"| {c['name']} | {'มี' if c['header'] else 'ไม่มี'} | {c['libs']} | {mark} |")
    add("")

    add("## ข้อมูลเกม (game data)\n")
    add("| path | มีไหม |")
    add("|---|---|")
    for name, ok in a["data"]:
        add(f"| `{name}` | {'มี' if ok else 'ไม่มี'} |")
    add("")
    add(f"- ไฟล์ .exe/.dll ที่มีในชุดซอร์ส: {a.get('exe_count', 0)} ไฟล์"
        + (f" (เช่น {', '.join(a['binaries'][:5])})" if a["binaries"] else ""))
    add("")

    add("## สรุปสิ่งกีดขวาง (ตรง ๆ)\n")
    if a["blockers"]:
        for b in a["blockers"]:
            add(f"- {b}")
    else:
        add("- ไม่พบปัญหา dependency")
    add("- ถ้า `Data/` หรือ `Levels/` ไม่มี → คอมไพล์ผ่านก็ไม่มีแผนที่/ไอเท็มให้เล่น")
    add("- ถ้าไม่มี .exe เดิม → ต้อง build เอง 100% ซึ่งต้องมี SDK ที่ระบุด้านบน")
    return "\n".join(L) + "\n"


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("root", help="โฟลเดอร์ที่แตกซอร์สไว้")
    ap.add_argument("-o", "--out", default="audit-report.md")
    args = ap.parse_args()

    if not os.path.isdir(args.root):
        sys.exit(f"ไม่พบโฟลเดอร์: {args.root}")

    a = audit(os.path.abspath(args.root))
    report = render(a)
    with open(args.out, "w", encoding="utf-8") as f:
        f.write(report)
    print(report)
    print(f"\nเขียนรายงานลง {args.out} แล้ว")


if __name__ == "__main__":
    main()
