/* =========================================================
   门户网站：学校官网规范（校徽 / 标准字 / 导航 / 焦点图 / 新闻通知 / 专业 / 招生 / VR / 办事指南）
   响应式：.pt-site 使用容器查询；“手机预览”把容器宽度切到 390px
   数据源：实时读取 DOMAIN.PORTAL，监听 STORE "cms:update" 同步刷新
   ========================================================= */
(function () {
  "use strict";
  const { $, $$, esc, icon, emblem, on } = UI;
  const S = DATA.SCHOOL, DEPTS = DATA.DEPTS, fmt = DATA.fmt;

  UI.style("portal-cms", `
    .pt-dept-meta { padding: 9px 14px 10px; background: var(--surface-2); border-bottom: 1px solid var(--line-2); }
    .pt-dept-his { display: flex; flex-wrap: wrap; gap: 4px; margin-bottom: 6px; }
    .pt-dept-his .tag { height: 19px; padding: 0 6px; font-size: 11px; }
    .pt-dept-intro { margin: 0; font-size: 12px; color: var(--fg-2); line-height: 1.6; display: -webkit-box; -webkit-line-clamp: 3; -webkit-box-orient: vertical; overflow: hidden; }
    .pt-news-top { cursor: pointer; }
    .pt-news-top:hover h3 { color: var(--brand); }
    .pt-art-reader .pt-art-meta { display: flex; flex-wrap: wrap; gap: 14px; font-size: 12px; color: var(--fg-3); padding-bottom: 12px; margin-bottom: 14px; border-bottom: 1px dashed var(--line); }
    .pt-art-reader .pt-art-sum { padding: 10px 12px; background: var(--surface-2); border-left: 3px solid var(--brand-400); color: var(--fg-2); font-size: 13px; margin-bottom: 14px; line-height: 1.7; }
    .pt-art-reader .pt-art-body { font-size: 14px; line-height: 1.9; color: var(--fg); white-space: pre-wrap; }
    .pt-vr-spot-info { position: absolute; left: 16px; top: 16px; max-width: 560px; padding: 6px 12px; background: rgba(10, 31, 60, .74); color: #fff; font-size: 12px; border-radius: 3px; line-height: 1.5; }
    .pt-vr-spot-info b { color: #FFD3AE; margin-right: 6px; }
    .pt-ai-chips { max-height: 118px; overflow-y: auto; }
  `);

  const LEVEL_ORDER = ["全日制", "三二分段", "3+4中本贯通"];
  const LEVEL_TAG = { "全日制": "", "三二分段": "brand", "3+4中本贯通": "accent" };
  const LEVEL_TXT = { "全日制": "全日制中职", "三二分段": "三二分段", "3+4中本贯通": "3+4 中本贯通" };
  function majorsOf(d) {
    return d.majors.map(name => {
      const its = d.items.filter(i => i.name === name);
      return { name, levels: LEVEL_ORDER.filter(l => its.some(i => i.level === l)), plan: its.reduce((s, i) => s + i.plan, 0) };
    });
  }

  // ---------- 动态数据源（读取 DOMAIN.PORTAL） ----------
  const getPortal = () => DOMAIN.PORTAL || {};
  const getNav = () => (getPortal().nav || []).filter(n => n.enabled !== false);
  function getSlides() {
    const all = getPortal().slides || [];
    const on_ = all.filter(s => s.enabled !== false).slice().sort((a, b) => (a.order || 0) - (b.order || 0));
    return on_.length ? on_ : all.slice(0, 1);
  }
  function getNews() {
    return (getPortal().articles || [])
      .filter(a => a.status === "已发布" && (a.cat === "新闻动态" || a.cat === "系部动态") && (!a.channels || a.channels.includes("门户官网")))
      .slice()
      .sort((a, b) => (b.top ? 1 : 0) - (a.top ? 1 : 0) || String(b.date || "").localeCompare(String(a.date || "")));
  }
  function getNotices() {
    const articles = getPortal().articles || [];
    const fromCms = articles
      .filter(a => a.status === "已发布" && a.cat === "通知公告" && (!a.channels || a.channels.includes("门户官网")))
      .map(a => ({ id: a.id, date: a.date, title: a.title, from: a.from, top: !!a.top, sum: a.sum, body: a.body, author: a.author, cat: a.cat }));
    const knownTitles = new Set(articles.map(a => a.title));
    const extra = (DOMAIN.NOTICES || [])
      .filter(n => !knownTitles.has(n.title))
      .map(n => ({ id: n.id, date: n.time.slice(0, 10), title: n.title, from: n.from, top: !!n.top, body: n.title, cat: "通知公告" }));
    return fromCms.concat(extra)
      .sort((a, b) => (b.top ? 1 : 0) - (a.top ? 1 : 0) || String(b.date || "").localeCompare(String(a.date || "")));
  }
  const getOffices = () => (getPortal().guides || []).filter(g => g.enabled !== false);
  function getSpots() {
    const all = getPortal().vrSpots || [];
    const on_ = all.filter(s => s.enabled !== false);
    return on_.length ? on_ : all.slice(0, 1);
  }
  const getQa = () => (getPortal().aiQa || []).filter(q => q.enabled !== false);
  const getDeptIntro = name => (getPortal().deptIntros && getPortal().deptIntros[name]) || null;

  function findArticleById(id) {
    const art = (getPortal().articles || []).find(a => a.id === id);
    if (art) return art;
    return getNotices().find(n => n.id === id) || null;
  }

  function openArticleModal(art) {
    if (!art) return;
    UI.modal({
      title: esc(art.cat || "校园资讯"),
      width: 720,
      body: `<div class="pt-art-reader">
        <h3 style="margin:0 0 10px;font-size:19px;color:var(--brand-deep);line-height:1.45;">${art.top ? '<span class="pt-top">置顶</span>' : ""}${esc(art.title)}</h3>
        <div class="pt-art-meta">
          <span>${icon("building-2-line")} 发布部门：${esc(art.from || S.name)}</span>
          ${art.author ? `<span>${icon("user-line")} 撰稿：${esc(art.author)}</span>` : ""}
          <span>${icon("calendar-line")} 发布日期：${esc(art.date || "")}</span>
        </div>
        ${art.sum && art.body && art.sum !== art.body ? `<div class="pt-art-sum">${esc(art.sum)}</div>` : ""}
        <div class="pt-art-body">${esc(art.body || art.sum || art.title)}</div>
      </div>`,
      footer: [{ text: "关闭", type: "primary" }]
    });
  }

  function openMoreListModal(type) {
    const list = type === "notice" ? getNotices() : getNews();
    const title = type === "notice" ? "通知公告" : "新闻动态";
    const m = UI.modal({
      title: `${title}（共 ${list.length} 篇）`,
      width: 720,
      body: list.length
        ? `<ul class="pt-list">${list.map(n => `<li><a class="ellipsis" data-modal-art="${esc(n.id)}">${n.top ? '<span class="pt-top">置顶</span>' : ""}${esc(n.title)}</a><span class="muted" style="font-size:12px;">${esc(n.from)}</span><span class="pt-date">${esc(n.date)}</span></li>`).join("")}</ul>`
        : UI.empty(`暂无已发布的${title}`),
      footer: [{ text: "关闭" }]
    });
    on(m.el, "click", "[data-modal-art]", (e, a) => {
      const art = findArticleById(a.dataset.modalArt);
      if (art) { m.close(); openArticleModal(art); }
    });
  }

  // ---------- SVG：焦点图插画 ----------
  function heroArt(kind) {
    const k = Number(kind) % 3;
    const st = 'fill="none" stroke="rgba(255,255,255,.55)" stroke-width="1.5"';
    const st2 = 'fill="rgba(255,255,255,.06)" stroke="rgba(255,255,255,.35)" stroke-width="1"';
    if (k === 0) return `<svg viewBox="0 0 560 300" class="pt-hero-art">
      <path d="M0 270H560" ${st}/>
      <rect x="40" y="120" width="120" height="150" ${st2}/><rect x="180" y="70" width="170" height="200" ${st2}/><rect x="370" y="140" width="140" height="130" ${st2}/>
      ${Array.from({ length: 8 }, (_, r) => Array.from({ length: 6 }, (_, c) => `<rect x="${196 + c * 25}" y="${88 + r * 22}" width="14" height="10" fill="rgba(255,255,255,${(r + c) % 5 === 0 ? .5 : .16})"/>`).join("")).join("")}
      ${Array.from({ length: 5 }, (_, r) => Array.from({ length: 4 }, (_, c) => `<rect x="${56 + c * 26}" y="${140 + r * 24}" width="14" height="10" fill="rgba(255,255,255,.16)"/>`).join("")).join("")}
      ${Array.from({ length: 4 }, (_, r) => Array.from({ length: 5 }, (_, c) => `<rect x="${384 + c * 24}" y="${160 + r * 24}" width="12" height="10" fill="rgba(255,255,255,.16)"/>`).join("")).join("")}
      <path d="M180 70L265 34L350 70" ${st}/><path d="M265 34V18" ${st}/><path d="M265 18h22v10h-22" fill="#E8710A" stroke="none"/>
      <circle cx="476" cy="60" r="22" ${st}/></svg>`;
    if (k === 1) return `<svg viewBox="0 0 560 300" class="pt-hero-art">
      <path d="M0 270H560" ${st}/>
      <rect x="120" y="226" width="120" height="44" ${st2}/>
      <path d="M180 226V180L250 120L330 150" ${st} stroke-width="10" stroke-linecap="round" stroke-linejoin="round" opacity=".55"/>
      <circle cx="180" cy="180" r="14" ${st2}/><circle cx="250" cy="120" r="12" ${st2}/><path d="M330 150l28 -8M330 150l26 14" ${st} stroke-width="4"/>
      <g transform="translate(430 120)">${Array.from({ length: 10 }, (_, i) => `<rect x="-7" y="-58" width="14" height="18" transform="rotate(${i * 36})" ${st2}/>`).join("")}<circle r="44" ${st2}/><circle r="16" ${st}/></g>
      <rect x="380" y="226" width="120" height="44" ${st2}/><path d="M392 248h96" stroke="#E8710A" stroke-width="2"/></svg>`;
    return `<svg viewBox="0 0 560 300" class="pt-hero-art">
      <path d="M0 270H560" ${st}/>
      <path d="M40 270V170l60 -36v36l60 -36v36l60 -36v136" ${st2}/><rect x="236" y="96" width="22" height="174" ${st2}/>
      <rect x="300" y="150" width="210" height="120" ${st2}/>
      ${Array.from({ length: 3 }, (_, r) => Array.from({ length: 7 }, (_, c) => `<rect x="${316 + c * 27}" y="${168 + r * 30}" width="16" height="14" fill="rgba(255,255,255,.16)"/>`).join("")).join("")}
      <path d="M258 120h60M258 140h44" stroke="#E8710A" stroke-width="2"/></svg>`;
  }

  function qr(seed, size = 120) {
    const r = DATA.makeRng(seed), n = 25, c = size / n; let g = "";
    const finder = (x, y) => `<rect x="${x * c}" y="${y * c}" width="${7 * c}" height="${7 * c}" fill="#1E2633"/><rect x="${(x + 1) * c}" y="${(y + 1) * c}" width="${5 * c}" height="${5 * c}" fill="#fff"/><rect x="${(x + 2) * c}" y="${(y + 2) * c}" width="${3 * c}" height="${3 * c}" fill="#1E2633"/>`;
    for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const inF = (x < 8 && y < 8) || (x > n - 9 && y < 8) || (x < 8 && y > n - 9); if (!inF && r.chance(0.48)) g += `<rect x="${x * c}" y="${y * c}" width="${c}" height="${c}" fill="#1E2633"/>`; }
    return `<svg viewBox="0 0 ${size} ${size}" width="${size}" height="${size}" class="pt-qr"><rect width="${size}" height="${size}" fill="#fff"/>${g}${finder(0, 0)}${finder(n - 7, 0)}${finder(0, n - 7)}</svg>`;
  }

  // ---------- 页面 ----------
  function site(activeNav = "home", activeSlide = 0) {
    const navList = getNav();
    const slides = getSlides();
    const newsList = getNews();
    const noticeList = getNotices();
    const offices = getOffices();
    const spots = getSpots();
    const slideIdx = Math.min(activeSlide, Math.max(0, slides.length - 1));

    const sec = (id, title, more, body, cls = "") => `<section class="pt-sec ${cls}" data-sec="${id}"><div class="pt-in"><div class="pt-sec-hd"><h2>${title}</h2>${more ? `<a class="pt-more" data-toast="${esc(more)}">更多${icon("arrow-right-s-line")}</a>` : ""}</div>${body}</div></section>`;
    const topNews = newsList[0];
    const newsHtml = topNews
      ? `<div class="pt-news-top" data-art="${esc(topNews.id)}"><div class="pt-news-img">${heroArt(0)}</div><div><div class="pt-date">${esc(topNews.date)}${topNews.from ? " · " + esc(topNews.from) : ""}</div><h3>${topNews.top ? '<span class="pt-top">置顶</span>' : ""}${esc(topNews.title)}</h3><p>${esc(topNews.sum || (topNews.body || "").slice(0, 72))}</p></div></div>
         <ul class="pt-list">${newsList.slice(1, 6).map(n => `<li><a class="ellipsis" data-art="${esc(n.id)}">${esc(n.title)}</a><span class="pt-date">${esc(String(n.date || "").slice(5))}</span></li>`).join("")}</ul>`
      : UI.empty("暂无已发布新闻动态");
    const noticeHtml = noticeList.length
      ? `<ul class="pt-notice">${noticeList.slice(0, 6).map(n => `<li><div class="pt-cal"><b>${esc(String(n.date || "").slice(8, 10))}</b><span>${esc(String(n.date || "").slice(0, 7))}</span></div><div class="grow"><a data-art="${esc(n.id)}">${n.top ? '<span class="pt-top">置顶</span>' : ""}${esc(n.title)}</a><div class="pt-from">${esc(n.from)}</div></div></li>`).join("")}</ul>`
      : UI.empty("暂无已发布通知公告");

    return `
    <div class="pt-util"><div class="pt-in"><span>欢迎访问${esc(S.name)}官方网站</span><span class="grow"></span><a data-nav="open">信息公开</a><a data-toast="校园邮箱">校园邮箱</a><a data-nav="guide">办事指南</a><button class="pt-sso" data-sso>${icon("shield-user-line")}统一身份认证</button></div></div>
    <header class="pt-hd"><div class="pt-in">
      <div class="pt-logo">${emblem(64, false)}<div><div class="pt-logo-name">${esc(S.name)}</div><div class="pt-logo-sub">${esc(S.title)}</div></div></div>
      <span class="grow"></span>
      <div class="pt-search">${icon("search-line")}<input data-pt-search placeholder="搜索新闻、通知、专业"></div>
      <button class="pt-burger" data-burger>${icon("menu-unfold-line")}</button>
    </div></header>
    <nav class="pt-nav"><div class="pt-in">${navList.map((n, i) => `<a data-nav="${esc(n.key)}" class="${(activeNav ? n.key === activeNav : i === 0) ? "on" : ""}">${esc(n.label)}</a>`).join("")}</div></nav>

    <section class="pt-hero" data-sec="home">
      ${slides.map((s, i) => `<div class="pt-slide ${i === slideIdx ? "on" : ""}"><div class="pt-in pt-hero-in">
        <div class="pt-hero-txt"><span class="pt-hero-tag">${esc(s.tag)}</span><h1>${esc(s.title)}</h1><p>${esc(s.sub)}</p><div class="pt-hero-btns">${(s.btns || [["admission", "了解更多", "primary"]]).map(b => `<button class="pt-btn ${esc(b[2] || "")}" data-nav="${esc(b[0])}">${esc(b[1])}</button>`).join("")}</div></div>
        ${heroArt(s.art != null ? s.art : i)}</div></div>`).join("")}
      <div class="pt-dots">${slides.map((s, i) => `<button data-slide="${i}" class="${i === slideIdx ? "on" : ""}"></button>`).join("")}</div>
    </section>

    <div class="pt-quick"><div class="pt-in"><div class="pt-quick-grid">
      ${[["graduation-cap-line", "招生报名", "admission"], ["landscape-line", "VR 看校", "vr"], ["qr-code-line", "招生小程序", "qr"], ["file-list-3-line", "办事指南", "guide"], ["shield-user-line", "统一认证", "sso"], ["government-line", "信息公开", "open"]]
        .map(([ic, t, k]) => `<button class="pt-q" data-nav="${k}">${icon(ic)}<span>${t}</span></button>`).join("")}
    </div></div></div>

    <section class="pt-sec" data-sec="news"><div class="pt-in pt-two">
      <div><div class="pt-sec-hd"><h2>新闻动态</h2><a class="pt-more" data-more="news">更多${icon("arrow-right-s-line")}</a></div>
        ${newsHtml}</div>
      <div data-sec="notice"><div class="pt-sec-hd"><h2>通知公告</h2><a class="pt-more" data-more="notice">更多${icon("arrow-right-s-line")}</a></div>
        ${noticeHtml}</div>
    </div></section>

    ${sec("about", "学校概况", "", `<div class="pt-about">
      <p>${esc(S.name)}是${esc(S.title)}，设智能制造、电子信息、交通旅游、商务管理、艺术教育 ${DEPTS.length} 个专业部，开设 ${S.majors} 个专业。学校坚持产教融合、工学结合，建有实训室 ${S.labs} 间、校内外实训基地 ${S.trainingBases} 个，与 ${S.partnerCompanies} 家企业开展合作。</p>
      <div class="pt-stats">${[[fmt(S.students), "在校生"], [S.teachers, "教职工"], [S.majors, "在招专业"], [S.labs, "实训室"], [S.partnerCompanies, "合作企业"], [S.employmentRate + "%", "就业率"]].map(([v, l]) => `<div><b class="num">${v}</b><span>${l}</span></div>`).join("")}</div></div>`, "pt-gray")}

    ${sec("majors", "专业设置", "", `<p class="pt-lead">${DEPTS.length} 个专业部 · ${S.majors} 个专业 · ${S.enrollItems} 个招生项目　<span class="tag">全日制中职</span> <span class="tag brand">三二分段</span> <span class="tag accent">3+4 中本贯通</span></p>
      <div class="pt-depts">${DEPTS.map(d => {
        const info = getDeptIntro(d.name);
        const hiList = info && info.highlight ? info.highlight.split(/[·、,，]/).map(x => x.trim()).filter(Boolean) : [];
        return `<div class="pt-dept">
          <div class="pt-dept-hd"><b>${esc(d.name)}</b><span>${info && info.alias ? esc(info.alias) + " · " : ""}${d.majors.length} 个专业</span></div>
          ${info ? `<div class="pt-dept-meta">
            ${hiList.length ? `<div class="pt-dept-his">${hiList.map(h => `<span class="tag brand">${esc(h)}</span>`).join("")}</div>` : ""}
            ${info.intro ? `<p class="pt-dept-intro" title="${esc(info.intro)}">${esc(info.intro)}</p>` : ""}
          </div>` : ""}
          <ul>${majorsOf(d).map(m => `<li><span class="pt-mname">${esc(m.name)}</span><span class="pt-lv">${m.levels.map(l => `<span class="tag ${LEVEL_TAG[l]}">${l === "3+4中本贯通" ? "3+4" : l === "三二分段" ? "三二" : "中职"}</span>`).join("")}</span></li>`).join("")}</ul>
        </div>`;
      }).join("")}</div>`)}

    ${sec("admission", "招生就业", "", `<div class="pt-adm">
      <div class="pt-card pt-adm-main"><h3>${icon("graduation-cap-line")}2027 年招生</h3>
        <div class="pt-paths">${LEVEL_ORDER.map(l => { const n = DEPTS.flatMap(d => d.items).filter(i => i.level === l); return `<div><b>${LEVEL_TXT[l]}</b><span>${n.length} 个招生项目 · 计划 ${fmt(n.reduce((s, i) => s + i.plan, 0))} 人</span><em>${l === "全日制" ? "中职 3 年，可参加高职高考" : l === "三二分段" ? "中职 3 年 + 高职 2 年" : "中职 3 年 + 本科 4 年"}</em></div>`; }).join("")}</div>
        <div class="pt-adm-btns"><button class="pt-btn primary" data-toast="招生简章">招生简章</button><button class="pt-btn accent" data-toast="自主招生登记">自主招生登记</button><button class="pt-btn" data-toast="录取查询">录取查询</button></div></div>
      <div class="pt-card"><h3>${icon("briefcase-4-line")}就业质量</h3>
        <div class="pt-emp">${[[S.employmentRate + "%", "就业率"], [S.matchRate + "%", "专业对口率"], [S.partnerCompanies, "合作企业"], [fmt(S.internsOnDuty), "在岗实习"]].map(([v, l]) => `<div><b class="num">${v}</b><span>${l}</span></div>`).join("")}</div>
        <a class="pt-more" data-toast="毕业生就业质量年度报告">毕业生就业质量年度报告${icon("arrow-right-s-line")}</a></div>
      <div class="pt-card pt-qr-card">${qr(2027)}<div><b>招生小程序</b><span>微信扫码查看专业、报名登记与录取查询</span></div></div>
    </div>`)}

    <section class="pt-sec pt-vr-sec" data-sec="vr-entry"><div class="pt-in"><button class="pt-vr-banner" data-nav="vr">
      <div class="pt-vr-thumb">${panoSvg(0.5)}</div>
      <div class="pt-vr-txt"><span>${icon("landscape-line")}VR 全景看校</span><h3>在线浏览校园与实训基地</h3><p>${spots.map(s => esc(s.name)).join("、")} 720° 全景</p></div>
      <span class="pt-btn primary">进入全景${icon("arrow-right-line")}</span></button></div></section>

    ${sec("guide", "办事指南", "", `<div class="pt-guide">${offices.map(o => `<button class="pt-office" data-office-id="${esc(o.id)}"><span class="pt-office-ic">${icon(o.icon || "government-line")}</span><div class="grow"><b>${esc(o.name)}</b><span>${(o.items || []).map(x => esc(x[0])).slice(0, 2).join(" · ")}</span></div>${icon("arrow-right-s-line")}</button>`).join("")}</div>`, "pt-gray")}

    <footer class="pt-ft" data-sec="open"><div class="pt-in">
      <div class="pt-ft-grid">
        <div class="pt-ft-brand">${emblem(48)}<div><b>${esc(S.name)}</b><span>${esc(S.title)}</span></div></div>
        <div><h4>信息公开</h4><a data-toast="学校章程">学校章程</a><a data-toast="质量年度报告">质量年度报告</a><a data-toast="收费公示">收费公示</a></div>
        <div><h4>常用链接</h4><a data-toast="教育部">中华人民共和国教育部</a><a data-toast="广东省教育厅">广东省教育厅</a><a data-toast="河源市教育局">河源市教育局</a></div>
        <div><h4>联系我们</h4><span>地址：广东省河源市</span><span>招生咨询：工作日 8:30–17:30</span><a data-sso>统一身份认证</a></div>
      </div>
      <div class="pt-ft-copy">© 2026 ${esc(S.name)} 版权所有　粤ICP备XXXXXXXX号</div>
    </div></footer>`;
  }

  // ---------- 全景（SVG 平面展开图，横向 360° + 纵向俯仰） ----------
  const PANO_W = 2400, PANO_H = 560;
  function panoSvg(scale = 1) {
    const spots = getSpots();
    let g = `<rect width="${PANO_W}" height="${PANO_H}" fill="#DCE6F3"/><rect y="0" width="${PANO_W}" height="120" fill="#C9D8EC"/>
      <path d="M0 300 C 200 250, 420 280, 600 262 S 1000 240, 1200 270 S 1700 250, 1900 266 S 2300 255, 2400 300 V340 H0Z" fill="#B9CBE3"/>
      <rect y="340" width="${PANO_W}" height="220" fill="#C5CFDB"/><rect y="420" width="${PANO_W}" height="40" fill="#B4BFCC"/>`;
    const bld = (x, w, h, floors, cols, label, color = "#4A73AA") => {
      let s = `<rect x="${x}" y="${340 - h}" width="${w}" height="${h}" fill="${color}"/>`;
      for (let f = 0; f < floors; f++) for (let c = 0; c < cols; c++) s += `<rect x="${x + 12 + c * ((w - 24) / cols)}" y="${340 - h + 14 + f * ((h - 24) / floors)}" width="${(w - 24) / cols - 8}" height="${(h - 24) / floors - 10}" fill="#DCE6F3" opacity=".75"/>`;
      return s + (label ? `<text x="${x + w / 2}" y="${340 - h - 14}" text-anchor="middle" font-size="18" fill="#0F2E57" font-family="sans-serif">${label}</text>` : "");
    };
    const tree = x => `<rect x="${x - 3}" y="320" width="6" height="22" fill="#4A5566"/><circle cx="${x}" cy="310" r="18" fill="#8BA7CC"/>`;
    // 校门
    g += `<rect x="140" y="230" width="20" height="110" fill="#1B4B8A"/><rect x="320" y="230" width="20" height="110" fill="#1B4B8A"/><rect x="120" y="210" width="240" height="30" fill="#0F2E57"/><text x="240" y="232" text-anchor="middle" font-size="18" fill="#fff" font-family="sans-serif">${esc(S.name)}</text>`;
    g += tree(60) + tree(420);
    // 教学区
    g += bld(520, 180, 170, 5, 5, "崇德楼") + bld(740, 160, 150, 4, 4, "明德楼", "#1B4B8A");
    // 实训中心
    g += bld(990, 260, 130, 3, 6, "尚技楼", "#163F75") + bld(1270, 140, 160, 4, 3, "实训楼");
    g += tree(960) + tree(1440 - 20);
    // 宿舍
    for (let i = 0; i < 3; i++) g += bld(1460 + i * 150, 120, 190 - i * 10, 6, 3, `${i * 2 + 1} 栋`, i % 2 ? "#1B4B8A" : "#4A73AA");
    // 运动场
    g += `<rect x="1940" y="360" width="400" height="120" rx="60" fill="#8BA7CC"/><rect x="1980" y="380" width="320" height="80" rx="40" fill="#B9CBE3"/><path d="M2140 380V460" stroke="#fff" stroke-width="2"/><text x="2140" y="350" text-anchor="middle" font-size="18" fill="#0F2E57" font-family="sans-serif">运动场</text>`;
    g += tree(1900) + tree(2380);
    spots.forEach(s => { g += `<g transform="translate(${Number(s.x) || 200} 372)"><circle r="14" fill="#E8710A" opacity=".25"/><circle r="6" fill="#E8710A"/></g>`; });
    return `<svg viewBox="0 0 ${PANO_W} ${PANO_H}" width="${PANO_W * scale}" height="${PANO_H * scale}" preserveAspectRatio="xMidYMid slice">${g}</svg>`;
  }

  function openVR() {
    const spots = getSpots();
    UI.modal({
      title: "VR 全景看校", width: 960, footer: null,
      body(body) {
        body.classList.add("pt-vr-bd");
        const first = spots[0] || { name: "校南门广场", building: "校门及主干道", hotspots: "", x: 180 };
        body.innerHTML = `<div class="pt-vr"><div class="pt-vr-strip">${panoSvg()}${panoSvg()}</div>
          <div class="pt-vr-spot-info" data-vr-info><b>${esc(first.name)}</b>${esc(first.building)}${first.hotspots ? " · " + esc(first.hotspots) : ""}</div>
          <div class="pt-vr-hud"><span class="pt-vr-deg num">0°</span><span>${icon("drag-move-2-line")}拖动画面浏览 · 上下拖动俯仰</span></div>
          <div class="pt-vr-compass"><i></i></div></div>
          <div class="pt-vr-spots">${spots.map((s, i) => `<button data-spot="${i}" class="${i === 0 ? "on" : ""}">${icon("map-pin-2-line")}${esc(s.name)}</button>`).join("")}<span class="grow"></span><button data-auto class="on">${icon("refresh-line")}自动旋转</button></div>`;
        const view = $(".pt-vr", body), strip = $(".pt-vr-strip", body), deg = $(".pt-vr-deg", body), needle = $(".pt-vr-compass i", body), infoEl = $("[data-vr-info]", body);
        let x = 0, y = -50, auto = true, drag = null, anim = null;
        const apply = () => {
          x = ((x % PANO_W) + PANO_W) % PANO_W;
          y = Math.max(-(PANO_H - view.clientHeight), Math.min(0, y));
          strip.style.transform = `translate(${-x}px, ${y}px)`;
          const d = Math.round(x / PANO_W * 360); deg.textContent = d + "°"; needle.style.transform = `rotate(${d}deg)`;
          const center = (x + view.clientWidth / 2) % PANO_W;
          let cur = 0, bestDist = Infinity;
          spots.forEach((s, i) => {
            const raw = Math.abs(center - (Number(s.x) || 0));
            const dist = Math.min(raw, PANO_W - raw);
            if (dist < bestDist) { bestDist = dist; cur = i; }
          });
          $$("[data-spot]", body).forEach((b, i) => b.classList.toggle("on", i === cur));
          const cs = spots[cur];
          if (cs && infoEl) infoEl.innerHTML = `<b>${esc(cs.name)}</b>${esc(cs.building || "")}${cs.hotspots ? " · " + esc(cs.hotspots) : ""}`;
        };
        const tick = () => { if (!body.isConnected) return; if (auto && !drag) { x += 0.6; apply(); } requestAnimationFrame(tick); };
        view.addEventListener("pointerdown", e => { drag = { sx: e.clientX, sy: e.clientY, x, y }; view.setPointerCapture(e.pointerId); view.classList.add("drag"); strip.style.transition = ""; });
        view.addEventListener("pointermove", e => { if (!drag) return; x = drag.x - (e.clientX - drag.sx); y = drag.y + (e.clientY - drag.sy); apply(); });
        const end = () => { drag = null; view.classList.remove("drag"); };
        view.addEventListener("pointerup", end); view.addEventListener("pointercancel", end);
        on(body, "click", "[data-spot]", (e, b) => {
          const sp = spots[+b.dataset.spot];
          if (!sp) return;
          auto = false; $("[data-auto]", body).classList.remove("on");
          strip.style.transition = "transform .6s ease"; x = (Number(sp.x) || 0) - view.clientWidth / 2; apply();
          clearTimeout(anim); anim = setTimeout(() => (strip.style.transition = ""), 650);
        });
        on(body, "click", "[data-auto]", (e, b) => { auto = !auto; b.classList.toggle("on", auto); });
        requestAnimationFrame(() => { apply(); tick(); });
      }
    });
  }

  // ---------- AI 浮窗 ----------
  function renderAiChipsHtml() {
    return getQa().map(q => `<button data-q="${esc(q.k || q.id)}">${esc(q.q)}</button>`).join("");
  }
  function aiPanel() {
    return `<button class="pt-ai-fab" data-ai>${icon("robot-2-line")}<span>招生咨询</span></button>
      <div class="pt-ai hide"><div class="pt-ai-hd">${icon("robot-2-line")}<div class="grow"><b>AI 招生助手</b><span>依据学校公开招生知识库作答</span></div><button data-ai-x>${icon("close-line")}</button></div>
        <div class="pt-ai-bd"><div class="pt-msg bot">你好，我是${esc(S.shortName)}招生助手。可以问我专业设置、学费资助、住宿、升学路径和录取流程。</div></div>
        <div class="pt-ai-chips">${renderAiChipsHtml()}</div>
        <form class="pt-ai-in"><input placeholder="输入你的问题"><button type="submit">${icon("send-plane-line")}</button></form></div>`;
  }
  function matchQa(text, k) {
    const qaList = getQa();
    if (k) return qaList.find(q => (q.k || q.id) === k) || null;
    const norm = String(text || "").trim().toLowerCase();
    if (!norm) return null;
    return qaList.find(q => {
      const kws = String(q.keywords || "").split(/[,，、;\s]+/).map(s => s.trim().toLowerCase()).filter(Boolean);
      return kws.some(w => norm.includes(w)) || String(q.q || "").toLowerCase().includes(norm);
    }) || null;
  }
  function ask(root, text, k) {
    const bd = $(".pt-ai-bd", root);
    const item = matchQa(text, k);
    bd.insertAdjacentHTML("beforeend", `<div class="pt-msg me">${esc(text)}</div><div class="pt-msg bot typing"><i></i><i></i><i></i></div>`);
    bd.scrollTop = bd.scrollHeight;
    setTimeout(() => {
      const t = $(".typing", bd); if (!t) return;
      t.classList.remove("typing");
      if (item) {
        item.hits = (item.hits || 0) + 1;
        t.innerHTML = esc(item.answer).replace(/\n/g, "<br>");
      } else {
        t.innerHTML = `这个问题我暂时无法准确回答。你可以换个问法，或拨打招生咨询电话、在“办事指南 · 招生与就业指导科”中查看联系方式。`;
      }
      bd.scrollTop = bd.scrollHeight;
    }, 500);
  }

  function goSection(el, k) {
    if (k === "vr") return openVR();
    if (k === "sso") return sso();
    if (k === "qr") return UI.modal({ title: "招生小程序", body: `<div class="pt-qr-modal">${qr(2027, 180)}<p>微信扫一扫，进入${esc(S.name)}招生小程序</p><span class="muted">专业介绍 · 自主招生登记 · 录取查询 · 新生报到</span></div>` });
    const target = $(`[data-sec="${k}"]`, el);
    const sc = $(".pt-scroll", el);
    if (target && sc) sc.scrollTo({ top: Math.max(0, target.offsetTop - (($(".pt-nav", el) || {}).offsetHeight || 0) - 8), behavior: "smooth" });
    $$(".pt-nav a", el).forEach(a => a.classList.toggle("on", a.dataset.nav === k));
    el.classList.remove("menu-open");
  }
  function sso() {
    UI.toast("统一身份认证通过，正在进入 PC 管理端", "ok");
    App.go("pc");
  }

  App.view("portal", {
    label: "门户网站", icon: "global-line", group: "product",
    mount(el) {
      let curSlide = 0;
      let activeNav = "home";

      el.innerHTML = `<div class="pt-wrap">
        <div class="pt-bar"><span>${icon("global-line")}门户网站</span><span class="pt-bar-url">学校官网 · 首页</span><span class="grow"></span>
          <button class="btn sm" data-cms-manage>${icon("edit-box-line")}后台管理此页</button>
          <div class="btn-group"><button class="btn sm on" data-dev="pc">${icon("computer-line")}桌面端</button><button class="btn sm" data-dev="mobile">${icon("smartphone-line")}手机预览</button></div></div>
        <div class="pt-stage"><div class="pt-frame"><div class="pt-scroll"><div class="pt-site">${site(activeNav, curSlide)}</div></div>${aiPanel()}</div></div></div>`;
      const wrap = $(".pt-wrap", el);

      const showSlide = i => {
        const len = getSlides().length;
        if (!len) return;
        curSlide = ((i % len) + len) % len;
        $$(".pt-slide", el).forEach((s, k) => s.classList.toggle("on", k === curSlide));
        $$("[data-slide]", el).forEach((s, k) => s.classList.toggle("on", k === curSlide));
      };

      // 后台 CMS 变更实时重渲染（保持当前桌面/手机预览状态与滚动位置）
      const syncPortal = () => {
        const sc = $(".pt-scroll", el);
        const prevTop = sc ? sc.scrollTop : 0;
        const slides = getSlides();
        if (curSlide >= slides.length) curSlide = 0;
        const siteEl = $(".pt-site", el);
        if (siteEl) siteEl.innerHTML = site(activeNav, curSlide);
        const chipsEl = $(".pt-ai-chips", el);
        if (chipsEl) chipsEl.innerHTML = renderAiChipsHtml();
        if (sc) sc.scrollTop = prevTop;
      };
      STORE.on("cms:update", syncPortal);

      on(el, "click", "[data-cms-manage]", () => PC.go("cms/articles"));
      on(el, "click", "[data-dev]", (e, b) => {
        wrap.classList.toggle("mobile", b.dataset.dev === "mobile");
        $$("[data-dev]", el).forEach(x => x.classList.toggle("on", x === b));
        $(".pt-scroll", el).scrollTop = 0;
      });
      on(el, "click", "[data-nav]", (e, b) => {
        const k = b.dataset.nav;
        if (!["vr", "sso", "qr"].includes(k)) activeNav = k;
        goSection(el, k);
      });
      on(el, "click", "[data-sso]", () => sso());
      on(el, "click", "[data-burger]", () => el.classList.toggle("menu-open"));
      on(el, "click", "[data-toast]", (e, a) => UI.toast(`「${a.dataset.toast}」页面由 CMS 内容管理后台维护`, "info"));
      on(el, "click", "[data-art]", (e, a) => {
        const art = findArticleById(a.dataset.art);
        if (art) openArticleModal(art);
      });
      on(el, "click", "[data-more]", (e, a) => openMoreListModal(a.dataset.more));
      on(el, "click", "[data-office-id]", (e, b) => {
        const o = getOffices().find(x => x.id === b.dataset.officeId);
        if (!o) return;
        UI.modal({
          title: o.name + " · 办事指南", width: 720,
          body: `<div class="pt-office-md"><div class="muted">${icon("map-pin-2-line")} 办公地点：${esc(o.place)}　办公时间：工作日 8:30–12:00，14:30–17:30</div>
            <table class="tbl"><thead><tr><th>办理事项</th><th>办理方式</th><th>办理时限</th></tr></thead><tbody>${(o.items || []).map(r => `<tr><td>${esc(r[0])}</td><td>${esc(r[1])}</td><td>${esc(r[2])}</td></tr>`).join("")}</tbody></table></div>`
        });
      });

      // 顶部搜索
      on(el, "keydown", "[data-pt-search]", (e, inp) => {
        if (e.key !== "Enter") return;
        const kw = inp.value.trim();
        if (!kw) return;
        const arts = getNews().concat(getNotices()).filter(a => (a.title + (a.sum || "") + (a.from || "")).includes(kw));
        const mjs = DEPTS.flatMap(d => d.majors.map(m => ({ dept: d.name, major: m }))).filter(x => x.major.includes(kw) || x.dept.includes(kw));
        const m = UI.modal({
          title: `站内搜索：${esc(kw)}`, width: 720,
          body: (arts.length || mjs.length)
            ? `${arts.length ? `<h4 style="margin:0 0 8px;">相关新闻与通知（${arts.length}）</h4><ul class="pt-list">${arts.slice(0, 8).map(a => `<li><a class="ellipsis" data-sr-art="${esc(a.id)}">${esc(a.title)}</a><span class="pt-date">${esc(a.date)}</span></li>`).join("")}</ul>` : ""}
               ${mjs.length ? `<h4 style="margin:14px 0 8px;">相关专业（${mjs.length}）</h4><div class="row wrap" style="gap:6px;">${mjs.map(x => `<span class="tag brand">${esc(x.major)} · ${esc(x.dept)}</span>`).join("")}</div>` : ""}`
            : UI.empty(`未找到与“${kw}”相关的内容`),
          footer: [{ text: "关闭" }]
        });
        on(m.el, "click", "[data-sr-art]", (ev, a) => {
          const art = findArticleById(a.dataset.srArt);
          if (art) { m.close(); openArticleModal(art); }
        });
      });

      // 焦点图轮播
      on(el, "click", "[data-slide]", (e, b) => showSlide(+b.dataset.slide));
      setInterval(() => {
        if (App.current() === "portal" && !document.hidden) {
          const len = getSlides().length;
          if (len > 1) showSlide((curSlide + 1) % len);
        }
      }, 6000);

      // AI 浮窗
      const ai = $(".pt-ai", el);
      on(el, "click", "[data-ai]", () => ai.classList.toggle("hide"));
      on(el, "click", "[data-ai-x]", () => ai.classList.add("hide"));
      on(el, "click", "[data-q]", (e, b) => {
        const item = getQa().find(q => (q.k || q.id) === b.dataset.q);
        if (item) ask(el, item.q, item.k || item.id);
      });
      $(".pt-ai-in", el).addEventListener("submit", e => {
        e.preventDefault();
        const i = $("input", e.target);
        const v = i.value.trim();
        if (!v) return;
        i.value = "";
        ask(el, v);
      });
    },
    show(el, sub) {
      if (sub === "vr") return openVR();
      if (sub === "ai") return $(".pt-ai", el).classList.remove("hide");
      if (sub === "mobile") return $('[data-dev="mobile"]', el).click();
      if (sub && $(`[data-sec="${sub}"]`, el)) goSection(el, sub);
    }
  });
})();
