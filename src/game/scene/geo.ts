// Geometry and texture helpers shared by the scene.
import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";

export const shared = { time: { value: 0 } };

/** Deterministic random stream. */
export function rng(seed: number): () => number {
  let s = seed | 0;
  return () => {
    s = (s + 0x6d2b79f5) | 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Lumpy rock look: move each vertex by a hash of its position, so shared corners stay welded. */
export function jitter(geo: THREE.BufferGeometry, amount: number): THREE.BufferGeometry {
  const pos = geo.getAttribute("position");
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const z = pos.getZ(i);
    const h = Math.sin(x * 12.9898 + y * 78.233 + z * 37.719) * 43758.5453;
    const k = 1 + (h - Math.floor(h) - 0.5) * amount;
    pos.setXYZ(i, x * k, y * k, z * k);
  }
  return geo;
}

/** Vertex-colored, non-indexed copy ready to merge. */
export function paint(geo: THREE.BufferGeometry, color: string, flat = false): THREE.BufferGeometry {
  const g = geo.index ? geo.toNonIndexed() : geo;
  g.deleteAttribute("uv");
  if (flat) g.computeVertexNormals();
  const c = new THREE.Color(color);
  const n = g.getAttribute("position").count;
  const arr = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) {
    arr[i * 3] = c.r;
    arr[i * 3 + 1] = c.g;
    arr[i * 3 + 2] = c.b;
  }
  g.setAttribute("color", new THREE.BufferAttribute(arr, 3));
  return g;
}

export function merge(parts: THREE.BufferGeometry[]): THREE.BufferGeometry {
  return mergeGeometries(parts, false) ?? new THREE.BufferGeometry();
}

/** Flat fin from an outline. Outline x runs toward the tail (+z), y is up. */
export function finGeo(points: [number, number][], depth = 0.03): THREE.BufferGeometry {
  const shape = new THREE.Shape();
  points.forEach(([x, y], i) => (i === 0 ? shape.moveTo(x, y) : shape.lineTo(x, y)));
  shape.closePath();
  const g = new THREE.ExtrudeGeometry(shape, { depth, bevelEnabled: false });
  g.translate(0, 0, -depth / 2);
  g.rotateY(-Math.PI / 2);
  return g;
}

function canvas(size: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const c = document.createElement("canvas");
  c.width = c.height = size;
  return [c, c.getContext("2d") as CanvasRenderingContext2D];
}

function finish(c: HTMLCanvasElement, srgb: boolean): THREE.CanvasTexture {
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}

/** Cheap local projection for procedural models using surface data maps. */
export function surfaceUv(g: THREE.BufferGeometry): THREE.BufferGeometry {
  if (g.hasAttribute("uv")) return g;
  const p = g.getAttribute("position"), uv = new Float32Array(p.count * 2);
  for (let i = 0; i < p.count; i++) { uv[i * 2] = p.getX(i) * 0.35 + p.getZ(i) * 0.2; uv[i * 2 + 1] = p.getY(i) * 0.4 + p.getZ(i) * 0.3; }
  g.setAttribute("uv", new THREE.BufferAttribute(uv, 2));
  return g;
}

/** Linear data map: fine mineral/wood roughness, never treated as colour. */
export function surfaceDataTexture(seed = 83): THREE.CanvasTexture {
  const S = 128;
  const [c, g] = canvas(S);
  const img = g.createImageData(S, S), r = rng(seed);
  for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
    const i = (y * S + x) * 4;
    const grain = Math.sin(y * 0.6 + Math.sin(x * 0.09) * 3);
    const v = Math.round(175 + r() * 55 + grain * 12);
    img.data[i] = img.data[i + 1] = img.data[i + 2] = v;
    img.data[i + 3] = 255;
  }
  g.putImageData(img, 0, 0);
  return finish(c, false);
}

/** Rippled, speckled sand that tiles. */
export function sandTexture(): THREE.CanvasTexture {
  const S = 512;
  const [c, g] = canvas(S);
  g.fillStyle = "#f0dcaa";
  g.fillRect(0, 0, S, S);
  const r = rng(11);
  for (let i = 0; i < 40; i++) {
    const y = (i / 40) * S;
    g.strokeStyle = i % 2 ? "rgba(255,244,205,0.35)" : "rgba(150,118,70,0.22)";
    g.lineWidth = 3 + r() * 4;
    g.beginPath();
    const ph = r() * 6.28;
    for (let x = 0; x <= S; x += 8) {
      const yy = y + Math.sin((x / S) * Math.PI * 4 + ph) * 6 + Math.sin((x / S) * Math.PI * 10 + ph * 2) * 2;
      if (x === 0) g.moveTo(x, yy);
      else g.lineTo(x, yy);
    }
    g.stroke();
  }
  for (let i = 0; i < 1100; i++) {
    const v = r();
    g.fillStyle = v < 0.5 ? "rgba(120,92,55,0.35)" : v < 0.85 ? "rgba(255,250,225,0.5)" : "rgba(230,120,90,0.45)";
    g.fillRect(r() * S, r() * S, 1 + r() * 2.2, 1 + r() * 2.2);
  }
  return finish(c, true);
}

/** Bright caustic web on black that tiles: rings drawn wrapped around the edges. */
export function causticTexture(): THREE.CanvasTexture {
  const S = 512;
  const [c, g] = canvas(S);
  g.fillStyle = "#000";
  g.fillRect(0, 0, S, S);
  const r = rng(23);
  g.globalCompositeOperation = "lighter";
  for (let i = 0; i < 46; i++) {
    const x = r() * S;
    const y = r() * S;
    const rx = 26 + r() * 52;
    const ry = 22 + r() * 44;
    const rot = r() * 3.14;
    g.strokeStyle = `rgba(190,245,255,${0.28 + r() * 0.3})`;
    g.lineWidth = 2.5 + r() * 3.5;
    for (const ox of [-S, 0, S]) {
      for (const oy of [-S, 0, S]) {
        g.beginPath();
        g.ellipse(x + ox, y + oy, rx, ry, rot, 0, Math.PI * 2);
        g.stroke();
      }
    }
  }
  return finish(c, true);
}

function rr(g: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, rad: number): void {
  g.beginPath();
  g.moveTo(x + rad, y);
  g.arcTo(x + w, y, x + w, y + h, rad);
  g.arcTo(x + w, y + h, x, y + h, rad);
  g.arcTo(x, y + h, x, y, rad);
  g.arcTo(x, y, x + w, y, rad);
  g.closePath();
}

/** The three-lane track: packed pale seabed sand, sunk a little toward the stone curbs, with ripples and scattered pebbles. */
export function pathTexture(): THREE.CanvasTexture {
  const S = 512;
  const [c, g] = canvas(S);
  const r = rng(5);
  g.fillStyle = "#f7edd3";
  g.fillRect(0, 0, S, S);
  // Fine wind-blown ripples running across the track.
  for (let i = 0; i < 64; i++) {
    const y = (i / 64) * S;
    g.strokeStyle = i % 2 ? "rgba(255,255,244,0.5)" : "rgba(176,146,98,0.2)";
    g.lineWidth = 1.5 + r() * 2;
    g.beginPath();
    const ph = r() * 6.28;
    for (let x = 0; x <= S; x += 8) {
      const yy = y + Math.sin((x / S) * Math.PI * 6 + ph) * 3;
      if (x === 0) g.moveTo(x, yy); else g.lineTo(x, yy);
    }
    g.stroke();
  }
  for (let i = 0; i < 900; i++) {
    g.fillStyle = r() < 0.55 ? "rgba(150,120,80,0.28)" : "rgba(255,255,250,0.6)";
    g.fillRect(r() * S, r() * S, 1 + r() * 1.8, 1 + r() * 1.8);
  }
  // Smooth pebbles, kept clear of the lane centres so pearls and hazards stay readable.
  const tones = ["#8f9aa6", "#b9a98c", "#6f7f8f", "#d8cbb0", "#a58b74"];
  for (let i = 0; i < 46; i++) {
    const lane = Math.floor(r() * 4);
    const x = ([0.07, 0.345, 0.655, 0.93][lane] ?? 0.5) * S + (r() - 0.5) * 46;
    const y = r() * S;
    const rad = 3 + r() * 5;
    for (const oy of [-S, 0, S]) {
      g.fillStyle = "rgba(96,72,44,0.35)";
      g.beginPath(); g.ellipse(x + 1.5, y + oy + 2.5, rad * 1.25, rad, 0.4, 0, Math.PI * 2); g.fill();
      g.fillStyle = tones[i % tones.length] ?? "#8f9aa6";
      g.beginPath(); g.ellipse(x, y + oy, rad * 1.2, rad * 0.9, 0.4, 0, Math.PI * 2); g.fill();
      g.fillStyle = "rgba(255,255,255,0.45)";
      g.beginPath(); g.ellipse(x - rad * 0.3, y + oy - rad * 0.3, rad * 0.4, rad * 0.25, 0.4, 0, Math.PI * 2); g.fill();
    }
  }
  // A shallow worn groove under each row of lane shells.
  for (const u of [0.345, 0.655]) {
    const groove = g.createLinearGradient(u * S - 12, 0, u * S + 12, 0);
    groove.addColorStop(0, "rgba(120,88,48,0)");
    groove.addColorStop(0.5, "rgba(120,88,48,0.4)");
    groove.addColorStop(1, "rgba(120,88,48,0)");
    g.fillStyle = groove;
    g.fillRect(u * S - 12, 0, 24, S);
  }
  // The track dips toward the curbs: soft shade along both edges.
  for (const [x0, x1] of [[0, 46], [S, S - 46]] as const) {
    const edge = g.createLinearGradient(x0, 0, x1, 0);
    edge.addColorStop(0, "rgba(104,74,40,0.6)");
    edge.addColorStop(1, "rgba(104,74,40,0)");
    g.fillStyle = edge;
    g.fillRect(Math.min(x0, x1), 0, 46, S);
  }
  return finish(c, true);
}

/** Bright edge light: adds a view-angle glow so a shape stands out from the water behind it. */
export function rimLit<T extends THREE.Material>(m: T, color: string, strength = 0.6, power = 2.5): T {
  const tint = new THREE.Color(color);
  m.onBeforeCompile = (shader) => {
    shader.uniforms["uRim"] = { value: tint };
    shader.fragmentShader = "uniform vec3 uRim;\n" + shader.fragmentShader.replace(
      "#include <emissivemap_fragment>",
      `#include <emissivemap_fragment>
       totalEmissiveRadiance += uRim * pow(1.0 - abs(dot(normalize(normal), normalize(vViewPosition))), ${power.toFixed(2)}) * ${strength.toFixed(2)};`,
    );
  };
  m.customProgramCacheKey = () => `rim-${strength}-${power}`;
  return m;
}

/** Recolour vertices with a function of position and the existing colour. */
export function recolor(geo: THREE.BufferGeometry, fn: (x: number, y: number, z: number, c: THREE.Color) => void): THREE.BufferGeometry {
  const pos = geo.getAttribute("position");
  const col = geo.getAttribute("color");
  if (!col) return geo;
  const c = new THREE.Color();
  for (let i = 0; i < pos.count; i++) {
    c.setRGB(col.getX(i), col.getY(i), col.getZ(i));
    fn(pos.getX(i), pos.getY(i), pos.getZ(i), c);
    col.setXYZ(i, c.r, c.g, c.b);
  }
  return geo;
}

/** Round bubble with a rim and a highlight, on a transparent background. */
export function bubbleTexture(): THREE.CanvasTexture {
  const S = 64;
  const [c, g] = canvas(S);
  const grad = g.createRadialGradient(S / 2, S / 2, S * 0.2, S / 2, S / 2, S * 0.46);
  grad.addColorStop(0, "rgba(255,255,255,0.05)");
  grad.addColorStop(0.8, "rgba(210,245,255,0.3)");
  grad.addColorStop(0.93, "rgba(255,255,255,0.95)");
  grad.addColorStop(1, "rgba(255,255,255,0)");
  g.fillStyle = grad;
  g.fillRect(0, 0, S, S);
  g.fillStyle = "rgba(255,255,255,0.95)";
  g.beginPath();
  g.ellipse(S * 0.36, S * 0.34, 6, 4, -0.7, 0, Math.PI * 2);
  g.fill();
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

/** Darken vertex colours toward the bottom and lighten them toward the top. */
export function shadeY(geo: THREE.BufferGeometry, low = 0.6, high = 1.12): THREE.BufferGeometry {
  geo.computeBoundingBox();
  const box = geo.boundingBox;
  const pos = geo.getAttribute("position");
  const col = geo.getAttribute("color");
  if (!box || !col) return geo;
  const span = Math.max(1e-4, box.max.y - box.min.y);
  for (let i = 0; i < pos.count; i++) {
    const k = low + ((pos.getY(i) - box.min.y) / span) * (high - low);
    col.setXYZ(i, col.getX(i) * k, col.getY(i) * k, col.getZ(i) * k);
  }
  return geo;
}

/** Soft vertical light shaft, bright at the top and fading down and to the sides. */
export function rayTexture(): THREE.CanvasTexture {
  const S = 128;
  const [c, g] = canvas(S);
  const img = g.createImageData(S, S);
  for (let y = 0; y < S; y++) {
    for (let x = 0; x < S; x++) {
      const side = Math.sin((x / (S - 1)) * Math.PI);
      const down = 1 - y / (S - 1);
      const a = Math.pow(side, 2) * Math.pow(down, 1.4);
      const i = (y * S + x) * 4;
      img.data[i] = img.data[i + 1] = img.data[i + 2] = Math.floor(a * 255);
      img.data[i + 3] = 255;
    }
  }
  g.putImageData(img, 0, 0);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}
