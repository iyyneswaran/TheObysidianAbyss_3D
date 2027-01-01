import test from "node:test";
import assert from "node:assert/strict";
import { Descent, type DescentInput } from "../src/game";
import {
  begin,
  center,
  cell,
  plan,
  path,
  passable,
  breach,
  startRoom,
  sight,
  gap,
  origin,
  fissure,
} from "../src/living";
import { award, novice, milestones, station } from "../src/legacy";
import { navigation } from "../src/nav";

function setup(seed = 1234, campaign = false) {
  const game = new Descent(undefined, campaign ? false : "living", seed);
  game.join(0, "fire", "Ash");
  const w = game.world,
    p = w.party[0];
  function tick(input: Partial<DescentInput> = {}) {
    game.input(0, {
      forward: 0,
      side: 0,
      run: false,
      skill: -1,
      roll: false,
      jump: false,
      interact: false,
      yaw: 0,
      pitch: 0,
      ...input,
    });
    game.step();
  }
  return { game, w, p, tick, m: plan(seed) };
}
function matching(test: (m: ReturnType<typeof plan>) => boolean) {
  for (let s = 1; s < 200; s++) if (test(plan(s))) return s;
  throw Error("no matching expedition");
}
test("1,000 seeds retain routes after all bridges collapse, walls hide exactly two rooms", () => {
  const layouts = new Set<string>(),
    curses = new Set<number>(),
    hunts = new Set<number>();
  let rare = 0;
  const sample = structuredClone(plan(1));
  for (let s = 1; s <= 1000; s++) {
    const m = plan(s),
      l = begin(s, false);
    assert.equal(m.chests.filter((c) => c.type === "mimic").length, 1);
    assert.equal(m.chests.filter((c) => c.type === "snare").length, 1);
    assert.ok(m.keys.every((n) => n !== m.finish && n !== startRoom));
    assert.ok(m.keys[0] !== m.keys[1]);
    layouts.add(
      m.links
        .map((e) => e.a + ":" + e.b)
        .sort()
        .join(),
    );
    if (m.hunt >= 0) rare++;
    curses.add(m.curse);
    hunts.add(m.hunt);
    for (const n of m.secret) assert.deepEqual(path(l, 2, n), []);
    for (const e of m.links) {
      assert.equal(passable(l, e.x, e.z), e.secret === -1);
      if (e.secret < 0) assert.ok(sight(l, center(e.a), center(e.b)));
    }
    l.bridges.fill(-1);
    for (const n of m.rooms) assert.ok(path(l, 2, n).length);
    for (const e of m.links)
      if (e.fragile >= 0) assert.ok(!passable(l, e.x, e.z));
    l.walls.fill(0);
    for (const c of m.chests) {
      assert.ok(path(l, startRoom, c.room).length);
      assert.ok(passable(l, c.x, c.z));
    }
  }
  assert.deepEqual(sample, plan(1));
  assert.ok(layouts.size > 975);
  assert.equal(curses.size, 4);
  assert.equal(hunts.size, 3);
  assert.ok(rare > 195 && rare < 300);
});
test("a locked wall stops blink, spell damage breaks it and hidden loot goes into permanent rewards", () => {
  const { w, p, tick, m } = setup();
  const wall = m.walls[0],
    l = w.living!;
  Object.assign(p, { x: wall.x + 2.3, z: wall.z });
  const aim = { yaw: -Math.PI / 2 };
  tick({ ...aim, skill: 2 });
  assert.ok(p.x > wall.x);
  tick({ ...aim, skill: 1 });
  assert.equal(l.walls[0], 30);
  tick({ ...aim, skill: 0 });
  for (let i = 0; i < 3; i++) tick();
  assert.equal(l.walls[0], 0);
  assert.ok(passable(l, wall.x, wall.z));
  assert.ok(w.effects.some((e) => e.kind === "fracture"));
  const c = m.chests[4];
  Object.assign(p, { x: c.x, z: c.z });
  tick({ interact: true });
  assert.equal(l.chests[4], -1);
  tick({ interact: true });
  assert.deepEqual(milestones(w), ["cache4"]);
  const prof = novice(),
    gold = prof.gold;
  award(prof, milestones(w));
  assert.equal(prof.gold, gold + 45);
  assert.equal(prof.wins, 0);
});
test("traps detonate once, a mimic can bite and must die before awarding its cache", () => {
  for (const type of ["snare", "mimic"]) {
    const { w, p, tick, m } = setup(),
      l = w.living!;
    const j = m.chests.findIndex((c) => c.type === type),
      c = m.chests[j];
    Object.assign(p, { x: c.x, z: c.z + 1.2, ward: 0 });
    tick({ interact: true });
    tick({ interact: true });
    assert.ok(!milestones(w).includes("cache" + j));
    if (type === "snare") {
      assert.ok(l.chests[j] > 0);
      for (let k = 0; k < 36; k++) tick();
      assert.equal(p.hp, p.max - 32);
    } else {
      const foes = w.foes.filter((f) => f.aspect === "mimic");
      assert.equal(foes.length, 1);
      for (let k = 0; k < 30; k++) tick();
      assert.ok(p.hp < p.max);
      tick({ skill: 4 });
      tick({ skill: 1 });
      assert.equal(foes[0].hp, 0);
    }
    assert.equal(l.chests[j], -1);
    assert.ok(milestones(w).includes("cache" + j));
  }
});
test("bridge collapse rescues grounded and downed party members, re-routes companion AI", async () => {
  const game = new Descent(await navigation(), "living", 41);
  game.join(0, "fire", "Ash");
  const w = game.world,
    l = w.living!,
    p = w.party[0],
    bot = w.party[1],
    down = w.party[2];
  const e = plan(41).links.find((e) => e.fragile === 0)!;
  for (const a of [p, down])
    Object.assign(a, { x: e.x, z: e.z + 0.2, ward: 0 });
  down.hp = 0;
  w.engaged = true;
  game.step();
  assert.ok(l.bridges[0] > w.time);
  for (let i = 0; i < 82; i++) game.step();
  assert.equal(l.bridges[0], -1);
  assert.equal(p.hp, p.max - 35);
  assert.equal(down.hp, 0);
  assert.ok(passable(l, down.x, down.z));
  assert.equal(cell(p), 2);
  assert.ok(!passable(l, e.x, e.z));
  Object.assign(p, center(7));
  for (const f of w.foes) f.hp = 0;
  p.ward = 999;
  for (let i = 0; i < 1200 && gap(p, bot) > 4; i++) game.step();
  assert.ok(gap(p, bot) < 4, JSON.stringify({ p, bot }));
});

test("all curses change play and both rare lords patrol when the party is out of sight", () => {
  for (const curse of [0, 1, 2, 3]) {
    const { w, p, tick } = setup(matching((m) => m.curse === curse));
    p.mana = 40;
    w.living!.nextPulse = 0;
    tick({ forward: 1, run: true });
    assert.ok(Math.abs(p.mana - (curse === 2 ? 40.15 : 40.3)) < 0.001);
    assert.ok(Math.abs(p.stamina - (curse === 1 ? 98.3 : 99.15)) < 0.001);
    assert.equal(w.marks.length, curse === 0 ? 1 : curse === 3 ? 3 : 0);
  }
  for (const hunt of [0, 1]) {
    const { w, tick } = setup(matching((m) => m.hunt === hunt));
    const boss = w.foes.find((f) => f.aspect === "pilgrim")!,
      start = { ...boss };
    tick({ forward: 1 });
    for (let n = 0; n < 20; n++) tick();
    assert.ok(gap(start, boss) > 1);
    boss.hp = 0;
    assert.ok(milestones(w).includes("hunt"));
  }
});
test("a solo wizard and companions can finish an expedition with movement and spell inputs alone", async () => {
  const seed = matching((m) => m.curse === 1 && m.hunt === -1);
  const game = new Descent(await navigation(), "living", seed);
  game.join(0, "fire", "Ash");
  const w = game.world,
    l = w.living!,
    p = w.party[0],
    m = plan(seed);
  function play(
    goal: { x: number; z: number },
    forward: number,
    skill = -1,
    interact = false,
  ) {
    game.input(0, {
      forward,
      side: 0,
      skill,
      run: true,
      yaw: Math.atan2(goal.x - p.x, p.z - goal.z),
      roll: false,
      jump: false,
      interact,
      pitch: 0,
    });
    game.step();
    if (p.points) game.learn(0, p.talents.length ? 2 : 0);
  }
  let n = startRoom;
  for (const goal of [...m.keys, m.finish]) {
    for (const next of path(l, n, goal).slice(1)) {
      const to = center(next);
      for (let i = 0; i < 500 && gap(p, to) > 0.6; i++) {
        const target = w.foes
          .filter(
            (f) =>
              f.hp &&
              gap(f, p) < 7 &&
              sight(l, p, f) &&
              (f.aspect !== "riftkeeper" || (!w.foes[0].hp && !w.foes[1].hp)),
          )
          .sort((a, b) => gap(p, a) - gap(p, b))[0];
        const heal = p.hp < 124 && !p.cool[3] && p.mana >= 18;
        if (target)
          play(
            target,
            0,
            heal
              ? 3
              : !p.cool[4] && p.mana >= 32
                ? 4
                : !p.cool[1] && p.mana >= 16
                  ? 1
                  : 0,
          );
        else play(to, 1, heal ? 3 : -1);
      }
      assert.ok(
        gap(p, to) < 0.61,
        JSON.stringify({ next, goal, hp: p.hp, x: p.x, z: p.z }),
      );
      n = next;
    }
  }
  assert.equal(w.foes[2].hp, 0);
  assert.deepEqual(p.talents, [0, 2]);
  play(p, 0, -1, true);
  assert.equal(w.result, "victory");
});

test("the sealed Keeper cannot be damaged until both guardians fall, standalone exit grants no campaign clear", () => {
  const { w, p, tick, m } = setup();
  assert.deepEqual(milestones(w), []);
  Object.assign(p, center(m.finish));
  tick({ skill: 4 });
  tick({ interact: true });
  assert.equal(w.foes[2].hp, w.foes[2].max);
  assert.equal(w.result, "");
  w.foes[0].hp = w.foes[1].hp = 0;
  tick({ skill: 1 });
  assert.ok(w.foes[2].hp < w.foes[2].max);
  w.foes[2].hp = 0;
  tick({ interact: true });
  assert.equal(w.result, "victory");
  assert.deepEqual(milestones(w), ["sealA", "sealB", "riftCore"]);
});
test("optional rift returns campaign players and preserves the Shadow Overlord and talents", () => {
  const { w, p, tick, m } = setup(17, true);
  assert.equal(station(fissure)?.kind, "living");
  const boss = w.foes[3];
  Object.assign(p, breach);
  p.talents = [1];
  tick({ interact: true });
  assert.equal(w.zone, "citadel");
  w.gate = true;
  tick({ interact: true });
  assert.equal(w.zone, "living");
  assert.equal(w.living?.campaign, true);
  assert.equal(p.z, origin + 3);
  w.foes[0].hp = w.foes[1].hp = w.foes[2].hp = 0;
  Object.assign(p, center(m.finish));
  tick({ interact: true });
  assert.equal(w.zone, "vault");
  assert.equal(w.living, undefined);
  assert.equal(w.foes[3], boss);
  assert.equal(boss.hp, boss.max);
  assert.deepEqual(p.talents, [1]);
});
