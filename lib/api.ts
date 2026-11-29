"use client";

import type { Project, ProjectRow } from "./types";

export class ApiError extends Error {
  status: number;
  constructor(message: string, status: number) {
    super(message);
    this.name = "ApiError";
    this.status = status;
  }
}

async function request<T>(input: string, init?: RequestInit): Promise<T> {
  const res = await fetch(input, {
    ...init,
    headers: { "content-type": "application/json", ...(init?.headers ?? {}) },
    cache: "no-store",
  });
  const payload = (await res.json().catch(() => ({}))) as Record<string, unknown>;
  if (!res.ok || payload.error) {
    throw new ApiError(
      typeof payload.error === "string"
        ? payload.error
        : `คำขอไม่สำเร็จ (${res.status})`,
      res.status,
    );
  }
  return payload as T;
}

export const rowToProject = (row: ProjectRow): Project => ({
  id: row.id,
  title: row.title,
  genre: row.genre,
  target: row.target_minutes,
  script: row.script,
  scenes: Array.isArray(row.scenes) ? row.scenes : [],
});

export const projectBody = (project: Project) => ({
  title: project.title,
  genre: project.genre,
  target: project.target,
  script: project.script,
  scenes: project.scenes,
});

export async function listProjects(): Promise<ProjectRow[]> {
  const data = await request<{ projects: ProjectRow[] }>("/api/projects");
  return data.projects ?? [];
}

export async function createProject(project: Project): Promise<ProjectRow> {
  const data = await request<{ project: ProjectRow }>("/api/projects", {
    method: "POST",
    body: JSON.stringify(projectBody(project)),
  });
  return data.project;
}

export async function updateProject(project: Project): Promise<ProjectRow> {
  const data = await request<{ project: ProjectRow }>("/api/projects", {
    method: "PATCH",
    body: JSON.stringify({ id: project.id, ...projectBody(project) }),
  });
  return data.project;
}

export async function deleteProject(id: string): Promise<void> {
  await request<{ ok: true }>(`/api/projects?id=${encodeURIComponent(id)}`, {
    method: "DELETE",
  });
}

export async function health(): Promise<{
  ok: boolean;
  database: boolean;
  projects?: number;
  message?: string;
}> {
  const res = await fetch("/api/health", { cache: "no-store" });
  return (await res.json()) as {
    ok: boolean;
    database: boolean;
    projects?: number;
    message?: string;
  };
}
