import assert from "node:assert/strict";
import { chromium } from "playwright";
import { createServer } from "vite";
const server = await createServer({
  server: { port: 0, host: "127.0.0.1", open: false, hmr: false },
});
await server.listen();
try {
  const browser = await chromium.launch({
    channel: "chrome",
    args: ["--enable-gpu"],
  });
  try {
    const page = await browser.newPage({
      viewport: { width: 1536, height: 816 },
    });
    const errors: string[] = [];
    page.on("pageerror", (e) => errors.push(e.message));
    page.on("console", (m) => {
      if (m.type() === "error") errors.push(m.text().slice(-500));
    });
    await page.goto(server.resolvedUrls!.local[0], {
      waitUntil: "networkidle",
    });
    await page.evaluate(async () => {
      const path = "/tests/turntable.ts";
      const { turntable } = await import(/* @vite-ignore */ path);
      Object.assign(window, { drawPose: await turntable() });
    });
    for (const name of [
      "armory",
      "foes",
      "guards",
      "motion",
      "orders",
      "field",
      "undead",
      "artisans",
      "visors",
    ]) {
      const n = await page.evaluate(
        (name) => (window as any).drawPose(name),
        name,
      );
      assert.ok(n > 1000);
      await page.screenshot({
        path: "docs/cast-" + name + ".jpg",
        quality: 95,
      });
    }
    assert.deepEqual(errors, []);
    console.log("Portrait and motion checks passed");
  } finally {
    await browser.close();
  }
} finally {
  await server.close();
}
