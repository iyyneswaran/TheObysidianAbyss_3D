import { Server, Room, type Client } from "@colyseus/core";
import { WebSocketTransport } from "@colyseus/ws-transport";
import { randomInt } from "node:crypto";
import express from "express";
import { z } from "zod";
import { Descent, orders, type CombatClass } from "./src/game";
import { SaveStore, identity } from "./saves";
import {
  loadout,
  manage,
  award,
  milestones,
  station,
  novice,
  type Profile,
} from "./src/legacy";
import { navigation } from "./src/nav";
import { contract, craft, Fellowship } from "./src/guild";

const saves = new SaveStore(process.env.ABYSS_SAVES || undefined);
const playing = new Set<string>();
const action = z.object({
  op: z.enum(["buy", "equip", "upgrade", "path", "accept", "claim", "craft"]),
  id: z.string().min(1).max(20),
});
const route = await navigation();
const control = z.object({
  yaw: z.number().finite(),
  pitch: z.number().min(-1.35).max(1.35),
  forward: z.number().min(-1).max(1),
  side: z.number().min(-1).max(1),
  run: z.boolean(),
  jump: z.boolean(),
  roll: z.boolean(),
  interact: z.boolean(),
  skill: z.number().int().min(-1).max(4),
});
const codes = new Set<string>();
class Dungeon extends Room {
  maxClients = 4;
  game = new Descent(route);
  slots = new Map<string, number>();
  private start: boolean | "depths" | "sanctuary" | "living" | "kingdom" =
    false;
  private heroes = new Map<string, { profile: Profile; id?: string }>();
  private earned = new Set<string>();
  private fellowship = new Fellowship();
  private leader() {
    this.game.world.leader = this.slots.values().next().value;
  }
  private apply(c: Client, profile: Profile, message: string) {
    const entry = this.heroes.get(c.sessionId)!;
    const slot = this.slots.get(c.sessionId)!;
    if (entry.id) {
      try {
        saves.save(entry.id, profile);
      } catch {
        c.send(
          "notice",
          "Save failed. Check the server disk before continuing.",
        );
        return;
      }
    }
    entry.profile = profile;
    this.game.equip(slot, loadout(profile));
    c.send("personal", {
      profile,
      message,
      saved: !!entry.id,
      role: this.game.world.party[slot].wizard,
    });
  }
  private travel(start: typeof this.start) {
    const old = this.game.world;
    this.start = start;
    this.game = new Descent(route, start);
    this.fellowship = new Fellowship();
    this.earned = new Set(milestones(this.game.world));
    for (const [key, i] of this.slots) {
      this.game.join(i, old.party[i].wizard, old.party[i].name);
      const hero = this.heroes.get(key);
      if (hero) this.game.equip(i, loadout(hero.profile));
    }
    this.leader();
    for (const c of this.clients) this.snapshot(c);
  }
  onCreate(options?: { start?: string }) {
    this.start =
      options?.start === "kingdom"
        ? "kingdom"
        : options?.start === "living"
          ? "living"
          : options?.start === "sanctuary"
            ? "sanctuary"
            : options?.start === "depths"
              ? "depths"
              : options?.start === "vault";
    if (this.start) this.game = new Descent(route, this.start);
    this.earned = new Set(milestones(this.game.world));
    const chars = "ACDEFGHJKMNPQRTUVWXYZ23456789";
    do {
      this.roomId = Array.from(
        { length: 6 },
        () => chars[randomInt(chars.length)],
      ).join("");
    } while (codes.has(this.roomId));
    codes.add(this.roomId);
    this.setPrivate(true);
    this.onMessage("input", (client, msg) => {
      const result = control.safeParse(msg);
      if (result.success)
        this.game.input(this.slots.get(client.sessionId)!, result.data);
    });
    this.onMessage("learn", (client, n) =>
      this.game.learn(this.slots.get(client.sessionId)!, n),
    );
    this.onMessage("gear", (client, data) => {
      const result = action.safeParse(data),
        hero = this.heroes.get(client.sessionId),
        w = this.game.world;
      if (!hero || !result.success || w.result) return;
      const player = w.party[this.slots.get(client.sessionId)!];
      const at = w.zone === "sanctuary" ? station(player)?.kind : undefined;
      const next = structuredClone(hero.profile);
      const { op, id } = result.data;
      const msg =
        op === "accept" || op === "claim"
          ? contract(next, op, id, at)
          : op === "craft"
            ? craft(next, id, at)
            : manage(next, { op, id }, at === "shop", at === "archive");
      if (!msg) {
        client.send(
          "notice",
          "Check your location, quest progress and resources.",
        );
        return;
      }
      this.apply(client, next, msg);
    });
    this.onMessage("reel", (c) => {
      const w = this.game.world;
      if (w.kingdom && this.slots.get(c.sessionId) === w.leader)
        w.kingdom.waiting = false;
    });
    this.onMessage("travel", (c, where) => {
      const i = this.slots.get(c.sessionId)!,
        w = this.game.world;
      if (w.leader !== i) {
        c.send("notice", "Only the party leader can move the group.");
        return;
      }
      if (where === "kingdom" && w.zone === "depths" && w.result === "victory")
        this.travel("kingdom");
      else if (where === "sanctuary" && w.zone !== "sanctuary")
        this.travel("sanctuary");
      else if (
        w.zone === "sanctuary" &&
        station(w.party[i])?.kind === where &&
        ["citadel", "vault", "depths", "living", "kingdom"].includes(where)
      )
        this.travel(
          where === "kingdom"
            ? "kingdom"
            : where === "living"
              ? "living"
              : where === "depths"
                ? "depths"
                : where === "vault",
        );
      else c.send("notice", "Step closer to the portal.");
    });
    this.onMessage("restart", (client) => {
      if (
        !this.game.world.result ||
        this.slots.get(client.sessionId) !== this.game.world.leader
      )
        return;
      this.travel(this.start);
    });
    this.setSimulationInterval(() => {
      if (!this.clients.length || this.game.world.result) return;
      this.game.step();
      const events = milestones(this.game.world).filter(
        (k) => !this.earned.has(k),
      );
      if (events.length) {
        events.forEach((k) => this.earned.add(k));
        // Only connected human seats can witness a shared chapter clear.
        const keyOf = (c: Client) =>
          this.heroes.get(c.sessionId)?.id ?? c.sessionId;
        const unlocks = this.fellowship.record(events, this.clients.map(keyOf));
        for (const c of this.clients) {
          const entry = this.heroes.get(c.sessionId);
          if (!entry) continue;
          const next = structuredClone(entry.profile);
          this.apply(c, next, award(next, events, unlocks.get(keyOf(c))));
        }
      }
      for (const c of this.clients) this.snapshot(c);
    }, 50);
  }
  snapshot(c: Client) {
    c.send("world", {
      world: this.game.world,
      slot: this.slots.get(c.sessionId),
      code: this.roomId,
    });
  }
  onJoin(
    client: Client,
    options: { wizard?: string; name?: string; key?: string },
  ) {
    const i = this.game.world.party.findIndex((a) => a.bot);
    const wizard = Object.hasOwn(orders, options?.wizard ?? "")
      ? (options.wizard as CombatClass)
      : "fire";
    const name =
      String(options?.name ?? "")
        .replace(/[^\p{L}\p{N} _-]/gu, "")
        .trim()
        .slice(0, 16) || orders[wizard][1];
    this.slots.set(client.sessionId, i);
    this.game.join(i, wizard, name);
    this.leader();
    if (options?.key) {
      const requested = identity(options.key, wizard);
      const id = requested && !playing.has(requested) ? requested : undefined;
      let profile = novice();
      if (id) {
        try {
          profile = saves.read(id);
        } catch {
          this.game.leave(i);
          this.slots.delete(client.sessionId);
          this.leader();
          throw new Error(
            "Wizard record could not be opened. Original save preserved.",
          );
        }
      }
      if (id) playing.add(id);
      this.heroes.set(client.sessionId, { id, profile });
      this.game.equip(i, loadout(profile));
      client.send("personal", {
        profile,
        saved: !!id,
        role: wizard,
        message: id
          ? ""
          : "Guest session · Character already in use or storage unavailable",
      });
    }
    this.snapshot(client);
  }
  onLeave(client: Client) {
    const i = this.slots.get(client.sessionId);
    if (i !== undefined) this.game.leave(i);
    this.slots.delete(client.sessionId);
    const hero = this.heroes.get(client.sessionId);
    if (hero?.id) playing.delete(hero.id);
    this.heroes.delete(client.sessionId);
    this.leader();
    if (this.game.world.result)
      for (const c of this.clients) if (c !== client) this.snapshot(c);
  }
  onDispose() {
    codes.delete(this.roomId);
  }
}
const dev = process.argv.includes("--dev");
const vite = dev
  ? await (
      await import("vite")
    ).createServer({
      server: {
        middlewareMode: true,
        // The injected Vite client opens a socket even when HMR is off.
        // Keep it local and separate from the Colyseus game transport.
        hmr: { host: "127.0.0.1" },
        fs: {
          deny: [
            ".env",
            ".env.*",
            "*.{crt,pem}",
            "**/.git/**",
            "**/saves/**",
            "**/*.wizard.json*",
          ],
        },
      },
    })
  : undefined;
const server = new Server({
  transport: new WebSocketTransport({ pingInterval: 6000, pingMaxRetries: 8 }),
  greet: false,
  express: (app) => {
    app.use(vite?.middlewares ?? express.static("dist"));
  },
});
server.define("abyss", Dungeon);
const port = Number(process.env.PORT || 5192);
await server.listen(port, process.env.HOST || "127.0.0.1");
console.log("The Obsidian Abyss · http://localhost:" + port);
