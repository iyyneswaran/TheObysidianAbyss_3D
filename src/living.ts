import type { Expedition3D, Point } from "./game";

// World metres, Y up. The same seed produces the collision graph, mini-map and
// scenery. Only changes to a run (fractures, loot and encounters) go over the wire.
export const stride = 24,
  half = 7.5,
  lane = 2.6,
  origin = -550,
  startRoom = 2;
export const breach = { x: 0, z: -23 };
export const fissure = {
  x: 0,
  z: -479,
  name: "Living Abyss",
  kind: "living",
  color: 0xcf81ff,
  icon: "rift",
} as const;
export const curses = [
  { name: "Starfall", hint: "Dodge falling stars", tone: 0x93adff },
  { name: "Blood tide", hint: "Sprint drains twice as fast", tone: 0xff536a },
  { name: "Hollow moon", hint: "Mana returns at half speed", tone: 0x8edaff },
  { name: "Ash rain", hint: "Leave the fiery ground", tone: 0xff913d },
];
export const hunts = ["Veyra, the Glass Comet", "Thorn, the Bell Hunter"];
export const anchors = ["Amber seal", "Azure seal"];
export const finalName = "Iscar, the Riftkeeper";
export type Crossing = Point & {
  a: number;
  b: number;
  horizontal: boolean;
  fragile: number;
  secret: number;
};
type Chest = Point & {
  type: "loot" | "snare" | "mimic" | "secret";
  room: number;
};
export type Living = {
  seed: number;
  campaign: boolean;
  // A positive time is a deadline. -1 is a permanent break or opened chest.
  bridges: number[];
  walls: number[];
  chests: number[];
  nextPulse: number;
};
export const center = (n: number) => ({
  x: ((n % 5) - 2) * stride,
  z: origin - Math.floor(n / 5) * stride,
});
export const cell = (p: Point) =>
  Math.round((origin - p.z) / stride) * 5 + Math.round(p.x / stride) + 2;
export const gap = (a: Point, b: Point) => Math.hypot(a.x - b.x, a.z - b.z);
export function sequence(seed: number) {
  let s = seed >>> 0;
  return () => {
    s = (Math.imul(s, 1664525) + 1013904223) >>> 0;
    return s / 4294967296;
  };
}
const cache = new Map<number, ReturnType<typeof generate>>();
export function plan(seed: number) {
  let map = cache.get(seed);
  if (!map) {
    map = generate(seed);
    if (cache.size >= 48) cache.delete(cache.keys().next().value!);
    cache.set(seed, map);
  }
  return map;
}
function generate(seed: number) {
  const rand = sequence(seed ^ 0x873ab75),
    pick = (n: number) => Math.floor(rand() * n);
  function shuffle<T>(values: T[]) {
    for (let i = values.length - 1; i > 0; i--) {
      const j = pick(i + 1);
      [values[i], values[j]] = [values[j], values[i]];
    }
    return values;
  }
  const secret = [5 * pick(4), 4 + 5 * pick(4)];
  const rooms = Array.from({ length: 20 }, (_, i) => i).filter(
    (n) => n % 5 !== 0 && n % 5 !== 4,
  );
  for (const n of shuffle(
    [0, 4, 5, 9, 10, 14, 15, 19].filter((n) => !secret.includes(n)),
  ).slice(0, 3 + pick(3)))
    rooms.push(n);
  const links: Crossing[] = [],
    sides: [number, number][] = [];
  const connect = (a: number, b: number, fragile = -1, secret = -1) => {
    const p = center(a),
      q = center(b);
    links.push({
      x: (p.x + q.x) / 2,
      z: (p.z + q.z) / 2,
      horizontal: p.z === q.z,
      a,
      b,
      fragile,
      secret,
    });
  };
  // Reserve the north shortcut, then build a permanent spanning tree.
  for (const a of rooms)
    for (const b of [a + 1, a + 5]) {
      if (
        !rooms.includes(b) ||
        gap(center(a), center(b)) !== stride ||
        (a === startRoom && b === 7)
      )
        continue;
      sides.push([a, b]);
    }
  const groups = Array.from({ length: 20 }, (_, i) => i);
  const extras: [number, number][] = [];
  for (const [a, b] of shuffle(sides)) {
    if (groups[a] === groups[b]) {
      extras.push([a, b]);
      continue;
    }
    const prev = groups[b];
    for (let i = 0; i < 20; i++) if (groups[i] === prev) groups[i] = groups[a];
    connect(a, b);
  }
  connect(startRoom, 7, 0);
  const count = Math.min(1 + pick(2), extras.length);
  extras.slice(0, count).forEach(([a, b], i) => connect(a, b, i + 1));
  for (const [a, b] of extras.slice(count, count + pick(3))) connect(a, b);
  const walls = secret.map((n, i) => {
    const a = n + (i ? -1 : 1);
    connect(a, n, -1, i);
    const p = center(a);
    return { x: p.x + (i ? half : -half), z: p.z, room: n };
  });
  const finish = shuffle(rooms.filter((n) => n >= 15))[0];
  const keys = [-1, 1].map(
    (s) =>
      shuffle(
        rooms.filter((n) => n !== finish && n > 4 && s * center(n).x > 0),
      )[0],
  );
  const pool = shuffle(
    rooms.filter(
      (n) => n !== startRoom && n !== finish && !keys.includes(n) && n !== 7,
    ),
  );
  const types = shuffle<Chest["type"]>(["snare", "mimic", "loot", "loot"]);
  const chests: Chest[] = [7, ...pool.slice(0, 3), ...secret].map((n, i) => {
    const p = center(n);
    return {
      room: n,
      x: p.x + (rand() < 0.5 ? -1 : 1) * (1.6 + rand() * 1.6),
      z: p.z + rand() * 3 - 1.5,
      type: types[i] ?? "secret",
    };
  });
  const patrol = shuffle(
    rooms.filter((n) => n !== startRoom && n !== finish && n !== 7),
  );
  return {
    rooms,
    links,
    secret,
    walls,
    keys,
    finish,
    chests,
    patrol,
    guards: pool
      .slice(3, 8)
      .map((room) => ({
        room,
        kind: (["seeker", "wisp", "guard"] as const)[pick(3)],
      })),
    hunt: rand() < 0.25 ? pick(2) : -1,
    curse: pick(curses.length),
    bridges: count + 1,
  };
}
export function begin(seed: number, campaign: boolean): Living {
  const m = plan(seed);
  return {
    seed,
    campaign,
    bridges: Array(m.bridges).fill(0),
    walls: [100, 100],
    chests: m.chests.map(() => 0),
    nextPulse: 10,
  };
}
export function accessible(l: Living, e: Crossing) {
  return (
    (e.fragile < 0 || l.bridges[e.fragile] !== -1) &&
    (e.secret < 0 || !l.walls[e.secret])
  );
}
export function onSpan(e: Crossing, x: number, z: number, margin = 0) {
  const dx = Math.abs(x - e.x),
    dz = Math.abs(z - e.z);
  return (
    (e.horizontal ? dx : dz) <= stride * 0.5 - half + margin &&
    (e.horizontal ? dz : dx) <= lane - margin
  );
}
// Recast bakes a superset of the possible room modules once. The live graph
// chooses the next open portal before Detour steers through the current room.
export function modularFloor(x: number, z: number) {
  const dx = Math.abs(x - Math.round(x / stride) * stride);
  const dz = Math.abs(z - origin - Math.round((z - origin) / stride) * stride);
  return (
    (dx <= half && dz <= half && Math.hypot(dx - 5.6, dz - 5.6) > 0.77) ||
    Math.min(dx, dz) <= lane
  );
}
export function passable(l: Living, x: number, z: number, margin = 0.33) {
  const m = plan(l.seed);
  const col = Math.round(x / stride) + 2,
    row = Math.round((origin - z) / stride);
  if (col < 0 || col >= 5 || row < 0 || row >= 4) return false;
  const id = row * 5 + col,
    p = center(id),
    dx = Math.abs(x - p.x),
    dz = Math.abs(z - p.z);
  if (dx <= half - margin && dz <= half - margin) {
    if (Math.hypot(dx - 5.6, dz - 5.6) < 0.52 + margin) return false;
    const k = m.secret.indexOf(id);
    return k < 0 ? m.rooms.includes(id) : !l.walls[k];
  }
  return m.links.some((e) => accessible(l, e) && onSpan(e, x, z, margin));
}
export function sight(l: Living, a: Point, b: Point) {
  const n = Math.ceil(gap(a, b) / 0.55);
  for (let i = 1; i < n; i++)
    if (
      !passable(l, a.x + ((b.x - a.x) * i) / n, a.z + ((b.z - a.z) * i) / n, 0)
    )
      return false;
  return true;
}
export function cracked(l: Living, p: Point) {
  return plan(l.seed).walls.findIndex(
    (w, i) =>
      l.walls[i] > 0 &&
      Math.abs(w.x - p.x) < 0.73 &&
      Math.abs(w.z - p.z) < lane + 0.2,
  );
}
export function path(l: Living, a: number, b: number) {
  if (a === b) return [a];
  const links = plan(l.seed).links;
  const prev = new Map([[a, -1]]),
    queue = [a];
  for (const n of queue) {
    for (const e of links) {
      const next = e.a === n ? e.b : e.b === n ? e.a : -1;
      if (next < 0 || prev.has(next) || !accessible(l, e)) continue;
      prev.set(next, n);
      if (next === b) {
        const order: number[] = [];
        for (let k = b; k >= 0; k = prev.get(k)!) order.unshift(k);
        return order;
      }
      queue.push(next);
    }
  }
  return [];
}
export function nextHop(l: Living, a: Point, b: Point) {
  if (sight(l, a, b)) return b;
  const route = path(l, cell(a), cell(b));
  if (!route.length) return a;
  return center(route[1] ?? route[0]);
}
export function riftHint(w: Expedition3D, slot: number) {
  const l = w.living!,
    m = plan(l.seed),
    p = w.party[slot];
  if (
    l.bridges.some(
      (d) =>
        d > 0 &&
        m.links.some(
          (e) => e.fragile >= 0 && l.bridges[e.fragile] === d && gap(e, p) < 8,
        ),
    )
  )
    return "Bridge breaking · Run to the far side!";
  if (m.chests.some((c, i) => l.chests[i] > w.time && gap(p, c) < 5))
    return "Trapped chest · Dodge the blast!";
  if (m.chests.some((c, i) => !l.chests[i] && gap(p, c) < 3))
    return "G · Open chest";
  if (m.walls.some((v, i) => l.walls[i] && gap(v, p) < 7))
    return "Cracked wall · Break it with spells";
  if (gap(p, center(m.finish)) < 4 && !w.foes[2].hp)
    return slot === w.leader || w.leader === undefined
      ? l.campaign
        ? "G · Continue to the Starvault"
        : "G · Escape the Living Abyss"
      : "Waiting for the leader at the exit";
  if (w.cueUntil > w.time) return w.cue;
  return !w.engaged ? "Tab · Map   /   Hunt both seal guardians" : "";
}
