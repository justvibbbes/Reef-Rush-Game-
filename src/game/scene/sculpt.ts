// Sculpting helpers and the shared "swim" material: one vertex-coloured mesh per creature,
// bent in the vertex shader so bodies ripple, fins flap and jellies pulse without any per-frame JS.
import * as THREE from "three";
import { mergeVertices } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { merge, shared } from "./geo";

export type Tint = (x: number, y: number, z: number, out: THREE.Color) => void;
const C = new THREE.Color();

/** Colour every vertex with a function of its position; returns a copy ready to merge. */
export function tint(geo: THREE.BufferGeometry, fn: Tint): THREE.BufferGeometry {
  const g = geo.index ? geo.toNonIndexed() : geo;
  g.deleteAttribute("uv");
  const pos = g.getAttribute("position");
  const arr = new Float32Array(pos.count * 3);
  for (let i = 0; i < pos.count; i++) {
    fn(pos.getX(i), pos.getY(i), pos.getZ(i), C);
    arr[i * 3] = C.r;
    arr[i * 3 + 1] = C.g;
    arr[i * 3 + 2] = C.b;
  }
  g.setAttribute("color", new THREE.BufferAttribute(arr, 3));
  return g;
}

export function solid(geo: THREE.BufferGeometry, color: THREE.Color | string): THREE.BufferGeometry {
  const c = new THREE.Color(color);
  return tint(geo, (_x, _y, _z, o) => o.copy(c));
}

export function ball(r: number, x: number, y: number, z: number, color: THREE.Color | string, s: [number, number, number] = [1, 1, 1]) {
  return solid(new THREE.SphereGeometry(r, 18, 12).scale(s[0], s[1], s[2]).translate(x, y, z), color);
}

/** Weld and re-smooth a reshaped geometry. */
export function smooth(geo: THREE.BufferGeometry): THREE.BufferGeometry {
  geo.deleteAttribute("uv");
  geo.deleteAttribute("normal");
  const g = mergeVertices(geo);
  g.computeVertexNormals();
  return g;
}

/** A body along z (nose at -sz, tail at +sz). profile(t), t from -1 to 1, scales each cross-section. */
export function bodyGeo(profile: (t: number) => number, sx: number, sy: number, sz: number, around = 28, along = 40): THREE.BufferGeometry {
  const g = new THREE.SphereGeometry(1, around, along).rotateX(Math.PI / 2);
  const pos = g.getAttribute("position");
  for (let i = 0; i < pos.count; i++) {
    const z = pos.getZ(i);
    const k = profile(z);
    pos.setXYZ(i, pos.getX(i) * k * sx, pos.getY(i) * k * sy, z * sz);
  }
  return smooth(g);
}

/** Soft, rounded fin through outline points. Outline x runs toward the tail (+z), y is up; the fin is thin in x. */
export function softFin(points: [number, number][], depth = 0.03): THREE.BufferGeometry {
  const shape = new THREE.Shape();
  const first = points[0] ?? [0, 0];
  shape.moveTo(first[0], first[1]);
  shape.splineThru(points.slice(1).map((p) => new THREE.Vector2(p[0], p[1])));
  shape.closePath();
  const g = new THREE.ExtrudeGeometry(shape, {
    depth, bevelEnabled: true, bevelThickness: depth * 0.4, bevelSize: depth * 0.4, bevelSegments: 2, curveSegments: 10,
  });
  g.translate(0, 0, -depth / 2);
  g.rotateY(-Math.PI / 2);
  return g;
}

export interface EyeLook {
  iris?: string;
  /** Outward direction for the right-hand eye; x is mirrored for the left. */
  dir?: [number, number, number];
}

/** Clean cartoon eye set into the surface: dark rim, white, iris, pupil and two highlights. side is -1 or 1. */
export function eye(side: number, x: number, y: number, z: number, r: number, look: EyeLook = {}): THREE.BufferGeometry[] {
  const d = look.dir ?? [0.8, 0.1, -0.6];
  const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 0, 1), new THREE.Vector3(side * d[0], d[1], d[2]).normalize());
  const disc = (rad: number, thick: number, out: number, color: string, fwd = 0, up = 0) =>
    solid(
      new THREE.SphereGeometry(rad, 24, 14).scale(1, 1, thick).translate(side * fwd, up, out).applyQuaternion(q).translate(side * x, y, z),
      color,
    );
  return [
    disc(r * 1.13, 0.32, 0, "#141a2a"),
    disc(r, 0.5, r * 0.06, "#ffffff"),
    disc(r * 0.68, 0.5, r * 0.29, look.iris ?? "#27406e", r * 0.08),
    disc(r * 0.42, 0.5, r * 0.47, "#07080d", r * 0.08),
    disc(r * 0.19, 0.5, r * 0.62, "#ffffff", r * 0.32, r * 0.3),
    disc(r * 0.09, 0.5, r * 0.66, "#ffffff", -r * 0.12, -r * 0.22),
  ];
}

/** A little smile on a surface facing -z. */
export function smile(y: number, z: number, r: number, color = "#5a1a1a"): THREE.BufferGeometry {
  return solid(new THREE.TorusGeometry(r, r * 0.16, 6, 14, Math.PI).rotateZ(Math.PI).translate(0, y, z), color);
}

/**
 * A smile that hugs the nose of a body made with bodyGeo(profile, sx, sy, sz):
 * drawn on the unit sphere around the nose and pushed through the same shaping.
 */
export function smileOn(profile: (t: number) => number, sx: number, sy: number, sz: number, wide = 0.42, drop = 0.34, thick = 0.014, color = "#4a1420"): THREE.BufferGeometry {
  const pts: THREE.Vector3[] = [];
  for (let i = -5; i <= 5; i++) {
    const a = i / 5;
    const ux = a * wide;
    const uy = -drop + 0.2 * a * a;
    const uz = -Math.sqrt(Math.max(0.01, 1 - ux * ux - uy * uy));
    const k = profile(uz) * 1.012;
    pts.push(new THREE.Vector3(ux * k * sx, uy * k * sy, uz * sz * 1.004));
  }
  const first = pts[0] ?? new THREE.Vector3();
  const last = pts[pts.length - 1] ?? new THREE.Vector3();
  return merge([
    solid(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 24, thick, 8, false), color),
    ball(thick * 1.5, first.x, first.y, first.z, color),
    ball(thick * 1.5, last.x, last.y, last.z, color),
  ]);
}

export interface SwimLook {
  /** Side-to-side body wave: amplitude, waves per unit along z, speed. */
  wave?: [number, number, number];
  /** z where the wave starts, z where it is full strength, and how much of it the head keeps (0..1). */
  range?: [number, number, number];
  /** Flap of anything further out than bodyX: amplitude, speed, bodyX. */
  flap?: [number, number, number];
  /** Jelly: bell pulse and tentacle sway. */
  jelly?: [number, number];
  glow?: number;
  rim?: number;
  roughness?: number;
  opacity?: number;
}

export function swimMaterial(look: SwimLook): THREE.MeshStandardMaterial {
  const m = new THREE.MeshStandardMaterial({
    vertexColors: true,
    roughness: look.roughness ?? 0.38,
    metalness: 0.04,
    side: THREE.DoubleSide,
    transparent: look.opacity !== undefined,
    opacity: look.opacity ?? 1,
  });
  const uniforms = {
    uTime: shared.time,
    uWave: { value: new THREE.Vector3(...(look.wave ?? [0, 1, 1])) },
    uRange: { value: new THREE.Vector3(...(look.range ?? [0, 1, 0])) },
    uFlap: { value: new THREE.Vector3(...(look.flap ?? [0, 1, 10])) },
    uJelly: { value: new THREE.Vector2(...(look.jelly ?? [0, 0])) },
    uLook: { value: new THREE.Vector2(look.glow ?? 0.16, look.rim ?? 0.32) },
  };
  m.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, uniforms);
    shader.vertexShader =
      "uniform float uTime;\nuniform vec3 uWave;\nuniform vec3 uRange;\nuniform vec3 uFlap;\nuniform vec2 uJelly;\n" +
      shader.vertexShader.replace(
        "#include <begin_vertex>",
        `#include <begin_vertex>
         float sw = smoothstep(uRange.x, uRange.y, position.z);
         transformed.x += sin(uTime * uWave.z - position.z * uWave.y) * uWave.x * (uRange.z + sw * sw);
         float sd = max(0.0, abs(position.x) - uFlap.z);
         transformed.y += sin(uTime * uFlap.y - sd * 2.5) * sd * uFlap.x;
         float below = max(0.0, -position.y);
         float pu = sin(uTime * 5.0 + position.y * 3.0) * uJelly.x;
         transformed.xz *= 1.0 + pu;
         transformed.y *= 1.0 - pu * 0.7 * step(0.0, position.y);
         transformed.x += sin(uTime * 4.0 + position.y * 7.0 + position.z * 9.0) * uJelly.y * below;
         transformed.z += cos(uTime * 3.3 + position.y * 6.0 + position.x * 9.0) * uJelly.y * below;`,
      );
    shader.fragmentShader =
      "uniform vec2 uLook;\n" +
      shader.fragmentShader
        .replace("#include <emissivemap_fragment>", "#include <emissivemap_fragment>\n totalEmissiveRadiance += diffuseColor.rgb * uLook.x;")
        .replace(
          "#include <opaque_fragment>",
          `float rimLight = pow(1.0 - saturate(dot(normalize(vViewPosition), normal)), 3.0);
           outgoingLight += vec3(0.55, 0.93, 1.0) * rimLight * uLook.y;
           #include <opaque_fragment>`,
        );
  };
  m.customProgramCacheKey = () => "swim";
  return m;
}
