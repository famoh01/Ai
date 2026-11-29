"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import {
  createProject,
  deleteProject,
  listProjects,
  rowToProject,
  updateProject,
} from "./api";
import { createDemoProject, emptyProject, uid } from "./film";
import type { Project, ProjectRow, Scene } from "./types";

const LOCAL_KEY = "moviemaker:project:v1";

export type SaveState = "idle" | "saving" | "saved" | "offline" | "error";

export function useStudio() {
  const [project, setProject] = useState<Project>(() => emptyProject("หนังเรื่องใหม่"));
  const [rows, setRows] = useState<ProjectRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [saveState, setSaveState] = useState<SaveState>("idle");
  const [error, setError] = useState<string | null>(null);
  const [online, setOnline] = useState(true);

  const latest = useRef(project);
  latest.current = project;
  const saveTimer = useRef<number | null>(null);
  const inFlight = useRef(false);
  const pending = useRef(false);

  const persistLocal = useCallback((value: Project) => {
    try {
      window.localStorage.setItem(LOCAL_KEY, JSON.stringify(value));
    } catch {
      /* storage may be full/blocked — ignore */
    }
  }, []);

  const loadLocal = useCallback((): Project | null => {
    try {
      const raw = window.localStorage.getItem(LOCAL_KEY);
      if (!raw) return null;
      const parsed = JSON.parse(raw) as Project;
      if (!parsed || !Array.isArray(parsed.scenes)) return null;
      return parsed;
    } catch {
      return null;
    }
  }, []);

  const save = useCallback(async () => {
    const current = latest.current;
    persistLocal(current);

    // first save of a brand-new project: create it on the server
    if (!current.id) {
      setSaveState("saving");
      try {
        const row = await createProject(current);
        setRows((prev) => [row, ...prev.filter((r) => r.id !== row.id)]);
        setProject(rowToProject(row));
        setSaveState("saved");
        setOnline(true);
        setError(null);
        return true;
      } catch (err) {
        setSaveState("offline");
        setOnline(false);
        setError(err instanceof Error ? err.message : "บันทึกไม่สำเร็จ");
        return false;
      }
    }

    if (inFlight.current) {
      pending.current = true;
      return;
    }
    inFlight.current = true;
    setSaveState("saving");
    try {
      const row = await updateProject(current);
      setRows((prev) => {
        const next = prev.filter((r) => r.id !== row.id);
        return [row, ...next];
      });
      setSaveState("saved");
      setOnline(true);
      setError(null);
      return true;
    } catch (err) {
      setSaveState("offline");
      setOnline(false);
      setError(err instanceof Error ? err.message : "บันทึกไม่สำเร็จ");
      return false;
    } finally {
      inFlight.current = false;
      if (pending.current) {
        pending.current = false;
        void save();
      }
    }
  }, [persistLocal]);

  const scheduleSave = useCallback(() => {
    if (saveTimer.current) window.clearTimeout(saveTimer.current);
    saveTimer.current = window.setTimeout(() => {
      saveTimer.current = null;
      void save();
    }, 900);
  }, [save]);

  const refresh = useCallback(async () => {
    try {
      const list = await listProjects();
      setRows(list);
      setOnline(true);
      setError(null);
      return list;
    } catch (err) {
      setOnline(false);
      setError(err instanceof Error ? err.message : "โหลดรายการโปรเจกต์ไม่สำเร็จ");
      return [];
    }
  }, []);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      const list = await refresh();
      if (cancelled) return;
      if (list.length) {
        setProject(rowToProject(list[0]));
      } else {
        const local = loadLocal();
        setProject(local ?? createDemoProject());
      }
      setLoading(false);
    })();
    return () => {
      cancelled = true;
    };
  }, [loadLocal, refresh]);

  /* debounce autosave whenever the project changes */
  const first = useRef(true);
  useEffect(() => {
    if (loading) return;
    if (first.current) {
      first.current = false;
      persistLocal(project);
      return;
    }
    persistLocal(project);
    scheduleSave();
  }, [project, loading, persistLocal, scheduleSave]);

  const patch = useCallback((changes: Partial<Project>) => {
    setProject((prev) => ({ ...prev, ...changes }));
  }, []);

  const patchScene = useCallback((id: string, changes: Partial<Scene>) => {
    setProject((prev) => ({
      ...prev,
      scenes: prev.scenes.map((s) => (s.id === id ? { ...s, ...changes } : s)),
    }));
  }, []);

  const addScene = useCallback(() => {
    setProject((prev) => ({
      ...prev,
      scenes: [
        ...prev.scenes,
        {
          id: uid(),
          title: `ซีนที่ ${prev.scenes.length + 1}`,
          narration: "",
          duration: 120,
          gradient: prev.scenes.length % 12,
          voice: "",
        },
      ],
    }));
  }, []);

  const removeScene = useCallback((id: string) => {
    setProject((prev) => {
      if (prev.scenes.length <= 1) return prev;
      return { ...prev, scenes: prev.scenes.filter((s) => s.id !== id) };
    });
  }, []);

  const moveScene = useCallback((index: number, delta: number) => {
    setProject((prev) => {
      const target = index + delta;
      if (target < 0 || target >= prev.scenes.length) return prev;
      const scenes = [...prev.scenes];
      const [item] = scenes.splice(index, 1);
      scenes.splice(target, 0, item);
      return { ...prev, scenes };
    });
  }, []);

  const openRow = useCallback((row: ProjectRow) => {
    setProject(rowToProject(row));
  }, []);

  const startNew = useCallback(
    async (title: string, genre: string, target: number) => {
      const draft = { ...emptyProject(title || "หนังเรื่องใหม่"), genre, target };
      setProject({ ...draft, id: "" });
      try {
        const row = await createProject(draft);
        setProject(rowToProject(row));
        setRows((prev) => [row, ...prev]);
        setSaveState("saved");
        setOnline(true);
        setError(null);
        return row;
      } catch (err) {
        setOnline(false);
        setError(err instanceof Error ? err.message : "สร้างโปรเจกต์ไม่สำเร็จ");
        return null;
      }
    },
    [],
  );

  const duplicateCurrent = useCallback(async () => {
    const current = latest.current;
    const draft: Project = {
      ...current,
      id: "",
      title: `${current.title} (สำเนา)`,
      scenes: current.scenes.map((s) => ({ ...s, id: uid() })),
    };
    setProject(draft);
    try {
      const row = await createProject(draft);
      setProject(rowToProject(row));
      setRows((prev) => [row, ...prev]);
      setOnline(true);
      return row;
    } catch (err) {
      setOnline(false);
      setError(err instanceof Error ? err.message : "สร้างสำเนาไม่สำเร็จ");
      return null;
    }
  }, []);

  const removeCurrent = useCallback(async () => {
    const current = latest.current;
    if (current.id) {
      try {
        await deleteProject(current.id);
        setRows((prev) => prev.filter((r) => r.id !== current.id));
      } catch (err) {
        setError(err instanceof Error ? err.message : "ลบโปรเจกต์ไม่สำเร็จ");
        return false;
      }
    }
    const [next] = rows.filter((r) => r.id !== current.id);
    setProject(next ? rowToProject(next) : emptyProject());
    return true;
  }, [rows]);

  return {
    project,
    rows,
    loading,
    saveState,
    error,
    online,
    setError,
    patch,
    patchScene,
    addScene,
    removeScene,
    moveScene,
    openRow,
    startNew,
    duplicateCurrent,
    removeCurrent,
    saveNow: save,
    refresh,
    setProject,
  };
}
