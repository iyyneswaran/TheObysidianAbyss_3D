import { Client, type Room } from "@colyseus/sdk";
import { spawn, type ChildProcess } from "node:child_process";
import { randomBytes } from "node:crypto";
import { once } from "node:events";
import assert from "node:assert/strict";
import { mkdtempSync, rmdirSync, unlinkSync, readdirSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import type { DescentView } from "../src/game";
import type { Personal } from "../src/legacy";
import { plates } from "../src/vault";

const folder = mkdtempSync(join(tmpdir(), "sanctuary-party-"));
const keys = Array.from({ length: 4 }, () => randomBytes(24).toString("hex"));
const views: DescentView[] = [],
  heroes: Personal[] = [],
  peers: Room[] = [];
const port = String(19700 + Math.floor(Math.random() * 200));
let processHandle: ChildProcess;
async function start() {
  const child = (processHandle = spawn(
    process.execPath,
    ["--import", "tsx", "server.ts"],
    {
      windowsHide: true,
      stdio: ["ignore", "pipe", "inherit"],
      env: {
        ...process.env,
        HOST: "127.0.0.1",
        PORT: port,
        ABYSS_SAVES: folder,
      },
    },
  ));
  await new Promise<void>((resolve, reject) => {
    const timeout = setTimeout(
      () => reject(Error("Server failed to start")),
      30000,
    );
    child.stdout.on("data", (data) => {
      if (String(data).includes("localhost:" + port)) {
        clearTimeout(timeout);
        resolve();
      }
    });
    child.once("exit", () => {
      clearTimeout(timeout);
      reject(Error("Test server exited"));
    });
  });
}
async function stop() {
  await Promise.all(peers.splice(0).map((r) => r.leave()));
  heroes.length = views.length = 0;
  if (processHandle?.exitCode === null && processHandle.signalCode === null) {
    const done = once(processHandle, "exit");
    processHandle.kill();
    await done;
  }
}
async function wait(check: () => boolean) {
  for (let i = 0; i < 185; i++) {
    if (check()) return;
    await new Promise((done) => setTimeout(done, 60));
  }
  throw Error(
    "State timeout " +
      JSON.stringify(
        views.map((v, i) => [
          v.world.zone,
          v.world.party[i].x,
          v.world.party[i].z,
        ]),
      ),
  );
}
async function connect() {
  const i = peers.length;
  const client = new Client("ws://127.0.0.1:" + port);
  const opts = {
    wizard: ["fire", "ice", "wind", "defense"][i],
    key: keys[i],
    start: "sanctuary",
  };
  const r = i
    ? await client.joinById(peers[0].roomId, opts)
    : await client.create("abyss", opts);
  peers.push(r);
  r.onMessage("world", (v: DescentView) => (views[i] = v));
  r.onMessage("personal", (h: Personal) => (heroes[i] = h));
  r.onMessage("notice", () => {});
  await wait(() => !!views[i] && !!heroes[i]);
  assert.ok(heroes[i].saved);
}
const move = (i: number, x: number, z: number) => {
  const p = views[i].world.party[i],
    dx = x - p.x,
    dz = z - p.z;
  const arrived = Math.hypot(dx, dz) < 0.62;
  peers[i].send("input", {
    run: true,
    skill: -1,
    forward: arrived ? 0 : 1,
    side: 0,
    yaw: Math.atan2(dx, -dz),
    pitch: 0,
    interact: false,
    jump: false,
    roll: false,
  });
  return arrived;
};
try {
  await start();
  for (let i = 0; i < 4; i++) await connect();
  await wait(() => views.every((v) => v.world.party.every((a) => !a.bot)));
  assert.ok(heroes.every((h) => h.profile.gold === 80));
  let lastSeed = 0;
  for (let i = 0; i < 2; i++) {
    await wait(() => move(0, 0, -479));
    peers[0].send("travel", "living");
    await wait(() => views.every((v) => v.world.zone === "living"));
    const seed = views[0].world.living!.seed;
    assert.notEqual(seed, lastSeed);
    lastSeed = seed;
    assert.ok(views.every((v) => v.world.living!.seed === seed));
    peers[0].send("travel", "sanctuary");
    await wait(() => views.every((v) => v.world.zone === "sanctuary"));
  }
  console.log("The courtyard rift launches fresh shared expeditions");
  await wait(() => move(0, 0, -487));
  peers[0].send("travel", "kingdom");
  await wait(() => views.every((v) => v.world.zone === "kingdom"));
  peers[0].send("travel", "sanctuary");
  await wait(() => views.every((v) => v.world.zone === "sanctuary"));
  console.log("The party crossed into Lethara and returned together");
  await wait(() => move(0, -1, -479));
  await wait(() => move(0, -11, -478));
  peers[0].send("gear", { op: "accept", id: "twilight" });
  await wait(() => !!heroes[0].profile.contracts.twilight);
  peers[0].send("gear", { op: "buy", id: "dawn" });
  await wait(() => heroes[0].profile.gold === 15);
  peers[0].send("gear", { op: "equip", id: "dawn" });
  await wait(() => views.every((v) => v.world.party[0].kit?.staff === "dawn"));
  assert.ok(
    heroes
      .slice(1)
      .every(
        (h) => h.profile.gold === 80 && !Object.hasOwn(h.profile.owned, "dawn"),
      ),
  );
  await wait(() => move(0, -9, -492));
  peers[0].send("travel", "vault");
  await wait(() => views.every((v) => v.world.zone === "vault"));
  assert.ok(heroes.every((h) => h.profile.xp === 0));
  await wait(() => {
    peers.forEach((_, i) => move(i, plates[i].x, plates[i].z));
    return heroes.every((h) => h.profile.xp === 35);
  });
  peers[0].send("travel", "sanctuary");
  await wait(() => views.every((v) => v.world.zone === "sanctuary"));
  assert.equal(heroes[0].profile.gold, 30);
  assert.ok(heroes.slice(1).every((h) => h.profile.gold === 95));
  // Complete a chapter by playing through it with four connected clients.
  await wait(() => move(0, 0, -479));
  await wait(() => move(0, 0, -492));
  peers[0].send("travel", "citadel");
  await wait(() => views.every((v) => v.world.zone === "citadel"));
  async function travel(x: number, z: number) {
    await wait(() => peers.map((_, i) => move(i, x, z)).every(Boolean));
  }
  async function battle(j: number) {
    await wait(() => {
      const w = views[0].world;
      if (j === 2 ? w.gate : w.seals[j]) return true;
      peers.forEach((peer, i) => {
        const p = w.party[i];
        const aim =
          j < 2
            ? { x: j ? 14 : -14, z: 14 }
            : w.foes.slice(0, 3).find((f) => f.hp);
        if (!aim) return;
        peer.send("input", {
          forward: 0,
          side: 0,
          run: false,
          jump: false,
          roll: false,
          interact: false,
          yaw: Math.atan2(aim.x - p.x, p.z - aim.z),
          pitch: 0,
          skill: !p.cool[4] ? 4 : !p.cool[1] ? 1 : 0,
        });
      });
      return false;
    });
  }
  for (const j of [0, 1]) {
    const x = j ? 13 : -13;
    await travel(x, 26);
    await travel(x, 18);
    await battle(j);
    for (const peer of peers) peer.send("learn", j ? 2 : 0);
    await travel(x, 26);
  }
  await travel(2, 26);
  await travel(2, -5);
  await battle(2);
  await wait(() =>
    heroes.every((h) => h.profile.clears.includes("Ashen Citadel")),
  );
  assert.equal(heroes[0].profile.contracts.twilight.done.length, 2);
  assert.ok(heroes.slice(1).every((h) => !h.profile.contracts.twilight));
  peers[0].send("travel", "sanctuary");
  await wait(() => views.every((v) => v.world.zone === "sanctuary"));
  await wait(() => move(0, 7.5, -466));
  peers[0].send("gear", { op: "craft", id: "pact" });
  await wait(() => Object.hasOwn(heroes[0].profile.owned, "pact"));
  peers[0].send("gear", { op: "equip", id: "pact" });
  await wait(() => views.every((v) => v.world.party[0].kit?.haste === 12));
  assert.ok(
    heroes.slice(1).every((h) => !Object.hasOwn(h.profile.owned, "pact")),
  );
  await wait(() => move(0, -1, -466));
  await wait(() => move(0, -1, -479));
  await wait(() => move(0, -11, -478));
  peers[0].send("gear", { op: "claim", id: "twilight" });
  await wait(() => heroes[0].profile.contracts.twilight.claimed);
  const before = heroes.map((h) => h.profile);
  await stop();
  await start();
  for (let i = 0; i < 4; i++) await connect();
  assert.deepEqual(
    heroes.map((h) => h.profile),
    before,
  );
  assert.equal(heroes[0].profile.equipment[0], "dawn");
  assert.equal(heroes[0].profile.equipment[2], "pact");
  assert.equal(heroes[0].profile.gold, 120);
  assert.equal(heroes[0].profile.xp, 225);
  console.log(
    "Four-player Citadel clear, individual quest, legendary Oath of Embers forge and persistence passed",
  );
  assert.ok(heroes.slice(1).every((h) => h.profile.equipment[0] === "ash"));
  console.log(
    "Four independent wizards, gear sync, group portal, shared XP, return and server restart passed",
  );
} finally {
  await stop();
  for (const name of readdirSync(folder))
    if (/^[a-f0-9]{64}\.wizard\.json(\.tmp)?$/.test(name))
      unlinkSync(join(folder, name));
  rmdirSync(folder);
}
