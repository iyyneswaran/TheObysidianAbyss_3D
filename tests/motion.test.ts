import assert from "node:assert/strict";
import test from "node:test";
import { readFileSync } from "node:fs";
import {
  poseStream,
  sampleClip,
  soleHeight,
  validateMotion,
  type MotionLibrary,
  type BossClips,
} from "../src/motion";

interface Joint {
  name: string;
  children: number[];
  mesh?: number;
  extras?: { joint: string };
}
function model(name: string) {
  const b = readFileSync(
    new URL("../public/assets/descent/" + name + ".glb", import.meta.url),
  );
  assert.equal(b.readUInt32LE(0), 0x46546c67);
  assert.equal(b.readUInt32LE(8), b.length);
  return JSON.parse(b.toString("utf8", 20, 20 + b.readUInt32LE(12))) as {
    nodes: Joint[];
    meshes: {
      primitives: { indices: number; attributes: Record<string, number> }[];
    }[];
    accessors: { count: number }[];
    scenes: { extras: { tracks: MotionLibrary; bossTracks: BossClips } }[];
  };
}
const suits = model("vestments"),
  royals = model("kingdom");
const clips = suits.scenes[0].extras.tracks;
const attacks = royals.scenes[0].extras.bossTracks;
test("Portraits retain facial UVs and material weights through packing and simplification", () => {
  for (const [asset, names] of [
    [
      suits,
      [
        "Traveller_Cowl",
        "TravellerLite_Cowl",
        "Watchman_Cowl",
        "WatchmanLite_Cowl",
        "Regent_Cowl",
        "Crests_watch",
        "CrestsLite_watch",
        "Crests_stag",
        "CrestsLite_stag",
        "Artisans_Mira",
        "Artisans_Ilyra",
        "Artisans_Kael",
      ],
    ],
    [
      royals,
      [
        "Headsman_hood",
        "Queen_mask",
        "Magus_mask",
        "Ferrier_cloak",
        "Wraith_shroud",
        "WraithLite_shroud",
        "Dragon_skull",
      ],
    ],
  ] as const) {
    for (const name of names) {
      const node = asset.nodes.find((n) => n.name === name);
      assert.ok(node?.mesh !== undefined, name);
      const { attributes } = asset.meshes[node.mesh].primitives[0];
      const vertices = asset.accessors[attributes.POSITION].count;
      assert.ok(vertices > 0, name);
      for (const key of ["TEXCOORD_0", "COLOR_0", "_DRESS"]) {
        assert.equal(
          asset.accessors[attributes[key]]?.count,
          vertices,
          name + " " + key,
        );
      }
    }
  }
});
test("All three movement clips loop cleanly and actors keep independent pose buffers", () => {
  const a = poseStream(clips),
    b = poseStream(clips);
  const x = a.sample(-0.875, 0.4, 0);
  const left = x.left.slice();
  const y = b.sample(1.125, 0.4, 1);
  assert.deepEqual(x, y);
  assert.notEqual(x.left, y.left);
  b.sample(0.63, 0.6, 0.37);
  assert.deepEqual(x.left, left);
  assert.equal(a.sample(0.32, 1, 0.25), x);
  assert.deepEqual(x.right, b.sample(0.82, 1, 0.25).left);
  assert.ok(a.sample(0, 0.5, 0.38).cast[0] > 1.34);
  const blend = a.sample(0, 0.5, 1);
  assert.ok(
    Math.abs(blend.left[0] - (clips.walk[0][0] + clips.run[0][0]) / 2) <
      0.000001,
  );
  for (let j = 0; j < 100; j++) {
    const pose = a.sample(j / 100, j % 2, j / 100);
    for (const leg of [pose.left, pose.right])
      assert.ok(Number.isFinite(soleHeight(leg[0], leg[1], leg[2])));
  }
  assert.ok(Math.abs(soleHeight(0, 0, 0)) < 0.003);
});
test("Bad clip seams or malformed keys are rejected before rendering", () => {
  const invalid = structuredClone(clips);
  invalid.run[24][0] += 0.001;
  assert.throws(() => validateMotion(invalid), /run/);
  assert.throws(() => validateMotion({ ...clips, walk: [] }), /walk/);
  const bad = structuredClone(clips);
  bad.cast[9][1] = Infinity;
  assert.throws(() => validateMotion(bad), /cast/);
});
test("The Executioner's axe lands when the mark expires and returns to its ready pose", () => {
  const out = new Float32Array(4);
  for (const track of Object.values(attacks)) {
    assert.equal(track.length, 25);
    assert.deepEqual(track[0], track[24]);
    assert.ok(track.flat().every(Number.isFinite));
  }
  assert.ok(sampleClip(attacks.strike, 0.89 / 1.19, out)[1] > 1.6);
  assert.deepEqual(
    Array.from(sampleClip(attacks.strike, 1.1, out)),
    [0, 0, 0, 0],
  );
  assert.ok(royals.nodes.some((o) => o.name === "Headsman_blade"));
  assert.ok(royals.nodes.some((o) => o.name === "Dragon_wingL"));
});
test("Coarse rigs preserve the full rig's joint hierarchy while reducing triangle counts", () => {
  for (const [asset, name] of [
    [suits, "Traveller"],
    [suits, "Watchman"],
    [suits, "Crests"],
    [royals, "Wraith"],
  ] as const) {
    function rig(key: string) {
      let triangles = 0;
      const bones: string[] = [];
      function visit(node: Joint, path: string) {
        if (node.mesh !== undefined) {
          path += "/" + node.extras!.joint;
          bones.push(path);
          const p = asset.meshes[node.mesh].primitives[0];
          triangles += asset.accessors[p.indices].count / 3;
          if (asset === suits) assert.ok(Number.isInteger(p.attributes._DRESS));
        }
        node.children.forEach((i) => visit(asset.nodes[i], path));
      }
      visit(
        asset.nodes.find((n) => n.name === key)!,
        "",
      );
      return { bones, triangles };
    }
    const full = rig(name),
      lite = rig(name + "Lite");
    assert.deepEqual(lite.bones, full.bones);
    assert.ok(lite.triangles < full.triangles * 0.59 && lite.triangles > 0);
    if (name === "Traveller")
      assert.ok(full.bones.includes("/HipL/KneeL/FootL"));
  }
});
