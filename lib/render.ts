"use client";

import { GRADIENTS } from "./film";
import type { Scene } from "./types";

export type RenderOptions = {
  title: string;
  scenes: Scene[];
  /** 1 = realtime. Values > 1 produce a faster, shorter file. */
  speed: number;
  fps?: number;
  width?: number;
  height?: number;
  onProgress?: (pct: number, label: string) => void;
  shouldStop?: () => boolean;
};

const pickMime = () => {
  if (typeof MediaRecorder === "undefined") return "";
  const candidates = [
    "video/webm;codecs=vp9",
    "video/webm;codecs=vp8",
    "video/webm",
  ];
  return candidates.find((m) => MediaRecorder.isTypeSupported(m)) ?? "";
};

export const canRenderVideo = () =>
  typeof window !== "undefined" &&
  typeof MediaRecorder !== "undefined" &&
  typeof HTMLCanvasElement !== "undefined" &&
  typeof HTMLCanvasElement.prototype.captureStream === "function";

const wrapText = (
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number,
) => {
  const words = text.split(/\s+/).filter(Boolean);
  const lines: string[] = [];
  let line = "";
  for (const word of words) {
    const next = line ? `${line} ${word}` : word;
    if (ctx.measureText(next).width > maxWidth && line) {
      lines.push(line);
      line = word;
    } else {
      line = next;
    }
  }
  if (line) lines.push(line);
  return lines;
};

const roundRect = (
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
) => {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
};

const formatClock = (sec: number) => {
  const m = Math.floor(sec / 60);
  const s = Math.floor(sec % 60);
  return `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
};

/**
 * Renders the film to a .webm blob using canvas + MediaRecorder.
 * Duration follows the scene timings divided by `speed`.
 */
export async function renderFilm({
  title,
  scenes,
  speed,
  fps = 30,
  width = 1280,
  height = 720,
  onProgress,
  shouldStop,
}: RenderOptions): Promise<Blob> {
  if (!canRenderVideo()) {
    throw new Error(
      "เบราว์เซอร์นี้ไม่รองรับการเรนเดอร์วิดีโอ (ต้องมี MediaRecorder + canvas.captureStream)",
    );
  }
  if (!scenes.length) throw new Error("ยังไม่มีซีนให้เรนเดอร์");

  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("สร้าง Canvas ไม่สำเร็จ");

  const stream = canvas.captureStream(fps);
  const mime = pickMime();
  const recorder = new MediaRecorder(
    stream,
    mime
      ? { mimeType: mime, videoBitsPerSecond: 6_000_000 }
      : undefined,
  );
  const chunks: BlobPart[] = [];
  recorder.ondataavailable = (event) => {
    if (event.data.size > 0) chunks.push(event.data);
  };

  const finished = new Promise<Blob>((resolve) => {
    recorder.onstop = () => resolve(new Blob(chunks, { type: mime || "video/webm" }));
  });

  recorder.start(250);

  const total = scenes.reduce((sum, s) => sum + Number(s.duration || 0), 0) || 1;

  // pre-measure narration wrapping once (font is fixed per scene)
  const draw = (scene: Scene, index: number, elapsed: number, absolute: number) => {
    const palette = GRADIENTS[scene.gradient] ?? GRADIENTS[0];

    const bg = ctx.createLinearGradient(0, 0, width, height);
    bg.addColorStop(0, palette.c[0]);
    bg.addColorStop(0.55, palette.c[1]);
    bg.addColorStop(1, palette.c[2]);
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, width, height);

    // cinematic vignette
    const vig = ctx.createRadialGradient(
      width * 0.5,
      height * 0.42,
      height * 0.2,
      width * 0.5,
      height * 0.5,
      height * 0.95,
    );
    vig.addColorStop(0, "rgba(0,0,0,0)");
    vig.addColorStop(1, "rgba(0,0,0,0.72)");
    ctx.fillStyle = vig;
    ctx.fillRect(0, 0, width, height);

    // rainbow arc accent
    const arc = ctx.createLinearGradient(0, 0, width, 0);
    arc.addColorStop(0, "#ff5f6d");
    arc.addColorStop(0.3, "#ffc371");
    arc.addColorStop(0.55, "#7ef29d");
    arc.addColorStop(0.78, "#4ad6ff");
    arc.addColorStop(1, "#ff6ec7");
    ctx.globalAlpha = 0.9;
    ctx.fillStyle = arc;
    ctx.fillRect(0, 0, width * Math.min(1, absolute / total), 6);
    ctx.globalAlpha = 1;

    ctx.fillStyle = "rgba(255,255,255,0.9)";
    ctx.font = "600 18px Prompt, sans-serif";
    ctx.fillText("MOVIEMAKER STUDIO", 56, 66);

    ctx.fillStyle = "#ffd479";
    ctx.font = "500 16px Prompt, sans-serif";
    ctx.fillText(
      `ซีน ${index + 1}/${scenes.length}  •  องก์ ${
        absolute < 1200 ? 1 : absolute < 2400 ? 2 : 3
      }  •  ${formatClock(absolute)} / ${formatClock(total)}`,
      56,
      96,
    );

    // scene title
    ctx.fillStyle = "#ffffff";
    ctx.font = "800 48px Prompt, sans-serif";
    const titleLines = wrapText(ctx, scene.title, width - 112).slice(0, 2);
    titleLines.forEach((line, i) => ctx.fillText(line, 56, 172 + i * 58));

    // narration with progressive reveal
    ctx.font = "400 27px Prompt, sans-serif";
    const narration = scene.narration.trim();
    const words = narration.split(/\s+/).filter(Boolean);
    const revealRatio = Math.min(1, elapsed / Math.max(1, scene.duration));
    const visible = Math.max(1, Math.ceil(words.length * revealRatio));
    const shown = words.slice(0, visible).join(" ");
    const bodyLines = wrapText(ctx, shown, width - 112).slice(-8);
    const bodyTop = height - 118;
    ctx.fillStyle = "rgba(0,0,0,0.55)";
    roundRect(ctx, 40, bodyTop - bodyLines.length * 40 - 26, width - 80, bodyLines.length * 40 + 44, 18);
    ctx.fill();

    ctx.fillStyle = "rgba(255,255,255,0.94)";
    bodyLines.forEach((line, i) => {
      ctx.fillText(line, 56, bodyTop - (bodyLines.length - i - 1) * 40);
    });

    // progress bar
    const barY = height - 42;
    ctx.fillStyle = "rgba(255,255,255,0.22)";
    roundRect(ctx, 56, barY, width - 112, 8, 4);
    ctx.fill();
    const inner = ctx.createLinearGradient(56, 0, width - 112, 0);
    inner.addColorStop(0, "#ffd479");
    inner.addColorStop(0.5, "#ff9ecb");
    inner.addColorStop(1, "#8fdcff");
    ctx.fillStyle = inner;
    roundRect(ctx, 56, barY, Math.max(8, (width - 112) * (absolute / total)), 8, 4);
    ctx.fill();

    ctx.fillStyle = "rgba(255,255,255,0.7)";
    ctx.font = "500 15px Prompt, sans-serif";
    ctx.fillText(title.slice(0, 70), 56, barY - 16);
  };

  let elapsedTotal = 0;
  const started = performance.now();

  try {
    for (let i = 0; i < scenes.length; i += 1) {
      const scene = scenes[i];
      const duration = Math.max(0.6, Number(scene.duration || 0) / speed);
      const sceneStart = performance.now();
      let frame = 0;

      await new Promise<void>((resolve) => {
        const step = () => {
          if (shouldStop?.()) {
            resolve();
            return;
          }
          const local = (performance.now() - sceneStart) / 1000;
          const scaled = Math.min(scene.duration, local * speed);
          draw(scene, i, scaled, elapsedTotal + scaled);
          frame += 1;

          const pct = Math.min(100, Math.round(((elapsedTotal + scaled) / total) * 100));
          if (frame % 6 === 0) {
            onProgress?.(
              pct,
              `กำลังเรนเดอร์ซีน ${i + 1}/${scenes.length} • ${formatClock(
                elapsedTotal + scaled,
              )} / ${formatClock(total)}`,
            );
          }

          if (local >= duration) {
            resolve();
            return;
          }
          requestAnimationFrame(step);
        };
        requestAnimationFrame(step);
      });

      if (shouldStop?.()) break;
      elapsedTotal += scene.duration;
    }
  } finally {
    await new Promise((r) => setTimeout(r, 260));
    if (recorder.state !== "inactive") recorder.stop();
    stream.getTracks().forEach((t) => t.stop());
  }

  const blob = await finished;
  if (!blob.size) {
    const seconds = (performance.now() - started) / 1000;
    throw new Error(
      `เรนเดอร์ไม่สำเร็จ (ได้ไฟล์ว่าง หลัง ${seconds.toFixed(0)} วินาที) ลองลดจำนวนซีนหรือใช้ Chrome`,
    );
  }
  return blob;
}
