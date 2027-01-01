import type {
  CombatClass,
  Expedition3D,
  Explorer,
  Guardian,
  Point,
  Walker,
} from "./game";

export const threshold = {
  x: 0,
  z: -487,
  kind: "kingdom",
  name: "Forgotten Kingdom",
  icon: "swords",
  color: 0x6bf3d5,
} as const;
export const names = [
  "The Blind Executioner",
  "The Thousand-Eyed Queen",
  "The Fallen Archmage",
  "The Abyssal Dragon",
];
export const provinces = [
  "Gallows End",
  "The Palace of Witnesses",
  "The Ashen Lyceum",
  "The Heart of Lethara",
];
export const stages = [42, 98, 154, 216],
  gates = [64, 120, 176],
  entry = -680;
export const at = (x: number, d: number) => ({ x, z: entry - d });
export const shrines = [at(-14, 32), at(15, 89), at(-14, 144)];
export const guide = at(-2.3, 9);
export const houses = [
  at(-15, 6),
  at(15, 7),
  at(15, 25),
  at(-16, 48),
  at(16, 51),
  at(-16, 84),
  at(15, 107.5),
  at(-17, 162),
  at(17, 148),
  at(-17, 201),
];
export const piers = stages.flatMap((d) =>
  [-1, 1].flatMap((s) =>
    [-1, 1].map((t) => at(s * (d === 216 ? 17 : 7), d + t * 7)),
  ),
);
// The renderer, party navigation and spell tracing share the same footprints.
export const cloisters = [-1, 1].flatMap((s) =>
  [0, 1, 2, 3].map((j) => at(s * 9.24, 1 + j * 5.52)),
);
export const braziers = [-1, 1].flatMap((s) => [
  ...[6.25, 16.5, 24].map((d, j) => at(s * (j ? 6.72 : 5.81), d)),
  ...stages.flatMap((d) => [-12, 11.6].map((off) => at(s * 5.62, d - off))),
]);
export const trees = [
  ...houses
    .filter((_, i) => !(i % 2))
    .map((p) => ({ x: p.x * 0.746, z: p.z - 2.4 })),
  ...[-1, 1].flatMap((s) =>
    [0, 1, 3].map((i) => at(s * (i === 3 ? 18 : 11.05), stages[i] - s * 2.3)),
  ),
];
const props = [
  ...piers.map((p) => ({ ...p, r: 1.36, h: 8 })),
  ...cloisters.map((p) => ({ ...p, r: 1.22, h: 7 })),
  ...braziers.map((p) => ({ ...p, r: 0.64, h: 1.55 })),
  ...trees.map((p) => ({ ...p, r: 0.61, h: 5 })),
];
const bins = new Map<number, typeof props>();
for (const p of props) {
  for (let j = Math.floor((p.z - 2) / 8); j <= Math.floor((p.z + 2) / 8); j++) {
    if (!bins.has(j)) bins.set(j, []);
    bins.get(j)!.push(p);
  }
}
export function solid(x: number, z: number, height = 0) {
  if (houses.some((p) => Math.abs(x - p.x) < 3.62 && Math.abs(z - p.z) < 3.82))
    return true;
  if (
    Math.abs(z - entry + 162) < 1.1 &&
    Math.abs(x) > 3.18 &&
    Math.abs(x) < 13.36
  )
    return true;
  return !!bins
    .get(Math.floor(z / 8))
    ?.some((p) => height < p.h && (x - p.x) ** 2 + (z - p.z) ** 2 < p.r * p.r);
}
export const districts = [
  [-6, 56, 20],
  [76, 112, 20],
  [132, 168, 20],
  [188, 242, 24],
];
export const spans = [
  [56, 76],
  [112, 132],
  [168, 188],
];
export const gap = (p: Point, q: Point) => Math.hypot(p.x - q.x, p.z - q.z);
export const causeway = (x: number) =>
  Math.abs(x) < 4.1 || Math.abs(Math.abs(x) - 14) < 2.2;
export function ground(x: number, z: number, height = 0) {
  const d = entry - z;
  if (
    !districts.some(
      ([lo, hi, r]) => d >= lo && d <= hi && Math.abs(x) < r - 0.45,
    ) &&
    !(spans.some(([lo, hi]) => d >= lo && d <= hi) && causeway(x))
  )
    return false;
  return !solid(x, z, height);
}
export function open(k: Realm, x: number, z: number, height = 0) {
  return (
    ground(x, z, height) && (!(k.act < 3) || entry - z < gates[k.act] - 0.5)
  );
}
export function clearRay(a: Point, b: Point) {
  const n = Math.ceil(gap(a, b) / 0.49);
  for (let i = 1; i < n; i++)
    if (!ground(a.x + ((b.x - a.x) * i) / n, a.z + ((b.z - a.z) * i) / n, 1.58))
      return false;
  return true;
}
export type Realm = {
  act: number;
  scene: number;
  waiting: boolean;
  active: boolean;
  memories: boolean[];
  hunt: Point | null;
  noiseUntil: number;
  gaze: number;
  angle: number;
  copy: number;
  victim: number;
  drain: number;
  echo: CombatClass;
  beat: number;
  flight: number;
  next: number;
};
export const scripts = [
  [
    [
      "The Forgotten Kingdom",
      "No one remembers the road to Lethara. The river still does.",
    ],
    [
      "Ilya  ·  Keeper of the ferry",
      "I ferried the last boat out. When I came back, every cradle was singing.",
    ],
    [
      "Ilya",
      "Three names are missing from my book. Find their lanterns, and I can take them home.",
    ],
  ],
  [
    ["Gallows End", "The bells were cut down. He still hears the ropes swing."],
    [
      "The Blind Executioner",
      "One footfall is a confession. One spell is a sentence.",
    ],
  ],
  [
    [
      "The Palace of Witnesses",
      "The condemned gave their eyes to the crown. Their last sight was the river rising.",
    ],
    [
      "The Thousand-Eyed Queen",
      "Look at me. Tell me which of us you came to save.",
    ],
  ],
  [
    [
      "The Ashen Lyceum",
      "Beneath the Queen’s veil you found a letter in your own hand. It was dated tomorrow.",
    ],
    [
      "The Fallen Archmage",
      "I borrowed your fire to burn the plague away. I did not know the city could dream.",
    ],
  ],
  [
    [
      "The Heart of Lethara",
      "The spell took wing. For nine hundred years, the fever has circled its bed.",
    ],
    [
      "Ilya",
      "That voice inside the beast… it’s my daughter. Bring her back to me.",
    ],
  ],
  [
    [
      "The last crossing",
      "The fever breaks. Three small lights drift to the ferry.",
    ],
    ["Ilya", "Mara. Oren. Little Linn. You remembered all three."],
    ["Linn", "Mama, the oars are too heavy. Will you sing us home?"],
    [
      "Lethara  ·  Dawn",
      "For the first time in nine hundred years the river runs toward the sea.",
    ],
  ],
  [
    [
      "The last crossing",
      "The dragon falls. A ferry leaves its mooring in the dark.",
    ],
    [
      "Ilya",
      "Some of the names are still missing. I’ll make another crossing.",
    ],
    [
      "Lethara  ·  Vigil",
      "A lantern burns in an upstairs window. Somebody is waiting for you.",
    ],
  ],
];
export const beatLength = 4.8;
export function newRealm(): Realm {
  return {
    act: 0,
    scene: 0,
    waiting: true,
    active: false,
    memories: [false, false, false],
    hunt: null,
    noiseUntil: 0,
    gaze: 0,
    angle: Math.PI,
    copy: -1,
    victim: -1,
    drain: 0,
    echo: "fire",
    beat: 0,
    flight: 0,
    next: 0,
  };
}
export function play(w: Expedition3D, scene: number) {
  const k = w.kingdom!;
  k.scene = scene;
  w.cinematic = scripts[scene].length * beatLength;
  w.marks = [];
  w.bolts = [];
  w.effects = [];
  w.cueUntil = 0;
  for (const p of w.party) {
    p.moving = false;
    p.roll = 0;
    p.y = 3.6;
    p.vy = 0;
  }
}
export function movie(w: Expedition3D, skip: boolean) {
  const k = w.kingdom!;
  if (k.waiting && !skip) return;
  k.waiting = false;
  w.cinematic = skip ? 0 : Math.max(0, w.cinematic - 0.05);
  if (w.cinematic) return;
  if (k.scene >= 5) {
    w.result = "victory";
    return;
  }
  if (k.scene > 0) {
    k.active = true;
    k.next = w.time + 2.1;
    const boss = w.foes[k.act];
    const humans = w.party.filter((p) => !p.bot).length;
    boss.hp = boss.max = Math.round(
      boss.max * (1 + Math.max(0, humans - 1) * 0.35),
    );
  }
  k.scene = -1;
}
export function remember(w: Expedition3D, p: Explorer) {
  const k = w.kingdom!;
  const i = shrines.findIndex((s, i) => !k.memories[i] && gap(p, s) < 3);
  if (i >= 0) {
    k.memories[i] = true;
    w.cue = [
      "Mara  ·  “I left my shoes so Linn could follow.”",
      "Oren  ·  “The Queen looked away. I saw her weep.”",
      "Linn  ·  “I’m inside its heart. I can hear Mama.”",
    ][i];
    w.cueUntil = w.time + 5.5;
    for (const a of w.party) if (a.hp) a.hp = Math.min(a.max, a.hp + 40);
    return i;
  }
  return -1;
}
export function hear(w: Expedition3D, p: Explorer, loud: boolean) {
  const k = w.kingdom!;
  if (!k.active || k.act !== 0) return;
  const d = gap(p, w.foes[0]);
  if (d > (loud ? 36 : p.speed > 5.5 ? 22 : 8)) return;
  k.hunt = { x: p.x, z: p.z };
  k.noiseUntil = w.time + (loud ? 3.2 : 1.64);
}
export function steal(w: Expedition3D, i: number, spell: number) {
  const k = w.kingdom!;
  if (
    !k.active ||
    k.act !== 2 ||
    k.copy !== -1 ||
    w.time < k.next ||
    gap(w.party[i], w.foes[2]) > 23
  )
    return;
  k.copy = spell;
  k.victim = i;
  k.echo = w.party[i].wizard;
  k.drain = w.time + 2.1;
  w.party[i].cool[spell] += 4;
  w.party[i].mana = Math.max(0, w.party[i].mana - 8);
  w.foes[2].cast = 0.85;
  w.cue =
    w.party[i].name +
    " lost " +
    ["Arcane bolt", "class spell", "Blink", "Aegis", "ultimate"][spell] +
    "  ·  Echo incoming";
  w.cueUntil = k.drain;
}
export const facing = (p: Point, a: number, q: Point) =>
  ((q.x - p.x) * Math.sin(a) - (q.z - p.z) * Math.cos(a)) /
  Math.max(0.001, gap(p, q));
export function watched(w: Expedition3D, p: Explorer) {
  const k = w.kingdom!,
    q = w.foes[1];
  return (
    facing(q, k.angle, p) > 0.62 &&
    facing(p, p.yaw, q) > 0.1 &&
    gap(p, q) < 28 &&
    clearRay(p, q)
  );
}
export function exposed(w: Expedition3D, f: Guardian, p: Point) {
  const k = w.kingdom!,
    i = w.foes.indexOf(f);
  return (
    (i >= 4 ? entry - f.z < (gates[k.act] ?? 250) : i === k.act && k.active) &&
    clearRay(f, p)
  );
}
type Actions = {
  follow: (a: Walker, b: Point, speed: number) => void;
  hurt: (a: Walker, n: number) => void;
  bolt: (
    a: Guardian,
    yaw: number,
    pitch: number,
    power: number,
    c: CombatClass,
  ) => void;
  fx: (a: Point, c: CombatClass, kind: string, r: number) => void;
};
export function reign(w: Expedition3D, live: Explorer[], a: Actions) {
  const k = w.kingdom!,
    j = k.act,
    b = w.foes[j],
    t = w.time;
  if (!k.active) {
    if (live.some((p) => entry - p.z > stages[j] - 19)) play(w, j + 1);
    return;
  }
  // A simultaneous four-wizard burst may trigger a transition, but never bypass a flight phase.
  if (j === 3 && k.flight < 2)
    b.hp = Math.max(b.hp, Math.floor(b.max * (k.flight === 0 ? 0.68 : 0.33)));
  if (!b.hp) {
    a.fx(b, "lightning", "ultimate", 7);
    w.bolts = [];
    w.marks = [];
    k.active = false;
    k.copy = -1;
    k.gaze = 0;
    k.hunt = null;
    for (const f of w.foes.slice(4))
      if (entry - f.z < (gates[j] ?? 260)) f.hp = 0;
    if (j === 3) {
      play(w, k.memories.every(Boolean) ? 5 : 6);
      return;
    }
    k.act++;
    k.beat = 0;
    w.cue = [
      "His axe falls. Beyond the river, a thousand eyes open.",
      "The crown splits. Your own handwriting glows beneath it.",
      "The stolen spell returns. Something vast stirs overhead.",
    ][j];
    w.cueUntil = t + 5;
    for (const p of w.party) {
      p.hp = Math.min(p.max, p.hp + 80);
      p.ward = 3;
      p.mana = 100;
      p.cool.fill(0);
    }
    return;
  }
  const nearby = live.filter((p) => entry - p.z > stages[j] - 32);
  const heroes = nearby.length ? nearby : live;
  const target = heroes.reduce((p, q) => (gap(p, b) < gap(q, b) ? p : q));
  const yaw = (q: Point) => Math.atan2(q.x - b.x, b.z - q.z);
  const mark = (q: Point, r: number, delay: number, element: CombatClass) =>
    w.marks.push({ x: q.x, z: q.z, owner: -1, radius: r, delay, element });
  const spray = (n: number, tone: CombatClass, width: number, power = 12) => {
    for (let i = 0; i < n; i++)
      a.bolt(
        b,
        b.yaw + (i - (n - 1) * 0.5) * width,
        Math.atan2(3.6 - b.y, Math.max(2, gap(b, target))),
        power,
        tone,
      );
  };
  b.moving = false;
  if (j === 0) {
    if (k.hunt && t > k.noiseUntil) k.hunt = null;
    if (!k.hunt) return;
    const d = gap(k.hunt, b);
    b.yaw = yaw(k.hunt);
    if (d > 1.8) a.follow(b, k.hunt, b.slow ? 2.2 : 5.1);
    if (t >= k.next && d < 5.6) {
      b.cast = 0.86;
      mark(k.hunt, 3.15, 0.89, "earth");
      if (b.hp < b.max * 0.5) mark(b, 4.7, 1.52, "fire");
      k.next = t + 2.02;
    }
    return;
  }
  if (j === 1) {
    if (k.gaze) {
      if (t >= k.gaze) {
        for (const p of heroes)
          if (watched(w, p)) {
            a.hurt(p, 52);
            a.fx(p, "fire", "hit", 1.5);
          }
        a.fx(b, "fire", "nova", 4);
        k.gaze = 0;
        k.next = t + 2.8;
      }
      return;
    }
    b.yaw = yaw(target);
    if (t < k.next) return;
    b.cast = 0.85;
    if (k.beat++ % 2 === 0) {
      k.angle = b.yaw;
      k.gaze = t + 2.5;
    } else {
      spray(7, "lightning", 0.18);
      for (const p of heroes) mark(p, 2.36, 1.36, "fire");
      k.next = t + 2.3;
    }
    return;
  }

  if (j === 2) {
    const victim = w.party[k.victim]?.hp ? w.party[k.victim] : target;
    b.yaw = yaw(victim);
    if (k.copy >= 0) {
      if (t < k.drain) return;
      const skill = k.copy,
        c = k.echo;
      b.cast = 0.62;
      if (skill === 0) spray(5, c, 0.129, 16);
      if (skill === 1) mark(victim, 4.8, 1.24, c);
      if (skill === 2) {
        const x = victim.x + Math.sin(b.yaw) * 2.25,
          z = victim.z - Math.cos(b.yaw) * 2.25;
        a.fx(b, c, "blink", 2);
        if (open(k, x, z) && entry - z > 132) {
          b.x = x;
          b.z = z;
        }
        a.fx(b, c, "blink", 2);
        mark(b, 4, 0.95, c);
      }
      if (skill === 3) {
        b.hp = Math.min(b.max, b.hp + 96);
        a.fx(b, "healer", "nova", 5);
      }
      if (skill === 4) {
        for (const p of heroes) mark(p, 3.5, 1.47, c);
        spray(11, c, 0.37);
      }
      k.copy = -1;
      k.victim = -1;
      k.next = t + 3.3;
    } else if (t > k.next + 2.5) {
      spray(3, "lightning", 0.2);
      k.next = t - 0.15;
    }
    return;
  }
  const flight = b.hp > b.max * 0.68 ? 0 : b.hp > b.max * 0.33 ? 1 : 2;
  if (flight !== k.flight) {
    k.flight = flight;
    k.next = t + 2;
    k.beat = 0;
    w.cue =
      flight === 1
        ? "The dragon takes flight  ·  Aim high"
        : "Heart exposed  ·  Survive the final blaze";
    w.cueUntil = t + 3;
    a.fx(b, "fire", "ultimate", 6);
  }
  const sky = flight === 1,
    s = t * (sky ? 0.44 : 0.37);
  if (!b.cast || !(k.beat % 2)) {
    b.x += (Math.sin(s) * (sky ? 8.8 : flight === 2 ? 4 : 2) - b.x) * 0.106;
    b.z += (entry - 216 + Math.cos(s) * (sky ? 5 : 2) - b.z) * 0.106;
    b.yaw = yaw(target);
  }
  b.y +=
    (3.6 + (sky ? 5.5 : 1.05) + Math.sin(2.2 * t) * (sky ? 1.21 : 0.36) - b.y) *
    0.18;
  if (t < k.next) return;
  b.cast = 1.08;
  if (k.beat++ % 2 === 0) {
    for (let i = 1; i <= 7; i++) {
      const d = i * 2.7;
      mark(
        { x: b.x + Math.sin(b.yaw) * d, z: b.z - Math.cos(b.yaw) * d },
        2.7,
        0.87 + i * 0.117,
        "fire",
      );
    }
    if (flight === 2) spray(9, "fire", 0.235);
  } else {
    for (const p of heroes) mark(p, sky ? 3.6 : 2.45, 1.49, "fire");
    if (!sky) spray(7, "fire", 0.22);
    if (flight === 2) mark(b, 6.48, 1.7, "lightning");
  }
  k.next = t + [2.83, 2.47, 1.96][flight];
}

export function guidance(w: Expedition3D, slot: number) {
  const p = w.party[slot],
    k = w.kingdom!;
  if (k.gaze)
    return (
      (watched(w, p) ? "Turn away or hide!" : "Gaze avoided  ·  Hold") +
      "  " +
      Math.max(0, k.gaze - w.time).toFixed(1) +
      " s"
    );
  if (shrines.some((q, i) => !k.memories[i] && gap(q, p) < 3))
    return "G · Remember this name";
  if (w.cueUntil > w.time) return w.cue;
  if (!k.active)
    return gap(p, guide) < 5
      ? "Ilya  ·  Find the three turquoise lanterns before the dragon falls."
      : "Follow the river north  ·  Tab for map";
  if (!k.act)
    return k.hunt
      ? "He heard you  ·  Leave the echo"
      : "Quiet  ·  Walk softly, sprint to lure him";
  if (k.act === 1) return "Turn your back or take cover when her eyes open";
  if (k.act === 2)
    return k.next > w.time
      ? "His spellbook is shut  ·  Strike now"
      : "He steals your next spell  ·  Bait him with a bolt";
  return [
    "Dodge the line of fire",
    "Aim high during the flight",
    "Final blaze  ·  Keep moving",
  ][k.flight];
}
