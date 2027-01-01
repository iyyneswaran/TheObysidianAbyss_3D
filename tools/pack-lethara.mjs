import { MeshoptEncoder as enc, MeshoptDecoder as dec } from "meshoptimizer";
import fs from "node:fs";
import assert from "node:assert/strict";
await Promise.all([enc.ready, dec.ready]);
const filename = "lethara";
const src = fs.readFileSync(".cache/belfry.bin");
const catalog = JSON.parse(fs.readFileSync(".cache/belfry.json", "utf8"));
const ext = "EXT_meshopt_compression";
const doc = {
  asset: { version: "2.0", generator: "Lethara / Blender + meshoptimizer" },
  extensionsUsed: [ext, "KHR_mesh_quantization"],
  extensionsRequired: [ext, "KHR_mesh_quantization"],
  nodes: [],
  meshes: [],
  scenes: [
    {
      nodes: [],
      extras: { units: "metres" },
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

for (const [name, at, size, len] of catalog) {
  const stride = 20;
  assert.ok(size > 0 && size < 65536 && len % 3 === 0);
  const indices = Uint32Array.from(
    new Uint32Array(src.buffer, src.byteOffset + at + size * stride, len),
  );
  assert.ok(indices.every((i) => i < size));
  const [map, n] = enc.reorderMesh(indices, true, false);
  assert.equal(n, size);
  const vertex = new Uint8Array(n * stride);
  const data = new DataView(vertex.buffer);
  const min = [Infinity, Infinity, Infinity],
    max = [-Infinity, -Infinity, -Infinity];
  for (let i = 0; i < n; i++) {
    const t = map[i] * stride;
    vertex.set(src.subarray(at + i * stride, at + (i + 1) * stride), t);
    for (let j = 0; j < 3; j++) {
      const pos = t + 4 * j;
      const x = Math.round(data.getFloat32(pos, true) * 2000) / 2000;
      assert.ok(Number.isFinite(x));
      data.setFloat32(pos, x, true);
      min[j] = Math.min(min[j], x);
      max[j] = Math.max(max[j], x);
    }
  }
  const ib = write(
    new Uint8Array(Uint16Array.from(indices).buffer),
    2,
    "TRIANGLES",
  );
  const vb = write(vertex, stride, "ATTRIBUTES");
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
      name,
      primitives: [
        {
          indices:
            doc.accessors.push({
              type: "SCALAR",
              bufferView: ib,
              componentType: 5123,
              count: len,
            }) - 1,
          attributes: {
            POSITION: attr("VEC3", 5126, 0, { min, max }),
            NORMAL: attr("VEC3", 5120, 12, { normalized: true }),
            COLOR_0: attr("VEC4", 5121, 16, { normalized: true }),
          },
        },
      ],
    }) - 1;
  doc.scenes[0].nodes.push(doc.nodes.push({ name, mesh }) - 1);
  tris += len / 3;
  count += n;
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
