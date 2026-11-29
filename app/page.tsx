"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  ArrowDown,
  ArrowUp,
  BookmarkCheck,
  ChevronRight,
  Clapperboard,
  Cloud,
  CloudOff,
  Copy,
  Download,
  Film,
  FolderOpen,
  Gauge,
  Hourglass,
  Layers,
  LayoutList,
  Loader2,
  Maximize2,
  MonitorPlay,
  Pause,
  Play,
  Plus,
  RotateCcw,
  Save,
  SkipBack,
  SkipForward,
  Sparkles,
  Square,
  Trash2,
  TriangleAlert,
  Type,
  Volume2,
  WandSparkles,
  X,
} from "lucide-react";
import { canRenderVideo, renderFilm } from "@/lib/render";
import { SceneCanvas } from "@/components/scene-canvas";
import { useToast } from "@/components/providers";
import { useStudio } from "@/lib/use-studio";
import {
  GENRES,
  GRADIENTS,
  CHARS_PER_MINUTE,
  TARGET_CHARS,
  estimateMinutes,
  spokenChars,
  actOf,
  clock,
  clockLong,
  createDemoProject,
  downloadBlob,
  parseScriptToScenes,
  projectToSrt,
  scenesOfAct,
  totalDuration,
} from "@/lib/film";

type Tab = "script" | "scenes" | "export";
type ExportMode = "full" | "acts";

const charCount = (text: string) => spokenChars(text);

export default function StudioPage() {
  const { toast } = useToast();
  const studio = useStudio();
  const { project, rows, loading, saveState, error, online, patch, patchScene } = studio;

  const [tab, setTab] = useState<Tab>("script");
  const [newTitle, setNewTitle] = useState("หนังเรื่องใหม่");
  const [newGenre, setNewGenre] = useState<string>(GENRES[0]);
  const [newTarget, setNewTarget] = useState(60);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [busy, setBusy] = useState<string | null>(null);

  /* preview state */
  const [index, setIndex] = useState(0);
  const [elapsed, setElapsed] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [rate, setRate] = useState(1);
  const [fullscreen, setFullscreen] = useState(false);
  const [voiceOn, setVoiceOn] = useState(true);
  const [voices, setVoices] = useState<SpeechSynthesisVoice[]>([]);

  /* export state */
  const [mode, setMode] = useState<ExportMode>("full");
  const [speed, setSpeed] = useState(4);
  const [rendering, setRendering] = useState(false);
  const [progress, setProgress] = useState(0);
  const [progressLabel, setProgressLabel] = useState("");
  const [files, setFiles] = useState<{ id: string; label: string; url: string; size: number }[]>([]);
  const stopRef = useRef(false);

  const scenes = project.scenes;
  const total = totalDuration(scenes);
  const targetSeconds = project.target * 60;
  const scriptChars = charCount(project.script);
  const sceneChars = useMemo(
    () => scenes.reduce((sum, s) => sum + charCount(s.narration), 0),
    [scenes],
  );
  const completion = Math.min(100, Math.round((total / Math.max(1, targetSeconds)) * 100));
  const shortfall = Math.max(0, targetSeconds - total);
  const isComplete = shortfall <= 2;
  const current = scenes[Math.min(index, scenes.length - 1)] ?? scenes[0];

  /* keep the selected scene valid */
  useEffect(() => {
    if (index > scenes.length - 1) setIndex(Math.max(0, scenes.length - 1));
  }, [index, scenes.length]);

  /* speech voices */
  useEffect(() => {
    if (typeof window === "undefined") return;
    const load = () => {
      try {
        setVoices(window.speechSynthesis?.getVoices() ?? []);
      } catch {
        setVoices([]);
      }
    };
    load();
    if (window.speechSynthesis) window.speechSynthesis.onvoiceschanged = load;
    return () => {
      if (window.speechSynthesis) window.speechSynthesis.onvoiceschanged = null;
    };
  }, []);

  /* playback clock — real elapsed time, so a throttled tab can't desync it */
  const elapsedRef = useRef(0);
  useEffect(() => {
    if (!playing || !current) return;
    let raf = 0;
    let last = performance.now();
    if (elapsedRef.current > current.duration) elapsedRef.current = 0;

    const tick = (now: number) => {
      const delta = ((now - last) / 1000) * rate;
      last = now;
      const next = elapsedRef.current + delta;

      if (next >= current.duration) {
        if (index < scenes.length - 1) {
          elapsedRef.current = 0;
          setElapsed(0);
          setIndex(index + 1);
        } else {
          elapsedRef.current = current.duration;
          setElapsed(current.duration);
          setPlaying(false);
        }
        return;
      }

      elapsedRef.current = next;
      setElapsed(next);
      raf = requestAnimationFrame(tick);
    };

    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [playing, index, rate, current, scenes.length]);

  const voiceFor = (scene?: { voice: string }) =>
    voices.find((v) => v.voiceURI === scene?.voice) ??
    voices.find((v) => v.lang?.toLowerCase().startsWith("th"));

  /* Thai voice-over for the current scene */
  const spokenFor = useRef<string>("");
  useEffect(() => {
    if (typeof window === "undefined" || !window.speechSynthesis) return;
    const synth = window.speechSynthesis;

    if (!playing || !voiceOn || !current?.narration.trim()) {
      synth.cancel();
      spokenFor.current = "";
      return;
    }

    const key = `${current.id}:${rate}:${current.voice}:${voiceOn}`;
    if (spokenFor.current === key) return;
    spokenFor.current = key;

    synth.cancel();
    const utterance = new SpeechSynthesisUtterance(current.narration);
    utterance.lang = "th-TH";
    utterance.rate = rate;
    utterance.pitch = 1;
    const preferred = voiceFor(current);
    if (preferred) utterance.voice = preferred;
    try {
      synth.speak(utterance);
    } catch {
      /* some browsers block speech until a gesture — ignore */
    }
    return () => {
      synth.cancel();
    };
  }, [playing, voiceOn, current, rate, voices]);

  useEffect(() => {
    if (typeof window === "undefined" || !window.speechSynthesis) return;
    return () => window.speechSynthesis.cancel();
  }, []);

  const jumpTo = useCallback(
    (nextIndex: number) => {
      setIndex(Math.max(0, Math.min(scenes.length - 1, nextIndex)));
      elapsedRef.current = 0;
      setElapsed(0);
      spokenFor.current = "";
      if (typeof window !== "undefined") window.speechSynthesis?.cancel();
    },
    [scenes.length],
  );

  const jumpToAct = useCallback(
    (act: number) => {
      let cursor = 0;
      for (let i = 0; i < scenes.length; i += 1) {
        if (actOf(cursor) === act) {
          jumpTo(i);
          return;
        }
        cursor += Number(scenes[i].duration || 0);
      }
    },
    [scenes, jumpTo],
  );

  /* actions */
  const onLoadDemo = useCallback(async () => {
    const demo = createDemoProject();
    setBusy("demo");
    if (project.id) {
      patch({ ...demo, id: project.id });
      toast(`โหลดบทตัวอย่าง 1 ชม. แล้ว — ${demo.scenes.length} ซีน / 3 องก์`);
    } else {
      const row = await studio.startNew(demo.title, demo.genre, demo.target);
      if (row) {
        patch({ ...demo, id: row.id });
        toast(`สร้างโปรเจกต์ตัวอย่าง 1 ชม. แล้ว — ${demo.scenes.length} ซีน`);
      } else {
        patch(demo);
        toast("โหลดตัวอย่างแบบออฟไลน์ (ยังเชื่อมต่อฐานข้อมูลไม่ได้)", "warn");
      }
    }
    jumpTo(0);
    setBusy(null);
  }, [project.id, patch, studio, toast, jumpTo]);

  const onParse = useCallback(() => {
    const parsed = parseScriptToScenes(project.script);
    if (!parsed.length) {
      toast("ยังไม่มีบทให้แยก — เขียนบทก่อนแล้วกดปุ่มนี้อีกครั้ง", "warn");
      return;
    }
    patch({ scenes: parsed });
    jumpTo(0);
    toast(`แยกบทเป็น ${parsed.length} ซีนแล้ว (750 ตัวอักษร ≈ 1 นาที)`);
    setTab("scenes");
  }, [project.script, patch, toast, jumpTo]);

  const onSaveNow = useCallback(async () => {
    setBusy("save");
    const ok = await studio.saveNow();
    setBusy(null);
    toast(
      ok ? "บันทึกโปรเจกต์แล้ว" : "บันทึกไม่สำเร็จ — งานยังถูกเก็บสำรองไว้ในเครื่องนี้",
      ok ? "ok" : "error",
    );
  }, [studio, toast]);

  const onCreate = useCallback(async () => {
    setBusy("create");
    const row = await studio.startNew(newTitle.trim() || "หนังเรื่องใหม่", newGenre, newTarget);
    setBusy(null);
    if (row) toast(`สร้างโปรเจกต์ “${row.title}” แล้ว`);
    else toast("สร้างโปรเจกต์ไม่สำเร็จ — เก็บไว้ในเครื่องนี้ก่อน", "warn");
    jumpTo(0);
  }, [studio, newTitle, newGenre, newTarget, toast, jumpTo]);

  const onDuplicate = useCallback(async () => {
    setBusy("dup");
    const row = await studio.duplicateCurrent();
    setBusy(null);
    toast(row ? "สร้างสำเนาโปรเจกต์แล้ว" : "สร้างสำเนาไม่สำเร็จ", row ? "ok" : "warn");
  }, [studio, toast]);

  const onDelete = useCallback(async () => {
    if (!confirmDelete) {
      setConfirmDelete(true);
      window.setTimeout(() => setConfirmDelete(false), 5000);
      return;
    }
    setBusy("delete");
    const ok = await studio.removeCurrent();
    setBusy(null);
    setConfirmDelete(false);
    toast(ok ? "ลบโปรเจกต์แล้ว" : "ลบโปรเจกต์ไม่สำเร็จ", ok ? "ok" : "error");
  }, [confirmDelete, studio, toast]);

  const onRefresh = useCallback(async () => {
    setBusy("refresh");
    const list = await studio.refresh();
    setBusy(null);
    toast(list.length ? `โหลดรายการล่าสุดแล้ว ${list.length} โปรเจกต์` : "ยังไม่มีโปรเจกต์ที่บันทึกไว้", "ok");
  }, [studio, toast]);

  /* exports */
  const exportTxt = () => {
    const text =
      `${project.title}\nแนว: ${project.genre} | เป้าหมาย: ${project.target} นาที | รวมซีน: ${clock(total)} นาที\n\n` +
      `${project.script}\n\n--- ซีน ---\n` +
      scenes
        .map((s, i) => `ซีน ${i + 1}: ${s.title} (${s.duration} วินาที)\n${s.narration}\n`)
        .join("\n");
    downloadBlob(text, `${project.title || "movie"}.txt`);
    toast("ดาวน์โหลดบท .txt แล้ว");
  };

  const exportSrt = () => {
    downloadBlob(projectToSrt(project), `${project.title || "movie"}.srt`);
    toast("ดาวน์โหลดซับไตเติล .srt แล้ว");
  };

  const exportJson = () => {
    downloadBlob(
      JSON.stringify(project, null, 2),
      `${project.title || "movie"}.json`,
      "application/json",
    );
    toast("ดาวน์โหลดโปรเจกต์ .json แล้ว");
  };

  const runRender = useCallback(
    async (list: typeof scenes, label: string, filename: string) => {
      if (!canRenderVideo()) {
        toast("เบราว์เซอร์นี้ไม่รองรับการเรนเดอร์วิดีโอ — ลอง Chrome บนเดสก์ท็อป", "error");
        return;
      }
      if (!list.length) {
        toast("ยังไม่มีซีนให้เรนเดอร์", "warn");
        return;
      }
      stopRef.current = false;
      setRendering(true);
      setProgress(0);
      setProgressLabel(`กำลังเตรียมเรนเดอร์ ${label}…`);
      const duration = totalDuration(list);
      toast(
        `เริ่มเรนเดอร์ ${label} (${clock(duration)} นาที ที่ความเร็ว ${speed}x) — อย่าปิดแท็บนี้`,
        "warn",
      );
      try {
        const blob = await renderFilm({
          title: project.title,
          scenes: list,
          speed,
          onProgress: (pct, text) => {
            setProgress(pct);
            setProgressLabel(text);
          },
          shouldStop: () => stopRef.current,
        });
        const url = URL.createObjectURL(blob);
        setFiles((prev) => [{ id: `${filename}-${Date.now()}`, label, url, size: blob.size }, ...prev].slice(0, 6));
        setProgress(100);
        setProgressLabel(`เสร็จแล้ว • ${(blob.size / 1048576).toFixed(1)} MB`);
        toast(`เรนเดอร์ ${label} สำเร็จ (${(blob.size / 1048576).toFixed(1)} MB) — กดดาวน์โหลดด้านล่าง`, "ok");
        if (filename) downloadBlob(blob, filename, "video/webm");
      } catch (err) {
        toast(err instanceof Error ? err.message : "เรนเดอร์ไม่สำเร็จ", "error");
      } finally {
        setRendering(false);
      }
    },
    [project.title, speed, toast],
  );

  const onRenderFull = () => runRender(scenes, `เต็มเรื่อง ${clock(total)} นาที`, `${project.title || "movie"}-full.webm`);
  const onRenderAct = (act: number) => {
    const list = scenesOfAct(scenes, act);
    const duration = totalDuration(list);
    return runRender(list, `องก์ ${act} (${clock(duration)} นาที)`, `${project.title || "movie"}-act${act}.webm`);
  };

  const onStopRender = () => {
    stopRef.current = true;
    setProgressLabel("กำลังหยุด… ไฟล์ที่เรนเดอร์แล้วจะยังดาวน์โหลดได้");
    toast("หยุดการเรนเดอร์แล้ว", "warn");
  };

  const saveLabel =
    saveState === "saving"
      ? "กำลังบันทึก…"
      : saveState === "saved"
        ? "บันทึกแล้ว ✓"
        : saveState === "offline"
          ? "ออฟไลน์ — เก็บในเครื่องนี้"
          : "พร้อมใช้งาน";

  const stats = useMemo(
    () => [
      {
        label: "ความยาวรวมจากระยะซีน",
        value: `${clock(total)} นาที`,
        sub: `${clockLong(total)} / เป้า ${project.target}:00`,
        icon: Hourglass,
      },
      {
        label: "ตัวอักษรในบทหลัก",
        value: `${scriptChars.toLocaleString()} ตัว`,
        sub: `พากย์ ≈ ${estimateMinutes(project.script).toFixed(1)} นาที`,
        icon: Type,
      },
      {
        label: "ตัวอักษรในซีนทั้งหมด",
        value: `${sceneChars.toLocaleString()} ตัว`,
        sub: `พากย์ ≈ ${estimateMinutes(scenes.map((s) => s.narration).join("")).toFixed(1)} นาที • ${scenes.length} ซีน`,
        icon: Layers,
      },
      {
        label: "ถึงเป้าหมายหรือยัง",
        value: `${completion}%`,
        sub: isComplete ? "ครบเป้าหมายแล้ว ✓" : `ยังขาด ${clock(shortfall)}`,
        icon: Gauge,
      },
    ],
    [total, project.target, project.script, scriptChars, sceneChars, scenes, completion, targetSeconds, shortfall, isComplete],
  );

  if (loading) {
    return (
      <div className="relative z-10 flex min-h-screen items-center justify-center">
        <div className="glass flex items-center gap-3 rounded-2xl px-5 py-4 text-sm">
          <Loader2 className="h-4 w-4 animate-spin" />
          กำลังเปิดสตูดิโอ…
        </div>
      </div>
    );
  }

  return (
    <div className="relative z-10 min-h-screen" style={{ paddingTop: "var(--safe-area-inset-top)" }}>
      {/* header */}
      <header className="sticky top-0 z-40 border-b border-white/10 bg-[#07040f]/70 backdrop-blur-xl">
        <div className="mx-auto flex max-w-[1320px] flex-wrap items-center gap-3 px-4 py-3 sm:px-6">
          <div className="flex min-w-0 items-center gap-3">
            <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-[linear-gradient(135deg,#ffd479,#ff9ecb_45%,#8fdcff)] text-[#150a2c]">
              <Clapperboard className="h-5 w-5" />
            </span>
            <div className="min-w-0">
              <div className="truncate text-lg font-extrabold leading-tight">
                MovieMaker <span className="rainbow-text">Studio</span>
              </div>
              <div className="text-[11px] text-white/55">
                เขียนบท • ตัดซีน • พากย์ไทย • เรนเดอร์วิดีโอจริงบนเว็บ
              </div>
            </div>
          </div>

          <div className="ml-auto flex flex-wrap items-center gap-2">
            <span className="chip hidden sm:inline-flex">
              {online ? (
                <Cloud className="h-3.5 w-3.5 text-emerald-300" />
              ) : (
                <CloudOff className="h-3.5 w-3.5 text-amber-300" />
              )}
              {saveLabel}
            </span>
            {(["script", "scenes", "export"] as Tab[]).map((key) => (
              <button
                key={key}
                type="button"
                data-active={tab === key}
                onClick={() => setTab(key)}
                className="tab"
              >
                {key === "script" ? "1 • เขียนบท" : key === "scenes" ? "2 • ซีน & ไทม์ไลน์" : "3 • พรีวิว & ส่งออก"}
              </button>
            ))}
          </div>
        </div>
        <div className="rainbow-bar h-[2px] w-full opacity-80" />
      </header>

      <main className="mx-auto max-w-[1320px] space-y-5 px-4 py-5 sm:px-6">
        {error && (
          <div className="glass flex items-start gap-2 rounded-2xl border-amber-300/40 p-3 text-sm">
            <TriangleAlert className="mt-0.5 h-4 w-4 shrink-0 text-amber-300" />
            <span className="break-words">{error}</span>
          </div>
        )}

        {/* project bar */}
        <section className="glass rounded-3xl p-4 sm:p-5">
          <div className="flex flex-wrap items-end gap-3">
            <div className="min-w-[220px] flex-1">
              <label className="text-xs text-white/55">โปรเจกต์ที่กำลังทำ</label>
              <select
                className="field mt-1"
                value={project.id || ""}
                onChange={(event) => {
                  const row = rows.find((r) => r.id === event.target.value);
                  if (row) {
                    studio.openRow(row);
                    jumpTo(0);
                    toast(`เปิดโปรเจกต์ “${row.title}”`);
                  }
                }}
              >
                {!project.id && <option value="">— ยังไม่บันทึกบนเซิร์ฟเวอร์ —</option>}
                {rows.map((row) => (
                  <option key={row.id} value={row.id}>
                    {row.title} — {row.genre}
                  </option>
                ))}
              </select>
            </div>

            <div className="min-w-[200px] flex-1">
              <label className="text-xs text-white/55">ชื่อเรื่อง</label>
              <input
                className="field mt-1"
                value={project.title}
                placeholder="ชื่อหนังของคุณ"
                onChange={(event) => patch({ title: event.target.value })}
              />
            </div>

            <div>
              <label className="text-xs text-white/55">แนวหนัง</label>
              <select
                className="field mt-1"
                value={project.genre}
                onChange={(event) => patch({ genre: event.target.value })}
              >
                {GENRES.map((genre) => (
                  <option key={genre} value={genre}>
                    {genre}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="text-xs text-white/55">เป้าหมาย (นาที)</label>
              <select
                className="field mt-1"
                value={project.target}
                onChange={(event) => patch({ target: Number(event.target.value) })}
              >
                {[15, 30, 45, 60, 90].map((value) => (
                  <option key={value} value={value}>
                    {value} นาที{value === 60 ? " (1 ชม.)" : ""}
                  </option>
                ))}
              </select>
            </div>

            <button type="button" className="btn btn-primary" onClick={onSaveNow} disabled={busy === "save"}>
              {busy === "save" ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
              บันทึก
            </button>
            <button type="button" className="btn btn-ghost" onClick={onRefresh} disabled={busy === "refresh"}>
              {busy === "refresh" ? <Loader2 className="h-4 w-4 animate-spin" /> : <FolderOpen className="h-4 w-4" />}
              โหลดรายการ
            </button>
            <button type="button" className="btn btn-ghost" onClick={onDuplicate} disabled={busy === "dup"}>
              <Copy className="h-4 w-4" />
              สำเนา
            </button>
            <button
              type="button"
              className="btn btn-ghost text-rose-200"
              onClick={onDelete}
              disabled={busy === "delete"}
            >
              <Trash2 className="h-4 w-4" />
              {confirmDelete ? "กดอีกครั้งเพื่อยืนยัน" : "ลบ"}
            </button>
          </div>

          <div className="mt-4 flex flex-wrap items-end gap-3 border-t border-white/10 pt-4">
            <div className="min-w-[180px] flex-1">
              <label className="text-xs text-white/55">ชื่อโปรเจกต์ใหม่</label>
              <input className="field mt-1" value={newTitle} onChange={(event) => setNewTitle(event.target.value)} />
            </div>
            <div>
              <label className="text-xs text-white/55">แนว</label>
              <select className="field mt-1" value={newGenre} onChange={(event) => setNewGenre(event.target.value)}>
                {GENRES.map((genre) => (
                  <option key={genre} value={genre}>
                    {genre}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="text-xs text-white/55">เป้าหมาย</label>
              <select
                className="field mt-1"
                value={newTarget}
                onChange={(event) => setNewTarget(Number(event.target.value))}
              >
                {[15, 30, 45, 60, 90].map((value) => (
                  <option key={value} value={value}>
                    {value} นาที
                  </option>
                ))}
              </select>
            </div>
            <button type="button" className="btn btn-primary" onClick={onCreate} disabled={busy === "create"}>
              {busy === "create" ? <Loader2 className="h-4 w-4 animate-spin" /> : <Plus className="h-4 w-4" />}
              สร้างโปรเจกต์ใหม่
            </button>
            <button type="button" className="btn btn-primary" onClick={onLoadDemo} disabled={busy === "demo"}>
              {busy === "demo" ? <Loader2 className="h-4 w-4 animate-spin" /> : <Sparkles className="h-4 w-4" />}
              โหลดบทตัวอย่าง 1 ชม.
            </button>
            <button
              type="button"
              className="btn btn-ghost"
              onClick={() => {
                patch({ scenes: createDemoProject().scenes.slice(0, 1) });
                jumpTo(0);
                toast("รีเซ็ตเหลือซีนเปล่า 1 ซีนแล้ว", "warn");
              }}
            >
              <RotateCcw className="h-4 w-4" />
              ล้างซีน
            </button>
          </div>

          <div className="mt-4 grid grid-cols-2 gap-3 lg:grid-cols-4">
            {stats.map((stat) => (
              <div key={stat.label} className="glass-soft rounded-2xl p-3">
                <div className="flex items-center gap-1.5 text-[11px] text-white/55">
                  <stat.icon className="h-3.5 w-3.5" />
                  {stat.label}
                </div>
                <div className="mt-1 text-xl font-bold text-white sm:text-2xl">{stat.value}</div>
                <div className="text-[11px] text-white/50">{stat.sub}</div>
              </div>
            ))}
          </div>

          <div className="mt-3">
            <div className="h-2.5 overflow-hidden rounded-full bg-white/10">
              <div className="rainbow-bar h-full transition-[width] duration-300" style={{ width: `${completion}%` }} />
            </div>
            <div className="mt-2 flex flex-wrap items-center gap-2 text-xs">
              {isComplete ? (
                <span className="chip !border-emerald-300/40 !text-emerald-200">
                  <BookmarkCheck className="h-3.5 w-3.5" />
                  ครบเป้าหมายแล้ว — {clockLong(total)}
                </span>
              ) : (
                <span className="chip !border-amber-300/40 !text-amber-200">
                  <TriangleAlert className="h-3.5 w-3.5" />
                  ยังขาดอีก {clock(shortfall)} ถึง {project.target} นาที
                </span>
              )}
              <span className="chip">บทต้องการ ~{TARGET_CHARS.toLocaleString()} ตัวอักษรสำหรับ 60 นาที</span>
              <span className="chip">~{CHARS_PER_MINUTE} ตัวอักษร = 1 นาทีพากย์</span>
            </div>
          </div>
        </section>

        {/* ---------------- script tab ---------------- */}
        {tab === "script" && (
          <section className="animate-in grid gap-5 lg:grid-cols-[1fr_320px]">
            <div className="glass rounded-3xl p-4 sm:p-5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="flex items-center gap-2 text-lg font-bold">
                  <Type className="h-5 w-5 text-[#ffd479]" />
                  เขียนบท
                </h2>
                <div className="flex flex-wrap gap-2">
                  <button type="button" className="btn btn-primary" onClick={onLoadDemo} disabled={busy === "demo"}>
                    <Sparkles className="h-4 w-4" /> โหลดบทตัวอย่าง
                  </button>
                  <button type="button" className="btn btn-ghost" onClick={onParse}>
                    <WandSparkles className="h-4 w-4" /> แยกบทเป็นซีน
                  </button>
                </div>
              </div>
              <p className="mt-1 text-sm text-white/55">
                บทตัวอย่างมี 27 ซีน / 3 องก์ (องก์ละ ~20 นาที) ยาว 60 นาทีพอดี — บทที่แก้จะบันทึกอัตโนมัติทุกครั้งที่หยุดพิมพ์
              </p>
              <textarea
                value={project.script}
                onChange={(event) => patch({ script: event.target.value })}
                rows={18}
                placeholder={`INT. บ้านไม้เก่า - กลางคืน\nเขียนบทบรรยายของซีนแรกตรงนี้…\n\nEXT. ตลาดเช้า - เช้าตรู่\nเขียนบทของซีนถัดไปตรงนี้…`}
                className="field mt-3 min-h-[420px] resize-y text-[15px] leading-8"
              />
              <div className="mt-3 flex flex-wrap items-center gap-2 text-xs">
                <span className="chip">
                  {scriptChars.toLocaleString()} ตัวอักษร • พากย์ ≈ {estimateMinutes(project.script).toFixed(1)} นาที
                </span>
                <span className="chip">ซีนตั้งไว้รวม {clock(total)} นาที</span>
                <span className="chip">{project.script.length.toLocaleString()} ตัวอักษร</span>
                <button type="button" className="btn btn-ghost !py-1.5" onClick={exportTxt}>
                  <Download className="h-4 w-4" /> ดาวน์โหลดบท .txt
                </button>
              </div>
            </div>

            <aside className="space-y-4">
              <div className="glass rounded-3xl p-4">
                <h3 className="font-bold">โครง 3 องก์ • 60 นาที</h3>
                <ul className="mt-2 space-y-2 text-sm text-white/65">
                  <li>
                    <b className="text-[#ffd479]">องก์ 1 — 0:00–20:00</b> เปิดเรื่อง + ปม (ซีน 1–9)
                  </li>
                  <li>
                    <b className="text-[#ffd479]">องก์ 2 — 20:00–40:00</b> อุปสรรค + จุดต่ำสุด (ซีน 10–18)
                  </li>
                  <li>
                    <b className="text-[#ffd479]">องก์ 3 — 40:00–60:00</b> ไคลแมกซ์ + บทสรุป (ซีน 19–27)
                  </li>
                  <li>องก์ละ ~15,000 ตัวอักษร = ~20 นาที ที่ 750 ตัวอักษร/นาที</li>
                </ul>
              </div>
              <div className="glass rounded-3xl p-4">
                <h3 className="flex items-center gap-2 font-bold">
                  <Film className="h-4 w-4 text-[#ffd479]" /> วิธีเขียนให้ถึง 1 ชม.
                </h3>
                <ol className="mt-2 list-decimal space-y-2 pl-4 text-sm text-white/65">
                  <li>วางโครง 27 ซีน องก์ละ 9 ซีน ซีนละ 2–3 นาที</li>
                  <li>เขียนองก์ละประมาณ 15,000 ตัวอักษร</li>
                  <li>กด “แยกบทเป็นซีนอัตโนมัติ” แล้วปรับเวลาในแท็บซีน</li>
                  <li>พรีวิวด้วยเสียงพากย์ไทยก่อนส่งออก</li>
                </ol>
                <button type="button" className="btn btn-primary mt-3 w-full" onClick={onLoadDemo}>
                  โหลดบทตัวอย่าง 1 ชม.
                </button>
              </div>
            </aside>
          </section>
        )}

        {/* ---------------- scenes tab ---------------- */}
        {tab === "scenes" && (
          <section className="animate-in space-y-5">
            <div className="glass rounded-3xl p-4 sm:p-5">
              <h2 className="flex items-center gap-2 text-lg font-bold">
                <LayoutList className="h-5 w-5 text-[#ffd479]" /> ไทม์ไลน์ — แถบตามสัดส่วนเวลาจริง
              </h2>
              <div className="mt-3 flex flex-wrap gap-2 text-xs">
                <span className="chip">องก์ 1: 0:00–20:00</span>
                <span className="chip">องก์ 2: 20:00–40:00</span>
                <span className="chip">องก์ 3: 40:00–60:00</span>
                <span className="chip">รวม {clockLong(total)}</span>
              </div>
              <div className="mt-4 flex h-16 overflow-hidden rounded-xl border border-white/15 bg-black/30">
                {scenes.map((scene, i) => {
                  const palette = GRADIENTS[scene.gradient] ?? GRADIENTS[0];
                  return (
                    <button
                      key={scene.id}
                      type="button"
                      onClick={() => jumpTo(i)}
                      title={`${scene.title} — ${clock(scene.duration)}`}
                      className="relative h-full overflow-hidden text-left transition-opacity hover:opacity-80"
                      style={{
                        width: `${total ? (Number(scene.duration) / total) * 100 : 0}%`,
                        backgroundImage: `linear-gradient(135deg, ${palette.c[0]}, ${palette.c[1]}, ${palette.c[2]})`,
                      }}
                    >
                      <span className="absolute inset-0 p-1 text-[9px] font-semibold text-white drop-shadow sm:text-xs">
                        {i + 1}. {scene.title}
                      </span>
                    </button>
                  );
                })}
              </div>
              <div className="mt-2 flex justify-between text-[11px] text-white/45">
                <span>00:00:00</span>
                <span>
                  รวม {clockLong(total)} • เป้าหมาย {clockLong(targetSeconds)}
                </span>
                <span>{clockLong(targetSeconds)}</span>
              </div>
              {shortfall > 0 && (
                <div className="mt-3 flex items-start gap-2 rounded-xl border border-amber-300/35 bg-amber-300/10 p-3 text-sm">
                  <TriangleAlert className="mt-0.5 h-4 w-4 shrink-0 text-amber-300" />
                  ยังขาดอีก {clock(shortfall)} — เพิ่มซีนใหม่หรือเพิ่มระยะเวลาแต่ละซีนด้านล่าง
                </div>
              )}
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-lg font-bold">Storyboard — {scenes.length} ซีน</h2>
              <div className="flex gap-2">
                <button type="button" className="btn btn-primary" onClick={studio.addScene}>
                  <Plus className="h-4 w-4" /> เพิ่มซีน
                </button>
                <button
                  type="button"
                  className="btn btn-ghost"
                  onClick={() => {
                    setTab("export");
                  }}
                >
                  ไปพรีวิว <ChevronRight className="h-4 w-4" />
                </button>
              </div>
            </div>

            <div className="space-y-4">
              {scenes.map((scene, i) => {
                const palette = GRADIENTS[scene.gradient] ?? GRADIENTS[0];
                const start = scenes
                  .slice(0, i)
                  .reduce((sum, s) => sum + Number(s.duration || 0), 0);
                const chars = charCount(scene.narration);
                return (
                  <article key={scene.id} className="glass overflow-hidden rounded-3xl">
                    <div
                      className="flex flex-wrap items-start gap-3 p-4"
                      style={{
                        backgroundImage: `linear-gradient(90deg, ${palette.c[0]}ee, ${palette.c[1]}aa, ${palette.c[2]}55)`,
                      }}
                    >
                      <div className="grid h-12 w-12 shrink-0 place-items-center rounded-xl bg-black/40 text-xl font-extrabold">
                        {i + 1}
                      </div>
                      <div className="min-w-[200px] flex-1">
                        <label className="text-[11px] text-white/70">
                          หัวข้อซีน • องก์ {actOf(start)} • เริ่มที่ {clockLong(start)}
                        </label>
                        <input
                          className="field mt-1 !bg-black/40"
                          value={scene.title}
                          onChange={(event) => patchScene(scene.id, { title: event.target.value })}
                        />
                      </div>
                      <div className="w-[132px]">
                        <label className="text-[11px] text-white/70">ระยะเวลา (วินาที)</label>
                        <input
                          type="number"
                          min={5}
                          max={1800}
                          className="field mt-1 !bg-black/40"
                          value={scene.duration}
                          onChange={(event) =>
                            patchScene(scene.id, {
                              duration: Math.max(5, Math.min(1800, Number(event.target.value) || 5)),
                            })
                          }
                        />
                      </div>
                      <div className="w-[176px]">
                        <label className="text-[11px] text-white/70">โทนสี / พื้นหลัง</label>
                        <select
                          className="field mt-1 !bg-black/40"
                          value={scene.gradient}
                          onChange={(event) => patchScene(scene.id, { gradient: Number(event.target.value) })}
                        >
                          {GRADIENTS.map((gradient, gi) => (
                            <option key={gradient.name} value={gi}>
                              {gradient.name}
                            </option>
                          ))}
                        </select>
                      </div>
                      <div className="flex flex-wrap gap-1">
                        <button
                          type="button"
                          className="btn btn-primary !px-2 !py-2 !text-xs"
                          onClick={() => {
                            jumpTo(i);
                            setTab("export");
                            setPlaying(true);
                          }}
                        >
                          <Play className="h-3.5 w-3.5" /> เล่นซีนนี้
                        </button>
                        <button
                          type="button"
                          aria-label="ย้ายขึ้น"
                          className="btn btn-ghost !p-2"
                          disabled={i === 0}
                          onClick={() => studio.moveScene(i, -1)}
                        >
                          <ArrowUp className="h-4 w-4" />
                        </button>
                        <button
                          type="button"
                          aria-label="ย้ายลง"
                          className="btn btn-ghost !p-2"
                          disabled={i === scenes.length - 1}
                          onClick={() => studio.moveScene(i, 1)}
                        >
                          <ArrowDown className="h-4 w-4" />
                        </button>
                        <button
                          type="button"
                          aria-label="ลบซีน"
                          className="btn btn-ghost !p-2 text-rose-200"
                          onClick={() => studio.removeScene(scene.id)}
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </div>
                    <div className="grid gap-3 p-4 md:grid-cols-[1fr_220px]">
                      <div>
                        <label className="text-[11px] text-white/55">
                          บทบรรยาย / บทพากย์ ({chars.toLocaleString()} ตัวอักษร • พากย์ ≈{" "}
                          {clock((chars / CHARS_PER_MINUTE) * 60)})
                        </label>
                        <textarea
                          className="field mt-1"
                          rows={3}
                          value={scene.narration}
                          placeholder="บทพากย์ของซีนนี้…"
                          onChange={(event) => patchScene(scene.id, { narration: event.target.value })}
                        />
                      </div>
                      <div>
                        <label className="text-[11px] text-white/55">เสียงพากย์ของซีนนี้</label>
                        <select
                          className="field mt-1"
                          value={scene.voice}
                          onChange={(event) => patchScene(scene.id, { voice: event.target.value })}
                        >
                          <option value="">เสียงไทยอัตโนมัติ</option>
                          {voices.map((voice) => (
                            <option key={voice.voiceURI} value={voice.voiceURI}>
                              {voice.name} ({voice.lang})
                            </option>
                          ))}
                        </select>
                        <p className="mt-2 text-[11px] text-white/45">
                          ภาพพื้นหลังใช้ไล่สี + ข้อความ ไม่ต้องอัปโหลดภาพ วิดีโอจึงเรนเดอร์ได้เร็วและเสถียร
                        </p>
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          </section>
        )}

        {/* ---------------- export tab ---------------- */}
        {tab === "export" && (
          <section className="animate-in grid gap-5 lg:grid-cols-[1fr_340px]">
            <div className="space-y-5">
              <div className="glass rounded-3xl p-4 sm:p-5">
                <h2 className="flex items-center gap-2 text-lg font-bold">
                  <MonitorPlay className="h-5 w-5 text-[#ffd479]" /> พรีวิวหนัง
                </h2>
                <div className="mt-3 flex flex-wrap items-center gap-2">
                  <span className="text-sm text-white/60">ข้ามไปองก์:</span>
                  {[1, 2, 3].map((act) => (
                    <button key={act} type="button" className="btn btn-ghost !py-2" onClick={() => jumpToAct(act)}>
                      องก์ {act} • {act === 1 ? "0:00–20:00" : act === 2 ? "20:00–40:00" : "40:00–60:00"}
                    </button>
                  ))}
                </div>

                {current && (
                  <div className="mt-3">
                    <SceneCanvas scene={current} index={index} scenes={scenes} elapsed={elapsed} />
                  </div>
                )}

                <div className="mt-4 flex flex-wrap items-center gap-2">
                  <button type="button" className="btn btn-ghost" onClick={() => jumpTo(index - 1)}>
                    <SkipBack className="h-4 w-4" /> ซีนก่อน
                  </button>
                  <button
                    type="button"
                    className="btn btn-primary !px-5"
                    onClick={() => setPlaying((value) => !value)}
                  >
                    {playing ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4" />}
                    {playing ? "หยุด" : "เล่นพรีวิว"}
                  </button>
                  <button type="button" className="btn btn-ghost" onClick={() => jumpTo(index + 1)}>
                    ซีนถัดไป <SkipForward className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    className="btn btn-ghost"
                    onClick={() => {
                      jumpTo(0);
                      setPlaying(true);
                    }}
                  >
                    <RotateCcw className="h-4 w-4" /> เริ่มใหม่
                  </button>
                  <button type="button" className="btn btn-ghost" onClick={() => setFullscreen(true)}>
                    <Maximize2 className="h-4 w-4" /> เปิดเต็มจอ
                  </button>
                  <button
                    type="button"
                    className={`btn ${voiceOn ? "btn-primary" : "btn-ghost"}`}
                    onClick={() => setVoiceOn((value) => !value)}
                  >
                    <Volume2 className="h-4 w-4" /> เสียงพากย์ไทย {voiceOn ? "เปิด" : "ปิด"}
                  </button>
                </div>

                <div className="mt-3 flex flex-wrap items-center gap-2">
                  <span className="flex items-center gap-1 text-sm text-white/55">
                    <Gauge className="h-4 w-4" /> ความเร็วพากย์:
                  </span>
                  {[0.5, 1, 1.5, 2].map((value) => (
                    <button
                      key={value}
                      type="button"
                      className={`btn !px-3 !py-1.5 ${rate === value ? "btn-primary" : "btn-ghost"}`}
                      onClick={() => {
                        setRate(value);
                        spokenFor.current = "";
                      }}
                    >
                      {value}x
                    </button>
                  ))}
                  <span className="text-[11px] text-white/45">
                    ใช้เสียงระบบ th-TH ของเบราว์เซอร์ — ถ้าไม่มีเสียงไทยจะใช้เสียงใกล้เคียง
                  </span>
                </div>
              </div>

              <div className="glass rounded-3xl p-4 sm:p-5">
                <h2 className="text-lg font-bold">ส่งออกไฟล์จริง — รองรับหนังยาว 1 ชั่วโมง</h2>
                <p className="mt-1 text-sm text-white/55">
                  วิดีโอเรนเดอร์ด้วย Canvas + MediaRecorder (1280×720) แล้วดาวน์โหลดเป็นไฟล์ .webm
                  โดยตรงจากเบราว์เซอร์ เลือกเต็มเรื่องหรือแยกเป็น 3 องก์เพื่อให้ไฟล์เล็กลง
                </p>

                <div className="mt-4 flex flex-wrap gap-2">
                  <button
                    type="button"
                    className={`btn ${mode === "full" ? "btn-primary" : "btn-ghost"}`}
                    onClick={() => setMode("full")}
                  >
                    ก • เต็มเรื่อง {clock(total)}
                  </button>
                  <button
                    type="button"
                    className={`btn ${mode === "acts" ? "btn-primary" : "btn-ghost"}`}
                    onClick={() => setMode("acts")}
                  >
                    ข • แยกเป็นตอน องก์ละ ~20 นาที
                  </button>
                </div>

                <div className="mt-4 flex flex-wrap items-center gap-3">
                  <label className="text-sm text-white/70">ความเร็วเรนเดอร์</label>
                  <select
                    className="field !w-[170px]"
                    value={speed}
                    onChange={(event) => setSpeed(Number(event.target.value))}
                  >
                    {[1, 2, 4, 8].map((value) => (
                      <option key={value} value={value}>
                        {value}x {value === 1 ? "(ความยาวจริง)" : `(เร็วขึ้น ${value} เท่า)`}
                      </option>
                    ))}
                  </select>
                  <span className="text-[11px] text-white/45">
                    ไฟล์ที่ได้จะยาว = {clock(total)} ÷ {speed} ≈ {clock(total / speed)} นาที •{" "}
                    {rendering ? "กำลังเรนเดอร์…" : `ใช้เวลาราว ${clock((total / speed) * 1.1)}`}
                  </span>
                </div>

                {rendering && (
                  <div className="mt-4">
                    <div className="flex items-center justify-between text-sm">
                      <span className="flex items-center gap-1.5">
                        <Loader2 className="h-4 w-4 animate-spin" /> {progressLabel || "กำลังเรนเดอร์…"}
                      </span>
                      <b className="tabular-nums">{progress}%</b>
                    </div>
                    <div className="mt-2 h-3 overflow-hidden rounded-full bg-white/10">
                      <div className="rainbow-bar h-full transition-[width] duration-200" style={{ width: `${progress}%` }} />
                    </div>
                    <button type="button" className="btn btn-ghost mt-3" onClick={onStopRender}>
                      <Square className="h-3.5 w-3.5" /> หยุดเรนเดอร์
                    </button>
                  </div>
                )}

                {!rendering && progressLabel && (
                  <p className="mt-3 text-sm break-words text-[#ffd479]">{progressLabel}</p>
                )}

                <div className="mt-4 grid gap-2 sm:grid-cols-2">
                  {mode === "full" ? (
                    <button type="button" className="btn btn-primary !py-3" onClick={onRenderFull} disabled={rendering}>
                      <Film className="h-4 w-4" /> เรนเดอร์เต็มเรื่อง {clock(total)}
                    </button>
                  ) : (
                    <button
                      type="button"
                      className="btn btn-primary !py-3"
                      disabled={rendering}
                      onClick={async () => {
                        for (const act of [1, 2, 3]) {
                          if (stopRef.current) break;
                          await onRenderAct(act);
                        }
                      }}
                    >
                      <Layers className="h-4 w-4" /> เรนเดอร์ทั้ง 3 องก์ (ทีละไฟล์)
                    </button>
                  )}
                  <button type="button" className="btn btn-ghost !py-3" onClick={exportSrt}>
                    ส่งออกซับไตเติล .srt
                  </button>
                </div>

                {mode === "acts" && (
                  <div className="mt-2 grid gap-2 sm:grid-cols-3">
                    {[1, 2, 3].map((act) => {
                      const list = scenesOfAct(scenes, act);
                      return (
                        <button
                          key={act}
                          type="button"
                          className="btn btn-ghost !py-3"
                          disabled={rendering}
                          onClick={() => void onRenderAct(act)}
                        >
                          <span className="text-left">
                            ส่งออกองก์ {act}
                            <span className="block text-[11px] text-white/50">
                              {clock(totalDuration(list))} • {list.length} ซีน
                            </span>
                          </span>
                        </button>
                      );
                    })}
                  </div>
                )}

                <div className="mt-2 grid gap-2 sm:grid-cols-2">
                  <button type="button" className="btn btn-ghost !py-3" onClick={exportTxt}>
                    ส่งออกบท .txt
                  </button>
                  <button type="button" className="btn btn-ghost !py-3" onClick={exportJson}>
                    ส่งออกโปรเจกต์ .json
                  </button>
                </div>

                {files.length > 0 && (
                  <div className="mt-4 space-y-2">
                    {files.map((file) => (
                      <a
                        key={file.id}
                        href={file.url}
                        download={`${project.title || "movie"}-${file.label.replace(/[^\wก-๙-]+/g, "-")}.webm`}
                        className="btn btn-ghost flex w-full items-center justify-between !py-3"
                      >
                        <span className="flex items-center gap-2">
                          <Download className="h-4 w-4" /> ดาวน์โหลด {file.label}
                        </span>
                        <span className="text-[11px] text-white/50">{(file.size / 1048576).toFixed(1)} MB</span>
                      </a>
                    ))}
                  </div>
                )}

                <p className="mt-3 text-[11px] text-white/45">
                  เคล็ดลับ: ถ้าเครื่องเริ่มหน่วง ให้เรนเดอร์แยกเป็นองก์ องก์ละ ~20 นาที หรือใช้ความเร็ว 4x
                  แล้วค่อยนำไฟล์ไปรวมในโปรแกรมตัดต่อ
                </p>
              </div>
            </div>

            <aside className="space-y-4">
              <div className="glass rounded-3xl p-4">
                <h3 className="font-bold">เช็กลิสต์ก่อนส่งออก</h3>
                <ul className="mt-2 space-y-2 text-sm text-white/65">
                  <li>
                    {isComplete ? "✓" : "○"} ความยาว {clockLong(total)} / {clockLong(targetSeconds)}
                  </li>
                  <li>{total >= 3600 ? "✓" : "○"} ถึง 1 ชม. (3600 วินาที)</li>
                  <li>{scenes.every((s) => s.narration.trim()) ? "✓" : "○"} ทุกซีนมีบทบรรยาย</li>
                  <li>
                    {scriptChars >= TARGET_CHARS ? "✓" : "○"} บทครบ ~{TARGET_CHARS.toLocaleString()} ตัวอักษร (
                    {scriptChars.toLocaleString()} ตัว)
                  </li>
                  <li>{project.title.trim() ? "✓" : "○"} มีชื่อเรื่อง</li>
                  <li>{scenes.length} ซีน • {scenesOfAct(scenes, 1).length}/{scenesOfAct(scenes, 2).length}/{scenesOfAct(scenes, 3).length} ซีนต่อองก์</li>
                </ul>
                <button type="button" className="btn btn-ghost mt-3 w-full" onClick={() => setTab("scenes")}>
                  กลับไปแก้ซีน <ChevronRight className="h-4 w-4" />
                </button>
              </div>

              <div className="glass rounded-3xl p-4">
                <h3 className="font-bold">ไฟล์ที่ได้</h3>
                <p className="mt-2 text-sm text-white/65">
                  • .webm เต็มเรื่อง — วิดีโอ 1280×720 ยาว {clock(total)}
                  <br />• .webm องก์ 1/2/3 — ตอนละ ~20 นาที ไฟล์เล็กลง
                  <br />• .srt — ซับไตเติลตามเวลาแต่ละซีน
                  <br />• .txt — บทฉบับเต็มสำหรับเก็บสำรอง
                  <br />• .json — ข้อมูลโปรเจกต์สำหรับนำกลับมาใช้
                </p>
              </div>

              <div className="glass rounded-3xl p-4">
                <h3 className="font-bold">บันทึกโปรเจกต์</h3>
                <p className="mt-2 text-sm text-white/65">
                  งานบันทึกอัตโนมัติลงฐานข้อมูล Supabase เมื่อหยุดพิมพ์ และยังมีสำรองไว้ในเครื่องนี้
                  เผื่อเน็ตหลุด
                </p>
                <div className="mt-3 flex gap-2">
                  <button type="button" className="btn btn-primary flex-1" onClick={onSaveNow}>
                    บันทึกทันที
                  </button>
                  <button type="button" className="btn btn-ghost flex-1" onClick={onRefresh}>
                    โหลดที่บันทึกไว้
                  </button>
                </div>
              </div>
            </aside>
          </section>
        )}
      </main>

      <footer className="mx-auto max-w-[1320px] px-4 pb-10 pt-4 text-center text-[11px] text-white/40 sm:px-6">
        MovieMaker Studio • บันทึกโปรเจกต์ผ่าน Supabase • วิดีโอเรนเดอร์บนอุปกรณ์ของคุณ ไม่มีการอัปโหลดไฟล์
      </footer>

      {/* fullscreen preview */}
      {fullscreen && current && (
        <div className="fixed inset-0 z-50 overflow-y-auto bg-black/95">
          <div className="mx-auto flex min-h-full max-w-[1200px] flex-col justify-center gap-3 p-3 sm:p-6">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-sm text-[#ffd479]">
                พรีวิวเต็มจอ • {project.title} • ซีน {index + 1}/{scenes.length}
              </span>
              <button type="button" className="btn btn-ghost" onClick={() => setFullscreen(false)}>
                <X className="h-4 w-4" /> ปิดพรีวิว
              </button>
            </div>
            <SceneCanvas scene={current} index={index} scenes={scenes} elapsed={elapsed} fullscreen />
            <div className="flex flex-wrap justify-center gap-2">
              <button type="button" className="btn btn-ghost" onClick={() => jumpTo(index - 1)}>
                <SkipBack className="h-4 w-4" /> ก่อนหน้า
              </button>
              <button type="button" className="btn btn-primary" onClick={() => setPlaying((value) => !value)}>
                {playing ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4" />} {playing ? "หยุด" : "เล่น"}
              </button>
              <button type="button" className="btn btn-ghost" onClick={() => jumpTo(index + 1)}>
                ถัดไป <SkipForward className="h-4 w-4" />
              </button>
              {[1, 2, 3].map((act) => (
                <button key={act} type="button" className="btn btn-ghost" onClick={() => jumpToAct(act)}>
                  องก์ {act}
                </button>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
