import type { Profile } from "./legacy";

export const residents = {
  shop: {
    name: "Mira",
    title: "The alchemist",
    place: "West · Emporium",
    mode: "Emporium",
    hue: "#ffcf77",
    face: 0,
  },
  archive: {
    name: "Ilyra",
    title: "Keeper of the archive",
    place: "East · Grand Archive",
    mode: "Archive",
    hue: "#9cdfff",
    face: 1,
  },
  forge: {
    name: "Kael",
    title: "Master smith",
    place: "Southeast · Sunforge",
    mode: "Sunforge",
    hue: "#ff9962",
    face: 2,
  },
} as const;
export type Resident = keyof typeof residents;
export function isResident(id?: string): id is Resident {
  return !!id && Object.hasOwn(residents, id);
}
export const reagents = [
  { name: "Ember ore", hue: "#ff9b53", icon: "ore" },
  { name: "Starglass", hue: "#abbdff", icon: "crystal" },
  { name: "Tide pearl", hue: "#73efce", icon: "pearl" },
] as const;
export type Materials = [number, number, number];
export const startingMaterials = (): Materials => [2, 1, 0];
const salvage: Record<string, Materials> = {
  dawn: [1, 0, 0],
  duskSeal: [1, 0, 0],
  bridge: [2, 2, 0],
  axe: [2, 1, 0],
  eyes: [1, 2, 0],
  echoSpell: [2, 2, 1],
  wyrm: [3, 3, 2],
  boat: [1, 2, 1],
  sealA: [1, 1, 0],
  sealB: [1, 1, 0],
  riftCore: [2, 2, 1],
  hunt: [1, 1, 1],
  cache0: [1, 0, 0],
  cache1: [0, 1, 0],
  cache2: [1, 0, 0],
  cache3: [0, 1, 0],
  cache4: [2, 2, 0],
  cache5: [2, 2, 0],
  accord: [0, 1, 0],
  kiln: [3, 0, 0],
  moon: [0, 3, 0],
  bells: [0, 1, 0],
  dusk: [2, 2, 0],
  cofferA: [2, 0, 0],
  cofferB: [0, 2, 0],
  mirrors: [0, 1, 1],
  echo: [1, 1, 2],
  pearl: [0, 0, 2],
  opal: [0, 2, 1],
  crossing: [0, 1, 1],
  crown: [2, 0, 3],
};
export const tasks: Record<string, string> = {
  dawn: "Break the Dawn seal",
  duskSeal: "Break the Dusk seal",
  bridge: "Clear the citadel bridge",
  accord: "Hold all four circles",
  bells: "Solve the Gallery of Echoes",
  dusk: "Defeat the Shadow Overlord",
  mirrors: "Align the four mirrors",
  echo: "Defeat Mora",
  crossing: "Light all four lanterns",
  crown: "Defeat Nereth",
  cofferA: "Claim the Ember Crown",
  cofferB: "Claim the Sapphire Heart",
  craft: "Craft any item at the Sunforge",
};
type Quest = {
  id: string;
  npc: Resident;
  name: string;
  chapter: string;
  text: string;
  end: string;
  steps: string[];
  xp: number;
  gold: number;
  gift: Materials;
};
export const quests: Quest[] = [
  {
    id: "apprentice",
    npc: "forge",
    name: "First fire",
    chapter: "Wizard Sanctuary",
    text: "I left ore and starglass in your pack. Hold them in the flame until the glass starts to sing. A Hearthband is a fine first piece.",
    end: "Hear that clear note? The metal remembers your touch. This hearth is yours whenever you need it.",
    steps: ["craft"],
    xp: 25,
    gold: 20,
    gift: [1, 1, 0],
  },
  {
    id: "twilight",
    npc: "shop",
    name: "Between two suns",
    chapter: "Ashen Citadel",
    text: "The sun is sinking into my bottles. Break both seals in the citadel, and I can draw the last of the light back out.",
    end: "A little dawn for the lamps, a little dusk for the sleepers. I saved the brightest drops for you.",
    steps: ["dawn", "duskSeal"],
    xp: 40,
    gold: 35,
    gift: [3, 0, 0],
  },
  {
    id: "unison",
    npc: "archive",
    name: "Ink of accord",
    chapter: "Starvault",
    text: "This page is blank until four shadows fall across the circles in the Hall of Accord. Take your place and hold it with the others.",
    end: "Four names in one hand. Even the old masters never managed a signature like that.",
    steps: ["accord"],
    xp: 30,
    gold: 25,
    gift: [0, 2, 0],
  },
  {
    id: "relics",
    npc: "shop",
    name: "A heart of ash",
    chapter: "Starvault",
    text: "Varos kept a crown beyond his foundry. Selene hid a heart beyond her choir. Bring their light together and I can brew a cure for stone sleep.",
    end: "The stone birds in the garden have started singing. Take these before they mistake them for seeds.",
    steps: ["cofferA", "cofferB"],
    xp: 65,
    gold: 55,
    gift: [2, 2, 1],
  },
  {
    id: "vigil",
    npc: "archive",
    name: "The missing verse",
    chapter: "Drowned Cathedral",
    text: "A requiem lies hidden in the mirrors. Silence the Bell Widow, then carry the flames across the water so the choir can finish its song.",
    end: "Listen. The last verse is a lullaby. I will copy it down before the tide turns again.",
    steps: ["mirrors", "echo", "crossing"],
    xp: 80,
    gold: 65,
    gift: [0, 2, 2],
  },
  {
    id: "king",
    npc: "forge",
    name: "Salt in the steel",
    chapter: "Drowned Cathedral",
    text: "I made the crown that bound Nereth to the deep. Break his wards and end his reign. Let me melt the last links of that chain.",
    end: "No more crowns. I will forge something that keeps friends together instead.",
    steps: ["crown"],
    xp: 100,
    gold: 80,
    gift: [2, 0, 3],
  },
];
export type Contracts = Record<string, { done: string[]; claimed: boolean }>;
export function status(p: Profile, quest: Quest) {
  const entry = p.contracts[quest.id];
  return !entry
    ? "Available"
    : entry.claimed
      ? "Complete"
      : quest.steps.every((s) => entry.done.includes(s))
        ? "Return"
        : "Active";
}
export function nextQuest(p: Profile, npc?: Resident) {
  const options = quests.filter((q) => !npc || q.npc === npc);
  for (const phase of ["Return", "Available", "Active", "Complete"])
    for (const q of options) if (status(p, q) === phase) return q;
  return options[0];
}
function advance(p: Profile, events: string[]) {
  const ready: string[] = [];
  for (const q of quests) {
    const log = p.contracts[q.id];
    if (!log || status(p, q) !== "Active") continue;
    for (const step of q.steps)
      if (events.includes(step) && !log.done.includes(step))
        log.done.push(step);
    if (status(p, q) === "Return")
      ready.push("Return to " + residents[q.npc].name);
  }
  return ready;
}
function addMaterials(p: Profile, amounts: Materials) {
  const details: string[] = [];
  amounts.forEach((n, i) => {
    p.materials[i] += n;
    if (n) details.push("+" + n + " " + reagents[i].name.toLowerCase());
  });
  return details.join(" · ");
}
export function contract(
  p: Profile,
  op: "accept" | "claim",
  id: string,
  where?: string,
) {
  const q = quests.find((q) => q.id === id);
  if (!q || q.npc !== where) return;
  const phase = status(p, q);
  if (op === "accept" && phase === "Available") {
    p.contracts[id] = { done: [], claimed: false };
    // Never lock a veteran out of the tutorial if all recipes were made first.
    if (
      q.steps.includes("craft") &&
      recipes.some((r) => Object.hasOwn(p.owned, r.id))
    )
      advance(p, ["craft"]);
    return q.name + " accepted · J opens your quest journal";
  }
  if (op === "claim" && phase === "Return") {
    p.contracts[id].claimed = true;
    p.gold += q.gold;
    p.xp += q.xp;
    return [
      q.name,
      "+" + q.xp + " XP",
      "+" + q.gold + " gold",
      addMaterials(p, q.gift),
    ].join(" · ");
  }
}

// These flags only live for the current room's expedition. A chapter skip never
// counts. Each eligible wizard must have shared every listed event in this run.
export const trials = [
  { name: "Ashen Citadel", steps: ["dawn", "duskSeal", "bridge"] },
  { name: "Starvault", steps: ["accord", "bells", "dusk"] },
  { name: "Drowned Cathedral", steps: ["mirrors", "crossing", "crown"] },
] as const;
export class Fellowship {
  private witnesses = new Map<string, Set<string>>();
  record(events: string[], players: string[]) {
    const group = new Set(players);
    const unlocks = new Map<string, string[]>();
    if (group.size < 2) return unlocks;
    for (const event of events) this.witnesses.set(event, group);
    for (const trial of trials) {
      const last = trial.steps[trial.steps.length - 1];
      if (!events.includes(last)) continue;
      const eligible = players.filter((id) =>
        trial.steps.every((s) => this.witnesses.get(s)?.has(id)),
      );
      if (new Set(eligible).size < 2) continue;
      for (const id of eligible)
        unlocks.set(id, [...(unlocks.get(id) ?? []), trial.name]);
    }
    return unlocks;
  }
}
export function rewards(p: Profile, events: string[], clears: string[]) {
  const messages = advance(p, events);
  for (const clear of clears) {
    if (p.clears.includes(clear)) continue;
    p.clears.push(clear);
    const designs = recipes.filter(
      (r) =>
        r.trial === clear ||
        (r.trial === "All three" && p.clears.length === trials.length),
    );
    messages.push("Blueprint · " + designs.map((r) => r.name).join(" & "));
  }
  const found: Materials = [0, 0, 0];
  for (const event of events)
    salvage[event]?.forEach((n, i) => (found[i] += n));
  messages.push(addMaterials(p, found));
  return messages.filter(Boolean).join(" · ");
}

export type Recipe = {
  id: string;
  name: string;
  slot: number;
  tier: number;
  value: number;
  color: number;
  cost: Materials;
  trial?: (typeof trials)[number]["name"] | "All three";
};
export const recipes: Recipe[] = [
  {
    id: "hearth",
    name: "Hearthband",
    slot: 2,
    tier: 1,
    value: 4,
    color: 0xfc683e,
    cost: [2, 1, 0],
  },
  {
    id: "flare",
    name: "Ashen Scepter",
    slot: 0,
    tier: 2,
    value: 10,
    color: 0xff8840,
    cost: [3, 1, 0],
  },
  {
    id: "glint",
    name: "Glassweave",
    slot: 1,
    tier: 2,
    value: 30,
    color: 0x2798a3,
    cost: [1, 3, 0],
  },
  {
    id: "brine",
    name: "Salt Psalter",
    slot: 3,
    tier: 2,
    value: 15,
    color: 0x53d2ce,
    cost: [0, 2, 2],
  },
  {
    id: "pact",
    name: "Oath of Embers",
    slot: 2,
    tier: 3,
    value: 12,
    color: 0xf88932,
    cost: [4, 2, 0],
    trial: "Ashen Citadel",
  },
  {
    id: "aurora",
    name: "Sunfall",
    slot: 0,
    tier: 3,
    value: 17,
    color: 0xffce43,
    cost: [3, 5, 0],
    trial: "Starvault",
  },
  {
    id: "surge",
    name: "Mantle of Tides",
    slot: 1,
    tier: 3,
    value: 46,
    color: 0x0fa590,
    cost: [1, 2, 5],
    trial: "Drowned Cathedral",
  },
  {
    id: "covenant",
    name: "Book of Bonds",
    slot: 3,
    tier: 3,
    value: 20,
    color: 0xb481ff,
    cost: [2, 3, 2],
    trial: "All three",
  },
];
export function known(p: Profile, r: Recipe) {
  return (
    !r.trial ||
    (r.trial === "All three"
      ? trials.every((t) => p.clears.includes(t.name))
      : p.clears.includes(r.trial))
  );
}
export function affordable(p: Profile, r: Recipe) {
  return r.cost.every((n, i) => p.materials[i] >= n);
}
export function craft(p: Profile, id: string, where?: string) {
  const recipe = recipes.find((r) => r.id === id);
  if (
    where !== "forge" ||
    !recipe ||
    !known(p, recipe) ||
    !affordable(p, recipe) ||
    Object.hasOwn(p.owned, id)
  )
    return;
  recipe.cost.forEach((n, i) => (p.materials[i] -= n));
  p.owned[id] = 0;
  const ready = advance(p, ["craft"]);
  return [recipe.name + " forged", ...ready].join(" · ");
}
export function fellowshipSet(p: Profile) {
  return recipes.filter((r) => r.trial && p.equipment[r.slot] === r.id).length;
}
