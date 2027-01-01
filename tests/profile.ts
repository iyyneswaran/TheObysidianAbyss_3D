import { chromium } from "playwright";
import assert from "node:assert/strict";
const browser = await chromium.launch({
  channel: "chrome",
  args: ["--enable-gpu"],
});
try {
  const p = await browser.newPage({ viewport: { width: 1440, height: 900 } });
  const run = process.env.RUN || "current";
  assert.match(run, /^[a-zA-Z0-9_-]+$/);
  const kingdom = process.env.CHAPTER === "kingdom";
  const living = process.env.CHAPTER === "living";
  const guild = process.env.CHAPTER === "guild";
  const safe = process.env.CHAPTER === "sanctuary" || guild;
  const vault = process.env.CHAPTER === "vault";
  const tide = process.env.CHAPTER === "depths";
  const q = process.env.PRESET || "1";
  const errors: string[] = [];
  p.on("pageerror", (e) => errors.push(e.message));
  p.on("console", (m) => {
    if (m.type() === "error") errors.push(m.text().slice(-500));
  });
  await p.addInitScript(() => {
    // Count actual submitted triangles, including post passes and shadow maps.
    const gl = WebGL2RenderingContext.prototype as any;
    const stats = ((window as any).stats = { calls: 0, tris: 0 });
    for (const fn of [
      "drawArrays",
      "drawElements",
      "drawArraysInstanced",
      "drawElementsInstanced",
    ]) {
      const call = gl[fn];
      gl[fn] = function (...args: number[]) {
        stats.calls++;
        const tris = args[fn.includes("Arrays") ? 2 : 1] / 3;
        const count = fn.endsWith("Instanced") ? args.at(-1)! : 1;

        if (args[0] === 4) stats.tris += tris * count;
        return call.apply(this, args);
      };
    }
  });
  await p.goto(process.env.URL || "http://127.0.0.1:5192/");
  await p.click("#settings");
  await p.click('[data-q="' + q + '"]');
  await p.click("#close");
  await p.click(safe ? "#haven" : "#begin");
  const shot = async (n: string) => {
    if (guild) {
      const open = await p.locator("dialog[open].ledger").count();
      if (open) {
        const dimensions = await p.evaluate(() => {
          const d = document.querySelector("dialog[open]")!;
          return [
            d.scrollWidth - d.clientWidth,
            d.scrollHeight - d.clientHeight,
          ];
        });
        if (dimensions.some((v) => v > 1))
          console.log("Ledger scrolling", n, dimensions);
      }
    }
    await p.screenshot({ path: "docs/" + run + "-" + n + ".jpg", quality: 93 });
  };
  await p.waitForSelector("#preview canvas");
  await p.waitForTimeout(650);
  if (kingdom) await p.click("#kingdom");
  else if (living) await p.click("#living");
  else if (tide) await p.click("#depths");
  else if (vault) await p.click("#quick");
  await shot("wizard");
  await p.click("#enter");
  await p.waitForSelector("#world canvas[data-ready]", { timeout: 45000 });
  await p.waitForTimeout(kingdom ? 2000 : 4000);
  async function profile(name: string) {
    const values = await p.evaluate(async () => {
      const metrics = (window as any).stats;

      let last = await new Promise<number>((done) =>
          requestAnimationFrame(done),
        ),
        start = last;
      const samples = [];
      metrics.calls = metrics.tris = 0;
      while (last - start < 3300) {
        const now = await new Promise<number>((done) =>
          requestAnimationFrame(done),
        );
        samples.push(now - last);
        last = now;
      }
      samples.sort((a, b) => a - b);
      const n = samples.length;
      return {
        fps: +((1000 * n) / (last - start)).toFixed(1),
        p95ms: Math.round(samples[Math.floor(n * 0.95)]),
        calls: Math.round(metrics.calls / n),
        triangles: Math.round(metrics.tris / n),
        width:
          document.querySelector<HTMLCanvasElement>("#world canvas")?.width,
      };
    });
    console.log(name, values);
  }
  if (kingdom) {
    console.log(errors);
    await shot("intro");
    await profile("Undercity · prologue");
    await shot("ferrier");
    await p.keyboard.press("g");
    await p.waitForSelector("#film[hidden]", {
      state: "attached",
      timeout: 6000,
    });
    await p.waitForTimeout(2200);
    await shot("landing");
    await p.keyboard.press("Tab");
    await p.waitForSelector("#lethara:not([hidden]) svg");
    await shot("map");
    await p.keyboard.press("Tab");
    await p.keyboard.down("Shift");
    await p.keyboard.down("KeyW");
    await p.waitForSelector("#film.story:not([hidden])", { timeout: 10500 });
    await p.keyboard.up("KeyW");
    await p.keyboard.up("Shift");
    await p.waitForTimeout(1970);
    await shot("executioner");
    await p.keyboard.press("g");
    await p.waitForTimeout(350);
    await p.keyboard.down("Digit1");
    await profile("Gallows End · battle");
    await profile("Gallows End · continuing fire");
    await p.keyboard.up("Digit1");
    await shot("battle");
  } else if (living) {
    await p.waitForSelector("#riftmap:not([hidden])");
    await shot("landing");
    await profile("Living Abyss · landing");
    await p.keyboard.press("Tab");
    await p.waitForSelector("#riftmap.open");
    await shot("map");
    await p.keyboard.press("Tab");
    await p.keyboard.down("KeyW");
    await p.keyboard.down("Shift");
    await p.waitForFunction(
      () =>
        document
          .querySelector("#toast")
          ?.textContent?.includes("Bridge breaking"),
      null,
      { timeout: 5500 },
    );
    await p.waitForTimeout(460);
    await shot("shortcut");
    await p.waitForTimeout(1120);
    await p.keyboard.up("Shift");
    await p.keyboard.up("KeyW");
    await profile("Living Abyss · collapse");
    await shot("crossing");
  } else if (safe) {
    p.setDefaultTimeout(12000);
    await shot("landing");
    await profile("Sanctuary · entrance");
    await p.keyboard.press("i");
    await p.waitForSelector(".ledger .bag");
    await shot("inventory");
    assert.match(await p.innerText(".coin"), /80/);
    await p.keyboard.press("Escape");
    await p.keyboard.press("Tab");
    await shot("map");
    await p.keyboard.press("Tab");
    const walk = async (
      key: string,
      axis: string,
      target: number,
      sign: number,
    ) => {
      await p.keyboard.down(key);
      try {
        await p.waitForFunction(
          ({ axis, target, sign }) => {
            const el = document.querySelector<HTMLElement>("#safemap i")!;
            const value = parseFloat(el.style.getPropertyValue(axis));
            return (value - target) * sign >= 0;
          },
          { axis, target, sign },
          { timeout: 7000 },
        );
      } finally {
        await p.keyboard.up(key);
      }
    };
    if (guild) {
      await p.keyboard.press("j");
      await p.waitForSelector(".guildgrid");
      await p.evaluate(async () => {
        const img = new Image();
        img.src = "/keepers.webp";
        await img.decode();
      });
      await shot("journal");
      await p.click('[data-mode="Fellowship"]');
      await p.waitForSelector(".bonds");
      await shot("fellowship");
      assert.equal(await p.locator(".bonds article").count(), 4);
      await p.click('[data-mode="Journal"]');
      assert.equal(await p.locator('[data-action="accept"]').count(), 0);
      await p.keyboard.press("Escape");
      await walk("d", "left", 67, 1);
      await p.keyboard.press("g");
      await p.waitForSelector(".forgegrid");
      await shot("forge");
      await p.click('[data-item="pact"]');
      await shot("legend");
      await p.setViewportSize({ width: 1280, height: 720 });
      await shot("compact");
      await p.click('[data-item="covenant"]');
      await shot("book");
      assert.equal(await p.locator('[data-action="craft"]').count(), 0);
      await p.click('[data-mode="Journal"]');
      await p.waitForSelector('[data-action="accept"][data-id="apprentice"]');
      await shot("compact-journal");
      await p.setViewportSize({ width: 1440, height: 900 });
      await shot("kael");
      await p.click('[data-action="accept"]');
      await p.waitForSelector(".taskfoot strong");
      await p.click('[data-mode="Sunforge"]');
      await p.click('[data-action="craft"][data-id="hearth"]');
      await p.waitForSelector('[data-action="equip"][data-id="hearth"]');
      await p.click('[data-action="equip"]');
      await p.waitForFunction(
        () =>
          document.querySelector(".blueprint button")?.textContent ===
          "Unequip",
      );
      await p.click('[data-mode="Journal"]');
      await p.click('[data-action="claim"]');
      await p.waitForFunction(() =>
        document
          .querySelector(".taskfoot strong")
          ?.textContent?.includes("complete"),
      );
      await shot("reward");
      await p.keyboard.press("Escape");
      await p.keyboard.press("i");
      await p.waitForSelector('.worn [data-item="hearth"]');
      await shot("crafted");
      assert.match(await p.innerText(".coin"), /100/);
      await p.keyboard.press("Escape");
      await walk("a", "left", 57, -1);
      await walk("w", "top", 78, -1);
      await p.keyboard.down("ArrowRight");
      await p.waitForTimeout(745);
      await p.keyboard.up("ArrowRight");
      await p.waitForTimeout(400);
      await shot("hearth");
      await profile("Sunforge · smith and hearth");
      await p.reload();
      await p.click("#haven");
      await p.click("#enter");
      await p.waitForSelector("#world.haven canvas[data-ready]");
      await p.keyboard.press("i");
      await p.waitForSelector('.worn [data-item="hearth"]');
      assert.match(await p.innerText(".coin"), /100/);
      await p.keyboard.press("Escape");
      console.log(
        "Quest accepted, ring crafted, equipped, reward claimed and persisted",
      );
    }
    await walk("w", "top", 57, -1);
    await walk("a", "left", 25, -1);
    await p.keyboard.press("g");
    await p.waitForSelector('[data-action="buy"]');
    await shot("shop");
    if (guild) {
      await p.click('[data-mode="Journal"]');
      await p.click('[data-action="accept"][data-id="twilight"]');
      await p.waitForSelector(".taskfoot strong");
      await shot("mira");
      await p.click('[data-mode="Emporium"]');
    }
    await p.click('[data-action="buy"]');
    await p.waitForSelector('[data-action="equip"][data-id="dawn"]');
    await p.click('[data-action="equip"]');
    await p.waitForSelector('.worn [data-item="dawn"]');
    await p.keyboard.press("Escape");
    await p.waitForTimeout(250);
    await shot("staff");
    await walk("d", "left", 74, 1);
    await p.keyboard.press("g");
    await p.waitForSelector(".archives");
    await shot("archive");
    if (guild) {
      await p.click('[data-mode="Journal"]');
      await p.click('[data-action="accept"][data-id="unison"]');
      await p.waitForSelector(".taskfoot strong");
      await shot("ilyra");
    }
    await p.keyboard.press("Escape");
    await walk("a", "left", 50, -1);
    await p.keyboard.down("Digit1");
    await profile("Sanctuary · casting");
    await p.keyboard.up("Digit1");
    await walk("w", "top", 27, -1);
    await p.keyboard.press("g");
    await p.click("#confirmTravel");
    await p.waitForFunction(() =>
      document.querySelector("#goal small")?.textContent?.includes("Citadel"),
    );
    await p.keyboard.press("m");
    await p.click("#retreat");
    await p.click("#confirmTravel");
    await p.waitForSelector("#world.haven");
    await p.reload();
    await p.click("#haven");
    await p.click("#enter");
    await p.waitForSelector("#world.haven canvas[data-ready]");
    await p.keyboard.press("i");
    await p.waitForSelector('.worn [data-item="dawn"]');
    assert.match(await p.innerText(".coin"), guild ? /35/ : /15/);
    console.log("Trade, equipment, portal, return and saved gear verified");
  } else if (tide) {
    await p.waitForSelector('#atlas[data-zone="depths"]');
    await profile("Hall of Reflections");
    await shot("landing");
    await p.keyboard.press("Tab");
    await shot("map");
    await p.keyboard.press("Tab");
    const move = async (
      key: string,
      axis: "x" | "z",
      goal: number,
      dir: number,
    ) => {
      await p.keyboard.down(key);
      try {
        await p.waitForFunction(
          ({ axis, goal, dir }) => {
            const matrix = (
              document.getElementById("dot0") as unknown as SVGGElement
            ).transform.baseVal.getItem(0).matrix;
            return ((axis === "x" ? matrix.e : matrix.f) - goal) * dir >= 0;
          },
          { axis, goal, dir },
          { timeout: 9000 },
        );
      } finally {
        await p.keyboard.up(key);
      }
    };
    await move("KeyA", "x", -6.72, -1);
    await move("KeyW", "z", -267.75, -1);
    await p.keyboard.press("g");
    await p.waitForFunction(
      () =>
        document.querySelector("#goal span")?.textContent?.includes("Widow"),
      null,
      { timeout: 6500 },
    );
    await move("KeyD", "x", -0.78, 1);
    await p.keyboard.down("Shift");
    await move("KeyW", "z", -302, -1);
    await p.keyboard.up("Shift");
    await p.keyboard.down("Digit1");
    await p.keyboard.press("r");
    await p.waitForTimeout(1450);
    await shot("battle");
    await profile("Bell Widow combat");
    await p.keyboard.up("Digit1");
    const files = await p.evaluate(() =>
      performance
        .getEntriesByType("resource")
        .map((x) => x.name)
        .filter((x) => x.endsWith(".ogg")),
    );
    for (const key of ["ashes-of-dawn", "lanterns-below", "iron-procession"])
      assert.ok(
        files.some((s) => s.includes(key)),
        JSON.stringify(files),
      );
  } else if (vault) {
    await p.waitForSelector("#atlas:not([hidden])");
    await profile("Hall of Accord");
    await shot("landing");
    await p.keyboard.press("Tab");
    const chart = await p.locator("#atlas.open svg").boundingBox();
    assert(
      chart && chart.height > 300 && chart.width > 300,
      "The expanded route map must be readable",
    );
    await shot("map");
    await p.keyboard.press("Tab");
    await p.keyboard.down("KeyA");
    await p.waitForTimeout(790);
    await p.keyboard.up("KeyA");
    await p.keyboard.down("KeyW");
    await p.waitForTimeout(1960);
    await p.keyboard.up("KeyW");
    await p.waitForFunction(
      () => document.querySelector("#goal span")?.textContent?.includes("keys"),
      null,
      { timeout: 9000 },
    );
    await p.keyboard.down("KeyD");
    await p.waitForTimeout(1050);
    await p.keyboard.up("KeyD");
    await p.keyboard.down("Shift");
    await p.keyboard.down("KeyW");
    await p.keyboard.down("Digit1");
    await profile("Meridian bridge");
    await p.keyboard.up("Shift");
    await p.keyboard.up("KeyW");
    await p.keyboard.press("q");
    await p.waitForTimeout(212);
    await shot("battle");
    await profile("Meridian combat");
    await p.keyboard.up("Digit1");
  } else {
    await profile("court");
    await shot("court");
    await p.keyboard.down("Digit1");
    await p.keyboard.press("q");
    await p.waitForTimeout(270);
    await shot("magic");
    await p.keyboard.down("KeyW");
    await p.keyboard.down("Shift");
    await profile("crossing");
    await p.keyboard.up("Shift");
    await p.keyboard.up("KeyW");
    await shot("bridge");
    await p.keyboard.press("f");
    await p.waitForTimeout(180);
    await shot("ultimate");
    await p.keyboard.up("Digit1");
    await p.keyboard.down("ArrowLeft");
    await p.waitForTimeout(690);
    await p.keyboard.up("ArrowLeft");
    await p.waitForTimeout(400);
    await shot("side");
  }
  assert.deepEqual(errors, []);
} finally {
  await browser.close();
}
