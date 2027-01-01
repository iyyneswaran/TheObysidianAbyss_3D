import { test } from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, writeFileSync, unlinkSync, rmdirSync } from "node:fs";
import { join } from "node:path";
import { tmpdir } from "node:os";
import { SaveStore } from "../saves";
import { award, loadout, manage, novice, station, garden } from "../src/legacy";
import {
  contract,
  craft,
  Fellowship,
  fellowshipSet,
  quests,
  recipes,
  status,
  trials,
} from "../src/guild";
import { navigation } from "../src/nav";
import { distance } from "../src/game";

test("quest acceptance, completion, ownership and one-time redemption are per wizard", () => {
  const p = novice();
  assert.equal(contract(p, "accept", "__proto__", "forge"), undefined);
  assert.equal(craft(p, "hearth", "shop"), undefined);
  for (const q of quests) {
    assert.equal(contract(p, "accept", q.id, undefined), undefined);
    assert.ok(contract(p, "accept", q.id, q.npc));
    assert.equal(contract(p, "accept", q.id, q.npc), undefined);
    assert.equal(contract(p, "claim", q.id, q.npc), undefined);
    assert.equal(status(p, q), "Active");
    if (q.steps.includes("craft")) assert.ok(craft(p, "hearth", "forge"));
    else for (const step of q.steps) award(p, [step]);
    assert.equal(status(p, q), "Return");
    assert.equal(contract(p, "claim", q.id, "other"), undefined);
    const before = p.xp;
    assert.ok(contract(p, "claim", q.id, q.npc));
    assert.equal(p.xp, before + q.xp);
    const old = structuredClone(p);
    assert.equal(contract(p, "claim", q.id, q.npc), undefined);
    assert.equal(contract(p, "accept", q.id, q.npc), undefined);
    assert.deepEqual(p, old);
  }
  assert.deepEqual(novice().contracts, {});
  const late = novice();
  craft(late, "hearth", "forge");
  contract(late, "accept", "apprentice", "forge");
  assert.ok(contract(late, "claim", "apprentice", "forge"));
});
test("shared chapter credit needs at least two of the same wizards for every objective", () => {
  const f = new Fellowship();
  f.record(["dawn"], ["A", "B"]);
  f.record(["duskSeal"], ["A", "C"]);
  assert.equal(f.record(["bridge"], ["A", "B", "C"]).size, 0);
  assert.equal(f.record(["crown"], ["A", "B"]).size, 0);
  assert.equal(
    new Fellowship().record(["dawn", "duskSeal", "bridge"], ["A"]).size,
    0,
  );
  const gather = new Fellowship();
  gather.record(["accord"], ["A", "B", "C"]);
  gather.record(["bells"], ["A", "B"]);
  assert.deepEqual(
    Array.from(gather.record(["dusk"], ["A", "B", "C", "D"]).keys()),
    ["A", "B"],
  );
  assert.equal(new Fellowship().record(["dusk"], ["A", "B"]).size, 0);
});
test("crafting uses exact materials, requires a blueprint, and grants two- and four-piece bonuses", () => {
  const p = novice();
  assert.equal(craft(p, "covenant", "forge"), undefined);
  assert.equal(craft(p, "flare", "forge"), undefined);
  assert.ok(craft(p, "hearth", "forge"));
  assert.deepEqual(p.materials, [0, 0, 0]);
  p.materials = [40, 40, 40];
  assert.equal(craft(p, "hearth", "forge"), undefined);
  assert.equal(craft(p, "pact", "forge"), undefined);
  assert.equal(craft(p, "constructor", "forge"), undefined);
  assert.deepEqual(p.materials, [40, 40, 40]);
  const f = new Fellowship();
  for (const trial of trials) {
    const events = [...trial.steps];
    const earned = f.record(events, ["A", "B"]);
    award(p, events, earned.get("A"));
    if (p.clears.length < 3)
      assert.equal(craft(p, "covenant", "forge"), undefined);
  }
  for (const r of recipes.filter((r) => r.id !== "hearth")) {
    const before = [...p.materials];
    assert.ok(craft(p, r.id, "forge"));
    assert.deepEqual(
      p.materials,
      before.map((v, i) => v - r.cost[i]),
    );
    assert.equal(craft(p, r.id, "forge"), undefined);
    if (r.trial) {
      assert.ok(manage(p, { op: "equip", id: r.id }, false, false));
      if (fellowshipSet(p) === 2) assert.equal(loadout(p).mana, 16);
    }
  }
  const kit = loadout(p);
  assert.equal(kit.mana, 32);
  assert.equal(kit.life, 66 + (kit.level - 1) * 4);
  assert.equal(kit.power, 27 + (kit.level - 1) * 2);
  assert.equal(kit.haste, 12);
  manage(p, { op: "equip", id: "pact" }, false, false);
  assert.equal(loadout(p).power, kit.power - 10);
});
test("older saves receive one starter pouch and retain existing progress after spending it", () => {
  const folder = mkdtempSync(join(tmpdir(), "guild-save-")),
    store = new SaveStore(folder),
    id = "ab".repeat(32);
  const file = join(folder, id + ".wizard.json");
  try {
    const { contracts, materials, clears, ...old } = novice();
    old.xp = 780;
    old.owned.ash = 3;
    writeFileSync(file, JSON.stringify({ version: 1, character: old }));
    const p = store.read(id);
    assert.deepEqual(p, { ...old, contracts, materials, clears });
    contract(p, "accept", "apprentice", "forge");
    craft(p, "hearth", "forge");
    store.save(id, p);
    assert.deepEqual(store.read(id), p);
    assert.deepEqual(store.read(id).materials, [0, 0, 0]);
  } finally {
    unlinkSync(file);
    rmdirSync(folder);
  }
});
test("the anvil blocks walking and companions can path around it", async () => {
  assert.equal(station({ x: 7.5, z: -466 })?.kind, "forge");
  assert.ok(!garden(9, -469));
  const route = await navigation(),
    end = { x: 9, z: -473 };
  let p = { x: 9, z: -465 };
  for (let j = 0; j < 120 && distance(p, end) > 0.55; j++) {
    const step = route(p, end),
      len = distance(step, p);
    p = {
      x: p.x + ((step.x - p.x) / len) * 0.12,
      z: p.z + ((step.z - p.z) / len) * 0.12,
    };
    assert.ok(garden(p.x, p.z));
  }
  assert.ok(distance(p, end) < 0.6);
});
