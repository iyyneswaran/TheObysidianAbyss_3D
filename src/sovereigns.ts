import * as T from "three";
import { figure } from "./actors";
import { burnished } from "./foundry";
import { halo } from "./citadel";
import type { Walker } from "./game";
const tau = Math.PI * 2;
export function sovereign(model: T.Object3D, king: boolean, rift?: number) {
  const base = figure(model, king ? "overlord" : "guard");
  const tint = rift ?? (king ? 0xff475b : 0x36ffdf);
  const metal = burnished({
    color: 0xcc914c,
    metalness: 0.67,
    roughness: 0.24,
    emissive: 0x45230b,
  });
  const lit = new T.MeshBasicMaterial({
    color: new T.Color(tint).multiplyScalar(3.1),
  });
  const mantle = new T.Group();
  base.root.scale.setScalar(king ? 2.76 : 2.18);
  mantle.position.set(0, 1.43, 0.37);
  base.root.add(mantle);
  if (rift !== undefined)
    metal.color.set(king ? 0x835ab3 : rift === 0x72ebff ? 0xb1d8ff : 0xec863b);
  const haloR = king ? 0.97 : 0.78;
  const disc = new T.Mesh(new T.TorusGeometry(haloR, 0.037, 6, 45), metal);
  mantle.add(disc, halo(tint, 3.66, 0.97));
  const crown = new T.InstancedMesh(new T.OctahedronGeometry(), lit, 17);
  const rib = new T.InstancedMesh(new T.OctahedronGeometry(), metal, 17);
  const matrix = new T.Matrix4();
  for (let j = 0; j < 17; j++) {
    const a = (j - 8) * 0.178,
      x = Math.sin(a),
      y = Math.cos(a);
    const r = haloR + 0.19,
      h = j % 2 ? 0.29 : 0.53 + 0.13 * y;
    rib.setMatrixAt(
      j,
      matrix
        .makeRotationZ(-a)
        .scale(new T.Vector3(0.115, h, 0.14))
        .setPosition(r * x, r * y, 0),
    );
    crown.setMatrixAt(
      j,
      matrix
        .makeRotationZ(-a)
        .scale(new T.Vector3(0.066, h * 0.57, 0.07))
        .setPosition((r + h * 0.41) * x, (r + h * 0.41) * y, -0.083),
    );
  }
  mantle.add(crown, rib);
  const bells = Array.from({ length: 6 }, (_, j) => {
    const pivot = new T.Group(),
      s = j % 2 ? 1 : -1,
      n = Math.floor(j / 2);
    pivot.position.set(s * 0.54, 0.35 - n * 0.36, 0);
    const curve = new T.CubicBezierCurve3(
      new T.Vector3(),
      new T.Vector3(s * 0.44, 0.63, 0.34),
      new T.Vector3(s * (1.1 + n * 0.21), 0.38, 0.06),
      new T.Vector3(s * (0.69 + n * 0.24), -0.5 - n * 0.12, -0.22),
    );
    const arm = new T.Mesh(new T.TubeGeometry(curve, 14, 0.04, 5), metal);
    const bell = new T.Mesh(
      king
        ? new T.OctahedronGeometry(0.18)
        : new T.CylinderGeometry(0.07, 0.19, 0.3, 10),
      metal,
    );
    curve.getPoint(1, bell.position);
    const pearl = new T.Mesh(new T.IcosahedronGeometry(0.093, 1), lit);
    pearl.position.y = -0.156;
    bell.add(pearl);
    pivot.add(arm, bell);
    mantle.add(pivot);
    return pivot;
  });
  return {
    root: base.root,
    animate(p: Walker, t: number, dt: number, shield: boolean) {
      base.animate(p, t, dt, shield);
      mantle.rotation.z = 0.043 * Math.sin(2 * t);
      mantle.position.y = 1.45 + 0.061 * Math.sin(2.4 * t) + p.cast * 0.38;
      bells.forEach((b, j) => {
        b.rotation.z =
          (j % 2 ? 1 : -1) *
          (0.24 * Math.sin(t * 1.75 + (j * tau) / 6) + p.cast * 0.87);
      });
      disc.scale.setScalar(1 + p.cast * 0.4);
      lit.color
        .set(shield ? 0x85eaff : tint)
        .multiplyScalar(2.15 + 1.12 * Math.sin(t * 3) + p.cast * 4);
    },
  };
}
