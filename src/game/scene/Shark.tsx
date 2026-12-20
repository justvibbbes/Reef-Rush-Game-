// The shark: one sculpted body whose tail sweeps in the swim material, plus a jaw that opens.
// Faces -z; its nose is about 2.3 units ahead of its centre.
import { forwardRef, useImperativeHandle, useMemo, useRef } from "react";
import * as THREE from "three";
import { merge } from "./geo";
import { ball, bodyGeo, eye, softFin, solid, swimMaterial, tint } from "./sculpt";

export interface SharkHandle {
  group: THREE.Group | null;
  /** t: seconds, bite: 0 closed .. 1 wide open, lunge: 0 to 1 */
  animate: (t: number, bite: number, lunge: number) => void;
}

const SKIN = new THREE.Color("#4a8fd0");
const DEEP = new THREE.Color("#2c62a0");
const BELLY = new THREE.Color("#f8fcff");
const MOUTH = new THREE.Color("#7c1226");
const GUM = new THREE.Color("#e2566c");

// Body shape, shared by the head and the lower jaw so the two fit together.
const SX = 0.8;
const SY = 0.76;
const SZ = 2.35;
const profile = (t: number) => (t > 0 ? 1 - 0.62 * Math.pow(t, 1.5) : 1 - 0.3 * Math.pow(-t, 3));
/** Height of the mouth line: the snout is flat underneath here and the jaw hangs from it. */
const ROOF = -0.13;
const HINGE_Z = -1.0;
const JAW_PIVOT: [number, number, number] = [0, ROOF, HINGE_Z];
const JAW_FIT = 0.9;

/** Half-width of the body at the mouth line, for a z along the head. 0 where the snout is thinner than the line. */
function mouthEdge(z: number): number {
  const t = z / SZ;
  const k = profile(t) * Math.sqrt(Math.max(0, 1 - t * t));
  const hy = SY * k;
  return hy <= -ROOF ? 0 : SX * k * Math.sqrt(1 - (ROOF / hy) ** 2);
}

/** Evenly spaced points along the mouth outline, from the right corner round the snout to the left corner. */
function toothLine(fromZ: number, gap: number): [number, number][] {
  const line: [number, number][] = [];
  for (let z = fromZ; z > -SZ; z -= 0.01) {
    const x = mouthEdge(z);
    if (x <= 0) break;
    line.push([x, z]);
  }
  const outline = [...line, ...line.slice().reverse().map(([x, z]) => [-x, z] as [number, number])];
  const out: [number, number][] = [];
  let walked = gap / 2;
  for (let i = 1; i < outline.length; i++) {
    const a = outline[i - 1];
    const b = outline[i];
    if (!a || !b) continue;
    walked += Math.hypot(b[0] - a[0], b[1] - a[1]);
    if (walked >= gap) {
      walked -= gap;
      out.push(b);
    }
  }
  return out;
}

function tooth(x: number, y: number, z: number, up: boolean, size = 1): THREE.BufferGeometry {
  const g = new THREE.ConeGeometry(0.05 * size, 0.17 * size, 10);
  if (!up) g.rotateX(Math.PI);
  return solid(g.translate(x, y, z), "#ffffff");
}

export function buildShark() {
  const skinTint = (_x: number, y: number, _z: number, o: THREE.Color) => {
    o.copy(SKIN).lerp(DEEP, Math.min(1, Math.max(0, y)));
  };
  // Head and body: the underside of the snout is pressed flat to make the roof of the mouth.
  const body = bodyGeo(profile, SX, SY, SZ, 36, 60);
  const bp = body.getAttribute("position");
  for (let i = 0; i < bp.count; i++) {
    const y = bp.getY(i);
    const f = Math.min(1, Math.max(0, (HINGE_Z - 0.02 - bp.getZ(i)) / 0.2));
    if (f > 0 && y < ROOF) bp.setY(i, y + (ROOF - y) * f);
  }
  body.computeVertexNormals();

  const parts: THREE.BufferGeometry[] = [
    tint(body, (_x, y, z, o) => {
      if (z < HINGE_Z - 0.04 && y < ROOF + 0.004) {
        o.copy(MOUTH);
        return;
      }
      const edge = -0.12 + 0.07 * Math.sin(z * 4);
      if (y < edge) o.copy(BELLY);
      else o.copy(SKIN).lerp(DEEP, Math.min(1, (y - edge) * 1.3));
    }),
    tint(softFin([[-0.55, 0], [-0.2, 0.5], [0.25, 1.0], [0.5, 1.02], [0.44, 0.5], [0.42, 0]], 0.1).translate(0, 0.55, -0.1), skinTint),
    tint(softFin([[-0.55, 0], [-0.2, 0.5], [0.25, 1.0], [0.5, 1.02], [0.44, 0.5], [0.42, 0]], 0.06).scale(1, 0.3, 0.32).translate(0, 0.27, 1.25), skinTint),
    tint(
      softFin([[0, 0], [0.45, 0.7], [0.95, 1.35], [1.0, 1.2], [0.7, 0.4], [0.62, 0], [0.7, -0.35], [0.9, -0.8], [0.8, -0.85], [0.35, -0.4]], 0.09).translate(0, 0, 2.0),
      (_x, _y, z, o) => o.copy(SKIN).lerp(DEEP, Math.min(1, (z - 2) * 0.9)),
    ),
    // upper teeth: one even row along the edge of the snout
    ...toothLine(-1.3, 0.135).map(([x, z]) => tooth(x * 0.93, ROOF - 0.07, z * 0.995, false)),
    // Small nostrils finish the snout without disturbing the mouth silhouette.
    ball(1, -0.11, 0.1, -2.19, DEEP, [0.045, 0.025, 0.018]),
    ball(1, 0.11, 0.1, -2.19, DEEP, [0.045, 0.025, 0.018]),
  ];
  for (const s of [-1, 1]) {
    parts.push(
      tint(
        softFin([[0, 0], [0.3, 0.5], [0.75, 1.0], [0.9, 0.95], [0.7, 0.4], [0.5, 0]], 0.08).rotateZ(-s * 1.95).translate(s * 0.58, -0.22, -0.8),
        (_x, y, _z, o) => o.copy(SKIN).lerp(DEEP, Math.min(1, Math.max(0, -y - 0.2))),
      ),
      ...eye(s, 0.475, 0.22, -1.62, 0.13, { iris: "#ffd23f", dir: [0.86, 0.2, -0.47] }),
      // angry brow
      solid(new THREE.SphereGeometry(1, 16, 10).scale(0.15, 0.05, 0.2).rotateZ(s * 0.5).rotateX(-0.3).translate(s * 0.47, 0.37, -1.62), DEEP),
    );
    for (const z of [-0.78, -0.66, -0.54]) parts.push(ball(1, s * 0.735, 0.04, z, DEEP, [0.025, 0.16, 0.03]));
  }

  // Lower jaw: the bottom of the same head shape, cut flat at the mouth line and hinged at the back.
  const jawBody = bodyGeo(profile, SX, SY, SZ, 36, 60);
  const jp = jawBody.getAttribute("position");
  for (let i = 0; i < jp.count; i++) {
    jp.setXYZ(i, jp.getX(i), Math.min(jp.getY(i), ROOF), Math.min(jp.getZ(i), HINGE_Z));
  }
  jawBody.computeVertexNormals();
  jawBody.translate(0, -ROOF, -HINGE_Z).scale(JAW_FIT, 1, JAW_FIT);
  const jaw = merge([
    tint(jawBody, (x, y, z, o) => {
      if (y > -0.004) o.copy(MOUTH).lerp(GUM, Math.min(1, Math.abs(x) * 1.2 + Math.max(0, -z - 0.7)));
      else o.copy(BELLY);
    }),
    // tongue
    ball(1, 0, 0.015, -0.55, "#ff8fa3", [0.2, 0.05, 0.36]),
    ...toothLine(-1.55, 0.13).map(([x, z]) => tooth(x * 0.9 * JAW_FIT, 0.06, (z - HINGE_Z) * JAW_FIT * 0.985, true, 0.85)),
  ]);
  return { body: merge(parts), jaw };
}

export const Shark = forwardRef<SharkHandle>(function Shark(_, ref) {
  const group = useRef<THREE.Group>(null);
  const jaw = useRef<THREE.Group>(null);
  const made = useMemo(() => {
    const g = buildShark();
    return {
      ...g,
      bodyMat: swimMaterial({ wave: [0.34, 1.25, 7], range: [-0.5, 2.6, 0], flap: [0.12, 3.5, 0.75], rim: 0.5, roughness: 0.42 }),
      jawMat: swimMaterial({ rim: 0.5, roughness: 0.42 }),
    };
  }, []);

  useImperativeHandle(ref, () => ({
    get group() {
      return group.current;
    },
    animate(t, bite, lunge) {
      if (jaw.current) jaw.current.rotation.x = -(0.2 + bite * 0.45 + Math.sin(t * 5) * 0.04);
      if (group.current) group.current.scale.setScalar(1 + lunge * 0.3);
    },
  }));

  return (
    <group ref={group}>
      <mesh geometry={made.body} material={made.bodyMat} castShadow />
      <group ref={jaw} position={JAW_PIVOT}>
        <mesh geometry={made.jaw} material={made.jawMat} castShadow />
      </group>
    </group>
  );
});
