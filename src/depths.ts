import type { Expedition3D, Guardian, Point } from "./game";
import { near, numerals } from "./vault";

// Stone above the tide. Keep footprints shared by Recast, rendering and movement.
export const decks = [
  [0, -272, 28, 28],
  [0, -290, 8, 8],
  [0, -308, 32, 28],
  [0, -325, 8, 6],
  [0, -334, 26, 12],
  [0, -345, 10, 10],
  [0, -356, 26, 12],
  [0, -366, 8, 8],
  [0, -386, 36, 32],
] as const;
export const secrets = [
  [
    [-21, -308, 10, 6],
    [-30, -308, 8, 12],
  ],
  [
    [18, -334, 10, 6],
    [27, -334, 8, 12],
  ],
] as const;
export const footprints = [...decks, ...secrets.flat()];
export const treasure = [
  { x: -30, z: -308 },
  { x: 27, z: -334 },
];
export const treasureNames = ["Pearl of Mercy", "Starless Opal"];
export const screens = [
  { x: -16, z: -308 },
  { x: 13, z: -334 },
];
export const mirrors = [
  { x: -7, z: -268 },
  { x: 7, z: -268 },
  { x: -7, z: -280 },
  { x: 7, z: -280 },
];
export const springs = [-9, -3, 3, 9].map((x) => ({ x, z: -334 }));
export const lamps = springs.map((p) => ({ x: -p.x, z: -356 }));
export const locks = [-290, -325, -366];
export const lords = {
  maw: "Mora, the Bell Widow",
  king: "Nereth, King Below",
};
export const isLord = (f: Guardian) => f.kind === "maw" || f.kind === "king";
export const inDepths = (x: number, z: number) =>
  footprints.some(
    ([a, b, w, h]) => Math.abs(x - a) <= w / 2 && Math.abs(z - b) <= h / 2,
  );
export const dry = (x: number, z: number) =>
  inDepths(x - 0.42, z - 0.42) &&
  inDepths(x + 0.42, z + 0.42) &&
  inDepths(x - 0.42, z + 0.42) &&
  inDepths(x + 0.42, z - 0.42);
export function tideState() {
  return {
    turns: [3, 1, 2, 3],
    focused: false,
    widow: false,
    flames: [0, 0, 0, 0],
    deadline: 0,
    found: [false, false],
    taken: [false, false],
    raisedShield: false,
    waves: 0,
    wards: false,
    strikes: 0,
  };
}
export type Tide = ReturnType<typeof tideState>;
export const aligned = (d: Tide) => d.focused;
export const focusing = (w: Expedition3D, i: number) =>
  !w.tide.turns[i] && !!w.party[i].hp && near(w.party[i], mirrors[i], 2.45);
export const lit = (d: Tide) => d.flames.every((f) => f === 2);
export const pass = (d: Tide, i: number) =>
  i === 0 ? aligned(d) : i === 1 ? d.widow : lit(d);
export const sealed = (d: Tide, x: number, z: number) =>
  Math.abs(x) < 5 &&
  locks.some((g, i) => Math.abs(z - g) < 0.64 && !pass(d, i));
export const inChoir = (p: Point) =>
  p.z < -294 && p.z > -322 && Math.abs(p.x) < 16.5;
export const inCourt = (p: Point) => p.z < -370;
export function exposed(w: Expedition3D, f: Guardian, p: Point) {
  const d = w.tide;
  if (f.kind === "maw") return aligned(d) && inChoir(p);
  if (f.kind === "king" || f.kind === "eye")
    return lit(d) && inCourt(p) && (f.kind === "eye" || !d.wards);
  return aligned(d) && inChoir(p);
}
export function destination(w: Expedition3D, i: number) {
  const p = w.party[i],
    d = w.tide,
    n = numerals[i];
  const niche = treasure.findIndex(
    (c) => c.x * p.x > 0 && Math.abs(p.x) > 16 && Math.abs(p.z - c.z) < 7,
  );
  if (niche >= 0) return [{ ...screens[niche], name: "Return" }];
  if (!aligned(d))
    return !focusing(w, i) ? [{ ...mirrors[i], name: "Mirror " + n }] : [];
  if (!d.widow) return inChoir(p) ? [] : [{ x: 0, z: -302, name: "Bell nave" }];
  if (!lit(d)) {
    if (p.z > -324) return [{ x: 0, z: -331, name: "Lanterns" }];
    if (d.flames[i] === 2) return [];
    if ((d.flames[i] === 1 && p.z > -340) || (d.flames[i] === 0 && p.z < -350))
      return [{ x: 0, z: -345, name: "Cross here" }];
    return [
      {
        ...(d.flames[i] === 1 ? lamps[i] : springs[i]),
        name: (d.flames[i] === 1 ? "Light " : "Flame ") + n,
      },
    ];
  }
  if (!inCourt(p)) return [{ x: 0, z: -378, name: "Sunken throne" }];
  return w.foes
    .filter((f) => f.kind === "eye" && f.hp)
    .map((f) => ({ x: f.x, z: f.z, name: "Break ward" }));
}
export function botTask(w: Expedition3D, i: number) {
  const d = w.tide;
  if (!aligned(d)) return mirrors[i];
  if (!d.widow || lit(d) || !w.party.some((a) => a.hp && !a.bot && a.z < -327))
    return;
  const p = w.party[i],
    carrying = !!d.flames[i];
  // Guide companions over the causeway even without a pathfinder in local tests.
  if (p.z > -328) return { x: 0, z: -331 };
  if (carrying && p.z > -351) return { x: 0, z: -352 };
  if (!carrying && p.z < -339) return { x: 0, z: -338 };
  return carrying ? lamps[i] : springs[i];
}
export function objective(w: Expedition3D, i: number) {
  const d = w.tide,
    p = w.party[i],
    n = numerals[i];
  const title =
    p.z > -290
      ? "Hall of Reflections"
      : p.z > -325
        ? "Bell Nave"
        : p.z > -366
          ? "Vigil Crossing"
          : "Sunken Throne";
  const row = (ok: boolean[]) =>
    ok.map((x, j) => numerals[j] + (x ? " ✓" : " ·")).join("  ");
  const count = d.flames.filter((x) => x === 2).length;
  const goal = !aligned(d)
    ? "Turn the four mirrors"
    : !d.widow
      ? "Defeat the Bell Widow"
      : !lit(d)
        ? "Carry the flames  ·  " + count + "/4"
        : d.wards
          ? "Shatter both coral wards"
          : "Defeat the King Below";
  const sub = !aligned(d)
    ? row(d.turns.map((_, j) => focusing(w, j)))
    : !d.widow
      ? "Dodge the tolling bells"
      : !lit(d)
        ? (d.deadline
            ? Math.ceil(Math.max(0, d.deadline - w.time)) + "s  ·  "
            : "Ready together  ·  ") + row(d.flames.map((f) => f === 2))
        : d.wards
          ? "King shielded"
          : "Treasures  ·  " + d.taken.filter(Boolean).length + "/2";
  let hint = "";
  if (!aligned(d)) {
    hint = !d.turns[i]
      ? focusing(w, i)
        ? "Stay at mirror " + n + " until all four beams align"
        : "Return to mirror " + n + " to focus the beam"
      : near(p, mirrors[i], 2.45)
        ? "G · Turn mirror " + n + " until the beam meets the pearl"
        : "Aim mirror " + n + " at the central pearl";
  } else if (d.widow && !lit(d) && p.z < -324) {
    hint =
      d.flames[i] === 2
        ? "Lantern lit  ·  Help the party cross"
        : d.flames[i] === 1
          ? "Carry your flame to lantern " + n
          : near(p, springs[i], 1.9)
            ? "G · Take flame " + n + "  ·  First pickup starts 14s"
            : "Gather at flame " + n + " before starting";
  }
  for (const [j, at] of treasure.entries())
    if (near(p, at, 2.8) && !d.taken[j]) hint = "G · Claim " + treasureNames[j];
  if (w.cueUntil > w.time && w.cue) hint = w.cue;
  return { title, goal, sub, hint };
}
