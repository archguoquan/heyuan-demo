/* =========================================================
   APP：顶部演示导航 + 视图注册 + 路由（#view 或 #pc/<path>）
   视图注册：App.view(key, { label, icon, group: "product"|"docs", internal?, mount(el), show?(el, sub) })
   ========================================================= */
(function () {
  "use strict";
  const { $, $$, icon, emblem, on, esc } = UI;
  const views = [];
  const mounted = {};
  const internal = /[?&]internal=1/.test(location.search);
  const qParams = new URLSearchParams(location.search);
  const qEd = qParams.get("edition") || qParams.get("mode");
  const edition = (qEd === "standard" || qEd === "full") ? qEd : (window.__DEFAULT_EDITION__ === "standard" ? "standard" : "full");
  const deptMode = window.__DEPT_MODE__ || "";
  const DEPT_META = {
    xg: { title: "学生科智慧校园演示", brand: "学生科专版", defaultSub: "student/s-leave" },
    zjc: { title: "招生就业科智慧校园演示", brand: "招生就业科专版", defaultSub: "enroll" }
  };
  let current = null;

  function switchEdition(mode) {
    if (mode !== "standard" && mode !== "full") return;
    if (mode === edition) return;
    if (mode === "full" && window.__STANDARD_ONLY_BUNDLE__) {
      UI.toast("当前为独立标准版离线包（不含超纲拓展模块），请打开 heyuan-demo-full.html 查看完整版", "info");
      return;
    }
    if (window.MEDIA) MEDIA.stopAll();
    const hash = location.hash || "";
    const p = location.pathname;
    if (location.protocol !== "file:" && /\/(full\.html|standard\.html|index\.html)?$/.test(p)) {
      const base = p.replace(/(full\.html|standard\.html|index\.html)$/, "");
      location.href = base + (mode === "standard" ? "standard.html" : "full.html") + (internal ? "?internal=1" : "") + hash;
      return;
    }
    const qs = new URLSearchParams(location.search);
    qs.set("edition", mode);
    location.href = location.pathname + "?" + qs.toString() + hash;
  }

  const App = {
    internal,
    edition,
    isStandard: () => edition === "standard",
    isFull: () => edition === "full",
    setEdition: switchEdition,
    view(key, def) { views.push({ key, ...def }); },
    go(key, sub) {
      if (key === "ent") {
        App.go("pc");
        if (window.PC) PC.go("intern/" + (sub === "agreements" ? "agreement" : sub === "jobs" ? "post" : "company"));
        return;
      }
      const v = views.find(x => x.key === key);
      if (!v || (v.internal && !internal)) return;
      if (current && current !== key && window.MEDIA) MEDIA.stopAll();
      current = key;
      $$(".view").forEach(el => el.classList.toggle("active", el.dataset.view === key));
      $$(".topnav [data-v]").forEach(b => b.classList.toggle("active", b.dataset.v === key));
      const dd = $(".topnav .docs-dd > .vbtn");
      if (dd) dd.classList.toggle("active", v.group === "docs");
      const el = $(`.view[data-view="${key}"]`);
      if (!mounted[key]) { mounted[key] = true; v.mount(el); }
      v.show && v.show(el, sub);
      const hash = "#" + key + (sub ? "/" + sub : "");
      if (location.hash !== hash) history.replaceState(null, "", location.pathname + location.search + hash);
      window.scrollTo(0, 0);
    },
    current: () => current,
    boot() {
      document.body.dataset.edition = edition;
      if (deptMode) document.body.dataset.dept = deptMode;
      const dm = DEPT_META[deptMode];
      document.title = dm
        ? `${DATA.SCHOOL.name} · ${dm.title}`
        : (edition === "standard"
          ? `${DATA.SCHOOL.name} · 智慧校园系统平台`
          : `${DATA.SCHOOL.name} · 智慧校园集成平台（完整拓展版）`);
      const product = dm
        ? views.filter(v => v.key === "mp" || v.key === "pc")
        : views.filter(v => v.group === "product");
      const docs = dm ? [] : views.filter(v => v.group === "docs" && (!v.internal || internal));
      const nav = document.createElement("header");
      nav.className = "topnav";
      const tabLabel = v => dm ? (v.key === "mp" ? "前端小程序演示" : v.key === "pc" ? "后端 PC 管理端" : v.label) : v.label;
      nav.innerHTML = `
        <div class="brand">${emblem(26)}<span>${esc(DATA.SCHOOL.name)} · ${dm ? esc(dm.brand) : "智慧校园"}</span></div>
        <span class="group-label">${dm ? "演示切换" : "产品演示"}</span>
        <nav class="views">${product.map(v => `<button class="vbtn" data-v="${v.key}">${icon(v.icon)}${esc(tabLabel(v))}</button>`).join("")}</nav>
        <div class="spacer"></div>
        ${dm ? `<span class="tag brand" style="flex:none;">${esc(dm.brand)}</span>` : (internal ? `<div class="edition-sw" title="内部演示快捷切版"><button data-ed="standard" class="${edition === "standard" ? "on" : ""}">标准版</button><button data-ed="full" class="${edition === "full" ? "on" : ""}">完整版</button></div>` : (edition === "full" ? `<span class="tag accent" style="flex:none;">拓展完整版</span>` : ""))}
        ${!dm && internal ? `<span class="tag accent">内部版</span>` : ""}
        ${docs.length ? `<div class="dropdown docs-dd">
          <button class="vbtn">${icon("slideshow-line")}方案说明 ${icon("arrow-down-s-line")}</button>
          <div class="dropdown-menu">${docs.map(v => `<button data-v="${v.key}">${icon(v.icon)}${esc(v.label)}${v.internal ? ' <span class="tag accent" style="margin-left:auto;">内部</span>' : ""}</button>`).join("")}
            <div class="dd-sep"></div><button data-shot>${icon("camera-line")}截图模式（隐藏导航）</button></div>
        </div>` : ""}`;
      document.body.prepend(nav);
      const host = $("#views");
      views.forEach(v => { if (v.internal && !internal) return; const s = document.createElement("section"); s.className = "view"; s.dataset.view = v.key; host.appendChild(s); });
      on(nav, "click", "[data-v]", (e, b) => { App.go(b.dataset.v); const dd = $(".docs-dd"); dd && dd.classList.remove("open"); });
      on(nav, "click", "[data-ed]", (e, b) => switchEdition(b.dataset.ed));
      if ($(".docs-dd > .vbtn", nav)) {
        on(nav, "click", ".docs-dd > .vbtn", e => { e.stopPropagation(); $(".docs-dd").classList.toggle("open"); });
        document.addEventListener("click", e => { if (!e.target.closest(".docs-dd")) { const dd = $(".docs-dd"); dd && dd.classList.remove("open"); } });
        on(nav, "click", "[data-shot]", () => { document.body.classList.add("shot"); UI.toast("已进入截图模式，点击右下角按钮退出", "info"); });
      }
      const exit = document.createElement("button"); exit.className = "btn shot-exit"; exit.innerHTML = `${icon("fullscreen-exit-line")}退出截图模式`;
      exit.onclick = () => document.body.classList.remove("shot"); document.body.appendChild(exit);

      const h = location.hash.replace(/^#/, "");
      const [k, ...rest] = h.split("/");
      const allowed = v => !dm || v.key === "mp" || v.key === "pc";
      if (views.some(v => v.key === k && allowed(v))) {
        App.go(k, rest.join("/") || (dm && k === "mp" ? dm.defaultSub : undefined));
      } else {
        App.go(product[0].key, dm && product[0].key === "mp" ? dm.defaultSub : undefined);
      }
    }
  };
  window.App = App;
})();
