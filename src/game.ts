import {
  vaultState,
  vaultClear,
  vaultFloor,
  locked,
  plates,
  bells,
  coffers,
  exit,
  numerals,
  puzzle,
  near,
  onRune,
  isKeeper,
  insideWing,
  type Vault,
} from "./vault";
import {
  tideState,
  focusing,
  aligned,
  lit,
  treasure,
  treasureNames,
  screens,
  dry,
  inDepths,
  sealed,
  mirrors,
  springs,
  lamps,
  exposed,
  botTask,
  inCourt,
  inChoir,
  isLord,
  type Tide,
} from "./depths";
import {
  type Living,
  begin,
  origin,
  breach,
  plan,
  curses,
  center,
  passable,
  sight,
  cracked,
  onSpan,
  nextHop,
} from "./living";
import * as K from "./kingdom";
import { garden, halls, type Kit } from "./legacy";
export const orders = {
  fire: [
    "Fire",
    "Pyromancer",
    "Inferno",
    "Scorch nearby enemies and ignite a burning ring.",
    "Solar Ruin",
  ],
  ice: [
    "Ice",
    "Cryomancer",
    "Glacial Cage",
    "Freeze nearby enemies in their tracks.",
    "Absolute Zero",
  ],
  lightning: [
    "Lightning",
    "Stormcaller",
    "Chain Lightning",
    "Arc between enemies across a wider radius.",
    "Thunderhead",
  ],
  earth: [
    "Earth",
    "Geomancer",
    "Fault Line",
    "Stagger enemies and armor yourself in stone.",
    "Worldbreaker",
  ],
  wind: [
    "Wind",
    "Galeweaver",
    "Cyclone",
    "Knock enemies back and replenish stamina.",
    "Tempest",
  ],
  healer: [
    "Healer",
    "Lifebinder",
    "Sanctuary",
    "Mend nearby allies while searing foes.",
    "Dawn Chorus",
  ],
  defense: [
    "Defense",
    "Warden",
    "Bastion",
    "Shield nearby allies and repel the darkness.",
    "Citadel",
  ],
} as const;
export type CombatClass = keyof typeof orders;
export function randomStream(seed: number) {
  return () => {
    seed = (Math.imul(1664525, seed) + 1013904223) >>> 0;
    return seed / 4294967296;
  };
}
export const talents = [
  ["Wildfire", "+30% spell damage"],
  ["Wellspring", "+75% mana recovery"],
  ["Rupture", "Double reaction bonus"],
  ["Second Wind", "Half roll cost and +35 maximum health"],
] as const;
export const seals = [
  { x: -14, z: 14 },
  { x: 14, z: 14 },
];
export const obstacles = [
  ...seals,
  { x: -6, z: 18 },
  { x: 6, z: 18 },
  { x: 0, z: 11 },
];
export type Point = { x: number; z: number };
export type Route = (from: Point, to: Point) => Point;

export const shoulderCamera = {
  height: 1.72,
  offset: 1.18,
  distance: 4.1,
} as const;
export const spellTimes = [0.54, 4, 3, 10, 12] as const;
export const spellMana = [0, 16, 8, 18, 32] as const;
export const spellNames = ["Arcane bolt", "Nova", "Blink", "Aegis", "Starfall"];
export type DescentInput = {
  forward: number;
  side: number;
  yaw: number;
  pitch: number;
  run: boolean;
  jump: boolean;
  skill: number;
  roll: boolean;
  interact: boolean;
};
export type Walker = {
  x: number;
  z: number;
  y: number;
  hp: number;
  max: number;
  yaw: number;
  hit: number;
  cast: number;
  moving: boolean;
};
export type Explorer = Walker & {
  name: string;
  kit?: Kit;
  wizard: CombatClass;
  bot: boolean;
  mana: number;
  cool: number[];
  ward: number;
  vy: number;
  speed: number;
  stamina: number;
  roll: number;
  dx: number;
  dz: number;
  talents: number[];
  points: number;
};
export type Guardian = Walker & {
  kind:
    | "guard"
    | "wisp"
    | "overlord"
    | "seeker"
    | "warden"
    | "forge"
    | "oracle"
    | "king"
    | "maw"
    | "eye";
  castRole?: "Headsman" | "Queen" | "Magus" | "Dragon" | "Wraith";
  aspect?: "mimic" | "pilgrim" | "riftkeeper";
  timer: number;
  burn: number;
  slow: number;
  element: CombatClass | "";
  charged: number;
  threat: number[];
};
export type Missile = {
  id: number;
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  owner: number;
  life: number;
  power: number;
  element?: CombatClass;
};
export type Sigil = {
  element?: CombatClass;
  x: number;
  z: number;
  radius: number;
  delay: number;
  owner: number;
};
export type Expedition3D = {
  zone:
    | "citadel"
    | "vault"
    | "throne"
    | "depths"
    | "sanctuary"
    | "living"
    | "kingdom";
  kingdom?: K.Realm;
  living?: Living;
  leader?: number;
  tide: Tide;
  vault: Vault;
  party: Explorer[];
  foes: Guardian[];
  bolts: Missile[];
  marks: Sigil[];
  time: number;
  gate: boolean;
  result: "victory" | "defeat" | "";
  engaged: boolean;
  seals: number[];
  props: number[];
  stage: number;
  cinematic: number;
  cue: string;
  cueUntil: number;
  effects: Effect[];
  phase: number;
};
export type DescentView = { code: string; slot: number; world: Expedition3D };
export type Effect = Point & {
  height?: number;
  id: number;
  kind: string;
  color: CombatClass;
  age: number;
  radius: number;
};
export const pillars = [
  [-8, 10, 0.86],
  [8, 10, 0.86],
  [-8, 22, 0.86],
  [8, 22, 0.86],
  [-16.5, 17, 0.85],
  [16.5, 17, 0.85],
  [-16.5, 11, 0.85],
  [16.5, 11, 0.85],
  [-5.2, 29, 0.45],
  [5.2, 29, 0.45],
  [-5, 8, 0.45],
  [5, 8, 0.45],
  [-11, 20, 0.45],
  [11, 20, 0.45],
  [-5.3, -4, 1],
  [5.5, -3, 0.91],
  [-5.2, -14, 0.89],
  [5.2, -14, 1.12],
  [-4, -26, 0.85],
  [4, -26, 0.85],
  [-6, -39, 1.26],
  [6, -39, 1.26],
  [-6, -50, 1.26],
  [6, -50, 1.26],
] as const;
export function elevation(z: number) {
  return Math.min(3.6, Math.max(0, (-z - 18) * 0.45));
}
export function widthAt(z: number) {
  return z > 6
    ? z > 26
      ? 18.5 - (z - 26) * 1.6
      : 18.5
    : z > -18
      ? 5.5
      : z > -26
        ? 4.7
        : z > -28
          ? 4.5
          : z > -33
            ? 2.95
            : 8.5;
}
export const distance = (
  a: { x: number; z: number },
  b: { x: number; z: number },
) => Math.hypot(a.x - b.x, a.z - b.z);
const clamp = (x: number, bound: number) =>
  Math.min(bound, Math.max(-bound, x));
export function clear(x: number, z: number) {
  if (z < -240) return dry(x, z);
  if (z < -100) return vaultClear(x, z);
  return (
    Math.abs(x) < widthAt(z) - 0.34 &&
    z <= 33 &&
    z >= -53 &&
    pillars.every(([a, b, r]) => Math.hypot(x - a, z - b) > r + 0.3)
  );
}
function walk(w: Walker, dx: number, dz: number, world: Expedition3D) {
  const safe = (x: number, z: number) =>
    world.kingdom
      ? K.open(world.kingdom, x, z)
      : world.living
        ? passable(world.living, x, z)
        : world.zone === "sanctuary"
          ? garden(x, z)
          : clear(x, z) &&
            (world.gate || z >= -28.9) &&
            (world.zone !== "depths" || !sealed(world.tide, x, z)) &&
            (world.zone !== "vault" || !locked(world.vault, x, z)) &&
            (world.zone !== "throne" || z < -30.8) &&
            obstacles.every(
              (b, i) => !world.props[i] || Math.hypot(x - b.x, z - b.z) > 1.12,
            );
  const count = Math.max(1, Math.ceil(Math.hypot(dx, dz) / 0.23));
  for (let j = 0; j < count; j++) {
    if (safe(w.x + dx / count, w.z)) w.x += dx / count;
    if (safe(w.x, w.z + dz / count)) w.z += dz / count;
  }
  w.moving = Math.hypot(dx, dz) > 0.001;
}
const body = (x: number, z: number, hp: number) => ({
  x,
  z,
  y: elevation(z),
  hp,
  max: hp,
  yaw: 0,
  cast: 0,
  hit: 0,
  moving: false,
});
function ally(
  wizard: CombatClass,
  x: number,
  z: number,
  name: string,
): Explorer {
  return {
    ...body(x, z, 160),
    name,
    wizard,
    bot: true,
    mana: 100,
    cool: [0, 0, 0, 0, 0],
    ward: 0,
    vy: 0,
    speed: 0,
    stamina: 100,
    roll: 0,
    dx: 0,
    dz: 0,
    talents: [],
    points: 0,
  };
}
function foe(
  kind: Guardian["kind"],
  x: number,
  z: number,
  hp: number,
  timer: number,
): Guardian {
  return {
    ...body(x, z, hp),
    yaw: Math.PI,
    kind,
    timer,
    burn: 0,
    slow: 0,
    element: "",
    charged: 0,
    threat: [0, 0, 0, 0],
  };
}
const rest: DescentInput = {
  forward: 0,
  side: 0,
  run: false,
  jump: false,
  skill: -1,
  roll: false,
  interact: false,
  yaw: 0,
  pitch: 0,
};
const tick = 0.05;
function hurt(w: Walker, power: number) {
  if ("ward" in w && (Number(w.ward) > 0 || (w as Explorer).roll > 0)) return;
  w.hp = Math.max(0, w.hp - power);
  w.hit = 0.19;
}
export class Descent {
  world: Expedition3D = {
    zone: "citadel",
    tide: tideState(),
    vault: vaultState(),
    party: [
      ally("fire", -1.05, 27, "Sol"),
      ally("ice", 2.8, 25, "Lyra"),
      ally("healer", -3.8, 25, "Elowen"),
      ally("defense", 3.6, 29, "Bram"),
    ],
    foes: [
      foe("guard", 0, -9, 470, 2.2),
      foe("wisp", -2, -11, 130, 2.9),
      foe("wisp", 2, -11, 130, 3.7),
      foe("overlord", 0, -47, 2200, 1.6),
      ...[-1, 1].flatMap((s) => [
        foe("guard", s * 12, 16, 260, 2.3),
        foe("wisp", s * 14, 10, 95, 3.6),
      ]),
    ],
    seals: [0, 0],
    props: [92, 92, 52, 52, 52],
    stage: 0,
    cinematic: 0,
    cue: "",
    cueUntil: 0,
    effects: [],
    phase: 0,
    bolts: [],
    marks: [],
    gate: false,
    result: "",
    time: 0,
    engaged: false,
  };
  private inputs = new Map<number, { value: DescentInput; expires: number }>();
  private serial = 0;
  constructor(
    private route: Route = (_, to) => to,
    startVault: boolean | "depths" | "sanctuary" | "living" | "kingdom" = false,
    private seed = 1 + Math.floor(Math.random() * 2147483646),
  ) {
    if (startVault === "kingdom") {
      const w = this.world;
      w.zone = "kingdom";
      w.kingdom = K.newRealm();
      w.gate = true;
      w.props.fill(0);
      for (let i = 0; i < 4; i++) this.award();
      this.regroup(K.entry);
      w.foes = (["Headsman", "Queen", "Magus", "Dragon"] as const).map(
        (castRole, j) => ({
          ...foe(
            "warden",
            0,
            K.entry - K.stages[j],
            [790, 1150, 1320, 2650][j],
            2,
          ),
          castRole,
        }),
      );
      w.foes[3].y = 4.65;
      for (const [x, d] of [
        [-5, 17],
        [11, 26],
        [14, 82],
        [-12, 96],
        [-5, 137],
        [11, 160],
        [-6, 196],
        [9, 198],
      ])
        w.foes.push({
          ...foe("guard", x, K.entry - d, 132, 1.3),
          castRole: "Wraith",
        });
      K.play(w, 0);
      return;
    }
    if (startVault === "living") {
      this.enterRift(false);
      return;
    }
    if (startVault === "sanctuary") {
      const w = this.world,
        target = halls[5];
      w.zone = "sanctuary";
      w.gate = true;
      w.props.fill(0);
      w.foes = [foe("guard", target.x, target.z, 99999, 0)];
      this.regroup(-466);
      w.party.forEach((p, i) => {
        p.ward = 0;
        if (i) {
          p.x = [0, 6, -6, 8][i];
          p.z = [0, -481, -483, -474][i];
          p.yaw = Math.PI;
        }
      });
      return;
    }
    if (startVault) {
      const w = this.world;
      w.seals = [1, 1];
      w.props.fill(0);
      w.gate = true;
      for (let i = 0; i < 3; i++) this.award();
      if (startVault === "depths") {
        this.award();
        w.vault.charge = 1;
        w.vault.keys.fill(true);
        w.vault.played = 4;
        this.cathedral();
      } else this.descend();
    }
  }
  join(i: number, wizard: CombatClass, name: string) {
    const p = this.world.party[i]!;
    if (!p.hp) {
      const leader = this.world.party.find((a) => !a.bot && a.hp);
      if (leader) {
        p.hp = p.max / 2;
        p.x = leader.x;
        p.z = leader.z;
        p.y = leader.y;
      }
    }
    if (p.bot && p.talents.length) {
      p.points += p.talents.length;
      p.talents = [];
      p.max =
        160 +
        (this.world.vault.loot[1] ? 30 : 0) +
        (this.world.tide.taken[0] ? 40 : 0);
      p.hp = Math.min(p.max, p.hp);
    }
    p.wizard = wizard;
    p.name = name;
    p.bot = false;
  }
  equip(i: number, kit?: Kit) {
    const p = this.world.party[i];
    const added = (kit?.life ?? 0) - (p.kit?.life ?? 0);
    // Keep the same health fraction. Clamping to a smaller robe's maximum
    // would let an injured wizard heal by taking it off and putting it back.
    p.kit = kit;
    if (added) {
      const fraction = p.hp / p.max;
      p.max += added;
      p.hp = fraction * p.max;
    }
  }
  leave(i: number) {
    this.equip(i);
    this.inputs.delete(i);
    this.world.party[i]!.bot = true;
  }
  input(i: number, value: DescentInput) {
    const pending = this.inputs.get(i);
    const old =
      pending && pending.expires > this.world.time ? pending.value : undefined;
    // Several input packets can arrive in one server tick. A held basic
    // attack must yield to a spell pressed during that tick.
    const keepSpell = value.skill === 0 && old && old.skill > 0;
    this.inputs.set(i, {
      value: {
        ...value,
        skill: value.skill < 0 || keepSpell ? (old?.skill ?? -1) : value.skill,
        jump: value.jump || !!old?.jump,
        roll: value.roll || !!old?.roll,
        interact: value.interact || !!old?.interact,
      },
      expires: this.world.time + 0.35,
    });
  }
  private bolt(
    p: Walker,
    owner: number,
    yaw: number,
    pitch: number,
    power: number,
    element?: CombatClass,
  ) {
    const speed = owner >= 0 ? 16 : 7,
      side = owner >= 0 ? 0.54 : 0;
    this.world.bolts.push({
      id: ++this.serial,
      x: p.x + side * Math.cos(yaw) + 0.57 * Math.sin(yaw),
      z: p.z + side * Math.sin(yaw) - 0.57 * Math.cos(yaw),
      y: p.y + 1.3,
      vx: speed * Math.sin(yaw),
      vz: -speed * Math.cos(yaw),
      vy: speed * Math.tan(pitch),
      power,
      element,
      life: owner >= 0 ? 1.33 : 3,
      owner,
    });
  }
  learn(i: number, n: number) {
    const p = this.world.party[i];
    if (
      !p ||
      !Number.isInteger(n) ||
      !talents[n] ||
      !p.points ||
      p.talents.includes(n) ||
      (n > 1 && !p.talents.includes(n - 2))
    )
      return;
    p.points--;
    p.talents.push(n);
    if (n === 3) {
      p.max += 35;
      if (p.hp) p.hp += 35;
    }
  }
  private regroup(z: number) {
    const w = this.world;
    this.inputs.clear();
    w.marks = [];
    w.bolts = [];
    w.effects = [];
    w.party.forEach((a, i) => {
      Object.assign(a, {
        x: (i % 2 ? 1 : -1) * (i < 2 ? 1.4 : 3.35),
        z: z + (i >= 2 ? 1.6 : 0),
        yaw: 0,
        y: elevation(z),
        moving: false,
        roll: 0,
        vy: 0,
        hp: a.max,
        mana: 100,
        stamina: 100,
        ward: 2,
        cast: 0,
        hit: 0,
      });
      a.cool.fill(0);
    });
  }
  private courtFoes: Guardian[] = [];
  private patrolIndex = 1;
  private guardianRewards = [false, false];
  private enterRift(campaign: boolean) {
    const w = this.world,
      l = begin(this.seed, campaign),
      m = plan(l.seed);
    this.courtFoes = w.foes;
    w.zone = "living";
    w.living = l;
    w.gate = true;
    w.props.fill(0);
    w.engaged = false;
    const spawn = (
      n: number,
      hp: number,
      kind: Guardian["kind"] = "warden",
    ) => {
      const p = center(n);
      return foe(kind, p.x, p.z, hp, 1.35);
    };
    w.foes = [
      ...m.keys.map((n) => spawn(n, 360)),
      { ...spawn(m.finish, 1380), aspect: "riftkeeper" },
      ...m.guards.map((g) => spawn(g.room, 165, g.kind)),
    ];
    if (m.hunt >= 0)
      w.foes.push({ ...spawn(m.patrol[0], 860), aspect: "pilgrim" });
    this.regroup(origin + 3);
    this.announce(
      "Living Abyss  ·  " + curses[m.curse].name + "  ·  Tab for map",
    );
  }
  private useRift(i: number) {
    const w = this.world,
      l = w.living!,
      m = plan(l.seed),
      p = w.party[i];
    if (
      !w.foes[2].hp &&
      distance(p, center(m.finish)) < 4 &&
      i === (w.leader ?? 0)
    ) {
      if (!l.campaign) {
        w.result = "victory";
        return;
      }
      delete w.living;
      w.foes = this.courtFoes;
      this.descend();
      return;
    }
    const j = m.chests.findIndex((c, k) => !l.chests[k] && distance(c, p) < 3);
    if (j < 0) return;
    const c = m.chests[j];
    w.engaged = true;
    if (c.type === "mimic") {
      l.chests[j] = -2;
      w.foes.push({ ...foe("guard", c.x, c.z, 265, 0.72), aspect: "mimic" });
      this.announce("Mimic!  ·  Break its jaws to claim the gold");
      this.fx(c, "fire", "nova", 1.5);
    } else if (c.type === "snare") {
      l.chests[j] = w.time + 1.65;
      w.marks.push({
        x: c.x,
        z: c.z,
        element: "fire",
        owner: -1,
        radius: 4,
        delay: 1.65,
      });
      this.announce("Trap sprung  ·  Dodge the blast!");
    } else {
      l.chests[j] = -1;
      this.fx(c, "healer", "nova", 2);
      this.announce(
        c.type === "secret"
          ? "Hidden cache  ·  Shared with the party"
          : "Treasure shared with the party",
      );
    }
  }
  private fracture(i: number, power: number) {
    const l = this.world.living!;
    if (!l.walls[i]) return;
    const at = plan(l.seed).walls[i];
    l.walls[i] = Math.max(0, l.walls[i] - power);
    this.fx(at, "earth", l.walls[i] ? "hit" : "fracture", l.walls[i] ? 1 : 3);
    if (!l.walls[i]) this.announce("The wall gives way  ·  Hidden chamber");
  }
  private livingStep(live: Explorer[]) {
    const w = this.world,
      l = w.living!,
      m = plan(l.seed);
    if (!w.engaged) {
      l.nextPulse = w.time + 10;
      return;
    }
    for (let i = 0; i < 2; i++) {
      if (w.foes[i].hp || this.guardianRewards[i]) continue;
      this.guardianRewards[i] = true;
      if (!l.campaign) this.award();
      this.announce(
        (i ? "Azure" : "Amber") +
          " seal broken" +
          (l.campaign ? "" : "  ·  +1 talent"),
      );
    }
    for (const e of m.links) {
      const j = e.fragile;
      if (j < 0 || l.bridges[j] === -1) continue;
      if (!l.bridges[j]) {
        if (live.some((p) => onSpan(e, p.x, p.z))) {
          l.bridges[j] = w.time + 4;
          this.announce("Unstable bridge  ·  Cross now!");
        }
      } else if (w.time >= l.bridges[j]) {
        l.bridges[j] = -1;
        this.fx(e, "earth", "fracture", 4);
        for (const p of [...w.party, ...w.foes]) {
          if (!onSpan(e, p.x, p.z, 0.33)) continue;
          const a = center(e.a),
            b = center(e.b);
          Object.assign(p, distance(p, a) < distance(p, b) ? a : b);
          hurt(p, 35);
        }
        this.announce("Bridge lost  ·  Tab for alternate routes");
      }
    }
    l.chests.forEach((state, j) => {
      if (
        (state > 0 && state <= w.time) ||
        (state === -2 && w.foes.some((f) => f.aspect === "mimic" && !f.hp))
      ) {
        l.chests[j] = -1;
        this.fx(m.chests[j], "healer", "nova", 2);
        this.announce("Treasure secured  ·  Shared with the party");
      }
    });
    if (w.time >= l.nextPulse && (m.curse === 0 || m.curse === 3)) {
      const stars = m.curse === 0;
      l.nextPulse = w.time + (stars ? 10 : 13);
      for (const p of live) {
        for (const offset of stars ? [0] : [-3, 0, 3]) {
          const x = p.x + offset * Math.cos(p.yaw),
            z = p.z + offset * Math.sin(p.yaw);
          if (passable(l, x, z, 0))
            w.marks.push({
              x,
              z,
              owner: -1,
              element: stars ? "lightning" : "fire",
              delay: 1.6,
              radius: stars ? 2.45 : 1.85,
            });
        }
      }
    }
  }
  private riftAttack(f: Guardian, live: Explorer[]) {
    const w = this.world,
      l = w.living!,
      m = plan(l.seed);
    const target = live.sort((a, b) => distance(f, a) - distance(f, b))[0];
    if (!target) {
      if (f.aspect === "pilgrim") {
        let to = center(m.patrol[this.patrolIndex]);
        if (distance(f, to) < 1.2) {
          this.patrolIndex = (this.patrolIndex + 1) % m.patrol.length;
          to = center(m.patrol[this.patrolIndex]);
        }
        const { x, z } = f;
        this.follow(f, to, 2.85);
        f.yaw = Math.atan2(f.x - x, z - f.z);
      }
      return;
    }
    const bite = f.aspect === "mimic",
      king = f.aspect === "riftkeeper",
      angry = king && f.hp < f.max * 0.5;
    const d = distance(target, f);
    f.yaw = Math.atan2(target.x - f.x, f.z - target.z);
    if (!king && d > (bite ? 1.4 : 4))
      this.follow(f, target, bite ? 4.8 : 2.45);
    f.timer -= tick;
    if (f.timer > 0 || (bite && d > 2.8)) return;
    f.cast = 0.65;
    f.timer = bite ? 1.45 : angry ? 1.75 : 2.6;
    if (!bite && (king || m.hunt === 0)) {
      const count = angry ? 12 : 8;
      for (let i = 0; i < count; i++)
        this.bolt(
          f,
          -1,
          f.yaw + (i * 2 * Math.PI) / count,
          0,
          13,
          king ? "fire" : "ice",
        );
    }
    for (const p of bite ? [target] : live) {
      w.marks.push({
        x: p.x,
        z: p.z,
        owner: -1,
        radius: bite ? 1.75 : 2.2,
        delay: bite ? 0.68 : 1.15,
        element: bite ? "earth" : "lightning",
      });
      if (!king && !bite && m.hunt === 1)
        w.marks.push({
          x: p.x,
          z: p.z,
          owner: -1,
          radius: 3.4,
          delay: 1.95,
          element: "fire",
        });
    }
  }
  private descend() {
    const w = this.world;
    w.zone = "vault";
    w.engaged = true;
    for (const f of w.foes) if (f.kind !== "overlord") f.hp = 0;
    this.regroup(-121);
    w.foes.push(
      foe("warden", 0, -159, 265, 1.7),
      foe("wisp", -5, -160, 111, 2.45),
      foe("wisp", 5, -160, 111, 3.34),
      foe("forge", -35, -159, 1150, 1.86),
      foe("oracle", 35, -159, 1060, 1.54),
      ...[-1, 1].flatMap((s) => [
        foe("warden", s * 26, -155, 230, 2.4),
        foe("seeker", s * 28, -164, 142, 3.5),
        foe("seeker", s * 33, -182, 174, 1.23),
        foe("guard", s * 29, -188, 192, 2.3),
      ]),
      foe("warden", -2, -181, 235, 1.74),
      foe("seeker", 3, -185, 161, 2.68),
      foe("seeker", -4, -191, 161, 2.34),
    );
    this.announce("The Starvault  ·  Find your numbered circle");
  }
  private cathedral() {
    const w = this.world;
    w.zone = "depths";
    w.phase = 0;
    w.cinematic = 0;
    w.engaged = true;
    w.foes = [
      foe("maw", 0, -312, 3050, 1.7),
      ...[-1, 1].map((s) => foe("seeker", s * 8, -308, 145, 2.8)),
      foe("king", 0, -392, 4350, 1.9),
    ];
    this.regroup(-262);
    for (const [i, p] of w.party.entries())
      if (p.bot) for (const n of [0, 2, 1, 3]) this.learn(i, n);
    this.announce("The Drowned Cathedral  ·  Align the four mirrors");
  }
  private useDepths(i: number) {
    const w = this.world,
      d = w.tide,
      p = w.party[i];
    if (!p.hp) return;
    if (d.turns[i] && near(p, mirrors[i], 2.45)) {
      d.turns[i] = (d.turns[i] + 1) % 4;
      this.fx(mirrors[i], d.turns[i] ? "ice" : "wind", "nova", 1.8);
      return;
    }
    if (d.widow && !d.flames[i] && near(p, springs[i], 1.9)) {
      d.deadline ||= w.time + 14;
      d.flames[i] = 1;
      this.fx(p, "wind", "nova", 1.7);
      return;
    }
    for (const [j, c] of treasure.entries()) {
      if (d.taken[j] || !near(p, c, 2.8)) continue;
      d.found[j] = d.taken[j] = true;
      for (const a of w.party) {
        if (!j) a.max += 40;
        if (a.hp) a.hp = a.max;
        a.mana = 100;
      }
      this.fx(c, "healer", "ultimate", 3);
      this.announce(
        treasureNames[j] +
          (j ? "  ·  Spells recharge 20% faster" : "  ·  +40 maximum health"),
      );
    }
  }
  private tideProgress() {
    const w = this.world,
      d = w.tide;
    const heal = () => {
      for (const [i, p] of w.party.entries()) {
        if (!p.hp)
          Object.assign(p, {
            x: (i - 1.5) * 2,
            z: d.widow && !lit(d) ? -317 : -356,
            y: 3.6,
            vy: 0,
          });
        p.hp = p.max;
        p.mana = 100;
        p.ward = 2;
      }
      w.marks = [];
      w.bolts = [];
    };
    if (d.deadline && w.time >= d.deadline) {
      d.deadline = 0;
      d.flames.fill(0);
      this.announce("Tide extinguished the flames  ·  Return to the springs");
    }
    w.party.forEach((a, i) => {
      if (!a.hp) return;
      screens.forEach((s, j) => {
        if (near(a, s, 2.7)) d.found[j] = true;
      });
      if (a.bot && Math.floor(w.time * 20 + 0.5) % 10 === i) {
        if (d.turns[i] || (d.deadline && !d.flames[i])) this.useDepths(i);
      }
      if (d.flames[i] === 1 && onRune(a, lamps[i])) {
        d.flames[i] = 2;
        this.fx(a, "healer", "nova", 2);
        if (lit(d)) {
          d.deadline = 0;
          heal();
          this.announce("Four lanterns burn  ·  Enter the Sunken Throne");
        }
      }
    });
    if (!aligned(d)) {
      if (!w.party.every((_, j) => focusing(w, j))) return;
      d.focused = true;
      this.announce("Light restored  ·  The bell tolls to the north");
      this.fx({ x: 0, z: -274 }, "wind", "ultimate", 3);
    }
    const widow = w.foes[0],
      king = w.foes[3];
    if (!d.widow && !widow.hp) {
      d.widow = true;
      for (const a of w.foes) if (a.kind === "seeker") a.hp = 0;
      this.fx(widow, "wind", "ultimate", 6);
      heal();
      this.announce("The bell falls silent  ·  Look behind the west waterfall");
    }
    if (!lit(d)) return;
    if (d.wards && !w.foes.some((f) => f.kind === "eye" && f.hp)) {
      d.wards = false;
      king.timer = 2;
      this.announce("The king is exposed  ·  Watch the next surge");
    }
    if (!king.hp) {
      w.result = "victory";
      w.marks = [];
      w.bolts = [];
    }
  }
  private abyssAttack(f: Guardian, live: Explorer[]) {
    const w = this.world,
      d = w.tide,
      king = f.kind === "king";
    const victims = live.filter((p) =>
      king ? lit(d) && inCourt(p) : aligned(d) && inChoir(p),
    );
    if (!victims.length) return;
    const aim = victims.reduce((a, b) =>
      distance(f, a) < distance(f, b) ? a : b,
    );
    f.yaw = Math.atan2(aim.x - f.x, f.z - aim.z);
    const rage = f.hp <= f.max * 0.5;
    if (distance(f, aim) > (king ? 5.2 : 6.3) && !d.wards)
      this.follow(f, aim, king ? 2.55 : 1.95);
    f.timer -= tick;
    if (f.timer > 0) return;
    f.timer = king ? (d.wards ? 3.7 : rage ? 1.8 : 2.35) : rage ? 2.12 : 2.7;
    f.cast = 0.65;
    const mark = (x: number, z: number, radius: number, delay: number) =>
      w.marks.push({
        x,
        z,
        radius,
        delay,
        owner: -1,
        element: king ? "fire" : "lightning",
      });
    if (king) {
      d.strikes++;
      if (d.wards) {
        for (const a of victims) mark(a.x, a.z, 2.35, 1.68);
        return;
      }
      if (d.strikes % 2) {
        // A rotating cross sweeps the room. Two diagonals between the arms stay safe.
        for (let j = 0; j < 4; j++) {
          const angle = f.yaw + (j * Math.PI) / 2;
          for (let k = 1; k <= 3; k++)
            mark(
              f.x + Math.sin(angle) * k * 3.4,
              f.z - Math.cos(angle) * k * 3.4,
              2.03,
              0.88 + k * 0.19,
            );
        }
        if (rage) mark(f.x, f.z, 4.1, 1.54);
      } else {
        for (let k = -3; k <= 3; k++)
          this.bolt(f, -1, f.yaw + k * 0.3, 0, 16, "fire");
        if (rage) for (const a of victims) mark(a.x, a.z, 2.42, 1.44);
      }
    } else {
      d.waves++;
      if (d.waves % 2) {
        // One toll per player, then a second echo on either side of the lead.
        for (const a of victims) mark(a.x, a.z, 2.45, 1.22);
        for (const s of [-1, 1])
          mark(
            aim.x + Math.cos(f.yaw) * s * 3.3,
            aim.z + Math.sin(f.yaw) * s * 3.3,
            2.13,
            1.72,
          );
        if (rage) mark(f.x, f.z, 5.2, 1.41);
      } else {
        const count = rage ? 12 : 8;
        for (let n = 0; n < count; n++)
          this.bolt(f, -1, f.yaw + (2 * Math.PI * n) / count, 0, 18, "wind");
        if (rage) for (const a of victims) mark(a.x, a.z, 2.25, 1.36);
      }
    }
  }
  private shieldKing() {
    const w = this.world,
      d = w.tide,
      king = w.foes[3];
    if (
      w.zone !== "depths" ||
      !lit(d) ||
      d.raisedShield ||
      king.hp > king.max * 0.6
    )
      return;
    d.raisedShield = true;
    d.wards = true;
    king.hp = Math.ceil(king.max * 0.6);
    king.burn = 0;
    king.timer = 2.75;
    for (const s of [-1, 1]) {
      const eye = foe("eye", s * 8, -386, 390, 3);
      w.foes.push(eye);
      this.fx(eye, "lightning", "nova", 2.5);
    }
    this.announce("Coral shield  ·  Shatter both floating wards");
  }
  private note(i: number) {
    const w = this.world,
      v = w.vault;
    if (
      v.played >= 4 ||
      !v.keys.every(Boolean) ||
      v.sequence[v.played] !== i ||
      !onRune(w.party[i], bells[i])
    )
      return;
    this.fx(bells[i], "wind", "nova", 2.4);
    v.played++;
    v.nextNote = w.time + 0.65;
    if (v.played === 4) {
      this.announce("The way to the throne is open");
      for (const a of w.party) {
        a.hp = a.max;
        a.mana = 100;
      }
    }
  }
  private useVault(i: number) {
    const w = this.world,
      p = w.party[i],
      v = w.vault;
    if (v.played === 4 && near(p, exit, 3.3)) {
      w.zone = "throne";
      for (const f of w.foes) if (f.kind !== "overlord") f.hp = 0;
      this.regroup(-35.8);
      this.announce("Throne of the eclipse");
      return;
    }
    for (const [j, c] of coffers.entries()) {
      if (!v.keys[j] || v.loot[j] || !near(p, c, 3)) continue;
      v.loot[j] = true;
      this.fx(c, j ? "ice" : "fire", "nova", 3);
      this.announce(
        j
          ? "Sapphire heart  ·  +30 party health"
          : "Ember crown  ·  +20% party damage",
      );
      for (const a of w.party) {
        if (j) a.max += 30;
        if (a.hp) a.hp = a.max;
        a.mana = 100;
      }
      return;
    }
    if (onRune(p, bells[i]) && v.played < 4) {
      if (v.sequence[v.played] === i) this.note(i);
      else this.announce("Next chime  ·  " + numerals[v.sequence[v.played]]);
    }
  }
  private vaultProgress(live: Explorer[]) {
    const w = this.world,
      v = w.vault;
    if (v.charge < 1) {
      v.held = w.party.map((a, i) => onRune(a, plates[i]));
      v.charge = v.held.every(Boolean) ? Math.min(1, v.charge + tick / 2) : 0;
      if (v.charge === 1) {
        for (const p of plates) this.fx(p, "wind", "nova", 2);
        this.award();
        this.announce("Accord sealed  ·  +1 talent  ·  Both wings unlocked");
      }
      return;
    }
    for (const [j, kind] of (["forge", "oracle"] as const).entries()) {
      const f = w.foes.find((a) => a.kind === kind)!;
      if (v.keys[j] || f.hp) continue;
      if (!v.keys.some(Boolean)) v.sequence = j ? [1, 3, 0, 2] : [2, 0, 3, 1];
      v.keys[j] = true;
      this.fx(f, j ? "ice" : "fire", "ultimate", 4);
      for (const a of w.party) {
        a.hp = Math.min(a.max, a.hp + 80);
        a.mana = 100;
        if (a.bot && !a.talents.includes(3) && a.points >= 1)
          this.learn(w.party.indexOf(a), a.talents.includes(1) ? 3 : 1);
      }
      this.announce(
        (j ? "Choir" : "Foundry") + " key won  ·  Relic in the north alcove",
      );
    }
    if (v.keys.every(Boolean) && v.played < 4) {
      const next = v.sequence[v.played],
        a = w.party[next];
      // An isolated fallen player cannot strand a party at the four-part lock.
      if (
        live.some((p) => Math.abs(p.x) < 12 && p.z < -179) &&
        !w.foes.some((f) => f.hp && Math.abs(f.x) < 12 && f.z < -170)
      ) {
        w.party.forEach((p, i) => {
          if (p.hp) return;
          Object.assign(p, bells[i], { y: 3.6, hp: p.max / 2, ward: 3, vy: 0 });
          this.fx(p, "healer", "nova", 2);
        });
      }
      if (
        a.bot &&
        w.time >= v.nextNote &&
        live.some((p) => p.z < -178 && Math.abs(p.x) < 12)
      )
        this.note(next);
    }
  }
  private wingAttack(f: Guardian, live: Explorer[]) {
    const w = this.world,
      fire = f.kind === "forge",
      side = fire ? -1 : 1;
    const nearby = live.filter((a) => insideWing(a) && a.x * side > 19);
    if (!nearby.length) return;
    const target = nearby.reduce((a, b) =>
      distance(f, a) < distance(f, b) ? a : b,
    );
    const d = distance(f, target),
      enraged = f.hp < f.max * 0.5;
    f.yaw = Math.atan2(target.x - f.x, f.z - target.z);
    if (d > (fire ? 3.25 : 6.15)) this.follow(f, target, fire ? 2.2 : 1.8);
    f.timer -= tick;
    if (f.timer > 0) return;
    f.timer = fire ? (enraged ? 2.35 : 3.2) : enraged ? 1.91 : 2.62;
    f.cast = 0.58;
    if (fire) {
      // A line of warning runes propagates past the selected caster.
      for (let n = -1; n <= 2; n++) {
        const x = target.x + Math.sin(f.yaw) * n * 2.76,
          z = target.z - Math.cos(f.yaw) * n * 2.76;
        w.marks.push({
          x,
          z,
          delay: 1.18 + n * 0.13,
          owner: -1,
          radius: 1.95,
          element: "fire",
        });
      }
      if (enraged)
        w.marks.push({
          x: f.x,
          z: f.z,
          delay: 1.63,
          owner: -1,
          radius: 5.1,
          element: "fire",
        });
    } else {
      const count = enraged ? 9 : 5;
      for (let j = 0; j < count; j++)
        this.bolt(f, -1, f.yaw + 0.23 * (j - (count - 1) / 2), 0, 13, "ice");
      if (enraged)
        for (const a of nearby)
          w.marks.push({
            x: a.x,
            z: a.z,
            radius: 1.78,
            delay: 1.42,
            owner: -1,
            element: "ice",
          });
    }
  }
  private announce(text: string) {
    this.world.cue = text;
    this.world.cueUntil = this.world.time + 3;
  }
  private fx(at: Point, color: CombatClass, kind: string, radius = 1) {
    this.world.effects.push({
      height:
        this.world.kingdom &&
        "y" in at &&
        typeof at.y === "number" &&
        (kind === "hit" || kind === "impact")
          ? Math.max(0.08, at.y - elevation(at.z) + (kind === "hit" ? 1.24 : 0))
          : undefined,
      id: ++this.serial,
      x: at.x,
      z: at.z,
      color,
      kind,
      radius,
      age: 0,
    });
  }
  private award() {
    this.world.stage++;
    for (const p of this.world.party) {
      p.points++;
      if (p.bot)
        this.learn(this.world.party.indexOf(p), p.talents.length ? 2 : 0);
      p.hp = Math.min(p.max, p.hp + 48);
      p.mana = 100;
    }
  }
  private crush(j: number, power: number, owner: number) {
    const w = this.world;
    if (!w.props[j]) return;
    const at = obstacles[j],
      p = w.party[owner];
    w.props[j] = Math.max(0, w.props[j] - power);
    this.fx(at, p.wizard, w.props[j] ? "hit" : "shatter", 2);
    if (!w.props[j]) {
      if (j < 2) {
        w.seals[j] = 1;
        this.award();
        this.announce((j ? "Dusk" : "Dawn") + " seal broken  ·  +1 talent");
      } else {
        for (const a of w.party)
          if (a.hp && distance(a, at) < 12) {
            a.hp = Math.min(a.max, a.hp + 32);
            a.mana = 100;
          }
        this.announce("Soulstone  ·  Health and mana restored");
      }
    }
  }
  private strike(f: Guardian, i: number, power: number) {
    if (f.kind === "king" && this.world.tide.wards) return;
    const p = this.world.party[i],
      element = p.wizard;
    const combo = f.charged > 0 && f.element !== element;
    const pair = [element, f.element];
    if (combo) {
      const steam = pair.includes("fire") && pair.includes("ice");
      const arc = pair.includes("lightning");
      const bonus =
        (steam ? 54 : arc ? 41 : 30) * (p.talents.includes(2) ? 2 : 1);
      power += bonus;
      f.charged = 0;
      f.element = "";
      if (steam || arc)
        for (const a of this.world.foes)
          if (
            a !== f &&
            a.hp &&
            (!(this.world.living || this.world.kingdom) ||
              this.canTarget(a, p)) &&
            !(a.kind === "king" && this.world.tide.wards) &&
            distance(a, f) < 5
          )
            hurt(a, bonus * 0.5);
      if (pair.includes("wind") || pair.includes("earth")) f.slow = 1.2;
      this.fx(
        f,
        element,
        steam ? "Steam burst" : arc ? "Overload" : "Resonance",
        3.6,
      );
    } else {
      f.element = element;
      f.charged = 2.4;
      this.fx(f, element, "hit", 0.9);
    }
    const damage = Math.round(
      power *
        (p.talents.includes(0) ? 1.3 : 1) *
        (this.world.vault.loot[0] ? 1.2 : 1) *
        (1 + (p.kit?.power ?? 0) / 100),
    );
    if (this.world.zone === "sanctuary") {
      this.announce(p.name + "  ·  " + damage + " damage");
      f.hit = 0.19;
      return;
    }
    f.threat[i] += damage;
    hurt(f, damage);
    if (f.kind === "king") this.shieldKing();
    if (!f.hp) this.fx(f, element, "fall", 2.5);
  }
  private player(p: Explorer, i: number, v: DescentInput) {
    const w = this.world;
    p.yaw = v.yaw;
    const co = Math.cos(v.yaw),
      si = Math.sin(v.yaw),
      mag = Math.max(1, Math.hypot(v.side, v.forward));
    const dx = (si * v.forward + co * v.side) / mag,
      dz = (si * v.side - co * v.forward) / mag;
    const cost = p.talents.includes(3) ? 14 : 28;
    if (
      v.roll &&
      p.roll <= 0 &&
      p.stamina >= cost &&
      p.y <= elevation(p.z) + 0.15
    ) {
      p.roll = 0.42;
      p.stamina -= cost;
      p.dx = dx || dz ? dx : si;
      p.dz = dx || dz ? dz : -co;
    }
    const sprint = v.run && p.stamina > 1 && !!(dx || dz);
    p.speed = p.roll > 0 ? 9.5 : sprint ? 7.4 : 4.6;
    if (!p.roll)
      p.stamina = Math.max(
        0,
        Math.min(
          100,
          p.stamina +
            tick *
              (sprint
                ? w.living && plan(w.living.seed).curse === 1
                  ? -34
                  : -17
                : 13),
        ),
      );
    walk(
      p,
      (p.roll ? p.dx : dx) * p.speed * tick,
      (p.roll ? p.dz : dz) * p.speed * tick,
      w,
    );
    if (w.kingdom && (p.moving || v.jump)) K.hear(w, p, v.jump || !!p.roll);
    if (p.moving || v.skill >= 0 || v.jump) w.engaged = true;
    if (p.roll) return;
    if (v.jump && p.y <= elevation(p.z) + 0.01 && p.stamina >= 8) {
      p.vy = 6.6;
      p.stamina -= 8;
    }
    if (v.interact) {
      const ally = w.party.find((a) => !a.hp && distance(p, a) < 3);
      if (ally) {
        ally.hp = Math.ceil(ally.max * 0.5);
        ally.ward = 2;
        this.fx(ally, "healer", "nova", 2);
        this.announce(ally.name + " revived");
      } else if (w.kingdom) {
        const j = K.remember(w, p);
        if (j >= 0) this.fx(K.shrines[j], "healer", "nova", 3);
        return;
      } else if (w.living) {
        this.useRift(i);
        return;
      } else if (
        w.zone === "citadel" &&
        w.gate &&
        distance(p, breach) < 3.5 &&
        i === (w.leader ?? 0)
      ) {
        this.enterRift(true);
        return;
      } else if (w.zone === "depths") {
        this.useDepths(i);
        return;
      } else if (w.zone === "vault") {
        this.useVault(i);
        return;
      }
    }
    const k = v.skill;
    if (k < 0 || p.cool[k] !== 0 || spellMana[k] > p.mana) return;
    p.cool[k] =
      spellTimes[k] *
      (w.tide.taken[1] ? 0.8 : 1) *
      (1 - (p.kit?.haste ?? 0) / 100);
    p.mana -= spellMana[k];
    p.cast = 0.43;
    if (w.kingdom) {
      K.hear(w, p, true);
      K.steal(w, i, k);
    }
    const targets = w.foes.filter(
      (f) =>
        f.hp &&
        (f.kind !== "overlord" || w.phase > 0) &&
        distance(f, p) < 24 &&
        this.canTarget(f, p),
    );
    const props = obstacles.filter((b, j) => w.props[j] && distance(b, p) < 23);
    function error(f: Point) {
      const x = f.x - p.x,
        z = f.z - p.z,
        along = x * si - z * co;
      if (along < -0.5) return Infinity;
      return Math.hypot(
        x * co + z * si - shoulderCamera.offset,
        ("castRole" in f && f.castRole === "Dragon"
          ? (f as Guardian).y
          : elevation(f.z)) +
          ("kind" in f && f.kind === "overlord" ? 2 : 1.35) -
          p.y -
          shoulderCamera.height -
          (along + shoulderCamera.distance) * Math.tan(v.pitch),
      );
    }
    const nearest = [...targets, ...props].sort(
      (a, b) => error(a) - error(b),
    )[0];
    const aim = nearest && error(nearest) < 2.2 ? nearest : null;
    if (k === 0) {
      const x = aim
        ? aim.x - p.x - 0.54 * co
        : si * 14 + (shoulderCamera.offset - 0.54) * co;
      const z = aim
        ? aim.z - p.z - 0.54 * si
        : -co * 14 + (shoulderCamera.offset - 0.54) * si;
      this.bolt(
        p,
        i,
        Math.atan2(x, -z),
        aim
          ? Math.atan2(
              ("castRole" in aim && aim.castRole === "Dragon"
                ? (aim as Guardian).y
                : elevation(aim.z)) -
                p.y +
                ("kind" in aim && aim.kind === "overlord" ? 0.68 : 0),
              Math.hypot(x, z),
            )
          : v.pitch,
        36,
      );
    }
    if (k === 1 || k === 4) {
      const ult = k === 4,
        role = p.wizard;
      const radius = (role === "lightning" ? 10 : 6) + (ult ? 3 : 0);
      const origin = ult && aim && distance(p, aim) < 16 ? aim : p;
      this.fx(origin, role, ult ? "ultimate" : "nova", radius);
      if (w.living)
        plan(w.living.seed).walls.forEach((wall, j) => {
          if (distance(wall, origin) < radius) this.fracture(j, ult ? 160 : 70);
        });
      for (const f of targets)
        if (distance(f, origin) <= radius) {
          this.strike(f, i, (ult ? 195 : 78) * (role === "fire" ? 1.28 : 1));
          if (
            role === "fire" &&
            w.zone !== "sanctuary" &&
            !(f.kind === "king" && w.tide.wards)
          )
            f.burn = ult ? 60 : 30;
          if (role === "ice" || role === "earth")
            f.slow = (role === "ice" ? 2.8 : 1.3) * (ult ? 2 : 1);
          if (
            role === "wind" &&
            w.zone !== "sanctuary" &&
            f.kind !== "overlord" &&
            !isKeeper(f) &&
            !isLord(f) &&
            f.kind !== "eye" &&
            (!f.castRole || f.castRole === "Wraith")
          )
            walk(f, (f.x - p.x) * 0.6, (f.z - p.z) * 0.6, w);
        }
      obstacles.forEach((a, j) => {
        if (distance(a, origin) < radius) this.crush(j, ult ? 160 : 70, i);
      });
      for (const a of w.party)
        if (a.hp && distance(a, p) < radius) {
          if (role === "healer")
            a.hp = Math.min(a.max, a.hp + (ult ? 100 : 45));
          if (role === "defense") a.ward = ult ? 6 : 2.5;
          if (role === "wind") a.stamina = 100;
        }
      if (role === "earth") p.ward = 2;
    }
    if (k === 2) {
      this.fx(p, p.wizard, "blink", 1.4);
      walk(p, si * 4.7, -co * 4.7, w);
      p.y = elevation(p.z);
      p.vy = 0;
      this.fx(p, p.wizard, "blink", 1.4);
    }
    if (k === 3) {
      p.ward = 3.5;
      this.fx(p, "healer", "nova", 6);
      for (const a of w.party)
        if (a.hp && distance(a, p) < 7) a.hp = Math.min(a.max, a.hp + 25);
    }
  }
  private follow(p: Walker, to: Point, speed: number) {
    const l = this.world.living,
      goal = this.route(p, l ? nextHop(l, p, to) : to),
      d = Math.max(0.1, distance(p, goal));
    const step = Math.min((speed * tick) / d, 1);
    walk(p, (goal.x - p.x) * step, (goal.z - p.z) * step, this.world);
  }
  private companion(
    p: Explorer,
    i: number,
    lead: Explorer,
    targets: Guardian[],
  ) {
    const w = this.world,
      v = w.vault;
    const rune = w.zone === "vault" ? puzzle(v) : undefined;
    const cathedral = w.zone === "depths";
    const task = cathedral ? botTask(w, i) : undefined;
    const tasked =
      rune &&
      (rune === plates ||
        w.party.some(
          (a) => a.hp && !a.bot && Math.abs(a.x) < 11 && a.z < -176,
        ));
    const escort = task ?? (tasked ? rune[i] : lead);
    const dest =
      w.zone === "vault" || cathedral || w.living || w.kingdom
        ? { x: escort.x, z: escort.z }
        : {
            x: clamp(lead.x + (i % 2 ? 2.3 : -2.3), widthAt(lead.z) - 1),
            z: Math.min(32, lead.z + (i < 2 ? 0.1 : 2.8)),
          };
    p.speed = 6.4;
    if (w.kingdom) {
      const x = dest.x + (i % 2 ? 2.4 : -2.4),
        z = dest.z + (i < 2 ? 1.5 : 3.5);
      if (K.open(w.kingdom, x, z)) {
        dest.x = x;
        dest.z = z;
      }
    }
    if (w.living) {
      // Fan out behind the leader in rooms and fall into single file on a span.
      const across = i % 2 ? 2.24 : -2.24,
        back = i < 2 ? 1.3 : 3.45;
      const sin = Math.sin(lead.yaw),
        cos = Math.cos(lead.yaw);
      for (const side of [across, 0]) {
        const x = dest.x + cos * side - sin * back,
          z = dest.z + sin * side + cos * back;
        if (passable(w.living, x, z) && sight(w.living, lead, { x, z })) {
          dest.x = x;
          dest.z = z;
          break;
        }
      }
    }
    if (cathedral && !task) {
      const x = dest.x + (i % 2 ? 1.9 : -1.9),
        z = dest.z + 1.5;
      if (dry(x, z) && !sealed(w.tide, x, z)) {
        dest.x = x;
        dest.z = z;
      }
    }
    if (w.zone === "vault" && !tasked) {
      const dx = i % 2 ? 1.46 : -1.46,
        dz = i < 2 ? 1.34 : 2.55;
      if (
        vaultClear(dest.x + dx, dest.z + dz) &&
        !locked(v, dest.x + dx, dest.z + dz)
      ) {
        dest.x += dx;
        dest.z += dz;
      }
    }
    if (w.zone === "vault" && tasked && distance(p, dest) > 22) {
      Object.assign(p, dest, { y: 3.6, vy: 0 });
    } else if (!tasked && !task && distance(lead, p) > 19) {
      p.x = lead.x;
      p.z = lead.z;
      p.y = lead.y;
    }
    if (distance(dest, p) > 0.6) this.follow(p, dest, p.speed);
    else p.moving = false;
    const f = targets
      .filter((f) => f.hp && distance(f, p) < 12 && this.canTarget(f, p))
      .sort((a, b) => distance(a, p) - distance(b, p))[0];
    const at = f || dest;
    p.yaw = Math.atan2(at.x - p.x, p.z - at.z);
    if (f && !p.cool[0]) {
      p.cool[0] = 2.2 + i * 0.18;
      p.cast = 0.46;
      this.bolt(p, i, p.yaw, Math.atan2(f.y - p.y, distance(p, f)), 11);
    }
  }
  private canTarget(f: Guardian, p: Point) {
    const w = this.world;
    if (w.kingdom) return K.exposed(w, f, p);
    if (w.living)
      return (
        (f.aspect !== "riftkeeper" || (!w.foes[0].hp && !w.foes[1].hp)) &&
        sight(w.living, p, f)
      );
    if (this.world.zone === "depths") return exposed(this.world, f, p);
    if (this.world.zone !== "vault") return true;
    if (isKeeper(f) && (!insideWing(p) || p.x * f.x < 0)) return false;
    const v = this.world.vault;
    if (
      v.charge < 1 ||
      (!v.keys.every(Boolean) && Math.abs(f.x) < 12 && f.z < -171)
    )
      return false;
    return true;
  }
  private attack(f: Guardian, live: Explorer[]) {
    const w = this.world,
      boss = f.kind === "overlord",
      ghost = f.kind === "wisp" || f.kind === "seeker";
    f.threat = f.threat.map((n) => n * 0.989);
    f.charged = Math.max(0, f.charged - tick);
    f.slow = Math.max(0, f.slow - tick);
    if (f.burn > 0 && f.hp) {
      f.burn--;
      if (f.burn % 10 === 0) {
        hurt(f, 6);
        this.fx(f, "fire", "hit", 0.7);
      }
    }
    f.moving = false;
    if (
      !w.engaged ||
      !f.hp ||
      (f.slow > 0 && !boss && !isKeeper(f) && !isLord(f))
    )
      return;
    if (w.kingdom) {
      if (f.castRole !== "Wraith") return;
      live = live.filter((p) => this.canTarget(f, p));
      if (!live.length) return;
    }
    if (w.living) {
      live = live.filter(
        (p) =>
          distance(p, f) < (f.aspect === "pilgrim" ? 13 : 18) &&
          this.canTarget(f, p),
      );
      if (f.aspect) {
        this.riftAttack(f, live);
        return;
      }
      if (!live.length) return;
    }
    if (w.zone === "depths") {
      if (isLord(f)) {
        this.abyssAttack(f, live);
        return;
      }
      if (f.kind === "eye") return;
      live = live.filter((a) => exposed(w, f, a));
      if (!live.length) return;
    }
    if (isKeeper(f)) {
      this.wingAttack(f, live);
      return;
    }
    if (w.zone === "vault") {
      if (!this.canTarget(f, live[0])) return;
      live = live.filter(
        (a) => Math.abs(a.x - f.x) < 15 && Math.abs(a.z - f.z) < 16,
      );
      if (!live.length) return;
    }
    // Favor a nearby high damage caster, switch if the target is warded.
    const score = (a: Explorer) =>
      distance(a, f) -
      Math.min(8, f.threat[w.party.indexOf(a)] * 0.05) +
      (a.ward > 0 ? 4 : 0);
    const dest = live.reduce((a, b) => (score(a) < score(b) ? a : b));
    const d = distance(f, dest);
    if ((!boss && d > 13 && !f.threat.some((n) => n > 1)) || d > 24) return;
    f.yaw = Math.atan2(dest.x - f.x, f.z - dest.z);
    if (d > (boss ? 4 : ghost ? 7 : 2.15))
      this.follow(f, dest, boss ? 1.85 : ghost ? 1.65 : 2.65);
    f.y = elevation(f.z);
    f.timer -= tick * (f.slow ? 0.45 : 1);
    if (f.timer > 0) return;
    f.timer = boss ? (w.phase === 2 ? 1.65 : 2.5) : ghost ? 3 : 2.35;
    f.cast = 0.55;
    if (f.kind === "seeker") {
      for (const s of [-1, 0, 1])
        this.bolt(f, -1, f.yaw + s * 0.29, 0, 9, "wind");
    } else if (f.kind === "warden") {
      for (const s of [-1, 1])
        w.marks.push({
          x: dest.x + s * Math.cos(f.yaw) * 1.18,
          z: dest.z + s * Math.sin(f.yaw) * 1.18,
          radius: 1.77,
          delay: 1.12,
          owner: -1,
          element: "earth",
        });
    } else if (boss || (!ghost && d < 3)) {
      for (const a of boss ? live : [dest]) {
        const lead = boss && a.moving ? 0.67 : 0;
        w.marks.push({
          owner: -1,
          x: a.x + lead * Math.sin(a.yaw),
          z: a.z - lead * Math.cos(a.yaw),
          delay: boss ? 1.16 : 0.85,
          radius: boss ? 2.55 : 1.65,
        });
      }
      if (boss && w.phase === 2) {
        w.marks.push({ owner: -1, x: f.x, z: f.z, delay: 1.38, radius: 5 });
      }
    } else
      this.bolt(f, -1, f.yaw, Math.atan2(dest.y - f.y, d), ghost ? 10 : 15);
  }

  step() {
    const w = this.world;
    if (w.result) return;
    w.time += tick;
    w.effects = w.effects.filter((e) => (e.age += tick) < 0.85);
    if (w.cinematic > 0) {
      if (w.kingdom) {
        const cmd = this.inputs.get(w.leader ?? 0);
        K.movie(w, !!cmd?.value.interact);
        this.inputs.clear();
        return;
      }
      w.cinematic = Math.max(0, w.cinematic - tick);
      return;
    }
    const live = w.party.filter((p) => !p.bot && p.hp);
    if (!live.length) {
      w.result = "defeat";
      return;
    }
    const lead = live.reduce((a, b) => (a.z < b.z ? a : b)),
      boss = w.foes[3];
    if (w.zone === "citadel" && w.gate && lead.z < -30) {
      this.descend();
      return;
    }
    if (w.zone === "throne" && !w.phase && lead.z < -33) {
      w.phase = 1;
      w.cinematic = 2.55;
      w.bolts = [];
      w.marks = [];
      this.announce("The Shadow Overlord");
      return;
    }
    if (w.phase === 1 && boss.hp < boss.max * 0.5) {
      w.phase = 2;
      this.announce("Eclipse  ·  Flee the inner circle");
      boss.timer = 0.25;
      this.fx(boss, "lightning", "ultimate", 7);
    }
    const targets = w.foes.filter(
      (f) => f.hp && (f.kind !== "overlord" || w.phase),
    );
    for (const [i, p] of w.party.entries()) {
      if (!p.hp) continue;
      p.cool = p.cool.map((c) => Math.max(0, c - tick));
      p.mana = Math.min(
        100,
        p.mana +
          tick *
            (w.living && plan(w.living.seed).curse === 2 ? 0.5 : 1) *
            (w.zone === "sanctuary"
              ? 35
              : (p.talents.includes(1) ? 10.5 : 6) *
                  (1 + (p.kit?.mana ?? 0) / 100) +
                (p.kit?.insight ? 2 : 0)),
      );
      for (const key of ["ward", "hit", "cast", "roll"] as const)
        p[key] = Math.max(0, p[key] - tick);
      if (!p.bot) {
        const cmd = this.inputs.get(i);
        const v =
          cmd && cmd.expires > w.time ? cmd.value : { ...rest, yaw: p.yaw };
        const oldZone = w.zone;
        this.player(p, i, v);
        if (w.zone !== oldZone || w.result) return;
        v.jump = v.roll = v.interact = false;
        v.skill = -1;
      } else if (w.zone === "sanctuary") {
        const stops = [
          { x: -10, z: -478 },
          { x: -6, z: -486 },
          { x: 7, z: -486 },
          { x: 10, z: -478 },
          { x: 6, z: -472 },
          { x: -6, z: -472 },
        ];
        const to = stops[(i * 2 + Math.floor(w.time / 15)) % stops.length];
        p.moving = false;
        if (distance(p, to) > 1) {
          p.speed = 1.7;
          const { x, z } = p;
          this.follow(p, to, p.speed);
          if (p.moving) p.yaw = Math.atan2(p.x - x, z - p.z);
        }
      } else if (w.engaged) this.companion(p, i, lead, targets);
      const floor = elevation(p.z);
      if (p.vy || p.y > floor + 0.1) {
        p.vy -= 18 * tick;
        p.y += p.vy * tick;
        if (p.y <= floor) {
          p.y = floor;
          p.vy = 0;
        }
      } else p.y = floor;
    }
    for (const f of targets) {
      f.hit = Math.max(0, f.hit - tick);
      f.cast = Math.max(0, f.cast - tick);
      if (w.zone !== "sanctuary") this.attack(f, live);
    }
    w.marks = w.marks.filter((m) => {
      if (m.delay > 0 && m.delay <= tick) {
        for (const p of w.party)
          if (p.hp && distance(p, m) < m.radius && p.y - elevation(p.z) < 0.92)
            hurt(p, 32);
        this.fx(m, m.element ?? "lightning", "nova", m.radius);
      }
      return (m.delay -= tick) > -0.38;
    });
    w.bolts = w.bolts.filter((b) => {
      b.life -= tick;
      for (let j = 0; j < 3; j++) {
        b.x += (b.vx * tick) / 3;
        b.z += (b.vz * tick) / 3;
        b.y += (b.vy * tick) / 3;
        if (
          w.living &&
          b.owner >= 0 &&
          !w.party[b.owner].bot &&
          b.y >= 3.6 &&
          b.y < 8
        ) {
          const wall = cracked(w.living, b);
          if (wall >= 0) {
            this.fracture(wall, b.power);
            return false;
          }
        }
        if (
          b.life <= 0 ||
          b.y < elevation(b.z) ||
          (w.kingdom
            ? !K.open(w.kingdom, b.x, b.z, b.y - 3.6)
            : w.living
              ? !passable(w.living, b.x, b.z, 0)
              : w.zone === "sanctuary"
                ? Math.abs(b.x) > 18 || Math.abs(b.z + 479) > 17
                : w.zone === "depths"
                  ? !inDepths(b.x, b.z) || sealed(w.tide, b.x, b.z)
                  : w.zone === "vault"
                    ? !vaultFloor(b.x, b.z) || locked(w.vault, b.x, b.z)
                    : Math.abs(b.x) > widthAt(b.z)) ||
          (!w.gate && b.z < -30) ||
          pillars.some(([x, z, r]) => Math.hypot(b.x - x, b.z - z) < r)
        ) {
          if (
            w.kingdom &&
            b.owner >= 0 &&
            b.life > 0 &&
            (b.y < 3.6 || K.solid(b.x, b.z, b.y - 3.6))
          )
            this.fx(b, b.element ?? w.party[b.owner].wizard, "impact", 0.64);
          return false;
        }
        const prop = obstacles.findIndex(
          (a, k) => w.props[k] && distance(a, b) < 0.94 && b.y < 3,
        );
        if (prop >= 0) {
          if (b.owner >= 0 && !w.party[b.owner].bot)
            this.crush(prop, b.power, b.owner);
          return false;
        }
        for (const f of b.owner < 0 ? w.party : targets) {
          const large =
            "kind" in f &&
            ((f.castRole && f.castRole !== "Wraith") ||
              f.kind === "overlord" ||
              isKeeper(f) ||
              isLord(f));
          if ("kind" in f && !this.canTarget(f, w.party[b.owner])) continue;
          if (
            !f.hp ||
            distance(f, b) >
              ("castRole" in f && f.castRole === "Dragon"
                ? 3.1
                : large
                  ? 1.55
                  : b.owner < 0
                    ? 0.54
                    : 0.94) ||
            b.y < f.y ||
            b.y > f.y + (large ? 4.65 : 2.38)
          )
            continue;
          if ("kind" in f) this.strike(f, b.owner, b.power);
          else hurt(f, b.power);
          return false;
        }
      }
      return true;
    });
    if (
      !w.gate &&
      w.seals.every(Boolean) &&
      w.foes.slice(0, 3).every((f) => !f.hp)
    ) {
      w.gate = true;
      this.award();
      this.announce("Starvault open  ·  Cross the gate together  ·  +1 talent");
    }
    if (w.kingdom)
      K.reign(w, live, {
        hurt,
        follow: (a, b, s) => this.follow(a, b, s),
        bolt: (a, y, p, n, c) => this.bolt(a, -1, y, p, n, c),
        fx: (a, c, k, r) => this.fx(a, c, k, r),
      });
    if (w.living) this.livingStep(live);
    if (w.zone === "vault") this.vaultProgress(live);
    if (w.zone === "depths") {
      this.shieldKing();
      this.tideProgress();
    }
    if (w.zone === "throne" && w.phase && !boss.hp) this.cathedral();
  }
}
