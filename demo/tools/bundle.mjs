// 打包：同时输出「完整版（含超纲）」与「标准版（不超纲）」单文件离线包（零外链、资产去重内联）
// 用法：node tools/bundle.mjs
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");
const assetsDir = path.join(root, "assets");

function collectAssets(includeAudio) {
  const map = {};
  function walk(dir, prefix) {
    if (!fs.existsSync(dir)) return;
    for (const f of fs.readdirSync(dir).sort()) {
      const full = path.join(dir, f);
      if (fs.statSync(full).isDirectory()) { walk(full, prefix + f + "/"); continue; }
      const ext = path.extname(f).toLowerCase();
      const allow = includeAudio ? [".jpg", ".jpeg", ".png", ".webp", ".mp3"] : [".jpg", ".jpeg", ".png", ".webp"];
      if (!allow.includes(ext)) continue;
      const mime = ext === ".png" ? "image/png" : ext === ".webp" ? "image/webp" : ext === ".mp3" ? "audio/mpeg" : "image/jpeg";
      map[prefix + f] = `data:${mime};base64,${fs.readFileSync(full).toString("base64")}`;
    }
  }
  walk(assetsDir, "assets/");
  return map;
}

function buildOne({ entry, outFiles, includeAudio, extraHeadScript = "" }) {
  let html = fs.readFileSync(path.join(root, entry), "utf8");
  const assetMap = collectAssets(includeAudio);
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
    const parts = [];
    if (extraHeadScript) parts.push(`<script>\n${extraHeadScript}\n</script>`);
    parts.push(`<script>\n/* offline assets (${Object.keys(assetMap).length} files, deduplicated) */\n${assetShim}\n</script>`);
    for (const m of block.matchAll(/<script(?: src="([^"]+)")?>([\s\S]*?)<\/script>/g)) {
      const srcPath = m[1] ? m[1].split("?")[0] : "";
      const code = srcPath ? fs.readFileSync(path.join(root, srcPath), "utf8") : m[2];
      parts.push(`<script>\n/* ${srcPath || "inline"} */\n${code.replace(/<\/script/gi, "<\\/script")}\n</script>`);
    }
    return parts.join("\n");
  });

  fs.mkdirSync(path.join(root, "dist"), { recursive: true });
  for (const name of outFiles) {
    const out = path.join(root, "dist", name);
    fs.writeFileSync(out, html);
    console.log(`bundled -> ${path.relative(process.cwd(), out)} (${(html.length / 1024).toFixed(0)} KB, ${Object.keys(assetMap).length} assets deduplicated)`);
  }
}

buildOne({ entry: "full.html", outFiles: ["heyuan-demo-full.html", "heyuan-demo.html"], includeAudio: true });
buildOne({
  entry: "standard.html",
  outFiles: ["heyuan-demo-standard.html"],
  includeAudio: true,
  extraHeadScript: 'window.__DEFAULT_EDITION__ = "standard"; window.__STANDARD_ONLY_BUNDLE__ = true;'
});
buildOne({
  entry: "dept-xg.html",
  outFiles: ["heyuan-demo-xg.html"],
  includeAudio: false,
  extraHeadScript: 'window.__DEFAULT_EDITION__ = "standard"; window.__DEPT_MODE__ = "xg";'
});
buildOne({
  entry: "dept-zjc.html",
  outFiles: ["heyuan-demo-zjc.html"],
  includeAudio: false,
  extraHeadScript: 'window.__DEFAULT_EDITION__ = "standard"; window.__DEPT_MODE__ = "zjc";'
});
