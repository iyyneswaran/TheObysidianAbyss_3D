import type { CombatClass, Expedition3D, Point } from "./game";
import { threshold } from "./kingdom";
import { fissure } from "./living";

import {
  fellowshipSet,
  recipes,
  rewards,
  startingMaterials,
  type Contracts,
  type Materials,
} from "./guild";
export const forge = {
  x: 9,
  z: -469,
  name: "Sunforge",
  kind: "forge",
  color: 0xff9351,
  icon: "hammer",
} as const;
export const halls = [
  {
    x: 0,
    z: -494,
    name: "Ashen Citadel",
    kind: "citadel",
    color: 0xff9738,
    icon: "swords",
  },
  {
    x: -9,
    z: -494,
    name: "Starvault",
    kind: "vault",
    color: 0x79beff,
    icon: "star",
  },
  {
    x: 9,
    z: -494,
    name: "Drowned Cathedral",
    kind: "depths",
    color: 0x56ffca,
    icon: "tide",
  },
  {
    x: -13,
    z: -478,
    name: "Mira’s Emporium",
    kind: "shop",
    color: 0xffac4c,
    icon: "coins",
  },
  {
    x: 13,
    z: -478,
    name: "Grand Archive",
    kind: "archive",
    color: 0xd4adff,
    icon: "book",
  },
  {
    x: -9,
    z: -467,
    name: "Practice court",
    kind: "practice",
    color: 0xffce6c,
    icon: "target",
  },
  forge,
  fissure,
  threshold,
] as const;
export const station = (p: Point) =>
  halls.find((a) => Math.hypot(p.x - a.x, p.z - a.z) < 4);
export function garden(x: number, z: number) {
  return (
    Math.abs(x) <= 17.6 &&
    Math.abs(z + 479) <= 16.6 &&
    Math.abs(x) + Math.abs(z + 479) < 29.8 &&
    Math.hypot(Math.abs(x) - 15.38, Math.abs(z + 478) - 9) > 1.68 &&
    ![-488, -473, -465].some(
      (a) => Math.hypot(Math.abs(x) - 4, z - a) < 0.73,
    ) &&
    !halls.some((a, j) =>
      a.kind === "living" || a.kind === "kingdom"
        ? false
        : j < 3
          ? z < a.z + 0.55 && Math.abs(a.x - x) < 3.1
          : a.kind === "forge"
            ? Math.hypot(x - a.x, z - a.z) < 1.86
            : Math.hypot(x - a.x, z - a.z) < 1.21,
    ) &&
    !(Math.abs(x) > 13.7 && Math.abs(z + 478) < 4.1)
  );
}
export const slots = ["Staff", "Robe", "Ring", "Grimoire"] as const;
export const slotIcons = ["staff", "robe", "ring", "book"];
export const rarities = ["Common", "Rare", "Epic", "Legendary", "Mythic"];
export const rarityColors = [
  "#dfcfb4",
  "#85ceff",
  "#d7a2ff",
  "#ffbb58",
  "#fe8195",
];
export const disciplines = [
  { name: "Destruction", text: "+8% spell power", icon: "fire" },
  { name: "Protection", text: "+35 maximum health", icon: "defense" },
  { name: "Insight", text: "+2 mana per second", icon: "star" },
];
export const cacheNames = [
  "Initiate",
  "Scholar",
  "Adept",
  "Magister",
  "Archmage",
];
type Item = {
  name: string;
  slot: number;
  tier: number;
  value: number;
  price: number;
  color: number;
  source: string;
};
export const catalog: Record<string, Item> = {};
function item(
  id: string,
  name: string,
  slot: number,
  tier: number,
  value: number,
  color: number,
  price = 0,
  source = "Mira’s Emporium",
) {
  catalog[id] = { name, slot, tier, value, price, color, source };
}
item("ash", "Ashwood Wand", 0, 0, 2, 0xffb54d, 0, "Initiate’s gift");
item("linen", "Order Mantle", 1, 0, 8, 0xcdd2dd, 0, "Initiate’s gift");
item("signet", "Brass Signet", 2, 0, 2, 0xecaa65, 0, "Initiate’s gift");
item("primer", "Book of Sparks", 3, 0, 4, 0x9fcdff, 0, "Initiate’s gift");
item("dawn", "Dawnpiercer", 0, 1, 7, 0x68ddff, 65);
item("poppy", "Crimson Velvet", 1, 1, 22, 0xa31537, 55);
item("cedar", "Verdant Oath", 1, 2, 31, 0x087361, 125);
item("sun", "Rings of Sol", 2, 1, 5, 0xffbc42, 50);
item("rime", "Frostscript", 3, 1, 10, 0x67cdff, 60);
item("wander", "Wanderer’s Light", 0, 2, 11, 0x56ffb8, 150);
item(
  "gate",
  "Gatekeeper’s Seal",
  2,
  1,
  6,
  0x9fc8f9,
  0,
  "Clear the citadel bridge",
);
item("kiln", "Cinderheart", 0, 2, 13, 0xff6022, 0, "Defeat Varos");
item("moon", "Selene’s Silk", 1, 2, 34, 0x335aff, 0, "Defeat Selene");
item(
  "dusk",
  "Eclipse Codex",
  3,
  3,
  17,
  0xc084ff,
  0,
  "Defeat the Shadow Overlord",
);
item("echo", "Chime of Glass", 2, 3, 10, 0x62eed9, 0, "Defeat Mora");
item("crown", "Crown of the Deep", 0, 4, 18, 0xff367b, 0, "Defeat Nereth");
item(
  "veil",
  "Drowned Regalia",
  1,
  3,
  40,
  0x7e24c4,
  0,
  "Find both Cathedral treasures",
);
item("coal", "Coalbound Pact", 3, 2, 13, 0xff7647, 0, "Claim the Ember Crown");
item("frost", "Ring of Dusk", 2, 2, 8, 0x62cdff, 0, "Claim the Sapphire Heart");
item(
  "starless",
  "Night Atlas",
  3,
  4,
  21,
  0xa873ff,
  0,
  "Find the Starless Opal",
);
for (const r of recipes)
  item(
    r.id,
    r.name,
    r.slot,
    r.tier,
    r.value,
    r.color,
    0,
    r.trial ? "Co-op · " + r.trial + " → Sunforge" : "Craft at the Sunforge",
  );
export type Profile = {
  materials: Materials;
  contracts: Contracts;
  clears: string[];
  xp: number;
  gold: number;
  owned: Record<string, number>;
  equipment: string[];
  path: number;
  wins: number;
  discoveries: string[];
};
export function novice(): Profile {
  return {
    xp: 0,
    gold: 80,
    owned: { ash: 0, linen: 0, signet: 0, primer: 0 },
    equipment: ["ash", "linen", "signet", "primer"],
    path: -1,
    wins: 0,
    discoveries: [],
    materials: startingMaterials(),
    contracts: {},
    clears: [],
  };
}
export const xpFor = (n: number) => (n - 1) * (70 + 10 * n);
export function progress(xp: number) {
  let level = 1;
  while (level < 12 && xp >= xpFor(level + 1)) level++;
  const now = xp - xpFor(level),
    goal = xpFor(level + 1) - xpFor(level);
  return {
    level,
    now,
    goal,
    ratio: level === 12 ? 1 : now / goal,
    title: cacheNames[Math.floor(((level - 1) * 4) / 11)],
  };
}
export const upgradeCost = (id: string, rank: number) =>
  30 + 15 * catalog[id].tier + rank * 35;
export const value = (id: string, rank = 0) =>
  catalog[id].value + rank * [2, 6, 1, 2][catalog[id].slot];
export const describe = (slot: number, n: number) =>
  [
    n + "% spell power",
    n + " health",
    n + "% shorter cooldowns",
    n + "% mana recovery",
  ][slot];
export function loadout(profile: Profile) {
  const set = fellowshipSet(profile);
  const { level } = progress(profile.xp),
    path = profile.path;
  const [staff, robe, ring, book] = profile.equipment.map((id) =>
    id ? value(id, profile.owned[id]) : 0,
  );
  return {
    level,
    staff: profile.equipment[0],
    robe: profile.equipment[1],
    power:
      staff + (set === 4 ? 10 : 0) + (level - 1) * 2 + (path === 0 ? 8 : 0),
    life: robe + (set === 4 ? 20 : 0) + (level - 1) * 4 + (path === 1 ? 35 : 0),
    haste: ring,
    mana: book + (set >= 2 ? 12 : 0),
    insight: path === 2,
  };
}
export type Kit = ReturnType<typeof loadout>;
export type Action = { op: "equip" | "buy" | "upgrade" | "path"; id: string };
export function manage(
  p: Profile,
  a: Action,
  shop: boolean,
  archive: boolean,
): string | undefined {
  const id = a.id;
  if (a.op === "path") {
    if (
      !archive ||
      progress(p.xp).level < 2 ||
      !["0", "1", "2"].includes(id) ||
      p.path === +id
    )
      return;
    p.path = +id;
    return disciplines[p.path].name + " attuned";
  }
  if (!Object.hasOwn(catalog, id)) return;
  const t = catalog[id],
    owned = Object.hasOwn(p.owned, id);
  if (a.op === "buy" && shop && !owned && t.price > 0 && t.price <= p.gold) {
    p.gold -= t.price;
    p.owned[id] = 0;
    return t.name + " added to inventory";
  }
  if (!owned) return;
  if (a.op === "equip") {
    const putOn = p.equipment[t.slot] !== id;
    p.equipment[t.slot] = putOn ? id : "";
    return t.name + (putOn ? " equipped" : " removed");
  }
  if (a.op === "upgrade" && shop && p.owned[id] < 3) {
    const cost = upgradeCost(id, p.owned[id]);
    if (p.gold < cost) return;
    p.gold -= cost;
    p.owned[id]++;
    return t.name + " +" + p.owned[id];
  }
}
const prizes: Record<string, [string, number, number, string?]> = {
  dawn: ["Dawn seal", 45, 15],
  duskSeal: ["Dusk seal", 45, 15],
  sealA: ["Amber guardian", 55, 25],
  sealB: ["Azure guardian", 55, 25],
  riftCore: ["Riftkeeper", 150, 85],
  hunt: ["Wandering lord", 110, 65],
  cache0: ["Abyssal cache", 15, 20],
  cache1: ["Abyssal cache", 15, 20],
  cache2: ["Abyssal cache", 15, 20],
  cache3: ["Abyssal cache", 15, 20],
  cache4: ["Hidden hoard", 35, 45],
  cache5: ["Hidden hoard", 35, 45],
  bridge: ["Bridge cleared", 60, 25, "gate"],
  accord: ["Hall of Accord", 35, 15],
  kiln: ["Varos", 100, 45, "kiln"],
  moon: ["Selene", 100, 45, "moon"],
  cofferA: ["Ember Crown", 25, 25, "coal"],
  cofferB: ["Sapphire Heart", 25, 25, "frost"],
  bells: ["Four voices", 50, 25],
  dusk: ["Shadow Overlord", 145, 70, "dusk"],
  mirrors: ["Mirror lock", 45, 20],
  echo: ["Bell Widow", 135, 65, "echo"],
  pearl: ["Pearl of Mercy", 40, 30],
  opal: ["Starless Opal", 40, 30, "starless"],
  veil: ["Hidden chambers", 30, 15, "veil"],
  crossing: ["Vigil Crossing", 65, 30],
  axe: ["Blind Executioner", 110, 55],
  eyes: ["Thousand-Eyed Queen", 135, 65],
  echoSpell: ["Fallen Archmage", 165, 75],
  wyrm: ["Abyssal Dragon", 260, 150],
  boat: ["Last crossing", 90, 85],
  crown: ["King Below", 210, 110, "crown"],
};
export function milestones(w: Expedition3D) {
  if (w.zone === "sanctuary") return [];
  if (w.kingdom)
    return [
      !w.foes[0].hp && "axe",
      !w.foes[1].hp && "eyes",
      !w.foes[2].hp && "echoSpell",
      !w.foes[3].hp && "wyrm",
      w.kingdom.memories.every(Boolean) && "boat",
    ].filter((v): v is string => !!v);
  if (w.living)
    return [
      !w.foes[0].hp && "sealA",
      !w.foes[1].hp && "sealB",
      !w.foes[2].hp && "riftCore",
      w.foes.some((f) => f.aspect === "pilgrim" && !f.hp) && "hunt",
      ...w.living.chests.map((state, i) => state === -1 && "cache" + i),
    ].filter((s): s is string => !!s);
  const v = w.vault,
    d = w.tide;
  return [
    w.seals[0] && "dawn",
    w.seals[1] && "duskSeal",
    w.gate && "bridge",
    v.charge >= 1 && "accord",
    v.keys[0] && "kiln",
    v.keys[1] && "moon",
    v.loot[0] && "cofferA",
    v.loot[1] && "cofferB",
    v.played === 4 && "bells",
    w.zone === "depths" && "dusk",
    d.focused && "mirrors",
    d.widow && "echo",
    d.taken[0] && "pearl",
    d.taken[1] && "opal",
    d.taken.every(Boolean) && "veil",
    d.flames.every((f) => f === 2) && "crossing",
    w.result === "victory" && "crown",
  ].filter((k): k is string => !!k);
}
export function award(p: Profile, events: string[], clears: string[] = []) {
  const before = progress(p.xp).level;
  let gold = 0,
    xp = 0;
  const drops: string[] = [];
  for (const event of events) {
    const [, points, coins, id] = prizes[event];
    xp += points;
    gold += coins;
    if (!p.discoveries.includes(event)) p.discoveries.push(event);
    if (event === "crown") p.wins++;
    if (id) {
      if (Object.hasOwn(p.owned, id)) gold += 25;
      else {
        p.owned[id] = 0;
        drops.push(catalog[id].name);
      }
    }
  }
  p.xp += xp;
  p.gold += gold;
  const level = progress(p.xp).level;
  return [
    level > before ? "Level " + level : "",
    drops.join(" · ") || prizes[events[0]][0],
    "+" + xp + " XP",
    "+" + gold + " gold",
    rewards(p, events, clears),
  ]
    .filter(Boolean)
    .join(" · ");
}
export type Personal = {
  profile: Profile;
  message: string;
  saved: boolean;
  role: CombatClass;
};
