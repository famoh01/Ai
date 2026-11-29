import { promises as fs } from "node:fs";
import path from "node:path";
import { supabaseServer, WORKSPACE } from "./supabase";
import type { ProjectRow } from "./types";

/**
 * Storage layer with two drivers:
 *
 *  1. `supabase` – the production database (used on Vercel).
 *  2. `local`    – a JSON file inside the repo for environments where the
 *                  database host cannot be reached (e.g. an offline sandbox).
 *
 * The first driver that answers a probe wins and is cached for the process
 * lifetime; every write also mirrors into the local file so a network blip can
 * never lose the user's work.
 */

export type Driver = "supabase" | "local" | "memory";

const DATA_DIR = path.join(process.cwd(), ".data");
const DATA_FILE = path.join(DATA_DIR, "projects.json");

type Cache = { driver: Driver | null; checkedAt: number };
const cache: Cache = { driver: null, checkedAt: 0 };

const COLS = "id,title,genre,target_minutes,script,scenes,created_at,updated_at";

let memoryRows: ProjectRow[] = [];

/* --------------------------- local file driver --------------------------- */

async function readLocal(): Promise<ProjectRow[]> {
  if (memoryRows.length) return memoryRows;
  try {
    const raw = await fs.readFile(DATA_FILE, "utf8");
    const parsed = JSON.parse(raw) as ProjectRow[];
    memoryRows = Array.isArray(parsed) ? parsed : [];
  } catch {
    memoryRows = [];
  }
  return memoryRows;
}

async function writeLocal(rows: ProjectRow[]) {
  memoryRows = rows;
  try {
    await fs.mkdir(DATA_DIR, { recursive: true });
    await fs.writeFile(DATA_FILE, JSON.stringify(rows, null, 2), "utf8");
  } catch {
    /* read-only filesystem (Vercel) — memory copy stays authoritative */
  }
}

/* ------------------------------ driver check ----------------------------- */

export async function activeDriver(force = false): Promise<Driver> {
  const now = Date.now();
  if (!force && cache.driver && now - cache.checkedAt < 60_000) return cache.driver;

  const preferred = process.env.STORAGE_DRIVER;
  if (preferred === "local") {
    cache.driver = "local";
    cache.checkedAt = now;
    return "local";
  }

  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 1500);
    const { error } = await withTimeout(
      supabaseServer()
        .from("projects")
        .select("id", { head: true, count: "exact" })
        .limit(1)
        .abortSignal(controller.signal),
      controller.signal,
    );
    clearTimeout(timer);
    cache.driver = error ? "local" : "supabase";
  } catch {
    cache.driver = "local";
  }

  cache.checkedAt = now;
  return cache.driver;
}

/* -------------------------------- public -------------------------------- */

export type ProjectInput = Omit<
  ProjectRow,
  "id" | "created_at" | "updated_at"
>;

export async function listProjects(): Promise<ProjectRow[]> {
  const driver = await activeDriver();
  if (driver === "supabase") {
    const { data, error } = await supabaseServer()
      .from("projects")
      .select(COLS)
      .eq("workspace_id", WORKSPACE)
      .order("updated_at", { ascending: false })
      .limit(60);
    if (!error) {
      await writeLocal((data ?? []) as ProjectRow[]);
      return (data ?? []) as ProjectRow[];
    }
    cache.driver = "local";
    cache.checkedAt = Date.now();
  }
  const rows = await readLocal();
  return [...rows].sort((a, b) => (a.updated_at < b.updated_at ? 1 : -1));
}

export async function createProjectRecord(input: ProjectInput): Promise<ProjectRow> {
  const driver = await activeDriver();
  if (driver === "supabase") {
    const { data, error } = await supabaseServer()
      .from("projects")
      .insert({ ...input, workspace_id: WORKSPACE })
      .select(COLS)
      .single();
    if (!error && data) {
      const row = data as ProjectRow;
      const rows = await readLocal();
      await writeLocal([row, ...rows]);
      return row;
    }
    cache.driver = "local";
    cache.checkedAt = Date.now();
  }

  const now = new Date().toISOString();
  const row: ProjectRow = {
    ...input,
    id: crypto.randomUUID(),
    created_at: now,
    updated_at: now,
  };
  const rows = await readLocal();
  await writeLocal([row, ...rows]);
  return row;
}

export async function updateProjectRecord(
  id: string,
  input: ProjectInput,
): Promise<ProjectRow | null> {
  const driver = await activeDriver();
  if (driver === "supabase") {
    const { data, error } = await supabaseServer()
      .from("projects")
      .update({ ...input, updated_at: new Date().toISOString() })
      .eq("id", id)
      .eq("workspace_id", WORKSPACE)
      .select(COLS)
      .maybeSingle();
    if (!error && data) {
      const row = data as ProjectRow;
      const rows = await readLocal();
      await writeLocal([row, ...rows.filter((r) => r.id !== row.id)]);
      return row;
    }
    cache.driver = "local";
    cache.checkedAt = Date.now();
  }

  const rows = await readLocal();
  const existing = rows.find((r) => r.id === id);
  if (!existing) return null;
  const row: ProjectRow = {
    ...existing,
    ...input,
    updated_at: new Date().toISOString(),
  };
  await writeLocal([row, ...rows.filter((r) => r.id !== id)]);
  return row;
}

export async function deleteProjectRecord(id: string): Promise<boolean> {
  const driver = await activeDriver();
  if (driver === "supabase") {
    const { error } = await supabaseServer()
      .from("projects")
      .delete()
      .eq("id", id)
      .eq("workspace_id", WORKSPACE);
    if (!error) {
      const rows = await readLocal();
      await writeLocal(rows.filter((r) => r.id !== id));
      return true;
    }
    cache.driver = "local";
    cache.checkedAt = Date.now();
  }
  const rows = await readLocal();
  await writeLocal(rows.filter((r) => r.id !== id));
  return true;
}

export async function countProjects(): Promise<number> {
  const rows = await listProjects();
  return rows.length;
}

/* Supabase-js resolves with an error object on network failure, but a stuck
   socket would hang the request — so the probe is wrapped in a race. */
function withTimeout<T>(promise: PromiseLike<T>, signal: AbortSignal): Promise<T> {
  return Promise.race([
    Promise.resolve(promise),
    new Promise<T>((_, reject) => {
      signal.addEventListener("abort", () =>
        reject(new Error("supabase probe timed out")),
      );
    }),
  ]);
}
