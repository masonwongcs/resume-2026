import { chromium } from "playwright";
import { mkdirSync } from "node:fs";

const BASE = "http://localhost:8080";
mkdirSync("shots", { recursive: true });

const browser = await chromium.launch({
  executablePath: "/opt/pw-browsers/chromium-1194/chrome-linux/chrome",
  args: ["--no-sandbox", "--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"],
});

async function run(name, viewport, { mobile = false } = {}) {
  const ctx = await browser.newContext({
    viewport,
    isMobile: mobile,
    hasTouch: mobile,
    deviceScaleFactor: mobile ? 2 : 1,
  });
  const page = await ctx.newPage();
  const errors = [];
  page.on("console", (m) => m.type() === "error" && errors.push(m.text()));
  page.on("pageerror", (e) => errors.push(String(e)));

  await page.goto(BASE, { waitUntil: "networkidle" });
  await page.waitForTimeout(3500); // preloader + hero intro

  await page.screenshot({ path: `shots/${name}-1-hero.png` });

  // scroll through the page in steps
  const total = await page.evaluate(() => document.documentElement.scrollHeight - innerHeight);
  for (const [i, frac] of [0.25, 0.5, 0.75, 1].entries()) {
    await page.evaluate((y) => window.scrollTo(0, y), Math.round(total * frac));
    await page.waitForTimeout(1400);
    await page.screenshot({ path: `shots/${name}-${i + 2}.png` });
  }

  // horizontal overflow check
  const overflow = await page.evaluate(
    () => document.documentElement.scrollWidth - document.documentElement.clientWidth
  );

  console.log(`[${name}] viewport=${viewport.width}x${viewport.height} hOverflow=${overflow}px errors=${errors.length}`);
  errors.forEach((e) => console.log(`  ERROR: ${e}`));
  await ctx.close();
}

await run("desktop", { width: 1440, height: 900 });
await run("mobile", { width: 390, height: 844 }, { mobile: true });
await browser.close();
console.log("done");
