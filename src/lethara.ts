import * as T from "three";
import FastNoiseLite from "fastnoise-lite";
import {
  entry,
  stages,
  piers,
  houses,
  cloisters,
  spans,
  gates,
  districts,
  braziers,
} from "./kingdom";
import { sequence } from "./living";
import type { bakeCourt } from "./patina";

type Placement = {
  matrix: T.Matrix4;
  box: T.Box3;
  z: number;
  transition: number;
  limit: number;
};
type Section = {
  near: T.InstancedMesh;
  far?: T.InstancedMesh;
  places: Placement[];
};
export function masons(
  root: T.Group,
  kit: T.Group,
  material: T.ShaderMaterial,
  mask: ReturnType<typeof bakeCourt>,
) {
  const sections = new Map<string, Section>(),
    random = sequence(8171);
  function add(
    name: string,
    x: number,
    y: number,
    z: number,
    angle = 0,
    s = 1,
    h = s,
    depth = s,
    transition = 24,
    limit = 74,
  ) {
    let section = sections.get(name);
    if (!section) {
      const batch = (node: T.Mesh) => {
        const m = new T.InstancedMesh(
          node.geometry,
          material,
          name === "Paving" ? 800 : 160,
        );
        m.name = name;
        m.count = 0;
        m.frustumCulled = false;
        m.renderOrder =
          node.name.endsWith("Far") || name === "Spire" || name === "Aqueduct"
            ? 2
            : name === "Paving"
              ? -1
              : 0;
        m.instanceMatrix.setUsage(T.DynamicDrawUsage);
        m.castShadow =
          ![
            "Paving",
            "Aqueduct",
            "Spire",
            "Tracery",
            "Cathedral",
            "BellTower",
          ].includes(name) && !node.name.endsWith("Far");
        m.receiveShadow = true;
        node.geometry.computeBoundingBox();
        root.add(m);
        return m;
      };
      const far = kit.getObjectByName(name + "Far") as T.Mesh | undefined;
      section = {
        near: batch(kit.getObjectByName(name) as T.Mesh),
        far: far ? batch(far) : undefined,
        places: [],
      };
      sections.set(name, section);
    }
    const matrix = new T.Matrix4()
      .makeRotationY(angle)
      .scale(new T.Vector3(s, h, depth))
      .setPosition(x, y, z);
    const box = section.near.geometry
      .boundingBox!.clone()
      .applyMatrix4(matrix)
      .translate(root.position)
      .expandByScalar(0.12);
    section.places.push({ matrix, box, z, transition, limit });
  }
  for (const [index, p] of houses.entries()) {
    add(
      index % 3 === 1 ? "BurntHall" : "GabledHall",
      p.x,
      0,
      p.z,
      index % 3 === 0 ? 0 : (-Math.sign(p.x) * Math.PI) / 2,
      1,
      0.89 + 0.22 * random(),
      1,
      23,
    );
  }
  for (const [i, p] of cloisters.entries()) {
    add("Pier", p.x, 0, p.z, 0, 0.978, 1, 0.978, 24);
    if (i % 4 !== 3)
      add("Rib", p.x, 7.4, p.z - 2.76, Math.PI / 2, 1, 1, 1, 0, 31);
  }
  for (const p of piers) {
    const d = entry - p.z;
    if (d === 49 || d === 105) continue;
    let height = 4.1 + random() * 3.76;
    if (d === 161) height = 7.6;
    add("Pier", p.x, 0, p.z, 0, 1.071, height / 7.4, 1.071, 22);
  }
  for (const p of braziers)
    add("Brazier", p.x, 0, p.z, random() * 3, 1, 1, 1, 16, 39);
  for (const d of stages.slice(0, 2))
    add("Tribunal", 0, 0, entry - d - 7, 0, 1, 1, 1, 33, 78);
  add("Tracery", 0, 8.74, entry - 108.27, 0, 1, 1, 1, 0, 55);
  for (const d of gates) {
    // Watchtowers sit on the dry rock between the three crossings.
    for (const s of [-1, 1]) {
      const h = d === 120 ? 0.916 : d === 64 ? 1.19 : 0.843;
      add(
        "BellTower",
        s * 7.98,
        -0.33,
        entry - d - 3.5,
        Math.PI * 0.125,
        0.701,
        h * (1 + s * 0.069),
        0.73,
      );
      add(
        "Spire",
        s * 7.97,
        -0.815,
        entry - d + 3.81,
        0.123,
        0.722,
        h * 0.67,
        0.665,
        0,
        86,
      );
      // Give each bank a different cluster of pinnacles and belfries.
      add(
        "Spire",
        s * 21.62,
        -1.47,
        entry - d - 5.4,
        0,
        0.813,
        h * (1.08 + s * 0.16),
        0.775,
        0,
        91,
      );
      add(
        "Spire",
        s * 26.43,
        -1.47,
        entry - d - 2.2,
        0.329,
        0.87,
        h * (1.18 - s * 0.14),
        0.813,
        0,
        91,
      );
    }
    for (const x of [-14, 0, 14])
      add(
        "Rib",
        x,
        6.94,
        entry - d,
        0,
        x ? 1.054 : 1.79,
        x ? 0.87 : 1.36,
        1.48,
        0,
        48,
      );
  }
  // Paving is real relief near the observer. Mortar continues below and
  // beyond the chips. All corners meet at district and bridge boundaries.
  for (const [a, b, r] of districts) {
    for (let d = a + 2; d < b + 2; d += 4) {
      const size = Math.min(4, b - d + 2);
      for (let x = 2 - r; x < r; x += 4)
        add(
          "Paving",
          x,
          0,
          entry - d + 2 - size * 0.5,
          random() < 0.5 ? 0 : Math.PI,
          1,
          1,
          size * 0.25,
          0,
          13,
        );
    }
  }
  for (const [a, b] of spans)
    for (let d = a + 2; d < b; d += 4) {
      for (const x of [-14, 14]) add("Paving", x, 0, entry - d, 0, 1.28, 1, 1);
      for (const x of [-2.25, 2.25])
        add("Paving", x, 0, entry - d, 0, 1.125, 1, 1);
    }
  add("Cathedral", 0, -0.21, entry - 253.3, 0, 1.145, 1.231, 1, 35, 103);
  for (const side of [-1, 1]) {
    add(
      "BellTower",
      side * 15.4,
      -0.42,
      entry - 252,
      0,
      1.25,
      1.24 + 0.16 * side,
      1.25,
      41,
      100,
    );
    for (const d of [36, 96, 154, 215]) {
      const x = side * (31 + random() * 7);
      add(
        "BellTower",
        x,
        0,
        entry - d - side * 6,
        random(),
        0.98,
        0.61 + random() * 0.367,
        0.98,
        30,
        103,
      );
      add(
        "Cathedral",
        side * 41,
        0,
        entry - d + side * 8,
        (-side * Math.PI) / 2,
        0.89,
        0.61 + random() * 0.34,
        0.88,
        35,
        103,
      );
    }
    for (let i = 0; i < 35; i++) {
      const d = -25 + i * 10;
      add("Aqueduct", side * 47, 0, entry - d, Math.PI / 2, 1, 1, 1, 0, 106);
      const h = 0.54 + random() * 0.775;
      add(
        "Spire",
        side * (51 + random() * 13),
        8 + random() * 6,
        entry - d - 3 * random(),
        random() * 3,
        0.76 + random() * 0.51,
        h,
        1,
        0,
        112,
      );
      if (i % 2 === 0)
        add(
          "Spire",
          side * (61 + random() * 17),
          14,
          entry - d + 2,
          random(),
          1,
          1.01 + random() * 0.89,
          1,
          0,
          119,
        );
    }
    for (let i = 0; i < 5; i++)
      add(
        "Spire",
        side * (5 + 8 * i),
        0,
        entry + 24 + random() * 10,
        random(),
        1,
        1 + random(),
        1,
        0,
        90,
      );
    for (const [a, b] of spans) {
      for (let i = 0; i < 3; i++)
        add(
          "Spire",
          side * (29 + 7 * i),
          -1.3,
          entry - b - 8 - i * 3,
          random(),
          0.61,
          0.57 + 0.28 * i,
          0.62,
          0,
          85,
        );
    }
  }
  // Distant escarpments are continuous seeded 3D ridges with projections
  // on the same metre scale as the near basalt.
  const noise = new FastNoiseLite(602109);
  noise.SetFrequency(0.052);
  noise.SetFractalType(FastNoiseLite.FractalType.FBm);
  noise.SetFractalOctaves(4);
  for (const side of [-1, 1]) {
    const positions: number[] = [],
      colors: number[] = [],
      indices: number[] = [];
    const contour = [
      [24, -7],
      [27, 1],
      [30, 5],
      [37, 6],
      [41, 0],
      [45, 1],
      [49, 11],
      [57, 13],
      [66, 17],
      [74, 19],
      [78, 24],
      [84, 32],
      [92, 45],
    ];
    for (let i = 0; i <= 192; i++) {
      const d = i * 2 - 42;
      for (const [j, [x, y]] of contour.entries()) {
        const a = noise.GetNoise(d, side * x + 1.47 * y),
          b = noise.GetNoise(d + 209, side * x);
        const xx = x + 3.67 * a + 1.33 * b + 1.51 * Math.sin(d * 0.182 + side);
        const yy = y + a * (x > 70 ? 16 : x < 44 ? 7 : 5) + b * 3;
        positions.push(xx * side, yy, entry - d);
        colors.push(10, 86 + Math.floor(30 * b), 0, 255);
        const v = positions.length / 3 - 1,
          p = v - contour.length;
        if (i && j)
          indices.push(
            ...(side === -1
              ? [p - 1, v - 1, v, p - 1, v, p]
              : [p - 1, v, v - 1, p - 1, p, v]),
          );
      }
    }
    const geom = new T.BufferGeometry();
    geom.setAttribute("position", new T.Float32BufferAttribute(positions, 3));
    geom.setAttribute("color", new T.Uint8BufferAttribute(colors, 4, true));
    geom.setIndex(indices);
    geom.computeVertexNormals();
    const crags = new T.InstancedMesh(geom, material, 1);
    crags.name = "Lethara rift";
    crags.renderOrder = 3;
    root.add(crags);
  }
  for (const { x, z } of piers)
    mask.stain(x + 1.07, z + 1.06, 3.25, 3.36, 0, 0.68);
  const frustum = new T.Frustum(),
    clip = new T.Matrix4(),
    lastClip = new T.Matrix4();
  let lastTier = -1;
  const compact = (mesh: T.InstancedMesh, n: number) => {
    mesh.visible = n > 0;
    mesh.count = n;
    if (n) {
      mesh.instanceMatrix.clearUpdateRanges();
      mesh.instanceMatrix.addUpdateRange(0, 16 * n);
      mesh.instanceMatrix.needsUpdate = true;
    }
  };
  return (camera: T.Camera, reduced: boolean, quality: number) => {
    const tier = reduced ? 0 : quality;
    clip.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse);
    if (tier === lastTier && clip.equals(lastClip)) return;
    lastTier = tier;
    lastClip.copy(clip);
    frustum.setFromProjectionMatrix(clip);
    for (const { near, far, places } of sections.values()) {
      let a = 0,
        b = 0;
      const paving = near.name === "Paving";
      // Keep the cheap skyline against the moon at every detail tier.
      const skyline = near.name === "Spire" || near.name === "BellTower";
      const density = reduced && !skyline ? 0.77 : 1;
      const paveDistance = reduced ? 8.5 : quality >= 2 ? 22 : 15.2;
      for (const { matrix, box, z, transition, limit } of places) {
        const farLimit = paving ? paveDistance : limit * density;
        if (Math.abs(camera.position.z - z) > farLimit + 6) continue;
        const dist = box.distanceToPoint(camera.position);
        if (
          dist > farLimit ||
          ((dist > 9 || !near.castShadow) && !frustum.intersectsBox(box))
        )
          continue;
        if (
          far &&
          dist > transition * (reduced ? 0.52 : quality === 1 ? 0.81 : 1.16)
        )
          far.setMatrixAt(b++, matrix);
        else near.setMatrixAt(a++, matrix);
      }
      compact(near, a);
      if (far) compact(far, b);
    }
  };
}
