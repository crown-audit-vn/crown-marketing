#!/usr/bin/env node
import { chromium } from "playwright";
import { mkdirSync } from "node:fs";

const base = (process.argv[2] || "http://127.0.0.1:5008").replace(/\/$/, "");
const out = "/opt/cursor/artifacts";
mkdirSync(out, { recursive: true });

const shots = [
  ["mobile-home.png", "/", 390, 844],
  ["mobile-ke-toan.png", "/ke-toan/", 390, 844],
  ["mobile-b01.png", "/ke-toan/che-do-ke-toan/tt99-2025/bctc/b01-dn/", 360, 800],
];

const browser = await chromium.launch({ headless: true });
for (const [file, path, w, h] of shots) {
  const page = await browser.newPage({ viewport: { width: w, height: h } });
  await page.goto(base + path, { waitUntil: "networkidle" });
  await page.screenshot({ path: `${out}/${file}` });
  console.log("saved", file);
}
await browser.close();