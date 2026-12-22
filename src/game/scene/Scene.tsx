// Everything inside the canvas, and the one stepper that advances the game each frame.
import { useLayoutEffect, useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import { Environment, Lightformer } from "@react-three/drei";
import { Bloom, BrightnessContrast, EffectComposer, HueSaturation, ToneMapping, Vignette } from "@react-three/postprocessing";
import { ToneMappingMode } from "postprocessing";
import * as THREE from "three";
import { getCharacter } from "../characters";
import { sfx } from "../audio";
import { finishRun, game, powersChanged, powerStarted, setDanger } from "../session";
import { BASE_Y, LANE_X, MAX_SPEED, START_SPEED } from "../sim/constants";
import { POWER_KINDS, scoreOf, step, type Obstacle, type PowerKind } from "../sim/game";
import { ui, useUi } from "../ui/store";
import { Creature } from "./Creature";
import { merge, paint, recolor, rimLit, surfaceDataTexture, surfaceUv, bubbleTexture } from "./geo";
import { Shark, type SharkHandle } from "./Shark";
import { FOG_COLOR, World, type WorldApi } from "./World";

const MAX_OBSTACLES = 40;
const MAX_PEARLS = 140;
const MENU_DRIFT = 3.5;
const MAX_FX = 110;
const SPEED_FOV = 9;
/** Shark gaps below this start lifting the chase camera. */
const SHARK_LIFT_GAP = 6.4;
const PEARL_PINK: [number, number, number] = [1.9, 0.45, 0.95];
const FOAM: [number, number, number] = [0.35, 0.6, 0.8];
const DEBRIS: [number, number, number] = [0.95, 0.45, 0.6];
const MAX_POWER = 6;
/** Rows of the water-wake ribbon behind the swimmer, and how often a new row is laid. */
const WAKE_ROWS = 22;
const WAKE_STEP = 0.025;
/** Pearl glow fades out with distance so far pearls do not shine through the haze. */
const AURA_RANGE = 70;

/** Which model draws an obstacle. Looks only: a pufferfish plays as a crate, a jellyfish as a gate. */
type Look = "low" | "chest" | "high" | "full" | "net" | "puffer" | "jelly";
const LOOKS: readonly Look[] = ["low", "chest", "high", "full", "net", "puffer", "jelly"];
const lookOf = (o: Obstacle): Look =>
  o.kind === "low" && o.id % 3 === 1 ? "puffer" : o.kind === "low" && o.id % 3 === 0 ? "chest" : o.kind === "high" && o.id % 2 === 0 ? "jelly" : o.kind === "full" && o.id % 2 === 1 ? "net" : o.kind;
const POWER_GLOW: Record<PowerKind, [number, number, number]> = {
  magnet: [1, 0.25, 0.3],
  shield: [0.25, 0.85, 1],
  double: [1, 0.3, 0.04],
};

function usePowerGeometries(): Record<PowerKind, THREE.BufferGeometry> {
  return useMemo(() => {
    // Magnet: sleek, refined 3D scallop seashell with fluted ribs, scalloped rim & inner pearl
  const shellMain = "#ff7aa2";
  const shellRib = "#ff9ebb";
  const shellDeep = "#d94e7a";
  const shellCream = "#ffe5ec";
  const shellHinge = "#e05780";
  const shellPearl = "#fff8fb";

  const shellParts: THREE.BufferGeometry[] = [
    // Sleek hinge base & dual triangular wing ears ("auricles")
    paint(new THREE.SphereGeometry(0.095, 12, 10).scale(1.35, 0.72, 0.44).translate(0, -0.24, 0), shellHinge),
    ...[-1, 1].map((side) =>
      paint(
        new THREE.BoxGeometry(0.13, 0.075, 0.05)
          .rotateZ(side * 0.22)
          .translate(side * 0.135, -0.235, 0),
        shellMain
      )
    ),
    // Sleeker front & back scallop valves (nearly half the previous Z thickness)
    paint(new THREE.SphereGeometry(0.26, 18, 14).scale(1.12, 1.04, 0.24).rotateX(-0.10).translate(0, 0.02, 0.026), shellMain),
    paint(new THREE.SphereGeometry(0.26, 18, 14).scale(1.12, 1.04, 0.24).rotateX(0.10).translate(0, 0.02, -0.026), shellDeep),
    // Delicate luminous pearl peeking along the upper seam
    paint(new THREE.SphereGeometry(0.058, 12, 10).translate(0, 0.04, 0), shellPearl),
  ];

  // 9 radiating fluted ribs fanning cleanly across the slimmer shell
  const ribCount = 9;
  for (let r = 0; r < ribCount; r++) {
    const u = (r / (ribCount - 1)) * 2 - 1;
    const angle = Math.PI / 2 - u * 0.90;
    const cosA = Math.cos(angle);
    const sinA = Math.sin(angle);
    const reach = 0.34 - Math.abs(u) * 0.05;
    const ribColor = r % 2 === 0 ? shellRib : shellCream;

    for (let st = 0; st < 5; st++) {
      const t = (st + 0.5) / 5;
      const dist = 0.065 + t * reach;
      const radW = 0.028 + t * 0.022;
      const radL = 0.058;
      // Sleeker convex curve matching the slimmer shell profile
      const domeZ = Math.sin((1 - t * 0.55) * Math.PI * 0.65) * 0.052 + 0.015;
      const cx = cosA * dist;
      const cy = -0.20 + sinA * dist;

      for (const side of [-1, 1]) {
        const tilt = side * -0.10;
        shellParts.push(
          paint(
            new THREE.SphereGeometry(1, 10, 8)
              .scale(radW, radL, 0.020)
              .rotateZ(angle - Math.PI / 2)
              .rotateX(tilt)
              .translate(cx, cy, side * domeZ),
            side === 1 ? ribColor : shellMain
          )
        );
      }
    }

    // Crisp scalloped rim tips
    const tipDist = 0.072 + reach;
    const tx = cosA * tipDist;
    const ty = -0.20 + sinA * tipDist;
    for (const side of [-1, 1]) {
      shellParts.push(
        paint(
          new THREE.SphereGeometry(0.036, 9, 7).scale(1.12, 0.92, 0.42).translate(tx, ty, side * 0.024),
          shellCream
        )
      );
    }
  }

  const magnet = merge(shellParts);
    // Protection pickup: a clear bubble, without the old shield bands.
    const shield = merge([
      paint(new THREE.SphereGeometry(0.4, 28, 18), "#9cecff"),
      paint(new THREE.SphereGeometry(0.075, 12, 8).scale(0.6, 1.5, 0.35).rotateZ(-0.5).translate(-0.17, 0.22, 0.29), "#ffffff"),
    ]);
    // Double score: smaller, plump, organic 3D sea star sculpted like the pufferfish
  const starBody = "#ff6b2b";
  const starDeep = "#e64815";
  const starBelly = "#ffd199";
  const starBump = "#fff1c9";
  const starBumpTip = "#ffaa4c";

  const starParts: THREE.BufferGeometry[] = [
    // Plump central dome cushion (thicker Z-profile)
    paint(new THREE.SphereGeometry(0.185, 18, 14).scale(1.0, 1.0, 0.72), starBody),
    // Slightly paler creamy-amber underside cushion
    paint(new THREE.SphereGeometry(0.155, 14, 10).scale(1.0, 1.0, 0.45).translate(0, 0, -0.055), starBelly),
    // Central ring of raised puffer-style dorsal tubercles on front & back
    ...[-1, 1].flatMap((side) => [
      paint(new THREE.SphereGeometry(0.026, 8, 6).translate(0, 0, side * 0.132), starBump),
      ...[0, 1, 2, 3, 4].map((k) => {
        const ka = Math.PI / 2 - k * Math.PI * 2 / 5 + Math.PI / 5;
        return paint(
          new THREE.SphereGeometry(0.021, 8, 6).translate(Math.cos(ka) * 0.085, Math.sin(ka) * 0.085, side * 0.118),
          starBumpTip
        );
      }),
    ]),
  ];

  // 5 plump, organically tapered 3D arms with subtle natural tip curl & raised tubercle rows
  const armSteps = 7;
  const maxReach = 0.43; // smaller, punchier silhouette than the old 0.57 skinny arms
  for (let arm = 0; arm < 5; arm++) {
    const a = Math.PI / 2 - arm * Math.PI * 2 / 5;
    const cosA = Math.cos(a);
    const sinA = Math.sin(a);
    const perpX = -sinA;
    const perpY = cosA;

    for (let st = 0; st < armSteps; st++) {
      const t = st / (armSteps - 1); // 0 at base -> 1 at rounded tip
      const dist = 0.11 + t * (maxReach - 0.11);
      // Organic fleshy taper: thick base, smooth taper, rounded tip
      const radXY = 0.125 * Math.pow(1 - t * 0.76, 0.85);
      const radZ = 0.105 * Math.pow(1 - t * 0.72, 0.82);
      // Gentle organic forward curl toward the tip so it feels alive
      const zCurl = Math.pow(t, 2.1) * 0.038;
      const cx = cosA * dist;
      const cy = sinA * dist;
      const segColor = t > 0.72 ? starDeep : starBody;

      starParts.push(
        paint(
          new THREE.SphereGeometry(1, 12, 10)
            .scale(radXY * 1.18, radXY * 0.96, radZ)
            .rotateZ(a)
            .translate(cx, cy, zCurl),
          segColor
        )
      );

      // Pronounced puffer-like dorsal & side bumps along each arm
      if (st < armSteps - 1) {
        const bumpR = 0.023 * (1 - t * 0.45);
        for (const side of [-1, 1]) {
          // Spine tubercle
          starParts.push(
            paint(
              new THREE.SphereGeometry(bumpR, 8, 6).translate(cx, cy, zCurl + side * (radZ * 0.94)),
              st % 2 === 0 ? starBump : starBumpTip
            )
          );
          // Paired side margin papillae (like real sea star / puffer spikes)
          if (st >= 1 && st <= 4) {
            const sideOff = radXY * 0.78;
            for (const lat of [-1, 1]) {
              starParts.push(
                paint(
                  new THREE.SphereGeometry(bumpR * 0.78, 7, 5).translate(
                    cx + perpX * sideOff * lat,
                    cy + perpY * sideOff * lat,
                    zCurl + side * (radZ * 0.45)
                  ),
                  starBumpTip
                )
              );
            }
          }
        }
      }
    }
  }

  const double = merge(starParts);
    return { magnet, shield, double };
  }, []);
}

function useObstacleGeometries() {
  return useMemo(() => {
    // Low: a weathered crate with inset planks, frame and diagonal braces.
    const crateParts: THREE.BufferGeometry[] = [
      paint(new THREE.BoxGeometry(2.02, 1.48, 1.3).translate(0, 0.75, 0), "#593c28"),
    ];
    for (const z of [-0.68, 0.68]) {
      for (let row = 0; row < 4; row++) {
        const wood = paint(new THREE.BoxGeometry(1.86, 0.31, 0.075, 32, 2, 1).translate(0, 0.24 + row * 0.34, z), row % 2 ? "#805032" : "#99633d");
        const pos = wood.getAttribute("position"), col = wood.getAttribute("color");
        for (let i = 0; i < pos.count; i++) {
          const x = pos.getX(i), y = pos.getY(i);
          const k = 0.88 + 0.1 * Math.sin(y * 145 + Math.sin(x * 4) * 2) + 0.035 * Math.sin(y * 310 + x * 5);
          col.setXYZ(i, col.getX(i) * k, col.getY(i) * k, col.getZ(i) * k);
        }
        crateParts.push(wood);
      }
      for (const x of [-0.91, 0.91]) crateParts.push(paint(new THREE.BoxGeometry(0.18, 1.5, 0.12).translate(x, 0.75, z * 1.09), "#b58051"));
      for (const y of [0.12, 1.38]) crateParts.push(paint(new THREE.BoxGeometry(2.02, 0.19, 0.12).translate(0, y, z * 1.09), "#a67043"));
      crateParts.push(paint(new THREE.BoxGeometry(2.05, 0.16, 0.09).rotateZ(z < 0 ? -0.59 : 0.59).translate(0, 0.75, z * 1.19), "#bc885b"));
      for (const x of [-0.91, 0.91]) for (const y of [0.12, 1.38]) crateParts.push(paint(new THREE.SphereGeometry(0.035, 8, 6).scale(1, 1, 0.4).translate(x, y, z * 1.2), "#463c33"));
    }
    for (const x of [-1.04, 1.04]) for (const y of [0.12, 1.38]) crateParts.push(paint(new THREE.BoxGeometry(0.1, 0.19, 1.45).translate(x, y, 0), "#9b6944"));
    const low = merge(crateParts);
  // Pirate treasure chest: sculpted organic wood barrel-staves, rounded gold trim, barnacles, faceted gems & coin stacks
  const chestWood = "#8c441c";
  const chestPlank = "#b05a28";
  const chestAged = "#6b3112";
  const chestDark = "#2b0f04";
  const chestGold = "#ffb703";
  const chestGoldBright = "#ffe875";
  const chestGemAqua = "#00f5d4";
  const chestGemRuby = "#ff2a6d";
  const chestGemEmerald = "#06d6a0";
  const chestPearl = "#fff8f0";
  const barnacleShell = "#e6ccb2";
  const barnacleCore = "#9c6644";

  const lidTilt = -0.26;
  const hingeY = 0.78;
  const hingeZ = -0.68;
  const tiltLid = (g: THREE.BufferGeometry) =>
    g.translate(0, -hingeY, -hingeZ).rotateX(lidTilt).translate(0, hingeY, hingeZ);

  // Smooth 14-segment sculpted barrel-vault lid with rounded wooden staves & gold straps
  const archSegments = 14;
  const archRadius = 0.68;
  const archPieces: THREE.BufferGeometry[] = [];
  for (let i = 0; i < archSegments; i++) {
    const a0 = (i / archSegments) * Math.PI;
    const a1 = ((i + 1) / archSegments) * Math.PI;
    const mid = (a0 + a1) * 0.5;
    const segThick = 0.14;
    const segArc = archRadius * (a1 - a0) + 0.032;
    const cy = 0.78 + Math.sin(mid) * (archRadius - segThick * 0.45);
    const cz = Math.cos(mid) * (archRadius - segThick * 0.45);
    const rotX = -(mid - Math.PI / 2);
    const tone = i % 3 === 0 ? chestAged : i % 2 === 0 ? chestPlank : chestWood;
    archPieces.push(
      tiltLid(paint(new THREE.BoxGeometry(2.10, segThick, segArc).rotateX(rotX).translate(0, cy, cz), tone))
    );
    for (const gx of [-0.94, 0, 0.94]) {
      const gcy = 0.78 + Math.sin(mid) * (archRadius + 0.02);
      const gcz = Math.cos(mid) * (archRadius + 0.02);
      archPieces.push(
        tiltLid(paint(new THREE.BoxGeometry(0.15, 0.07, segArc + 0.028).rotateX(rotX).translate(gx, gcy, gcz), i === 6 || i === 7 ? chestGoldBright : chestGold))
      );
      // Rounded dome rivets along the arched gold straps
      if (i === 2 || i === 5 || i === 8 || i === 11) {
        const rcy = 0.78 + Math.sin(mid) * (archRadius + 0.055);
        const rcz = Math.cos(mid) * (archRadius + 0.055);
        archPieces.push(
          tiltLid(paint(new THREE.SphereGeometry(0.038, 8, 6).translate(gx, rcy, rcz), chestGoldBright))
        );
      }
    }
  }

  // Smooth stepped semicircular wooden side caps for the lid
  const lidCaps: THREE.BufferGeometry[] = [];
  for (let i = 0; i < 9; i++) {
    const t = (i + 0.5) / 9;
    const h = 0.095;
    const w = 2 * Math.sqrt(Math.max(0.02, archRadius * archRadius - Math.pow(t * archRadius, 2)));
    for (const sx of [-1.02, 1.02]) {
      lidCaps.push(
        tiltLid(paint(new THREE.BoxGeometry(0.08, h, w * 0.98).translate(sx, 0.78 + t * archRadius * 0.96, 0), chestDark))
      );
    }
  }

  // Helper to build a little sunken-reef barnacle cluster (organic volcano cone + dark center)
  const barnacle = (x: number, y: number, z: number, scale = 1): THREE.BufferGeometry[] => [
    paint(new THREE.SphereGeometry(0.075 * scale, 9, 7).scale(1.15, 0.65, 1.15).translate(x, y, z), barnacleShell),
    paint(new THREE.SphereGeometry(0.036 * scale, 7, 5).translate(x, y + 0.032 * scale, z), barnacleCore),
  ];

  const chestParts: THREE.BufferGeometry[] = [
    // Deep recessed shadow core
    paint(new THREE.BoxGeometry(2.02, 0.78, 1.28).translate(0, 0.39, 0), chestDark),
    // Sculpted, slightly barrel-curved mahogany planks (middle plank bulges out slightly like a real wooden chest)
    ...[
      { py: 0.15, zOff: 0.66, tone: chestAged },
      { py: 0.39, zOff: 0.69, tone: chestPlank },
      { py: 0.63, zOff: 0.66, tone: chestWood },
    ].flatMap(({ py, zOff, tone }) => [
      paint(new THREE.BoxGeometry(2.12, 0.21, 0.09).translate(0, py, zOff), tone),
      paint(new THREE.BoxGeometry(2.12, 0.21, 0.09).translate(0, py, -zOff), tone),
    ]),
    // Slightly bowed side mahogany panels
    ...[-1.04, 1.04].map((sx) =>
      paint(new THREE.SphereGeometry(1, 10, 8).scale(0.08, 0.42, 0.72).translate(sx, 0.39, 0), chestWood)
    ),
    ...archPieces,
    ...lidCaps,
    // Rounded gold lid rim & lower chest rim
    tiltLid(paint(new THREE.BoxGeometry(2.24, 0.10, 1.48).translate(0, 0.78, 0), chestGoldBright)),
    paint(new THREE.BoxGeometry(2.22, 0.09, 1.46).translate(0, 0.76, 0), chestGold),
    paint(new THREE.BoxGeometry(2.24, 0.11, 1.48).translate(0, 0.055, 0), chestGold),
    // Vertical gold straps
    ...[-0.94, 0, 0.94].map((gx) =>
      paint(new THREE.BoxGeometry(0.15, 0.80, 1.50).translate(gx, 0.40, 0), chestGold)
    ),
    // Raised gold dome rivets on the lower straps
    ...[-0.94, 0.94].flatMap((gx) =>
      [0.18, 0.39, 0.60].flatMap((ry) => [
        paint(new THREE.SphereGeometry(0.045, 8, 6).translate(gx, ry, 0.76), chestGoldBright),
        paint(new THREE.SphereGeometry(0.045, 8, 6).translate(gx, ry, -0.76), chestGoldBright),
      ])
    ),
    // Sculpted side gold ring handles (rounded torus rings!)
    ...[-1.13, 1.13].flatMap((hx) => [
      paint(new THREE.SphereGeometry(0.075, 8, 8).translate(hx, 0.50, 0), chestGold),
      paint(new THREE.BoxGeometry(0.06, 0.22, 0.07).translate(hx, 0.38, -0.15), chestGoldBright),
      paint(new THREE.BoxGeometry(0.06, 0.22, 0.07).translate(hx, 0.38, 0.15), chestGoldBright),
      paint(new THREE.BoxGeometry(0.07, 0.08, 0.36).translate(hx, 0.27, 0), chestGoldBright),
    ]),
    // Ornate rounded-shield front lock plate + faceted glowing turquoise gem & keyhole
    paint(new THREE.SphereGeometry(0.24, 12, 10).scale(0.95, 1.05, 0.32).translate(0, 0.66, 0.74), chestGoldBright),
    paint(new THREE.SphereGeometry(0.17, 10, 8).scale(0.92, 1.02, 0.36).translate(0, 0.66, 0.75), chestDark),
    paint(new THREE.SphereGeometry(0.09, 10, 8).translate(0, 0.70, 0.82), chestGemAqua),
    paint(new THREE.BoxGeometry(0.055, 0.11, 0.14).translate(0, 0.59, 0.77), chestGemAqua),
    // Organic rounded mound of gleaming gold treasure inside the cracked-open chest!
    paint(new THREE.SphereGeometry(0.95, 14, 10).scale(1.0, 0.28, 0.62).translate(0, 0.82, 0.02), chestGold),
    paint(new THREE.SphereGeometry(0.75, 12, 8).scale(1.0, 0.28, 0.58).translate(0.05, 0.90, 0.05), chestGoldBright),
    // Faceted cut gemstones (ruby, emerald, aqua) nestled in the gold mound
    paint(new THREE.SphereGeometry(0.14, 8, 6).scale(1.1, 0.85, 1.1).translate(-0.48, 0.99, 0.36), chestGemRuby),
    paint(new THREE.SphereGeometry(0.13, 8, 6).scale(1.1, 0.85, 1.1).translate(0.46, 0.98, 0.38), chestGemEmerald),
    paint(new THREE.SphereGeometry(0.15, 8, 6).scale(1.1, 0.85, 1.1).translate(0.0, 1.03, 0.28), chestGemAqua),
    // Draping string of luminous white pearls hanging over the front-right rim
    ...[0, 1, 2, 3, 4, 5].map((pi) =>
      paint(
        new THREE.SphereGeometry(0.068, 9, 8).translate(0.56 + pi * 0.055, 0.89 - pi * 0.075, 0.71 + Math.sin(pi * 0.5) * 0.04),
        chestPearl
      )
    ),
    // Rounded disc-shaped gold doubloons (flattened spheres so they look like real thick coins!)
    ...[-0.72, -0.52, -0.34, -0.18, 0.18, 0.36, 0.54, 0.74].map((cx, i) =>
      paint(
        new THREE.SphereGeometry(0.095, 10, 6).scale(1.0, 0.34, 1.0).rotateX(0.25).translate(cx, 0.86 + (i % 3) * 0.025, 0.66),
        i % 2 === 0 ? chestGoldBright : chestGold
      )
    ),
    ...[-0.82, -0.42, 0.38, 0.84].map((fx, i) =>
      paint(
        new THREE.SphereGeometry(0.105, 10, 6).scale(1.0, 0.32, 1.0).translate(fx, 0.032, 0.88 + (i % 2) * 0.12),
        chestGoldBright
      )
    ),
    // Sunken-reef barnacle clusters on the lower corners & lid edge so it feels organically underwater!
    ...barnacle(-0.84, 0.08, 0.76, 1.15),
    ...barnacle(-0.73, 0.06, 0.81, 0.85),
    ...barnacle(0.82, 0.08, 0.76, 1.05),
    tiltLid(barnacle(-0.68, 1.34, 0.18, 0.95)[0]),
    tiltLid(barnacle(-0.68, 1.34, 0.18, 0.95)[1]),
  ];
  const chest = merge(chestParts);
    // High: a shipwreck gate to dive under.
    const plank = (y: number, tilt: number, color: string) => {
      const board = paint(new THREE.BoxGeometry(2.16, 0.48, 0.3, 100, 22, 1), color);
      const pos = board.getAttribute("position");
      const col = board.getAttribute("color");
      for (let i = 0; i < pos.count; i++) {
        const x = pos.getX(i), v = pos.getY(i);
        const knot = Math.exp(-((x - 0.35) ** 2 * 22 + (v + 0.035) ** 2 * 110));
        const grain = Math.sin(v * 160 + Math.sin(x * 3 + y) * 2.5 + knot * 7);
        const fine = Math.sin(v * 370 + Math.sin(x * 7) * 1.3);
        const k = 0.83 + grain * 0.12 + fine * 0.04 - knot * 0.23;
        col.setXYZ(i, col.getX(i) * k, col.getY(i) * k, col.getZ(i) * k);
      }
      board.rotateZ(tilt).translate(0, y, 0);
      return merge([
        board,
        ...[-0.82, 0.82].map((x) => paint(new THREE.SphereGeometry(0.045, 8, 6).scale(1, 1, 0.45).translate(x, y + x * Math.sin(tilt), 0.165), "#4c504e")),
      ]);
    };
    const high = merge([
      ...[-1.05, 1.05].map((x) => paint(new THREE.SphereGeometry(0.3, 14, 10).scale(1, 0.5, 1).translate(x, 0.14, 0), "#613924")),
      paint(new THREE.CylinderGeometry(0.11, 0.14, 3.7, 8).translate(-1.05, 1.85, 0), "#8a4b2a"),
      paint(new THREE.CylinderGeometry(0.11, 0.14, 3.7, 8).translate(1.05, 1.85, 0), "#8a4b2a"),
      plank(1.5, 0.0, "#ffc94d"),
      plank(2.2, 0.03, "#f2545b"),
      plank(2.9, -0.03, "#ffc94d"),
      paint(new THREE.SphereGeometry(0.2, 8, 6).translate(-1.05, 3.75, 0), "#ff6f91"),
      paint(new THREE.SphereGeometry(0.2, 8, 6).translate(1.05, 3.75, 0), "#ff6f91"),
      // Rope lashings and barnacles on the old ship timbers.
      ...[-1.05, 1.05].flatMap((x) => [1.22, 1.32, 3.12, 3.22].map((y) =>
        paint(new THREE.TorusGeometry(0.14, 0.035, 5, 12).rotateX(Math.PI / 2).translate(x, y, 0), "#e3c489"))),
      ...[[-1.05, 0.6, 0.13], [1.05, 0.85, 0.12], [-1.05, 2.3, 0.12], [1.05, 2.05, -0.12]].map(([x, y, z]) =>
        paint(new THREE.SphereGeometry(0.06, 6, 4).translate(x ?? 0, y ?? 0, z ?? 0), "#f1ead8")),
      paint(new THREE.BoxGeometry(0.12, 0.7, 0.05).translate(-0.6, 0.95, 0), "#2fae5f"),
      paint(new THREE.BoxGeometry(0.12, 0.5, 0.05).translate(0.5, 1.0, 0), "#2fae5f"),
    ]);
    // Full: a heavy upright naval anchor, one lane wide, with curved arms and pointed flukes.
    const iron = "#294b65", edge = "#6f91a5";
    const anchorParts = [
      paint(new THREE.CylinderGeometry(0.16, 0.22, 3.9, 16).translate(0, 2.15, 0), iron),
      paint(new THREE.TorusGeometry(0.35, 0.105, 12, 32).translate(0, 4.45, 0), edge),
      paint(new THREE.BoxGeometry(1.95, 0.22, 0.3).translate(0, 3.45, 0), iron),
      paint(new THREE.BoxGeometry(1.85, 0.06, 0.035).translate(0, 3.54, 0.17), edge),
      paint(new THREE.SphereGeometry(0.26, 16, 10).scale(1, 0.65, 1).translate(0, 0.36, 0), iron),
      paint(new THREE.CylinderGeometry(0.23, 0.12, 0.3, 12).translate(0, 0.18, 0), iron),
    ];
    for (const side of [-1, 1]) {
      const arm = new THREE.CatmullRomCurve3([
        new THREE.Vector3(0, 0.35, 0), new THREE.Vector3(side * 0.4, 0.42, 0),
        new THREE.Vector3(side * 0.74, 0.72, 0), new THREE.Vector3(side * 0.95, 1.2, 0),
      ]);
      anchorParts.push(paint(new THREE.TubeGeometry(arm, 20, 0.14, 10, false), iron));
      const fluke = new THREE.Shape();
      fluke.moveTo(side * 0.53, 1.13); fluke.lineTo(side * 1.07, 1.65);
      fluke.lineTo(side * 1.05, 0.85); fluke.closePath();
      anchorParts.push(paint(new THREE.ExtrudeGeometry(fluke, { depth: 0.22, bevelEnabled: true, bevelThickness: 0.025, bevelSize: 0.025, bevelSegments: 2 }).translate(0, 0, -0.11), edge));
      anchorParts.push(paint(new THREE.SphereGeometry(0.15, 12, 8).translate(side * 0.98, 3.45, 0), edge));
      for (const y of [1.5, 2.4, 3.4]) anchorParts.push(paint(new THREE.SphereGeometry(0.05, 8, 6).scale(1, 1, 0.5).translate(side * 0.1, y, 0.21), "#a3bcc4"));
    }
    // A heavy chain hangs from the ring and pools on the sand.
    const v = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
    const chain = new THREE.CatmullRomCurve3([v(0.3, 4.72, 0.05), v(0.8, 4.5, 0.2), v(1.13, 3.6, 0.28), v(1.1, 1.6, 0.3), v(1.05, 0.25, 0.34), v(0.7, 0.07, 0.5), v(0.2, 0.07, 0.62)]);
    const up = new THREE.Vector3(0, 1, 0), q = new THREE.Quaternion();
    const LINKS = 30;
    for (let i = 0; i < LINKS; i++) {
      const at = chain.getPointAt(i / (LINKS - 1));
      const link = new THREE.TorusGeometry(0.1, 0.03, 5, 10).scale(1, 1.45, 1).rotateY(i % 2 ? Math.PI / 2 : 0);
      link.applyQuaternion(q.setFromUnitVectors(up, chain.getTangentAt(i / (LINKS - 1)))).translate(at.x, at.y, at.z);
      anchorParts.push(paint(link, i % 2 ? iron : edge));
    }
    // Rust blooms over the iron in patches.
    const rust = new THREE.Color("#a04d26"), flake = new THREE.Color("#d27d3c");
    const full = recolor(merge(anchorParts), (x, y, z, c) => {
      const n = Math.sin(x * 9.1 + y * 6.3) * Math.sin(y * 11.7 + z * 8.9 + x * 3.1) + 0.35 * Math.sin(y * 23 + x * 17);
      if (n > 0.05) c.lerp(n > 0.7 ? flake : rust, Math.min(0.85, (n - 0.05) * 1.6));
    });

    // Net: full-lane suspended nautical fishing net between timber pilings, orange float buoys, hemp rope diamond mesh & kelp
  const netWood = "#7f4f24";
  const netWoodDark = "#582f0e";
  const netRope = "#e9c46a";
  const netRopeDark = "#c99a45";
  const netFloat = "#ff6b35";
  const netFloatStripe = "#ffd166";
  const netKelp = "#2a9d8f";
  const netShell = "#ff8fab";

  const netParts: THREE.BufferGeometry[] = [
    ...[-1.08, 1.08].flatMap((px) => [
      paint(new THREE.SphereGeometry(0.30, 12, 8).scale(1.1, 0.5, 1.0).translate(px, 0.14, 0), "#5f7a8a"),
      paint(new THREE.BoxGeometry(0.20, 3.85, 0.20).translate(px, 1.95, 0), netWood),
      paint(new THREE.BoxGeometry(0.23, 0.14, 0.23).translate(px, 3.88, 0), netWoodDark),
      paint(new THREE.SphereGeometry(0.11, 10, 8).translate(px, 3.98, 0), netFloat),
    ]),
    paint(new THREE.BoxGeometry(2.26, 0.11, 0.11).translate(0, 3.65, 0), netRopeDark),
    paint(new THREE.BoxGeometry(2.22, 0.09, 0.09).translate(0, 0.52, 0), netRopeDark),
  ];

  for (const bx of [-0.72, -0.36, 0, 0.36, 0.72]) {
    netParts.push(
      paint(new THREE.SphereGeometry(0.13, 12, 10).scale(1.25, 0.85, 0.85).translate(bx, 3.65, 0), netFloat),
      paint(new THREE.SphereGeometry(0.135, 10, 8).scale(0.32, 0.88, 0.88).translate(bx, 3.65, 0), netFloatStripe)
    );
  }

  const cols = 6;
  const rows = 7;
  const xMin = -0.96;
  const xMax = 0.96;
  const yMin = 0.58;
  const yMax = 3.58;
  const dx = (xMax - xMin) / cols;
  const dy = (yMax - yMin) / rows;
  const diagLen = Math.hypot(dx, dy);
  const diagAngle = Math.atan2(dy, dx);

  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const cx = xMin + (c + 0.5) * dx;
      const cy = yMin + (r + 0.5) * dy;
      const billowZ = Math.sin(((c + 0.5) / cols) * Math.PI) * Math.sin(((r + 0.5) / rows) * Math.PI) * 0.14;
      netParts.push(
        paint(
          new THREE.BoxGeometry(diagLen * 1.04, 0.048, 0.048)
            .rotateZ(diagAngle)
            .translate(cx, cy, billowZ),
          (r + c) % 2 === 0 ? netRope : netRopeDark
        ),
        paint(
          new THREE.BoxGeometry(diagLen * 1.04, 0.048, 0.048)
            .rotateZ(-diagAngle)
            .translate(cx, cy, billowZ),
          (r + c) % 2 === 0 ? netRopeDark : netRope
        ),
        paint(new THREE.SphereGeometry(0.044, 7, 6).translate(cx, cy, billowZ), netFloatStripe)
      );
    }
  }

  for (const [kx, ky, kh] of [[-0.55, 2.75, 0.55], [0.48, 1.95, 0.62], [-0.15, 1.25, 0.48]]) {
    netParts.push(
      paint(new THREE.BoxGeometry(0.11, kh, 0.04).rotateZ(0.14).translate(kx, ky, 0.12), netKelp),
      paint(new THREE.BoxGeometry(0.09, kh * 0.8, 0.04).rotateZ(-0.18).translate(kx + 0.07, ky - 0.05, 0.11), "#38b000")
    );
  }
  for (const [sx, sy] of [[0.52, 2.85], [-0.48, 1.65]]) {
    netParts.push(
      paint(new THREE.SphereGeometry(0.11, 10, 8).scale(1.1, 1.0, 0.45).translate(sx, sy, 0.13), netShell)
    );
  }

  const net = merge(netParts);

  // Pufferfish: hovers just above the sand, facing the swimmer; swim over it like a crate.
    const sand = new THREE.Color("#f4bf45"), belly = new THREE.Color("#fff4dc"), spot = new THREE.Color("#8a5526");
    const pufferParts: THREE.BufferGeometry[] = [
      recolor(paint(new THREE.SphereGeometry(0.7, 22, 16).scale(1, 0.94, 1.06), "#ffffff"), (x, y, z, c) => {
        c.copy(belly).lerp(sand, THREE.MathUtils.smoothstep(y, -0.3, 0.12));
        if (y > 0 && Math.sin(x * 13) * Math.sin(z * 12 + y * 8) > 0.5) c.lerp(spot, 0.75);
      }),
      paint(new THREE.TorusGeometry(0.075, 0.03, 6, 12).translate(0, -0.1, 0.725), "#e86f86"),
      paint(new THREE.SphereGeometry(0.2, 10, 6).scale(0.14, 1.2, 1).translate(0, 0, -0.84), "#f79a2e"),
    ];
    for (let i = 0; i < 78; i++) {
      const y = 1 - (i + 0.5) / 39;
      const ring = Math.sqrt(1 - y * y), a = i * 2.39996;
      const dir = v(Math.cos(a) * ring, y, Math.sin(a) * ring);
      if (dir.z > 0.55 && Math.abs(dir.y) < 0.5) continue;
      const cone = new THREE.CylinderGeometry(0, 0.045, 0.26, 5).translate(0, 0.13, 0).applyQuaternion(q.setFromUnitVectors(up, dir));
      pufferParts.push(paint(cone.translate(dir.x * 0.68, dir.y * 0.64, dir.z * 0.72), "#fff3cf"));
    }
    for (const side of [-1, 1]) {
      pufferParts.push(
        paint(new THREE.SphereGeometry(0.16, 14, 10).translate(side * 0.3, 0.2, 0.55), "#ffffff"),
        paint(new THREE.SphereGeometry(0.09, 12, 8).translate(side * 0.325, 0.2, 0.665), "#10131c"),
        paint(new THREE.SphereGeometry(0.03, 8, 6).translate(side * 0.3, 0.25, 0.74), "#ffffff"),
        paint(new THREE.SphereGeometry(0.2, 10, 6).scale(1.1, 0.7, 0.14).rotateY(side * -0.5).translate(side * 0.78, -0.02, 0.08), "#f79a2e"),
      );
    }
    const puffer = merge(pufferParts).translate(0, 0.98, 0);

    // Jellyfish: a glowing bell floating at gate height with short trailing arms; dive under it.
    const crown = new THREE.Color("#ff86dc"), hem = new THREE.Color("#a98bff");
    const jellyParts: THREE.BufferGeometry[] = [
      recolor(paint(new THREE.SphereGeometry(1, 26, 12, 0, Math.PI * 2, 0, Math.PI * 0.56).scale(1, 0.82, 1).translate(0, 2.5, 0), "#ffffff"), (x, y, z, c) => {
        c.copy(hem).lerp(crown, THREE.MathUtils.smoothstep(y, 2.4, 3.2)).multiplyScalar(0.9 + 0.1 * Math.cos(Math.atan2(z, x) * 12));
      }),
      paint(new THREE.SphereGeometry(0.55, 16, 8, 0, Math.PI * 2, 0, Math.PI / 2).scale(1, 0.8, 1).translate(0, 2.52, 0), "#ffe3f8"),
      paint(new THREE.TorusGeometry(0.98, 0.07, 6, 28).rotateX(Math.PI / 2).translate(0, 2.36, 0), "#ffe6fb"),
    ];
    for (let i = 0; i < 14; i++) {
      const thick = i >= 10;
      const a = thick ? (i - 10) * Math.PI / 2 + 0.4 : (i / 10) * Math.PI * 2;
      const rad = thick ? 0.3 : 0.82;
      const end = thick ? 1.42 : 1.26 + (i % 3) * 0.12;
      const path = new THREE.CatmullRomCurve3([0, 1, 2, 3].map((k) => {
        const wave = Math.sin(k * 1.9 + i) * 0.09;
        return v(Math.cos(a) * (rad + wave), 2.38 - (k / 3) * (2.38 - end), Math.sin(a) * (rad + wave));
      }));
      jellyParts.push(paint(new THREE.TubeGeometry(path, 8, thick ? 0.07 : 0.028, thick ? 6 : 4, false), thick ? "#ffb5ee" : "#d9b0ff"));
    }
    const jelly = merge(jellyParts);
    [low, chest, high, full, net, puffer, jelly].forEach(surfaceUv);
    return { low, chest, high, full, net, puffer, jelly };
  }, []);
}

function Player({ innerRef }: { innerRef: React.RefObject<THREE.Group | null> }) {
  const id = useUi((s) => (s.shopOpen ? s.preview : s.selected));
  const def = getCharacter(id);
  return (
    <group name="player-swimmer" ref={innerRef} position={[0, BASE_Y, 0]} scale={1.3}>
      <Creature key={def.id} def={def} />
    </group>
  );
}

export function Scene({ onReady }: { onReady: () => void }) {
  const geos = useObstacleGeometries();
  const surfaceMaps = useMemo(() => ({ rough: surfaceDataTexture(83), metal: surfaceDataTexture(49) }), []);
  // Hazards and pearls carry a pale edge light so they stand out from the water behind them.
  const mats = useMemo(() => ({
    low: rimLit(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.85, roughnessMap: surfaceMaps.rough }), "#ffe2b0", 0.45),
    chest: rimLit(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.36, emissive: "#523000", emissiveIntensity: 0.36, roughnessMap: surfaceMaps.rough }), "#fff099", 0.68),
    high: rimLit(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.8, roughnessMap: surfaceMaps.rough }), "#fff0c4", 0.45),
    full: rimLit(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.6, metalness: 0.6, roughnessMap: surfaceMaps.rough, metalnessMap: surfaceMaps.metal }), "#bfeaff", 0.6),
    net: rimLit(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.72, roughnessMap: surfaceMaps.rough }), "#ffe5b4", 0.48),
    puffer: rimLit(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.5 }), "#fff3b8", 0.7),
    jelly: rimLit(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.25, transparent: true, opacity: 0.84, side: THREE.DoubleSide, emissive: "#ff5fd0", emissiveIntensity: 0.4 }), "#fff0ff", 1.1, 2),
    pearl: rimLit(new THREE.MeshPhysicalMaterial({
      color: "#ff5aa6", roughness: 0.1, metalness: 0.35, clearcoat: 1, clearcoatRoughness: 0.08,
      iridescence: 1, iridescenceIOR: 1.7, emissive: "#e9428a", emissiveIntensity: 0.55,
    }), "#ffd6f2", 0.8, 3),
  }), [surfaceMaps]);
  const wake = useMemo(() => {
    const positions = new Float32Array(WAKE_ROWS * 9), colors = new Float32Array(WAKE_ROWS * 9);
    const index: number[] = [];
    for (let i = 0; i < WAKE_ROWS - 1; i++) for (let k = 0; k < 2; k++) {
      const a = i * 3 + k, b = a + 3;
      index.push(a, b, a + 1, a + 1, b, b + 1);
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute("position", new THREE.BufferAttribute(positions, 3));
    geo.setAttribute("color", new THREE.BufferAttribute(colors, 3));
    geo.setIndex(index);
    return { geo, positions, colors, x: new Float32Array(WAKE_ROWS), y: new Float32Array(WAKE_ROWS).fill(BASE_Y), acc: 0, show: 0 };
  }, []);
  const trail = useMemo(() => {
    const positions = new Float32Array(48 * 3), born = new Float32Array(48);
    positions.fill(1000); born.fill(-100);
    const geo = new THREE.BufferGeometry();
    geo.setAttribute("position", new THREE.BufferAttribute(positions, 3));
    return { geo, positions, born, next: 0, at: 0, map: bubbleTexture() };
  }, []);
  const world = useMemo<WorldApi>(() => ({ update: () => {} }), []);
  const player = useRef<THREE.Group>(null);
  const shark = useRef<SharkHandle>(null);
  const introTimer = useRef(0);
  const prevPhase = useRef(ui.get().phase);
  const planks = useRef<THREE.InstancedMesh>(null);
  const plankPool = useRef<{ pos: THREE.Vector3; vel: THREE.Vector3; rot: THREE.Euler; rvel: THREE.Vector3; life: number }[]>([]);
  const pufferFly = useRef<THREE.Mesh>(null);
  const pufferState = useRef({ active: false, pos: new THREE.Vector3(), vel: new THREE.Vector3(), life: 0 });
  const jellyZap = useRef<THREE.Mesh>(null);
  const jellyState = useRef({ life: 0, pos: new THREE.Vector3() });
  const low = useRef<THREE.InstancedMesh>(null);
  const chest = useRef<THREE.InstancedMesh>(null);
  const high = useRef<THREE.InstancedMesh>(null);
  const full = useRef<THREE.InstancedMesh>(null);
  const net = useRef<THREE.InstancedMesh>(null);
  const puffer = useRef<THREE.InstancedMesh>(null);
  const jelly = useRef<THREE.InstancedMesh>(null);
  const hazards = { low, chest, high, full, net, puffer, jelly };
  const aura = useRef<THREE.InstancedMesh>(null);
  const pearls = useRef<THREE.InstancedMesh>(null);
  const fxMesh = useRef<THREE.InstancedMesh>(null);
  const powerGeos = usePowerGeometries();
  const magnetMesh = useRef<THREE.InstancedMesh>(null);
  const shieldMesh = useRef<THREE.InstancedMesh>(null);
  const doubleMesh = useRef<THREE.InstancedMesh>(null);
  const halo = useRef<THREE.InstancedMesh>(null);
  const bubble = useRef<THREE.Mesh>(null);
  // Pooled sparkles and bubbles: pearl pick-ups, the swimmer's trail and the crash burst.
  const fx = useMemo(() => ({
    p: new Float32Array(MAX_FX * 3), v: new Float32Array(MAX_FX * 3),
    life: new Float32Array(MAX_FX), span: new Float32Array(MAX_FX), size: new Float32Array(MAX_FX),
    next: 0, trailAt: 0, color: new THREE.Color(),
  }), []);
  const sun = useRef<THREE.DirectionalLight>(null);
  const run = useRef({
    scroll: 0, time: 0, frames: 0, hudAt: 0, sharkX: 0,
    shake: 0, kick: 0, cam: new THREE.Vector3(),
    look: new THREE.Vector3(0, 1.2, 0.8), pos: new THREE.Vector3(), want: new THREE.Vector3(),
    dummy: new THREE.Object3D(),
    counts: { low: 0, chest: 0, high: 0, full: 0, net: 0, puffer: 0, jelly: 0 } as Record<Look, number>,
  });

  useLayoutEffect(() => {
    const l = sun.current;
    if (!l) return;
    l.target.position.set(0, 0, -14);
    l.target.updateMatrixWorld();
    // Give every sparkle a colour up front, so the colour attribute exists before the first draw.
    const m = fxMesh.current;
    if (m) {
      for (let i = 0; i < MAX_FX; i++) m.setColorAt(i, fx.color.setRGB(1, 1, 1));
      if (m.instanceColor) m.instanceColor.needsUpdate = true;
    }
    const h = halo.current;
    if (h) {
      for (let i = 0; i < MAX_POWER; i++) h.setColorAt(i, fx.color.setRGB(1, 1, 1));
      if (h.instanceColor) h.instanceColor.needsUpdate = true;
    }
  }, [fx]);

  const emit = (rgb: [number, number, number], x: number, y: number, z: number, vx: number, vy: number, vz: number, span: number, size: number) => {
    const i = fx.next;
    fx.next = (i + 1) % MAX_FX;
    fx.p.set([x, y, z], i * 3);
    fx.v.set([vx, vy, vz], i * 3);
    fx.life[i] = span;
    fx.span[i] = span;
    fx.size[i] = size;
    const m = fxMesh.current;
    if (m) {
      m.setColorAt(i, fx.color.setRGB(rgb[0], rgb[1], rgb[2]));
      if (m.instanceColor) m.instanceColor.needsUpdate = true;
    }
  };
  const burst = (rgb: [number, number, number], n: number, x: number, y: number, power: number, span: number, size: number) => {
    for (let i = 0; i < n; i++) {
      const a = Math.random() * Math.PI * 2;
      const b = (Math.random() - 0.3) * Math.PI;
      const k = power * (0.5 + Math.random() * 0.7);
      emit(rgb, x, y, 0, Math.cos(a) * Math.cos(b) * k, Math.sin(b) * k + 1, Math.sin(a) * Math.cos(b) * k * 0.6, span * (0.6 + Math.random() * 0.6), size * (0.6 + Math.random() * 0.8));
    }
  };

  useFrame((state, rawDt) => {
    if (game.phase === "running" && prevPhase.current !== "running") {
      introTimer.current = 2.1;
    }
    prevPhase.current = game.phase;
    const r = run.current;
    const dt = Math.min(rawDt, 0.05);
    const u = ui.get();
    const live = !u.paused;

    // 1. Rules
    if (live) {
      r.time += dt;
      const events = step(game, dt);
      for (const e of events) {
        if (e === "pearl") {
          sfx.pearl();
          burst(PEARL_PINK, 7, game.x, game.y + 0.1, 3.6, 0.42, 0.09);
        }
        if (e === "stumble") {
          const hitLook = game.lastHit ? lookOf(game.lastHit) : "low";
        if (hitLook === "full") sfx.anchorClang();
        else if (hitLook === "puffer") {
          sfx.pufferDeflate();
          pufferState.current.active = true;
          pufferState.current.life = 1.0;
          pufferState.current.pos.set(game.x, 0.32, -0.5);
          pufferState.current.vel.set((Math.random() < 0.5 ? -1 : 1) * 5.8, 0, -4.5);
        }
        else if (hitLook === "jelly") {
          sfx.jellySting();
          jellyState.current.life = 1.0;
          jellyState.current.pos.set(game.x, 0, -0.5);
        }
        else if ((game.lastHit ? lookOf(game.lastHit) : "low") === "puffer") {
          sfx.pufferDeflate();
          pufferState.current.active = true;
          pufferState.current.life = 1.0;
          pufferState.current.pos.set(game.x, game.y + 0.5, -0.5);
          pufferState.current.vel.set((Math.random() < 0.5 ? -1 : 1) * 7.5, 5.5, -6.5);
          burst([1.0, 0.85, 0.25], 24, game.x, game.y + 0.5, 6.5, 0.6, 0.14);
        } else if ((game.lastHit ? lookOf(game.lastHit) : 'low') === 'jelly') {
        sfx.jellySting();
        jellyState.current.life = 1.0;
        jellyState.current.pos.set(game.x, 0, -0.5);
      } else if ((game.lastHit ? lookOf(game.lastHit) : 'low') === 'net') {
        sfx.netSnatch();
      } else if ((game.lastHit ? lookOf(game.lastHit) : 'low') === 'chest') {
        sfx.chestGold();
      } else if ((game.lastHit ? lookOf(game.lastHit) : 'low') === 'high') {
        sfx.boardsSnap();
      } else {
        sfx.boxBreak();
          for (let k = 0; k < 18; k++) {
            plankPool.current.push({
              pos: new THREE.Vector3(game.x + (Math.random() - 0.5) * 1.1, game.y + 0.3 + Math.random() * 1.1, -0.5 + (Math.random() - 0.5) * 0.6),
              vel: new THREE.Vector3((Math.random() - 0.5) * 9, 3.5 + Math.random() * 5.5, -2.5 - Math.random() * 5),
              rot: new THREE.Euler(Math.random() * 6, Math.random() * 6, Math.random() * 6),
              rvel: new THREE.Vector3((Math.random() - 0.5) * 18, (Math.random() - 0.5) * 18, (Math.random() - 0.5) * 18),
              life: 1.0,
            });
          }
        }
                  r.shake = 0.32;
          burst(DEBRIS, 24, game.x, game.y, 5.5, 0.75, 0.13);
          setDanger(true);
        }
        if (e === "safe") setDanger(false);
        if (e === "magnet" || e === "shield" || e === "double") {
          sfx.power();
          burst(POWER_GLOW[e], 18, game.x, game.y, 4.5, 0.6, 0.12);
          powerStarted(e);
        }
        if (e === "shieldPop") {
          const hitLook = game.lastHit ? lookOf(game.lastHit) : "low";
        if (hitLook === "full") sfx.anchorClang();
        else if (hitLook === "puffer") {
        sfx.pufferDeflate();
        pufferState.current.active = true;
        pufferState.current.life = 1.0;
        pufferState.current.pos.set(game.x, game.y + 0.5, -0.5);
        pufferState.current.vel.set((Math.random() < 0.5 ? -1 : 1) * 7.5, 5.5, 6.5);
      }
        else if (hitLook === "jelly") sfx.jellySting();
      else if (hitLook === "net") sfx.netSnatch();
      else if (hitLook === "chest") sfx.chestGold();
      else if (hitLook === "high") sfx.boardsSnap();
      else sfx.boxBreak();
        sfx.pop();
          r.shake = 0.2;
          burst(POWER_GLOW.shield, 28, game.x, game.y, 6, 0.7, 0.12);
          powersChanged();
        }
        if (e === "powerEnd") powersChanged();
        if (e === "crash") {
          const hitLook = game.lastHit ? lookOf(game.lastHit) : "low";
        if (hitLook === "full") sfx.anchorClang();
        else if (hitLook === "puffer") {
        sfx.pufferDeflate();
        pufferState.current.active = true;
        pufferState.current.life = 1.0;
        pufferState.current.pos.set(game.x, game.y + 0.5, -0.5);
        pufferState.current.vel.set((Math.random() < 0.5 ? -1 : 1) * 7.5, 5.5, 6.5);
      }
        else if (hitLook === "jelly") sfx.jellySting();
      else if (hitLook === "net") sfx.netSnatch();
      else if (hitLook === "chest") sfx.chestGold();
      else if (hitLook === "high") sfx.boardsSnap();
      else sfx.boxBreak();
                  r.shake = 0.6;
          burst(FOAM, 34, game.x, game.y, 6.5, 1.1, 0.16);
          setTimeout(() => sfx.sharkChomp(), 140);
          finishRun(scoreOf(game), game.pearls);
        }
      }
      if (game.phase === "running" && r.time - r.hudAt > 0.1) {
        r.hudAt = r.time;
        const score = scoreOf(game);
        if (score !== u.score || game.pearls !== u.pearls || game.streak !== u.streak) ui.set({ score, pearls: game.pearls, streak: game.streak });
      }
    }
    const speed = !live ? 0 : game.phase === "running" ? game.speed : game.phase === "menu" ? MENU_DRIFT : 0;
    r.scroll += speed * dt;
    const t = r.time;

    // 2. World
    world.update(r.scroll, t, live ? dt : 0, speed, game.phase === "menu" ? 0 : game.distance);

    // 3. Player — crisp Subway Surfers-style banking, grounded weight, and smooth swim cadence
      const p = player.current;
      if (p) {
        const isRunning = game.phase === "running";
        const speedNorm = isRunning ? THREE.MathUtils.clamp((game.speed - 14) / 22, 0, 1) : 0;
        const swimFreq = isRunning ? 5.2 + speedNorm * 3.4 : 2.6;
        const bob = Math.sin(t * swimFreq) * (isRunning ? 0.045 : 0.035);
        const dive = isRunning ? game.diveAmount : 0;
        p.position.set(game.x, game.y + bob - dive * 0.12, 0);

        const laneDelta = (LANE_X[game.lane] ?? 0) - game.x;
        const bank = THREE.MathUtils.clamp(laneDelta * 0.34, -0.42, 0.42);
        const targetPitch = THREE.MathUtils.clamp(game.vy * 0.036 - dive * 0.34, -0.45, 0.48);
        const targetYaw = -bank * 0.48 + Math.sin(t * swimFreq) * (isRunning ? 0.035 : 0.015);
        const targetRoll = -bank + Math.cos(t * swimFreq) * (isRunning ? 0.025 : 0.01);
        const rotSmooth = 1 - Math.exp(-18 * dt);
        p.rotation.x += (targetPitch - p.rotation.x) * rotSmooth;
        p.rotation.y += (targetYaw - p.rotation.y) * rotSmooth;
        p.rotation.z += (targetRoll - p.rotation.z) * rotSmooth;

        const jumpStretch = isRunning ? THREE.MathUtils.clamp(Math.abs(game.vy) * 0.0045, 0, 0.065) : 0;
        const bankStretch = isRunning ? Math.min(0.03, Math.abs(bank) * 0.06) : 0;
        const targetX = 1.3 * (1 - jumpStretch * 0.35 + dive * 0.06);
        const targetY = 1.3 * (1 + jumpStretch * 0.55 - dive * 0.11);
        const targetZ = 1.3 * (1 + bankStretch + dive * 0.08);
        const scaleSmooth = 1 - Math.exp(-16 * dt);
        p.scale.x += (targetX - p.scale.x) * scaleSmooth;
        p.scale.y += (targetY - p.scale.y) * scaleSmooth;
        p.scale.z += (targetZ - p.scale.z) * scaleSmooth;
      }

      const bub = bubble.current;
      if (bub) {
        const left = game.phase === "running" ? game.powers.shield : 0;
        const fading = left > 0 && left < 2 && Math.floor(t * 10) % 2 === 0;
        bub.position.set(game.x, game.y, 0);
        bub.scale.setScalar(left > 0 && !fading ? 1.22 + Math.sin(t * 6) * 0.04 : 0.001);
      }

      // 4. Shark
    const sh = shark.current;
    if (sh?.group) {
      r.sharkX += (game.x - r.sharkX) * (1 - Math.exp(-3 * dt));
      sh.group.position.set(r.sharkX, 1.45 + Math.sin(t * 2.2) * 0.12, game.sharkGap);
      sh.group.rotation.y = Math.sin(t * 4.2) * -0.045;
        sh.group.rotation.z = Math.cos(t * 4.2) * 0.03;
      const bite = game.phase === "over" ? 1 : THREE.MathUtils.clamp((5 - game.sharkGap) / 2, 0, 1) * (0.5 + 0.5 * Math.sin(t * 9));
      const lunge = game.phase === "running" ? THREE.MathUtils.clamp((4 - game.sharkGap) / 2, 0, 1) : 0;
      sh.animate(t, bite, lunge);
    }

    // 5. Obstacles and pearls
    const d = r.dummy;
    const counts = r.counts;
    for (const look of LOOKS) counts[look] = 0;
    for (const o of game.obstacles) {
      const look = lookOf(o);
      const mesh = hazards[look].current;
      const n = counts[look];
      if (!mesh || n >= MAX_OBSTACLES) continue;
      d.position.set(LANE_X[o.lane] ?? 0, 0, -(o.d - game.distance));
      d.rotation.set(0, look === "low" || look === "chest" || look === "full" || look === "net" ? (o.id % 2) * Math.PI : 0, 0);
      d.scale.setScalar(1);
      if (look === "puffer") {
        // Bobs and breathes in place.
        d.position.y = Math.sin(t * 2.4 + o.id) * 0.07;
        d.rotation.y = Math.sin(t * 1.3 + o.id) * 0.22;
        d.scale.setScalar(1 + Math.sin(t * 2 + o.id) * 0.03);
      } else if (look === "jelly") {
        const pulse = Math.sin(t * 3 + o.id);
        d.scale.set(1 + pulse * 0.06, 1 - pulse * 0.04, 1 + pulse * 0.06);
      }
      d.updateMatrix();
      mesh.setMatrixAt(n, d.matrix);
      counts[look] = n + 1;
    }
    for (const look of LOOKS) {
      const mesh = hazards[look].current;
      if (!mesh) continue;
      mesh.count = counts[look];
      mesh.instanceMatrix.needsUpdate = true;
    }
    const pm = pearls.current;
    if (pm) {
      let n = 0;
      for (const pl of game.pearlList) {
        if (n >= MAX_PEARLS) break;
        const pull = pl.pull * pl.pull;
        const lx = LANE_X[pl.lane] ?? 0;
        d.position.set(lx + (game.x - lx) * pull, pl.y + (game.y - pl.y) * pull + Math.sin(t * 4 + pl.id) * 0.08, -(pl.d - game.distance) * (1 - pull));
        d.rotation.set(0, 0, 0);
        d.scale.setScalar(1);
        d.updateMatrix();
        pm.setMatrixAt(n, d.matrix);
        // A soft glow around each pearl, fading with distance.
        d.scale.setScalar(THREE.MathUtils.clamp(1 + d.position.z / AURA_RANGE, 0, 1) * (1 + Math.sin(t * 5 + pl.id) * 0.08));
        d.updateMatrix();
        aura.current?.setMatrixAt(n++, d.matrix);
      }
      pm.count = n;
      pm.instanceMatrix.needsUpdate = true;
      if (aura.current) {
        aura.current.count = n;
        aura.current.instanceMatrix.needsUpdate = true;
      }
    }

    // Power-ups: a spinning icon inside a soft glow.
    const hm = halo.current;
    let nHalo = 0;
    for (const kind of POWER_KINDS) {
      const mesh = kind === "magnet" ? magnetMesh.current : kind === "shield" ? shieldMesh.current : doubleMesh.current;
      if (!mesh) continue;
      let n = 0;
      for (const pu of game.powerUps) {
        if (pu.kind !== kind || n >= MAX_POWER) continue;
        d.position.set(LANE_X[pu.lane] ?? 0, BASE_Y + Math.sin(t * 3 + pu.id) * 0.12, -(pu.d - game.distance));
        d.rotation.set(0, t * 2.6 + pu.id, 0);
        d.scale.setScalar(1.6);
        d.updateMatrix();
        mesh.setMatrixAt(n++, d.matrix);
        if (hm && kind === "magnet" && nHalo < MAX_POWER) {
          d.scale.setScalar(1.15 + Math.sin(t * 5 + pu.id) * 0.1);
          d.updateMatrix();
          hm.setMatrixAt(nHalo, d.matrix);
          const c = POWER_GLOW[kind];
          hm.setColorAt(nHalo++, fx.color.setRGB(c[0], c[1], c[2]));
        }
      }
      mesh.count = n;
      mesh.instanceMatrix.needsUpdate = true;
    }
    if (hm) {
      hm.count = nHalo;
      hm.instanceMatrix.needsUpdate = true;
      if (hm.instanceColor) hm.instanceColor.needsUpdate = true;
    }

    // 6. Sparkles and bubbles
    const fdt = live ? dt : 0;
    if (live && game.phase === "running" && t - fx.trailAt > 0.045) {
      fx.trailAt = t;
      emit(FOAM, game.x + (Math.random() - 0.5) * 0.3, game.y + (Math.random() - 0.5) * 0.3, 0.7,
        (Math.random() - 0.5) * 0.6, 0.5 + Math.random() * 0.7, -4, 0.4, 0.04 + Math.random() * 0.05);
    }
    // A separate pool of transparent rising bubbles follows the player's tail.
    if (live && game.phase === "running" && t - trail.at > 0.07) {
      trail.at = t;
      const i = trail.next; trail.next = (i + 1) % 48;
      trail.born[i] = t;
      trail.positions.set([game.x + Math.sin(i * 3.7) * 0.2, game.y, 0.9], i * 3);
    }
    for (let i = 0; i < 48; i++) {
      if (t - (trail.born[i] ?? -100) > 1.4) { trail.positions[i * 3 + 1] = 1000; continue; }
      trail.positions[i * 3 + 1] = (trail.positions[i * 3 + 1] ?? 0) + fdt * 1.1;
      trail.positions[i * 3 + 2] = (trail.positions[i * 3 + 2] ?? 0) + fdt * (speed * 0.5 + 1);
    }
    trail.geo.getAttribute("position").needsUpdate = true;
    // Water-wake ribbon: a soft strip that follows the path the swimmer just took.
    const running = live && game.phase === "running";
    wake.show += ((running ? 1 : 0) - wake.show) * (1 - Math.exp(-6 * dt));
    if (running) {
      wake.acc += dt;
      while (wake.acc > WAKE_STEP) {
        wake.acc -= WAKE_STEP;
        wake.x.copyWithin(1, 0, WAKE_ROWS - 1);
        wake.y.copyWithin(1, 0, WAKE_ROWS - 1);
      }
    }
    wake.x[0] = game.x;
    wake.y[0] = game.y;
    for (let i = 0; i < WAKE_ROWS; i++) {
      const f = i / (WAKE_ROWS - 1);
      const wx = wake.x[i] ?? 0, wy = (wake.y[i] ?? 0) - 0.04 + f * 0.25, wz = 0.8 + i * 0.3;
      const half = 0.07 + f * 0.34 + Math.sin(t * 9 - i * 0.9) * 0.02;
      const glow = Math.pow(1 - f, 1.4) * Math.min(1, i / 2) * wake.show;
      for (let k = 0; k < 3; k++) {
        const at = (i * 3 + k) * 3;
        wake.positions[at] = wx + (k - 1) * half;
        wake.positions[at + 1] = wy;
        wake.positions[at + 2] = wz;
        const c = k === 1 ? glow : 0;
        wake.colors[at] = c * 0.55; wake.colors[at + 1] = c * 0.95; wake.colors[at + 2] = c;
      }
    }
    wake.geo.getAttribute("position").needsUpdate = true;
    wake.geo.getAttribute("color").needsUpdate = true;
    const fm = fxMesh.current;
    if (fm) {
      for (let i = 0; i < MAX_FX; i++) {
        const k = i * 3;
        const life = Math.max(0, (fx.life[i] ?? 0) - fdt);
        fx.life[i] = life;
        fx.p[k] = (fx.p[k] ?? 0) + (fx.v[k] ?? 0) * fdt;
        fx.p[k + 1] = (fx.p[k + 1] ?? 0) + (fx.v[k + 1] ?? 0) * fdt;
        fx.p[k + 2] = (fx.p[k + 2] ?? 0) + ((fx.v[k + 2] ?? 0) + speed) * fdt;
        const f = life > 0 ? life / (fx.span[i] || 1) : 0;
        d.position.set(fx.p[k] ?? 0, fx.p[k + 1] ?? 0, fx.p[k + 2] ?? 0);
        d.rotation.set(0, 0, 0);
        d.scale.setScalar((fx.size[i] ?? 0) * Math.sin(f * Math.PI * 0.5 + 0.0001) * (f > 0 ? 1 : 0));
        d.updateMatrix();
        fm.setMatrixAt(i, d.matrix);
      }
      fm.instanceMatrix.needsUpdate = true;
    }

    // 6b. Wood planks, deflating pufferfish blow-away & electric jellyfish sting aura
    if (planks.current) {
      const active = plankPool.current;
      for (let i = active.length - 1; i >= 0; i--) {
        const p = active[i];
        if (!p) continue;
        p.life -= dt * 1.1;
        if (p.life <= 0) { active.splice(i, 1); continue; }
        p.vel.y -= 14 * dt;
        p.pos.addScaledVector(p.vel, dt);
        p.rot.x += p.rvel.x * dt;
        p.rot.y += p.rvel.y * dt;
        p.rot.z += p.rvel.z * dt;
      }
      for (let i = 0; i < 54; i++) {
        const p = active[i];
        if (p) {
          r.dummy.position.copy(p.pos);
          r.dummy.rotation.copy(p.rot);
          r.dummy.scale.setScalar(Math.max(0.01, p.life));
        } else {
          r.dummy.position.set(0, -999, 0);
          r.dummy.scale.setScalar(0.001);
        }
        r.dummy.updateMatrix();
        planks.current.setMatrixAt(i, r.dummy.matrix);
      }
      planks.current.instanceMatrix.needsUpdate = true;
    }
    if (pufferFly.current) {
    const pf = pufferState.current;
    if (pf.active && pf.life > 0) {
      pf.life -= dt * 0.72;
      const t = 1 - Math.max(0, pf.life);
      pf.pos.x += (pf.vel.x >= 0 ? 4.8 : -4.8) * dt;
      pf.pos.z = THREE.MathUtils.lerp(-0.4, 2.2, Math.min(1, t * 1.4));
      const arcY = 1.0 + Math.sin(t * Math.PI) * 2.1 + Math.abs(Math.sin(t * Math.PI * 3)) * (1 - t) * 0.6;
      pufferFly.current.visible = true;
      pufferFly.current.position.set(pf.pos.x, arcY, pf.pos.z);
      const puffScale = 1.35 * (1 - t * 0.25);
      pufferFly.current.scale.set(puffScale, puffScale, puffScale);
      const dir = pf.vel.x >= 0 ? -1 : 1;
      pufferFly.current.rotation.z += dir * 20 * dt;
      pufferFly.current.rotation.y += dir * 12 * dt;
      pufferFly.current.rotation.x += 8 * dt;
    } else {
      pf.active = false;
      pufferFly.current.visible = false;
      pufferFly.current.rotation.set(0, 0, 0);
    }
  }
    if (jellyZap.current) {
      const jz = jellyState.current;
      if (jz.life > 0) {
        jz.life = Math.max(0, jz.life - dt * 1.6);
        jellyZap.current.visible = true;
        // Stay completely stationary where hit
        jellyZap.current.position.copy(jz.pos);
        jellyZap.current.rotation.set(0, 0, 0);
        jellyZap.current.scale.set(1, 1, 1);
      } else {
        jellyZap.current.visible = false;
      }
    }

    // 7. Camera
    const cam = state.camera as THREE.PerspectiveCamera;
    const portrait = state.size.width < state.size.height;
    const rush = game.phase === "running" ? THREE.MathUtils.clamp((game.speed - START_SPEED) / (MAX_SPEED - START_SPEED), 0, 1) : 0;
    r.kick += (rush * SPEED_FOV - r.kick) * (1 - Math.exp(-2 * dt));
    const fov = (portrait ? 74 : 58) + r.kick;
    if (Math.abs(cam.fov - fov) > 0.02) {
      cam.fov = fov;
      cam.updateProjectionMatrix();
    }
    if (game.phase === "menu") {
      r.pos.set(portrait ? 1.9 : 2.7, 1.9, portrait ? -4.4 : -3.5);
      r.want.set(0, u.shopOpen ? (portrait ? 0.1 : 0.55) : 1.15, 0.9);
    } else {
      // With the shark right behind, rise and pull back so it never hides the swimmer.
      const lift = game.phase === "running" ? THREE.MathUtils.clamp((SHARK_LIFT_GAP - game.sharkGap) / 2.4, 0, 1) : 0;
      r.pos.set(game.x * 0.55, (portrait ? 5.6 : 4.3) + lift * 1.7, (portrait ? 10.2 : 7.6) + lift * 1.4);
      r.want.set(game.x * 0.45, 1.4, -9);
      if (introTimer.current > 0 && game.phase === "running") {
        introTimer.current = Math.max(0, introTimer.current - dt);
        const p = 1 - introTimer.current / 2.1;
        const ease = 1 - Math.pow(1 - p, 3);
        r.pos.set(
          THREE.MathUtils.lerp(2.6, r.pos.x, ease),
          THREE.MathUtils.lerp(1.45, r.pos.y, ease),
          THREE.MathUtils.lerp(-4.2, r.pos.z, ease)
        );
        r.want.set(game.x * 0.5, 1.2, THREE.MathUtils.lerp(3.5, -9, ease));
        if (shark.current?.group) {
          shark.current.group.position.z = THREE.MathUtils.lerp(2.4, game.sharkGap, ease);
          shark.current.animate(t, 1 - ease * 0.7, 1 - ease * 0.5);
        }
      }
    }
    const k = r.frames < 2 ? 1 : 1 - Math.exp(-4 * dt);
    r.cam.lerp(r.pos, k);
    r.shake *= Math.exp(-6 * dt);
    cam.position.set(
      r.cam.x + Math.sin(t * 61) * r.shake * 0.35,
      r.cam.y + Math.sin(t * 47) * r.shake * 0.3,
      r.cam.z,
    );
    r.look.lerp(r.want, k);
    cam.lookAt(r.look);

    // 8. Ready signal, after everything has been drawn once (shaders compiled).
    r.frames++;
    if (r.frames === 2) state.gl.compile(state.scene, cam);
    if (r.frames === 4) onReady();
  });

  return (
    <>
      <color attach="background" args={[FOG_COLOR]} />
      <fog attach="fog" args={[FOG_COLOR, 48, 130]} />
      <hemisphereLight args={["#7ee8f2", "#1a6e8a", 0.55]} />
      <Environment resolution={64} frames={2} environmentIntensity={0.4}>
        <color attach="background" args={[FOG_COLOR]} />
        <Lightformer intensity={2} color="#c9f6ff" position={[0, 6, 0]} rotation-x={Math.PI / 2} scale={[14, 14, 1]} />
        <Lightformer intensity={1.3} color="#9ed9e8" position={[-6, 1, 0]} rotation-y={Math.PI / 2} scale={[14, 5, 1]} />
        <Lightformer intensity={1.3} color="#9ed9e8" position={[6, 1, 0]} rotation-y={-Math.PI / 2} scale={[14, 5, 1]} />
        <Lightformer intensity={0.9} color="#efe0ae" position={[0, -5, 0]} rotation-x={-Math.PI / 2} scale={[14, 14, 1]} />
      </Environment>
      <directionalLight
        ref={sun}
        position={[9, 26, -14]}
        intensity={1.2}
        color="#fff0ce"
        castShadow
        shadow-mapSize={[2048, 2048]}
        shadow-normalBias={0.05}
        shadow-camera-left={-46}
        shadow-camera-right={46}
        shadow-camera-top={16}
        shadow-camera-bottom={-16}
        shadow-camera-near={1}
        shadow-camera-far={60}
      />

      {/* Cool back light, so swimmers and reef get a bright edge. */}
      <directionalLight position={[-4, 7, -24]} intensity={0.5} color="#b9edff" />

      <World api={world} />
      <Player innerRef={player} />
      <Shark ref={shark} />
      <mesh ref={pufferFly} geometry={geos.puffer} visible={false}>
        <meshStandardMaterial vertexColors roughness={0.45} />
      </mesh>
      <group ref={jellyZap as unknown as React.RefObject<THREE.Group>} visible={false}>
        <mesh geometry={geos.jelly}>
          <meshStandardMaterial vertexColors emissive="#00f0ff" emissiveIntensity={1.6} roughness={0.3} />
        </mesh>
        <mesh position={[0, 1.35, 0]}>
          <cylinderGeometry args={[0.58, 0.42, 1.05, 8, 3, true]} />
          <meshBasicMaterial color="#ffe600" wireframe transparent opacity={0.95} />
        </mesh>
        <mesh position={[0, 1.35, 0]} rotation={[0, 0.6, 0]}>
          <cylinderGeometry args={[0.48, 0.36, 1.0, 6, 3, true]} />
          <meshBasicMaterial color="#00f5ff" wireframe transparent opacity={0.95} />
        </mesh>
      </group>
      <instancedMesh ref={planks} args={[undefined, undefined, 54]} frustumCulled={false}>
        <boxGeometry args={[0.58, 0.09, 0.25]} />
        <meshStandardMaterial color="#a67043" roughness={0.72} />
      </instancedMesh>

      <instancedMesh ref={low} args={[geos.low, mats.low, MAX_OBSTACLES]} frustumCulled={false} castShadow receiveShadow />
      <instancedMesh ref={chest} args={[geos.chest, mats.chest, MAX_OBSTACLES]} frustumCulled={false} castShadow receiveShadow />
      <instancedMesh ref={high} args={[geos.high, mats.high, MAX_OBSTACLES]} frustumCulled={false} castShadow receiveShadow />
      <instancedMesh ref={full} args={[geos.full, mats.full, MAX_OBSTACLES]} frustumCulled={false} castShadow receiveShadow />
      <instancedMesh ref={net} args={[geos.net, mats.net, MAX_OBSTACLES]} frustumCulled={false} castShadow receiveShadow />
      <instancedMesh ref={puffer} args={[geos.puffer, mats.puffer, MAX_OBSTACLES]} frustumCulled={false} castShadow receiveShadow />
      <instancedMesh ref={jelly} args={[geos.jelly, mats.jelly, MAX_OBSTACLES]} frustumCulled={false} />
      <instancedMesh ref={pearls} args={[undefined, mats.pearl, MAX_PEARLS]} frustumCulled={false}>
        <sphereGeometry args={[0.27, 20, 14]} />
      </instancedMesh>
      <instancedMesh visible={false} ref={aura} args={[undefined, undefined, MAX_PEARLS]} frustumCulled={false}>
        <sphereGeometry args={[0.46, 12, 8]} />
        <meshBasicMaterial color="#ff7ab8" transparent opacity={0.16} blending={THREE.AdditiveBlending} depthWrite={false} fog={false} />
      </instancedMesh>
      <instancedMesh ref={magnetMesh} args={[powerGeos.magnet, undefined, MAX_POWER]} frustumCulled={false} receiveShadow>
        <meshStandardMaterial vertexColors roughness={0.3} metalness={0.2} />
      </instancedMesh>
      <instancedMesh ref={shieldMesh} args={[powerGeos.shield, undefined, MAX_POWER]} frustumCulled={false} receiveShadow>
        <meshPhysicalMaterial vertexColors transparent opacity={0.8} roughness={0.05} metalness={0.15} clearcoat={1} depthWrite={false}
          customProgramCacheKey={() => "pickup-bubble-rim"}
          onBeforeCompile={(shader) => {
            shader.fragmentShader = shader.fragmentShader.replace("#include <normal_fragment_maps>", `#include <normal_fragment_maps>
              float bubbleEdge = pow(1.0 - abs(dot(normalize(normal), normalize(vViewPosition))), 2.5);
              diffuseColor.a *= 0.2 + bubbleEdge * 0.8;
              diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.9, 1.0, 1.0), bubbleEdge * 0.7);
            `);
          }} />
      </instancedMesh>
      <instancedMesh ref={doubleMesh} args={[powerGeos.double, undefined, MAX_POWER]} frustumCulled={false} receiveShadow>
        <meshStandardMaterial vertexColors roughness={0.32} metalness={0.2} />
      </instancedMesh>
      <instancedMesh ref={halo} args={[undefined, undefined, MAX_POWER]} frustumCulled={false}>
        <sphereGeometry args={[0.78, 20, 14]} />
        <meshBasicMaterial transparent opacity={0.2} blending={THREE.AdditiveBlending} depthWrite={false} fog={false} />
      </instancedMesh>
      {/* The bubble shield around the swimmer. */}
      <mesh ref={bubble} scale={0.001}>
        <sphereGeometry args={[1, 28, 18]} />
        <meshPhysicalMaterial color="#7fe9ff" transparent opacity={0.75} roughness={0.05} metalness={0.15} clearcoat={1} depthWrite={false} fog={false} customProgramCacheKey={() => "active-bubble-rim"} onBeforeCompile={(shader) => { shader.fragmentShader = shader.fragmentShader.replace("#include <normal_fragment_maps>", "#include <normal_fragment_maps>\nfloat bubbleEdge = pow(1.0 - abs(dot(normalize(normal), normalize(vViewPosition))), 2.6);\ndiffuseColor.a *= 0.04 + bubbleEdge * 0.92;\ndiffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.88, 0.98, 1.0), bubbleEdge * 0.75);"); }} />
      </mesh>
      <points visible={false} name="player-bubble-trail" geometry={trail.geo} frustumCulled={false}>
        <pointsMaterial map={trail.map} color="#c8f8ff" size={0.2} transparent opacity={0.75} depthWrite={false} />
      </points>
      <mesh visible={false} name="player-wake" geometry={wake.geo} frustumCulled={false}>
        <meshBasicMaterial vertexColors transparent opacity={0.55} blending={THREE.AdditiveBlending} side={THREE.DoubleSide} depthWrite={false} fog={false} />
      </mesh>
      <instancedMesh ref={fxMesh} args={[undefined, undefined, MAX_FX]} frustumCulled={false}>
        <sphereGeometry args={[1, 8, 6]} />
        <meshBasicMaterial transparent opacity={0.9} blending={THREE.AdditiveBlending} depthWrite={false} fog={false} />
      </instancedMesh>

      {!(/iPhone|iPad|iPod|Android/i.test(navigator.userAgent)) && <EffectComposer multisampling={0}>
        <Bloom mipmapBlur luminanceThreshold={0.85} intensity={0.62} />
        <HueSaturation saturation={0.18} />
        <BrightnessContrast brightness={0.01} contrast={0.24} />
        <Vignette darkness={0.18} offset={0.3} />
        <ToneMapping mode={ToneMappingMode.ACES_FILMIC} />
      </EffectComposer>}
    </>
  );
}

