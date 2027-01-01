// Build the runtime GLB from Blender's evaluated meshes, with rigid joints retained.
import {
  MeshoptEncoder as enc,
  MeshoptDecoder as dec,
  MeshoptSimplifier as simplifier,
} from "meshoptimizer";
import fs from "node:fs";
import assert from "node:assert/strict";
await Promise.all([enc.ready, dec.ready, simplifier.ready]);
const cast = JSON.parse(
  fs.readFileSync(".cache/kingdom-geometry.json", "utf8"),
);
// The pairs of monumental carvings never animate. Bake their rigid
// translations once, then weld and simplify each silhouette into one draw.
for (const name of ["Wraith", "Ferrier"]) {
  const v = [],
    triangles = [],
    offsets = new Map();
  for (const part of cast[name]) {
    const delta = part.p.map(
      (x, i) => x + (part.parent ? offsets.get(part.parent)[i] : 0),
    );
    offsets.set(part.label, delta);
    const first = v.length;
    for (const row of part.v)
      v.push([...delta.map((d, i) => d + row[i]), ...row.slice(3)]);
    for (const index of part.ix) triangles.push(first + index);
  }
  const positions = Float32Array.from(v.flatMap((row) => row.slice(0, 3)));
  const [indices, error] = simplifier.simplify(
    Uint32Array.from(triangles),
    positions,
    3,
    Math.floor((triangles.length * 0.38) / 3) * 3,
    0.006,
    ["Permissive", "Prune"],
  );
  assert.ok(
    indices.length > 0 && indices.length < triangles.length && error <= 0.0061,
  );
  console.log(name + " stone carving", {
    full: triangles.length / 3,
    carving: indices.length / 3,
    error,
  });
  cast[name + "Stone"] = [
    { label: "carving", parent: null, p: [0, 0, 0], v, ix: indices },
  ];
}
// Pack the material and baked contact shadow into COLOR_0.a. Leave
// every joint and attachment intact on the coarser follower rigs.
const classes = [
  [],
  ["344562", "32436a"],
  ["583d32", "36261f", "36292a", "644132"],
  ["394758", "718397", "999fa5", "86829b", "c9d3e4", "434054", "242734"],
  ["c38a49", "f9d886", "957148"],
  ["62616a"],
  ["431331", "602e83", "227a86", "502730", "902035", "7c4d3e", "494876"],
  ["ead6bd"],
  ["463a33", "584942", "685950", "655343", "827261"],
  ["3e253d", "514058"],
  ["7d1535"],
  [],
  [],
  ["c99075", "cc997a"],
  [
    "32221d",
    "deceac",
    "281c1a",
    "201815",
    "1f1b22",
    "827060",
    "242033",
    "c1b7a7",
  ],
  ["ce8921"],
];
function surface(c) {
  if (c.endsWith("!")) return c === "89dffa!" ? 12 : 11;
  return Math.max(
    0,
    classes.findIndex((list) => list.includes(c)),
  );
}
const costumes = {
  Crests: cast.Crests,
  Lanterns: cast.Lanterns,
  Artisans: cast.Artisans.map((part) => reduce(part, 0.58)),
};
delete cast.Artisans;
delete cast.Crests;
delete cast.Lanterns;
const bossTracks = JSON.parse(
  fs.readFileSync(".cache/royal-motion.json", "utf8"),
);
const tracks = JSON.parse(fs.readFileSync(".cache/motion.json", "utf8"));
for (const name of ["Traveller", "Watchman", "Regent"]) {
  const original = cast[name];
  delete cast[name];
  costumes[name] = original;
  if (name === "Regent") continue;
  costumes[name + "Lite"] = original.map((part) =>
    reduce(
      part,
      part.label === "Cowl"
        ? 0.294
        : part.label.startsWith("Focus")
          ? 0.38
          : 0.235,
    ),
  );
}
costumes.Lanterns = costumes.Lanterns.map((part) => reduce(part, 0.25));
costumes.CrestsLite = costumes.Crests.map((part) => reduce(part, 0.31));
cast.WraithLite = cast.Wraith.map((part) => reduce(part, 0.34));
// High repetition wheel details have little projected area in combat.
for (const role of ["Queen", "Magus"]) {
  cast[role] = cast[role].map((part) =>
    part.label === "wheel" || part.label === "veil" ? reduce(part, 0.52) : part,
  );
}
function reduce(part, fraction) {
  const { v, ix } = part;
  const target = Math.floor((ix.length * fraction) / 3) * 3;
  const painted = v.some((row) => row.length > 8);
  const [indices, err] = simplifier.simplifyWithAttributes(
    Uint32Array.from(ix),
    Float32Array.from(v.flatMap((a) => a.slice(0, 3))),
    3,
    Float32Array.from(
      v.flatMap((a) => [
        ...a.slice(3, 6),
        surface(a[6]),
        ...(painted ? [a[8] ?? 0, a[9] ?? 0, a[10] ?? 0] : []),
      ]),
    ),
    painted ? 7 : 4,
    [0.004, 0.004, 0.004, 0.24, ...(painted ? [0.124, 0.124, 0.14] : [])],
    null,
    target,
    0.017,
    ["Prune", "Permissive"],
  );
  assert.ok(indices.length && err <= 0.0171);
  return { ...part, ix: indices };
}
for (const [filename, company] of [
  ["kingdom", cast],
  ["vestments", costumes],
]) {
  const ext = "EXT_meshopt_compression";
  const doc = {
    asset: { version: "2.0", generator: "Lethara / Blender + meshoptimizer" },
    extensionsUsed: [ext],
    extensionsRequired: [ext],
    nodes: [],
    meshes: [],
    scenes: [
      {
        nodes: [],
        extras: filename === "vestments" ? { tracks } : { bossTracks },
      },
    ],
    scene: 0,
    accessors: [],
    bufferViews: [],
    buffers: [],
  };
  let bytes = 0,
    decoded = 0,
    tris = 0,
    count = 0;
  const chunks = [];
  function write(arr, stride, mode) {
    const n = arr.length / stride,
      zip = enc.encodeGltfBuffer(arr, n, stride, mode),
      check = new Uint8Array(arr.length);
    dec.decodeGltfBuffer(check, n, stride, zip, mode);
    if (mode === "TRIANGLES") {
      const a = new Uint16Array(arr.buffer),
        b = new Uint16Array(check.buffer);
      for (let i = 0; i < a.length; i += 3)
        assert.ok(
          [0, 1, 2].some((j) =>
            [0, 1, 2].every((k) => a[i + ((k + j) % 3)] === b[i + k]),
          ),
        );
    } else assert.deepEqual(arr, check);
    const view = {
      buffer: 1,
      byteOffset: decoded,
      byteLength: arr.length,
      extensions: {
        [ext]: {
          buffer: 0,
          byteOffset: bytes,
          byteLength: zip.length,
          byteStride: stride,
          count: n,
          mode,
        },
      },
    };
    if (mode === "ATTRIBUTES") view.byteStride = stride;
    decoded += Math.ceil(arr.length / 4) * 4;
    chunks.push(zip, Buffer.alloc((4 - (zip.length % 4)) % 4));
    bytes += Math.ceil(zip.length / 4) * 4;
    return doc.bufferViews.push(view) - 1;
  }
  for (const [name, parts] of Object.entries(company)) {
    console.log(
      name,
      parts.reduce((n, p) => n + p.ix.length / 3, 0),
      "triangles",
    );
    const parent = doc.nodes.push({ name, children: [] }) - 1,
      ids = {};
    doc.scenes[0].nodes.push(parent);
    for (const { label, parent: up, p, v, ix } of parts) {
      assert.ok(
        v.length < 65536 &&
          ix.every((i) => i >= 0 && i < v.length) &&
          ix.length % 3 === 0,
      );
      const indices = new Uint32Array(ix);
      const [remap, n] = enc.reorderMesh(indices, true, false);
      // Only parts with painted vertices pay for UVs. Facial features
      // need submillimetre precision under the character selection camera.
      const painted = v.some((row) => row.length > 8);
      const stride = painted ? 24 : 20;
      const vertex = new Uint8Array(n * stride),
        data = new DataView(vertex.buffer),
        min = [Infinity, Infinity, Infinity],
        max = [-Infinity, -Infinity, -Infinity];
      v.forEach((row, i) => {
        const t = remap[i] * stride,
          c = row[6];
        if (remap[i] >= n) return;
        const resolution = row.length > 8 ? 20000 : 1000;
        for (let j = 0; j < 3; j++) {
          const x = Math.round(row[j] * resolution) / resolution;
          assert.ok(Number.isFinite(x));
          data.setFloat32(t + j * 4, x, true);
          min[j] = Math.min(min[j], data.getFloat32(t + j * 4, true));
          max[j] = Math.max(max[j], data.getFloat32(t + j * 4, true));
          data.setInt8(t + 12 + j, Math.round(row[3 + j] * 127));
          vertex[t + 16 + j] = parseInt(c.slice(j * 2, 2 * j + 2), 16);
        }
        assert.ok(row[7] >= 0 && row[7] <= 1);
        const finish = surface(c);
        vertex[t + 19] = finish * 16 + Math.round(row[7] * 15);
        if (finish >= 13) {
          assert.ok(painted && row.length === 11);
          for (let d = 0; d < 2; d++) {
            assert.ok(row[d + 8] > 0 && row[d + 8] < 1);
            data.setUint16(
              t + 20 + 2 * d,
              Math.round(row[d + 8] * 65535),
              true,
            );
          }
          // Skin is sampled in sRGB. Its free red byte carries the
          // signed-downwards blink excursion, in units of 1/25500 m.
          if (finish === 13) {
            vertex[t + 16] = Math.round(-row[10] * 25500);
            // Reserve green for the aged bone tile, even when another
            // atlas happens to use the same coordinates for skin.
            vertex[t + 17] =
              c === "c99075" && row[8] > 2 / 3 && row[9] < 1 / 3 ? 255 : 0;
          }
        }
        // The spare byte after the normal holds cloth weights. Keep
        // rings, weapons and the belt out of the wind simulation.
        const skirt = filename === "vestments" && label === "Mantle";
        vertex[t + 15] = skirt
          ? Math.round(255 * Math.min(1, Math.max(0, (-0.061 - row[1]) * 5.65)))
          : label === "cloak" || label === "mantle" || label === "shroud"
            ? 255
            : 0;
      });
      const ib = write(
          new Uint8Array(Uint16Array.from(indices).buffer),
          2,
          "TRIANGLES",
        ),
        vb = write(vertex, stride, "ATTRIBUTES");
      const attr = (type, componentType, byteOffset, extra = {}) =>
        doc.accessors.push({
          bufferView: vb,
          type,
          count: n,
          componentType,
          byteOffset,
          ...extra,
        }) - 1;
      const mesh =
        doc.meshes.push({
          primitives: [
            {
              indices:
                doc.accessors.push({
                  type: "SCALAR",
                  bufferView: ib,
                  componentType: 5123,
                  count: indices.length,
                }) - 1,
              attributes: {
                POSITION: attr("VEC3", 5126, 0, { min, max }),
                NORMAL: attr("VEC3", 5120, 12, { normalized: true }),
                COLOR_0: attr("VEC4", 5121, 16, { normalized: true }),
                _DRESS: attr("VEC4", 5121, 12, { normalized: true }),
                ...(painted
                  ? { TEXCOORD_0: attr("VEC2", 5123, 20, { normalized: true }) }
                  : {}),
              },
            },
          ],
        }) - 1;
      const id =
        doc.nodes.push({
          name: name + "_" + label,
          extras: { joint: label },
          mesh,
          translation: p,
          children: [],
        }) - 1;
      doc.nodes[up ? ids[up] : parent].children.push(id);
      ids[label] = id;
      tris += indices.length / 3;
      count += n;
    }
  }
  doc.buffers = [
    { byteLength: bytes },
    { byteLength: decoded, extensions: { [ext]: { fallback: true } } },
  ];
  const json = Buffer.from(JSON.stringify(doc)),
    size = Math.ceil(json.length / 4) * 4;
  const header = Buffer.alloc(20 + size + 8, 32);
  [0x46546c67, 2, header.length + bytes, size, 0x4e4f534a].forEach((v, i) =>
    header.writeUInt32LE(v, i * 4),
  );
  json.copy(header, 20);
  header.writeUInt32LE(bytes, 20 + size);
  header.writeUInt32LE(0x004e4942, 24 + size);
  const result = Buffer.concat([header, ...chunks]);
  fs.writeFileSync("public/assets/descent/" + filename + ".glb", result);
  console.log({ filename, tris, vertices: count, decoded, glb: result.length });
}
