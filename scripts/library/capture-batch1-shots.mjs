#!/usr/bin/env node
import { chromium } from "playwright";
import { mkdirSync } from "node:fs";

const base = process.argv[2] || "http://127.0.0.1:5008";
const out = "/opt/cursor/artifacts";
mkdirSync(out, { recursive: true });

const shots = [
  { name: "vas01-part-b", path: "/ke-toan/chuan-muc-ke-toan/vas-01/", fullPage: false, clip: null, scroll: 99999 },
  { name: "gdlk-hub", path: "/giao-dich-lien-ket/", fullPage: true },
  { name: "nd255-ch1-sidebar", path: "/giao-dich-lien-ket/nghi-dinh-thong-tu/nd255-2026/chuong-1/", fullPage: false },
  { name: "luat-ktdl-consolidated", path: "/kiem-toan/luat-kiem-toan-doc-lap/", fullPage: false },
  { name: "tt200-superseded", path: "/ke-toan/che-do-ke-toan/tt200-2014/", fullPage: false },
];

const browser = await chromium.launch();
for (const mode of [{ w: 1280, h: 900, tag: "desktop" }, { w: 360, h: 800, tag: "mobile360" }]) {
  const ctx = await browser.newContext({ viewport: { width: mode.w, height: mode.h } });
  const page = await ctx.newPage();
  for (const s of shots) {
    await page.goto(base + s.path, { waitUntil: "networkidle" });
    if (s.scroll) await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
    const file = `${out}/${s.name}-${mode.tag}.png`;
    await page.screenshot({ path: file, fullPage: s.fullPage });
    console.log("wrote", file);
  }
  await ctx.close();
}
await browser.close();