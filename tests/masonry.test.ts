import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import * as T from "three";
import { debris } from "../src/debris";
import { hangers } from "../src/lanterns";
import { ground, at, spans, entry } from "../src/kingdom";
test("Packed architecture uses mesh geometry with no image dependencies", () => {
  const b = readFileSync(
    new URL("../public/assets/descent/lethara.glb", import.meta.url),
  );
  assert.equal(b.readUInt32LE(0), 0x46546c67);
  assert.equal(b.readUInt32LE(8), b.length);
  const g = JSON.parse(b.toString("utf8", 20, 20 + b.readUInt32LE(12)));
  assert.ok(g.extensionsRequired.includes("EXT_meshopt_compression"));
  assert.equal(g.images, undefined);
  const counts = new Map<string, number>();
  for (const mesh of g.meshes) {
    const p = mesh.primitives[0];
    assert.equal(
      g.accessors[p.attributes.POSITION].count,
      g.accessors[p.attributes.NORMAL].count,
    );
    assert.equal(
      g.accessors[p.attributes.POSITION].count,
      g.accessors[p.attributes.COLOR_0].count,
    );
    counts.set(mesh.name, g.accessors[p.indices].count / 3);
  }
  for (const name of [
    "Cathedral",
    "GabledHall",
    "BurntHall",
    "Pier",
    "Tribunal",
    "Brazier",
    "BellTower",
  ]) {
    assert.ok(counts.get(name + "Far")! < counts.get(name)!);
    assert.ok(counts.get(name + "Far")! > 0);
  }
  for (const [first, last] of spans) {
    for (let d = first + 0.5; d < last; d += 0.5) {
      for (const x of [-14, 0, 14]) assert.ok(ground(x, entry - d));
      for (const x of [-7.98, 7.98]) assert.ok(!ground(x, entry - d));
    }
  }
});
test("Jolt lanterns swing on fixed lengths, react to blast pressure and release the rig", async () => {
  const scene = new T.Scene();
  const fx = await debris(scene);
  try {
    fx.step(1 / 60, true);
    const rig = scene.getObjectByName("Hanging lanterns") as T.InstancedMesh;
    assert.equal(rig.count, hangers.length);
    const mat = new T.Matrix4();
    function point(i: number) {
      rig.getMatrixAt(i, mat);
      return new T.Vector3().setFromMatrixPosition(mat);
    }
    const before = point(0);
    fx.gust(at(0, 44), 4.3);
    fx.burst(at(0, 44), 5, 0.38);
    for (let i = 0; i < 60; i++) fx.step(1 / 60, true);
    assert.ok(point(0).distanceTo(before) > 0.25);
    for (let i = 0; i < hangers.length; i++) {
      const a = hangers[i];
      const length = point(i).distanceTo(new T.Vector3(a.x, a.top, a.z));
      assert.ok(
        Math.abs(length - (a.top - a.y)) < 0.015,
        "constraint " + i + " length " + length,
      );
    }
    fx.step(1 / 60, true, false);
    assert.equal(rig.parent?.visible, false);
    for (let i = 0; i < 160; i++) fx.step(1 / 30, false);
    assert.equal(scene.children.length, 1);
    assert.equal(rig.parent?.visible, false);
  } finally {
    fx.dispose();
  }
  assert.equal(scene.children.length, 0);
});
