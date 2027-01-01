import { test } from "node:test";
import assert from "node:assert/strict";
import { Descent, type DescentInput } from "../src/game";
import {
  at,
  stages,
  ground,
  trees,
  cloisters,
  braziers,
  solid,
  play,
  watched,
  open,
  shrines,
  gap,
  threshold,
  entry,
} from "../src/kingdom";
import { navigation } from "../src/nav";
import { award, novice, milestones, station } from "../src/legacy";

function setup(j = 0) {
  const g = new Descent(undefined, "kingdom");
  g.join(0, "fire", "Ash");
  const w = g.world,
    p = w.party[0],
    k = w.kingdom!,
    f = w.foes[j];
  const tick = (patch: Partial<DescentInput> = {}) => {
    g.input(0, {
      forward: 0,
      side: 0,
      run: false,
      roll: false,
      interact: false,
      skill: -1,
      yaw: 0,
      pitch: 0,
      jump: false,
      ...patch,
    });
    g.step();
  };
  function advance(n: number) {
    for (let i = 0; i < n; i++) tick();
  }
  assert.equal(k.waiting, true);
  const duration = w.cinematic;
  advance(5);
  assert.equal(w.cinematic, duration);
  tick({ interact: true });
  if (j > 0) for (let i = 0; i < j; i++) w.foes[i].hp = 0;
  k.act = j;
  Object.assign(p, at(0, stages[j] - 13));
  tick();
  assert.equal(k.scene, j + 1);
  tick({ interact: true });
  assert.ok(k.active);
  p.ward = 0;
  return { g, w, k, f, p, tick, advance };
}

test("new Kingdom cover blocks walkers and only intercepts spells below its height", () => {
  for (const p of [...trees, ...cloisters, ...braziers]) {
    assert.equal(ground(p.x, p.z), false);
    assert.equal(solid(p.x, p.z, 0.6), true);
  }
  const brazier = braziers[0];
  assert.ok(ground(brazier.x, brazier.z, 2.4));
  const { w, tick } = setup();
  const pillar = cloisters[0];
  w.bolts.push({
    id: 7001,
    owner: 0,
    x: pillar.x,
    z: pillar.z + 1.43,
    y: 5.06,
    vx: 0,
    vy: 0,
    vz: -12,
    power: 10,
    life: 1,
    element: "ice",
  });
  tick();
  assert.ok(!w.bolts.some((b) => b.id === 7001));
  const impacts = () => w.effects.filter((e) => e.kind === "impact");
  assert.equal(impacts().length, 1);
  assert.ok(Math.abs(impacts()[0].height! - 1.46) < 0.02);
  tick();
  assert.equal(impacts().length, 1);
});

test("the Executioner hears sprinting and casts, loses a quiet player and investigates the last noise", () => {
  const { f, p, k, tick, advance } = setup();
  const start = { ...f };
  tick({ forward: 1 });
  assert.equal(k.hunt, null);
  tick({ run: true, forward: 1 });
  assert.ok(k.hunt);
  const pos = { x: p.x, z: p.z };
  tick({ side: 1 });
  assert.deepEqual(k.hunt, pos);
  advance(35);
  assert.equal(k.hunt, null);
  assert.ok(gap(start, f) > 3);
  const last = { ...f };
  advance(8);
  assert.equal(gap(last, f), 0);
  tick({ skill: 0 });
  assert.ok(k.hunt);
});
test("the Queen checks the gaze direction, pillars and each player's facing on detonation", () => {
  const { g, w, k, p, f, tick } = setup(1);
  g.join(1, "ice", "Frost");
  const q = w.party[1];
  Object.assign(q, { x: p.x + 1, z: p.z, ward: 0, yaw: Math.PI });
  k.angle = Math.PI;
  k.gaze = w.time + 0.04;
  assert.ok(watched(w, p));
  assert.ok(!watched(w, q));
  assert.ok(!watched(w, { ...p, x: 10, z: f.z + 10, yaw: -Math.PI * 0.25 }));
  tick();
  assert.equal(p.hp, p.max - 52);
  assert.equal(q.hp, q.max);
  assert.equal(k.gaze, 0);
});
test("the Archmage locks a spell and echoes the stolen element, including Blink and Aegis", () => {
  for (const i of [0, 1, 2, 3, 4]) {
    const { w, k, p, f, tick, advance } = setup(2);
    k.next = 0;
    f.hp -= 120;
    const before = { ...f };
    tick({ skill: i });
    assert.equal(k.copy, i);
    assert.equal(k.victim, 0);
    assert.ok(p.cool[i] > 4);
    advance(43);
    assert.equal(k.copy, -1);
    if (i === 0 || i === 4)
      assert.ok(w.bolts.some((b) => b.owner === -1 && b.element === "fire"));
    if (i === 1 || i === 4)
      assert.ok(w.marks.some((m) => m.element === "fire"));
    if (i === 2) assert.ok(gap(f, before) > 3);
    if (i === 3) assert.ok(f.hp > before.hp);
  }
});
test("dragon ascends, descends, and the recovered names select different final scenes and rewards", () => {
  for (const found of [false, true]) {
    const { k, w, f, tick, advance } = setup(3);
    f.hp = 1500;
    tick();
    assert.equal(k.flight, 1);
    advance(10);
    assert.ok(f.y > 7);
    const pos = { ...f };
    advance(21);
    assert.ok(gap(f, pos) > 1);
    f.hp = 650;
    tick();
    assert.equal(k.flight, 2);
    advance(10);
    assert.ok(f.y < 6);
    k.memories.fill(found);
    f.hp = 0;
    tick();
    assert.equal(k.scene, found ? 5 : 6);
    assert.equal(w.result, "");
    advance(401);
    assert.equal(w.result, "victory");
    const events = milestones(w);
    assert.ok(events.includes("wyrm"));
    assert.equal(events.includes("boat"), found);
    const prof = novice();
    award(prof, events);
    assert.ok(prof.xp > 600);
    assert.equal(prof.wins, 0);
  }
});
test("all bridges lock at each gate, memories can only be gathered once and survive a co-op slot handoff", async () => {
  const { w, p, g, k, tick } = setup();
  assert.equal(station(threshold)?.kind, "kingdom");
  const route = await navigation();
  for (let j = 0; j < 3; j++) {
    const d = [64, 120, 176][j];
    for (const x of [-14, 0, 14]) {
      assert.ok(ground(x, entry - d));
      assert.ok(!open(k, x, entry - d));
    }
    const pt = shrines[j];
    assert.ok(ground(pt.x, pt.z));
    const next = route(at(0, stages[j] - 5), pt);
    assert.ok(ground(next.x, next.z));
    Object.assign(p, pt);
    p.hp = 44;
    tick({ interact: true });
    assert.equal(p.hp, 84);
    tick({ interact: true });
    assert.equal(p.hp, 84);
    assert.ok(k.memories[j]);
    w.foes[j].hp = 0;
    k.active = true;
    tick();
    assert.equal(k.act, j + 1);
    assert.ok(open(k, 0, entry - d));
  }
  g.leave(0);
  g.join(0, "ice", "River");
  assert.deepEqual(k.memories, [true, true, true]);
});
test("walk, battle and finish all four districts with normal inputs and three companions", async () => {
  const g = new Descent(await navigation(), "kingdom");
  g.join(0, "fire", "Ash");
  const w = g.world,
    p = w.party[0],
    k = w.kingdom!;
  g.learn(0, 0);
  g.learn(0, 2);
  g.learn(0, 1);
  g.learn(0, 3);
  const films = new Set<number>(),
    phases = new Set<number>();
  for (let n = 0; n < 5200 && !w.result; n++) {
    if (w.cinematic) films.add(k.scene);
    if (k.active && k.act === 3) phases.add(k.flight);
    const f = w.foes[k.act],
      d = gap(f, p);
    const enemy =
      w.foes.slice(4).find((a) => a.hp && gap(a, p) < 8) ??
      (k.active ? f : null);
    const aim = enemy ?? at(0, stages[k.act]);
    const heal = p.hp < p.max - 32 && !p.cool[3] && p.mana >= 18;
    const skill = heal
      ? 3
      : !enemy
        ? -1
        : !p.cool[4] && p.mana >= 32
          ? 4
          : !p.cool[1] && p.mana >= 16 && gap(aim, p) < 6
            ? 1
            : 0;
    const yaw = k.gaze ? Math.PI : Math.atan2(aim.x - p.x, p.z - aim.z);
    g.input(0, {
      forward: !enemy || (!k.gaze && enemy === f && d > 11) ? 1 : 0,
      side: 0,
      skill,
      yaw,
      pitch: enemy ? Math.atan2(enemy.y - p.y, gap(aim, p) + 3) : 0,
      run: true,
      roll: false,
      interact: !!w.cinematic,
      jump: w.marks.some(
        (m) => gap(m, p) < m.radius && m.delay > 0 && m.delay < 0.31,
      ),
    });
    g.step();
  }
  assert.equal(
    w.result,
    "victory",
    JSON.stringify({
      act: k.act,
      player: [p.x, p.z, p.hp],
      boss: w.foes[k.act].hp,
      step: w.time,
    }),
  );
  assert.deepEqual([...films], [0, 1, 2, 3, 4, 6]);
  assert.deepEqual([...phases], [0, 1, 2]);
});
