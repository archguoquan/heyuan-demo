/* =========================================================
   门户网站：学校官网规范（校徽 / 标准字 / 导航 / 焦点图 / 新闻通知 / 专业 / 招生 / VR / 办事指南）
   响应式：.pt-site 使用容器查询；“手机预览”把容器宽度切到 390px
   ========================================================= */
(function () {
  "use strict";
  const { $, $$, esc, icon, emblem, on } = UI;
  const S = DATA.SCHOOL, DEPTS = DATA.DEPTS, fmt = DATA.fmt;

  const NAV = [["home", "首页"], ["about", "学校概况"], ["news", "新闻动态"], ["notice", "通知公告"], ["majors", "专业设置"], ["admission", "招生就业"], ["guide", "办事指南"], ["open", "信息公开"]];

  const NEWS = [
    { date: "2026-12-03", title: "我校举行 2026 年秋季学期技能节开幕式", sum: "本届技能节设数控车削、工业机器人编程、中餐热菜、直播电商等 18 个赛项，全校 2,100 余名学生报名参赛。", from: "党政办公室" },
    { date: "2026-12-01", title: "市教育局专家组来校开展高水平中职学校建设中期检查", sum: "", from: "党政办公室" },
    { date: "2026-11-28", title: "智能制造专业部与河源高新区精密智造有限公司共建产业学院", sum: "", from: "智能制造专业部" },
    { date: "2026-11-26", title: "我校学子在河源市职业院校技能大赛中获一等奖 6 项", sum: "", from: "教务科" },
    { date: "2026-11-20", title: `2027 届顶岗实习双选会举行，${S.partnerCompanies} 家合作企业进校招聘`, sum: "", from: "招生与就业指导科" },
    { date: "2026-11-15", title: "学校开展冬季消防安全疏散演练", sum: "", from: "总务科" }
  ];
  const NOTICES = DOMAIN.NOTICES.map(n => ({ date: n.time.slice(0, 10), title: n.title, from: n.from, top: n.top })).concat([
    { date: "2026-11-27", title: "关于做好 2026 年职业技能等级认定报名工作的通知", from: "教务科" },
    { date: "2026-11-24", title: "关于公布第 13 周文明班评比结果的通知", from: "学生科" }
  ]);

  const OFFICES = [
    { name: "党政办公室", icon: "government-line", place: "行政楼 2 楼", items: [["公文收发与用印申请", "OA 线上办理", "1 个工作日"], ["来访接待预约", "电话 / 现场", "当日"], ["信息公开申请", "线上提交", "15 个工作日"]] },
    { name: "教务科", icon: "book-open-line", place: "行政楼 3 楼", items: [["成绩证明 / 在读证明", "小程序申请", "2 个工作日"], ["补考与重修报名", "小程序申请", "按通知时间"], ["1+X 证书报名", "小程序申请", "按批次"]] },
    { name: "学生科", icon: "user-star-line", place: "行政楼 1 楼", items: [["请假（超过 3 天）审批", "小程序电子假条", "1 个工作日"], ["学生证补办", "现场办理", "3 个工作日"], ["资助申请", "小程序申请", "按批次"]] },
    { name: "招生与就业指导科", icon: "graduation-cap-line", place: "行政楼 1 楼", items: [["招生咨询", "电话 / 在线咨询", "当日"], ["三方协议签订", "线上签署", "3 个工作日"], ["就业推荐表", "现场办理", "2 个工作日"]] },
    { name: "实训中心", icon: "settings-5-line", place: "实训中心 1 楼", items: [["实训室预约", "小程序预约", "即时"], ["安全准入考试", "小程序在线考试", "即时"], ["设备报修", "扫码报修", "3 小时内响应"]] },
    { name: "总务科", icon: "tools-line", place: "行政楼 1 楼", items: [["后勤报修", "小程序报修", "按工单时限"], ["安全隐患上报", "随手拍", "当日处置"], ["场地借用", "OA 申请", "2 个工作日"]] },
    { name: "财务室", icon: "wallet-3-line", place: "行政楼 2 楼", items: [["缴费查询与票据", "小程序查询", "即时"], ["报销业务", "财务系统", "5 个工作日"], ["退费申请", "现场办理", "10 个工作日"]] },
    { name: "培训科", icon: "presentation-line", place: "实训楼 4 楼", items: [["社会培训报名", "线上 / 现场", "按班次"], ["职业技能等级认定", "线上报名", "按批次"], ["培训证明开具", "现场办理", "2 个工作日"]] },
    { name: "团委", icon: "flag-line", place: "崇德楼 1 楼", items: [["志愿服务时长认定", "小程序申报", "5 个工作日"], ["社团成立与年审", "现场提交", "按学期"], ["团员组织关系转接", "线上办理", "5 个工作日"]] }
  ];

  const LEVEL_ORDER = ["全日制", "三二分段", "3+4中本贯通"];
  const LEVEL_TAG = { "全日制": "", "三二分段": "brand", "3+4中本贯通": "accent" };
  const LEVEL_TXT = { "全日制": "全日制中职", "三二分段": "三二分段", "3+4中本贯通": "3+4 中本贯通" };
  function majorsOf(d) {
    return d.majors.map(name => {
      const its = d.items.filter(i => i.name === name);
      return { name, levels: LEVEL_ORDER.filter(l => its.some(i => i.level === l)), plan: its.reduce((s, i) => s + i.plan, 0) };
    });
  }

  // ---------- AI 招生问答 ----------
  const QA = [
    { k: "majors", q: "学校开设哪些专业？", kw: /专业|学什么|开设/, a: () => `学校设 ${DEPTS.length} 个专业部、${S.majors} 个专业，共 ${S.enrollItems} 个招生项目：<ul>${DEPTS.map(d => `<li><b>${esc(d.short)}</b>：${d.majors.map(esc).join("、")}</li>`).join("")}</ul>可在页面“专业设置”栏目查看各专业的培养层次。` },
    { k: "fee", q: "学费和资助政策是怎样的？", kw: /学费|费用|收费|资助|助学金|多少钱/, a: () => `全日制中职学生按国家和广东省中职免学费政策执行，三二分段、3+4 中本贯通在中职阶段同样适用。住宿费、教材费等按物价部门核定标准收取。<br>符合条件的学生可申请国家助学金，学校另设奖学金和勤工助学岗位。具体标准以当年招生简章为准。` },
    { k: "dorm", q: "住宿条件怎么样？", kw: /住宿|宿舍|住校|寝室/, a: () => `学校有学生宿舍 ${S.dormBuildings} 栋、${S.dormRooms} 间，住校生约 ${fmt(S.boarders)} 人。宿舍实行宿管员 24 小时值班、门禁考勤与归寝提醒，家长可在小程序查看孩子的入校与归寝记录。` },
    { k: "path", q: "3+4 和三二分段有什么区别？", kw: /3\+4|三二|分段|贯通|升学|本科|大专|高职/, a: () => { const all = DEPTS.flatMap(d => d.items); const by = l => [...new Set(all.filter(i => i.level === l).map(i => i.name))].join("、"); return `<b>3+4 中本贯通</b>：中职 3 年 + 本科 4 年，转段考核合格后升入对口本科院校。开设专业：${by("3+4中本贯通")}。<br><b>三二分段</b>：中职 3 年 + 高职 2 年，转段考核合格后升入合作高职院校，毕业获大专学历。开设专业：${by("三二分段")}。<br>两类项目均通过中考志愿录取，录取分数线高于全日制中职。`; } },
    { k: "flow", q: "录取流程是什么？", kw: /录取|流程|报名|怎么报|分数|志愿|报到/, a: () => `<ol><li>中考志愿填报（或在本网站“招生入口”完成自主招生登记）</li><li>按中考成绩和志愿择优录取</li><li>在本网站或招生小程序查询录取结果</li><li>领取录取通知书，查看报到须知</li><li>按通知时间到校报到，完成缴费、分班与宿舍分配</li></ol>2026 年自主招生登记人数 ${fmt(S.enroll2026)} 人，覆盖生源初中 ${S.feederSchools} 所。` }
  ];

  // ---------- SVG：焦点图插画 ----------
  function heroArt(kind) {
    const st = 'fill="none" stroke="rgba(255,255,255,.55)" stroke-width="1.5"';
    const st2 = 'fill="rgba(255,255,255,.06)" stroke="rgba(255,255,255,.35)" stroke-width="1"';
    if (kind === 0) return `<svg viewBox="0 0 560 300" class="pt-hero-art">
      <path d="M0 270H560" ${st}/>
      <rect x="40" y="120" width="120" height="150" ${st2}/><rect x="180" y="70" width="170" height="200" ${st2}/><rect x="370" y="140" width="140" height="130" ${st2}/>
      ${Array.from({ length: 8 }, (_, r) => Array.from({ length: 6 }, (_, c) => `<rect x="${196 + c * 25}" y="${88 + r * 22}" width="14" height="10" fill="rgba(255,255,255,${(r + c) % 5 === 0 ? .5 : .16})"/>`).join("")).join("")}
      ${Array.from({ length: 5 }, (_, r) => Array.from({ length: 4 }, (_, c) => `<rect x="${56 + c * 26}" y="${140 + r * 24}" width="14" height="10" fill="rgba(255,255,255,.16)"/>`).join("")).join("")}
      ${Array.from({ length: 4 }, (_, r) => Array.from({ length: 5 }, (_, c) => `<rect x="${384 + c * 24}" y="${160 + r * 24}" width="12" height="10" fill="rgba(255,255,255,.16)"/>`).join("")).join("")}
      <path d="M180 70L265 34L350 70" ${st}/><path d="M265 34V18" ${st}/><path d="M265 18h22v10h-22" fill="#E8710A" stroke="none"/>
      <circle cx="476" cy="60" r="22" ${st}/></svg>`;
    if (kind === 1) return `<svg viewBox="0 0 560 300" class="pt-hero-art">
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
  const SLIDES = [
    { tag: "招生", title: "2027 年招生咨询通道开放", sub: `${DEPTS.length} 个专业部 · ${S.majors} 个专业 · ${S.enrollItems} 个招生项目，含 3+4 中本贯通、三二分段`, btns: [["admission", "招生入口", "primary"], ["vr", "VR 看校", ""]] },
    { tag: "技能", title: "市职业院校技能大赛获一等奖 6 项", sub: "工业机器人技术应用、新能源汽车检修、电子商务运营等赛项取得佳绩", btns: [["news", "查看新闻", "primary"]] },
    { tag: "就业", title: "产教融合 · 工学结合", sub: `与 ${S.partnerCompanies} 家企业开展合作，2027 届 ${fmt(S.internsOnDuty)} 名学生在岗实习，就业率 ${S.employmentRate}%`, btns: [["admission", "就业信息", "primary"]] }
  ];

  function qr(seed, size = 120) {
    const r = DATA.makeRng(seed), n = 25, c = size / n; let g = "";
    const finder = (x, y) => `<rect x="${x * c}" y="${y * c}" width="${7 * c}" height="${7 * c}" fill="#1E2633"/><rect x="${(x + 1) * c}" y="${(y + 1) * c}" width="${5 * c}" height="${5 * c}" fill="#fff"/><rect x="${(x + 2) * c}" y="${(y + 2) * c}" width="${3 * c}" height="${3 * c}" fill="#1E2633"/>`;
    for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const inF = (x < 8 && y < 8) || (x > n - 9 && y < 8) || (x < 8 && y > n - 9); if (!inF && r.chance(0.48)) g += `<rect x="${x * c}" y="${y * c}" width="${c}" height="${c}" fill="#1E2633"/>`; }
    return `<svg viewBox="0 0 ${size} ${size}" width="${size}" height="${size}" class="pt-qr"><rect width="${size}" height="${size}" fill="#fff"/>${g}${finder(0, 0)}${finder(n - 7, 0)}${finder(0, n - 7)}</svg>`;
  }

  // ---------- 页面 ----------
  function site() {
    const sec = (id, title, more, body, cls = "") => `<section class="pt-sec ${cls}" data-sec="${id}"><div class="pt-in"><div class="pt-sec-hd"><h2>${title}</h2>${more ? `<a class="pt-more" data-toast="${esc(more)}">更多${icon("arrow-right-s-line")}</a>` : ""}</div>${body}</div></section>`;
    return `
    <div class="pt-util"><div class="pt-in"><span>欢迎访问${esc(S.name)}官方网站</span><span class="grow"></span><a data-nav="open">信息公开</a><a data-toast="校园邮箱">校园邮箱</a><a data-nav="guide">办事指南</a><button class="pt-sso" data-sso>${icon("shield-user-line")}统一身份认证</button></div></div>
    <header class="pt-hd"><div class="pt-in">
      <div class="pt-logo">${emblem(64, false)}<div><div class="pt-logo-name">${esc(S.name)}</div><div class="pt-logo-sub">${esc(S.title)}</div></div></div>
      <span class="grow"></span>
      <div class="pt-search">${icon("search-line")}<input placeholder="搜索新闻、通知、专业"></div>
      <button class="pt-burger" data-burger>${icon("menu-unfold-line")}</button>
    </div></header>
    <nav class="pt-nav"><div class="pt-in">${NAV.map(([k, t], i) => `<a data-nav="${k}" class="${i === 0 ? "on" : ""}">${t}</a>`).join("")}</div></nav>

    <section class="pt-hero" data-sec="home">
      ${SLIDES.map((s, i) => `<div class="pt-slide ${i === 0 ? "on" : ""}"><div class="pt-in pt-hero-in">
        <div class="pt-hero-txt"><span class="pt-hero-tag">${s.tag}</span><h1>${esc(s.title)}</h1><p>${esc(s.sub)}</p><div class="pt-hero-btns">${s.btns.map(b => `<button class="pt-btn ${b[2]}" data-nav="${b[0]}">${b[1]}</button>`).join("")}</div></div>
        ${heroArt(i)}</div></div>`).join("")}
      <div class="pt-dots">${SLIDES.map((s, i) => `<button data-slide="${i}" class="${i === 0 ? "on" : ""}"></button>`).join("")}</div>
    </section>

    <div class="pt-quick"><div class="pt-in"><div class="pt-quick-grid">
      ${[["graduation-cap-line", "招生报名", "admission"], ["landscape-line", "VR 看校", "vr"], ["qr-code-line", "招生小程序", "qr"], ["file-list-3-line", "办事指南", "guide"], ["shield-user-line", "统一认证", "sso"], ["government-line", "信息公开", "open"]]
        .map(([ic, t, k]) => `<button class="pt-q" data-nav="${k}">${icon(ic)}<span>${t}</span></button>`).join("")}
    </div></div></div>

    <section class="pt-sec" data-sec="news"><div class="pt-in pt-two">
      <div><div class="pt-sec-hd"><h2>新闻动态</h2><a class="pt-more" data-toast="新闻动态">更多${icon("arrow-right-s-line")}</a></div>
        <div class="pt-news-top"><div class="pt-news-img">${heroArt(0)}</div><div><div class="pt-date">${NEWS[0].date}</div><h3>${esc(NEWS[0].title)}</h3><p>${esc(NEWS[0].sum)}</p></div></div>
        <ul class="pt-list">${NEWS.slice(1).map(n => `<li><a class="ellipsis" data-toast="${esc(n.title)}">${esc(n.title)}</a><span class="pt-date">${n.date.slice(5)}</span></li>`).join("")}</ul></div>
      <div data-sec="notice"><div class="pt-sec-hd"><h2>通知公告</h2><a class="pt-more" data-toast="通知公告">更多${icon("arrow-right-s-line")}</a></div>
        <ul class="pt-notice">${NOTICES.slice(0, 6).map(n => `<li><div class="pt-cal"><b>${n.date.slice(8)}</b><span>${n.date.slice(0, 7)}</span></div><div class="grow"><a data-toast="${esc(n.title)}">${n.top ? '<span class="pt-top">置顶</span>' : ""}${esc(n.title)}</a><div class="pt-from">${esc(n.from)}</div></div></li>`).join("")}</ul></div>
    </div></section>

    ${sec("about", "学校概况", "", `<div class="pt-about">
      <p>${esc(S.name)}是${esc(S.title)}，设智能制造、电子信息、交通旅游、商务管理、艺术教育 ${DEPTS.length} 个专业部，开设 ${S.majors} 个专业。学校坚持产教融合、工学结合，建有实训室 ${S.labs} 间、校内外实训基地 ${S.trainingBases} 个，与 ${S.partnerCompanies} 家企业开展合作。</p>
      <div class="pt-stats">${[[fmt(S.students), "在校生"], [S.teachers, "教职工"], [S.majors, "在招专业"], [S.labs, "实训室"], [S.partnerCompanies, "合作企业"], [S.employmentRate + "%", "就业率"]].map(([v, l]) => `<div><b class="num">${v}</b><span>${l}</span></div>`).join("")}</div></div>`, "pt-gray")}

    ${sec("majors", "专业设置", "", `<p class="pt-lead">${DEPTS.length} 个专业部 · ${S.majors} 个专业 · ${S.enrollItems} 个招生项目　<span class="tag">全日制中职</span> <span class="tag brand">三二分段</span> <span class="tag accent">3+4 中本贯通</span></p>
      <div class="pt-depts">${DEPTS.map(d => `<div class="pt-dept"><div class="pt-dept-hd"><b>${esc(d.name)}</b><span>${d.majors.length} 个专业</span></div>
        <ul>${majorsOf(d).map(m => `<li><span class="pt-mname">${esc(m.name)}</span><span class="pt-lv">${m.levels.map(l => `<span class="tag ${LEVEL_TAG[l]}">${l === "3+4中本贯通" ? "3+4" : l === "三二分段" ? "三二" : "中职"}</span>`).join("")}</span></li>`).join("")}</ul></div>`).join("")}</div>`)}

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
      <div class="pt-vr-txt"><span>${icon("landscape-line")}VR 全景看校</span><h3>在线浏览校园与实训基地</h3><p>校门、教学区、实训中心、学生宿舍、运动场 720° 全景</p></div>
      <span class="pt-btn primary">进入全景${icon("arrow-right-line")}</span></button></div></section>

    ${sec("guide", "办事指南", "", `<div class="pt-guide">${OFFICES.map((o, i) => `<button class="pt-office" data-office="${i}"><span class="pt-office-ic">${icon(o.icon)}</span><div class="grow"><b>${esc(o.name)}</b><span>${o.items.map(x => esc(x[0])).slice(0, 2).join(" · ")}</span></div>${icon("arrow-right-s-line")}</button>`).join("")}</div>`, "pt-gray")}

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
  const SPOTS = [["校门", 0], ["教学区", 480], ["实训中心", 960], ["学生宿舍", 1440], ["运动场", 1920]];
  function panoSvg(scale = 1) {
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
    SPOTS.forEach(([n, x]) => { g += `<g transform="translate(${x + 240} 372)"><circle r="14" fill="#E8710A" opacity=".25"/><circle r="6" fill="#E8710A"/></g>`; });
    return `<svg viewBox="0 0 ${PANO_W} ${PANO_H}" width="${PANO_W * scale}" height="${PANO_H * scale}" preserveAspectRatio="xMidYMid slice">${g}</svg>`;
  }
  function openVR() {
    UI.modal({
      title: "VR 全景看校", width: 960, footer: null,
      body(body, ctx) {
        body.classList.add("pt-vr-bd");
        body.innerHTML = `<div class="pt-vr"><div class="pt-vr-strip">${panoSvg()}${panoSvg()}</div>
          <div class="pt-vr-hud"><span class="pt-vr-deg num">0°</span><span>${icon("drag-move-2-line")}拖动画面浏览 · 上下拖动俯仰</span></div>
          <div class="pt-vr-compass"><i></i></div></div>
          <div class="pt-vr-spots">${SPOTS.map(([n], i) => `<button data-spot="${i}" class="${i === 0 ? "on" : ""}">${icon("map-pin-2-line")}${n}</button>`).join("")}<span class="grow"></span><button data-auto class="on">${icon("refresh-line")}自动旋转</button></div>`;
        const view = $(".pt-vr", body), strip = $(".pt-vr-strip", body), deg = $(".pt-vr-deg", body), needle = $(".pt-vr-compass i", body);
        let x = 0, y = -50, auto = true, drag = null, anim = null;
        const apply = () => {
          x = ((x % PANO_W) + PANO_W) % PANO_W;
          y = Math.max(-(PANO_H - view.clientHeight), Math.min(0, y));
          strip.style.transform = `translate(${-x}px, ${y}px)`;
          const d = Math.round(x / PANO_W * 360); deg.textContent = d + "°"; needle.style.transform = `rotate(${d}deg)`;
          const cur = SPOTS.reduce((b, s, i) => Math.abs(((x + 240 - (s[1] + 240)) % PANO_W + PANO_W) % PANO_W) < 240 ? i : b, -1);
          $$("[data-spot]", body).forEach((b, i) => b.classList.toggle("on", i === cur));
        };
        const tick = () => { if (!body.isConnected) return; if (auto && !drag) { x += 0.6; apply(); } requestAnimationFrame(tick); };
        view.addEventListener("pointerdown", e => { drag = { sx: e.clientX, sy: e.clientY, x, y }; view.setPointerCapture(e.pointerId); view.classList.add("drag"); strip.style.transition = ""; });
        view.addEventListener("pointermove", e => { if (!drag) return; x = drag.x - (e.clientX - drag.sx); y = drag.y + (e.clientY - drag.sy); apply(); });
        const end = () => { drag = null; view.classList.remove("drag"); };
        view.addEventListener("pointerup", end); view.addEventListener("pointercancel", end);
        on(body, "click", "[data-spot]", (e, b) => {
          auto = false; $("[data-auto]", body).classList.remove("on");
          strip.style.transition = "transform .6s ease"; x = SPOTS[+b.dataset.spot][1] + 240 - view.clientWidth / 2; apply();
          clearTimeout(anim); anim = setTimeout(() => (strip.style.transition = ""), 650);
        });
        on(body, "click", "[data-auto]", (e, b) => { auto = !auto; b.classList.toggle("on", auto); });
        requestAnimationFrame(() => { apply(); tick(); });
      }
    });
  }

  // ---------- AI 浮窗 ----------
  function aiPanel() {
    return `<button class="pt-ai-fab" data-ai>${icon("robot-2-line")}<span>招生咨询</span></button>
      <div class="pt-ai hide"><div class="pt-ai-hd">${icon("robot-2-line")}<div class="grow"><b>AI 招生助手</b><span>依据学校公开招生信息作答</span></div><button data-ai-x>${icon("close-line")}</button></div>
        <div class="pt-ai-bd"><div class="pt-msg bot">你好，我是${esc(S.shortName)}招生助手。可以问我专业设置、学费资助、住宿、升学路径和录取流程。</div></div>
        <div class="pt-ai-chips">${QA.map(q => `<button data-q="${q.k}">${esc(q.q)}</button>`).join("")}</div>
        <form class="pt-ai-in"><input placeholder="输入你的问题"><button type="submit">${icon("send-plane-line")}</button></form></div>`;
  }
  function ask(root, text, k) {
    const bd = $(".pt-ai-bd", root);
    const item = k ? QA.find(q => q.k === k) : QA.find(q => q.kw.test(text));
    bd.insertAdjacentHTML("beforeend", `<div class="pt-msg me">${esc(text)}</div><div class="pt-msg bot typing"><i></i><i></i><i></i></div>`);
    bd.scrollTop = bd.scrollHeight;
    setTimeout(() => {
      const t = $(".typing", bd); if (!t) return;
      t.classList.remove("typing");
      t.innerHTML = item ? item.a() : `这个问题我暂时无法准确回答。你可以换个问法，或拨打招生咨询电话、在“办事指南 · 招生与就业指导科”中查看联系方式。`;
      bd.scrollTop = bd.scrollHeight;
    }, 500);
  }

  function goSection(el, k) {
    if (k === "vr") return openVR();
    if (k === "sso") return sso();
    if (k === "qr") return UI.modal({ title: "招生小程序", body: `<div class="pt-qr-modal">${qr(2027, 180)}<p>微信扫一扫，进入${esc(S.name)}招生小程序</p><span class="muted">专业介绍 · 自主招生登记 · 录取查询 · 新生报到</span></div>` });
    const target = $(`[data-sec="${k}"]`, el);
    const sc = $(".pt-scroll", el);
    if (target && sc) sc.scrollTo({ top: Math.max(0, target.offsetTop - ($(".pt-nav", el).offsetHeight || 0) - 8), behavior: "smooth" });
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
      el.innerHTML = `<div class="pt-wrap">
        <div class="pt-bar"><span>${icon("global-line")}门户网站</span><span class="pt-bar-url">学校官网 · 首页</span><span class="grow"></span>
          <div class="btn-group"><button class="btn sm on" data-dev="pc">${icon("computer-line")}桌面端</button><button class="btn sm" data-dev="mobile">${icon("smartphone-line")}手机预览</button></div></div>
        <div class="pt-stage"><div class="pt-frame"><div class="pt-scroll"><div class="pt-site">${site()}</div></div>${aiPanel()}</div></div></div>`;
      const wrap = $(".pt-wrap", el);

      on(el, "click", "[data-dev]", (e, b) => {
        wrap.classList.toggle("mobile", b.dataset.dev === "mobile");
        $$("[data-dev]", el).forEach(x => x.classList.toggle("on", x === b));
        $(".pt-scroll", el).scrollTop = 0;
      });
      on(el, "click", "[data-nav]", (e, b) => goSection(el, b.dataset.nav));
      on(el, "click", "[data-sso]", () => sso());
      on(el, "click", "[data-burger]", () => el.classList.toggle("menu-open"));
      on(el, "click", "[data-toast]", (e, a) => UI.toast(`「${a.dataset.toast}」页面由 CMS 内容管理后台维护`, "info"));
      on(el, "click", "[data-office]", (e, b) => {
        const o = OFFICES[+b.dataset.office];
        UI.modal({ title: o.name + " · 办事指南", width: 720, body: `<div class="pt-office-md"><div class="muted">${icon("map-pin-2-line")} 办公地点：${esc(o.place)}　办公时间：工作日 8:30–12:00，14:30–17:30</div>
          <table class="tbl"><thead><tr><th>办理事项</th><th>办理方式</th><th>办理时限</th></tr></thead><tbody>${o.items.map(r => `<tr><td>${esc(r[0])}</td><td>${esc(r[1])}</td><td>${esc(r[2])}</td></tr>`).join("")}</tbody></table></div>` });
      });

      // 焦点图
      let cur = 0;
      const showSlide = i => { cur = i; $$(".pt-slide", el).forEach((s, k) => s.classList.toggle("on", k === i)); $$("[data-slide]", el).forEach((s, k) => s.classList.toggle("on", k === i)); };
      on(el, "click", "[data-slide]", (e, b) => showSlide(+b.dataset.slide));
      setInterval(() => { if (App.current() === "portal" && !document.hidden) showSlide((cur + 1) % SLIDES.length); }, 6000);

      // AI
      const ai = $(".pt-ai", el);
      on(el, "click", "[data-ai]", () => ai.classList.toggle("hide"));
      on(el, "click", "[data-ai-x]", () => ai.classList.add("hide"));
      on(el, "click", "[data-q]", (e, b) => ask(el, QA.find(q => q.k === b.dataset.q).q, b.dataset.q));
      $(".pt-ai-in", el).addEventListener("submit", e => { e.preventDefault(); const i = $("input", e.target); const v = i.value.trim(); if (!v) return; i.value = ""; ask(el, v); });
    },
    show(el, sub) {
      if (sub === "vr") openVR();
      if (sub === "ai") $(".pt-ai", el).classList.remove("hide");
      if (sub === "mobile") $('[data-dev="mobile"]', el).click();
    }
  });
})();
