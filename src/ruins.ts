import * as T from "three";
import type { undergrowth } from "./undergrowth";
import {
  trees,
  gates,
  braziers,
  cloisters,
  entry,
  stages,
  districts,
  piers,
  houses,
  spans,
} from "./kingdom";
import { sequence } from "./living";
import type { bakeCourt } from "./patina";
import { royal } from "./royals";

const tau = Math.PI * 2;
const code = (kind: number, s = 0.22) =>
  0x1000000 + kind * 256 + Math.floor(s * 255);
const ash = 0x777570,
  slate = 0x54545a,
  limestone = 0x99968e,
  band = code(2),
  arcade = code(3),
  leaf = code(4),
  oakDoor = code(5),
  oak = code(6),
  iron = code(7),
  voidGlass = code(8, 0),
  veneer = code(9),
  crag = code(10);

function lathe(profile: number[][], n: number) {
  return new T.LatheGeometry(
    profile.map(([r, y]) => new T.Vector2(r, y - 0.5)),
    n,
  );
}
function chips() {
  const geom = new T.IcosahedronGeometry(1, 2),
    p = geom.getAttribute("position");
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i),
      y = p.getY(i),
      z = p.getZ(i);
    const r =
      0.97 +
      0.159 * Math.sin(5.4 * x + 5 * z + 2.4 * y) +
      0.076 * Math.cos(7 * y + 9 * x);
    const taper = 1.03 - 0.19 * y;
    const stratum = Math.round(y * 5) * 0.2;
    p.setXYZ(
      i,
      x * r * taper + 0.12 * y,
      (0.65 * y + 0.35 * stratum) * r,
      z * r * taper,
    );
  }
  // Blend the fractured face with its continuous parent normal. Each
  // seam retains a lip while the underlying crag rolls into the light.
  const parent = geom.getAttribute("normal").clone();
  geom.computeVertexNormals();
  const normals = geom.getAttribute("normal");
  const v = new T.Vector3();
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(normals, i).multiplyScalar(0.39);
    v.x += 0.61 * parent.getX(i);
    v.y += 0.61 * parent.getY(i);
    v.z += 0.61 * parent.getZ(i);
    v.normalize();
    normals.setXYZ(i, v.x, v.y, v.z);
  }
  return geom;
}
// Reuse object-space profiles and a transform per placement. Cull detailed
// clusters by district rather than visiting thousands of decorative meshes.
export function workshop(root: T.Group, mat: T.ShaderMaterial) {
  const opening = new T.Shape();
  opening.moveTo(-0.5, -0.5);
  opening.lineTo(0.5, -0.5);
  opening.lineTo(0.5, 0.14);
  opening.quadraticCurveTo(0.42, 0.35, 0, 0.5);
  opening.quadraticCurveTo(-0.42, 0.35, -0.5, 0.14);
  opening.closePath();
  const geo = {
    tile: new T.BoxGeometry(),
    shaft: new T.CylinderGeometry(1, 1, 1, 12),
    window: new T.ExtrudeGeometry(opening, {
      depth: 1,
      curveSegments: 5,
      bevelEnabled: false,
    }).translate(0, 0, -0.5),
    rod: new T.CylinderGeometry(0.59, 1, 1, 5, 1, true),
    rock: chips(),
    chip: new T.IcosahedronGeometry(1),
    gem: new T.OctahedronGeometry(),
    ring: new T.TorusGeometry(1, 0.033, 5, 36),
    column: lathe(
      [
        [0, 0],
        [1, 0],
        [1, 0.057],
        [0.86, 0.067],
        [0.91, 0.098],
        [0.73, 0.123],
        [0.76, 0.14],
        [0.71, 0.15],
        [0.66, 0.81],
        [0.75, 0.817],
        [0.75, 0.85],
        [0.68, 0.87],
        [0.86, 0.91],
        [1, 0.93],
        [1, 0.975],
        [0.87, 1],
        [0, 1],
      ],
      12,
    ),
    urn: lathe(
      [
        [0, 0],
        [0.71, 0],
        [0.72, 0.08],
        [0.54, 0.12],
        [0.38, 0.19],
        [0.3, 0.64],
        [0.54, 0.69],
        [0.57, 0.72],
        [0.48, 0.76],
        [0.84, 0.83],
        [0.96, 0.96],
        [1, 0.985],
        [0.92, 1],
        [0.77, 0.94],
        [0, 0.86],
      ],
      12,
    ),
  };
  type Shape = keyof typeof geo;
  const piles = new Map<
    string,
    {
      shape: Shape;
      light: boolean;
      parts: [T.Matrix4, T.Color][];
      range: number;
    }
  >();
  const luminous = new T.MeshBasicMaterial({
    color: new T.Color(1.7, 1.7, 1.7),
  });
  function place(
    shape: Shape,
    c: number,
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    rz = 0,
    ry = 0,
    rx = 0,
    light = false,
  ) {
    const m = new T.Matrix4()
      .makeRotationFromEuler(new T.Euler(rx, ry, rz, "YXZ"))
      .scale(new T.Vector3(w, h, d))
      .setPosition(x, y, z);
    put(
      shape,
      shape === "rock" && !light && c < 0x1000000 ? crag : c,
      m,
      light,
    );
  }
  function put(shape: Shape, c: number, m: T.Matrix4, light = false) {
    const z = m.elements[14];
    const range =
      shape === "chip" ? 18 : shape === "rod" ? 30 : shape === "urn" ? 44 : 63;
    const stride = range < 40 ? 12 : 26;
    const bank =
      shape === "rock" || shape === "rod" || shape === "chip"
        ? Math.sign(m.elements[12])
        : 0;
    const key =
      shape +
      "_" +
      Math.floor((entry - z + 7) / stride) +
      "_" +
      light +
      "_" +
      bank;
    if (!piles.has(key)) piles.set(key, { shape, light, range, parts: [] });
    const color =
      c < 0x1000000
        ? new T.Color(c)
        : new T.Color(Math.floor((c - 0x1000000) / 256), (c % 256) / 255, 0);
    piles.get(key)!.parts.push([m, color]);
  }
  const clusters: {
    min: number;
    max: number;
    range: number;
    m: T.InstancedMesh;
    bounds: T.Box3;
  }[] = [];
  const monuments: T.Object3D[] = [];
  function build() {
    for (const { parts, shape, light, range } of piles.values()) {
      const m = new T.InstancedMesh(
        geo[shape],
        light ? luminous : mat,
        parts.length,
      );
      let min = Infinity,
        max = -Infinity;
      parts.forEach(([t, c], i) => {
        m.setMatrixAt(i, t);
        m.setColorAt(i, c);
        min = Math.min(min, t.elements[14]);
        max = Math.max(max, t.elements[14]);
      });
      m.castShadow =
        !light && range > 33 && shape !== "rock" && shape !== "urn";
      m.receiveShadow = !light;
      root.add(m);
      // A bounding sphere enclosing a street spans both facades. Tight
      // bounds let the renderer reject the district behind the camera.
      m.computeBoundingBox();
      const bounds = m
        .boundingBox!.clone()
        .translate(root.position)
        .expandByScalar(0.15);
      clusters.push({ m, min, max, range, bounds });
    }
    piles.clear();
  }
  const frustum = new T.Frustum(),
    clip = new T.Matrix4();
  function cull(camera: T.Camera, reduced: boolean) {
    const z = camera.position.z;
    frustum.setFromProjectionMatrix(
      clip.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse),
    );
    for (const { min, max, m, range, bounds } of clusters) {
      const reach = reduced ? range * 0.76 : range;
      const gap = Math.max(0, min - z, z - max);
      // Keep nearby off-screen casters for the local shadow map.
      m.visible =
        gap <= reach &&
        ((gap < 12 && m.castShadow && !reduced) ||
          frustum.intersectsBox(bounds));
      // Submit the closest section first. Near fragments hide the far
      // stonework before its normal, roughness and local lights are shaded.
      if (m.visible) m.renderOrder = Math.min(2, Math.floor(gap / 19));
    }
    for (const statue of monuments)
      statue.visible = Math.abs(z - statue.position.z) < (reduced ? 45 : 55);
  }
  return { place, put, build, cull, monuments };
}
type Shop = ReturnType<typeof workshop>;
export function ruins(
  root: T.Group,
  shop: Shop,
  cast: T.Group,
  mask: ReturnType<typeof bakeCourt>,
  plants: ReturnType<typeof undergrowth>,
  lamp: (x: number, y: number, z: number, c: number, r: number) => void,
) {
  const { place, put } = shop,
    { stain } = mask;
  const rng = sequence(20051);
  const rand = (a: number, b: number) => a + rng() * (b - a);
  const fires: T.Vector3[] = [];
  const up = new T.Vector3(0, 1, 0);
  function bough(
    a: T.Vector3,
    b: T.Vector3,
    r: number,
    shade = oak,
    round = true,
  ) {
    const delta = b.clone().sub(a),
      len = delta.length();
    put(
      round ? "rod" : "tile",
      shade,
      new T.Matrix4().compose(
        a.clone().lerp(b, 0.5),
        new T.Quaternion().setFromUnitVectors(up, delta.normalize()),
        new T.Vector3(r, len + 0.07, r),
      ),
    );
  }
  function elm(x: number, z: number, h: number) {
    function branch(
      from: T.Vector3,
      a: number,
      incl: number,
      len: number,
      r: number,
      n: number,
    ) {
      const delta = new T.Vector3(
        Math.cos(a) * Math.sin(incl),
        Math.cos(incl),
        Math.sin(a) * Math.sin(incl),
      ).multiplyScalar(len);
      const knot = from
        .clone()
        .addScaledVector(delta, 0.48)
        .add(
          new T.Vector3(rand(-0.12, 0.12) * len, 0.01, rand(-0.09, 0.09) * len),
        );
      const tip = from.clone().add(delta);
      if (n >= 2) {
        // Preserve the actual fork on the curve so child limbs stay attached.
        const control = knot
          .clone()
          .multiplyScalar(2)
          .addScaledVector(from, -0.5)
          .addScaledVector(tip, -0.5);
        const arc = new T.QuadraticBezierCurve3(from, control, tip);
        const a0 = arc.getPoint(0.25),
          a1 = arc.getPoint(0.75);
        bough(from, a0, r);
        bough(a0, knot, r * 0.86);
        bough(knot, a1, r * 0.71);
        bough(a1, tip, r * 0.59);
      } else {
        bough(from, knot, r);
        bough(knot, tip, r * 0.75);
      }
      if (!n) plants.branch(knot, -a);
      if (n === 1) plants.branch(tip, -a + 0.75);
      if (n > 0) {
        branch(
          tip,
          a + rand(-0.8, 1),
          incl + rand(-0.54, 0.48),
          len * 0.76,
          r * 0.64,
          n - 1,
        );
        branch(
          knot,
          a + rand(1.35, 4.6),
          rand(0.38, 1.51),
          len * 0.76,
          r * 0.46,
          n - 1,
        );
        if (n === 3) branch(tip, a + 1.6, 1, len * 0.92, r * 0.61, n - 1);
      }
    }
    const foot = new T.Vector3(x, -0.1, z);
    for (let j = 0; j < 4; j++)
      branch(
        foot,
        j * 1.64,
        rand(0.08, 0.4),
        rand(0.29, 0.47) * h,
        h * 0.033,
        3,
      );
    for (let j = 0; j < 8; j++)
      bough(
        foot.clone().setY(0.7),
        foot
          .clone()
          .add(new T.Vector3(1.45 * Math.sin(j), 0, 1.45 * Math.cos(j))),
        0.21,
      );
    stain(x, z, 2.2, 2.2, 0, 1.5);
  }
  function crumble(x: number, z: number, r: number, big = false) {
    stain(x, z, r * 1.27, r * 0.83, 1, 0.86);
    stain(x, z, r * 1.1, r * 0.85, 0, 0.42);
    for (let j = 0; j < 19; j++) {
      const s = rand(0.044, big ? 0.37 : 0.18),
        px = x + rand(-r, r),
        pz = z + rand(-r * 0.5, r * 0.5);
      // Generate the same weathering mask even for sub-pixel gravel.
      const tint = code(9, rand(0.12, 0.43)),
        height = s * rand(0.38, 0.92),
        roll = rng(),
        yaw = rng() * 6;
      if (s > 0.072)
        place("chip", tint, px, 0.017, pz, s, height, s * 0.82, roll, yaw);
      stain(px, pz, s * 2.1, s * 1.8, 0, 0.92);
    }
    plants.grass(x, z, r);
  }
  function ivy(x: number, y: number, z: number, len: number) {
    plants.ivy(x, y, z + 0.32, len);
  }
  function hearth(x: number, z: number) {
    fires.push(new T.Vector3(x, 1.45, z));
    lamp(x, 1.93, z, 0xff7521, 3.24);
    stain(x, z, 5.5, 5.5, 2, 1.36);
    stain(x, z, 0.95, 0.95, 0, 1.17);
  }
  // A door or window faces down the local positive Z axis. Jambs, mullions,
  // transom, lintels and sills project in front of the recessed glazing.
  function lancet(
    x: number,
    y: number,
    z: number,
    a: number,
    w: number,
    h: number,
    lit: number,
    door = false,
  ) {
    function arch(
      k: Parameters<typeof place>[0],
      c: number,
      u: number,
      v: number,
      off: number,
      dx: number,
      dy: number,
      dz: number,
      rz = 0,
    ) {
      place(
        k,
        c,
        x + u * Math.cos(a) + off * Math.sin(a),
        y + v,
        z - u * Math.sin(a) + off * Math.cos(a),
        dx,
        dy,
        dz,
        rz,
        a,
      );
    }
    arch("window", voidGlass, 0, h * 0.5, 0.02, w, h, 0.12);
    if (door)
      arch("tile", oakDoor, 0, h * 0.323, 0.109, w * 0.88, h * 0.642, 0.088);
    else {
      arch(
        "tile",
        code(8, lit),
        0,
        h * 0.331,
        0.093,
        w * 0.82,
        h * 0.59,
        0.049,
      );
      arch("tile", iron, 0, h * 0.409, 0.167, 0.059, h * 0.81, 0.16);
      arch("tile", iron, 0, h * 0.353, 0.16, w, 0.072, 0.15);
    }
    for (const s of [-1, 1]) {
      arch(
        "tile",
        veneer,
        s * w * 0.537,
        h * 0.334,
        0.121,
        0.18 * w,
        h * 0.673,
        0.27,
      );
      const len = Math.hypot(w * 0.548, h * 0.36);
      arch(
        "tile",
        limestone,
        s * w * 0.269,
        h * 0.84,
        0.13,
        0.158 * w,
        len + 0.09,
        0.28,
        s * Math.atan2(0.54 * w, h * 0.36),
      );
    }
    arch("tile", ash, 0, -0.05, 0.16, w * 1.37, 0.19, 0.48);
  }
  function dwelling(x: number, z: number, i: number) {
    const s = Math.sign(x);
    plants.ivy(x - s * 3.29, 5.93, z, 4.18, (-s * Math.PI) / 2);
    plants.ivy(x + 1.6 * s, 5.73, z + 3.51, 3.22);
    stain(x, z, 7.94, 7.76, 0, 2.8);
    stain(x, z, 6.4, 6.4, 1, 2.5);
    stain(x - s * 3.28, z, 3.86, 3.11, 2, i % 3 ? 0.32 : 0.17);
    crumble(x - s * 3.72, z + 1.93, 1.44, true);
  }
  function portal(z: number, r: number, h: number, broken: boolean) {
    // Two courses of voussoirs around a Gothic intrados. Truncate individual
    // courses where a rib has collapsed rather than mirroring the damage.
    for (const side of [-1, 1]) {
      const x = side * r;
      place("column", slate, x, h * 0.5, z, 1.31, h, 1.31);
      place("shaft", veneer, x, 0.94, z, 1.34, 1.88, 1.34);
      for (const y of [1.88, h - 0.39])
        place("shaft", limestone, x, y, z, 1.47, 0.27, 1.47);
      for (let j = 0; j < 8; j++) {
        const a = (tau * j) / 8;
        place(
          "shaft",
          ash,
          x + Math.sin(a) * 0.88,
          h * 0.51,
          z + 0.88 * Math.cos(a),
          0.136,
          h * 0.82,
          0.136,
        );
      }
      place("tile", band, x, h - 0.23, z, 2.63, 0.67, 2.55);
      for (const course of [0, 1]) {
        const cut = broken ? (side > 0 ? 4 : 8) + course : 14;
        for (let j = 0; j < cut; j++) {
          const t = (j + 0.5) / 14,
            theta = t * 1.255;
          const R = r / (1 - Math.cos(1.255)) + course * 0.91;
          const dx = R * Math.cos(theta) + r - r / (1 - Math.cos(1.255));
          const dy = R * 0.88 * Math.sin(theta);
          const length =
            0.091 * R * Math.hypot(Math.sin(theta), 0.88 * Math.cos(theta));
          const a = side * Math.atan2(Math.sin(theta), 0.88 * Math.cos(theta));
          place(
            "tile",
            code(9, rand(0.19, 0.4)),
            side * dx,
            h + dy,
            z,
            course ? 0.71 : 1.18,
            length * 1.018,
            rand(1.58, 2.02),
            a,
          );
          place(
            "tile",
            course ? leaf : band,
            side * dx,
            h + dy,
            z + 0.963,
            length,
            0.51,
            0.23,
            a + Math.PI * 0.5,
          );
        }
      }
      ivy(x + side * 0.13, h + 0.25, z + 1.33, rand(2.8, 4.8));
    }
  }
  for (const [lo, hi, r] of districts) {
    const center = entry - (lo + hi) * 0.5;
    place("tile", slate, 0, -1.729, center, 2 * r, 3.4, hi - lo);
    for (const s of [-1, 1]) {
      const edge = s * (r - 0.19);
      for (let d = lo + 1.25; d < hi; d += 2.5) {
        const z = entry - d;
        if (rng() > 0.13) {
          const h = rand(0.43, 0.93);
          place("tile", slate, edge, h / 2, z, 0.64, h, 2.51);
          place(
            "tile",
            veneer,
            edge,
            h,
            z,
            0.82,
            0.23,
            2.55,
            0,
            0,
            rand(-0.03, 0.03),
          );
        }
        stain(edge, z, 1.54, 3.74, 0, 0.91);
        if (rng() > 0.37) crumble(edge - s * 0.86, z, 0.91);
      }
      for (let d = lo + 2; d < hi - 2; d += 3.4) {
        const z = entry - d;
        if (rng() > 0.18)
          crumble(s * rand(4.42, 11.74), z, rand(0.41, 2.21), rng() > 0.57);
        else crumble(s * rand(1.25, 3.26), z, 0.57);
        stain(
          s * rand(4.2, 14.3),
          z,
          rand(1.7, 5.14),
          rand(1.88, 6.11),
          1,
          0.87,
        );
      }
    }
  }
  for (const [i, [a, b]] of spans.entries()) {
    const z = entry - (a + b) * 0.5;
    for (const x of [-14, 0, 14]) {
      const r = x ? 2.57 : 4.5;
      place("tile", ash, x, -0.789, z, r * 2, 1.52, b - a);
      // The winch and its guide channels sit outside the walkable strip.
      const gate = entry - gates[i];
      for (const side of [-1, 1]) {
        const px = x + side * (r + 0.37);
        place("column", ash, px, 3.65, gate, 0.714, 7.3, 0.714);
        place("tile", band, px, 6.91, gate, 1.52, 0.49, 1.55);
        place("shaft", veneer, px, 8.56, gate, 0.58, 0.36, 0.58);
        place("urn", slate, px, 9.39, gate, 0.57, 1.32, 0.57);
        plants.ivy(px, 8.47, gate + 0.92, side > 0 ? 3.89 : 2.06);
        stain(px, gate, 2, 2.1, 0, 1.21);
      }
      for (const s of [-1, 1]) {
        const px = x + s * (r - 0.12);
        for (let j = -9; j <= 9; j += 2) {
          place("tile", ash, px, 0.215, z + j, 0.37, 0.43, 1.99);
          place(
            "tile",
            leaf,
            px,
            0.43,
            z + j,
            2.018,
            0.29,
            0.49,
            0,
            Math.PI / 2,
          );
          if (j % 3 === 0) {
            place("shaft", veneer, px, 0.56, z + j, 0.31, 1.13, 0.31);
            place("shaft", ash, px, 1.18, z + j, 0.39, 0.19, 0.39);
            place(
              "gem",
              0x88bacc,
              px,
              1.54,
              z + j,
              0.095,
              0.34,
              0.095,
              0,
              0,
              0,
              true,
            );
          }
        }
        stain(px, z, 1.02, 19, 0, 0.86);
      }
    }
  }
  for (const [i, h] of houses.entries()) dwelling(h.x, h.z, i);
  for (const { x, z } of piers) {
    stain(x, z, 3.32, 3.32, 0, 1.18);
    stain(x, z, 4.34, 3.81, 1, 1.17);
    crumble(x, z + 1.61, 1.66, true);
    if (stages.slice(0, 3).some((d) => z === entry - d - 7)) continue;
    place("shaft", veneer, x, 0.37, z, 1.363, 0.74, 1.363);
    ivy(x, 3.89, z + 0.91, 2.24);
  }
  for (const [i, d] of stages.entries()) {
    const z = entry - d;
    if (i === 2) portal(z - 7, 7, 7.6, true);
    for (const s of [-1, 1]) {
      if (i < 2) {
        const statue = royal(cast, i ? "Wraith" : "Ferrier", true).root;
        statue.scale.setScalar(2.4);
        const atZ = z - 5.86;
        place("shaft", slate, s * 7, 0.76, atZ, 1.393, 1.52, 1.393);
        place("shaft", veneer, s * 7, 0.14, atZ, 1.62, 0.28, 1.62);
        place("shaft", limestone, s * 7, 1.49, atZ, 1.52, 0.29, 1.52);
        statue.position.set(s * 7, 1.6, z - 5.75);
        statue.rotation.y = -s * 0.56;
        root.add(statue);
        shop.monuments.push(statue);
      }
    }
  }
  for (const { x, z } of trees) elm(x, z, rand(6.1, 10.4));
  for (const { x, z } of braziers) hearth(x, z);
  // Broken cloisters at the landing leave the main vista open.
  for (const [j, { x, z }] of cloisters.entries()) {
    plants.ivy(
      x - Math.sign(x) * 0.93,
      7.28,
      z,
      3.84,
      (-Math.sign(x) * Math.PI) / 2,
    );
    if (j % 2) ivy(x, 7.53, z + 0.83, 4.63);
    stain(x, z, 3, 3, 0, 1.45);
    crumble(x, z + 1.1, 1.36, true);
  }
  for (const [j, d] of [-16, 24, 62, 106, 146, 179, 223, 254].entries()) {
    const x = (j % 2 ? 1 : -1) * rand(27.4, 34),
      z = entry - d;
    plants.ivy(x - Math.sign(x) * 3.3, 8, z, 5);
    for (let i = 0; i < 15; i++) {
      const xx = Math.sign(x) * rand(28.3, 44.5),
        k = rand(1.2, 6.7);
      place(
        "rock",
        crag,
        xx,
        rand(-2, 4),
        z + rand(-16, 16),
        k,
        k * rand(1.1, 2.17),
        k,
        rand(-0.41, 0.41),
        rng() * 4,
      );
    }
  }
  // Burned-out archive. Keep the nave clear and line the two surviving
  // walls with real shelf recesses below a broken clerestory.
  for (const s of [-1, 1]) {
    const z = entry - 162;
    for (let i = 0; i < 3; i++) {
      const x = s * (5.08 + i * 3.155);
      const h = rand(9.1, 12.6);
      place("tile", slate, x, h * 0.5, z - 0.45, 3.16, h, 1.13);
      place("tile", code(6, 0.08), x, 3.18, z + 0.14, 2.76, 6.36, 0.16);
      place("tile", arcade, x, 6.31, z + 0.48, 3.16, 0.81, 1.18);
      place("tile", leaf, x, 6.87, z + 0.49, 3.21, 0.28, 1.26);
      lancet(x, 7.1, z + 0.125, 0, 1.95, h - 7.31, i === 1 ? 0.18 : 0.027);
      for (let j = 0; j < 6; j++) {
        const y = 0.34 + j * 0.94;
        const damaged = i === 2 && j >= 3;
        if (damaged && j > 3) continue;
        place(
          "tile",
          oak,
          x,
          y,
          z + 0.535,
          2.71,
          0.089,
          0.69,
          damaged ? -0.29 * s : 0,
        );
        if (damaged) continue;
        let left = -1.24;
        while (left < 1.08) {
          const w = rand(0.106, 0.238),
            height = rand(0.39, 0.806);
          if (rng() > 0.21) {
            const tilt = rng() < 0.15 ? rand(-0.22, 0.22) : 0;
            place(
              "tile",
              code(6, rand(0.06, 0.37)),
              x + left + w * 0.5,
              y + 0.047 + height * 0.5,
              z + 0.55 + rand(-0.13, 0.07),
              w,
              height,
              rand(0.34, 0.54),
              tilt,
            );
          }
          left += w + 0.017;
        }
      }
      if (i !== 1) ivy(x + 0.75 * s, 6.95, z + 0.91, rand(2, 4.2));
      for (let j = 0; j < 6; j++)
        place(
          "tile",
          code(6, rand(0.09, 0.3)),
          x + rand(-1.35, 1.35),
          0.072,
          z + rand(1.08, 2.23),
          0.45,
          0.131,
          0.67,
          rand(-0.12, 0.12),
          rand(-1.5, 1.5),
        );
      stain(x, z, 2.57, 3.05, 0, 1.18);
    }
    for (let i = 0; i < 4; i++) {
      const x = s * (3.5 + i * 3.155),
        h = i === 3 ? 8.5 : rand(10.1, 13.64);
      place("column", veneer, x, h * 0.5, z + 0.58, 0.407, h, 0.407);
      place("tile", band, x, h - 0.3, z + 0.58, 0.93, 0.54, 0.97);
      place("shaft", iron, x, 5.87, z + 0.58, 0.413, 0.175, 0.413);
    }
  }
  plants.build();
  return fires;
}
