// 冒烟检查：打开 Demo 的若干路由，收集控制台错误，并截图。
// 用法：node tools/check.mjs [hash1 hash2 ...]   例如：node tools/check.mjs pc/wb/home pc/xg/leave mp
// 选项：--out=<dir> 截图目录（默认 tools/shots）  --w=1600 --h=900  --base=http://localhost:8789/demo/index.html
//       --click="<css selector>"  打开每个路由后点击该元素再截图（可用于打开抽屉）
//       --all-pc  遍历 PC 菜单中的全部页面（只检查报错与“建设中”占位，不截图，除非加 --shots）
import puppeteer from "puppeteer-core";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));
const args = process.argv.slice(2);
const opt = k => { const a = args.find(x => x.startsWith(`--${k}=`)); return a ? a.split("=").slice(1).join("=") : null; };
const flag = k => args.includes(`--${k}`);
const base = opt("base") || "http://localhost:8789/demo/index.html";
const out = opt("out") || path.join(here, "shots");
const W = +(opt("w") || 1600), H = +(opt("h") || 900);
const click = opt("click");
let routes = args.filter(a => !a.startsWith("--"));
fs.mkdirSync(out, { recursive: true });

const browser = await puppeteer.launch({ executablePath: "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome", headless: "new", args: ["--no-sandbox"] });
const page = await browser.newPage();
await page.setViewport({ width: W, height: H, deviceScaleFactor: 1 });
const errors = [];
page.on("console", m => { if (m.type() === "error" || (m.type() === "warning" && m.text().includes("[icon]"))) errors.push(`[${m.type()}] ${m.text()}`); });
page.on("pageerror", e => errors.push(`[pageerror] ${e.message}`));

await page.goto(base, { waitUntil: "load" });
await new Promise(r => setTimeout(r, 400));
if (errors.length) console.log("ERR @ load:\n  " + errors.join("\n  "));

if (flag("all-pc")) {
  const paths = await page.evaluate(() => Object.keys(PC.INDEX));
  routes = paths.map(p => "pc/" + p);
}
if (!routes.length) routes = ["mp", "pc/wb/home", "cockpit", "portal"];

let placeholders = [];
for (const r of routes) {
  const before = errors.length;
  await page.evaluate(h => {
    const [k, ...rest] = h.split("/");
    if (k === "pc" && rest.length && window.PC) { App.go("pc"); PC.open(rest.join("/")); }
    else App.go(k, rest.join("/") || undefined);
  }, r);
  await new Promise(res => setTimeout(res, 250));
  const ph = await page.evaluate(() => { const p = document.querySelector(".pc-page.on"); return p && App.current() === "pc" ? p.innerText.includes("正在建设") : false; });
  if (ph) placeholders.push(r);
  if (click) { try { await page.click(click); await new Promise(res => setTimeout(res, 400)); } catch (e) { errors.push(`[click] ${r}: ${click} not found`); } }
  if (!flag("all-pc") || flag("shots")) {
    const file = path.join(out, r.replace(/[\/?=&]/g, "_") + ".png");
    await page.screenshot({ path: file });
    console.log("shot", path.relative(process.cwd(), file));
  }
  if (errors.length > before) console.log(`ERR @ ${r}:\n  ` + errors.slice(before).join("\n  "));
  if (click) { await page.evaluate(() => document.querySelectorAll(".drawer, .modal, .mask").forEach(e => e.remove())); }
}
if (placeholders.length) console.log("PLACEHOLDER (未实现):", placeholders.join(", "));
console.log(errors.length ? `\n${errors.length} error(s)` : "\nOK: no console errors");
await browser.close();
