# MovieMaker Studio 🎬🌈

สตูดิโอทำหนังยาว 1 ชั่วโมงที่ **ใช้งานได้จริงบนเว็บ** — ไม่ใช่แค่หน้าเอาไว้โชว์

- เขียนบท + แยกบทเป็นซีนอัตโนมัติ
- จัดไทม์ไลน์ / Storyboard พร้อมคำนวณเวลาแบบไทย: “750 ตัวอักษร ≈ 1 นาทีพากย์”
  (บทตัวอย่าง 27 ซีน = 60:00 พอดี)
- พรีวิวคาราโอเกะ + เสียงพากย์ไทย (Web Speech API, `th-TH`)
- **เรนเดอร์วิดีโอจริง** `.webm` (1280×720) ด้วย Canvas + MediaRecorder แล้วดาวน์โหลดได้ทันที
- ส่งออก `.srt` / `.txt` / `.json`
- บันทึกโปรเจกต์อัตโนมัติลง **Supabase** (ตาราง `projects`, RLS เปิด + policy สำหรับ anon)

## Stack

| ส่วน | เทคโนโลยี |
| --- | --- |
| Framework | Next.js 16 (App Router, Turbopack) + React 19 |
| Styling | Tailwind CSS v4 + พื้นหลังรุ้ง (aurora / rainbow glass) |
| Database | Supabase Postgres (`projects`) |
| Video | Canvas + MediaRecorder (ฝั่ง client ทั้งหมด ไม่มีการอัปโหลด) |
| Deploy | Vercel |

## รันในเครื่อง

```bash
npm install
npm run dev      # http://localhost:3000
```

## Environment variables

คัดลอก `.env.example` เป็น `.env.local` (ค่าที่ให้มาเป็น publishable key ใช้ฝั่ง client ได้):

```
SUPABASE_URL=https://<project>.supabase.co
SUPABASE_PUBLISHABLE_KEY=sb_publishable_...
# ไม่บังคับ: บังคับใช้ที่เก็บไฟล์ในเครื่อง (offline mode)
STORAGE_DRIVER=local
```

> ถ้าเครื่อง/เครือข่ายต่อ Supabase ไม่ได้ ระบบจะสลับไปเก็บที่ `.data/projects.json`
> โดยอัตโนมัติ (auto-fallback) แล้วกลับมาใช้ Supabase เองเมื่อเชื่อมต่อได้ —
> ดูสถานะที่ `GET /api/health`

## API

| Method | Path | ใช้ทำอะไร |
| --- | --- | --- |
| `GET` | `/api/projects` | รายการโปรเจกต์ล่าสุด 60 รายการ |
| `POST` | `/api/projects` | สร้างโปรเจกต์ |
| `PATCH` | `/api/projects` | อัปเดต (ส่ง `id` มาด้วย) |
| `DELETE` | `/api/projects?id=...` | ลบโปรเจกต์ |
| `GET` | `/api/health` | สถานะระบบ + driver ที่ใช้อยู่ |

## ฐานข้อมูล

```sql
create table public.projects (
  id uuid primary key default gen_random_uuid(),
  title text not null default 'หนังเรื่องใหม่',
  genre text not null default 'ดราม่า',
  target_minutes integer not null default 60,
  script text not null default '',
  scenes jsonb not null default '[]'::jsonb,
  workspace_id text not null default 'public',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
```

Migration ทั้งหมดถูก apply ผ่าน Supabase connector แล้ว (ดู `supabase/migrations` ในแอป Supabase)

## หมายเหตุเรื่องการเรนเดอร์

- ใช้ `captureStream` + `MediaRecorder` ของเบราว์เซอร์ → ได้ไฟล์ `.webm` (VP9/VP8)
- ความเร็วเรนเดอร์ 1x/2x/4x/8x: ค่า 4x จะได้ไฟล์ยาวประมาณ ¼ ของความยาวจริง เหมาะกับการทดสอบ
- หนัง 60 นาที: แนะนำเรนเดอร์แยก 3 องก์ (องก์ละ ~20 นาที) เพื่อไม่ให้แท็บหนักเกินไป
- Safari/iOS บางเวอร์ชันไม่รองรับ `MediaRecorder` + canvas → ใช้ Chrome/Edge บนเดสก์ท็อป
