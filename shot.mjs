import { chromium } from "playwright";
// usage: node shot.mjs <url> <outPrefix> [scrollSteps]
const url = process.argv[2] || "http://localhost:3000";
const out = process.argv[3] || "shot";
const steps = Number(process.argv[4] || 0); // 0 = just the hero + cursor sweep
const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1 });
const errors = [];
page.on("console", (m) => m.type() === "error" && errors.push("C " + m.text()));
page.on("pageerror", (e) => errors.push("P " + e.message));
try { await page.goto(url, { waitUntil: "load", timeout: 60000 }); } catch (e) { errors.push("GOTO " + e.message); }
// let the loader/intro + first sim frames settle
await page.waitForTimeout(4200);
// sweep the cursor across the entity so cursor-reactivity shows
for (let i = 0; i < 22; i++) {
  await page.mouse.move(720 + Math.sin(i / 3) * 380, 450 + Math.cos(i / 2) * 210);
  await page.waitForTimeout(55);
}
await page.mouse.move(720, 450);
await page.waitForTimeout(700);
await page.screenshot({ path: `${out}-0.png` });
if (steps > 0) {
  const H = await page.evaluate(() => document.body.scrollHeight - window.innerHeight);
  for (let i = 1; i <= steps; i++) {
    await page.evaluate((y) => window.scrollTo(0, y), Math.round((H * i) / (steps + 0.2)));
    await page.waitForTimeout(1100);
    await page.screenshot({ path: `${out}-${i}.png` });
  }
}
console.log("ERRORS:", errors.length ? "\n" + errors.join("\n") : "none");
await browser.close();
