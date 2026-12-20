// Sea life that passes through the open water ahead as the run goes on: turtles, jellyfish, sharks and whales.
// The schedule comes from sim/wildlife; this file only draws it.
import { useMemo, useRef } from "react";
import * as THREE from "three";
import { getCharacter } from "../characters";
import { type Visitor, visitAt } from "../sim/wildlife";
import { buildCreature } from "./Creature";
import { merge } from "./geo";
import { ball, bodyGeo, softFin, swimMaterial, tint } from "./sculpt";
import { buildShark } from "./Shark";

export interface WildlifeApi {
  update: (distance: number, time: number) => void;
}

interface Model { parts: { geo: THREE.BufferGeometry; mat: THREE.Material }[]; scale: number; inner?: { position?: [number, number, number]; rotation?: [number, number, number]; scale?: number } }
interface Path { count: number; length: number; y: number; z: number; reach: number; gap: number; upright?: boolean }

/** How each visitor travels: how many can show at once, body length, height, distance ahead, how far off to each side it starts, spacing. */
const PATHS: Record<Visitor, Path> = {
  turtle: { count: 3, length: 4.6, y: 7.4, z: 22, reach: 44, gap: 7.5 },
  jelly: { count: 6, length: 2.6, y: 6.4, z: 26, reach: 46, gap: 4.4, upright: true },
  shark: { count: 3, length: 7.5, y: 8.4, z: 34, reach: 56, gap: 11 },
  whale: { count: 2, length: 24, y: 13, z: 62, reach: 92, gap: 20 },
};
const KINDS = Object.keys(PATHS) as Visitor[];

function buildWhale(): THREE.BufferGeometry {
  const back = new THREE.Color("#3d6f9e");
  const belly = new THREE.Color("#eaf3f6");
  const groove = new THREE.Color("#c3d6de");
  const fin = new THREE.Color("#35638f");
  const profile = (t: number) => (t < 0 ? 1 - 0.22 * Math.pow(-t, 3) : 1 - 0.82 * Math.pow(t, 1.3));
  const flat = (points: [number, number][], side: number) => softFin(points, 0.035).rotateZ((side * Math.PI) / 2);
  const paintFin = (g: THREE.BufferGeometry) => tint(g, (_x, _y, _z, o) => o.copy(fin));
  return merge([
    tint(bodyGeo(profile, 0.3, 0.29, 1, 26, 40), (x, y, z, o) => {
      const k = THREE.MathUtils.smoothstep(y, -0.1, 0.03);
      o.copy(belly).lerp(back, k);
      if (y < -0.06 && z < 0.1 && Math.sin(x * 95) > 0.3) o.lerp(groove, 0.8);
    }),
    ...[-1, 1].flatMap((side) => [
      paintFin(flat([[0, 0], [0.1, 0.42], [0.25, 0.5], [0.17, 0.2], [0.13, 0]], side).translate(0, 0.02, 0.9)),
      paintFin(flat([[0, 0], [0.14, 0.44], [0.27, 0.38], [0.17, 0]], side).rotateZ(side * 0.35).translate(-side * 0.24, -0.1, -0.38)),
      ball(0.03, side * 0.215, -0.03, -0.62, "#0b1a26"),
    ]),
    paintFin(softFin([[0, 0.2], [0.12, 0.32], [0.17, 0.2]], 0.03).translate(0, 0, 0.36)),
  ]);
}

/** Longest side of a model, used to bring every visitor to its intended size. */
function sizeOf(geo: THREE.BufferGeometry): number {
  geo.computeBoundingBox();
  const s = new THREE.Vector3();
  geo.boundingBox?.getSize(s);
  return Math.max(s.x, s.y, s.z, 0.001);
}

function useModels(): Record<Visitor, Model[]> {
  return useMemo(() => {
    const creature = (id: string, length: number): Model => {
      const b = buildCreature(getCharacter(id));
      const mat = swimMaterial(b.look);
      const parts = [{ geo: b.geo, mat }];
      if (b.faceGeo) parts.push({ geo: b.faceGeo, mat });
      const inner: NonNullable<Model["inner"]> = {};
      if (b.rotation) inner.rotation = b.rotation;
      if (b.scale !== undefined) inner.scale = b.scale;
      return { parts, scale: length / (sizeOf(b.geo) * (b.scale ?? 1)), inner };
    };
    const shark = buildShark();
    const sharkMat = swimMaterial({ wave: [0.3, 1.25, 4.5], range: [-0.5, 2.6, 0], flap: [0.1, 2.6, 0.75], rim: 0.45, roughness: 0.42 });
    const whale = buildWhale();
    return {
      turtle: [creature("mossy", PATHS.turtle.length), creature("amber", PATHS.turtle.length)],
      jelly: [creature("luna", PATHS.jelly.length), creature("petal", PATHS.jelly.length), creature("volt", PATHS.jelly.length)],
      shark: [{ parts: [{ geo: shark.body, mat: sharkMat }], scale: PATHS.shark.length / sizeOf(shark.body) }],
      whale: [{
        parts: [{ geo: whale, mat: swimMaterial({ flap: [0.16, 1.5, 0.3], wave: [0.02, 1.2, 1.4], range: [0, 1, 0], rim: 0.3, glow: 0.22, roughness: 0.5 }) }],
        scale: PATHS.whale.length / sizeOf(whale),
      }],
    };
  }, []);
}

const ease = (p: number) => p * p * (3 - 2 * p);

export function Wildlife({ api }: { api: WildlifeApi }) {
  const models = useModels();
  const groups = useRef<Record<string, THREE.Group | null>>({});
  const warm = useRef(0);

  api.update = (distance, time) => {
    // Draw every visitor once at the start so nothing hitches the first time one swims in.
    const warming = warm.current < 3;
    warm.current += 1;
    const visit = warming ? null : visitAt(distance);
    for (const kind of KINDS) {
      const path = PATHS[kind];
      const showing = visit?.kind === kind ? Math.min(path.count, kind === "jelly" ? visit.group * 2 : visit.group) : 0;
      for (let i = 0; i < path.count; i++) {
        const g = groups.current[`${kind}${i}`];
        if (!g) continue;
        if (warming) {
          g.visible = true;
          g.position.set((i - 1) * 3, 6 + KINDS.indexOf(kind) * 1.5, -40);
          g.scale.setScalar(0.02);
          continue;
        }
        g.visible = i < showing;
        if (!visit || !g.visible) continue;
        const dir = visit.n % 2 ? 1 : -1;
        const lead = dir * (-path.reach + 2 * path.reach * (path.upright ? visit.progress : ease(visit.progress) * 0.35 + visit.progress * 0.65));
        const row = i % 2 ? 1 : -1;
        const size = kind === "whale" && i > 0 ? 0.55 : 1 - (i % 3) * 0.08;
        g.scale.setScalar(size);
        if (path.upright) {
          // A bloom of jellies drifts through, each pulsing up and down at its own pace.
          g.position.set(lead - dir * (i * path.gap - 8), path.y + row * 1.6 + Math.sin(time * 0.9 + i * 1.7) * 0.9, -path.z - (i % 3) * 5);
          g.rotation.set(Math.sin(time * 0.6 + i) * 0.12, 0, Math.sin(time * 0.5 + i * 2) * 0.15);
        } else {
          g.position.set(lead - dir * i * path.gap, path.y + row * i * 0.9 + Math.sin(time * 0.7 + i * 2.1) * 0.5, -path.z - i * 3);
          g.rotation.set(Math.sin(time * 0.7 + i * 2.1 + 1.2) * 0.07, (-dir * Math.PI) / 2 + dir * 0.18, Math.sin(time * 0.5 + i) * 0.06);
        }
      }
    }
  };

  return (
    <>
      {KINDS.flatMap((kind) =>
        Array.from({ length: PATHS[kind].count }, (_, i) => {
          const list = models[kind];
          const model = list[i % list.length];
          if (!model) return null;
          return (
            <group key={`${kind}${i}`} ref={(g) => { groups.current[`${kind}${i}`] = g; }}>
              <group scale={model.scale}>
                <group rotation={model.inner?.rotation ?? [0, 0, 0]} scale={model.inner?.scale ?? 1}>
                  {model.parts.map((p, k) => (
                    <mesh key={k} geometry={p.geo} material={p.mat} frustumCulled={false} />
                  ))}
                </group>
              </group>
            </group>
          );
        }),
      )}
    </>
  );
}
