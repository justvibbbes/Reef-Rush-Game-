// The playable characters. Each one is a single sculpted, vertex-coloured mesh facing -z (forward);
// the swim material ripples the body, flaps the fins and pulses the jellies.
import { useEffect, useMemo } from "react";
import * as THREE from "three";
import type { CharacterDef } from "../characters";
import { merge } from "./geo";
import { ball, bodyGeo, eye, smile, smileOn, smooth, softFin, solid, swimMaterial, tint, type SwimLook } from "./sculpt";

const WHITE = new THREE.Color("#ffffff");
const clamp01 = (v: number) => Math.min(1, Math.max(0, v));

interface Built {
  geo: THREE.BufferGeometry;
  look: SwimLook;
  faceGeo?: THREE.BufferGeometry;
  position?: [number, number, number];
  rotation?: [number, number, number];
  scale?: number;
}

function palette(def: CharacterDef) {
  const body = new THREE.Color(def.colors.body);
  const accent = new THREE.Color(def.colors.accent);
  const fin = new THREE.Color(def.colors.fin).offsetHSL(0, 0.08, 0).multiplyScalar(1.12);
  return {
    body, accent, fin,
    belly: body.clone().lerp(WHITE, 0.6),
    back: body.clone().multiplyScalar(0.8),
    finTip: fin.clone().lerp(WHITE, 0.14),
  };
}

function fish(def: CharacterDef): Built {
  const sh = def.shape ?? {};
  const round = !!sh.round;
  const w = round ? 0.4 : 0.25;
  const h = (round ? 0.4 : 0.35) * (sh.tall ?? 1);
  const l = round ? 0.5 : 0.62;
  const p = palette(def);
  const n = sh.stripes ?? 0;
  const bands = n === 1 ? [-0.28] : n === 2 ? [-0.38, 0.18] : n >= 3 ? [-0.42, 0.02, 0.5] : [];
  const flow = sh.longFins ? 1.55 : 1;
  const finTint = (from: number, span: number, axis: "y" | "z") => (_x: number, y: number, z: number, o: THREE.Color) => {
    o.copy(p.fin).lerp(p.finTip, clamp01(((axis === "y" ? Math.abs(y) : z) - from) / span));
  };

  const profile = (t: number) => (round ? 1 - 0.25 * Math.max(0, t) ** 2 : t > 0 ? 1 - 0.5 * t * t : 1 - 0.08 * t * t);
  const eyeR = round ? 0.12 : 0.11;
  const eyeLook = { dir: [0.9, 0.12, -0.42] as [number, number, number] };
  const parts: THREE.BufferGeometry[] = [
    tint(bodyGeo(profile, w, h, l), (_x, y, z, o) => {
      const t = z / l;
      if (bands.some((c) => Math.abs(t - c) < 0.075)) {
        o.copy(p.accent);
        return;
      }
      const v = y / h;
      if (v < -0.15) o.copy(p.body).lerp(p.belly, clamp01((-v - 0.15) * 2.2));
      else o.copy(p.body).lerp(p.back, clamp01(v) * 0.9);
    }),
    // tail
    tint(
      softFin([[0, 0], [0.14, 0.2], [0.4, 0.42], [0.5, 0.36], [0.4, 0.12], [0.36, 0], [0.4, -0.12], [0.5, -0.36], [0.4, -0.42], [0.14, -0.2]], 0.035)
        .scale(1, (h / 0.36) * 0.95 * (sh.longFins ? 1.3 : 1), flow)
        .translate(0, 0, l * 0.8),
      finTint(l * 0.8, 0.5 * flow, "z"),
    ),
    // dorsal and anal fins
    tint(
      softFin([[-0.3, 0], [-0.2, 0.14], [0, 0.26], [0.2, 0.24], [0.34, 0.1], [0.36, 0]], 0.035).scale(1, flow * 1.1, 1.1).translate(0, h * 0.84, 0),
      finTint(h * 0.84, 0.3 * flow, "y"),
    ),
    tint(
      softFin([[-0.3, 0], [-0.2, 0.14], [0, 0.26], [0.2, 0.24], [0.34, 0.1], [0.36, 0]], 0.03).rotateZ(Math.PI).scale(1, flow * 0.7, 0.7).translate(0, -h * 0.84, 0.12),
      finTint(h * 0.84, 0.2 * flow, "y"),
    ),

  ];
  for (const s of [-1, 1]) {
    parts.push(
      solid(
        softFin([[0, 0], [0.08, 0.2], [0.24, 0.3], [0.3, 0.18], [0.2, 0.02]], 0.022)
          .scale(1, flow, flow)
          .rotateZ(-s * 1.25)
          .rotateY(-s * 0.3)
          .translate(s * w * 0.85, -h * 0.22, -l * 0.12),
        p.finTip,
      ),
    );
  }
  if (sh.spikes) {
    const up = new THREE.Vector3(0, 1, 0);
    for (let i = 0; i < 38; i++) {
      const y = 1 - (i / 37) * 2;
      const rad = Math.sqrt(1 - y * y);
      const th = i * 2.399963;
      const dir = new THREE.Vector3(Math.cos(th) * rad, y, Math.sin(th) * rad);
      if (dir.z < -0.7) continue;
      const cone = new THREE.ConeGeometry(0.035, 0.16, 6).applyQuaternion(new THREE.Quaternion().setFromUnitVectors(up, dir));
      parts.push(solid(cone.translate(dir.x * w, dir.y * h, dir.z * l * (dir.z > 0 ? 0.9 : 1)), p.accent));
    }
  }
  const gillColor = p.back.clone().multiplyScalar(0.65);
  const gills = [-1, 1].map((s) => solid(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([
    new THREE.Vector3(s * w * 0.9, h * 0.12, -l * 0.2),
    new THREE.Vector3(s * w * 0.96, -h * 0.03, -l * 0.12),
    new THREE.Vector3(s * w * 0.85, -h * 0.23, -l * 0.04),
  ]), 12, 0.012, 6, false), gillColor));
  return {
    geo: merge(parts.map((g) => { const ng = g.index ? g.toNonIndexed() : g; ng.deleteAttribute('uv'); return ng; })),
    // Face and gill marks stay rigid; only the body behind the head and fins flex.
    faceGeo: merge([
      ...eye(-1, w * 0.76, h * 0.26, -l * 0.56, eyeR, eyeLook),
      ...eye(1, w * 0.76, h * 0.26, -l * 0.56, eyeR, eyeLook),
      ...gills,
      smileOn(profile, w, h, l, round ? 0.3 : 0.42),
    ]),
    look: { wave: [round ? 0.05 : 0.09, 4.2, 11], range: [0, l * 1.2, 0], flap: [1.1, 9, w * 0.88], glow: 0.08, rim: 0.16 },
  };
}

const SPINE: [number, number, number][] = [
  [0.44, 0.04, 0.13],
  [0.31, 0.06, 0.16],
  [0.14, 0.08, 0.195],
  [-0.03, 0.07, 0.185],
  [-0.18, 0.04, 0.155],
  [-0.31, 0.07, 0.13],
  [-0.43, 0.09, 0.105],
  [-0.53, 0.06, 0.082],
  [-0.60, 0.0, 0.064],
  [-0.61, -0.07, 0.052],
  [-0.56, -0.13, 0.042],
  [-0.49, -0.11, 0.034],
  [-0.47, -0.05, 0.028],
];

function seahorse(def: CharacterDef): Built {
  const p = palette(def);
  const tall = def.shape?.tall ?? 1.0;
  const round = def.shape?.round ? 1.12 : 1.0;
  const curve = new THREE.CatmullRomCurve3(
    SPINE.map(([y, z]) => new THREE.Vector3(0, y * tall, z))
  );
  const SEG = 96;
  const RAD = 20;
  const tube = new THREE.TubeGeometry(curve, SEG, 1, RAD, false);
  const pos = tube.getAttribute('position');
  const col = new Float32Array(pos.count * 3);
  const c = new THREE.Color();
  const mid = p.body.clone().lerp(p.accent, 0.35).multiplyScalar(0.95);

  for (let i = 0; i < pos.count; i++) {
    const ring = Math.floor(i / (RAD + 1));
    const u = ring / SEG;
    const centre = curve.getPointAt(u);
    const f = u * (SPINE.length - 1);
    const a = Math.min(SPINE.length - 2, Math.floor(f));
    const ra = SPINE[a]?.[2] ?? 0.1;
    const rb = SPINE[a + 1]?.[2] ?? 0.1;
    const ridge = 1 + 0.055 * Math.sin(u * Math.PI * 18);
    const r = (ra + (rb - ra) * (f - a)) * ridge;

    const dx = pos.getX(i) - centre.x;
    const dy = pos.getY(i) - centre.y;
    const dz = pos.getZ(i) - centre.z;
    pos.setXYZ(
      i,
      centre.x + dx * r * 0.84 * round,
      centre.y + dy * r,
      centre.z + dz * r * (dz > 0 ? 1.12 * round : 0.96)
    );

    if (dz > 0.04 && u < 0.62) c.copy(p.accent);
    else if (Math.sin(u * Math.PI * 18) > 0.35) c.copy(p.body);
    else c.copy(mid);
    col.set([c.r, c.g, c.b], i * 3);
  }
  tube.setAttribute('color', new THREE.BufferAttribute(col, 3));
  tube.computeVertexNormals();

  const tubeGeo = tube.index ? tube.toNonIndexed() : tube;
  tubeGeo.deleteAttribute('uv');
  const parts: THREE.BufferGeometry[] = [
    tubeGeo,
    ball(0.155 * round, 0, 0.51 * tall, 0.05, p.body),
    ball(0.115, 0, 0.46 * tall, 0.12, p.body),
    solid(new THREE.CylinderGeometry(0.038, 0.068, 0.29, 16).rotateX(Math.PI / 2.08).translate(0, 0.505 * tall, 0.26), p.body),
    solid(new THREE.TorusGeometry(0.041, 0.014, 10, 18).translate(0, 0.495 * tall, 0.405), p.accent),
    ...[0.24, 0.12, 0.0, -0.12, -0.24].map((by, idx) =>
      solid(
        new THREE.TorusGeometry((0.155 - idx * 0.014) * round, 0.018, 10, 22, Math.PI * 1.15)
          .rotateY(-Math.PI / 2)
          .rotateX(0.18)
          .translate(0, by * tall, 0.095 - idx * 0.008),
        p.accent
      )
    ),
    solid(
      softFin(
        [
          [-0.22 * tall, 0.0],
          [-0.14 * tall, 0.24],
          [-0.02 * tall, 0.29],
          [0.10 * tall, 0.27],
          [0.20 * tall, 0.21],
          [0.26 * tall, 0.08],
        ],
        0.022
      )
        .rotateX(Math.PI / 2)
        .translate(0, 0.04 * tall, -0.165),
      p.finTip
    ),
    ...eye(-1, 0.125 * round, 0.545 * tall, 0.145, 0.064, { dir: [0.92, 0.1, -0.35] }),
    ...eye(1, 0.125 * round, 0.545 * tall, 0.145, 0.064, { dir: [0.92, 0.1, -0.35] }),
  ];

  [-0.085, -0.042, 0, 0.042, 0.085].forEach((z, idx) => {
    const h = idx === 2 ? 0.16 : idx === 1 || idx === 3 ? 0.135 : 0.11;
    parts.push(
      solid(
        new THREE.ConeGeometry(0.036, h, 10)
          .rotateX(-z * 2.2)
          .translate(0, (0.68 - Math.abs(z) * 0.35) * tall, 0.02 + z),
        idx % 2 === 0 ? p.fin : p.finTip
      )
    );
  });

  for (const s of [-1, 1]) {
    parts.push(
      solid(
        softFin(
          [
            [0, 0],
            [0.05, 0.16],
            [0.15, 0.19],
            [0.18, 0.06],
            [0.10, -0.02],
          ],
          0.016
        )
          .rotateZ(-s * 1.25)
          .rotateY(s * 0.25)
          .translate(s * 0.125 * round, 0.50 * tall, -0.01),
        p.finTip
      )
    );
  }

  return {
    geo: merge(parts.map((g) => { const ng = g.index ? g.toNonIndexed() : g; if (ng.getAttribute('uv')) ng.deleteAttribute('uv'); return ng; })),
    look: { wave: [0.065, 3.2, 18], range: [0.16, 0.36, 0.13], flap: [14.0, 20, 0.16] },
    scale: 1.22,
  };
}

function turtle(def: CharacterDef): Built {
  const p = palette(def);
  const scuteLine = p.fin.clone();
  const scuteTop = p.accent.clone().lerp(WHITE, 0.12);
  const skinSpot = p.body.clone().lerp(p.fin, 0.55);
  const skin = (x: number, _y: number, z: number, o: THREE.Color) => {
    o.copy(Math.sin(x * 31) * Math.sin(z * 29) > 0.45 ? skinSpot : p.body);
  };
  const flipper = (s: number, len: number, wide: number, x: number, z: number, sweep: number) =>
    tint(
      bodyGeo((t) => 1 - 0.35 * Math.max(0, t) ** 2, wide, 0.04, len, 14, 16).rotateY(-s * (Math.PI / 2 - sweep)).translate(s * x, -0.05, z),
      skin,
    );
  const parts: THREE.BufferGeometry[] = [
    tint(new THREE.SphereGeometry(1, 48, 24, 0, Math.PI * 2, 0, Math.PI / 2).scale(0.5, 0.32, 0.6), (x, y, z, o) => {
      const u = (x / 0.5) * 1.9;
      const row = Math.floor(u + 0.5);
      const v = (z / 0.6) * 2.3 + (row % 2 ? 0.5 : 0);
      const d = Math.min(Math.abs(u + 0.5 - Math.floor(u + 0.5) - 0.5), Math.abs(v - Math.floor(v) - 0.5));
      if (d > 0.4) o.copy(scuteLine);
      else o.copy(p.accent).lerp(scuteTop, clamp01(y / 0.3));
    }),
    solid(new THREE.TorusGeometry(1, 0.1, 8, 32).rotateX(Math.PI / 2).scale(0.5, 0.75, 0.6), p.fin.clone().lerp(WHITE, 0.15)),
    ball(1, 0, -0.03, 0, p.belly, [0.47, 0.14, 0.57]),
    tint(bodyGeo(() => 1, 0.19, 0.17, 0.23, 20, 20).translate(0, 0.03, -0.76), (_x, y, _z, o) => {
      o.copy(p.body).lerp(p.belly, clamp01(-y * 5));
    }),
    solid(new THREE.CylinderGeometry(0.11, 0.14, 0.25, 12).rotateX(Math.PI / 2).translate(0, 0, -0.58), p.body),
    ...eye(-1, 0.145, 0.09, -0.86, 0.075),
    ...eye(1, 0.145, 0.09, -0.86, 0.075),
    smileOn(() => 1, 0.19, 0.17, 0.23, 0.45, 0.3, 0.011).translate(0, 0.03, -0.76),
    solid(new THREE.ConeGeometry(0.05, 0.18, 8).rotateX(Math.PI / 2).translate(0, -0.04, 0.66), p.body),
  ];
  for (const s of [-1, 1]) {
    parts.push(flipper(s, 0.48, 0.17, 0.8, -0.2, 0.5), flipper(s, 0.27, 0.13, 0.6, 0.5, -0.45));
  }
  return { geo: merge(parts), look: { flap: [0.75, 5.5, 0.42], rim: 0.2, roughness: 0.6 } };
}

function jelly(def: CharacterDef): Built {
  const p = palette(def);
  const top = p.body.clone().lerp(WHITE, 0.08);
  const profile = [[0, 0.42], [0.12, 0.41], [0.24, 0.36], [0.35, 0.27], [0.43, 0.14], [0.46, 0.02], [0.44, -0.04], [0.38, -0.02], [0.24, 0.08], [0, 0.13]];
  const bell = smooth(new THREE.LatheGeometry(profile.map(([x, y]) => new THREE.Vector2(x, y)), 32));
  const parts: THREE.BufferGeometry[] = [
    tint(bell, (x, y, z, o) => {
      if (y < 0.05) {
        o.copy(p.fin);
        return;
      }
      const a = Math.atan2(z, x);
      const spot = Math.sin(a * 6) * Math.sin(y * 22) > 0.55;
      o.copy(p.body).lerp(top, clamp01((y - 0.1) * 3));
      if (spot) o.lerp(p.accent, 0.7);
    }),
    ball(0.2, 0, 0.14, 0, p.accent, [1, 0.8, 1]),
    ...eye(-1, 0.15, 0.3, -0.265, 0.075, { dir: [0.4, 0.45, -0.8] }),
    ...eye(1, 0.15, 0.3, -0.265, 0.075, { dir: [0.4, 0.45, -0.8] }),
    smile(0.2, -0.37, 0.045),
  ];
  for (let i = 0; i < 14; i++) {
    const a = (i / 14) * Math.PI * 2;
    parts.push(ball(0.06, Math.cos(a) * 0.44, -0.01, Math.sin(a) * 0.44, p.finTip));
  }
  for (let i = 0; i < 10; i++) {
    const a = (i / 10) * Math.PI * 2 + 0.3;
    const len = 0.6 + (i % 3) * 0.16;
    const x = Math.cos(a) * 0.36;
    const z = Math.sin(a) * 0.36;
    const curve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(x, 0, z),
      new THREE.Vector3(x + Math.sin(a) * 0.05, -len * 0.35, z + Math.cos(a) * 0.04),
      new THREE.Vector3(x - Math.sin(a) * 0.06, -len * 0.7, z - Math.cos(a) * 0.05),
      new THREE.Vector3(x + Math.sin(a) * 0.03, -len, z + Math.cos(a) * 0.03),
    ]);
    parts.push(tint(new THREE.TubeGeometry(curve, 16, 0.018, 6, false), (_x, y, _z, o) => {
      o.copy(p.fin).lerp(p.finTip, clamp01(-y / len));
    }));
    parts.push(ball(0.025, x + Math.sin(a) * 0.03, -len, z + Math.cos(a) * 0.03, p.finTip));
  }
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2;
    parts.push(
      tint(new THREE.CylinderGeometry(0.075, 0.02, 0.55, 8, 10).translate(Math.cos(a) * 0.1, -0.2, Math.sin(a) * 0.1), (_x, y, _z, o) => {
        o.copy(p.accent).lerp(p.body, clamp01(-y * 1.6) * 0.5);
      }),
    );
  }
  return {
    geo: merge(parts),
    look: { jelly: [0.08, 0.1], glow: 0.12, rim: 0.25, roughness: 0.35, opacity: 0.92 },
    rotation: [-0.95, 0, 0],
    position: [0, 0.05, 0],
  };
}


function stingray(def: CharacterDef): Built {
  const p = palette(def);
  const parts: THREE.BufferGeometry[] = [
    // Wide gliding diamond-disc body & swept wings
    ball(0.46, 0, 0.02, 0.04, p.body, [1.65, 0.22, 1.18]),
    ball(0.32, 0, 0.05, 0.14, p.body, [0.95, 0.36, 0.92]),
    // Pale underside belly
    ball(0.42, 0, -0.03, 0.04, p.accent, [1.5, 0.14, 1.05]),
    // Wingtip highlights
    ball(0.18, -0.66, 0.03, -0.06, p.finTip, [1.1, 0.16, 0.68]),
    ball(0.18, 0.66, 0.03, -0.06, p.finTip, [1.1, 0.16, 0.68]),
    // Decorative dorsal spots
    ball(0.055, -0.24, 0.08, 0.08, p.fin, [1, 0.4, 1]),
    ball(0.055, 0.24, 0.08, 0.08, p.fin, [1, 0.4, 1]),
    ball(0.06, -0.34, 0.07, -0.1, p.finTip, [1, 0.4, 1]),
    ball(0.06, 0.34, 0.07, -0.1, p.finTip, [1, 0.4, 1]),
    // Long whip tail
    solid(new THREE.ConeGeometry(0.055, 0.95, 10).rotateX(-Math.PI / 2).translate(0, 0.01, -0.82), p.body),
    solid(new THREE.ConeGeometry(0.026, 0.42, 8).rotateX(-Math.PI / 2).translate(0, 0.01, -1.32), p.finTip),
    // Dorsal ridge eyes
    ...eye(-1, 0.16, 0.11, 0.26, 0.052, { dir: [0.35, 0.55, 0.75] }),
    ...eye(1, 0.16, 0.11, 0.26, 0.052, { dir: [0.35, 0.55, 0.75] }),
  ];
  return {
    geo: merge(parts),
    look: { wave: [0.06, 2.2, 24], range: [0.22, 0.42, 0.08], flap: [7.5, 12, 0.38] },
    scale: 1.18,
  };
}

function octopus(def: CharacterDef): Built {
  const p = palette(def);
  const parts: THREE.BufferGeometry[] = [
    // Bulbous expressive head mantle
    ball(0.34, 0, 0.26, -0.04, p.body, [1.05, 1.18, 1.05]),
    ball(0.24, 0, 0.14, 0.12, p.body, [1.1, 0.85, 0.95]),
    // Spot highlights on mantle
    ball(0.06, -0.18, 0.38, 0.12, p.finTip, [0.9, 1.1, 0.7]),
    ball(0.06, 0.18, 0.38, 0.12, p.finTip, [0.9, 1.1, 0.7]),
    // Big friendly eyes
    ...eye(-1, 0.15, 0.18, 0.31, 0.068, { dir: [0.32, 0.05, 0.94] }),
    ...eye(1, 0.15, 0.18, 0.31, 0.068, { dir: [0.32, 0.05, 0.94] }),
  ];
  // 8 radially splayed curling tentacles with sucker accents
  for (let i = 0; i < 8; i++) {
    const ang = (i / 8) * Math.PI * 2 + 0.2;
    const tx = Math.sin(ang) * 0.24;
    const tz = Math.cos(ang) * 0.24;
    parts.push(
      solid(
        new THREE.ConeGeometry(0.082, 0.62, 10)
          .rotateX(Math.PI + 0.42)
          .rotateY(ang)
          .translate(tx * 1.45, -0.18, tz * 1.45 - 0.08),
        i % 2 === 0 ? p.body : p.fin
      ),
      ball(0.042, tx * 1.9, -0.38, tz * 1.9 - 0.14, p.accent, [1, 1, 1])
    );
  }
  return {
    geo: merge(parts),
    look: { wave: [0.075, 2.8, 16], range: [0.16, 0.34, 0.12], flap: [9.0, 14, 0.26] },
    rotation: [-0.45, 0, 0],
    scale: 1.16,
  };
}

function squid(def: CharacterDef): Built {
  const p = palette(def);
  const parts: THREE.BufferGeometry[] = [
    // Sleek torpedo mantle & collar
    solid(new THREE.ConeGeometry(0.24, 0.76, 16).rotateX(Math.PI / 2).translate(0, 0.04, 0.26), p.body),
    ball(0.23, 0, 0.04, -0.06, p.body, [0.96, 0.96, 1.15]),
    // Triangular arrow side fins near tip
    solid(
      softFin(
        [
          [0, 0.06],
          [0.34, 0.34],
          [0.02, 0.56],
        ],
        0.022
      )
        .rotateX(Math.PI / 2)
        .translate(0, 0.04, 0.08),
      p.finTip
    ),
    solid(
      softFin(
        [
          [0, 0.06],
          [-0.34, 0.34],
          [-0.02, 0.56],
        ],
        0.022
      )
        .rotateX(Math.PI / 2)
        .translate(0, 0.04, 0.08),
      p.finTip
    ),
    // Large squid eyes
    ...eye(-1, 0.18, 0.06, -0.14, 0.065, { dir: [0.85, 0.05, 0.5] }),
    ...eye(1, 0.18, 0.06, -0.14, 0.065, { dir: [0.85, 0.05, 0.5] }),
  ];
  // 8 trailing arms + 2 longer club tentacles
  for (let i = 0; i < 8; i++) {
    const ang = (i / 8) * Math.PI * 2;
    const ax = Math.cos(ang) * 0.11;
    const ay = Math.sin(ang) * 0.11 + 0.04;
    parts.push(
      solid(
        new THREE.ConeGeometry(0.045, 0.56, 8).rotateX(-Math.PI / 2).translate(ax, ay, -0.48),
        i % 2 === 0 ? p.body : p.fin
      )
    );
  }
  for (const s of [-1, 1]) {
    parts.push(
      solid(new THREE.ConeGeometry(0.036, 0.82, 8).rotateX(-Math.PI / 2).translate(s * 0.09, 0.01, -0.62), p.finTip),
      ball(0.055, s * 0.09, 0.01, -0.98, p.accent, [0.8, 0.7, 1.5])
    );
  }
  return {
    geo: merge(parts),
    look: { wave: [0.06, 3.0, 20], range: [0.18, 0.36, 0.1], flap: [10.0, 15, 0.22] },
    scale: 1.18,
  };
}

export function buildCreature(def: CharacterDef): Built {
  switch (def.kind) {
    case "fish":
      return fish(def);
    case "seahorse":
      return seahorse(def);
    case "turtle":
      return turtle(def);
    case "jelly":
      return jelly(def);
  }
}

export function Creature({ def }: { def: CharacterDef }) {
  const made = useMemo(() => {
    const b = buildCreature(def);
    return { ...b, mat: swimMaterial(b.look), faceMat: new THREE.MeshPhysicalMaterial({
      vertexColors: true,
      roughness: 0.22,
      metalness: 0.02,
      clearcoat: 0.72,
      clearcoatRoughness: 0.16,
      sheen: 0.35,
      sheenRoughness: 0.45,
      sheenColor: new THREE.Color('#7ee8ff'),
      emissive: '#a8ecff',
      emissiveIntensity: 0.075,
    }) };
  }, [def]);
  useEffect(
    () => () => {
      made.geo.dispose();
      made.mat.dispose();
      made.faceGeo?.dispose();
      made.faceMat.dispose();
    },
    [made],
  );
  return (
    <group position={made.position ?? [0, 0, 0]} rotation={made.rotation ?? [0, 0, 0]} scale={made.scale ?? 1}>
      <mesh geometry={made.geo} material={made.mat} castShadow />
      {made.faceGeo && <mesh name="rigid-fish-face" geometry={made.faceGeo} material={made.faceMat} castShadow />}
    </group>
  );
}
