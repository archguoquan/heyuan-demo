// 打包：把 index.html 中 @bundle 区块里的 css/js 与本地 assets 图片去重内联，输出单文件 dist/heyuan-demo.html（离线零外链、体积紧凑）
// 用法：node tools/bundle.mjs
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");
let html = fs.readFileSync(path.join(root, "index.html"), "utf8");

// 1. 每个本地图片/音频只编码一次，存入 window.__ASSETS__，避免多处引用导致体积膨胀
const assetsDir = path.join(root, "assets");
const assetMap = {};
function walkAssets(dir, prefix) {
  if (!fs.existsSync(dir)) return;
  for (const f of fs.readdirSync(dir).sort()) {
    const full = path.join(dir, f);
    if (fs.statSync(full).isDirectory()) { walkAssets(full, prefix + f + "/"); continue; }
    const ext = path.extname(f).toLowerCase();
    if (![".jpg", ".jpeg", ".png", ".webp", ".mp3"].includes(ext)) continue;
    const mime = ext === ".png" ? "image/png" : ext === ".webp" ? "image/webp" : ext === ".mp3" ? "audio/mpeg" : "image/jpeg";
    assetMap[prefix + f] = `data:${mime};base64,${fs.readFileSync(full).toString("base64")}`;
  }
}
walkAssets(assetsDir, "assets/");

// 仅在运行时解析 img[src] 与内联背景 url(...)，不修改 option[value] 等业务字段值
const assetShim = `(function(){
  var A=${JSON.stringify(assetMap)};
  var rxSrc=/(src=)(["'])(assets\\/[a-zA-Z0-9._-]+\\.(?:jpg|jpeg|png|webp))\\2/g;
  var rxUrl=/url\\((["']?)(assets\\/[a-zA-Z0-9._-]+\\.(?:jpg|jpeg|png|webp))\\1\\)/g;
  function patchStr(s){
    if(typeof s!=="string"||s.indexOf("assets/")<0) return s;
    return s.replace(rxSrc,function(m,p,q,k){return A[k]?p+q+A[k]+q:m;}).replace(rxUrl,function(m,q,k){return A[k]?"url("+q+A[k]+q+")":m;});
  }
  var dIH=Object.getOwnPropertyDescriptor(Element.prototype,"innerHTML");
  Object.defineProperty(Element.prototype,"innerHTML",{get:dIH.get,set:function(v){dIH.set.call(this,patchStr(v));},configurable:true});
  var origIAH=Element.prototype.insertAdjacentHTML;
  Element.prototype.insertAdjacentHTML=function(pos,v){return origIAH.call(this,pos,patchStr(v));};
  var origSA=Element.prototype.setAttribute;
  Element.prototype.setAttribute=function(k,v){return origSA.call(this,k,(k==="src"&&A[v])?A[v]:k==="style"?patchStr(v):v);};
  var dSrc=Object.getOwnPropertyDescriptor(HTMLImageElement.prototype,"src");
  Object.defineProperty(HTMLImageElement.prototype,"src",{get:dSrc.get,set:function(v){dSrc.set.call(this,A[v]||v);},configurable:true});
  window.__ASSETS__=A;
})();`;

html = html.replace(/<!-- @bundle:css -->([\s\S]*?)<!-- @end -->/, (_, block) => {
  const css = [...block.matchAll(/href="([^"]+\.css)"/g)].map(m => `/* ${m[1]} */\n` + fs.readFileSync(path.join(root, m[1]), "utf8")).join("\n");
  return `<style>\n${css}\n</style>`;
});
html = html.replace(/<!-- @bundle:js -->([\s\S]*?)<!-- @end -->/, (_, block) => {
  const parts = [`<script>\n/* offline assets (${Object.keys(assetMap).length} files, deduplicated) */\n${assetShim}\n</script>`];
  for (const m of block.matchAll(/<script(?: src="([^"]+)")?>([\s\S]*?)<\/script>/g)) {
    const code = m[1] ? fs.readFileSync(path.join(root, m[1]), "utf8") : m[2];
    parts.push(`<script>\n/* ${m[1] || "inline"} */\n${code.replace(/<\/script/gi, "<\\/script")}\n</script>`);
  }
  return parts.join("\n");
});
fs.mkdirSync(path.join(root, "dist"), { recursive: true });
const out = path.join(root, "dist", "heyuan-demo.html");
fs.writeFileSync(out, html);
console.log(`bundled -> ${path.relative(process.cwd(), out)} (${(html.length / 1024).toFixed(0)} KB, ${Object.keys(assetMap).length} assets deduplicated)`);
