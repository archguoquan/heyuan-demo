// 从 tools/icons.txt 读取图标名（Remix Icon 名称，不带 ri- 前缀，如 "file-list-3-line"），
// 生成 js/core/icons.js（内联 path 数据，零外部依赖）。
// 用法：node tools/build-icons.mjs
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));
const vendor = path.join(here, "vendor", "remixicon");
const listFile = path.join(here, "icons.txt");
const out = path.join(here, "..", "js", "core", "icons.js");

const index = {};
for (const cat of fs.readdirSync(vendor)) {
  const dir = path.join(vendor, cat);
  if (!fs.statSync(dir).isDirectory()) continue;
  for (const f of fs.readdirSync(dir)) if (f.endsWith(".svg")) index[f.slice(0, -4)] = path.join(dir, f);
}

const names = [...new Set(fs.readFileSync(listFile, "utf8").split(/\s+/).map(s => s.trim().replace(/^ri-/, "")).filter(Boolean))].sort();
const map = {};
const missing = [];
for (const n of names) {
  const file = index[n];
  if (!file) { missing.push(n); continue; }
  const svg = fs.readFileSync(file, "utf8");
  map[n] = svg.replace(/^.*?<svg[^>]*>/s, "").replace(/<\/svg>\s*$/s, "");
}
const js = `/* 自动生成：node tools/build-icons.mjs — 请勿手改。图标来源 Remix Icon (Apache-2.0) */
window.ICON_PATHS = ${JSON.stringify(map)};
`;
fs.writeFileSync(out, js);
console.log(`icons: ${Object.keys(map).length} written -> ${path.relative(process.cwd(), out)}`);
if (missing.length) { console.error("MISSING:", missing.join(", ")); process.exitCode = 1; }
