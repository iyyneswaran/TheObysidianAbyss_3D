// Render fixed snapshots through the real dungeon view in a temporary local
// Vite session. No changes to a running room or to the production client.
import assert from "node:assert/strict";
import { chromium } from "playwright";
import { createServer } from "vite";
import { at, stages, play } from "../src/kingdom";
import { center, plan } from "../src/living";
import { Descent, orders, type CombatClass } from "../src/game";

const server = await createServer({
  server: { host: "127.0.0.1", port: 0, hmr: false, open: false },
});
await server.listen();
try {
  const browser = await chromium.launch({
    channel: "chrome",
    args: ["--enable-gpu"],
  });
  try {
    const page = await browser.newPage({
      viewport: { width: 1440, height: 900 },
    });
    const errors: string[] = [];
    page.on("request", (req) => {
      if (/\/abyss(?:Sky|Ivy|Pav|Relief)\.jpg(?:\?|$)/i.test(req.url()))
        errors.push("Unexpected scene image " + req.url());
    });
    page.on("pageerror", (e) => errors.push(e.message));
    page.on("console", (m) => {
      if (m.type() === "error" || m.text().includes("Debris unavailable"))
        errors.push(m.text().slice(-710));
    });
    await page.goto(server.resolvedUrls!.local[0], {
      waitUntil: "networkidle",
    });
    const game = new Descent();
    const w = game.world;
    game.join(0, "fire", "Ash");
    await page.evaluate(async (state) => {
      const path = "/src/view.ts";
      const { dungeonView } = await import(/* @vite-ignore */ path);
      const root = document.createElement("div");
      root.id = "render-check";
      root.style.cssText = "position:fixed;inset:0;z-index:9999;";
      document.body.append(root);
      const render = dungeonView(
        root,
        () => {
          throw new Error("Unable to load dungeon");
        },
        () => {},
        1,
      );
      const style = document.createElement("style");
      style.textContent = "#render-check canvas{width:100%;height:100%}";
      root.append(style);
      render.camera(0, -0.028);
      render.set({ world: state, slot: 0, code: "SAMPLE" });
      Object.assign(window, { render });
    }, w);
    await page.waitForSelector("#render-check canvas[data-ready]", {
      timeout: 90000,
    });
    const draw = async (name: string, quality: number, angle: number) => {
      await page.evaluate(
        ({ w, angle, quality }) => {
          const view = (window as any).render;
          view.quality(quality);
          view.camera(0, angle);
          view.set({ world: w, slot: 0, code: "SAMPLE" });
        },
        { w, angle, quality },
      );
      await page.waitForTimeout(950);
      if (name)
        await page.screenshot({ path: "docs/" + name + ".jpg", quality: 94 });
    };
    // Exercise every order and each rendering path, including no HDR.
    let counter = 0;
    for (const role of Object.keys(orders) as CombatClass[]) {
      w.party[0].wizard = role;
      w.party[0].cast = 0.27;
      w.effects = [
        {
          id: ++counter,
          kind: "nova",
          color: role,
          age: 0.16,
          x: -1.05,
          z: 27,
          radius: 6,
        },
      ];
      await draw(
        role === "lightning" ? "stormcaller" : "",
        role === "earth" ? 0 : 1,
        -0.038,
      );
    }
    w.effects = [];
    w.party[0].wizard = "fire";
    w.party[0].cast = 0;
    await draw("approach", 2, -0.028);
    w.party[0].z = -40;
    w.party[0].y = 3.6;
    w.foes[3].y = 3.6;
    w.foes[3].cast = 0.2;
    w.gate = true;
    w.phase = 2;
    w.seals = [1, 1];
    w.time = 70;
    w.marks = [{ x: 1.4, z: -43, owner: -1, radius: 2.51, delay: 0.38 }];
    await draw("throne", 1, 0.052);
    await draw("", 3, 0.013);
    const under = new Descent(undefined, true);
    under.join(0, "fire", "Ash");
    under.world.party.forEach((a) => (a.ward = 0));
    Object.assign(w, under.world);
    await draw("starvault", 1, -0.063);
    w.vault.charge = 1;
    for (const [x, z, yaw, label] of [
      [-22, -159, -Math.PI / 2, "foundry"],
      [22, -159, Math.PI / 2, "choir"],
      [0, -178, 0, "echoes"],
    ] as const) {
      w.party[0].x = x;
      w.party[0].z = z;
      w.foes.forEach((f) => (f.yaw = Math.atan2(x - f.x, f.z - z)));
      if (x === 0) w.vault.keys = [true, true];
      await page.evaluate(
        ({ w, yaw }) => {
          const v = (window as any).render;
          v.camera(yaw, -0.043);
          v.set({ world: w, slot: 0, code: "SAMPLE" });
        },
        { w, yaw },
      );
      await page.waitForTimeout(1050);
      await page.screenshot({ path: "docs/" + label + ".jpg", quality: 93 });
    }
    const floor = new Descent(undefined, "depths");
    floor.join(0, "lightning", "Iris");
    Object.assign(w, floor.world);
    w.party.forEach((a) => (a.ward = 0));
    await draw("mirrors", 1, -0.048);
    w.tide.turns.fill(0);
    w.tide.focused = true;
    w.party[0].z = -300;
    w.foes[0].cast = 0.21;
    await draw("widow", 1, 0.024);
    w.tide.widow = true;
    w.party[0].z = -333;
    await draw("crossing", 1, -0.058);
    w.tide.flames.fill(2);
    w.party[0].z = -381;
    w.foes[3].cast = 0.26;
    await draw("nereth", 1, 0.06);
    await draw("", 0, -0.03);
    const rift = new Descent(undefined, "living", 73);
    rift.join(0, "fire", "Ash");
    const map = plan(73),
      rw = rift.world,
      p = rw.party[0];
    rw.party.forEach((a) => (a.ward = 0));
    const show = async (
      label: string,
      yaw: number,
      pitch: number,
      quality = 1,
    ) => {
      await page.evaluate(
        ({ rw, yaw, pitch, quality }) => {
          const view = (window as any).render;
          view.quality(quality);
          view.camera(yaw, pitch);
          view.set({ world: rw, slot: 0, code: "SAMPLE" });
        },
        { rw, yaw, pitch, quality },
      );
      await page.waitForTimeout(700);
      if (label)
        await page.screenshot({
          path: "docs/living-" + label + ".jpg",
          quality: 93,
        });
    };
    const wall = map.walls[0];
    Object.assign(p, { x: wall.x + 3.5, z: wall.z });
    await show("wall", -Math.PI / 2, -0.033);
    const cast = {
      forward: 0,
      side: 0,
      yaw: -Math.PI / 2,
      pitch: 0,
      roll: false,
      run: false,
      jump: false,
      interact: false,
      skill: 4,
    };
    rift.input(0, cast);
    rift.step();
    assert.equal(rw.living!.walls[0], 0);
    rw.effects = [];
    await show("passage", -Math.PI / 2, -0.08);
    const chest = map.chests.find((c) => c.type === "mimic")!;
    Object.assign(p, { x: chest.x - 0.7, z: chest.z + 2.34, cast: 0 });
    // Stage companions behind the shoulder camera for close-ups.
    rw.party
      .slice(1)
      .forEach((a, i) =>
        Object.assign(a, { x: p.x + (i - 1) * 2, z: p.z + 3.6 }),
      );
    await show("chest", 0, -0.212);
    rift.input(0, { ...cast, yaw: 0, skill: -1, interact: true });
    rift.step();
    assert.ok(rw.foes.some((f) => f.aspect === "mimic"));
    rw.effects = [];
    await show("mimic", 0, -0.196);
    const exit = center(map.finish);
    Object.assign(p, { x: exit.x - 0.82, z: exit.z + 5.1 });
    rw.foes[0].hp = rw.foes[1].hp = 0;
    await show("keeper", 0, 0.107);
    await show("", 0, 0.107, 0);
    const realm = new Descent(undefined, "kingdom");
    realm.join(0, "fire", "Ash");
    const kr = realm.world,
      story = kr.kingdom!;
    const capture = async (name: string, angle = 0, quality = 1, yaw = 0) => {
      await page.evaluate(
        ({ kr, angle, quality, yaw }) => {
          const v = (window as any).render;
          v.quality(quality);
          v.camera(yaw, angle);
          v.set({ world: kr, slot: 0, code: "TEST" });
        },
        { kr, angle, quality, yaw },
      );
      await page.waitForTimeout(name === "gate" ? 2400 : 720);
      if (name)
        await page.screenshot({
          path: "docs/kingdom-" + name + ".jpg",
          quality: 92,
        });
    };
    kr.party.forEach((p) => (p.ward = 0));
    story.waiting = false;
    story.scene = -1;
    kr.cinematic = 0;
    Object.assign(kr.party[0], at(0, 0));
    await capture("gate", -0.053, 2);
    Object.assign(kr.party[0], at(4.45, 13));
    await capture("street", 0.076, 1, 0.74);
    Object.assign(kr.party[0], at(2.45, 23.54));
    await capture("road", -0.108, 1, -0.17);
    Object.assign(kr.party[0], at(0, 30));
    story.active = true;
    kr.effects = [
      {
        id: 15,
        kind: "nova",
        x: 1,
        z: kr.foes[0].z + 3,
        color: "fire",
        age: 0.16,
        radius: 3.22,
      },
    ];
    await capture("impact", -0.109);
    kr.foes[0].hit = 0.19;
    await capture("hit", -0.109);
    kr.foes[0].hit = 0;
    kr.effects[0].color = "lightning";
    await capture("thunder", -0.109);
    kr.effects = [];
    story.active = false;
    play(kr, 1);
    kr.cinematic -= 1.7;
    await capture("boss");
    story.scene = -1;
    kr.cinematic = 0;
    story.act = 1;
    kr.foes[0].hp = 0;
    Object.assign(kr.party[0], at(-1.5, 58));
    await capture("river", -0.105);
    Object.assign(kr.party[0], at(1.4, 69));
    await capture("aqueduct", -0.14, 2, 1.04);
    for (let i = 1; i <= 3; i++) {
      story.act = i;
      Object.assign(kr.party[0], at(-1.5, stages[i] - 12));
      play(kr, i + 1);
      kr.cinematic -= 2.4;
      const name = ["", "queen", "archmage", "dragon"][i];
      await capture(name);
      kr.cinematic = 2.7;
      await capture(name + "-close");
      story.scene = -1;
      kr.cinematic = 0;
      story.active = true;
      if (i === 1) {
        story.angle = Math.PI;
        story.gaze = 3;
        await capture("gaze");
        story.gaze = 0;
      }
      if (i === 2) {
        story.victim = 0;
        story.copy = 1;
        story.echo = "fire";
        await capture("echo");
        story.copy = story.victim = -1;
      }
      if (i === 3) {
        story.flight = 1;
        story.beat = 1;
        kr.foes[3].cast = 0.51;
        kr.foes[3].y = 8.5;
        await capture("inferno", 0.25);
        // Allow two Medium adaptation windows and shader compilation after
        // the quality reset so the sample includes sustained fire.
        await page.waitForTimeout(5800);
        const flight = await page.evaluate(async () => {
          const start = await new Promise<number>((resolve) =>
            requestAnimationFrame(resolve),
          );
          let count = 0,
            now = start;
          while (now - start < 3300) {
            now = await new Promise<number>((resolve) =>
              requestAnimationFrame(resolve),
            );
            count++;
          }
          return {
            fps: +((1000 * count) / (now - start)).toFixed(1),
            width: document.querySelector<HTMLCanvasElement>(
              "#render-check canvas",
            )?.width,
          };
        });
        console.log(
          "Abyssal Dragon · sustained fixed flight shot on Medium",
          flight,
        );
        await capture("", 0.245, 0);
      }
      kr.foes[i].hp = 0;
    }
    for (const scene of [5, 6]) {
      story.memories.fill(scene === 5);
      play(kr, scene);
      kr.cinematic -= 2.15;
      await capture(scene === 5 ? "ferry" : "vigil");
      if (scene === 5) {
        kr.cinematic = 2.65;
        await capture("dawn");
      }
    }
    // Leave the procedural floor to exercise instance and actor cleanup.
    await draw("", 1, -0.03);
    await page.evaluate(() => (window as any).render.dispose());
    assert.deepEqual(errors, []);
    console.log(
      "All seven wizard renders, four graphics presets, throne, Starvault, Drowned Cathedral, Living Abyss and Forgotten Kingdom passed",
    );
  } finally {
    await browser.close();
  }
} finally {
  await server.close();
}
