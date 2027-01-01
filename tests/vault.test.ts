import { test } from "node:test";
import assert from "node:assert/strict";
import { Descent, type CombatClass } from "../src/game";
import { bells, plates, exit, coffers, locked, vaultClear } from "../src/vault";

const neutral = {
  forward: 0,
  side: 0,
  run: false,
  jump: false,
  roll: false,
  interact: false,
  yaw: 0,
  pitch: 0,
  skill: -1,
};
function four() {
  const g = new Descent(undefined, true);
  (["fire", "ice", "wind", "earth"] as CombatClass[]).forEach((name, i) =>
    g.join(i, name, name),
  );
  return g;
}
function wait(g: Descent, count: number) {
  for (let i = 0; i < count; i++) g.step();
}
function interact(g: Descent, i: number) {
  g.input(i, { ...neutral, interact: true });
  g.step();
}

test("each player must stay on their own sigil for the full count", () => {
  const g = four(),
    w = g.world;
  assert.ok(locked(w.vault, 0, -145));
  assert.ok(!vaultClear(15, -151));
  w.party.forEach((p, i) => Object.assign(p, plates[i === 3 ? 2 : i]));
  wait(g, 48);
  assert.equal(w.vault.charge, 0);
  Object.assign(w.party[3], plates[3]);
  wait(g, 21);
  assert.ok(w.vault.charge > 0.4);
  w.party[1].z += 3;
  g.step();
  assert.equal(w.vault.charge, 0);
  Object.assign(w.party[1], plates[1]);
  wait(g, 40);
  assert.equal(w.vault.charge, 1);
  assert.equal(locked(w.vault, 0, -145), false);
  assert.equal(locked(w.vault, 0, -171), true);
  assert.ok(w.party.every((p) => p.points === 4));
});
test("both wing orders, distinct voices, optional loot and group portal", () => {
  for (const first of ["forge", "oracle"]) {
    const g = four(),
      w = g.world,
      v = w.vault;
    v.charge = 1;
    for (const f of w.foes)
      if (!["forge", "oracle", "overlord"].includes(f.kind)) f.hp = 0;
    w.foes.find((a) => a.kind === first)!.hp = 0;
    g.step();
    assert.ok(locked(v, 0, -171));
    w.foes.find(
      (a) => a.kind === (first === "forge" ? "oracle" : "forge"),
    )!.hp = 0;
    g.step();
    assert.equal(locked(v, 0, -171), false);
    assert.equal(v.sequence[0], first === "forge" ? 2 : 1);
    Object.assign(w.party[3], coffers[1]);
    interact(g, 3);
    interact(g, 3);
    assert.ok(w.party.every((a) => a.max === 190));
    assert.deepEqual(v.loot, [false, true]);
    w.party.forEach((p, i) => Object.assign(p, bells[i]));
    interact(g, 0);
    assert.equal(v.played, 0);
    interact(g, v.sequence[0]);
    interact(g, v.sequence[0]);
    assert.equal(v.played, 1);
    for (const i of v.sequence.slice(1)) interact(g, i);
    assert.equal(v.played, 4);
    assert.equal(locked(v, 0, -201), false);
    Object.assign(w.party[2], exit);
    interact(g, 2);
    assert.equal(w.zone, "throne");
    assert.ok(w.party.every((a) => a.z < -33 && a.z > -40));
    g.step();
    assert.equal(w.phase, 1);
  }
});
test("leaving a puzzle hands the chime to AI and rejoining preserves the lock", () => {
  const g = four(),
    w = g.world;
  w.vault.charge = 1;
  w.vault.keys = [true, true];
  w.foes.forEach((f) => {
    if (f.kind !== "overlord") f.hp = 0;
  });
  w.party.forEach((p, i) => Object.assign(p, bells[i]));
  g.leave(2);
  wait(g, 30);
  assert.equal(w.vault.played, 1);
  g.join(2, "defense", "Returned");
  assert.equal(w.party[2].bot, false);
  interact(g, 0);
  wait(g, 20);
  assert.equal(w.vault.played, 2);
});
test("blink stops at a sealed arch, including the final portal", () => {
  const g = four(),
    w = g.world,
    p = w.party[0];
  Object.assign(p, { x: 0, z: -143 });
  g.input(0, { ...neutral, skill: 2 });
  g.step();
  assert.ok(p.z > -145);
  Object.assign(p, exit);
  interact(g, 0);
  assert.equal(w.zone, "vault");
});
