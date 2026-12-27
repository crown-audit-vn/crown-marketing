#!/usr/bin/env node
import { chromium } from "playwright";
import { mkdirSync } from "node:fs";

const base = (process.argv[2] || "http://127.0.0.1:5008").replace(/\/$/, "");
const out = "/opt/cursor/artifacts";
mkdirSync(out, { recursive: true });

const pages = [
  "/ke-toan/chuan-muc-ke-toan/",
  "/kiem-toan/chuan-muc-kiem-toan/",
  "/ke-toan/",
  "/ke-toan/che-do-ke-toan/tt99-2025/bctc/",
  "/ke-toan/che-do-ke-toan/tt99-2025/so-sanh-tt200/",
  "/giao-dich-lien-ket/",
];

const viewports = [
  ["desktop", 1440, 900],
  ["mobile", 390, 844],
];

const browser = await chromium.launch({ headless: true });
for (const [tag, w, h] of viewports) {
  const page = await browser.newPage({ viewport: { width: w, height: h } });
  for (const path of pages) {
    await page.goto(base + path, { waitUntil: "networkidle" });
    const slug = path.replace(/^\/|\/$/g, "").replace(/\//g, "-") || "home";
    const file = `layout-${tag}-${slug}.png`;
    await page.screenshot({ path: `${out}/${file}`, fullPage: true });
    console.log("saved", file);
  }
  await page.close();
}
await browser.close();