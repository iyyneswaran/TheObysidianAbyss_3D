import { chromium } from "playwright";
import assert from "node:assert/strict";
const browser = await chromium.launch({
  channel: "chrome",
  args: ["--enable-gpu"],
});
try {
  const page = await browser.newPage({
    viewport: { width: 1440, height: 900 },
  });
  page.setDefaultTimeout(60000);
  const errors: string[] = [];
  page.on("pageerror", (e) => {
    console.error(e);
    errors.push(e.message);
  });
  page.on("console", (m) => {
    if (m.type() === "error" || m.text().includes("Debris unavailable"))
      errors.push(m.text().slice(0, 500));
  });
  await page.addInitScript(() => {
    const connect = AudioNode.prototype.connect as any;
    const meters: AnalyserNode[] = [];
    Object.assign(window, { meters });
    AudioNode.prototype.connect = function (
      this: AudioNode,
      to: AudioNode,
      ...args: any[]
    ) {
      if (this instanceof GainNode && to instanceof AudioDestinationNode) {
        const meter = this.context.createAnalyser();
        meter.fftSize = 1024;
        connect.call(this, meter);
        meters.push(meter);
      }
      return connect.call(this, to, ...args);
    } as any;
  });
  const sample = async () =>
    page.evaluate(() =>
      ((window as any).meters as AnalyserNode[]).map((m) => {
        const a = new Float32Array(m.fftSize);
        m.getFloatTimeDomainData(a);
        return Math.max(...a.map(Math.abs));
      }),
    );
  await page.goto(process.env.URL || "http://127.0.0.1:5192/", {
    waitUntil: "networkidle",
  });
  const shot = (name: string) =>
    page.screenshot({
      path: "docs/" + name + ".jpg",
      quality: 91,
      timeout: 60000,
    });
  await shot("title");
  await page.click("#settings");
  const slider = async (id: string, n: number) =>
    page.locator("#" + id).evaluate((el, n) => {
      (el as HTMLInputElement).value = String(n);
      el.dispatchEvent(new Event("input", { bubbles: true }));
      el.dispatchEvent(new Event("change", { bubbles: true }));
    }, n);
  await slider("music", 63);
  await slider("effects", 0);
  await page.waitForTimeout(1350);
  let [fx, music] = await sample();
  assert.ok(fx < 0.0001 && music > 0.0001, JSON.stringify({ fx, music }));
  await page.reload({ waitUntil: "networkidle" });
  await page.click("#settings");
  assert.equal(await page.inputValue("#music"), "63");
  assert.equal(await page.inputValue("#effects"), "0");
  await slider("music", 0);
  await page.waitForTimeout(500);
  await slider("effects", 57);
  await page.waitForTimeout(180);
  [fx, music] = await sample();
  assert.ok(fx > 0.0001 && music < 0.0001, JSON.stringify({ fx, music }));
  await slider("music", 42);
  await page.click("#muteMix");
  await page.waitForTimeout(480);
  assert.ok((await sample()).every((v) => v < 0.0001));
  await page.click("#muteMix");
  await page.waitForTimeout(360);
  assert.equal(await page.inputValue("#music"), "42");
  assert.equal(await page.inputValue("#effects"), "57");
  await shot("sound-settings");
  console.log(
    "Music and effects have independent audio, mute and saved levels",
  );
  await page.click('[data-q="1"]');
  await page.click("#close");
  await page.click("#join");
  await page.click("#enter");
  assert.match(await page.innerText("#status"), /code/);
  await page.click("#back");
  await page.click("#begin");
  await page.waitForSelector("#preview canvas");
  await page.waitForTimeout(1600);
  await shot("wizard");
  await page.click("#inspect-robe");
  await page.waitForTimeout(820);
  assert.equal(
    await page.innerText("#inspect-robe").then((s) => s.toLowerCase()),
    "full outfit",
  );
  await shot("wizard-close");
  const bounds = (await page.locator("#preview canvas").boundingBox())!;
  await page.mouse.move(
    bounds.x + bounds.width * 0.55,
    bounds.y + bounds.height * 0.45,
  );
  await page.mouse.down();
  await page.mouse.move(
    bounds.x + bounds.width * 0.32,
    bounds.y + bounds.height * 0.45,
    { steps: 8 },
  );
  await page.mouse.up();
  await page.click("#inspect-robe");
  await page.waitForTimeout(720);
  await page.click("#enter");
  await page.waitForSelector("#world canvas[data-ready]", { timeout: 90000 });
  await page.waitForSelector("#loading", { state: "hidden" });
  await page.waitForTimeout(1000);
  const frames = await page.evaluate(async () => {
    const first = performance.now();
    let frames = 0;
    do {
      await new Promise(requestAnimationFrame);
      frames++;
    } while (performance.now() < first + 2500);
    return Math.round((1000 * frames) / (performance.now() - first));
  });
  console.log("Court animation frames / second", frames);
  await shot("court-medium");
  await page.keyboard.press("p");
  await page.waitForSelector("#roster");
  console.log("Party", await page.innerText("#roster"));
  await page.click("#close");
  await page.keyboard.down("w");
  await page.waitForTimeout(1100);
  await page.keyboard.up("w");
  await page.keyboard.press("q");
  await page.keyboard.press("e");
  await page.waitForTimeout(650);
  assert.ok(
    Number(await page.innerText("#skills div:nth-child(3) output")) > 0,
  );
  await shot("combat");
  await page.keyboard.press("f");
  await page.keyboard.press("t");
  await page.waitForSelector("#talent0");
  await page.keyboard.press("Escape");
  await page.keyboard.press("m");
  await page.click("#leave");
  await page.waitForSelector("#home");
  assert.deepEqual(errors, []);
  console.log("Browser flow passed");
} finally {
  await browser.close();
}
