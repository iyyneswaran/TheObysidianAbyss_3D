import * as T from "three";
import { burnished } from "./foundry";
import { halo } from "./citadel";
import type { Walker } from "./game";

// Keep the closed silhouette and latch identical for loot, traps and sleeping mimics.
export function coffer(monster = false) {
  const root = new T.Group(),
    body = new T.Group(),
    lid = new T.Group();
  root.add(body);
  body.add(lid);
  lid.position.set(0, 0.73, -0.49);
  const gold = 0xfcc56e,
    iron = 0x393446,
    wood = 0x702e26;
  const box = new T.BoxGeometry();
  const bronze = burnished({
    metalness: 0.47,
    roughness: 0.36,
  });
  function pieces(parent: T.Group, list: number[][]) {
    const batch = new T.InstancedMesh(box, bronze, list.length);
    list.forEach(([color, x, y, z, w, h, d, angle = 0], i) => {
      batch.setMatrixAt(
        i,
        new T.Matrix4()
          .makeRotationX(angle)
          .scale(new T.Vector3(w, h, d))
          .setPosition(x, y, z),
      );
      batch.setColorAt(i, new T.Color(color));
    });
    parent.add(batch);
  }
  const trunk = [
    [wood, 0, 0.41, 0, 1.54, 0.62, 0.95],
    [iron, 0, 0.72, 0, 1.62, 0.09, 1.05],
    [gold, 0, 0.125, 0, 1.63, 0.085, 1.05],
    [0x240f23, 0, 0.747, 0, 1.54, 0.05, 0.94],
  ];
  const crown = [
    [gold, 0, 0.02, 0.49, 1.62, 0.075, 1.05],
    [iron, 0, 0.125, 0.49, 1.56, 0.23, 0.96],
    [gold, 0, 0.02, 1.028, 0.31, 0.36, 0.085],
  ];
  for (const x of [-0.69, 0.69]) {
    trunk.push(
      [gold, x, 0.41, 0, 0.135, 0.62, 1.02],
      [iron, x, 0.06, 0, 0.23, 0.12, 1.09],
    );
  }
  for (let i = -3; i <= 3; i++) {
    const a = i * 0.411;
    for (const x of [0, -0.69, 0.69]) {
      const r = x ? 0.51 : 0.47;
      crown.push([
        x ? gold : wood,
        x,
        0.054 + Math.cos(a) * r,
        0.49 + Math.sin(a) * r,
        x ? 0.134 : 1.56,
        0.14,
        0.212,
        a,
      ]);
    }
  }
  pieces(body, trunk);
  pieces(lid, crown);
  const lit = new T.MeshBasicMaterial({
    color: new T.Color(monster ? 0xff371a : 0xffc85c).multiplyScalar(3.7),
  });
  const gem = new T.Mesh(new T.OctahedronGeometry(0.124), lit);
  gem.scale.set(0.72, 1.15, 0.51);
  gem.position.set(0, 0.02, 1.084);
  lid.add(gem);
  const shine = halo(monster ? 0xff2200 : 0xffae32, 1.9, 1.24);
  gem.add(shine);
  if (monster) {
    const teeth = new T.InstancedMesh(
      new T.ConeGeometry(0.084, 0.308, 6),
      new T.MeshStandardMaterial({ color: 0xffead2 }),
      18,
    );
    for (let i = 0; i < 18; i++) {
      teeth.setMatrixAt(
        i,
        new T.Matrix4()
          .makeRotationX(i < 9 ? 0 : Math.PI)
          .setPosition(((i % 9) - 4) * 0.16, i < 9 ? 0.86 : 1.22, 0.42),
      );
    }
    body.add(teeth);
    const mouth = new T.Mesh(
      new T.SphereGeometry(0.48, 12, 8),
      new T.MeshStandardMaterial({ color: 0x460623, emissive: 0x550417 }),
    );
    mouth.scale.set(1.49, 0.91, 0.84);
    mouth.position.set(0, 1.04, -0.05);
    body.add(mouth);
    for (const x of [-0.4, 0.4]) {
      const eye = new T.Mesh(new T.SphereGeometry(0.1, 10, 8), lit);
      eye.scale.set(1.5, 0.78, 0.8);
      eye.rotation.z = x;
      eye.position.set(x, 0.415, 0.86);
      lid.add(eye);
      const foot = new T.Mesh(new T.ConeGeometry(0.16, 0.68, 6), bronze);
      foot.position.set(x * 2, 0.135, 0.2);
      foot.rotation.z = x * 2.6;
      body.add(foot);
    }
    const tongue = new T.Mesh(
      new T.TubeGeometry(
        new T.CatmullRomCurve3([
          new T.Vector3(0, 0.94, 0.2),
          new T.Vector3(0.12, 0.97, 0.63),
          new T.Vector3(-0.05, 0.72, 0.91),
          new T.Vector3(-0.1, 0.38, 1.18),
        ]),
        12,
        0.09,
        6,
      ),
      new T.MeshStandardMaterial({ color: 0xff3766, emissive: 0x8e0020 }),
    );
    body.add(tongue);
  }
  const to = new T.Vector3();
  return {
    root,
    lid,
    shine,
    animate(p: Walker, t: number, dt: number) {
      root.visible = !!p.hp;
      to.set(p.x, p.y, p.z);
      root.position.lerp(
        to,
        to.distanceToSquared(root.position) > 9 ? 1 : 1 - Math.exp(-24 * dt),
      );
      root.rotation.y = Math.PI - p.yaw;
      body.position.y =
        0.18 + (p.moving ? 0.29 : 0.053) * Math.abs(Math.sin(11 * t));
      body.rotation.z = 0.107 * Math.sin(11 * t);
      body.rotation.x = -0.12 + 0.7 * p.cast;
      lid.rotation.x = -0.75 - 0.21 * Math.sin(11 * t) - 0.64 * p.cast;
      lit.color.set(p.hit ? 0xffdd99 : 0xff371a).multiplyScalar(3.7);
    },
  };
}
