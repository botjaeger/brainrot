#!/usr/bin/env node
// Renders the extension icons from assets/icon.svg (the Hypnobrow mark) in headless Chromium:
//   assets/icon-{16,32,48,128}.png  toolbar and extension-page icons (manifest.json)
//   assets/store-icon-128.png       Chrome Web Store icon: 96 px artwork, 16 px clear padding
// and copies the website's favicon and logo from the same files (site/icon-32.png, site/logo.svg).
// Usage: pnpm icons (first run on a machine: pnpm exec playwright install chromium)

import { copyFileSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { chromium } from "@playwright/test";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const svg = readFileSync(resolve(root, "assets/icon.svg"), "utf8");

const targets = [
  ...[16, 32, 48, 128].map((size) => ({ file: `assets/icon-${size}.png`, size, pad: 0 })),
  { file: "assets/store-icon-128.png", size: 128, pad: 16 },
];

const browser = await chromium.launch();
try {
  for (const { file, size, pad } of targets) {
    const page = await browser.newPage({ viewport: { width: size, height: size } });
    const art = size - 2 * pad;
    const sized = svg.replace("<svg ", `<svg width="${art}" height="${art}" `);
    await page.setContent(
      `<body style="margin:0;background:transparent"><div style="padding:${pad}px;line-height:0">${sized}</div></body>`,
    );
    const png = await page.screenshot({
      omitBackground: true,
      clip: { x: 0, y: 0, width: size, height: size },
    });
    writeFileSync(resolve(root, file), png);
    await page.close();
    console.log(`wrote ${file}`);
  }
} finally {
  await browser.close();
}

copyFileSync(resolve(root, "assets/icon-32.png"), resolve(root, "site/icon-32.png"));
copyFileSync(resolve(root, "assets/icon.svg"), resolve(root, "site/logo.svg"));
console.log("copied site/icon-32.png and site/logo.svg");
