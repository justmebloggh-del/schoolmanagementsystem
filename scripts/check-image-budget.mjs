// Fails when an optimised image in public/images exceeds its budget.
// Hero images (file name starts with "hero") may be 120 KB; others 80 KB.
import { readdirSync, statSync } from "node:fs";
import { join } from "node:path";

const dir = "public/images";
const exts = new Set([".jpg", ".jpeg", ".png", ".webp", ".avif"]);
let bad = 0;
function walk(d) {
  for (const name of readdirSync(d)) {
    const p = join(d, name);
    if (statSync(p).isDirectory()) { walk(p); continue; }
    const ext = name.slice(name.lastIndexOf(".")).toLowerCase();
    if (!exts.has(ext)) continue;
    const kb = statSync(p).size / 1024;
    const limit = name.startsWith("hero") ? 120 : 80;
    if (kb > limit) { console.error(`${p}: ${kb.toFixed(0)} KB exceeds ${limit} KB`); bad++; }
  }
}
walk(dir);
if (bad) process.exit(1);
console.log("Image budget OK");
