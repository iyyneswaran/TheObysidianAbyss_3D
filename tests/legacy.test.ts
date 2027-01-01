import { test } from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, rmSync, rmdirSync } from "node:fs";
import { join } from "node:path";
import { tmpdir } from "node:os";
import { identity, SaveStore } from "../saves";
import {
  award,
  manage,
  loadout,
  milestones,
  novice,
  progress,
  garden,
  station,
} from "../src/legacy";
import { Descent, distance } from "../src/game";
import { navigation } from "../src/nav";

test("equipment, currency and discipline survive reopening the save store and stay isolated by wizard", () => {
  const temp = mkdtempSync(join(tmpdir(), "abyss-wizard-"));
  const key = "af".repeat(24),
    fire = identity(key, "fire")!;
  assert.ok(fire && !identity("not-a-key", "fire"));
  const db = new SaveStore(temp);
  const p = db.read(fire);
  assert.equal(manage(p, { op: "buy", id: "dawn" }, false, false), undefined);
  assert.equal(manage(p, { op: "buy", id: "crown" }, true, false), undefined);
  assert.equal(
    manage(p, { op: "equip", id: "__proto__" }, true, false),
    undefined,
  );
  assert.equal(manage(p, { op: "path", id: "0" }, false, true), undefined);
  assert.ok(manage(p, { op: "buy", id: "dawn" }, true, false));
  assert.equal(p.gold, 15);
  assert.ok(!manage(p, { op: "buy", id: "dawn" }, true, false));
  assert.ok(!manage(p, { op: "upgrade", id: "dawn" }, true, false));
  award(p, ["dawn", "duskSeal", "bridge", "echo", "crown"]);
  assert.ok(p.wins === 1 && progress(p.xp).level > 1);
  assert.ok(manage(p, { op: "path", id: "1" }, false, true));
  assert.ok(manage(p, { op: "equip", id: "crown" }, false, false));
  for (let i = 0; i < 3; i++)
    assert.ok(manage(p, { op: "upgrade", id: "ash" }, true, false));
  assert.ok(!manage(p, { op: "upgrade", id: "ash" }, true, false));
  assert.equal(p.equipment[0], "crown");
  assert.ok(loadout(p).life >= 43);
  db.save(fire, p);
  const reopened = new SaveStore(temp);
  try {
    assert.deepEqual(reopened.read(fire), p);
    assert.deepEqual(reopened.read(identity(key, "ice")!), novice());
    assert.deepEqual(
      reopened.read(identity("ba".repeat(24), "fire")!),
      novice(),
    );
  } finally {
    rmSync(join(temp, fire + ".wizard.json"));
    rmdirSync(temp);
  }
});
test("no skipped or repeated milestone gives free rewards, duplicate loot yields gold", () => {
  const g = new Descent(undefined, "depths"),
    w = g.world;
  const seen = new Set(milestones(w)),
    fresh = () => milestones(w).filter((k) => !seen.has(k));
  assert.deepEqual(fresh(), []);
  w.tide.focused = true;
  assert.deepEqual(fresh(), ["mirrors"]);
  seen.add("mirrors");
  assert.deepEqual(fresh(), []);
  const p = novice();
  award(p, ["echo"]);
  const original = p.gold;
  award(p, ["echo"]);
  assert.equal(p.gold - original, 90);
  assert.equal(progress(1e7).level, 12);
});
test("garden routes avoid the stalls, practice casts grant no XP and swapping robes cannot heal an injury", async () => {
  const route = await navigation();
  const g = new Descent(route, "sanctuary"),
    w = g.world;
  g.join(0, "fire", "Ash");
  const p = w.party[0];
  g.equip(0, loadout(novice()));
  assert.equal(p.max, 168);
  p.hp = 70;
  g.equip(0);
  g.equip(0, loadout(novice()));
  assert.equal(p.hp, 70);
  p.hp = 165;
  for (let j = 0; j < 10; j++) {
    g.equip(0);
    g.equip(0, loadout(novice()));
  }
  assert.ok(Math.abs(p.hp - 165) < 0.00001);
  p.hp = 0;
  g.equip(0);
  g.equip(0, loadout(novice()));
  assert.equal(p.hp, 0);
  p.hp = p.max;
  assert.equal(station({ x: 11, z: -478 })?.kind, "archive");
  assert.ok(!garden(14, -478));
  const a = { x: -15, z: -471 },
    b = { x: -15, z: -485 },
    step = route(a, b);
  assert.ok(
    step.x > -14 &&
      distance(step, b) < distance(a, b) &&
      garden(step.x, step.z),
  );
  Object.assign(p, { x: -6, z: -467 });
  g.input(0, {
    forward: 0,
    side: 0,
    run: false,
    interact: false,
    jump: false,
    roll: false,
    skill: 4,
    yaw: -Math.PI / 2,
    pitch: 0,
  });
  g.step();
  assert.match(w.cue, /damage/);
  for (let i = 0; i < 450; i++) g.step();
  assert.ok(w.party.every((a) => garden(a.x, a.z)));
  assert.equal(w.foes[0].hp, w.foes[0].max);
  assert.deepEqual(milestones(w), []);
  g.leave(0);
  assert.equal(p.kit, undefined);
});
