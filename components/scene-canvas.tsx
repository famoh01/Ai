"use client";

import { useMemo } from "react";
import { GRADIENTS, actOf, clock, totalDuration } from "@/lib/film";
import type { Scene } from "@/lib/types";

type Props = {
  scene: Scene;
  index: number;
  scenes: Scene[];
  elapsed: number;
  fullscreen?: boolean;
};

export function SceneCanvas({ scene, index, scenes, elapsed, fullscreen }: Props) {
  const palette = GRADIENTS[scene.gradient] ?? GRADIENTS[0];
  const total = Math.max(1, totalDuration(scenes));
  const before = scenes
    .slice(0, index)
    .reduce((sum, s) => sum + Number(s.duration || 0), 0);
  const absolute = before + elapsed;
  const act = actOf(before);

  const words = useMemo(
    () => scene.narration.split(/\s+/).filter(Boolean),
    [scene.narration],
  );
  const spoken = Math.floor(
    words.length * Math.min(1, elapsed / Math.max(1, scene.duration)),
  );

  return (
    <div
      className="relative isolate overflow-hidden rounded-3xl"
      style={{
        backgroundImage: `linear-gradient(135deg, ${palette.c[0]}, ${palette.c[1]} 55%, ${palette.c[2]})`,
        aspectRatio: "16 / 9",
      }}
    >
      <div className="absolute inset-0 bg-[radial-gradient(120%_90%_at_50%_15%,transparent_25%,rgba(0,0,0,.72)_100%)]" />
      <div className="rainbow-bar absolute inset-x-0 top-0 h-1 opacity-90" />
      <div className="absolute inset-0 flex flex-col p-4 sm:p-6 lg:p-8">
        <div className="flex items-center justify-between text-[10px] sm:text-xs">
          <span className="font-semibold tracking-[0.18em] text-white/70">
            MOVIEMAKER STUDIO
          </span>
          <span className="chip !border-white/20 !bg-black/25 !text-white/85">
            ซีน {index + 1}/{scenes.length} • องก์ {act}
          </span>
        </div>

        <h3
          className={`mt-3 font-extrabold leading-tight drop-shadow-[0_4px_18px_rgba(0,0,0,.55)] ${
            fullscreen ? "text-2xl sm:text-4xl" : "text-lg sm:text-2xl"
          }`}
        >
          {scene.title}
        </h3>

        <div className="mt-auto rounded-2xl bg-black/45 p-3 sm:p-4 backdrop-blur-sm">
          <p
            className={`flex flex-wrap gap-x-1 leading-relaxed ${
              fullscreen ? "text-sm sm:text-lg" : "text-[11px] sm:text-sm"
            }`}
          >
            {words.map((word, i) => (
              <span key={`${word}-${i}`} className={i < spoken ? "karaoke-on" : "text-white/85"}>
                {word}
              </span>
            ))}
          </p>
        </div>

        <div className="mt-3 flex items-center gap-2">
          <span className="text-[10px] tabular-nums text-white/70 sm:text-xs">
            {clock(absolute)} / {clock(total)}
          </span>
          <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-white/25">
            <div
              className="rainbow-bar h-full rounded-full transition-[width] duration-150"
              style={{ width: `${Math.min(100, (absolute / total) * 100)}%` }}
            />
          </div>
          <span className="text-[10px] tabular-nums text-white/70 sm:text-xs">
            ซีน {clock(elapsed)} / {clock(scene.duration)}
          </span>
        </div>
      </div>
    </div>
  );
}
