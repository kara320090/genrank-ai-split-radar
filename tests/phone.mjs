import { mkdir } from "node:fs/promises";
import path from "node:path";
import { createRequire } from "node:module";

const require = createRequire(import.meta.url);
let chromium;
try {
  ({ chromium } = require("playwright"));
} catch {
  console.error("Playwright not installed in node_modules. Run via python playwright script or install playwright.");
  process.exit(1);
}

const baseUrl = process.argv[2] || "https://genrank-ai-split-radar.vercel.app";
const widths = [320, 360, 390, 412, 768, 1024, 1440];
const docsDir = path.join(process.cwd(), "docs");

async function main() {
  await mkdir(docsDir, { recursive: true });
  const browser = await chromium.launch({
    executablePath: "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe",
    headless: true,
  });

  const results = [];
  for (const w of widths) {
    const h = w < 600 ? 844 : 900;
    const context = await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 2 });
    const page = await context.newPage();
    await page.goto(baseUrl, { waitUntil: "networkidle", timeout: 45000 });
    await page.waitForTimeout(300);

    const metrics = await page.evaluate(() => {
      const doc = document.documentElement;
      const overflow = Math.max(0, doc.scrollWidth - window.innerWidth);
      const btns = Array.from(document.querySelectorAll("button, a.dl-btn, a.dl-q-pill"));
      const minBtnHeight = btns.length
        ? Math.min(...btns.map((el) => Math.round(el.getBoundingClientRect().height)))
        : 0;
      const inputs = Array.from(document.querySelectorAll("input, select, textarea"));
      const minInputFont = inputs.length
        ? Math.min(...inputs.map((el) => parseFloat(getComputedStyle(el).fontSize)))
        : 16;
      const tableCount = document.querySelectorAll("table").length;
      return { overflow, minBtnHeight, minInputFont, tableCount, scrollH: doc.scrollHeight };
    });

    results.push({ width: w, height: h, ...metrics });

    if (w === 390) {
      const coords = await page.evaluate(() => {
        const pick = (sel) => {
          const el = document.querySelector(sel);
          if (!el) return null;
          const r = el.getBoundingClientRect();
          return { top: Math.round(r.top), bottom: Math.round(r.bottom), height: Math.round(r.height) };
        };
        return {
          topbar: pick(".dl-topbar"),
          title: pick(".dl-title"),
          verdict: pick(".dl-verdict"),
          stage: pick(".dl-stage-wrap"),
          metrics: pick(".dl-metrics-strip"),
          primaryActions: pick(".dl-actions-primary"),
        };
      });
      console.log("390x844 element Y-coords:", JSON.stringify(coords));
      await page.screenshot({ path: path.join(docsDir, "light-mobile.jpg"), type: "jpeg", quality: 88, fullPage: false });
    }

    if (w === 1440) {
      await page.screenshot({ path: path.join(docsDir, "light-home.jpg"), type: "jpeg", quality: 88, fullPage: false });
      // Trigger dark room glare state screenshot
      const darkBtn = page.getByRole("button", { name: "불 끈 어두운 방" });
      if (await darkBtn.count()) {
        await darkBtn.click();
        await page.waitForTimeout(250);
        await page.screenshot({ path: path.join(docsDir, "light-glare.jpg"), type: "jpeg", quality: 88, fullPage: false });
      }
      // Open first lamp detail link
      const detailLink = page.getByRole("link", { name: "상세 사양·AI 언급 보기" });
      if (await detailLink.count()) {
        await detailLink.click();
        await page.waitForLoadState("networkidle");
        await page.waitForTimeout(250);
        await page.screenshot({ path: path.join(docsDir, "light-detail.jpg"), type: "jpeg", quality: 88, fullPage: false });
      }
    }

    await context.close();
  }

  await browser.close();
  console.log("WIDTH_AUDIT:", JSON.stringify(results, null, 2));
  const failed = results.filter((r) => r.overflow > 0 || r.minBtnHeight < 44 || r.minInputFont < 16 || r.tableCount > 0);
  if (failed.length) {
    console.error("AUDIT_FAILED:", JSON.stringify(failed));
    process.exit(1);
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
