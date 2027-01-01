import assert from "node:assert/strict";
import { Client, type Room } from "@colyseus/sdk";
import type { DescentView } from "../src/game";
import { at, stages, gap, entry } from "../src/kingdom";
const url = (process.env.URL || "http://127.0.0.1:5192").replace(/^http/, "ws");
const rooms: Room[] = [],
  views: DescentView[] = [];
const frames = new Set<number>(),
  phases = new Set<number>();
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));
const base = {
  forward: 0,
  side: 0,
  yaw: 0,
  pitch: 0,
  roll: false,
  jump: false,
  run: true,
  skill: -1,
  interact: false,
};
try {
  for (const wizard of ["fire", "ice", "healer", "lightning"]) {
    const c = new Client(url),
      i = rooms.length;
    const room = i
      ? await c.joinById(rooms[0].roomId, { wizard })
      : await c.create("abyss", { wizard, start: "kingdom" });
    rooms.push(room);
    room.onMessage("world", (v: DescentView) => (views[i] = v));
    room.onMessage("personal", () => {});
  }
  await sleep(500);
  assert.equal(views.length, 4);
  assert.ok(views.every((v) => v.world.kingdom?.waiting));
  rooms[2].send("input", { ...base, interact: true });
  await sleep(220);
  assert.ok(views.every((v) => v.world.kingdom?.waiting));
  rooms[0].send("reel");
  for (const r of rooms) for (const n of [0, 2, 1, 3]) r.send("learn", n);
  await sleep(380);
  assert.ok(
    views.every((v) => !v.world.kingdom?.waiting && v.world.cinematic > 0),
  );
  for (let i = 0; i < 2350; i++) {
    const w = views[0].world,
      k = w.kingdom!;
    if (w.result) break;
    if (w.cinematic) {
      if (!frames.has(k.scene))
        console.log("Scene", k.scene, "time", w.time.toFixed(1));
      frames.add(k.scene);
      if (views.every((v) => v.world.kingdom!.scene === k.scene))
        rooms[0].send("input", { ...base, interact: true });
    } else {
      if (k.act === 3 && k.active) phases.add(k.flight);
      rooms.forEach((room, j) => {
        const a = w.party[j],
          f = w.foes[k.act];
        const enemy =
          w.foes.slice(4).find((b) => b.hp && gap(a, b) < 8) ??
          (k.active ? f : null);
        const dest = enemy ?? at((j - 1.5) * 1.1, stages[k.act]);
        const d = gap(a, dest);
        const turn = k.gaze > 0;
        const skill =
          a.hp < a.max - 33 && !a.cool[3] && a.mana >= 18
            ? 3
            : !enemy
              ? -1
              : !a.cool[4] && a.mana >= 32
                ? 4
                : d < 6 && !a.cool[1] && a.mana >= 16
                  ? 1
                  : 0;
        room.send("input", {
          ...base,
          skill,
          yaw: turn ? Math.PI : Math.atan2(dest.x - a.x, a.z - dest.z),
          pitch: enemy ? Math.atan2(enemy.y - a.y, d + 3) : 0,
          forward: !turn && (!enemy || d > 11) ? 1 : 0,
          jump: w.marks.some(
            (m) => m.delay > 0 && m.delay < 0.32 && gap(m, a) < m.radius,
          ),
        });
      });
    }
    await sleep(50);
  }
  await sleep(180);
  assert.ok(
    views.every((v) => v.world.result === "victory"),
    JSON.stringify(views[0].world.party.map((p) => [p.hp, p.x, entry - p.z])),
  );
  assert.deepEqual([...frames], [0, 1, 2, 3, 4, 6]);
  assert.deepEqual([...phases], [0, 1, 2]);
  console.log(
    "Four players finished all encounters. All six sequences and three flight stages replicated.",
  );
} finally {
  await Promise.all(rooms.map((r) => r.leave()));
}
