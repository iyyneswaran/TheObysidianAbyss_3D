import type { Expedition3D, Point, Guardian } from "./game";

// All positions are shared by the renderer, the map, Recast and server collision.
// The separated floor is entered and exited as a party, with no extra room join.
export const terraces = [
  // center x,z, width, depth
  [0, -129, 24, 26],
  [0, -146, 8, 8],
  [0, -159, 20, 18],
  [-15, -159, 10, 8],
  [15, -159, 10, 8],
  [-32, -159, 24, 26],
  [32, -159, 24, 26],
  [-32, -176, 6, 8],
  [32, -176, 6, 8],
  [-32, -186, 14, 12],
  [32, -186, 14, 12],
  [0, -173, 8, 10],
  [0, -188, 24, 20],
  [0, -203, 8, 10],
  [0, -214, 16, 12],
] as const;
export const gates = [-145, -171, -201];
export const plates = [
  { x: -5, z: -130 },
  { x: 5, z: -130 },
  { x: -5, z: -137 },
  { x: 5, z: -137 },
];
export const bells = [
  { x: -6, z: -184 },
  { x: 6, z: -184 },
  { x: -6, z: -193 },
  { x: 6, z: -193 },
];
export const coffers = [
  { x: -32, z: -186 },
  { x: 32, z: -186 },
];
export const exit = { x: 0, z: -215 };
export const numerals = ["I", "II", "III", "IV"];
export const tones = [0xffaf47, 0x50daff, 0x79ffad, 0xd69aff];
export const vaultNames = {
  forge: "Varos, the Kiln King",
  oracle: "Selene, the Star Eater",
};
export const vaultPiers = [-32, 32].flatMap((x) =>
  [-8, 8].flatMap((dx) => [-8, 8].map((dz) => ({ x: x + dx, z: -159 + dz }))),
);
export function vaultFloor(x: number, z: number) {
  return terraces.some(
    ([cx, cz, w, d]) => Math.abs(x - cx) <= w / 2 && Math.abs(z - cz) <= d / 2,
  );
}
export function vaultClear(x: number, z: number) {
  return (
    vaultFloor(x - 0.5, z - 0.5) &&
    vaultFloor(x + 0.5, z - 0.5) &&
    vaultFloor(x - 0.5, z + 0.5) &&
    vaultFloor(x + 0.5, z + 0.5) &&
    vaultPiers.every((c) => (c.x - x) ** 2 + (c.z - z) ** 2 > 1.35 ** 2)
  );
}
export function vaultState() {
  return {
    held: [false, false, false, false],
    charge: 0,
    keys: [false, false],
    loot: [false, false],
    sequence: [2, 0, 3, 1],
    played: 0,
    nextNote: 0,
  };
}
export type Vault = ReturnType<typeof vaultState>;
export function unlocked(v: Vault, i: number) {
  return i === 0
    ? v.charge >= 1
    : i === 1
      ? v.keys.every(Boolean)
      : v.played === 4;
}
export function locked(v: Vault, x: number, z: number) {
  return (
    Math.abs(x) < 5 &&
    gates.some((g, i) => Math.abs(z - g) < 0.65 && !unlocked(v, i))
  );
}
export function puzzle(v: Vault) {
  return v.charge < 1
    ? plates
    : v.keys.every(Boolean) && v.played < 4
      ? bells
      : undefined;
}
export function isKeeper(f: Guardian) {
  return f.kind === "forge" || f.kind === "oracle";
}

export function district(p: Point) {
  if (p.z > -146) return "Hall of Accord";
  if (Math.abs(p.x) > 19)
    return p.z < -172
      ? "The Reliquary"
      : p.x < 0
        ? "The Ember Foundry"
        : "The Crystal Choir";
  if (p.z < -201) return "The Astral Crossing";
  if (p.z < -171) return "Gallery of Echoes";
  return "The Meridian";
}
export function insideWing(p: Point) {
  return Math.abs(p.x) > 19 && p.z >= -172;
}
export function near(a: Point, b: Point, r: number) {
  return (a.x - b.x) ** 2 + (a.z - b.z) ** 2 < r * r;
}
export function onRune(p: Expedition3D["party"][number], site: Point) {
  return !!p.hp && near(p, site, 1.74) && p.y < 3.91;
}
export function destinations(
  w: Expedition3D,
  i: number,
): ({ name: string } & Point)[] {
  const p = w.party[i],
    v = w.vault;
  if (v.charge < 1) return [{ ...plates[i], name: "Stand on " + numerals[i] }];
  if (!v.keys.every(Boolean)) {
    const targets = [];
    if (Math.abs(p.x) > 18 && v.keys[+(p.x > 0)] && !v.loot[+(p.x > 0)])
      targets.push({ ...coffers[+(p.x > 0)], name: "Optional relic" });
    if (Math.abs(p.x) > 18 && !v.keys[+(p.x > 0)]) return [];
    if (Math.abs(p.x) > 18 || p.z > -146)
      targets.push({ x: 0, z: -159, name: "Meridian" });
    else {
      if (!v.keys[0]) targets.push({ x: -32, z: -159, name: "Foundry" });
      if (!v.keys[1]) targets.push({ x: 32, z: -159, name: "Choir" });
    }
    return targets;
  }
  if (Math.abs(p.x) > 11) {
    const j = +(p.x > 0);
    if (p.z < -172)
      return [{ x: p.x > 0 ? 32 : -32, z: -159, name: "Return to bridge" }];
    return [
      { x: 0, z: -159, name: "Meridian" },
      ...(!v.loot[j] ? [{ ...coffers[j], name: "Optional relic" }] : []),
    ];
  }
  if (v.played < 4) return [{ ...bells[i], name: "Chime " + numerals[i] }];
  return [{ ...exit, name: "Throne portal" }];
}
