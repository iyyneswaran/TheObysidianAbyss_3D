import { z } from "zod";
import { createHash } from "node:crypto";
import { writeFileSync, renameSync, readFileSync, mkdirSync } from "node:fs";
import { join } from "node:path";
import { catalog, novice, type Profile } from "./src/legacy";
import type { CombatClass } from "./src/game";

// A browser holds a random bearer key. Only a one-way digest and the wizard
// order identify a save on disk. No inventory is trusted from the client.
export function identity(key: unknown, order: CombatClass) {
  if (typeof key !== "string" || !/^[a-f0-9]{48}$/.test(key)) return;
  return createHash("sha256")
    .update(key + "." + order)
    .digest("hex");
}
import { quests, startingMaterials, trials } from "./src/guild";
const count = z.number().int().nonnegative();
const rank = z.number().int().min(0).max(3);
const item = z.string().refine((k) => Object.hasOwn(catalog, k));
const record = z.object({
  version: z.literal(1),
  character: z
    .object({
      xp: z.number().int().nonnegative(),
      gold: z.number().int().nonnegative(),
      wins: z.number().int().nonnegative(),
      path: z.number().int().min(-1).max(2),
      owned: z.record(item, rank),
      equipment: z.array(z.union([z.literal(""), item])).length(4),
      discoveries: z.array(z.string()),
      // Version 1 saves from before the Sunforge only gain the starter pouch once.
      materials: z.tuple([count, count, count]).default(startingMaterials),
      contracts: z
        .record(
          z.string().refine((id) => quests.some((q) => q.id === id)),
          z.object({ done: z.array(z.string()), claimed: z.boolean() }),
        )
        .default({}),
      clears: z
        .array(z.string().refine((name) => trials.some((t) => t.name === name)))
        .default([]),
    })
    .refine((p) =>
      p.equipment.every(
        (k, i) => !k || (catalog[k]?.slot === i && Object.hasOwn(p.owned, k)),
      ),
    ),
});
export class SaveStore {
  constructor(private folder = "saves") {
    mkdirSync(folder, { recursive: true });
  }
  private file(id: string) {
    if (!/^[a-f0-9]{64}$/.test(id)) throw Error("Invalid wizard key");
    return join(this.folder, id + ".wizard.json");
  }
  read(id: string): Profile {
    try {
      return record.parse(JSON.parse(readFileSync(this.file(id), "utf8")))
        .character;
    } catch (e) {
      if ((e as NodeJS.ErrnoException).code === "ENOENT") return novice();
      throw e;
    }
  }
  save(id: string, p: Profile) {
    const file = this.file(id);
    // A failed or interrupted write leaves the previous character intact.
    writeFileSync(
      file + ".tmp",
      JSON.stringify(record.parse({ version: 1, character: p })),
      { flush: true, mode: 0o600 },
    );
    renameSync(file + ".tmp", file);
  }
}
