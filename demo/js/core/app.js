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
  let current = null;

  const App = {
    internal,
    view(key, def) { views.push({ key, ...def }); },
    go(key, sub) {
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
      const product = views.filter(v => v.group === "product");
      const docs = views.filter(v => v.group === "docs" && (!v.internal || internal));
      const nav = document.createElement("header");
      nav.className = "topnav";
      nav.innerHTML = `
        <div class="brand">${emblem(26)}<span>${esc(DATA.SCHOOL.name)} · 智慧校园</span></div>
        <span class="group-label">产品演示</span>
        <nav class="views">${product.map(v => `<button class="vbtn" data-v="${v.key}">${icon(v.icon)}${esc(v.label)}</button>`).join("")}</nav>
        <div class="spacer"></div>
        ${internal ? `<span class="tag accent">内部版</span>` : ""}
        <div class="dropdown docs-dd">
          <button class="vbtn">${icon("slideshow-line")}方案说明 ${icon("arrow-down-s-line")}</button>
          <div class="dropdown-menu">${docs.map(v => `<button data-v="${v.key}">${icon(v.icon)}${esc(v.label)}${v.internal ? ' <span class="tag accent" style="margin-left:auto;">内部</span>' : ""}</button>`).join("")}
            <div class="dd-sep"></div><button data-shot>${icon("camera-line")}截图模式（隐藏导航）</button></div>
        </div>`;
      document.body.prepend(nav);
      const host = $("#views");
      views.forEach(v => { if (v.internal && !internal) return; const s = document.createElement("section"); s.className = "view"; s.dataset.view = v.key; host.appendChild(s); });
      on(nav, "click", "[data-v]", (e, b) => { App.go(b.dataset.v); $(".docs-dd").classList.remove("open"); });
      on(nav, "click", ".docs-dd > .vbtn", e => { e.stopPropagation(); $(".docs-dd").classList.toggle("open"); });
      document.addEventListener("click", e => { if (!e.target.closest(".docs-dd")) $(".docs-dd").classList.remove("open"); });
      on(nav, "click", "[data-shot]", () => { document.body.classList.add("shot"); UI.toast("已进入截图模式，点击右下角按钮退出", "info"); });
      const exit = document.createElement("button"); exit.className = "btn shot-exit"; exit.innerHTML = `${icon("fullscreen-exit-line")}退出截图模式`;
      exit.onclick = () => document.body.classList.remove("shot"); document.body.appendChild(exit);

      const h = location.hash.replace(/^#/, "");
      const [k, ...rest] = h.split("/");
      App.go(views.some(v => v.key === k) ? k : product[0].key, rest.join("/") || undefined);
    }
  };
  window.App = App;
})();
