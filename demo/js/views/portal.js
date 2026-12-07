/* =========================================================
   门户网站：对齐 hylgxx.net 真实架构 + 3 套后台可控皮肤 + 9 大动态楼层
   响应式：.pt-site 容器查询（支持 390px 手机预览）
   数据源：实时读取 DOMAIN.PORTAL & DOMAIN.SCREEN，监听 cms:update / screen:update 同步刷新
   ========================================================= */
(function () {
  "use strict";
  const { $, $$, esc, icon, on } = UI;
  const S = DATA.SCHOOL, DEPTS = DATA.DEPTS, fmt = DATA.fmt;

  const LEVEL_ORDER = ["全日制", "三二分段", "3+4中本贯通"];
  const LEVEL_TAG = { "全日制": "", "三二分段": "brand", "3+4中本贯通": "accent" };
  const LEVEL_TXT = { "全日制": "全日制中职", "三二分段": "三二分段", "3+4中本贯通": "3+4 中本贯通" };
  const THEME_NAME = { default: "常规办学版", enroll: "招生季版", festive: "重大活动红金皮肤" };

  function majorsOf(d) {
    return d.majors.map(name => {
      const its = d.items.filter(i => i.name === name);
      return { name, levels: LEVEL_ORDER.filter(l => its.some(i => i.level === l)), plan: its.reduce((s, i) => s + i.plan, 0) };
    });
  }

  // 适配当前皮肤的校徽（用 currentColor 随红金/藏青皮肤切换）
  function themeEmblem(size = 64, light = false) {
    const c1 = light ? "#FFFFFF" : "currentColor";
    const c2 = light ? "rgba(255,255,255,.55)" : "currentColor";
    return `<svg class="school-emblem" width="${size}" height="${size}" viewBox="0 0 40 40" aria-label="校徽">
      <circle cx="20" cy="20" r="18.5" fill="none" stroke="${c1}" stroke-width="1.6"/>
      <circle cx="20" cy="20" r="14.5" fill="none" stroke="${c2}" stroke-width="1" opacity="${light ? "1" : ".55"}"/>
      <path d="M20 9.5l9 4.6-9 4.6-9-4.6z" fill="${c1}"/>
      <path d="M14 16.8v4.6c0 1.9 2.7 3.4 6 3.4s6-1.5 6-3.4v-4.6l-6 3.1z" fill="${c1}" opacity=".85"/>
      <path d="M13 27.5h14M15.5 30.5h9" stroke="${c1}" stroke-width="1.6" stroke-linecap="round"/>
    </svg>`;
  }

  // ---------- 动态数据源（实时读取 DOMAIN.PORTAL & DOMAIN.SCREEN） ----------
  const getPortal = () => DOMAIN.PORTAL || {};
  const getScreen = () => DOMAIN.SCREEN || {};
  const getSite = () => getPortal().siteConfig || {};
  const getNav = () => (getPortal().nav || []).filter(n => n.enabled !== false);
  function getFloors() {
    return (getPortal().floors || []).filter(f => f.enabled !== false).slice().sort((a, b) => (a.order || 0) - (b.order || 0));
  }
  function getSlides() {
    const all = getPortal().slides || [];
    const on_ = all.filter(s => s.enabled !== false).slice().sort((a, b) => (a.order || 0) - (b.order || 0));
    return on_.length ? on_ : all.slice(0, 1);
  }
  function pubArticles(cats) {
    return (getPortal().articles || [])
      .filter(a => a.status === "已发布" && (!cats || cats.includes(a.cat)) && (!a.channels || a.channels.includes("门户官网")))
      .slice()
      .sort((a, b) => (b.top ? 1 : 0) - (a.top ? 1 : 0) || String(b.date || "").localeCompare(String(a.date || "")));
  }
  const getNews = () => pubArticles(["新闻动态", "专业部动态", "系部动态"]);
  function getNotices() {
    const fromCms = pubArticles(["公示通知", "通知公告"]).map(a => ({ ...a }));
    const knownTitles = new Set((getPortal().articles || []).map(a => a.title));
    const extra = (DOMAIN.NOTICES || [])
      .filter(n => !knownTitles.has(n.title))
      .map(n => ({ id: n.id, date: n.time.slice(0, 10), title: n.title, from: n.from, top: !!n.top, body: n.title, cat: "公示通知" }));
    return fromCms.concat(extra)
      .sort((a, b) => (b.top ? 1 : 0) - (a.top ? 1 : 0) || String(b.date || "").localeCompare(String(a.date || "")));
  }
  const getTopics = () => (getPortal().topics || []).filter(t => t.enabled !== false).slice().sort((a, b) => (b.home ? 1 : 0) - (a.home ? 1 : 0));
  const getChannels = () => {
    const base = (getPortal().channels || []).filter(c => c.enabled !== false).slice().sort((a, b) => (a.order || 0) - (b.order || 0));
    const custom = (DOMAIN.CUSTOM_MODULES || [])
      .filter(m => m.enabled && m.targets && m.targets.portal)
      .map(m => ({ id: m.id, name: m.name, icon: m.icon || "apps-2-line", desc: m.desc || "自定义业务模块（动态加载）", target: "pc:custom/" + m.id, sso: true, custom: true }));
    return base.concat(custom);
  };
  const getOffices = () => (getPortal().guides || []).filter(g => g.enabled !== false);
  const getFriendLinks = () => getPortal().friendLinks || [];
  function getSpots() {
    const all = getPortal().vrSpots || [];
    const on_ = all.filter(s => s.enabled !== false);
    return on_.length ? on_ : all.slice(0, 1);
  }
  const getQa = () => (getPortal().aiQa || []).filter(q => q.enabled !== false);
  const getDeptIntro = name => (getPortal().deptIntros && getPortal().deptIntros[name]) || null;
  const getVideos = () => getScreen().videos || [];
  function getDefaultVideo() {
    const vids = getVideos();
    return vids.find(v => v.id === getScreen().activeVideoId) || vids.find(v => v.isDefault) || vids[0] || null;
  }

  function findArticleById(id) {
    const art = (getPortal().articles || []).find(a => a.id === id);
    if (art) return art;
    return getNotices().find(n => n.id === id) || null;
  }

  // ---------- 弹窗：文章阅读 / 栏目列表 / 专题聚合 / 宣传片播放 / 招生信息 ----------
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
          ${art.expireAt ? `<span>${icon("timer-line")} 公示截止：${esc(art.expireAt)}</span>` : ""}
        </div>
        ${art.img ? `<img class="pt-art-cover" src="${esc(art.img)}" alt="${esc(art.title)}">` : ""}
        ${art.sum && art.body && art.sum !== art.body ? `<div class="pt-art-sum">${esc(art.sum)}</div>` : ""}
        <div class="pt-art-body">${esc(art.body || art.sum || art.title)}</div>
      </div>`,
      footer: [{ text: "关闭", type: "primary" }]
    });
  }

  function openMoreListModal(type, customTitle) {
    const map = {
      news: ["新闻动态", getNews()],
      notice: ["公示通知", getNotices()],
      edu: ["教学教研", pubArticles(["教学教研"])],
      party: ["党群建设", pubArticles(["党群建设"])],
      culture: ["校园文化", pubArticles(["校园文化"])]
    };
    const [defTitle, list] = map[type] || ["校园资讯", getNews()];
    const title = customTitle || defTitle;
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

  function openTopicModal(topic) {
    if (!topic) return;
    const allPub = pubArticles(null);
    let related = allPub.filter(a => a.from === topic.owner || (a.title + (a.sum || "")).includes(topic.tag.slice(0, 2)));
    if (!related.length) related = allPub.slice(0, 4);
    const m = UI.modal({
      title: `专题专栏 · ${esc(topic.title)}`,
      width: 720,
      body: `<div class="pt-art-reader">
        <img class="pt-art-cover" src="${esc(topic.cover || "assets/campus-gate.jpg")}" alt="${esc(topic.title)}">
        <div class="row wrap" style="gap:8px;margin-bottom:10px;">
          ${UI.tag(topic.tag, "accent")}
          ${UI.tag("责任科室：" + topic.owner, "brand")}
          ${UI.tag(`归档 ${topic.articles || related.length} 篇`)}
          <span class="muted" style="font-size:12px;margin-left:auto;">最近更新：${esc(topic.updated || "")}</span>
        </div>
        <div class="pt-art-sum">${esc(topic.desc)}</div>
        <h4 style="margin:14px 0 8px;font-size:15px;color:var(--brand-deep);">专题聚合文章</h4>
        <ul class="pt-list">
          ${related.slice(0, 6).map(a => `<li><a class="ellipsis" data-tp-art="${esc(a.id)}">${esc(a.title)}</a><span class="muted" style="font-size:12px;">${esc(a.from)}</span><span class="pt-date">${esc(a.date)}</span></li>`).join("")}
        </ul>
      </div>`,
      footer: [{ text: "关闭", type: "primary" }]
    });
    on(m.el, "click", "[data-tp-art]", (e, a) => {
      const art = findArticleById(a.dataset.tpArt);
      if (art) { m.close(); openArticleModal(art); }
    });
  }

  function openVideoModal(video) {
    const v = video || getDefaultVideo();
    if (!v) return UI.toast("暂无可播放的校园宣传片", "warn");
    const chaps = (v.chapters && v.chapters.length)
      ? v.chapters
      : [{ t: "00:00", title: v.title, img: v.cover || "assets/campus-gate.jpg", cap: v.summary || "" }];
    const bgmOpts = [["epic", "恢弘弦乐"], ["tech", "现代科技"], ["warm", "温暖人文"], ["none", "无配乐"]];
    let cur = 0, playing = true, pct = 0, unsub = null;

    UI.modal({
      title: `校园影音 · ${esc(v.title)}`,
      width: 720,
      onClose() {
        playing = false;
        if (unsub) { unsub(); unsub = null; }
        if (window.MEDIA) MEDIA.stopAll();
      },
      body(body) {
        const syncAud = () => {
          if (!window.MEDIA) return;
          const ms = MEDIA.state;
          const bgmVal = v.bgm || ms.bgmStyle || "epic";
          const w = $("[data-pvp-wave]", body); if (w) w.classList.toggle("speaking", !!ms.speaking);
          const vb = $("[data-pvp-voice]", body);
          if (vb) {
            vb.classList.toggle("on", !!ms.voiceOn);
            vb.innerHTML = `${icon(ms.voiceOn ? "mic-line" : "mic-off-line")}<span>播音</span>`;
          }
          const bb = $("[data-pvp-bgm]", body);
          if (bb) bb.classList.toggle("on", !!(ms.bgmOn && bgmVal !== "none"));
        };

        const startChap = () => {
          if (!body.isConnected || !playing) return;
          const ch = chaps[cur] || chaps[0];
          if (!window.MEDIA) return;
          MEDIA.playChapter({
            audio: ch.audio,
            text: ch.cap,
            bgm: v.bgm || MEDIA.state.bgmStyle,
            onProgress(r) {
              if (!body.isConnected || !playing) return;
              pct = Math.round(r * 100);
              const bar = $("[data-pvp-bar]", body), p = $("[data-pvp-pct]", body);
              if (bar) bar.style.width = pct + "%";
              if (p) p.textContent = pct + "%";
            },
            onEnd() {
              if (!body.isConnected || !playing) return;
              cur = (cur + 1) % chaps.length;
              pct = 0;
              render();
              startChap();
            }
          });
        };

        const render = () => {
          const ch = chaps[cur] || chaps[0];
          const ms = window.MEDIA ? MEDIA.state : { voiceOn: true, bgmOn: true, bgmStyle: "epic", speaking: false };
          const bgmVal = v.bgm || ms.bgmStyle || "epic";
          body.innerHTML = `
            <div class="pt-vp-stage">
              <img src="${esc(ch.img || v.cover || "assets/campus-gate.jpg")}" alt="${esc(ch.title)}">
              <div class="pt-vp-ov">
                <div class="row between">
                  <div class="row" style="gap:6px;">
                    ${UI.tag(v.tag || "宣传片", "accent")}
                    <span style="font-size:12px;color:#DCE6F3;">第 ${cur + 1} / ${chaps.length} 章</span>
                    <span class="pt-vp-vpill"><span class="pt-vp-wave ${ms.speaking ? "speaking" : ""}" data-pvp-wave><i></i><i></i><i></i><i></i></span><span>${esc(v.voice || "播音解说")}</span></span>
                  </div>
                  <span class="num" style="font-size:12px;background:rgba(8,26,51,.72);padding:2px 8px;border-radius:3px;">${esc(ch.t)} / ${esc(v.duration || "01:00")}</span>
                </div>
                <div>
                  <h4>${esc(ch.title)}</h4>
                  <p>${esc(ch.cap)}</p>
                  <div class="pt-vp-ctrl">
                    <button class="btn sm primary" data-pvp-toggle>${icon(playing ? "pause-circle-line" : "play-circle-line")}${playing ? "暂停" : "播放"}</button>
                    <div class="pt-vp-bar"><i data-pvp-bar style="width:${pct}%"></i></div>
                    <span class="num" style="font-size:12px;min-width:34px;text-align:right;" data-pvp-pct>${pct}%</span>
                    <button class="pt-vp-abtn ${ms.voiceOn ? "on" : ""}" data-pvp-voice title="开关播音解说">${icon(ms.voiceOn ? "mic-line" : "mic-off-line")}<span>播音</span></button>
                    <button class="pt-vp-abtn ${ms.bgmOn && bgmVal !== "none" ? "on" : ""}" data-pvp-bgm title="开关背景配乐">${icon("music-2-line")}<span>配乐</span></button>
                    <select class="pt-vp-asel" data-pvp-bgm-style title="切换背景配乐风格">
                      ${bgmOpts.map(([k, l]) => `<option value="${k}" ${bgmVal === k ? "selected" : ""}>${l}</option>`).join("")}
                    </select>
                  </div>
                </div>
              </div>
            </div>
            <div class="pt-vp-chaps">
              ${chaps.map((c, i) => `<button class="pt-vp-chap ${i === cur ? "on" : ""}" data-pvp-chap="${i}"><small>${esc(c.t)} · 第 ${i + 1} 章</small><b>${esc(c.title)}</b></button>`).join("")}
            </div>`;
        };
        render();
        startChap();
        if (window.MEDIA) unsub = MEDIA.onChange(syncAud);

        on(body, "click", "[data-pvp-toggle]", () => {
          playing = !playing;
          if (!playing && window.MEDIA) MEDIA.stopAll();
          render();
          if (playing) startChap();
        });
        on(body, "click", "[data-pvp-chap]", (e, b) => {
          cur = +b.dataset.pvpChap;
          pct = 0;
          playing = true;
          render();
          startChap();
        });
        on(body, "click", "[data-pvp-voice]", () => {
          if (!window.MEDIA) return;
          MEDIA.setVoiceOn(!MEDIA.state.voiceOn);
          syncAud();
        });
        on(body, "click", "[data-pvp-bgm]", () => {
          if (!window.MEDIA) return;
          if (!MEDIA.state.bgmOn && v.bgm === "none") {
            v.bgm = "epic";
            const sel = $("[data-pvp-bgm-style]", body); if (sel) sel.value = "epic";
            MEDIA.setBgmStyle("epic");
          }
          MEDIA.setBgmOn(!MEDIA.state.bgmOn);
          syncAud();
        });
        on(body, "change", "[data-pvp-bgm-style]", (e, s) => {
          if (!window.MEDIA) return;
          v.bgm = s.value;
          if (s.value !== "none" && !MEDIA.state.bgmOn) MEDIA.setBgmOn(true);
          MEDIA.setBgmStyle(s.value);
          syncAud();
        });
      },
      footer: [{ text: "关闭", type: "primary" }]
    });
  }

  function openAdmissionDocModal(kind, rootEl) {
    const sc = getSite();
    if (kind === "qa") {
      const ai = $(".pt-ai", rootEl);
      if (ai) ai.classList.remove("hide");
      return;
    }
    if (kind === "majors") {
      const target = $(".pt-dept-bar", rootEl);
      const scroll = $(".pt-scroll", rootEl);
      if (target && scroll) scroll.scrollTo({ top: Math.max(0, target.offsetTop - 70), behavior: "smooth" });
      return;
    }
    if (kind === "plan") {
      const rows = DEPTS.flatMap(d => d.items.map(it => ({ dept: d.short, ...it })));
      const tot = rows.reduce((s, r) => s + r.plan, 0);
      return UI.modal({
        title: `2027 年招生计划汇总（${S.majors} 个专业 · ${S.enrollItems} 个项目 · 计划 ${fmt(tot)} 人）`,
        width: 720,
        body: `<table class="tbl"><thead><tr><th>专业部</th><th>专业名称</th><th>培养层次</th><th style="text-align:right;">计划人数</th></tr></thead>
          <tbody>${rows.map(r => `<tr><td>${esc(r.dept)}</td><td><b>${esc(r.name)}</b></td><td>${UI.tag(r.level === "3+4中本贯通" ? "3+4 中本贯通" : r.level, LEVEL_TAG[r.level] || "")}</td><td class="c-num">${r.plan} 人</td></tr>`).join("")}</tbody></table>`,
        footer: [{ text: "关闭", type: "primary" }]
      });
    }
    if (kind === "contact") {
      return UI.modal({
        title: "联系我们与招生咨询",
        body: UI.desc([
          ["学校名称", esc(sc.name || S.name), true],
          ["办学地址", esc(sc.address || S.campus), true],
          ["招生与实习电话", esc(sc.telEnroll || "0762-3692345 / 3692678"), true],
          ["社会培训电话", esc(sc.telTrain || "0762-3692301"), true],
          ["接待时间", "工作日 8:30–12:00，14:30–17:30", true]
        ], 1),
        footer: [{ text: "关闭", type: "primary" }]
      });
    }
    if (kind === "notice") {
      return UI.modal({
        title: "2027 级新生入学须知",
        width: 720,
        body: `<div class="pt-art-reader">
          <div class="pt-art-sum">欢迎报读${esc(sc.name || S.name)}！请录取新生按电子录取通知书指定日期，通过“河源理工智慧校园”小程序提前完成信息核验、宿舍确认与一卡通预登记。</div>
          <div class="pt-art-body">1. 报到材料：居民身份证原件及复印件、户口簿复印件、初中毕业证书、电子录取通知书。\n2. 免学费政策：全日制中职正式学籍学生按国家和广东省政策免除学费，住宿费与教材费按物价部门标准执行。\n3. 报到地址：${esc(sc.address || S.campus)}。\n4. 咨询电话：${esc(sc.telEnroll || "0762-3692345 / 3692678")}。</div>
        </div>`,
        footer: [{ text: "关闭", type: "primary" }]
      });
    }
    // 默认：招生简章
    UI.modal({
      title: `${esc(sc.name || S.name)} 2027 年招生简章`,
      width: 720,
      body: `<div class="pt-art-reader">
        <img class="pt-art-cover" src="assets/campus-gate.jpg" alt="校门实景">
        <div class="pt-art-sum">${esc(sc.badge || S.nationalTitle)} · ${esc(sc.subTitle || S.title)}。学校创办于 ${S.founded} 年，占地 ${S.areaMu} 亩，秉持“${esc(sc.philosophy || "品质成就人生，技能改变命运")}”理念，构建“${esc(sc.goal || "人品佳、就好业、上大学")}”育人立交桥。</div>
        <div class="pt-art-body">【招生专业】设 ${DEPTS.length} 大专业部、${S.majors} 个专业、${S.enrollItems} 个招生项目，涵盖 3+4 中本贯通、三二分段中高职贯通与三年制全日制中职。\n【升学与就业】毕业生可通过 3+4 贯通、三二分段及广东省“3+证书”高职高考升读本专科院校；学校与 ${S.partnerCompanies} 家优质企业深度合作，毕业生就业率达 ${S.employmentRate}%。\n【报名方式】中考志愿填报或通过“招生小程序”在线自主招生登记。\n【咨询电话】${esc(sc.telEnroll || "0762-3692345 / 3692678")}</div>
      </div>`,
      footer: [
        { text: "前往在线新生报名", icon: "smartphone-line", onClick: () => App.go("mp", "enroll") },
        { text: "关闭", type: "primary" }
      ]
    });
  }

  function qr(seed, size = 116) {
    const r = DATA.makeRng(seed), n = 25, c = size / n; let g = "";
    const finder = (x, y) => `<rect x="${x * c}" y="${y * c}" width="${7 * c}" height="${7 * c}" fill="#1E2633"/><rect x="${(x + 1) * c}" y="${(y + 1) * c}" width="${5 * c}" height="${5 * c}" fill="#fff"/><rect x="${(x + 2) * c}" y="${(y + 2) * c}" width="${3 * c}" height="${3 * c}" fill="#1E2633"/>`;
    for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
      const inF = (x < 8 && y < 8) || (x > n - 9 && y < 8) || (x < 8 && y > n - 9);
      if (!inF && r.chance(0.48)) g += `<rect x="${x * c}" y="${y * c}" width="${c}" height="${c}" fill="#1E2633"/>`;
    }
    return `<svg viewBox="0 0 ${size} ${size}" width="${size}" height="${size}" class="pt-qr"><rect width="${size}" height="${size}" fill="#fff"/>${g}${finder(0, 0)}${finder(n - 7, 0)}${finder(0, n - 7)}</svg>`;
  }

  // ---------- 全景（720° SVG 平面展开图） ----------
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
    g += `<rect x="140" y="230" width="20" height="110" fill="#1B4B8A"/><rect x="320" y="230" width="20" height="110" fill="#1B4B8A"/><rect x="120" y="210" width="240" height="30" fill="#0F2E57"/><text x="240" y="232" text-anchor="middle" font-size="18" fill="#fff" font-family="sans-serif">${esc(S.name)}</text>`;
    g += tree(60) + tree(420);
    g += bld(520, 180, 170, 5, 5, "崇德楼") + bld(740, 160, 150, 4, 4, "明德楼", "#1B4B8A");
    g += bld(990, 260, 130, 3, 6, "尚技楼", "#163F75") + bld(1270, 140, 160, 4, 3, "实训楼");
    g += tree(960) + tree(1420);
    for (let i = 0; i < 3; i++) g += bld(1460 + i * 150, 120, 190 - i * 10, 6, 3, `${i * 2 + 1} 栋`, i % 2 ? "#1B4B8A" : "#4A73AA");
    g += `<rect x="1940" y="360" width="400" height="120" rx="60" fill="#8BA7CC"/><rect x="1980" y="380" width="320" height="80" rx="40" fill="#B9CBE3"/><path d="M2140 380V460" stroke="#fff" stroke-width="2"/><text x="2140" y="350" text-anchor="middle" font-size="18" fill="#0F2E57" font-family="sans-serif">运动场</text>`;
    g += tree(1900) + tree(2380);
    spots.forEach(s => { g += `<g transform="translate(${Number(s.x) || 200} 372)"><circle r="14" fill="#E8710A" opacity=".25"/><circle r="6" fill="#E8710A"/></g>`; });
    return `<svg viewBox="0 0 ${PANO_W} ${PANO_H}" width="${PANO_W * scale}" height="${PANO_H * scale}" preserveAspectRatio="xMidYMid slice">${g}</svg>`;
  }

  function openVR() {
    const spots = getSpots();
    UI.modal({
      title: "VR 720° 全景看校", width: 960, footer: null,
      body(body) {
        body.classList.add("pt-vr-bd");
        const first = spots[0] || { name: "校南门广场", building: "校门及中轴草坪", hotspots: "", x: 180 };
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

  // ---------- 9 大首页楼层渲染器 ----------
  function renderDeptStageHtml(activeDeptKey) {
    const isAll = activeDeptKey === "all";
    const d = isAll ? null : (DEPTS.find(x => x.key === activeDeptKey) || DEPTS[0]);
    if (isAll) {
      const allMajors = DEPTS.flatMap(dp => majorsOf(dp).map(m => ({ ...m, dept: dp.short })));
      return `<div class="pt-dept-stage">
        <div class="pt-dept-side">
          <div class="pt-dept-his">${UI.tag(`${DEPTS.length} 大专业部`, "brand")}${UI.tag(`${S.majors} 个专业`, "accent")}${UI.tag(`${S.enrollItems} 招生项目`)}</div>
          <h3>全校专业全景目录</h3>
          <p>覆盖智能制造、电子信息、交通旅游、商务管理、艺术教育 5 大专业部，完整贯通全日制中职、三二分段与 3+4 中本贯通培养层次。</p>
          <div class="muted" style="font-size:12px;margin-top:auto;">数据同源引用教务/招生主库</div>
        </div>
        <div class="pt-dept-majors">
          ${allMajors.map(m => `<div class="pt-mj-item">
            <div class="pt-mj-top"><b>${esc(m.name)}</b><span class="pt-mj-plan">${esc(m.dept)} · ${m.plan}人</span></div>
            <div class="pt-lv">${m.levels.map(l => `<span class="tag ${LEVEL_TAG[l]}">${l === "3+4中本贯通" ? "3+4 中本贯通" : l}</span>`).join("")}</div>
          </div>`).join("")}
        </div>
      </div>`;
    }
    const info = getDeptIntro(d.name) || { alias: d.short + "系", intro: "", highlight: "" };
    const hiList = (info.highlight || "").split(/[·、,，]/).map(s => s.trim()).filter(Boolean);
    const totalPlan = d.items.reduce((s, i) => s + i.plan, 0);
    return `<div class="pt-dept-stage">
      <div class="pt-dept-side">
        <div class="pt-dept-his">${UI.tag(info.alias || d.short + "系", "brand")}${hiList.map(h => UI.tag(h, "accent")).join("")}</div>
        <h3>${esc(d.name)}</h3>
        <p>${esc(info.intro)}</p>
        <div class="row between" style="margin-top:auto;padding-top:10px;border-top:1px dashed var(--pt-border);font-size:12px;color:var(--pt-deep);">
          <span>开设 <b class="num">${d.majors.length}</b> 个专业</span>
          <span>年度计划 <b class="num">${fmt(totalPlan)}</b> 人</span>
        </div>
      </div>
      <div class="pt-dept-majors">
        ${majorsOf(d).map(m => `<div class="pt-mj-item">
          <div class="pt-mj-top"><b>${esc(m.name)}</b><span class="pt-mj-plan">计划 ${m.plan} 人</span></div>
          <div class="pt-lv">${m.levels.map(l => `<span class="tag ${LEVEL_TAG[l]}">${l === "3+4中本贯通" ? "3+4 中本贯通" : l}</span>`).join("")}</div>
        </div>`).join("")}
      </div>
    </div>`;
  }

  function renderFloor(floorId, state) {
    const sc = getSite();
    const theme = sc.theme || "default";

    if (floorId === "hero") {
      const slides = getSlides();
      const slideIdx = Math.min(state.slide, Math.max(0, slides.length - 1));
      return `<section class="pt-hero" data-sec="home" data-floor="hero">
        ${slides.map((s, i) => `<div class="pt-slide ${i === slideIdx ? "on" : ""}">
          <img class="pt-slide-bg" src="${esc(s.img || "assets/campus-gate.jpg")}" alt="${esc(s.title)}">
          <div class="pt-slide-scrim"></div>
          <div class="pt-in pt-hero-in"><div class="pt-hero-txt">
            <span class="pt-hero-tag">${icon("award-line")}${esc(s.tag)}</span>
            <h1>${esc(s.title)}</h1>
            <p>${esc(s.sub)}</p>
            <div class="pt-hero-btns">${(s.btns || [["admission", "了解招生", "primary"]]).map(b => `<button class="pt-btn ${esc(b[2] || "")}" data-nav="${esc(b[0])}">${esc(b[1])}</button>`).join("")}</div>
          </div></div>
        </div>`).join("")}
        ${slides.length > 1 ? `<button class="pt-hero-arrow prev" data-slide-step="-1" title="上一张">${icon("arrow-left-s-line")}</button><button class="pt-hero-arrow next" data-slide-step="1" title="下一张">${icon("arrow-right-s-line")}</button>` : ""}
        <div class="pt-dots">${slides.map((s, i) => `<button data-slide="${i}" class="${i === slideIdx ? "on" : ""}"></button>`).join("")}</div>
      </section>`;
    }

    if (floorId === "quick") {
      const std = window.App && App.isStandard && App.isStandard();
      const qItems = std ? [
        ["graduation-cap-line", "招生简章", "admission"],
        ["qr-code-line", "智慧校园小程序", "qr"],
        ["file-list-3-line", "办事指南", "guide"],
        ["shield-user-line", "统一认证 SSO", "sso"]
      ] : [
        ["graduation-cap-line", "招生报名", "admission"],
        ["landscape-line", "VR 看校", "vr"],
        ["qr-code-line", "招生小程序", "qr"],
        ["file-list-3-line", "办事指南", "guide"],
        ["shield-user-line", "统一认证 SSO", "sso"],
        ["play-circle-line", "校园宣传片", "video"]
      ];
      return `<div class="pt-quick" data-floor="quick"><div class="pt-in"><div class="pt-quick-grid" style="${std ? "grid-template-columns:repeat(4,1fr);" : ""}">
        ${qItems.map(([ic, t, k]) => `<button class="pt-q" data-nav="${k}">${icon(ic)}<span>${t}</span></button>`).join("")}
      </div></div></div>`;
    }

    if (floorId === "news") {
      const newsList = getNews();
      const noticeList = getNotices();
      const topNews = newsList[0];
      const newsHtml = topNews
        ? `<div class="pt-news-top" data-art="${esc(topNews.id)}">
            <div class="pt-news-img"><img src="${esc(topNews.img || "assets/campus-gate.jpg")}" alt="${esc(topNews.title)}"></div>
            <div>
              <div class="pt-date">${esc(topNews.date)}${topNews.from ? " · " + esc(topNews.from) : ""}</div>
              <h3>${topNews.top ? '<span class="pt-top">置顶</span>' : ""}${esc(topNews.title)}</h3>
              <p>${esc(topNews.sum || (topNews.body || "").slice(0, 80))}</p>
            </div>
          </div>
          <ul class="pt-list">${newsList.slice(1, 6).map(n => `<li><a class="ellipsis" data-art="${esc(n.id)}">${esc(n.title)}</a><span class="pt-date">${esc(String(n.date || "").slice(5))}</span></li>`).join("")}</ul>`
        : UI.empty("暂无已发布校园要闻");
      const noticeHtml = noticeList.length
        ? `<ul class="pt-notice">${noticeList.slice(0, 6).map(n => `<li>
            <div class="pt-cal"><b>${esc(String(n.date || "").slice(8, 10))}</b><span>${esc(String(n.date || "").slice(0, 7))}</span></div>
            <div class="grow" style="min-width:0;">
              <a data-art="${esc(n.id)}">${n.top ? '<span class="pt-top">置顶</span>' : '<span class="pt-pub-tag">公示</span>'}${esc(n.title)}</a>
              <div class="pt-from"><span>${esc(n.from)}</span>${n.expireAt ? `<span class="num">公示至 ${esc(n.expireAt.slice(5))}</span>` : ""}</div>
            </div>
          </li>`).join("")}</ul>`
        : UI.empty("暂无已发布公示通知");
      return `<section class="pt-sec" data-sec="news" data-floor="news"><div class="pt-in pt-two">
        <div>
          <div class="pt-sec-hd"><h2>校园要闻</h2><a class="pt-more" data-more="news">更多${icon("arrow-right-s-line")}</a></div>
          ${newsHtml}
        </div>
        <div data-sec="notice">
          <div class="pt-sec-hd"><h2>公示通知</h2><a class="pt-more" data-more="notice">更多${icon("arrow-right-s-line")}</a></div>
          ${noticeHtml}
        </div>
      </div></section>`;
    }

    if (floorId === "about") {
      return `<section class="pt-sec pt-gray" data-sec="about" data-floor="about"><div class="pt-in">
        <div class="pt-sec-hd">
          <h2>走进校园 <span class="pt-sec-sub">${S.founded}–2026 · ${S.historyYears} 年职教办学积淀</span></h2>
          <a class="pt-more" data-adm-doc="guide">学校概况详情${icon("arrow-right-s-line")}</a>
        </div>
        <div class="pt-about-grid">
          <div class="pt-about-photo">
            <img src="assets/campus-gate.jpg" alt="${esc(sc.name || S.name)}实景校门">
            <div class="pt-about-cap">
              <b>${esc(sc.name || S.name)} · 东环路大学城校本部</b>
              <span>${esc(sc.badge || S.nationalTitle)} · ${esc(sc.subTitle || S.title)}</span>
            </div>
          </div>
          <div class="pt-about-right">
            <p class="pt-about-text">${esc(sc.name || S.name)}创办于 ${S.founded} 年，坐落于${esc(sc.address || S.campus)}，校园占地 ${S.areaMu} 亩、建筑面积 ${S.buildArea}。学校坚持产教融合与“1366”特色育人体系，设 5 大专业部 ${S.majors} 个专业，建有 ${S.labs} 间高标准实训室与 ${S.trainingBases} 个实训基地，累计为粤港澳大湾区与河源产业发展输送大批高素质技术技能人才。</p>
            <div class="pt-culture-box">
              <div class="pt-cul-tile"><small>校训</small><b>${esc(sc.motto || "精益求精")}</b></div>
              <div class="pt-cul-tile"><small>校风</small><b>${esc(sc.schoolSpirit || "崇德尚技")}</b></div>
              <div class="pt-cul-tile"><small>教风</small><b>${esc(sc.teachStyle || "厚生乐教")}</b></div>
              <div class="pt-cul-tile"><small>学风</small><b>${esc(sc.studyStyle || "善学笃行")}</b></div>
            </div>
            <div class="pt-cul-banner">
              <span><b>办学理念：</b>${esc(sc.philosophy || "品质成就人生，技能改变命运")}</span>
              <span><b>育人目标：</b>${esc(sc.goal || "人品佳、就好业、上大学")}</span>
            </div>
          </div>
        </div>
        <div class="pt-stats">
          ${[
            [S.areaMu + " 亩", "校园占地"],
            [S.buildArea, "建筑面积"],
            [fmt(S.students), "在校学生"],
            [S.teachers, "教职工"],
            [S.labs + " 间", "实训室"],
            [S.employmentRate + "%", "就业率"]
          ].map(([v, l]) => `<div><b class="num">${v}</b><span>${l}</span></div>`).join("")}
        </div>
      </div></section>`;
    }

    if (floorId === "admission") {
      const std = window.App && App.isStandard && App.isStandard();
      const admQuick = [
        ["book-open-line", "招生简章", "2027 政策与报名条件", "guide"],
        ["apps-2-line", "专业介绍", `${DEPTS.length} 部 ${S.majors} 专业详解`, "majors"],
        ["file-list-3-line", "入学须知", "报到材料与免学费政策", "notice"],
        ["calendar-check-line", "招生计划", `${S.enrollItems} 个招生项目计划`, "plan"],
        ...(std ? [] : [["robot-2-line", "报名答疑", "AI 智能招生在线答复", "qa"]]),
        ["phone-line", "联系方式", "0762-3692345 / 3692678", "contact"]
      ];
      return `<section class="pt-sec pt-sec-admission" data-sec="admission" data-floor="admission"><div class="pt-in">
        <div class="pt-sec-hd">
          <h2>招生专栏与 5 大专业部 ${theme === "enroll" ? UI.tag("招生季置顶专题", "accent") : ""}</h2>
          <a class="pt-more" data-adm-doc="plan">查看完整招生计划${icon("arrow-right-s-line")}</a>
        </div>
        <div class="pt-adm-links">
          ${admQuick.map(([ic, t, sub, k]) => `<button class="pt-adm-link" data-adm-doc="${k}">${icon(ic)}<b>${t}</b><span>${sub}</span></button>`).join("")}
        </div>
        <div class="pt-dept-bar" data-sec="majors">
          ${DEPTS.map(d => `<button class="pt-dept-tab ${state.deptKey === d.key ? "on" : ""}" data-dept-tab="${d.key}">${esc(d.name)} <small>${d.majors.length}</small></button>`).join("")}
          <button class="pt-dept-tab ${state.deptKey === "all" ? "on" : ""}" data-dept-tab="all">全部专业一览 <small>${S.majors}</small></button>
        </div>
        <div data-dept-stage>${renderDeptStageHtml(state.deptKey)}</div>
        <div class="pt-adm">
          <div class="pt-card">
            <h3>${icon("graduation-cap-line")}2027 年升学与培养立交桥</h3>
            <div class="pt-paths">
              ${LEVEL_ORDER.map(l => {
                const items = DEPTS.flatMap(d => d.items).filter(i => i.level === l);
                return `<div><b>${LEVEL_TXT[l]}</b><span>${items.length} 个招生项目 · 计划 ${fmt(items.reduce((s, i) => s + i.plan, 0))} 人</span><em>${l === "全日制" ? "中职 3 年，可参加“3+证书”高职高考" : l === "三二分段" ? "中职 3 年 + 省内高职名校 2 年" : "中职 3 年 + 应用型本科 4 年"}</em></div>`;
              }).join("")}
            </div>
            <div class="pt-adm-btns">
              <button class="pt-btn primary" data-adm-doc="guide">招生简章</button>
              <button class="pt-btn accent" data-go-mp="enroll">自主招生登记</button>
              ${std ? "" : `<button class="pt-btn" data-adm-doc="qa">AI 招生咨询</button>`}
            </div>
          </div>
          <div class="pt-card">
            <h3>${icon("briefcase-4-line")}产教融合与就业质量</h3>
            <div class="pt-emp">
              ${[[S.employmentRate + "%", "毕业去向落实率"], [S.matchRate + "%", "专业对口率"], [S.partnerCompanies + " 家", "合作企业"], [fmt(S.internsOnDuty), "在岗顶岗实习"]].map(([v, l]) => `<div><b class="num">${v}</b><span>${l}</span></div>`).join("")}
            </div>
            <a class="pt-more" style="padding:4px 0 0;" data-adm-doc="guide">2026 届毕业生就业质量年度报告${icon("arrow-right-s-line")}</a>
          </div>
          <div class="pt-card pt-qr-card">
            ${qr(2027)}
            <div><b>招生小程序</b><span>微信扫码查专业、登记报名与录查</span></div>
          </div>
        </div>
      </div></section>`;
    }

    if (floorId === "topics") {
      const topics = getTopics();
      return `<section class="pt-sec pt-gray" data-sec="topics" data-floor="topics"><div class="pt-in">
        <div class="pt-sec-hd">
          <h2>专题专栏 <span class="pt-sec-sub">示范校建设 · 虚拟仿真 · 教学诊改 · 百千万工程</span></h2>
          <span class="muted" style="font-size:12px;padding-bottom:10px;">共 ${topics.length} 个在运行专题</span>
        </div>
        ${topics.length ? `<div class="pt-topics-grid">
          ${topics.map(t => `<button class="pt-topic-card" data-topic-id="${esc(t.id)}">
            <div class="pt-topic-img">
              <img src="${esc(t.cover || "assets/campus-gate.jpg")}" alt="${esc(t.title)}">
              <span class="pt-topic-tag">${esc(t.tag)}</span>
              <div class="pt-topic-ttl">${esc(t.title)}</div>
            </div>
            <div class="pt-topic-bd">
              <p>${esc(t.desc)}</p>
              <div class="pt-topic-meta">
                <span>${icon("building-2-line")} ${esc(t.owner)}</span>
                <span class="num">${t.articles || 0} 篇 · ${esc(t.updated || "")}</span>
              </div>
            </div>
          </button>`).join("")}
        </div>` : UI.empty("暂无已启用的专题专栏")}
      </div></section>`;
    }

    if (floorId === "eduParty") {
      const eduList = pubArticles(["教学教研"]);
      const partyList = pubArticles(["党群建设"]);
      const culList = pubArticles(["校园文化"]);
      const vids = getVideos().slice(0, 2);
      return `<section class="pt-sec" data-sec="eduParty" data-floor="eduParty"><div class="pt-in">
        <div class="pt-sec-hd">
          <h2>教学教研 · 党群建设 · 校园文化</h2>
          <a class="pt-more" data-more="edu">更多教研与文化资讯${icon("arrow-right-s-line")}</a>
        </div>
        <div class="pt-epc-grid">
          <div class="pt-epc-col" data-sec="edu">
            <div class="pt-epc-hd">
              <h3>${icon("book-open-line")}教学教研</h3>
              <a class="pt-more" style="padding:0;" data-more="edu">更多${icon("arrow-right-s-line")}</a>
            </div>
            <div class="pt-epc-mini">
              <span>1+X 持证率 ${S.certRate}%</span>
              <span>省级竞赛奖 ${S.provincialAwards} 项</span>
              <span>市级 ${S.cityAwards} 项</span>
            </div>
            <ul class="pt-list">
              ${eduList.length ? eduList.slice(0, 5).map(a => `<li><a class="ellipsis" data-art="${esc(a.id)}">${esc(a.title)}</a><span class="pt-date">${esc(String(a.date || "").slice(5))}</span></li>`).join("") : `<li><span class="muted">暂无已发布教研动态</span></li>`}
            </ul>
          </div>
          <div class="pt-epc-col" data-sec="party">
            <div class="pt-epc-hd">
              <h3>${icon("flag-line")}党群建设</h3>
              <a class="pt-more" style="padding:0;" data-more="party">更多${icon("arrow-right-s-line")}</a>
            </div>
            <div class="pt-epc-mini">
              <span>党务动态</span>
              <span>团委工作</span>
              <span>志愿服务进社区</span>
            </div>
            <ul class="pt-list">
              ${partyList.length ? partyList.slice(0, 5).map(a => `<li><a class="ellipsis" data-art="${esc(a.id)}">${esc(a.title)}</a><span class="pt-date">${esc(String(a.date || "").slice(5))}</span></li>`).join("") : `<li><span class="muted">暂无已发布党群动态</span></li>`}
            </ul>
          </div>
          <div class="pt-epc-col" data-sec="culture">
            <div class="pt-epc-hd">
              <h3>${icon("play-circle-line")}校园文化 · 影音记录</h3>
              <a class="pt-more" style="padding:0;" data-more="culture">更多${icon("arrow-right-s-line")}</a>
            </div>
            <ul class="pt-list">
              ${culList.slice(0, 2).map(a => `<li><a class="ellipsis" data-art="${esc(a.id)}">${esc(a.title)}</a><span class="pt-date">${esc(String(a.date || "").slice(5))}</span></li>`).join("")}
            </ul>
            ${(window.App && App.isStandard && App.isStandard()) ? "" : `<div class="pt-vid-list">
              ${vids.map(v => `<button class="pt-vid-mini" data-play-video="${esc(v.id)}">
                <div class="pt-vid-thumb"><img src="${esc(v.cover || "assets/campus-gate.jpg")}" alt=""><i>${icon("play-circle-line")}</i></div>
                <div class="grow" style="min-width:0;"><b class="ellipsis">${esc(v.title)}</b><small>${esc(v.tag)} · ${esc(v.duration)}</small></div>
              </button>`).join("")}
            </div>`}
          </div>
        </div>
      </div></section>`;
    }

    if (floorId === "vr") {
      if (window.App && App.isStandard && App.isStandard()) return "";
      const showVr = sc.showVr !== false;
      const spots = getSpots();
      const defVid = getDefaultVideo();
      const allVids = getVideos();
      return `<section class="pt-sec pt-gray" data-sec="vr-entry" data-floor="vr"><div class="pt-in">
        <div class="pt-sec-hd">
          <h2>${showVr ? "VR 全景看校与校园宣传片" : "校园影音剧场"}</h2>
          <a class="pt-more" data-play-video="${defVid ? esc(defVid.id) : ""}">在线观看宣传片${icon("arrow-right-s-line")}</a>
        </div>
        <div class="pt-media-grid ${showVr ? "" : "single"}">
          ${showVr ? `<button class="pt-vr-banner" data-nav="vr">
            <div class="pt-vr-thumb">${panoSvg(0.55)}</div>
            <div class="pt-vr-body">
              <div class="pt-vr-txt">
                <span>${icon("landscape-line")}720° 沉浸式校园漫游</span>
                <h3>VR 全景看校</h3>
                <p>覆盖 ${spots.map(s => esc(s.name)).join("、")} 等 ${spots.length} 处核心实景热点</p>
              </div>
              <span class="pt-btn primary" style="flex:none;">进入全景${icon("arrow-right-line")}</span>
            </div>
          </button>` : ""}
          ${defVid ? `<div class="pt-theater-card">
            <div class="pt-theater-stage" data-play-video="${esc(defVid.id)}">
              <img src="${esc(defVid.cover || "assets/campus-gate.jpg")}" alt="${esc(defVid.title)}">
              <div class="pt-theater-overlay">
                <div class="row between">
                  ${UI.tag(defVid.tag || "校形象片", "accent")}
                  <span class="num" style="font-size:12px;background:rgba(0,0,0,.5);padding:2px 8px;border-radius:2px;">${esc(defVid.duration)}</span>
                </div>
                <div class="pt-theater-play">${icon("play-circle-line")}</div>
                <b style="font-size:16px;text-shadow:0 1px 6px rgba(0,0,0,.5);">${esc(defVid.title)}</b>
              </div>
            </div>
            <div class="pt-theater-bd">
              <p style="margin:0;font-size:13px;color:var(--fg-2);line-height:1.65;">${esc(defVid.summary)}</p>
              <div class="pt-theater-more">
                ${allVids.map(v => `<button class="pt-theater-chip" data-play-video="${esc(v.id)}">${icon("play-circle-line")}${esc(v.tag)} · ${esc(v.duration)}</button>`).join("")}
              </div>
            </div>
          </div>` : ""}
        </div>
      </div></section>`;
    }

    if (floorId === "channels") {
      const channels = getChannels();
      const offices = getOffices();
      return `<section class="pt-sec" data-sec="channels" data-floor="channels"><div class="pt-in">
        <div class="pt-sec-hd">
          <h2>快速通道 <span class="pt-sec-sub">统一身份认证 SSO 一站式直达校内各业务系统</span></h2>
          <a class="pt-more" data-sso>进入智慧校园工作台${icon("arrow-right-s-line")}</a>
        </div>
        <div class="pt-ch-grid">
          ${channels.map(c => {
            const isStdCh = !!(window.App && App.isStandard && App.isStandard());
            const chDesc = (isStdCh && c.id === "CH06") ? "合作企业、岗位与三方协议统一后台管理" : c.desc;
            return `<button class="pt-ch-card" data-ch-target="${esc(c.target)}" data-ch-name="${esc(c.name)}">
            <span class="pt-ch-ic">${icon(c.icon || "links-line")}</span>
            <div class="grow" style="min-width:0;">
              <b><span class="ellipsis">${esc(c.name)}</span>${c.sso ? `<span class="pt-ch-sso">SSO</span>` : ""}</b>
              <p class="ellipsis">${esc(chDesc)}</p>
            </div>
            ${icon("arrow-right-s-line")}
          </button>`;
          }).join("")}
        </div>
        <div class="pt-sec-hd" data-sec="guide">
          <h2>办事指南 <span class="pt-sec-sub">${offices.length} 大职能科室线上线下办事窗口清单</span></h2>
          <span class="muted" style="font-size:12px;padding-bottom:10px;">点击科室查看办理方式与时限</span>
        </div>
        <div class="pt-guide">
          ${offices.map(o => `<button class="pt-office" data-office-id="${esc(o.id)}">
            <span class="pt-office-ic">${icon(o.icon || "government-line")}</span>
            <div class="grow" style="min-width:0;"><b>${esc(o.name)}</b><span class="ellipsis" style="display:block;">${(o.items || []).map(x => esc(x[0])).slice(0, 2).join(" · ")}</span></div>
            ${icon("arrow-right-s-line")}
          </button>`).join("")}
        </div>
      </div></section>`;
    }

    return "";
  }

  // ---------- 完整站点渲染 ----------
  function renderSite(state) {
    const sc = getSite();
    const navList = getNav();
    const floors = getFloors();
    const friendLinks = getFriendLinks();

    return `
      <div class="pt-util"><div class="pt-in">
        <span class="pt-util-item">${icon("cloud-line")}河源 · 21℃ 晴</span>
        <span class="pt-util-sep"></span>
        <span class="pt-util-item">校训：${esc(sc.motto || "精益求精")} · 校风：${esc(sc.schoolSpirit || "崇德尚技")}</span>
        <span class="grow"></span>
        <a data-nav="open">信息公开</a>
        <a data-nav="guide">办事指南</a>
        <a data-go-cockpit>展厅大屏</a>
        <button class="pt-sso" data-sso>${icon("shield-user-line")}统一身份认证 SSO</button>
      </div></div>

      <header class="pt-hd"><div class="pt-in">
        <div class="pt-logo">
          ${themeEmblem(64, false)}
          <div>
            <div class="pt-logo-name">${esc(sc.name || S.name)}</div>
            <div class="pt-logo-en">${esc(sc.english || S.english)}</div>
            <div class="pt-logo-badges">
              <span class="pt-logo-badge">${esc(sc.badge || S.nationalTitle)}</span>
              <span class="pt-logo-badge hi">${esc(sc.subTitle || S.title)}</span>
            </div>
          </div>
        </div>
        <span class="grow"></span>
        <div class="pt-search">${icon("search-line")}<input data-pt-search placeholder="搜索新闻、公示、专业、专题"></div>
        <button class="pt-burger" data-burger>${icon("menu-unfold-line")}</button>
      </div></header>

      <nav class="pt-nav"><div class="pt-in">
        ${navList.map((n, i) => {
          const kids = (n.children || []).filter(c => c.enabled !== false);
          return `<div class="pt-nav-item">
            <a class="pt-nav-link ${(state.nav ? n.key === state.nav : i === 0) ? "on" : ""}" data-nav="${esc(n.key)}" ${n.type === "link" && n.url ? `data-ext-url="${esc(n.url)}"` : ""}>
              <span>${esc(n.label)}</span>${kids.length ? icon("arrow-down-s-line") : ""}
            </a>
            ${kids.length ? `<div class="pt-nav-dd">${kids.map(c => `<a data-subnav="${esc(c.key)}" data-parent="${esc(n.key)}" ${c.type === "link" && c.url ? `data-ext-url="${esc(c.url)}"` : ""}><span>${esc(c.label)}</span>${icon("arrow-right-s-line")}</a>`).join("")}</div>` : ""}
          </div>`;
        }).join("")}
      </div></nav>

      ${sc.showFloatNotice && !state.floatDismissed ? `<div class="pt-float-notice">
        <div class="pt-in">
          <span class="pt-float-badge">${icon("megaphone-line")} 重要公告</span>
          <span class="grow ellipsis">${esc(sc.floatNotice || "")}</span>
          <a style="color:var(--pt-brand);font-weight:600;white-space:nowrap;" data-nav="admission">查看详情${icon("arrow-right-s-line")}</a>
          <button class="pt-float-close" data-dismiss-float title="关闭横幅">${icon("close-line")}</button>
        </div>
      </div>` : ""}

      ${floors.map(f => renderFloor(f.id, state)).join("")}

      <footer class="pt-ft" data-sec="open"><div class="pt-in">
        <div class="pt-ft-grid">
          <div class="pt-ft-brand">
            ${themeEmblem(50, true)}
            <div>
              <b>${esc(sc.name || S.name)}</b>
              <small>${esc(sc.english || S.english)}</small>
              <div style="margin-top:8px;font-size:12px;opacity:.88;">${esc(sc.badge || S.nationalTitle)}</div>
              <div style="font-size:12px;opacity:.75;">${esc(sc.subTitle || S.title)}</div>
            </div>
          </div>
          <div class="pt-ft-col">
            <h4>联系我们</h4>
            <span>${icon("map-pin-2-line")} 校址：${esc(sc.address || S.campus)}</span>
            <span>${icon("phone-line")} 招生：${esc(sc.telEnroll || "0762-3692345 / 3692678")}</span>
            <span>${icon("phone-line")} 培训：${esc(sc.telTrain || "0762-3692301")}</span>
            <span>${icon("global-line")} 域名：${esc(sc.domain || "www.hylgxx.net")}</span>
          </div>
          <div class="pt-ft-col">
            <h4>政务公开与友情链接</h4>
            <select class="pt-ft-select" data-friend-select>
              <option value="">—— 政府及教育主管部门链接 ——</option>
              ${friendLinks.map(f => `<option value="${esc(f.url)}">${esc(f.name)}</option>`).join("")}
            </select>
            <div class="row wrap" style="gap:10px;margin-top:4px;">
              <a data-more="notice">信息公开</a>
              <a data-nav="guide">办事指南</a>
              <a data-sso>统一身份认证</a>
            </div>
          </div>
          <div class="pt-ft-qr">
            ${qr(2027, 88)}
            <span>河源理工智慧校园<br>公众号 / 招生小程序</span>
          </div>
        </div>
        <div class="pt-ft-copy">
          © 2026 ${esc(sc.name || S.name)} 版权所有　·　${esc(sc.police || "粤公网安备 44160202000310号")}　·　${esc(sc.icp || "粤ICP备16061726号")}
        </div>
      </div></footer>`;
  }

  // ---------- AI 浮窗 ----------
  function renderAiChipsHtml() {
    return getQa().map(q => `<button data-q="${esc(q.k || q.id)}">${esc(q.q)}</button>`).join("");
  }
  function aiPanel() {
    if (window.App && App.isStandard && App.isStandard()) return "";
    const show = getSite().showAi !== false;
    return `<button class="pt-ai-fab ${show ? "" : "hide"}" data-ai>${icon("robot-2-line")}<span>招生咨询</span></button>
      <div class="pt-ai hide"><div class="pt-ai-hd">${icon("robot-2-line")}<div class="grow"><b>AI 招生助手</b><span>依据学校公开招生知识库作答</span></div><button data-ai-x>${icon("close-line")}</button></div>
        <div class="pt-ai-bd"><div class="pt-msg bot">你好，我是${esc(S.shortName)}招生助手。可以问我专业设置、学费资助、住宿、升学路径和咨询电话。</div></div>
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
        t.innerHTML = `这个问题我暂时无法准确回答。你可以换个问法，或拨打招生咨询电话 ${esc(getSite().telEnroll || "0762-3692345 / 3692678")}。`;
      }
      bd.scrollTop = bd.scrollHeight;
    }, 450);
  }

  function sso() {
    UI.toast("统一身份认证通过，正在进入智慧校园 PC 管理端", "ok");
    App.go("pc");
  }

  function handleChannelTarget(target, name) {
    if (!target) return;
    if (target.startsWith("pc:")) {
      UI.toast(`已通过 SSO 免密认证进入「${name}」`, "ok");
      PC.go(target.slice(3));
      return;
    }
    if (target.startsWith("mp:")) {
      App.go("mp", target.slice(3));
      return;
    }
    if (target === "ent") {
      const isStdEnt = !!(window.App && App.isStandard && App.isStandard());
      UI.toast(isStdEnt ? "企业数据统一在 PC 管理端「实习就业」维护" : "企业数据已整合进统一 PC 管理端「实习就业」维护（企业协同账号属预算外选配）", "info");
      PC.go("intern/company");
      return;
    }
    if (target === "cockpit") return App.go("cockpit");
    if (target.startsWith("toast:")) return UI.toast(target.slice(6), "info");
    UI.toast(`正在打开「${name}」`, "info");
  }

  function goSection(el, k) {
    if (k === "vr") return openVR();
    if (k === "video") return openVideoModal();
    if (k === "ai") { const ai = $(".pt-ai", el); if (ai) ai.classList.remove("hide"); return; }
    if (k === "sso") return sso();
    if (k === "qr") return UI.modal({ title: "招生小程序", body: `<div class="pt-qr-modal">${qr(2027, 180)}<p>微信扫一扫，进入${esc(S.name)}招生小程序</p><span class="muted">专业介绍 · 自主招生登记 · 录取查询 · 新生报到</span></div>` });
    const secMap = { edu: "eduParty", party: "eduParty", culture: "eduParty" };
    const target = $(`[data-sec="${k}"]`, el) || (secMap[k] && $(`[data-sec="${secMap[k]}"]`, el));
    const sc = $(".pt-scroll", el);
    if (target && sc) {
      const navH = ($(".pt-nav", el) || {}).offsetHeight || 0;
      const top = target.getBoundingClientRect().top - sc.getBoundingClientRect().top + sc.scrollTop - navH - 8;
      sc.scrollTo({ top: Math.max(0, top), behavior: "smooth" });
    }
    $$(".pt-nav-link", el).forEach(a => a.classList.toggle("on", a.dataset.nav === k));
    el.classList.remove("menu-open");
  }

  App.view("portal", {
    label: "门户网站", icon: "global-line", group: "product",
    mount(el) {
      const state = { slide: 0, nav: "home", deptKey: DEPTS[0].key, floatDismissed: false, pendingTop: false };
      let lastFloatSig = JSON.stringify([getSite().showFloatNotice, getSite().floatNotice, getSite().theme]);

      const themeOf = () => getSite().theme || "default";
      const renderBarMeta = () => {
        const sc = getSite();
        const urlEl = $("[data-bar-url]", el);
        const thEl = $("[data-bar-theme]", el);
        if (urlEl) urlEl.textContent = sc.domain || "www.hylgxx.net";
        if (thEl) {
          const t = themeOf();
          thEl.className = "tag " + (t === "festive" ? "danger" : t === "enroll" ? "accent" : "brand");
          thEl.textContent = THEME_NAME[t] || "常规办学版";
        }
      };

      const isStdPortal = !!(window.App && App.isStandard && App.isStandard());
      el.innerHTML = `<div class="pt-wrap">
        <div class="pt-bar">
          <span>${icon("global-line")}门户网站</span>
          <span class="pt-bar-url" data-bar-url></span>
          <span class="tag brand" data-bar-theme></span>
          ${isStdPortal ? `<span class="tag ok">等保二级安全防护 · 5年运维</span>` : ""}
          <div class="pt-bar-cms">
            ${isStdPortal ? "" : `<button class="btn sm" data-cms-go="cms/layout">${icon("layout-grid-line")}装修此页</button>`}
            <button class="btn sm" data-cms-go="cms/articles">${icon("article-line")}发布文章</button>
            ${isStdPortal ? `<button class="btn sm" data-cms-go="cms/ops">${icon("shield-check-line")}安全与5年运维</button>` : `<button class="btn sm" data-cms-go="cms/media">${icon("tv-2-line")}大屏总控</button>`}
          </div>
          <span class="grow"></span>
          <div class="btn-group">
            <button class="btn sm on" data-dev="pc">${icon("computer-line")}桌面端</button>
            <button class="btn sm" data-dev="mobile">${icon("smartphone-line")}手机预览</button>
          </div>
        </div>
        <div class="pt-stage">
          <div class="pt-frame pt-theme-${esc(themeOf())}">
            <div class="pt-scroll"><div class="pt-site">${renderSite(state)}</div></div>
            ${aiPanel()}
          </div>
        </div>
      </div>`;

      const wrap = $(".pt-wrap", el);
      const frame = $(".pt-frame", el);
      renderBarMeta();

      const showSlide = i => {
        const len = getSlides().length;
        if (!len) return;
        state.slide = ((i % len) + len) % len;
        $$(".pt-slide", el).forEach((s, k) => s.classList.toggle("on", k === state.slide));
        $$("[data-slide]", el).forEach((s, k) => s.classList.toggle("on", k === state.slide));
      };

      // 实时响应 PC 后台 CMS & 大屏素材更新
      const syncPortal = (payload) => {
        const sc = $(".pt-scroll", el);
        const resetTop = payload && (payload.type === "layout:scene" || payload.type === "layout:reset");
        if (resetTop) state.pendingTop = true;
        const prevTop = sc && !resetTop ? sc.scrollTop : 0;
        const floatSig = JSON.stringify([getSite().showFloatNotice, getSite().floatNotice, getSite().theme]);
        if (floatSig !== lastFloatSig) {
          state.floatDismissed = false;
          lastFloatSig = floatSig;
        }
        const slides = getSlides();
        if (state.slide >= slides.length) state.slide = 0;

        frame.className = `pt-frame pt-theme-${themeOf()}`;
        renderBarMeta();

        const siteEl = $(".pt-site", el);
        if (siteEl) siteEl.innerHTML = renderSite(state);

        const chipsEl = $(".pt-ai-chips", el);
        if (chipsEl) chipsEl.innerHTML = renderAiChipsHtml();

        const fab = $(".pt-ai-fab", el), aiBox = $(".pt-ai", el);
        const showAi = getSite().showAi !== false;
        if (fab) fab.classList.toggle("hide", !showAi);
        if (!showAi && aiBox) aiBox.classList.add("hide");

        if (sc) sc.scrollTop = prevTop;
      };
      STORE.on("cms:update", syncPortal);
      STORE.on("screen:update", syncPortal);
      STORE.on("custom:modules", syncPortal);

      // 演示顶栏快捷跳转
      on(el, "click", "[data-cms-go]", (e, b) => PC.go(b.dataset.cmsGo));
      on(el, "click", "[data-dev]", (e, b) => {
        wrap.classList.toggle("mobile", b.dataset.dev === "mobile");
        $$("[data-dev]", el).forEach(x => x.classList.toggle("on", x === b));
        $(".pt-scroll", el).scrollTop = 0;
      });

      // 导航与二级下拉菜单
      on(el, "click", "[data-nav]", (e, b) => {
        if (b.dataset.extUrl) return UI.toast(`外链栏目目标：${b.dataset.extUrl}`, "info");
        const k = b.dataset.nav;
        if (!["vr", "sso", "qr", "video", "ai"].includes(k)) state.nav = k;
        goSection(el, k);
      });
      on(el, "click", "[data-subnav]", (e, a) => {
        e.stopPropagation();
        if (a.dataset.extUrl) return UI.toast(`外链子栏目目标：${a.dataset.extUrl}`, "info");
        const sk = a.dataset.subnav, pk = a.dataset.parent;
        if (sk === "adm-guide") return openAdmissionDocModal("guide", el);
        if (sk === "adm-major") return openAdmissionDocModal("majors", el);
        if (sk === "adm-qa") return openAdmissionDocModal("qa", el);
        if (sk === "about-contact") return openAdmissionDocModal("contact", el);
        if (sk === "cul-video") return openVideoModal();
        if (sk === "news-notice") return openMoreListModal("notice", "公示通知");
        if (sk === "news-campus") return openMoreListModal("news", "校园要闻");
        if (sk === "edu-news" || sk === "edu-result") return openMoreListModal("edu", a.textContent.trim());
        if (sk === "party-work" || sk === "party-youth") return openMoreListModal("party", a.textContent.trim());
        state.nav = pk;
        goSection(el, pk);
      });
      on(el, "click", "[data-dismiss-float]", () => {
        state.floatDismissed = true;
        const bar = $(".pt-float-notice", el);
        if (bar) bar.remove();
      });
      on(el, "click", "[data-sso]", () => sso());
      on(el, "click", "[data-go-cockpit]", () => App.go("cockpit"));
      on(el, "click", "[data-go-mp]", (e, b) => App.go("mp", b.dataset.goMp || "student"));
      on(el, "click", "[data-burger]", () => el.classList.toggle("menu-open"));

      // 焦点图轮播控制
      on(el, "click", "[data-slide]", (e, b) => showSlide(+b.dataset.slide));
      on(el, "click", "[data-slide-step]", (e, b) => showSlide(state.slide + (+b.dataset.slideStep)));
      setInterval(() => {
        if (App.current() === "portal" && !document.hidden) {
          const len = getSlides().length;
          if (len > 1) showSlide((state.slide + 1) % len);
        }
      }, 6500);

      // 专业部 Tab 切换
      on(el, "click", "[data-dept-tab]", (e, b) => {
        state.deptKey = b.dataset.deptTab;
        $$("[data-dept-tab]", el).forEach(x => x.classList.toggle("on", x === b));
        const stage = $("[data-dept-stage]", el);
        if (stage) stage.innerHTML = renderDeptStageHtml(state.deptKey);
      });

      // 招生直达卡 / 文章 / 专题 / 宣传片 / 快速通道 / 办事指南
      on(el, "click", "[data-adm-doc]", (e, b) => openAdmissionDocModal(b.dataset.admDoc, el));
      on(el, "click", "[data-art]", (e, a) => { const art = findArticleById(a.dataset.art); if (art) openArticleModal(art); });
      on(el, "click", "[data-more]", (e, a) => openMoreListModal(a.dataset.more));
      on(el, "click", "[data-topic-id]", (e, b) => {
        const tp = (getPortal().topics || []).find(t => t.id === b.dataset.topicId);
        if (tp) openTopicModal(tp);
      });
      on(el, "click", "[data-play-video]", (e, b) => {
        const vid = getVideos().find(v => v.id === b.dataset.playVideo) || getDefaultVideo();
        openVideoModal(vid);
      });
      on(el, "click", "[data-ch-target]", (e, b) => handleChannelTarget(b.dataset.chTarget, b.dataset.chName));
      on(el, "click", "[data-office-id]", (e, b) => {
        const o = getOffices().find(x => x.id === b.dataset.officeId);
        if (!o) return;
        UI.modal({
          title: o.name + " · 办事指南", width: 720,
          body: `<div class="pt-office-md"><div class="muted">${icon("map-pin-2-line")} 办公地点：${esc(o.place)}　办公时间：工作日 8:30–12:00，14:30–17:30</div>
            <table class="tbl"><thead><tr><th>办理事项</th><th>办理方式</th><th>办理时限</th></tr></thead><tbody>${(o.items || []).map(r => `<tr><td>${esc(r[0])}</td><td>${esc(r[1])}</td><td>${esc(r[2])}</td></tr>`).join("")}</tbody></table></div>`
        });
      });
      on(el, "change", "[data-friend-select]", (e, s) => {
        if (!s.value) return;
        const name = s.options[s.selectedIndex].text;
        UI.toast(`政务友情链接：${name}（${s.value}）`, "info");
        s.value = "";
      });

      // 顶部全站搜索（文章 + 专业 + 专题）
      on(el, "keydown", "[data-pt-search]", (e, inp) => {
        if (e.key !== "Enter") return;
        const kw = inp.value.trim();
        if (!kw) return;
        const arts = pubArticles(null).concat(getNotices().filter(n => !findArticleById(n.id))).filter(a => (a.title + (a.sum || "") + (a.from || "")).includes(kw));
        const tps = getTopics().filter(t => (t.title + t.desc + t.owner).includes(kw));
        const mjs = DEPTS.flatMap(d => d.majors.map(m => ({ dept: d.name, major: m }))).filter(x => x.major.includes(kw) || x.dept.includes(kw));
        const m = UI.modal({
          title: `站内搜索：${esc(kw)}`, width: 720,
          body: (arts.length || tps.length || mjs.length)
            ? `${arts.length ? `<h4 style="margin:0 0 8px;">相关新闻与公示（${arts.length}）</h4><ul class="pt-list">${arts.slice(0, 8).map(a => `<li><a class="ellipsis" data-sr-art="${esc(a.id)}">${esc(a.title)}</a><span class="pt-date">${esc(a.date)}</span></li>`).join("")}</ul>` : ""}
               ${tps.length ? `<h4 style="margin:14px 0 8px;">相关专题专栏（${tps.length}）</h4><div class="row wrap" style="gap:6px;">${tps.map(t => `<button class="btn sm" data-sr-tp="${esc(t.id)}">${esc(t.title)}</button>`).join("")}</div>` : ""}
               ${mjs.length ? `<h4 style="margin:14px 0 8px;">相关在招专业（${mjs.length}）</h4><div class="row wrap" style="gap:6px;">${mjs.map(x => `<span class="tag brand">${esc(x.major)} · ${esc(x.dept)}</span>`).join("")}</div>` : ""}`
            : UI.empty(`未找到与“${kw}”相关的内容`),
          footer: [{ text: "关闭" }]
        });
        on(m.el, "click", "[data-sr-art]", (ev, a) => { const art = findArticleById(a.dataset.srArt); if (art) { m.close(); openArticleModal(art); } });
        on(m.el, "click", "[data-sr-tp]", (ev, b) => { const tp = (getPortal().topics || []).find(t => t.id === b.dataset.srTp); if (tp) { m.close(); openTopicModal(tp); } });
      });

      // AI 浮窗交互
      const ai = $(".pt-ai", el);
      if (ai) {
        on(el, "click", "[data-ai]", () => ai.classList.toggle("hide"));
        on(el, "click", "[data-ai-x]", () => ai.classList.add("hide"));
        on(el, "click", "[data-q]", (e, b) => {
          const item = getQa().find(q => (q.k || q.id) === b.dataset.q);
          if (item) ask(el, item.q, item.k || item.id);
        });
        const aiForm = $(".pt-ai-in", el);
        if (aiForm) aiForm.addEventListener("submit", e => {
          e.preventDefault();
          const i = $("input", e.target), v = i.value.trim();
          if (!v) return;
          i.value = "";
          ask(el, v);
        });
      }
      el._ptState = state;
    },
    show(el, sub) {
      if (el._ptState && el._ptState.pendingTop) {
        el._ptState.pendingTop = false;
        const sc = $(".pt-scroll", el);
        if (sc) sc.scrollTop = 0;
      }
      if (sub === "vr") return openVR();
      if (sub === "ai") { const ai = $(".pt-ai", el); if (ai) ai.classList.remove("hide"); return; }
      if (sub === "mobile") return $('[data-dev="mobile"]', el).click();
      if (sub) goSection(el, sub);
    }
  });
})();
