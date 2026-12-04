// 打包：把 index.html 中 @bundle 区块里的 css/js 内联，输出单文件 dist/heyuan-demo.html（可离线、可直接发给别人）
// 用法：node tools/bundle.mjs
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");
let html = fs.readFileSync(path.join(root, "index.html"), "utf8");

html = html.replace(/<!-- @bundle:css -->([\s\S]*?)<!-- @end -->/, (_, block) => {
  const css = [...block.matchAll(/href="([^"]+\.css)"/g)].map(m => `/* ${m[1]} */\n` + fs.readFileSync(path.join(root, m[1]), "utf8")).join("\n");
  return `<style>\n${css}\n</style>`;
});
html = html.replace(/<!-- @bundle:js -->([\s\S]*?)<!-- @end -->/, (_, block) => {
  const parts = [];
  for (const m of block.matchAll(/<script(?: src="([^"]+)")?>([\s\S]*?)<\/script>/g)) {
    const code = m[1] ? fs.readFileSync(path.join(root, m[1]), "utf8") : m[2];
    parts.push(`<script>\n/* ${m[1] || "inline"} */\n${code.replace(/<\/script/gi, "<\\/script")}\n</script>`);
  }
  return parts.join("\n");
});
fs.mkdirSync(path.join(root, "dist"), { recursive: true });
const out = path.join(root, "dist", "heyuan-demo.html");
fs.writeFileSync(out, html);
console.log(`bundled -> ${path.relative(process.cwd(), out)} (${(html.length / 1024).toFixed(0)} KB)`);
