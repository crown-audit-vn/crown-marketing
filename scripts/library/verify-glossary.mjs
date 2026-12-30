#!/usr/bin/env node
/**
 * Static checks for glossary A–Z bars and term order on built library pages.
 */
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import {
  glossaryAzLabelsValid,
  glossaryIndexLetter,
  sortGlossaryTerms,
  viCollator,
} from "./glossary-vi.mjs";

const __dirname = dirname(fileURLToPath(import.meta.url));
const root = join(__dirname, "..", "..");
const LIB = join(root, "sites", "library");
const DATA = join(root, "data", "library", "pages");

const GLOSSARY_PATHS = [
  { path: "/ke-toan/thuat-ngu/", json: "ke-toan__thuat-ngu.json" },
  { path: "/kiem-toan/thuat-ngu/", json: "kiem-toan__thuat-ngu.json" },
];

/** @type {string[]} */
const errors = [];

function outFile(routePath) {
  const clean = routePath.replace(/^\//, "").replace(/\/$/, "");
  return join(LIB, clean, "index.html");
}

for (const { path, json } of GLOSSARY_PATHS) {
  const page = JSON.parse(readFileSync(join(DATA, json), "utf8"));
  const sorted = sortGlossaryTerms(page.terms || []);
  const html = readFileSync(outFile(path), "utf8");

  const azMatch = html.match(/<nav class="[^"]*glossary-az[^"]*"[^>]*>([\s\S]*?)<\/nav>/);
  if (!azMatch) {
    errors.push(`${path}: missing .glossary-az nav`);
    continue;
  }
  if (!html.includes("glossary-layout")) {
    errors.push(`${path}: missing .glossary-layout wrapper`);
  }
  if (!html.includes("glossaryStandardFilter")) {
    errors.push(`${path}: missing standard filter #glossaryStandardFilter`);
  }
  const chipLinks = [...azMatch[1].matchAll(/<a href="#([^"]+)">([^<]+)<\/a>/g)].map((m) => ({
    href: m[1],
    label: m[2],
  }));
  const labels = chipLinks.map((c) => c.label);
  if (!glossaryAzLabelsValid(labels)) {
    errors.push(`${path}: A–Z chip labels out of Vietnamese letter order or use toned duplicates`);
  }
  for (const { href, label } of chipLinks) {
    if (!html.includes(`id="${href}"`)) {
      errors.push(`${path}: chip "${label}" href #${href} has no matching element id`);
    }
    if (href.startsWith("az-")) {
      errors.push(`${path}: legacy az- anchor still used (#${href})`);
    }
  }

  const termHeads = [
    ...html.matchAll(/<section class="glossary-term" id="term-[^"]+"><h2[^>]*>([^<]+)<\/h2>/g),
  ].map((m) => m[1]);
  const termNames = sorted.map((t) => t.term);
  if (termHeads.length !== termNames.length) {
    errors.push(`${path}: ${termHeads.length} rendered terms vs ${termNames.length} in dataset`);
  } else {
    for (let i = 0; i < termNames.length; i++) {
      if (termHeads[i] !== termNames[i]) {
        errors.push(
          `${path}: term sort mismatch at ${i + 1}: html "${termHeads[i]}" vs expected "${termNames[i]}"`
        );
        break;
      }
    }
    for (let i = 1; i < termNames.length; i++) {
      if (viCollator.compare(termNames[i - 1], termNames[i]) > 0) {
        errors.push(`${path}: dataset terms not in vi collator order`);
        break;
      }
    }
  }

  const lettersInBody = [...html.matchAll(/<h2 class="glossary-letter" id="([^"]+)">([^<]+)<\/h2>/g)];
  const expectedLetters = new Set(
    sorted.map((t) => glossaryIndexLetter(t.term)?.anchorId).filter(Boolean)
  );
  for (const id of expectedLetters) {
    if (!html.includes(`id="${id}"`)) {
      errors.push(`${path}: missing letter heading #${id}`);
    }
  }
  if (lettersInBody.length !== expectedLetters.size) {
    errors.push(
      `${path}: expected ${expectedLetters.size} letter sections, found ${lettersInBody.length}`
    );
  }
}

if (errors.length) {
  console.error("verify-glossary failed:");
  errors.forEach((e) => console.error(" ", e));
  process.exit(1);
}
console.log("verify-glossary: OK");