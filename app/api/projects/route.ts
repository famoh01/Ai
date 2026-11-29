import { NextResponse } from "next/server";
import {
  activeDriver,
  createProjectRecord,
  deleteProjectRecord,
  listProjects,
  updateProjectRecord,
} from "@/lib/store";

export const dynamic = "force-dynamic";

type ProjectPayload = {
  title?: unknown;
  genre?: unknown;
  target?: unknown;
  script?: unknown;
  scenes?: unknown;
};

const asText = (v: unknown, fallback: string, max = 400) =>
  typeof v === "string" ? v.slice(0, max).trim() || fallback : fallback;

const asNumber = (v: unknown, fallback: number, min: number, max: number) => {
  const n = Number(v);
  return Number.isFinite(n) ? Math.min(max, Math.max(min, Math.round(n))) : fallback;
};

function sanitizeScenes(input: unknown) {
  if (!Array.isArray(input)) return [];
  return input.slice(0, 150).map((raw, i) => {
    const s = (raw ?? {}) as Record<string, unknown>;
    return {
      id: asText(s.id, `scene-${i + 1}`, 80),
      title: asText(s.title, `ซีนที่ ${i + 1}`, 200),
      narration: typeof s.narration === "string" ? s.narration.slice(0, 6000) : "",
      duration: asNumber(s.duration, 120, 5, 1800),
      gradient: asNumber(s.gradient, i % 12, 0, 11),
      voice: typeof s.voice === "string" ? s.voice.slice(0, 200) : "",
    };
  });
}

function bodyToRow(body: ProjectPayload) {
  return {
    title: asText(body.title, "หนังเรื่องใหม่", 160),
    genre: asText(body.genre, "ดราม่า", 40),
    target_minutes: asNumber(body.target, 60, 1, 600),
    script: typeof body.script === "string" ? body.script.slice(0, 400_000) : "",
    scenes: sanitizeScenes(body.scenes),
  };
}

const fail = (message: string, status = 500) =>
  NextResponse.json({ error: message }, { status });

const UUID = /^[0-9a-fA-F-]{36}$/;

export async function GET() {
  try {
    const [projects, driver] = await Promise.all([listProjects(), activeDriver()]);
    return NextResponse.json({ projects, driver });
  } catch (err) {
    return fail(err instanceof Error ? err.message : "โหลดโปรเจกต์ไม่สำเร็จ", 500);
  }
}

export async function POST(request: Request) {
  let body: ProjectPayload;
  try {
    body = (await request.json()) as ProjectPayload;
  } catch {
    return fail("ข้อมูลที่ส่งมาไม่ถูกต้อง", 400);
  }

  try {
    const project = await createProjectRecord(bodyToRow(body));
    return NextResponse.json({ project }, { status: 201 });
  } catch (err) {
    return fail(err instanceof Error ? err.message : "สร้างโปรเจกต์ไม่สำเร็จ", 500);
  }
}

export async function PATCH(request: Request) {
  let body: ProjectPayload & { id?: unknown };
  try {
    body = (await request.json()) as ProjectPayload & { id?: unknown };
  } catch {
    return fail("ข้อมูลที่ส่งมาไม่ถูกต้อง", 400);
  }

  const id = typeof body.id === "string" ? body.id : "";
  if (!UUID.test(id)) return fail("ไม่พบรหัสโปรเจกต์", 400);

  try {
    const project = await updateProjectRecord(id, bodyToRow(body));
    if (!project) return fail("ไม่พบโปรเจกต์นี้", 404);
    return NextResponse.json({ project });
  } catch (err) {
    return fail(err instanceof Error ? err.message : "บันทึกไม่สำเร็จ", 500);
  }
}

export async function DELETE(request: Request) {
  const id = new URL(request.url).searchParams.get("id") ?? "";
  if (!UUID.test(id)) return fail("ไม่พบรหัสโปรเจกต์", 400);

  try {
    await deleteProjectRecord(id);
    return NextResponse.json({ ok: true });
  } catch (err) {
    return fail(err instanceof Error ? err.message : "ลบไม่สำเร็จ", 500);
  }
}
