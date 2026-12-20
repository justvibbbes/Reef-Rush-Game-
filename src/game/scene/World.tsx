// The reef: sea floor, paved track, scenery chunks with landmarks, fish schools, bubbles and light shafts.
import { useLayoutEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import {
  bubbleTexture, causticTexture, jitter, merge, paint, pathTexture, recolor, rng, sandTexture, shadeY, shared, rayTexture, surfaceDataTexture, surfaceUv,
} from "./geo";
import { bodyGeo, softFin } from "./sculpt";
import { Wildlife, type WildlifeApi } from "./Wildlife";

export const FOG_COLOR = "#2a9cc4";
const CHUNK = 70;
const CHUNKS = 3;
const SPAN = CHUNK * CHUNKS;
const FLOOR_LEN = 280;
const SAND_TILE = 10;
const PATH_TILE = 8;
const SPECKS = 320;
const BUBBLES = 110;
const SCHOOLS = 9;
const SIDE_SCHOOLS = 4;
const PER_SCHOOL = 10;
const CROSS = 96;
const FISH = SCHOOLS * PER_SCHOOL;
const FISH_RANGE = 114;

export interface WorldApi {
  update: (scroll: number, time: number, dt: number, speed: number, distance: number) => void;
}

const ROCK_COLORS = ["#617487", "#7a8197", "#596e81", "#81849b"];
const KELP_COLORS = ["#398f68", "#57ac7b", "#287d63", "#86b55a"];
const CLIFF_COLORS = ["#526f8e", "#697b9a", "#4c708c", "#778aa3"];
const STAR_COLORS = ["#ff7a3c", "#ff5d8f", "#ffc21f", "#c77bff"];
const SHELL_COLORS = ["#ffe3ee", "#fff3d6", "#ffffff", "#ffe0c8"];
const LANE_SHELL_COLORS = ["#ffffff", "#ffb3c9"];
const KERB_COLORS = ["#c8c0aa", "#a9b0ac", "#d6cdb6", "#b4ab98"];
const RUIN_COLORS = ["#ddd5bd", "#cdd0c0", "#e4d9c2"];
const PEBBLE_COLORS = ["#8f9aa6", "#b9a98c", "#6f7f8f", "#d8cbb0"];
const RUNE_COLORS = ["#7bf8e0", "#9fe4ff"];

interface Spot { x: number; z: number; s: number; h?: number; y?: number; ry?: number; rz?: number; color: string }
interface Layer { key: string; geo: GeoKey; cap: number; mat: "smooth" | "cliff" | "double" | "kelp" | "glow"; shadow: boolean }

const pick = (r: () => number, list: readonly string[]) => list[Math.floor(r() * list.length)] ?? "#ffffff";

const LAYERS: Layer[] = [
  { key: "coral", geo: "coral", cap: 90, mat: "smooth", shadow: false },
  { key: "dome", geo: "dome", cap: 60, mat: "smooth", shadow: false },
  { key: "sponge", geo: "sponge", cap: 60, mat: "double", shadow: false },
  { key: "fan", geo: "fan", cap: 60, mat: "smooth", shadow: false },
  { key: "rock", geo: "rock", cap: 80, mat: "smooth", shadow: true },
  { key: "kelp", geo: "kelp", cap: 90, mat: "kelp", shadow: false },
  { key: "star", geo: "star", cap: 30, mat: "smooth", shadow: false },
  { key: "shell", geo: "shell", cap: 30, mat: "smooth", shadow: false },
  { key: "cliff", geo: "cliff", cap: 54, mat: "cliff", shadow: false },
  { key: "giant", geo: "giantKelp", cap: 16, mat: "kelp", shadow: false },
  { key: "pillar", geo: "pillar", cap: 6, mat: "smooth", shadow: true },
  { key: "stump", geo: "stump", cap: 4, mat: "smooth", shadow: true },
  { key: "arch", geo: "arch", cap: 4, mat: "smooth", shadow: true },
  { key: "rune", geo: "rune", cap: 40, mat: "glow", shadow: false },
  { key: "pebble", geo: "pebble", cap: 48, mat: "smooth", shadow: false },
  { key: "ledge", geo: "rock", cap: 48, mat: "cliff", shadow: false },
  { key: "crystal", geo: "crystal", cap: 48, mat: "glow", shadow: false },
  { key: "kerb", geo: "kerb", cap: 70, mat: "smooth", shadow: false },
  { key: "lane", geo: "shell", cap: 70, mat: "smooth", shadow: false },
];

// The reef beside the track is planted on an even grid: columns at set distances
// from the track, rows at a steady step, each plant nudged a little so it reads as grown.
type Kind = "coral" | "rock" | "dome" | "kelp" | "sponge" | "fan" | "star" | "shell";
const COLS = [5.4, 7.8, 10.6, 14, 18, 23] as const;
const ROWS = 18;
const COL_KINDS: Kind[][] = [
  ["shell", "dome", "star", "sponge", "coral"],
  ["coral", "sponge", "dome", "fan", "kelp"],
  ["kelp", "coral", "fan", "sponge", "rock"],
  ["coral", "kelp", "rock", "fan", "kelp"],
  ["rock", "kelp", "coral", "kelp"],
  ["rock", "kelp", "rock", "coral"],
];
const PALETTE: Record<Kind, readonly string[]> = {
  coral: ["#ed4166", "#f76b79", "#db4287"], dome: ["#cc507f", "#ed7993", "#b7498c"],
  sponge: ["#8956d8", "#a470e4", "#7251b8"], fan: ["#ea704f", "#f89c65", "#e4575c"],
  rock: ROCK_COLORS, kelp: KELP_COLORS, star: STAR_COLORS, shell: SHELL_COLORS,
};
const SIZE: Record<Kind, (col: number) => number> = {
  coral: (c) => 1 + c * 0.3,
  dome: (c) => 0.85 + c * 0.25,
  sponge: (c) => 0.9 + c * 0.2,
  fan: (c) => 0.9 + c * 0.2,
  kelp: (c) => 0.6 + c * 0.18,
  rock: (c) => 0.7 + c * c * 0.15,
  star: () => 0.85,
  shell: () => 1.1,
};
/** Clear ground kept around each landmark, by geometry. */
const CLEAR: Record<string, number> = { ship: 7.5, ruins: 6.2, chest: 3.8 };
const LANE_STEP = 2;
const KERB_STEP = 2;
const RUNE_STEP = 4;
/** Ancient ruins stand in a row in the mid-ground, parallel to the track and never over it. */
const RUIN_X = 12.6;
const RUIN_SLOTS = 5;
const RUIN_PATTERN = ["pillar", "arch", "stump", null, "pillar"] as const;
/** Canyon tiers from the reef outward: distance from the track, height and footprint. */
const TIERS = [{ x: 23, h: 6.5, s: 5.8 }, { x: 32, h: 13, s: 6.6 }, { x: 42, h: 21, s: 7.8 }] as const;

function layout(index: number): Record<string, Spot[]> {
  const r = rng(101 + index * 37);
  const out: Record<string, Spot[]> = {};
  const add = (key: string, spot: Spot) => {
    (out[key] ??= []).push(spot);
  };
  const marks = LANDMARKS[index] ?? [];
  const zones: { x: number; z: number; rad: number }[] = marks.map((m) => ({ x: m.position[0], z: m.position[2], rad: CLEAR[m.geo] ?? 4 }));
  const ruins: typeof zones = [];
  for (const side of [-1, 1]) for (let k = 0; k < RUIN_SLOTS; k++) {
    const kind = RUIN_PATTERN[(k + index * 2 + (side > 0 ? 2 : 0)) % RUIN_PATTERN.length];
    const x = side * RUIN_X;
    const z = -(k + 0.5) * CHUNK / RUIN_SLOTS;
    if (!kind || zones.some((m) => Math.hypot(x - m.x, z - m.z) < m.rad + 2.5)) continue;
    add(kind, { x, z, s: 1, h: 1, ry: side > 0 ? 0 : Math.PI, color: pick(r, RUIN_COLORS) });
    ruins.push({ x, z, rad: kind === "arch" ? 3.7 : 2 });
  }
  zones.push(...ruins);
  for (const side of [-1, 1]) {
    COLS.forEach((cx, col) => {
      const kinds = COL_KINDS[col] ?? [];
      let last: Kind | undefined;
      for (let row = 0; row < ROWS; row++) {
        const z = -((row + (col % 2 ? 0.75 : 0.25) + (r() - 0.5) * 0.3) / ROWS) * CHUNK;
        const x = side * (cx + (r() - 0.5) * (0.6 + col * 0.25));
        let kind = kinds[Math.floor(r() * kinds.length)] ?? "coral";
        if (kind === last) kind = kinds[(kinds.indexOf(kind) + 1) % kinds.length] ?? kind;
        const size = SIZE[kind](col) * (0.88 + r() * 0.24);
        const color = pick(r, PALETTE[kind]);
        last = kind;
        if (zones.some((m) => Math.hypot(x - m.x, z - m.z) < m.rad)) continue;
        add(kind, { x, z, s: size, color });
      }
    });
  }
  // Three outward-leaning canyon tiers, each taller than the one in front, with ledges between them.
  for (const side of [-1, 1]) for (let row = 0; row < 9; row++) {
    const z = -(row + 0.5) * CHUNK / 9;
    TIERS.forEach((tier, n) => {
      const x = side * tier.x;
      add("cliff", { x, z: z - n * 2.4, s: tier.s + r() * 1.1, h: tier.h + r() * (3 + n * 1.5),
        ry: side > 0 ? 0 : Math.PI, rz: -(0.07 + r() * 0.07), color: pick(r, CLIFF_COLORS) });
      if (n < 2) add("ledge", { x: x - side * 2.5, z, y: n ? 5.5 : 2.5, s: 3 + r() * 1.3, h: 0.9 + r() * 0.5, ry: r() * 0.3, color: pick(r, ROCK_COLORS) });
    });
    if (row % 2 === 0) {
      add("crystal", { x: side * (19 + r() * 2), z: z + 1, y: 2.8, s: 0.6 + r() * 0.4, color: row % 4 ? "#7bf8e0" : "#aa91ff" });
      add("crystal", { x: side * (9 + r() * 3), z: z - 2, s: 0.4 + r() * 0.35, color: "#6ff5de" });
    }
  }
  // Giant kelp stalks rise in front of the first canyon tier.
  for (const side of [-1, 1]) for (let row = 0; row < 7; row++) {
    const s = 1.8 + r() * 0.7;
    add("giant", { x: side * (16.6 + r() * 2.2), z: -(row + 0.5 + (r() - 0.5) * 0.4) * CHUNK / 7, s, h: s, color: pick(r, KELP_COLORS) });
  }
  // Weathered stone curbs along both edges, shells and glowing runes along the lane dividers, at a steady step.
  for (let k = 0; k < CHUNK / KERB_STEP; k++) {
    for (const side of [-1, 1]) {
      add("kerb", { x: side * 3.98, z: -(k + 0.5) * KERB_STEP, s: 1, h: 0.8 + r() * 0.5, ry: (r() - 0.5) * 0.07, color: pick(r, KERB_COLORS) });
    }
  }
  for (let k = 0; k < CHUNK / LANE_STEP; k++) {
    for (const side of [-1, 1]) {
      add("lane", { x: side * 1.15, z: -k * LANE_STEP, s: 0.92, h: 0.92, ry: 0, color: LANE_SHELL_COLORS[k % 2] ?? "#ffffff" });
    }
  }
  for (let k = 0; k < CHUNK / RUNE_STEP; k++) {
    for (const side of [-1, 1]) {
      add("rune", { x: side * 1.15, z: -k * RUNE_STEP - 1, s: 1, h: 1, ry: (k % 2) * Math.PI, color: RUNE_COLORS[k % 2] ?? "#7bf8e0" });
    }
  }
  for (let k = 0; k < 44; k++) {
    const side = k % 2 ? 1 : -1;
    const s = 0.4 + r() * 0.5;
    add("pebble", { x: side * (4.5 + r() * 0.75), z: -((k + r()) / 44) * CHUNK, s, h: s, color: pick(r, PEBBLE_COLORS) });
  }
  return out;
}

/** A scallop shell lying flat: hinge at +z, ribbed fan opening toward -z. */
function scallop(): THREE.BufferGeometry {
  const g = new THREE.PlaneGeometry(2, 1, 27, 6);
  const pos = g.getAttribute("position");
  const col = new Float32Array(pos.count * 3);
  const cream = new THREE.Color("#fff6ea");
  const blush = new THREE.Color("#f29bb4");
  const c = new THREE.Color();
  for (let i = 0; i < pos.count; i++) {
    const u = pos.getX(i);
    const v = pos.getY(i) + 0.5;
    const rib = 0.5 + 0.5 * Math.cos(u * Math.PI * 9);
    const ang = u * 1.2;
    const rad = v * 0.5 * (1 + 0.05 * rib * v);
    const lift = Math.pow(Math.sin(Math.min(1, v * 1.05) * Math.PI), 0.6) * 0.15 * (0.7 + 0.3 * rib) * (1 - 0.35 * u * u);
    pos.setXYZ(i, Math.sin(ang) * rad, 0.03 + lift, 0.22 - Math.cos(ang) * rad);
    c.copy(blush).lerp(cream, 0.25 + 0.75 * rib).multiplyScalar(0.72 + 0.28 * v);
    col.set([c.r, c.g, c.b], i * 3);
  }
  g.setAttribute("color", new THREE.BufferAttribute(col, 3));
  g.computeVertexNormals();
  const n = g.getAttribute("normal");
  let up = 0;
  for (let i = 0; i < n.count; i++) up += n.getY(i);
  if (up < 0) {
    const idx = g.getIndex();
    if (idx) {
      for (let i = 0; i < idx.count; i += 3) {
        const a = idx.getX(i);
        idx.setX(i, idx.getX(i + 1));
        idx.setX(i + 1, a);
      }
    }
    g.computeVertexNormals();
  }
  const flat = g.toNonIndexed();
  flat.deleteAttribute("uv");
  return merge([flat, paint(new THREE.SphereGeometry(0.07, 10, 8).scale(1.7, 0.7, 0.8).translate(0, 0.06, 0.22), "#f2c3cf")]);
}

type Geos = ReturnType<typeof useGeometries>;
type GeoKey = keyof Geos;

function useGeometries() {
  return useMemo(() => {
    const W = "#ffffff";
    // Staghorn coral: three trunks that fork twice, tapering to pale tips.
    const coral = (() => {
      const r = rng(7);
      const up = new THREE.Vector3(0, 1, 0);
      const q = new THREE.Quaternion();
      const parts: THREE.BufferGeometry[] = [];
      const grow = (from: THREE.Vector3, dir: THREE.Vector3, len: number, rad: number, depth: number) => {
        const end = from.clone().addScaledVector(dir, len);
        const g = new THREE.CylinderGeometry(rad * 0.64, rad, len, 6, 1, true).translate(0, len / 2, 0);
        g.applyQuaternion(q.setFromUnitVectors(up, dir)).translate(from.x, from.y, from.z);
        parts.push(paint(g, W));
        if (depth === 0) {
          parts.push(paint(new THREE.SphereGeometry(rad * 0.8, 6, 4).translate(end.x, end.y, end.z), "#ffe9d6"));
          return;
        }
        const turn = r() * Math.PI;
        for (let k = 0; k < 2; k++) {
          const a = turn + k * Math.PI + (r() - 0.5) * 0.8;
          const next = dir.clone().add(new THREE.Vector3(Math.cos(a) * 0.75, 0.25, Math.sin(a) * 0.75)).normalize();
          grow(end, next, len * (0.7 + r() * 0.12), rad * 0.68, depth - 1);
        }
      };
      for (let k = 0; k < 3; k++) {
        const a = (k / 3) * Math.PI * 2 + 0.4;
        grow(new THREE.Vector3(Math.cos(a) * 0.1, 0, Math.sin(a) * 0.1), new THREE.Vector3(Math.cos(a) * 0.38, 1, Math.sin(a) * 0.38).normalize(), 0.62, 0.125, 2);
      }
      return shadeY(merge(parts), 0.6, 1.12);
    })();
    const rock = shadeY(paint(jitter(new THREE.IcosahedronGeometry(1, 2), 0.2).scale(1.15, 0.65, 0.9).translate(0, 0.42, 0), W), 0.72, 1.08);
    // Brain coral: a dome carved with winding ridges and dark grooves.
    const maze = (x: number, y: number, z: number) => {
      const u = Math.atan2(z, x);
      const v = Math.acos(THREE.MathUtils.clamp(y / Math.max(1e-4, Math.hypot(x, y, z)), -1, 1));
      return 0.5 + 0.5 * Math.sin(u * 7 + Math.sin(v * 9) * 2.2 + Math.sin(u * 3) * 1.3 + v * 4);
    };
    const brain = new THREE.SphereGeometry(0.7, 26, 12, 0, Math.PI * 2, 0, Math.PI / 2);
    {
      const pos = brain.getAttribute("position");
      for (let i = 0; i < pos.count; i++) {
        const x = pos.getX(i), y = pos.getY(i), z = pos.getZ(i);
        const k = 1 + (maze(x, y, z) - 0.5) * 0.13;
        pos.setXYZ(i, x * k, y * k, z * k);
      }
      brain.computeVertexNormals();
    }
    const dome = shadeY(recolor(paint(brain, W), (x, y, z, c) => {
      c.multiplyScalar(0.56 + 0.5 * Math.pow(maze(x, y, z), 1.5));
    }), 0.75, 1.08);
    const blade = softFin([[0, 0], [-0.22, 1], [-0.13, 2.5], [-0.26, 4], [0, 6], [0.25, 4.1], [0.12, 2.7], [0.22, 1]], 0.018).rotateY(Math.PI / 2);
    const kelp = shadeY(merge([paint(blade.clone(), W), paint(blade.clone().rotateY(Math.PI / 2), W)]), 0.62, 1.25);
    const tube = (x: number, z: number, h: number, lean: number) =>
      merge([
        paint(new THREE.CylinderGeometry(0.24, 0.15, h, 12, 2, true).translate(0, h / 2, 0).rotateZ(lean).translate(x, 0, z), W),
        paint(new THREE.TorusGeometry(0.225, 0.045, 6, 16).rotateX(Math.PI / 2).translate(0, h, 0).rotateZ(lean).translate(x, 0, z), "#ffe1cb"),
        paint(new THREE.CircleGeometry(0.19, 12).rotateX(-Math.PI / 2).translate(0, h - 0.14, 0).rotateZ(lean).translate(x, 0, z), "#482c66"),
      ]);
    const sponge = shadeY(merge([tube(0, 0, 1.5, 0), tube(0.34, 0.1, 1.05, -0.3), tube(-0.3, 0.14, 0.9, 0.32), tube(0.05, -0.32, 0.7, 0)]), 0.6, 1.25);
    // Table coral: a wide plate on a stem, with a smaller plate above.
    const fan = shadeY(merge([
      paint(new THREE.CylinderGeometry(0.16, 0.26, 0.8, 8).translate(0, 0.4, 0), W),
      paint(new THREE.SphereGeometry(1, 20, 8).scale(1, 0.12, 1).translate(0, 0.85, 0), W),
      paint(new THREE.SphereGeometry(0.55, 16, 8).scale(1, 0.16, 1).translate(0.25, 1.15, 0.1), W),
    ]), 0.55, 1.2);
    const starShape = new THREE.Shape();
    for (let i = 0; i < 10; i++) {
      const a = (i / 10) * Math.PI * 2;
      const rad = i % 2 ? 0.2 : 0.5;
      if (i === 0) starShape.moveTo(Math.cos(a) * rad, Math.sin(a) * rad);
      else starShape.lineTo(Math.cos(a) * rad, Math.sin(a) * rad);
    }
    starShape.closePath();
    const star = paint(new THREE.ExtrudeGeometry(starShape, { depth: 0.07, bevelEnabled: true, bevelThickness: 0.025, bevelSize: 0.025, bevelSegments: 2 }).rotateX(-Math.PI / 2).translate(0, 0.02, 0), W);
    const shell = scallop();
    const pebble = paint(new THREE.SphereGeometry(1, 10, 6).scale(0.3, 0.18, 0.42).translate(0, 0.1, 0), W);
    // Curb: a worn block of cut stone, chipped along its edges.
    const kerb = shadeY(paint(jitter(new THREE.BoxGeometry(0.56, 0.34, 1.84, 2, 1, 4), 0.09).translate(0, 0.15, 0), W, true), 0.72, 1.1);
    // Canyon cliff in a unit box: stacked jagged boulders, two spires and overhangs reaching toward the track (-x).
    const crag = (rad: number, sx: number, sy: number, sz: number, x: number, y: number, z: number, turn: number) =>
      paint(jitter(new THREE.IcosahedronGeometry(rad, 1), 0.36).rotateY(turn).scale(sx, sy, sz).translate(x, y, z), W, true);
    const slab = (w: number, d: number, x: number, y: number, z: number) =>
      paint(jitter(new THREE.BoxGeometry(w, 0.09, d, 2, 1, 2), 0.25).translate(x, y, z), W, true);
    const cliff = recolor(shadeY(merge([
      crag(0.62, 1.25, 0.46, 1.15, 0, 0.2, 0, 0),
      crag(0.52, 1.05, 0.5, 1, 0.1, 0.5, 0.06, 1.1),
      crag(0.4, 0.8, 0.62, 0.8, 0.2, 0.78, -0.16, 2.3),
      crag(0.3, 0.7, 0.75, 0.75, -0.14, 0.72, 0.26, 3.7),
      crag(0.34, 0.9, 0.42, 0.9, -0.42, 0.3, -0.3, 5.1),
      slab(0.9, 0.85, -0.5, 0.6, 0.05),
      slab(0.7, 0.7, -0.52, 0.36, 0.3),
    ]), 0.6, 1.1), (x, y, z, c) => {
      // Sediment bands across the rock face.
      c.multiplyScalar(0.94 + 0.08 * Math.sin(y * 34 + x * 2.5 + z * 1.5));
    });
    // Giant kelp: a slender stalk with drooping leaves all the way up.
    const leaf = (y: number, a: number, len: number) => {
      const g = new THREE.PlaneGeometry(len, 0.36, 4, 2);
      const pos = g.getAttribute("position");
      for (let i = 0; i < pos.count; i++) {
        const t = (pos.getX(i) + len / 2) / len;
        const wide = Math.pow(Math.sin(Math.PI * Math.min(1, t * 0.9 + 0.1)), 0.7);
        pos.setXYZ(i, t * len, pos.getY(i) * wide + t * len * 0.45 - t * t * len * 0.5, Math.sin(t * 5) * 0.05);
      }
      g.computeVertexNormals();
      return paint(g.rotateY(a).translate(0, y, 0), W);
    };
    const giantKelp = shadeY(merge([
      paint(new THREE.CylinderGeometry(0.03, 0.065, 6, 5, 10).translate(0, 3, 0), "#c9d98f"),
      ...Array.from({ length: 11 }, (_, k) => leaf(0.5 + k * 0.5, k * 2.4, 1.5 - k * 0.07)),
    ]), 0.6, 1.25);
    // Atlantis ruins: fluted columns, broken stumps and a standing archway.
    const shaft = (h: number, z: number, broken: boolean) => {
      const g = new THREE.CylinderGeometry(0.46, 0.55, h, 20, 3);
      const pos = g.getAttribute("position");
      for (let i = 0; i < pos.count; i++) {
        const x = pos.getX(i), y = pos.getY(i), zz = pos.getZ(i);
        const rad = Math.hypot(x, zz);
        if (rad < 0.01) continue;
        const flute = 1 - 0.09 * (0.5 + 0.5 * Math.cos(Math.atan2(zz, x) * 10));
        const chip = broken && y > h / 2 - 0.01 ? 0.45 * Math.sin(Math.atan2(zz, x) * 3 + 1) : 0;
        pos.setXYZ(i, x * flute, y + chip, zz * flute);
      }
      g.computeVertexNormals();
      return recolor(paint(g.translate(0, h / 2 + 0.45, z), W), (x, y, zz, c) => {
        const moss = THREE.MathUtils.clamp(1.1 - y * 0.55 + Math.sin(x * 9 + zz * 7) * 0.25, 0, 0.75);
        c.multiplyScalar(0.84 + 0.14 * Math.sin(y * 2.7 + x * 5)).lerp(MOSS, moss);
      });
    };
    const MOSS = new THREE.Color("#7fae6a");
    const footing = (z: number) => [
      paint(new THREE.BoxGeometry(1.5, 0.45, 1.5).translate(0, 0.225, z), "#d9d4c4"),
      paint(new THREE.TorusGeometry(0.56, 0.09, 6, 18).rotateX(Math.PI / 2).translate(0, 0.52, z), W),
    ];
    const capital = (h: number, z: number) => [
      paint(new THREE.CylinderGeometry(0.76, 0.47, 0.36, 18).translate(0, h + 0.63, z), W),
      paint(new THREE.BoxGeometry(1.6, 0.3, 1.6).translate(0, h + 0.96, z), "#e9e4d4"),
    ];
    const pillar = merge([...footing(0), shaft(5.2, 0, false), ...capital(5.2, 0)]);
    const stump = merge([
      ...footing(0), shaft(2.1, 0, true),
      paint(new THREE.SphereGeometry(0.42, 10, 6).scale(1.1, 0.35, 1.1).translate(0.05, 2.65, 0), "#5fa863"),
      paint(new THREE.CylinderGeometry(0.47, 0.47, 1.5, 16).rotateX(Math.PI / 2).rotateY(0.5).translate(-0.9, 0.42, 1.5), "#e2ddcc"),
    ]);
    const arch = merge([
      ...footing(-2.3), ...footing(2.3), shaft(4.3, -2.3, false), shaft(4.3, 2.3, false), ...capital(4.3, -2.3), ...capital(4.3, 2.3),
      paint(new THREE.TorusGeometry(2.3, 0.44, 5, 16, Math.PI).rotateY(Math.PI / 2).translate(0, 5.4, 0), W),
      paint(new THREE.BoxGeometry(0.95, 0.85, 0.7).translate(0, 7.75, 0), "#e9e4d4"),
      paint(new THREE.SphereGeometry(0.5, 10, 6).scale(1.2, 0.3, 1).translate(0, 8.2, 0.1), "#5fa863"),
    ]);
    // Rune: a glowing glyph inlaid flat in the track.
    const stroke = (len: number, turn: number, x: number, z: number) =>
      paint(new THREE.BoxGeometry(0.055, 0.02, len).rotateY(turn).translate(x, 0.035, z), W);
    const rune = merge([stroke(0.5, 0, 0, 0), stroke(0.3, 0.8, 0.1, -0.13), stroke(0.3, -0.8, 0.1, 0.07), stroke(0.2, Math.PI / 2, -0.06, 0.2)]);
    const crystal = merge([
      paint(new THREE.CylinderGeometry(0, 0.24, 1.5, 5).translate(0, 0.75, 0), W),
      paint(new THREE.CylinderGeometry(0, 0.18, 0.95, 5).rotateZ(-0.35).translate(0.32, 0.5, 0), W),
      paint(new THREE.CylinderGeometry(0, 0.16, 0.75, 5).rotateZ(0.4).translate(-0.3, 0.4, 0), W),
    ]);

    // Landmark: a sunken ship.
    const HULL = [2.4, 3, 7.5] as const;
    const ship = merge([
      shadeY(paint(new THREE.SphereGeometry(1, 16, 8, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2).scale(...HULL), "#a4552c"), 0.6, 1.15),
      paint(new THREE.SphereGeometry(1.03, 16, 2, 0, Math.PI * 2, Math.PI / 2, 0.16).scale(...HULL), "#ffc83d"),
      paint(new THREE.BoxGeometry(4.3, 0.25, 13.6).translate(0, -0.35, 0), "#d99a5b"),
      paint(new THREE.BoxGeometry(3.3, 1.9, 3.2).translate(0, 0.6, 4.6), "#8a4424"),
      paint(new THREE.BoxGeometry(3.6, 0.25, 3.5).translate(0, 1.65, 4.6), "#ffc83d"),
      paint(new THREE.BoxGeometry(0.7, 0.7, 0.1).translate(-0.8, 0.7, 2.96), "#ffe680"),
      paint(new THREE.BoxGeometry(0.7, 0.7, 0.1).translate(0.8, 0.7, 2.96), "#ffe680"),
      paint(new THREE.CylinderGeometry(0.18, 0.26, 9.4, 8).translate(0, 4.3, -1), "#7a3f22"),
      paint(new THREE.CylinderGeometry(0.11, 0.11, 5.4, 6).rotateZ(Math.PI / 2).translate(0, 7.2, -1), "#7a3f22"),
      paint(new THREE.CylinderGeometry(0.7, 0.5, 0.6, 10).translate(0, 8.4, -1), "#d99a5b"),
      paint(new THREE.PlaneGeometry(4.8, 3.6, 4, 2).translate(0, 5.3, -1.08), "#fff1d6"),
      paint(new THREE.PlaneGeometry(4.8, 0.8, 4, 1).translate(0, 5.3, -1.12), "#f2545b"),
      paint(new THREE.SphereGeometry(0.5, 8, 6).translate(1.6, 0.1, -3), "#ff6fc1"),
      paint(new THREE.SphereGeometry(0.4, 8, 6).translate(-1.4, 0.05, 1.5), "#3fe0b8"),
    ]);

    // Landmark: ruined columns.
    const column = (x: number, z: number, h: number, capped: boolean) => [
      paint(new THREE.BoxGeometry(1.7, 0.4, 1.7).translate(x, 0.2, z), "#c9d6e6"),
      shadeY(paint(new THREE.CylinderGeometry(0.55, 0.64, h, 10).translate(x, h / 2 + 0.4, z), "#eef3fb"), 0.7, 1.05),
      ...(capped
        ? [paint(new THREE.BoxGeometry(1.6, 0.4, 1.6).translate(x, h + 0.6, z), "#c9d6e6")]
        : [paint(new THREE.SphereGeometry(0.5, 8, 5).scale(1.1, 0.4, 1.1).translate(x, h + 0.45, z), "#46db7f")]),
    ];
    const ruins = merge([
      ...column(-3, 0, 6.2, true), ...column(0, 0, 6.2, true), ...column(3, 0, 3.4, false), ...column(-3, 4, 2.2, false), ...column(3, 4, 6.2, true),
      paint(new THREE.BoxGeometry(5.2, 0.6, 1.5).translate(-1.5, 7.1, 0), "#dfe8f4"),
      paint(new THREE.BoxGeometry(5.6, 0.25, 1.7).translate(-1.5, 7.5, 0), "#ffc83d"),
      paint(new THREE.CylinderGeometry(0.55, 0.6, 4.4, 10).rotateZ(Math.PI / 2).rotateY(0.5).translate(0.6, 0.55, 4.6), "#dfe8f4"),
      paint(new THREE.SphereGeometry(0.6, 8, 6).translate(-1.5, 7.9, 0.1), "#ff6fc1"),
    ]);

    // Landmark: a treasure chest in a giant clam.
    const chest = merge([
      paint(new THREE.SphereGeometry(1.9, 14, 6, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2).scale(1, 0.45, 1).translate(0, 0.85, 0), "#ff8fc7"),
      paint(new THREE.SphereGeometry(1.9, 14, 6, 0, Math.PI * 2, 0, Math.PI / 2).scale(1, 0.45, 1).rotateX(0.95).translate(0, 1.0, 1.1), "#ffb3d9"),
      paint(new THREE.BoxGeometry(1.5, 0.8, 0.95).translate(0, 0.95, 0), "#9a5a2c"),
      paint(new THREE.CylinderGeometry(0.47, 0.47, 1.5, 10).rotateZ(Math.PI / 2).translate(0, 1.35, 0), "#b56a33"),
      paint(new THREE.BoxGeometry(0.14, 1.3, 1.02).translate(-0.48, 1.15, 0), "#ffd23f"),
      paint(new THREE.BoxGeometry(0.14, 1.3, 1.02).translate(0.48, 1.15, 0), "#ffd23f"),
      paint(new THREE.SphereGeometry(0.34, 12, 8).translate(1.0, 0.95, -0.5), "#fffaf0"),
      paint(new THREE.SphereGeometry(0.26, 12, 8).translate(-1.05, 0.9, -0.4), "#fffaf0"),
      paint(new THREE.SphereGeometry(0.5, 8, 5).scale(1, 0.3, 1).translate(0.2, 0.75, -0.9), "#ffd23f"),
    ]);

    // A small reef fish seen mostly side-on: deep body, pale belly, forked tail, fins and a dark eye.
    const shadeFish = (src: THREE.BufferGeometry, k: (y: number) => number) => {
      const g = paint(src, W);
      const pos = g.getAttribute("position");
      const col = g.getAttribute("color");
      for (let i = 0; i < pos.count; i++) {
        const v = k(pos.getY(i));
        col.setXYZ(i, v, v, v);
      }
      return g;
    };
    const fish = merge([
      shadeFish(bodyGeo((t) => 1 - 0.5 * Math.max(0, t) ** 2, 0.095, 0.2, 0.36, 16, 18), (y) => 0.95 - (y / 0.2) * 0.3),
      shadeFish(softFin([[0, 0], [0.27, 0.27], [0.21, 0.09], [0.16, 0], [0.21, -0.09], [0.27, -0.27]], 0.02).translate(0, 0, 0.29), () => 0.72),
      shadeFish(softFin([[-0.14, 0.15], [0, 0.31], [0.13, 0.28], [0.17, 0.12]], 0.018), () => 0.7),
      shadeFish(softFin([[0.02, -0.13], [0.09, -0.28], [0.18, -0.11]], 0.018), () => 0.75),
      ...[-1, 1].flatMap((side) => [
        paint(new THREE.SphereGeometry(0.042, 10, 8).translate(side * 0.07, 0.045, -0.21), "#fff6e0"),
        paint(new THREE.SphereGeometry(0.026, 8, 6).translate(side * 0.092, 0.045, -0.22), "#05070c"),
        shadeFish(softFin([[0, 0], [0.13, 0.03], [0.12, -0.09]], 0.012).rotateZ(side * -0.9).translate(side * 0.09, -0.04, -0.06), () => 0.78),
      ]),
    ]);
    const geos = { coral, rock, dome, kelp, sponge, fan, star, shell, kerb, pebble, cliff, giantKelp, pillar, stump, arch, rune, crystal, ship, ruins, chest, fish };
    Object.values(geos).forEach(surfaceUv);
    return geos;
  }, []);
}

interface Mats { smooth: THREE.Material; cliff: THREE.Material; double: THREE.Material; kelp: THREE.Material; glow: THREE.Material }
type Landmark = { geo: GeoKey; position: [number, number, number]; rotation: [number, number, number]; scale?: number };

const LANDMARKS: Landmark[][] = [
  [
    { geo: "ship", position: [-15, 1.9, -24], rotation: [0, 0.5, 0.3] },
    { geo: "chest", position: [8.2, 0, -54], rotation: [0, -2.5, 0], scale: 1.25 },
  ],
  [
    { geo: "chest", position: [-8.4, 0, -30], rotation: [0, 2.6, 0], scale: 1.15 },
    { geo: "ruins", position: [14, 0, -62], rotation: [0, -0.5, 0] },
  ],
  [
    { geo: "ruins", position: [-13, 0, -18], rotation: [0, 0.6, 0] },
    { geo: "ship", position: [16, 1.9, -50], rotation: [0, -2.5, -0.28] },
    { geo: "chest", position: [-8, 0, -60], rotation: [0, 2.4, 0], scale: 1.1 },
  ],
];

function Chunk({ index, geos, mats, groupRef }: {
  index: number;
  geos: Geos;
  mats: Mats;
  groupRef: (g: THREE.Group | null) => void;
}) {
  const meshes = useRef<Record<string, THREE.InstancedMesh | null>>({});

  useLayoutEffect(() => {
    const r = rng(707 + index * 53);
    const spots = layout(index);
    const d = new THREE.Object3D();
    const c = new THREE.Color();
    for (const layer of LAYERS) {
      const mesh = meshes.current[layer.key];
      if (!mesh) continue;
      const list = spots[layer.key] ?? [];
      const n = Math.min(layer.cap, list.length);
      for (let i = 0; i < n; i++) {
        const spot = list[i];
        if (!spot) continue;
        d.position.set(spot.x, spot.y ?? 0, spot.z);
        d.rotation.set(0, spot.ry ?? r() * Math.PI * 2, spot.rz ?? 0);
        d.scale.set(spot.s, spot.h ?? spot.s * (0.9 + r() * 0.25), spot.s);
        d.updateMatrix();
        mesh.setMatrixAt(i, d.matrix);
        c.set(spot.color).offsetHSL(0, 0, (r() - 0.5) * 0.06);
        mesh.setColorAt(i, c);
      }
      mesh.count = n;
      mesh.instanceMatrix.needsUpdate = true;
      if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
      mesh.computeBoundingSphere();
    }
  }, [index]);

  return (
    <group ref={groupRef}>
      {LAYERS.map((layer) => (
        <instancedMesh
          key={layer.key}
          ref={(m) => {
            meshes.current[layer.key] = m;
          }}
          args={[geos[layer.geo], mats[layer.mat], layer.cap]}
          castShadow={layer.shadow}
          receiveShadow={layer.mat !== "kelp"}
        />
      ))}
      {(LANDMARKS[index] ?? []).map((l, i) => (
        <mesh key={i} geometry={geos[l.geo]} material={mats.double} position={l.position} rotation={l.rotation} scale={l.scale ?? 1} castShadow receiveShadow />
      ))}
    </group>
  );
}

function drift(pts: THREE.Points | null, count: number, dz: number, dt: number, rise: number) {
  if (!pts) return;
  const a = pts.geometry.getAttribute("position") as THREE.BufferAttribute;
  const arr = a.array as Float32Array;
  for (let i = 0; i < count; i++) {
    const k = i * 3;
    let z = (arr[k + 2] ?? 0) + dz;
    let y = (arr[k + 1] ?? 0) + dt * rise * (1 + (i % 5) * 0.3);
    if (z > 12) z -= 70;
    if (y > 11) y -= 11;
    arr[k + 2] = z;
    arr[k + 1] = y;
  }
  a.needsUpdate = true;
}

function cloud(count: number, seed: number, width: number): THREE.BufferGeometry {
  const r = rng(seed);
  const arr = new Float32Array(count * 3);
  for (let i = 0; i < count; i++) {
    arr[i * 3] = (r() - 0.5) * width;
    arr[i * 3 + 1] = r() * 11;
    arr[i * 3 + 2] = 12 - r() * 70;
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.BufferAttribute(arr, 3));
  return g;
}

export function World({ api }: { api: WorldApi }) {
  const geos = useGeometries();
  const chunks = useRef<(THREE.Group | null)[]>([]);
  const specks = useRef<THREE.Points>(null);
  const bubbles = useRef<THREE.Points>(null);
  const school = useRef<THREE.InstancedMesh>(null);
  const dummy = useMemo(() => new THREE.Object3D(), []);
  const rays = useRef<THREE.InstancedMesh>(null);
  const wildlife = useMemo<WildlifeApi>(() => ({ update: () => {} }), []);

  const tex = useMemo(() => {
    const sand = sandTexture();
    sand.repeat.set(140 / SAND_TILE, FLOOR_LEN / SAND_TILE);
    const caustic = causticTexture();
    caustic.repeat.set(140 / 14, FLOOR_LEN / 14);
    const path = pathTexture();
    path.repeat.set(1, FLOOR_LEN / PATH_TILE);
    const pathCaustic = causticTexture();
    pathCaustic.repeat.set(7.4 / 14, FLOOR_LEN / 14);
    const surface = causticTexture();
    surface.repeat.set(7, 9);
    const ripple = causticTexture();
    ripple.repeat.set(4, 5);
    return { sand, caustic, path, pathCaustic, surface, ripple, bubble: bubbleTexture(), ray: rayTexture(), rough: surfaceDataTexture() };
  }, []);

  const mats = useMemo<Mats>(() => {
    const kelp = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.85, side: THREE.DoubleSide, emissive: "#14a87e", emissiveIntensity: 0.55 });
    if (!/iPhone|iPad|iPod/i.test(navigator.userAgent)) kelp.onBeforeCompile = (shader) => {
      shader.uniforms["uTime"] = shared.time;
      shader.vertexShader =
        "uniform float uTime;\n" +
        shader.vertexShader.replace(
          "#include <begin_vertex>",
          `#include <begin_vertex>
           float sway = sin(uTime * 1.4 + instanceMatrix[3].z * 0.35 + instanceMatrix[3].x + position.y * 0.55);
           transformed.x += sway * 0.035 * position.y * position.y;
           transformed.z += cos(uTime * 1.1 + instanceMatrix[3].x) * 0.02 * position.y * position.y;`,
        );
    };
    return {
      smooth: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.9, roughnessMap: tex.rough, emissive: "#1b96ad", emissiveIntensity: 0.45 }),
      cliff: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.95, roughnessMap: tex.rough, emissive: "#18384b", emissiveIntensity: 0.08 }),
      double: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.65, side: THREE.DoubleSide, emissive: "#1a6880", emissiveIntensity: 0.35 }),
      kelp,
      glow: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.25, metalness: 0.15, emissive: "#76f6d8", emissiveIntensity: 1.5 }),
    };
  }, []);

  const skyGeo = useMemo(() => {
    const g = new THREE.SphereGeometry(230, 24, 16);
    const pos = g.getAttribute("position");
    const top = new THREE.Color("#75d7df");
    const mid = new THREE.Color(FOG_COLOR);
    const low = new THREE.Color(FOG_COLOR);
    const col = new Float32Array(pos.count * 3);
    const c = new THREE.Color();
    for (let i = 0; i < pos.count; i++) {
      const t = pos.getY(i) / 230;
      if (t > 0) c.copy(mid).lerp(top, Math.pow(t, 0.6));
      else c.copy(mid).lerp(low, Math.min(1, -t * 3));
      col.set([c.r, c.g, c.b], i * 3);
    }
    g.setAttribute("color", new THREE.BufferAttribute(col, 3));
    return g;
  }, []);

  // The shimmering water surface overhead, fading out toward its edges.
  const surfaceGeo = useMemo(() => {
    const g = new THREE.PlaneGeometry(220, 260, 10, 10);
    const pos = g.getAttribute("position");
    const col = new Float32Array(pos.count * 3);
    for (let i = 0; i < pos.count; i++) {
      const k = Math.max(0, 1 - Math.hypot(pos.getX(i) / 110, pos.getY(i) / 130));
      col.set([k, k, k], i * 3);
    }
    g.setAttribute("color", new THREE.BufferAttribute(col, 3));
    return g;
  }, []);

  const speckGeo = useMemo(() => cloud(SPECKS, 99, 40), []);
  const bubbleGeo = useMemo(() => cloud(BUBBLES, 57, 30), []);

  const fishList = useMemo(() => {
    const r = rng(31);
    const tints = ["#ffc21f", "#ff7a2e", "#ff5d8f", "#35cdb9", "#ffa23f", "#f2545b", "#ffd23f", "#c77bff", "#ff8a3c"];
    const out: { x: number; y: number; z: number; ph: number; s: number; tint: string; overhead: boolean; direction: number }[] = [];
    for (let s = 0; s < SCHOOLS; s++) {
      const overhead = s >= SIDE_SCHOOLS;
      const o = s - SIDE_SCHOOLS;
      const direction = s % 2 ? 1 : -1;
      // Overhead schools are spread evenly across the open water well ahead of the player.
      const cx = overhead ? (o + 0.5) * (CROSS / (SCHOOLS - SIDE_SCHOOLS)) : (s % 2 ? 1 : -1) * (8 + (s >> 1) * 5);
      const cy = overhead ? 10.5 + (o % 3) * 1.9 : 2.6 + (s >> 1) * 1.6;
      const cz = overhead ? 26 + ((o * 2) % 5) * 5 : (s + 0.5) * (FISH_RANGE / SIDE_SCHOOLS);
      const size = overhead ? 2.3 : 1.25;
      for (let k = 0; k < PER_SCHOOL; k++) {
        // A loose arrowhead formation, pointing the way the school swims.
        const file = (k % 5) - 2;
        const rank = Math.floor(k / 5);
        const along = (-Math.abs(file) * 1.0 - rank * 1.9 + (r() - 0.5) * 0.3) * size;
        const across = (file * 0.9 + (r() - 0.5) * 0.2) * size;
        const up = ((rank - 0.5) * 0.8 + Math.abs(file) * 0.25 + (r() - 0.5) * 0.2) * size;
        out.push({
          x: cx + (overhead ? along * direction : across), y: cy + up, z: cz + (overhead ? across : -along),
          ph: r() * 6.28, s: size * (0.85 + r() * 0.3), tint: tints[s] ?? "#ffc21f", overhead, direction,
        });
      }
    }
    return out;
  }, []);

  useLayoutEffect(() => {
    const m = school.current;
    if (!m) return;
    const c = new THREE.Color();
    fishList.forEach((f, i) => m.setColorAt(i, c.set(f.tint)));
    if (m.instanceColor) m.instanceColor.needsUpdate = true;
  }, [fishList]);

  api.update = (scroll, time, dt, speed, distance) => {
    shared.time.value = time;
    wildlife.update(distance, time);
    const shafts = rays.current;
    if (shafts) {
      for (let i = 0; i < 8; i++) {
        const side = i % 2 ? 1 : -1;
        // Slanted shafts lean in from above; their feet stay out beside the track.
        dummy.position.set(side * (11 + (i % 3) * 5), 15, -16 - Math.floor(i / 2) * 20);
        dummy.rotation.set(0, side * 0.18, side * 0.38 + Math.sin(time * 0.2 + i) * 0.02);
        dummy.scale.set(3.1 + Math.sin(time * 0.4 + i) * 0.25, 32, 1);
        dummy.updateMatrix(); shafts.setMatrixAt(i, dummy.matrix);
      }
      shafts.instanceMatrix.needsUpdate = true;
    }
    tex.sand.offset.y = (scroll / SAND_TILE) % 1;
    tex.path.offset.y = (scroll / PATH_TILE) % 1;
    const flow = time * 0.02;
    const wob = Math.sin(time * 0.3) * 0.03 + flow;
    tex.caustic.offset.set(wob, (scroll / 14 + flow) % 1);
    tex.pathCaustic.offset.set(wob, (scroll / 14 + flow) % 1);
    tex.surface.offset.set(wob * 0.6, (scroll / 29 + flow) % 1);
    tex.ripple.offset.set(-wob * 0.9 - time * 0.012, (scroll / 52 - flow * 1.5 + 1000) % 1);
    for (let i = 0; i < CHUNKS; i++) {
      const g = chunks.current[i];
      if (!g) continue;
      const p = (((i * CHUNK - scroll) % SPAN) + SPAN) % SPAN;
      g.position.z = 100 - p;
    }
    drift(specks.current, SPECKS, speed * dt, dt, 0.25);
    drift(bubbles.current, BUBBLES, speed * dt, dt, 1.1);
    const m = school.current;
    if (m) {
      // Schools swim the same way as the player, so they slide past slowly.
      const travel = scroll - time * 4.5;
      fishList.forEach((f, i) => {
        if (f.overhead) {
          // A few schools cross the open upper water, independent of track scrolling.
          const x = -CROSS / 2 + ((((f.x + time * f.direction * 1.5) % CROSS) + CROSS) % CROSS);
          dummy.position.set(x, f.y + Math.sin(time * 1.2 + f.ph) * 0.18, -f.z);
          dummy.rotation.set(0, -f.direction * Math.PI / 2 + Math.sin(time * 6 + f.ph) * 0.14, 0);
          dummy.scale.setScalar(f.s);
          dummy.updateMatrix();
          m.setMatrixAt(i, dummy.matrix);
          return;
        }
        const z = -100 + ((((f.z + travel) % FISH_RANGE) + FISH_RANGE) % FISH_RANGE);
        dummy.position.set(f.x + Math.sin(time * 0.7 + f.ph) * 0.3, f.y + Math.sin(time * 1.3 + f.ph * 2) * 0.2, z);
        // Turned partly side-on so they read as fish rather than slivers.
        dummy.rotation.set(0, (f.x < 0 ? -0.75 : 0.75) + Math.sin(time * 6 + f.ph) * 0.18, 0);
        dummy.scale.setScalar(f.s);
        dummy.updateMatrix();
        m.setMatrixAt(i, dummy.matrix);
      });
      m.instanceMatrix.needsUpdate = true;
    }
  };

  return (
    <>
      <mesh geometry={skyGeo}>
        <meshBasicMaterial vertexColors side={THREE.BackSide} fog={false} depthWrite={false} />
      </mesh>

      <mesh geometry={surfaceGeo} rotation-x={Math.PI / 2} position={[0, 27, -70]}>
        <meshBasicMaterial
          map={tex.surface}
          vertexColors
          color="#aef2ff"
          transparent
          opacity={0.36}
          blending={THREE.AdditiveBlending}
          depthWrite={false}
          fog={false}
        />
      </mesh>
      {/* A second, larger ripple layer drifting the other way gives the surface its shimmer. */}
      <mesh geometry={surfaceGeo} rotation-x={Math.PI / 2} position={[0, 26.4, -70]}>
        <meshBasicMaterial map={tex.ripple} vertexColors color="#d9fff6" transparent opacity={0.22}
          blending={THREE.AdditiveBlending} depthWrite={false} fog={false} />
      </mesh>

      <mesh rotation-x={-Math.PI / 2} position={[0, 0, 30 - FLOOR_LEN / 2]} receiveShadow>
        <planeGeometry args={[140, FLOOR_LEN]} />
        <meshStandardMaterial
          map={tex.sand}
          color="#cfae7e"
          bumpMap={tex.sand}
          bumpScale={0.6}
          roughness={0.99}
          roughnessMap={tex.rough}
          emissive="#9fefff"
          emissiveMap={tex.caustic}
          emissiveIntensity={0.07}
        />
      </mesh>
      <mesh rotation-x={-Math.PI / 2} position={[0, 0.02, 30 - FLOOR_LEN / 2]} receiveShadow>
        <planeGeometry args={[7.4, FLOOR_LEN]} />
        <meshStandardMaterial
          map={tex.path}
          bumpMap={tex.path}
          bumpScale={0.9}
          roughness={0.92}
          roughnessMap={tex.rough}
          emissive="#9fefff"
          emissiveMap={tex.pathCaustic}
          emissiveIntensity={0.11}
          polygonOffset
          polygonOffsetFactor={-1}
          polygonOffsetUnits={-1}
        />
      </mesh>

      {Array.from({ length: CHUNKS }, (_, i) => (
        <Chunk
          key={i}
          index={i}
          geos={geos}
          mats={mats}
          groupRef={(g) => {
            chunks.current[i] = g;
          }}
        />
      ))}

      {/* Soft layered shafts remain beside the track, never over the fish. */}
      <instancedMesh ref={rays} args={[undefined, undefined, 8]} frustumCulled={false} renderOrder={2}>
        <planeGeometry args={[1, 1]} />
        <meshBasicMaterial map={tex.ray} color="#8ffbe9" transparent opacity={0.15}
          blending={THREE.AdditiveBlending} side={THREE.DoubleSide} depthWrite={false} />
      </instancedMesh>
      <Wildlife api={wildlife} />

      <instancedMesh ref={school} args={[geos.fish, mats.smooth, FISH]} frustumCulled={false} />

      <points ref={specks} geometry={speckGeo} frustumCulled={false}>
        <pointsMaterial color="#eaffff" size={0.08} sizeAttenuation transparent opacity={0.7} depthWrite={false} />
      </points>
      <points ref={bubbles} geometry={bubbleGeo} frustumCulled={false}>
        <pointsMaterial map={tex.bubble} color="#e8fbff" size={0.42} sizeAttenuation transparent opacity={0.9} depthWrite={false} />
      </points>
    </>
  );
}
