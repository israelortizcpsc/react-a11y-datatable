// One-off media capture for the README. Not part of the app build.
// Run with the dev server up on http://localhost:5173.
import { chromium } from 'playwright';
import { PNG } from 'pngjs';
import gifenc from 'gifenc';
const { GIFEncoder, quantize, applyPalette } = gifenc;
import { mkdirSync, writeFileSync } from 'node:fs';

const APP_URL = 'http://localhost:5173/';
const OUT = new globalThis.URL('../docs/', import.meta.url).pathname;
mkdirSync(OUT, { recursive: true });

const wait = (ms) => new Promise((r) => setTimeout(r, ms));

// ---- Static, high-DPI screenshots ----
async function captureStills(browser) {
  const ctx = await browser.newContext({
    viewport: { width: 1180, height: 820 },
    deviceScaleFactor: 2,
  });
  const page = await ctx.newPage();
  await page.goto(APP_URL, { waitUntil: 'networkidle' });

  await page.screenshot({ path: OUT + 'overview.png', fullPage: true });

  // Sort by Cost, descending (click twice: asc -> desc).
  await page.getByRole('button', { name: /Cost/ }).click();
  await page.getByRole('button', { name: /Cost/ }).click();
  await wait(150);
  await page.screenshot({ path: OUT + 'sorted-by-cost.png', fullPage: true });

  // Filter.
  await page.getByRole('searchbox', { name: /Filter/ }).fill('Energy');
  await wait(400); // debounce
  await page.screenshot({ path: OUT + 'filtered.png', fullPage: true });

  await ctx.close();
}

// ---- Animated GIF of an interaction walkthrough ----
async function captureGif(browser) {
  const width = 1000;
  const height = 680;
  const ctx = await browser.newContext({
    viewport: { width, height },
    deviceScaleFactor: 1,
  });
  const page = await ctx.newPage();
  await page.goto(APP_URL, { waitUntil: 'networkidle' });

  const frames = []; // { buf, delay }
  const snap = async (delay) => {
    const buf = await page.screenshot({ fullPage: false });
    frames.push({ buf, delay });
  };

  await snap(1300); // initial view
  await page.getByRole('button', { name: /Cost/ }).click(); // asc
  await wait(120);
  await snap(900);
  await page.getByRole('button', { name: /Cost/ }).click(); // desc
  await wait(120);
  await snap(1300);

  const filter = page.getByRole('searchbox', { name: /Filter/ });
  await filter.click();
  for (const ch of 'Energy') {
    await filter.press(ch);
  }
  await wait(400); // debounce settles
  await snap(1600); // filtered result

  await filter.fill('');
  await wait(400);
  await snap(900); // back to full set

  await page.getByRole('button', { name: /Next page/ }).click();
  await wait(150);
  await snap(900);
  await page.getByRole('button', { name: /Next page/ }).click();
  await wait(150);
  await snap(1600);

  await ctx.close();

  // Encode frames to an animated GIF.
  const enc = GIFEncoder();
  for (const { buf, delay } of frames) {
    const png = PNG.sync.read(buf);
    const data = new Uint8Array(png.data.buffer, png.data.byteOffset, png.data.length);
    const palette = quantize(data, 256);
    const index = applyPalette(data, palette);
    enc.writeFrame(index, png.width, png.height, { palette, delay });
  }
  enc.finish();
  writeFileSync(OUT + 'demo.gif', Buffer.from(enc.bytes()));
}

const browser = await chromium.launch();
try {
  await captureStills(browser);
  await captureGif(browser);
  console.log('Media written to docs/');
} finally {
  await browser.close();
}
