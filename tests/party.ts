import { Client, type Room } from "@colyseus/sdk";
import assert from "node:assert/strict";
import { mirrors, aligned, springs, lamps, lit } from "../src/depths";
import { plates } from "../src/vault";
import type { DescentView } from "../src/game";
const server = process.env.URL ?? "http://127.0.0.1:5192";
const client = () => new Client(server.replace(/^http/, "ws"));
const rooms: Room[] = [],
  views: DescentView[] = [];
async function until(test: () => boolean) {
  for (let i = 0; i < 180; i++) {
    if (test()) return;
    await new Promise((r) => setTimeout(r, 50));
  }
  throw Error("Timed out waiting for room state");
}
async function join(wizard: string, start = "citadel") {
  const id = rooms.length;
  const c = client();
  const room = id
    ? await c.joinById(rooms[0].roomId, { wizard })
    : await c.create("abyss", { wizard, start });
  rooms.push(room);
  room.onMessage("world", (v: DescentView) => (views[id] = v));
  await until(() => !!views[id]);
  console.log(wizard, views[id].code, "slot", views[id].slot);
}
try {
  for (const w of ["fire", "ice", "earth", "healer"]) await join(w);
  await until(() => views.every((v) => v.world.party.every((a) => !a.bot)));
  assert.equal(new Set(views.map((v) => v.slot)).size, 4);
  await assert.rejects(client().joinById(rooms[0].roomId, { wizard: "wind" }));
  const move = {
    forward: 1,
    side: 0,
    run: false,
    skill: 2,
    roll: false,
    interact: false,
    yaw: 0,
    pitch: 0,
    jump: false,
  };
  rooms[0].send("input", move);
  await until(() => views.every((v) => v.world.party[0].z < 23));
  await rooms.pop()!.leave();
  await until(() => views[0].world.party[3].bot);
  await join("wind");
  await until(() => views[0].world.party[3].wizard === "wind");
  console.log(
    "Four players, fifth seat refusal, shared Blink, AI takeover and rejoin passed",
  );
  await Promise.all(rooms.splice(0).map((c) => c.leave()));
  views.length = 0;
  for (const w of ["fire", "earth", "ice", "healer"]) await join(w, "vault");
  await until(() =>
    views.every(
      (v) => v.world.zone === "vault" && v.world.party.every((a) => !a.bot),
    ),
  );
  await until(() => {
    if (views.every((v) => v.world.vault.charge === 1)) return true;
    rooms.forEach((room, i) => {
      const a = views[i].world.party[i],
        p = plates[i];
      const dx = p.x - a.x,
        dz = p.z - a.z;
      room.send("input", {
        ...move,
        skill: -1,
        yaw: Math.atan2(dx, -dz),
        forward: Math.hypot(dx, dz) > 0.47 ? 1 : 0,
      });
    });
    return false;
  });
  assert.ok(views.every((v) => v.world.party.every((a) => a.points === 4)));
  console.log(
    "Four connected players held the circles and unlocked the Meridian together",
  );
  await Promise.all(rooms.splice(0).map((c) => c.leave()));
  views.length = 0;
  for (const name of ["fire", "lightning", "ice", "wind"])
    await join(name, "depths");
  await until(() =>
    views.every(
      (v) => v.world.zone === "depths" && v.world.party.every((p) => !p.bot),
    ),
  );
  await until(() => {
    if (views.every((v) => aligned(v.world.tide))) return true;
    rooms.forEach((r, i) => {
      const p = views[i].world.party[i],
        to = mirrors[i],
        x = to.x - p.x,
        z = to.z - p.z;
      const near = Math.hypot(x, z) < 1.6;
      r.send("input", {
        ...move,
        run: true,
        skill: -1,
        forward: near ? 0 : 1,
        interact: near,
        yaw: Math.atan2(x, -z),
      });
    });
    return false;
  });
  console.log("All four clients aimed their own mirrors and unlocked the nave");
  for (const r of rooms) for (const n of [0, 1, 2, 3]) r.send("learn", n);
  const together = async (z: number, x = (i: number) => i * 1.4 - 2.1) => {
    await until(() => {
      let ready = true;
      rooms.forEach((room, i) => {
        const p = views[i].world.party[i],
          dx = x(i) - p.x,
          dz = z - p.z;
        const walking = Math.hypot(dx, dz) > 0.74;
        if (walking) ready = false;
        room.send("input", {
          ...move,
          run: true,
          forward: walking ? 1 : 0,
          yaw: Math.atan2(dx, -dz),
          skill: -1,
        });
      });
      return ready;
    });
  };
  await together(-283);
  await together(-305);
  await until(() => {
    if (views.every((v) => v.world.tide.widow)) return true;
    rooms.forEach((r, i) => {
      const w = views[i].world,
        p = w.party[i],
        f = w.foes[0];
      const skill = !p.cool[4] ? 4 : !p.cool[3] ? 3 : !p.cool[1] ? 1 : 0;
      r.send("input", {
        ...move,
        forward: 0,
        yaw: Math.atan2(f.x - p.x, p.z - f.z),
        skill,
      });
    });
    return false;
  });
  await together(-332);
  await together(-334, (i) => springs[i].x);
  await until(() => {
    rooms.forEach((r) =>
      r.send("input", { ...move, skill: -1, forward: 0, interact: true }),
    );
    return views.every((v) => v.world.tide.flames.every((f) => f === 1));
  });
  await together(-338);
  await together(-352);
  await together(-356, (i) => lamps[i].x);
  await until(() =>
    views.every((v) => lit(v.world.tide) && !v.world.tide.deadline),
  );
  console.log(
    "Four clients defeated Mora and completed the timed lantern crossing",
  );
  await Promise.all(rooms.splice(0).map((c) => c.leave()));
  views.length = 0;
  for (const w of ["fire", "earth", "ice", "healer"]) await join(w, "living");
  await until(
    () =>
      views.length === 4 &&
      views.every((v) => v.world.living && v.world.party.every((p) => !p.bot)),
  );
  const seed = views[0].world.living!.seed;
  assert.ok(views.every((v) => v.world.living!.seed === seed));
  await until(() => {
    if (views.every((v) => v.world.living!.bridges[0] > 0)) return true;
    rooms[0].send("input", { ...move, skill: -1, run: true });
    return false;
  });
  rooms[0].send("input", { ...move, skill: -1, forward: 0 });
  const deadline = views[0].world.living!.bridges[0];
  assert.ok(views.every((v) => v.world.living!.bridges[0] === deadline));
  await until(() => views.every((v) => v.world.living!.bridges[0] === -1));
  assert.ok(
    views.every((v) => v.world.party[0].hp === v.world.party[0].max - 35),
  );
  await rooms.pop()!.leave();
  views.pop();
  await until(() => views[0].world.party[3].bot);
  await join("wind");
  assert.equal(views[3].world.living?.seed, seed);
  assert.equal(views[3].world.living?.bridges[0], -1);
  console.log(
    "Four clients share a Living Abyss seed, timed bridge loss, damage and late-join state",
  );
} finally {
  await Promise.all(rooms.map((c) => c.leave()));
}
