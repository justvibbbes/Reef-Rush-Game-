import { useEffect, useRef } from "react";
import { Canvas } from "@react-three/fiber";
import { audioLevels, unlockAudio } from "./audio";
import { act, closeGoals, game, loadSaved, play, togglePause } from "./session";
import { Scene } from "./scene/Scene";
import { Overlay } from "./ui/Overlay";
import { ui } from "./ui/store";

const KEYS: Record<string, "left" | "right" | "up" | "down"> = {
  ArrowLeft: "left", KeyA: "left",
  ArrowRight: "right", KeyD: "right",
  ArrowUp: "up", KeyW: "up", Space: "up",
  ArrowDown: "down", KeyS: "down",
};
const SWIPE = 22;

export default function Game() {
  const wrap = useRef<HTMLDivElement>(null);
  const touch = useRef<{ id: number; x: number; y: number; used: boolean } | null>(null);

  useEffect(() => {
    loadSaved();
    const onKey = (e: KeyboardEvent) => {
      if (e.repeat) return;
      const s = ui.get();
      const target = e.target as HTMLElement | null;
      const onControl = !!target?.closest("button, [role=tab], a, input");
      if (s.goalsOpen) {
        if (e.code === "Escape") closeGoals();
        return;
      }
      if (s.phase !== "running") {
        if ((e.code === "Space" || e.code === "Enter") && !s.shopOpen && !onControl) {
          e.preventDefault();
          play();
        }
        return;
      }
      if (e.code === "KeyP" || e.code === "Escape") {
        togglePause();
        return;
      }
      const action = KEYS[e.code];
      if (action) {
        e.preventDefault();
        act(action);
      }
    };
    // Music starts on the first tap or key anywhere, menus included.
    window.addEventListener("pointerdown", unlockAudio, true);
    window.addEventListener("touchstart", unlockAudio, true);
    window.addEventListener("keydown", unlockAudio, true);
    // Dev-only hooks for checks: see src/game/DEV-HOOKS.md.
    if (import.meta.env.DEV) Object.assign(window, { __reefAudio: audioLevels, __game: game });
    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("keydown", onKey);
      window.removeEventListener("pointerdown", unlockAudio, true);
      window.removeEventListener("keydown", unlockAudio, true);
    };
  }, []);

  return (
    <div
      ref={wrap}
      className="fixed inset-0 touch-none overflow-hidden bg-background select-none"
      onPointerDown={(e) => {
        touch.current = { id: e.pointerId, x: e.clientX, y: e.clientY, used: false };
      }}
      onPointerMove={(e) => {
        const t = touch.current;
        if (!t || t.id !== e.pointerId || t.used) return;
        const dx = e.clientX - t.x;
        const dy = e.clientY - t.y;
        if (Math.abs(dx) < SWIPE && Math.abs(dy) < SWIPE) return;
        t.used = true;
        if (Math.abs(dx) > Math.abs(dy)) act(dx > 0 ? "right" : "left");
        else act(dy > 0 ? "down" : "up");
      }}
      onPointerUp={() => {
        touch.current = null;
      }}
      onPointerCancel={() => {
        touch.current = null;
      }}
    >
      <Canvas shadows dpr={[1, 1.5]} gl={{ antialias: true, toneMappingExposure: 1.24 }} camera={{ fov: 58, near: 0.5, far: 300, position: [2.7, 1.9, -3.5] }}>
        <Scene
          onReady={() => {
            if (wrap.current) wrap.current.dataset["sceneReady"] = "1";
          }}
        />
      </Canvas>
      <Overlay />
    </div>
  );
}
