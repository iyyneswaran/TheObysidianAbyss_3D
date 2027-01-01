import { chromium } from "playwright";
import { createServer } from "vite";
import { spawn } from "node:child_process";
import { once } from "node:events";
import { writeFileSync, mkdirSync } from "node:fs";
import assert from "node:assert/strict";
mkdirSync(".cache", { recursive: true });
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
      viewport: { width: 1280, height: 720 },
    });
    const err = [];
    page.on("pageerror", (e) => err.push(e.message));
    page.on("console", (m) => {
      if (m.type() === "error") err.push(m.text().slice(-512));
    });
    await page.goto(server.resolvedUrls.local[0], { waitUntil: "networkidle" });
    await page.evaluate(async () => {
      const { reel } = await import("/tools/reel-stage.js");
      window.reel = await reel();
    });
    const test = process.argv.includes("--test");
    const movie = test
      ? null
      : spawn(
          "ffmpeg",
          [
            "-loglevel",
            "error",
            "-y",
            "-framerate",
            "24",
            "-f",
            "image2pipe",
            "-vcodec",
            "mjpeg",
            "-i",
            "pipe:0",
            "-threads",
            "2",
            "-an",
            "-pix_fmt",
            "yuv420p",
            "-movflags",
            "+faststart",
            "-c:v",
            "libx264",
            "-crf",
            "17",
            "-preset",
            "veryfast",
            "docs/obsidian-cast.mp4",
          ],
          { stdio: ["pipe", "ignore", "inherit"], windowsHide: true },
        );
    const exit = movie && once(movie, "exit");
    try {
      for (let i = 0; i < 432; i++) {
        const keep = [
          4, 42, 63, 96, 121, 153, 170, 197, 217, 248, 293, 349, 381, 419,
        ].includes(i);
        const data = await page.evaluate(
          ({ i, save }) => window.reel(i, save),
          { i, save: !test || keep },
        );
        if (data) {
          const b = Buffer.from(data, "base64");
          if (keep) writeFileSync(".cache/reel-" + i + ".jpg", b);
          if (movie && !movie.stdin.write(b)) await once(movie.stdin, "drain");
        }
        if (err.length) throw Error(err.join(" "));
      }
    } finally {
      movie?.stdin.end();
    }
    if (exit) assert.equal((await exit)[0], 0);
    console.log("Motion preview passed", test ? "stills" : "432 frames");
  } finally {
    await browser.close();
  }
} finally {
  await server.close();
}
