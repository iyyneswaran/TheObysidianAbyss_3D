import test from "node:test";
import assert from "node:assert/strict";
import { Descent, type CombatClass } from "../src/game";
import {
  mirrors,
  aligned,
  springs,
  lamps,
  lit,
  sealed,
  treasure,
} from "../src/depths";

const input = {
  forward: 0,
  side: 0,
  yaw: 0,
  pitch: 0,
  roll: false,
  jump: false,
  run: false,
  skill: -1,
  interact: true,
};
function group() {
  const g = new Descent(undefined, "depths");
  (["fire", "wind", "ice", "healer"] as CombatClass[]).forEach((role, i) =>
    g.join(i, role, role),
  );
  return g;
}
function mirrorHall(g: Descent) {
  const w = g.world;
  w.party.forEach((a, i) => Object.assign(a, mirrors[i]));
  for (let j = 0; j < 3; j++) {
    w.party.forEach((_, i) => g.input(i, input));
    g.step();
  }
  assert.ok(aligned(w.tide));
  assert.ok(!sealed(w.tide, 0, -290));
}
test("mirrors are personal, the four lanterns share a clock and require different bearers", () => {
  const g = group(),
    w = g.world,
    d = w.tide;
  const before = [...d.turns];
  Object.assign(w.party[0], mirrors[1]);
  g.input(0, input);
  g.step();
  assert.deepEqual(d.turns, before);
  assert.ok(sealed(d, 0, -290));
  d.turns.fill(0);
  w.party.slice(0, 3).forEach((a, i) => Object.assign(a, mirrors[i]));
  g.step();
  assert.ok(sealed(d, 0, -290));
  Object.assign(w.party[3], mirrors[3]);
  g.step();
  assert.ok(aligned(d));
  assert.ok(sealed(d, 0, -325));
  w.foes[0].hp = 0;
  g.step();
  w.party.forEach((p, i) => Object.assign(p, springs[i]));
  g.input(0, input);
  g.step();
  assert.ok(d.deadline > w.time);
  Object.assign(w.party[0], lamps[1]);
  g.step();
  assert.deepEqual(d.flames, [1, 0, 0, 0]);
  Object.assign(w.party[0], lamps[0]);
  g.step();
  assert.deepEqual(d.flames, [2, 0, 0, 0]);
  for (let i = 0; i < 282; i++) g.step();
  assert.deepEqual(d.flames, [0, 0, 0, 0]);
  assert.equal(d.deadline, 0);
  w.party.forEach((p, i) => {
    Object.assign(p, springs[i]);
    g.input(i, input);
  });
  g.step();
  w.party.slice(0, 3).forEach((p, i) => Object.assign(p, lamps[i]));
  g.step();
  assert.ok(sealed(d, 0, -366));
  Object.assign(w.party[3], lamps[3]);
  g.step();
  assert.ok(lit(d) && !sealed(d, 0, -366));
  assert.equal(d.deadline, 0);
});
test("a bot can finish a departed carrier's route and treasure cannot stack", () => {
  const g = group(),
    w = g.world,
    d = w.tide;
  mirrorHall(g);
  w.foes[0].hp = 0;
  g.step();
  for (let j = 0; j < 2; j++) {
    Object.assign(w.party[1], treasure[j]);
    for (let k = 0; k < 3; k++) {
      g.input(1, input);
      g.step();
    }
  }
  assert.ok(w.party.every((p) => p.max === 200));
  assert.deepEqual(d.taken, [true, true]);
  w.party.forEach((p, i) => {
    Object.assign(p, springs[i]);
    g.input(i, input);
  });
  g.step();
  g.leave(3);
  w.party.slice(0, 3).forEach((p, i) => Object.assign(p, lamps[i]));
  for (let j = 0; j < 180 && !lit(d); j++) g.step();
  assert.ok(lit(d));
  g.join(3, "wind", "Return");
  assert.equal(w.party[3].max, 200);
});
test("king survives the shield threshold and damage until both wards break", () => {
  const g = group(),
    w = g.world,
    d = w.tide;
  mirrorHall(g);
  w.foes[0].hp = 0;
  g.step();
  d.flames.fill(2);
  const king = w.foes[3];
  king.hp = 1;
  g.step();
  assert.ok(d.wards);
  const wards = w.foes.filter((f) => f.kind === "eye");
  assert.equal(wards.length, 2);
  const hp = king.hp;
  wards[0].hp = 0;
  Object.assign(w.party[0], { x: 0, z: -388 });
  g.input(0, { ...input, interact: false, skill: 4 });
  g.step();
  assert.equal(king.hp, hp);
  assert.ok(d.wards);
  wards[1].hp = 0;
  g.step();
  assert.equal(d.wards, false);
  king.hp = 0;
  g.step();
  assert.equal(w.result, "victory");
});
