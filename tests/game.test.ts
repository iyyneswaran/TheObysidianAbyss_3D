import { test } from "node:test";
import assert from "node:assert/strict";
import { Descent, distance, orders, type DescentInput } from "../src/game";
import { navigation } from "../src/nav";
import * as T from "three";
import { debris } from "../src/debris";
const neutral: DescentInput = {
  forward: 0,
  side: 0,
  skill: -1,
  yaw: 0,
  pitch: 0,
  jump: false,
  run: false,
  interact: false,
  roll: false,
};
function start() {
  const g = new Descent();
  g.join(0, "fire", "Sol");
  return g;
}
function play(g: Descent, values: Partial<DescentInput> = {}, frames = 1) {
  for (let i = 0; i < frames; i++) {
    g.input(0, { ...neutral, ...values });
    g.step();
  }
}
test("stamina, dodge immunity, sprint, blink and walls", () => {
  const g = start(),
    p = g.world.party[0];
  g.world.marks.push({ delay: 0.02, owner: -1, x: p.x, z: p.z, radius: 3 });
  play(g, { roll: true });
  assert.equal(p.hp, p.max);
  assert.equal(p.stamina, 72);
  play(g, {}, 10);
  const z = p.z;
  play(g, { skill: 2 });
  assert.ok(p.z < z - 4);
  play(g, { side: 1, run: true }, 90);
  assert.ok(p.x < 18.5 && p.stamina < 75);
});
test("each order can cast, cooldowns are enforced, talents have prerequisites", () => {
  for (const id of Object.keys(orders) as (keyof typeof orders)[]) {
    const g = start(),
      p = g.world.party[0];
    g.join(0, id, "Hero");
    play(g, { skill: 1 }, 2);
    assert.ok(p.mana > 84 && p.mana < 85);
    assert.equal(g.world.effects[0].color, id);
    p.points = 2;
    g.learn(0, 2);
    assert.equal(p.points, 2);
    g.learn(0, 0);
    g.learn(0, 2);
    assert.deepEqual(p.talents, [0, 2]);
    assert.equal(p.points, 0);
  }
});
test("elemental reaction, revival and last player defeat", () => {
  const g = start(),
    w = g.world;
  g.join(1, "ice", "Snow");
  const f = w.foes[0];
  f.z = 26;
  g.input(1, { ...neutral, skill: 1 });
  play(g, { skill: 1 });
  assert.ok(w.effects.some((e) => e.kind === "Steam burst"));
  w.party[1].hp = 0;
  w.party[1].x = 0;
  w.party[1].z = 27;
  play(g, { interact: true });
  assert.ok(w.party[1].hp > 0);
  w.party[1].hp = w.party[0].hp = 0;
  g.step();
  assert.equal(w.result, "defeat");
});
test("shattering both seals awards points and opens only after bridge clear", () => {
  const g = start(),
    w = g.world,
    p = w.party[0];
  for (const s of [1, -1]) {
    p.x = s * 14;
    p.z = 18;
    play(g, { skill: 1 });
    play(g, { skill: 0 }, 26);
    play(g, {}, 59);
  }
  assert.deepEqual(w.seals, [1, 1]);
  assert.equal(p.points, 2);
  assert.equal(w.gate, false);
  for (const f of w.foes.slice(0, 3)) f.hp = 0;
  g.step();
  assert.ok(w.gate);
  assert.equal(p.points, 3);
});
test("camera sequence, second boss phase, and descent after Overlord", () => {
  const g = start(),
    w = g.world,
    p = w.party[0];
  w.gate = true;
  w.zone = "throne";
  p.x = 0;
  p.z = -38;
  p.y = 3.6;
  play(g, { forward: 1 });
  assert.ok(w.cinematic > 0);
  play(g, {}, 55);
  w.foes[3].hp = 850;
  play(g, { skill: 4 });
  assert.equal(w.phase, 2);
  play(g, { skill: 0 }, 320);
  assert.equal(w.result, "");
  assert.equal(w.zone, "depths");
});
test("Recast routes between the side courtyard and bridge", async () => {
  const route = await navigation(),
    a = { x: 14, z: 12 },
    b = { x: 0, z: -28 };
  const p = route(a, b);
  assert.ok(p.x < a.x && p.z > 6 && distance(p, b) < distance(a, b));
});
test("Jolt shards settle, expire and clean up", async () => {
  const scene = new T.Scene(),
    d = await debris(scene);
  d.burst({ x: 0, z: 14 });
  for (let i = 0; i < 185; i++) d.step(1 / 60);
  assert.ok(
    scene.children.length === 18 &&
      scene.children.every((c) => c.position.y > 0 && c.position.y < 0.6),
  );
  for (let i = 0; i < 156; i++) d.step(1 / 60);
  assert.equal(scene.children.length, 0);
  d.dispose();
});
