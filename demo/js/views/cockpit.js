/* =========================================================
   领导驾驶舱（1920×1080 设计稿，等比缩放）
   口径：DATA.SCHOOL；预警与动态：DOMAIN.ALERTS / RISKS / LEAVES / REPAIRS + STORE 事件
   ========================================================= */
(function () {
  "use strict";
  const { $, $$, esc, icon, emblem, on, chart } = UI;
  const S = DATA.SCHOOL, DEPTS = DATA.DEPTS, fmt = DATA.fmt;
  const C = { hi: "#5B8FD6", mid: "#3A6BA8", low: "#24497A", accent: "#E8710A", ok: "#3FA36F", fg2: "#8FA6C4" };
  const WEEK = ["日", "一", "二", "三", "四", "五", "六"];

  // ---------- 专业部占比与差异（固定种子） ----------
  const deptCount = d => d.items.reduce((s, i) => s + i.count, 0);
  const deptPlan = d => d.items.reduce((s, i) => s + i.plan, 0);
  const TOTAL_ENROLL = DEPTS.reduce((s, d) => s + deptCount(d), 0);
  const TOTAL_PLAN = DEPTS.reduce((s, d) => s + deptPlan(d), 0);
  const DELTA = { all: { att: 0, cls: 0, emp: 0, cert: 0, ev: 0, acc: 0, book: 1, clock: 0 } };
  DEPTS.forEach((d, i) => {
    const r = DATA.makeRng(9100 + i * 7);
    DELTA[d.key] = { att: r.int(-9, 7) / 10, cls: r.int(-8, 6) / 10, emp: r.int(-18, 12) / 10, cert: r.int(-70, 60) / 10, ev: r.int(-20, 15) / 10, acc: r.int(-40, 35) / 10, book: 1, clock: r.int(-20, 12) / 10 };
  });

  const st = { dept: "all", inspect: false, zone: "dorm", feed: [], timer: null, clock: null, start: Date.now() };

  function metrics() {
    const k = st.dept, dl = DELTA[k];
    const dept = k === "all" ? null : DEPTS.find(d => d.key === k);
    const sh = dept ? deptCount(dept) / TOTAL_ENROLL : 1;
    const inDept = r => !dept || r.dept === dept.name;
    const labs = DOMAIN.LABS.filter(inDept);
    const students = Math.round(S.students * sh);
    const interns = Math.round(S.internsOnDuty * sh);
    const onCampus = students - interns;
    const attendance = +(S.attendanceRate + dl.att).toFixed(1);
    return {
      k, dept, sh, inDept, labs,
      students, interns, onCampus, attendance,
      present: Math.round(onCampus * attendance / 100),
      boarders: Math.round(S.boarders * sh),
      classes: Math.round(S.classes * sh),
      majors: dept ? dept.majors.length : S.majors,
      companies: dept ? Math.round(S.partnerCompanies * sh * 1.35) : S.partnerCompanies,
      employment: +(S.employmentRate + dl.emp).toFixed(1),
      match: +(S.matchRate + dl.emp * 1.4).toFixed(1),
      cert: +(S.certRate + dl.cert).toFixed(1),
      labCount: dept ? Math.round(S.labs * sh) : S.labs,
      labUtil: +(labs.reduce((s, l) => s + l.util, 0) / Math.max(1, labs.length)).toFixed(1),
      classAtt: +(S.attendanceRate - 0.8 + dl.cls).toFixed(1),
      evalScore: +(93.1 + dl.ev).toFixed(1),
      evalJoin: +(95.2 + dl.ev / 2).toFixed(1),
      bookings: Math.round(412 * sh),
      bookingsToday: Math.round(86 * sh),
      accessPass: +(91.4 + dl.acc).toFixed(1),
      clockRate: +(96.8 + dl.clock).toFixed(1),
      diaryRate: +(93.5 + dl.clock * 1.2).toFixed(1),
      enroll: dept ? deptCount(dept) : TOTAL_ENROLL,
      plan: dept ? deptPlan(dept) : TOTAL_PLAN
    };
  }

  // ---------- 工具 ----------
  const mask = t => (st.inspect ? String(t).replace(/([\u4e00-\u9fa5])\*[\u4e00-\u9fa5]?/g, "$1**") : String(t));
  const today = DATA.fmtDate(DATA.TODAY);
  const hm = t => { if (!t) return ""; const [d, h] = t.split(" "); return d === today ? h : "昨日 " + h; };
  const nowStr = () => { const d = new Date(DATA.TODAY.getTime() + (Date.now() - st.start)); return `${DATA.fmtDate(d)} ${DATA.pad(d.getHours())}:${DATA.pad(d.getMinutes())}`; };
  const lvTag = lv => `<span class="ck-lv ${lv}">${{ high: "高", mid: "中", low: "低" }[lv] || "—"}</span>`;
  const statTxt = s => ({ todo: "待处置", doing: "处置中", closed: "已结案" }[s] || s);
  const panel = (title, body, extra = "", cls = "") => `<section class="ck-panel ${cls}"><div class="ck-ph"><h3>${title}</h3><div class="ck-ph-x">${extra}</div></div><div class="ck-pb">${body}</div></section>`;
  const stat = (label, val, unit = "", tone = "", foot = "") => `<div class="ck-stat ${tone}"><div class="ck-stat-l">${label}</div><div class="ck-stat-v"><b class="num">${val}</b>${unit ? `<small>${unit}</small>` : ""}</div>${foot ? `<div class="ck-stat-f">${foot}</div>` : ""}</div>`;

  const bars = (items, max) => { const mx = max || Math.max(...items.map(i => i.value)) || 1; return `<div class="ck-bars">${items.map(i => `<div class="ck-bar"><span class="ellipsis">${esc(i.label)}</span><i><b style="width:${(i.value / mx * 100).toFixed(1)}%" class="${i.warn ? "warn" : ""}"></b></i><em class="num">${i.display ?? i.value}</em></div>`).join("")}</div>`; };

  // ---------- 骨架 ----------
  function skeleton() {
    return `
    <div class="ck-stage">
      <header class="ck-hd">
        <div class="ck-hd-l">${emblem(44)}<div><div class="ck-school">${esc(S.name)}</div><div class="ck-school-sub">${esc(S.title)}</div></div></div>
        <div class="ck-title"><h1>智慧校园运行驾驶舱</h1><div class="ck-title-sub">${esc(S.term)} · 第 ${S.week} 周</div></div>
        <div class="ck-hd-r">
          <div class="ck-clock"><b class="num" data-clock>16:30:00</b><span>${today} 星期${WEEK[DATA.TODAY.getDay()]}</span></div>
          <button class="ck-switch" data-inspect><i></i><span>视察模式</span></button>
          <button class="ck-ibtn" data-fs title="全屏">${icon("fullscreen-line")}</button>
        </div>
      </header>
      <div class="ck-sub">
        <div class="ck-seg">${[{ key: "all", short: "全校" }].concat(DEPTS).map(d => `<button data-dept="${d.key}" class="${d.key === "all" ? "on" : ""}">${esc(d.short)}</button>`).join("")}</div>
        <div class="ck-sub-r"><span class="ck-live"><i></i>数据更新 <b class="num" data-upd>${nowStr()}</b></span><span>来源：智威一卡通 · 学工 · 实习 · 实训 · 报修</span></div>
      </div>
      <div class="ck-banner hide">${icon("flag-line")}<span>热烈欢迎各位领导莅临${esc(S.name)}检查指导</span></div>
      <div class="ck-kpis" data-kpis></div>
      <div class="ck-main">
        <div class="ck-col" data-left></div>
        <div class="ck-center">
          <section class="ck-panel ck-map-panel"><div class="ck-ph"><h3>校园分区态势</h3><div class="ck-ph-x"><span class="ck-legend"><i class="z"></i>功能分区<i class="a"></i>待处置预警</span></div></div>
            <div class="ck-pb ck-map-wrap"><div class="ck-map" data-map></div><div class="ck-zone" data-zinfo></div></div></section>
          <div class="ck-center-b">
            <div data-alerts class="ck-slot"></div>
            <div data-feed class="ck-slot"></div>
          </div>
        </div>
        <div class="ck-col" data-right></div>
      </div>
    </div>`;
  }

  // ---------- 第一排指标 ----------
  function renderKpis(root, m) {
    const list = [
      { label: "在校生", icon: "user-3-line", val: fmt(m.students), unit: "人", foot: `住校 ${fmt(m.boarders)} · ${m.classes} 个班` },
      { label: "今日到校率", icon: "door-open-line", val: m.attendance, unit: "%", foot: `应到 ${fmt(m.onCampus)} · 实到 ${fmt(m.present)}` },
      { label: "在岗实习", icon: "briefcase-4-line", val: fmt(m.interns), unit: "人", foot: `合作企业 ${m.companies} 家` },
      { label: "就业率", icon: "line-chart-line", val: m.employment, unit: "%", foot: `专业对口率 ${m.match}%` },
      { label: "1+X 持证率", icon: "award-line", val: m.cert, unit: "%", foot: "职业技能等级证书" },
      { label: "实训室利用率", icon: "settings-5-line", val: m.labUtil, unit: "%", foot: `实训室 ${m.labCount} 间` }
    ];
    $("[data-kpis]", root).innerHTML = list.map(k => `
      <div class="ck-kpi"><div class="ck-kpi-hd">${icon(k.icon)}<span>${k.label}</span></div>
        <div class="ck-kpi-v"><b class="num">${k.val}</b><small>${k.unit}</small></div>
        <div class="ck-kpi-f">${k.foot}</div></div>`).join("");
  }

  // ---------- 左侧：教学 · 实训 · 实习 ----------
  function trend(base, seed, n = 10, amp = 6) {
    const r = DATA.makeRng(seed);
    return Array.from({ length: n }, (_, i) => +(base + (r.int(-amp, amp) / 10) - (i === n - 1 ? 0 : 0)).toFixed(1));
  }
  function schoolDays(n) {
    const out = []; let d = new Date(DATA.TODAY);
    while (out.length < n) { if (d.getDay() !== 0 && d.getDay() !== 6) out.unshift(`${d.getMonth() + 1}/${d.getDate()}`); d.setDate(d.getDate() - 1); }
    return out;
  }
  function renderLeft(root, m) {
    const days = schoolDays(10);
    const seed = 300 + DEPTS.findIndex(d => d.key === m.k);
    const att = trend(m.classAtt, seed); att[att.length - 1] = m.classAtt;
    const teach = `
      <div class="ck-stats">${stat("今日到课率", m.classAtt, "%")}${stat("评教均分", m.evalScore, "分")}${stat("评教参评率", m.evalJoin, "%")}</div>
      <div class="ck-chart-t">近 10 个教学日到课率</div>
      ${chart.line({ labels: days, series: [{ name: "到课率", data: att, color: C.hi }], height: 104, dark: true, unit: "%" })}`;
    const labs = m.labs.slice().sort((a, b) => b.util - a.util).slice(0, 4);
    const lab = `
      <div class="ck-stats">${stat("本周预约", m.bookings, "节次")}${stat("今日预约", m.bookingsToday, "节次")}${stat("准入通过率", m.accessPass, "%")}</div>
      <div class="ck-chart-t">实训室利用率 TOP 4</div>
      ${bars(labs.map(l => ({ label: `${l.code} ${l.name}`, value: l.util, display: l.util + "%", warn: l.util >= 90 })), 100)}`;
    const risks = DOMAIN.RISKS.filter(r => m.inDept(r) && r.status !== "closed");
    const high = risks.filter(r => r.level === "high").length;
    const intern = `
      <div class="ck-stats">${stat("今日打卡率", m.clockRate, "%")}${stat("周记提交率", m.diaryRate, "%")}${stat("AI 风险待办", risks.length, "条", high ? "warn" : "", high ? `高风险 ${high} 条` : "")}</div>
      <div class="ck-chart-t">实习过程（2027 届 · 第 ${S.week} 周）</div>
      ${chart.funnel({ items: [{ label: "分配", value: m.interns + Math.round(36 * m.sh) }, { label: "签约", value: m.interns + Math.round(12 * m.sh) }, { label: "在岗", value: m.interns }].map((x, i) => ({ ...x, color: [C.low, C.mid, C.hi][i] })), dark: true })}`;
    $("[data-left]", root).innerHTML = panel("教学运行", teach, `<span class="ck-tagline">教务 · 评教</span>`) + panel("实训教学", lab, `<span class="ck-tagline">预约 · 准入</span>`) + panel("实习就业", intern, `<span class="ck-tagline">打卡 · 周记 · AI 初审</span>`);
  }

  // ---------- 右侧：招生 · 后勤 · 收费消费（次要） ----------
  function renderRight(root, m) {
    const rate = (m.enroll / m.plan * 100).toFixed(1);
    let enrollChart;
    if (!m.dept) {
      enrollChart = chart.bar({ labels: DEPTS.map(d => d.short), series: [{ name: "计划", data: DEPTS.map(deptPlan), color: C.low }, { name: "录取", data: DEPTS.map(deptCount), color: C.hi }], height: 128, dark: true, unit: "人" })
        + `<div class="ck-legend2">${chart.legend([{ label: "计划", color: C.low }, { label: "录取", color: C.hi }])}</div>`;
    } else {
      const items = m.dept.items.slice().sort((a, b) => b.count - a.count).slice(0, 5);
      enrollChart = `<div class="ck-chart-t">招生项目录取 / 计划</div>` + bars(items.map(i => ({ label: `${i.name} · ${i.level}`, value: i.count, display: `${i.count} / ${i.plan}` })));
    }
    const enroll = `<div class="ck-stats">${stat("2026 级录取", fmt(m.enroll), "人")}${stat("计划完成率", rate, "%")}${stat(m.dept ? "招生项目" : "自主招生登记", m.dept ? m.dept.items.length : fmt(S.enroll2026), m.dept ? "个" : "人")}</div>${enrollChart}
      <div class="ck-minor ck-minor-sep">${(() => { const its = m.dept ? m.dept.items : DEPTS.flatMap(d => d.items); const lv = n => its.filter(i => i.level === n).length; return `<div><span>3+4 中本贯通</span><b class="num">${lv("3+4中本贯通")}</b><em>个项目</em></div><div><span>三二分段</span><b class="num">${lv("三二分段")}</b><em>个项目</em></div><div><span>生源初中</span><b class="num">${m.dept ? Math.round(S.feederSchools * m.sh * 2.2) : S.feederSchools}</b><em>所</em></div>`; })()}</div>`;

    const R = DOMAIN.REPAIRS;
    const todayN = R.filter(r => r.time.startsWith(today)).length;
    const doing = R.filter(r => r.status === "维修中" || r.status === "待派单").length;
    const over = R.filter(r => r.overtime && r.status !== "已完成").length;
    const ontime = ((1 - R.filter(r => r.overtime).length / R.length) * 100).toFixed(1);
    const scored = R.filter(r => r.score);
    const sat = (scored.reduce((s, r) => s + r.score, 0) / Math.max(1, scored.length)).toFixed(2);
    const cats = {}; R.forEach(r => (cats[r.cat] = (cats[r.cat] || 0) + 1));
    const catItems = Object.entries(cats).sort((a, b) => b[1] - a[1]).slice(0, 5).map(([k, v]) => ({ label: k, value: v, display: v + " 单" }));
    const svc = `<div class="ck-stats">${stat("今日工单", todayN, "单")}${stat("处理中", doing, "单")}${stat("超时", over, "单", over ? "warn" : "")}${stat("按时办结", ontime, "%")}</div>
      <div class="ck-chart-t">近 6 日工单类别 · 满意度 <b class="num">${sat}</b></div>${bars(catItems)}`;

    const paid = Math.round(m.students * 0.968);
    const minor = `<div class="ck-minor">
      <div><span>本学期收费</span><b class="num">${fmt(paid)} / ${fmt(m.students)}</b><em>人</em></div>
      <div><span>今日一卡通消费</span><b class="num">${(9.4 * m.sh).toFixed(1)}</b><em>万元</em></div>
      <div><span>今日就餐</span><b class="num">${fmt(Math.round(8960 * m.sh))}</b><em>人次</em></div></div>`;
    $("[data-right]", root).innerHTML = panel("招生情况", enroll, `<span class="ck-tagline">${m.dept ? esc(m.dept.short) : "5 个专业部"}</span>`)
      + panel("后勤服务", svc, `<span class="ck-tagline">全校 · 报修工单时效</span>`)
      + panel("收费与消费", minor, `<span class="ck-ext">扩展</span>`, "ck-panel-minor");
  }

  // ---------- 校园分区示意图 ----------
  const ZONES = [
    { key: "dorm", name: "学生宿舍区", sub: "1–6 栋", shape: "dorm" },
    { key: "canteen", name: "学生食堂", sub: "一 / 二楼", x: 60, y: 300, w: 170, h: 74 },
    { key: "admin", name: "行政楼 · 图书馆", sub: "", x: 300, y: 54, w: 200, h: 82 },
    { key: "teach", name: "教学区", sub: "崇德楼 · 明德楼", x: 300, y: 168, w: 200, h: 120 },
    { key: "lab", name: "实训中心", sub: "尚技楼 · 实训楼", x: 548, y: 54, w: 188, h: 234 },
    { key: "sports", name: "运动场", sub: "", shape: "track" },
    { key: "gate", name: "南门 · 闸机", sub: "", x: 432, y: 392, w: 120, h: 36 },
    { key: "intern", name: "校外实习基地", sub: "高新区 · 珠三角", x: 776, y: 54, w: 170, h: 150, dashed: true }
  ];
  function zoneAlerts(key, m) {
    const A = DOMAIN.ALERTS.filter(a => a.status !== "closed" && m.inDept(a));
    const match = {
      dorm: a => a.type === "未归寝" || /栋/.test(a.title),
      lab: a => /实训中心|尚技楼|E\d{3}|G\d{3}/.test(a.title),
      teach: a => a.type === "考勤异常" || a.type === "心理关注",
      gate: a => a.type === "假条逾期",
      intern: a => a.type === "实习风险"
    }[key];
    return match ? A.filter(match) : [];
  }
  function renderMap(root, m) {
    let g = `<defs><pattern id="ckgrid" width="24" height="24" patternUnits="userSpaceOnUse"><path d="M24 0H0V24" fill="none" stroke="rgba(143,166,196,.07)" stroke-width="1"/></pattern></defs>
      <rect x="0" y="0" width="980" height="440" fill="url(#ckgrid)"/>
      <rect x="40" y="36" width="716" height="378" rx="4" fill="none" stroke="#2B5A94" stroke-width="1.2" stroke-dasharray="6 4"/>
      <path d="M270 36V414M520 36V380M40 150H270M270 152H756M40 286H756" stroke="#1E3D66" stroke-width="10" fill="none" opacity=".55"/>
      <text x="48" y="28" class="ck-map-cap">${esc(S.campus)}</text>
      <path d="M756 120 C 770 120, 770 128, 776 128" stroke="#2B5A94" stroke-dasharray="3 3" fill="none"/>`;
    ZONES.forEach(z => {
      const al = zoneAlerts(z.key, m);
      const sel = st.zone === z.key ? " on" : "";
      let shape, cx, cy;
      if (z.shape === "dorm") {
        shape = [0, 1, 2, 3, 4, 5].map(i => `<rect x="${60 + (i % 2) * 88}" y="${54 + Math.floor(i / 2) * 76}" width="78" height="62" rx="2"/>`).join("");
        shape = `<rect class="ck-z-bg" x="52" y="46" width="186" height="236" rx="3"/>${shape}`;
        cx = 145; cy = 168;
        shape += [1, 2, 3, 4, 5, 6].map(i => `<text x="${99 + ((i - 1) % 2) * 88}" y="${90 + Math.floor((i - 1) / 2) * 76}" class="ck-z-no">${i} 栋</text>`).join("");
      } else if (z.shape === "track") {
        shape = `<rect class="ck-z-bg" x="560" y="300" width="176" height="96" rx="48"/><rect x="584" y="320" width="128" height="56" rx="28" class="ck-z-in"/>`;
        cx = 648; cy = 348;
      } else {
        shape = `<rect class="ck-z-bg ${z.dashed ? "dash" : ""}" x="${z.x}" y="${z.y}" width="${z.w}" height="${z.h}" rx="3"/>`;
        if (z.key === "teach") shape += `<rect x="${z.x + 14}" y="${z.y + 50}" width="80" height="56" rx="2" class="ck-z-in"/><rect x="${z.x + 106}" y="${z.y + 50}" width="80" height="56" rx="2" class="ck-z-in"/><text x="${z.x + 54}" y="${z.y + 83}" class="ck-z-no">崇德楼</text><text x="${z.x + 146}" y="${z.y + 83}" class="ck-z-no">明德楼</text>`;
        if (z.key === "lab") shape += `<rect x="${z.x + 14}" y="${z.y + 50}" width="160" height="70" rx="2" class="ck-z-in"/><rect x="${z.x + 14}" y="${z.y + 134}" width="160" height="84" rx="2" class="ck-z-in"/><text x="${z.x + 94}" y="${z.y + 90}" class="ck-z-no">尚技楼</text><text x="${z.x + 94}" y="${z.y + 181}" class="ck-z-no">实训楼</text>`;
        if (z.key === "admin") shape += `<text x="${z.x + z.w / 2}" y="${z.y + 58}" class="ck-z-no">教职工 ${S.teachers} 人</text>`;
        if (z.key === "canteen") shape += `<text x="${z.x + z.w / 2}" y="${z.y + 56}" class="ck-z-no">今日就餐 ${fmt(Math.round(8960 * m.sh))} 人次</text>`;
        if (z.key === "intern") shape += `<text x="${z.x + z.w / 2}" y="${z.y + 66}" class="ck-z-no">在岗 ${fmt(m.interns)} 人</text><text x="${z.x + z.w / 2}" y="${z.y + 88}" class="ck-z-no">合作企业 ${m.companies} 家</text><text x="${z.x + z.w / 2}" y="${z.y + 110}" class="ck-z-no">打卡率 ${m.clockRate}%</text>`;
        cx = z.x + z.w / 2; cy = z.y + (z.h > 60 ? 28 : z.h / 2 + 5);
      }
      const labelY = z.shape === "dorm" ? 274 : z.shape === "track" ? 352 : cy;
      const lx = z.shape === "dorm" ? 145 : cx;
      g += `<g class="ck-z${sel}${al.length ? " alert" : ""}" data-zone="${z.key}">${shape}
        <text x="${lx}" y="${labelY}" class="ck-z-name">${esc(z.name)}</text>
        ${al.length ? `<g class="ck-pin" transform="translate(${z.shape === "dorm" ? 222 : z.shape === "track" ? 724 : (z.x + z.w - 16)}, ${z.shape === "dorm" ? 62 : z.shape === "track" ? 312 : (z.y + 16)})"><circle class="ck-pin-ring" r="10"/><circle r="6"/><text y="3.5" class="ck-pin-n">${al.length}</text></g>` : ""}
      </g>`;
    });
    $("[data-map]", root).innerHTML = `<svg viewBox="30 14 930 422" preserveAspectRatio="xMidYMid meet" class="ck-map-svg">${g}</svg>`;
    renderZone(root, m);
  }
  function zoneInfo(key, m) {
    const L = DOMAIN.LEAVES, R = DOMAIN.REPAIRS;
    const unret = DOMAIN.ALERTS.filter(a => a.type === "未归寝" && a.status !== "closed" && m.inDept(a)).length;
    const labRep = R.filter(r => /实训|尚技|E2|G3|T3/.test(r.place) && r.status !== "已完成" && r.status !== "待评价").length;
    const outs = L.filter(l => l.gate === "out" && m.inDept(l)).length;
    const highRisk = DOMAIN.RISKS.filter(r => r.level === "high" && r.status !== "closed" && m.inDept(r)).length;
    const map = {
      dorm: [["住校生", fmt(m.boarders) + " 人"], ["宿舍", `${S.dormBuildings} 栋 · ${S.dormRooms} 间`], ["昨日归寝率", S.dormReturnRate + "%"], ["未归寝待处置", unret + " 人", unret ? "warn" : ""]],
      canteen: [["今日就餐", fmt(Math.round(8960 * m.sh)) + " 人次"], ["午餐高峰", "11:50–12:20"], ["食品留样", "已完成"], ["一卡通消费", (9.4 * m.sh).toFixed(1) + " 万元"]],
      admin: [["教职工", fmt(S.teachers) + " 人"], ["今日 OA 公文", "38 件"], ["图书馆在馆", Math.round(326 * m.sh) + " 人"], ["会议室占用", "4 / 9"]],
      teach: [["在校上课", fmt(m.onCampus) + " 人"], ["到课率", m.classAtt + "%"], ["当前节次", "第 7–8 节"], ["多媒体故障", R.filter(r => r.cat === "多媒体设备" && r.status !== "已完成").length + " 处"]],
      lab: [["实训室", m.labCount + " 间"], ["当前在用", Math.round(m.labCount * m.labUtil / 100) + " 间"], ["今日预约", m.bookingsToday + " 节次"], ["设备报修处理中", labRep + " 单", labRep ? "warn" : ""]],
      sports: [["体育课", "6 个班"], ["在场人数", Math.round(240 * m.sh) + " 人"], ["场馆预约", "篮球馆 19:00"], ["设施状态", "正常"]],
      gate: [["今日假条出校", outs + " 人"], ["闸机核验放行", "41 笔"], ["访客登记", "12 人"], ["逾期未销假", L.filter(l => l.gate === "overdue" && m.inDept(l)).length + " 人"]],
      intern: [["在岗实习", fmt(m.interns) + " 人"], ["合作企业", m.companies + " 家"], ["今日打卡率", m.clockRate + "%"], ["高风险周记", highRisk + " 条", highRisk ? "warn" : ""]]
    };
    return map[key];
  }
  function renderZone(root, m) {
    const z = ZONES.find(x => x.key === st.zone);
    const box = $("[data-zinfo]", root);
    if (!z) { box.innerHTML = ""; return; }
    const al = zoneAlerts(z.key, m);
    box.innerHTML = `<div class="ck-zone-hd">${icon("map-pin-2-line")}<b>${esc(z.name)}</b>${z.sub ? `<span>${esc(z.sub)}</span>` : ""}</div>
      <div class="ck-zone-grid">${zoneInfo(z.key, m).map(([k, v, t]) => `<div class="${t || ""}"><span>${k}</span><b class="num">${v}</b></div>`).join("")}</div>
      ${al.length ? `<div class="ck-zone-al">${al.slice(0, 2).map(a => `<div>${lvTag(a.level)}<span class="ellipsis">${esc(mask(a.title))}</span><em>${statTxt(a.status)}</em></div>`).join("")}</div>` : `<div class="ck-zone-ok">${icon("shield-check-line")}本分区暂无待处置预警</div>`}`;
  }

  // ---------- 安全预警 ----------
  function renderAlerts(root, m) {
    const A = DOMAIN.ALERTS.filter(a => m.inDept(a));
    const open = A.filter(a => a.status !== "closed");
    const L = DOMAIN.LEAVES.filter(m.inDept);
    const leavePending = L.filter(l => l.parent === "pending" || l.teacher === "pending" || l.office === "pending").length;
    const leaveOver = L.filter(l => l.gate === "overdue").length;
    const risks = DOMAIN.RISKS.filter(r => m.inDept(r) && r.status !== "closed");
    const tiles = [
      { label: "假条", val: leavePending, foot: `待审批 · 逾期未销 ${leaveOver}`, warn: leaveOver > 0 },
      { label: "未归寝", val: open.filter(a => a.type === "未归寝").length, foot: "智威门禁比对" },
      { label: "心理关注", val: open.filter(a => a.type === "心理关注").length, foot: "普测超阈值" },
      { label: "实习风险", val: risks.length, foot: `高风险 ${risks.filter(r => r.level === "high").length}` }
    ];
    tiles[1].warn = tiles[1].val > 0; tiles[3].warn = risks.some(r => r.level === "high");
    const highN = open.filter(a => a.level === "high").length;
    const list = open.slice().sort((a, b) => ({ high: 0, mid: 1, low: 2 }[a.level] - { high: 0, mid: 1, low: 2 }[b.level]) || b.time.localeCompare(a.time)).slice(0, 4);
    $("[data-alerts]", root).innerHTML = panel("安全预警", `
      <div class="ck-tiles">${tiles.map(t => `<div class="ck-tile ${t.warn ? "warn" : ""}"><span>${t.label}</span><b class="num">${t.val}</b><em>${t.foot}</em></div>`).join("")}</div>
      <div class="ck-alist">${list.length ? list.map(a => `<div class="ck-arow">${lvTag(a.level)}<span class="ck-atype">${esc(a.type)}</span><span class="ellipsis grow">${esc(mask(a.title))}</span><em class="${a.status}">${statTxt(a.status)}</em></div>`).join("") : `<div class="ck-empty">暂无待处置预警</div>`}</div>`,
      `<span class="ck-tagline">待处置 <b class="num">${open.length}</b> · 高 <b class="num ck-or">${highN}</b></span>`);
  }

  // ---------- 实时动态 ----------
  function seedFeed() {
    const items = [];
    DOMAIN.ALERTS.forEach(a => items.push({ t: a.time, tag: a.type, text: a.title, tone: a.level === "high" ? "accent" : a.level === "mid" ? "warn" : "", dept: a.dept }));
    DOMAIN.RISKS.filter(r => r.status !== "closed").forEach(r => items.push({ t: r.time, tag: "AI 周记", text: `${r.name} · ${r.company.replace(/有限公司|（河源）/g, "")} · 命中“${r.hits.join("、")}”`, tone: r.level === "high" ? "accent" : "warn", dept: r.dept }));
    DOMAIN.REPAIRS.slice(0, 8).forEach(r => items.push({ t: r.time, tag: "报修", text: `${r.place} ${r.desc} · ${r.status}`, tone: r.overtime ? "warn" : "" }));
    DOMAIN.LEAVES.filter(l => l.gateAt).forEach(l => items.push({ t: l.gateAt, tag: "门禁", text: `${l.name} 假条核验${l.gate === "back" ? "返校" : "出校"} · ${l.cls}`, tone: "", dept: l.dept }));
    st.feed = items.filter(i => i.t).sort((a, b) => b.t.localeCompare(a.t)).slice(0, 18);
  }
  function renderFeed(root, m, fresh) {
    const items = st.feed.filter(i => !i.dept || m.inDept(i)).slice(0, 8);
    $("[data-feed]", root).innerHTML = panel("实时动态", `<div class="ck-feed">${items.map((i, idx) => `
      <div class="ck-fi ${i.tone || ""} ${fresh && idx === 0 ? "ck-new" : ""}"><span class="ck-ft num">${hm(i.t)}</span><span class="ck-ftag">${esc(i.tag)}</span><span class="ellipsis grow">${esc(mask(i.text))}</span></div>`).join("")}</div>`,
      `<span class="ck-live"><i></i>实时</span>`);
  }
  function push(root, item) {
    st.feed.unshift({ t: nowStr(), ...item });
    st.feed = st.feed.slice(0, 40);
    const m = metrics();
    renderFeed(root, m, true); renderAlerts(root, m); renderMap(root, m); renderLeft(root, m);
    const u = $("[data-upd]", root); if (u) u.textContent = nowStr();
  }

  const POOL = [
    () => ({ tag: "门禁", text: `南门闸机 假条核验放行 · ${DATA.maskName(DATA.genName(rnd))} ${DATA.CLASSES[rnd.int(0, DATA.CLASSES.length - 1)].name}` }),
    () => ({ tag: "报修", text: `${rnd.pick(["崇德楼 305", "学生宿舍 3栋 208", "图书馆 2F", "实训楼 T301"])} ${rnd.pick(["灯管闪烁", "空调不制冷", "网口无信号"])} · 已接单` }),
    () => ({ tag: "实训", text: `${rnd.pick(DOMAIN.LABS).name} 第 9–10 节预约通过` }),
    () => ({ tag: "周记", text: `AI 初审完成 ${rnd.int(8, 26)} 篇周记 · 无风险命中` }),
    () => ({ tag: "德育", text: `${rnd.pick(["25电商1班", "24机电1班", "25幼保2班"])} 晚自习纪律检查 · 优` })
  ];
  const rnd = DATA.makeRng(5150);

  // ---------- 缩放 ----------
  function fit(root) {
    const stage = $(".ck-stage", root); if (!stage) return;
    const w = root.clientWidth, h = root.clientHeight; if (!w || !h) return;
    const s = Math.min(w / 1920, h / 1080);
    stage.style.transform = `translate(${Math.max(0, (w - 1920 * s) / 2)}px, ${Math.max(0, (h - 1080 * s) / 2)}px) scale(${s})`;
  }

  function renderAll(root) {
    const m = metrics();
    renderKpis(root, m); renderLeft(root, m); renderRight(root, m); renderMap(root, m); renderAlerts(root, m); renderFeed(root, m);
  }

  App.view("cockpit", {
    label: "领导驾驶舱", icon: "tv-2-line", group: "product",
    mount(el) {
      el.classList.add("ck-root");
      el.innerHTML = skeleton();
      seedFeed();
      renderAll(el);
      fit(el);
      if (window.ResizeObserver) new ResizeObserver(() => fit(el)).observe(el);
      window.addEventListener("resize", () => fit(el));

      on(el, "click", "[data-dept]", (e, b) => {
        st.dept = b.dataset.dept;
        $$("[data-dept]", el).forEach(x => x.classList.toggle("on", x === b));
        renderAll(el);
      });
      on(el, "click", "[data-zone]", (e, g) => { if (g.tagName.toLowerCase() !== "g") return; st.zone = g.dataset.zone; renderMap(el, metrics()); });
      on(el, "click", "[data-inspect]", (e, b) => {
        st.inspect = !st.inspect;
        b.classList.toggle("on", st.inspect);
        el.classList.toggle("inspect", st.inspect);
        $(".ck-banner", el).classList.toggle("hide", !st.inspect);
        renderAll(el);
        UI.toast(st.inspect ? "已开启视察模式：学生姓名进一步脱敏" : "已退出视察模式", "info");
      });
      on(el, "click", "[data-fs]", () => {
        if (document.fullscreenElement) document.exitFullscreen();
        else if (el.requestFullscreen) el.requestFullscreen().catch(() => UI.toast("当前浏览器不允许全屏", "warn"));
      });

      // 跨端事件
      STORE.on("alert:update", p => { const a = p && p.alert; if (!a) return; push(el, { tag: a.type || "预警", text: `${a.title} · ${a.status === "closed" ? "已结案" : a.status === "doing" ? "已派发处置" : "新预警"}`, tone: a.status === "closed" ? "" : "accent", dept: a.dept }); });
      STORE.on("risk:update", p => { const r = p && p.risk; if (!r) return; push(el, { tag: "实习风险", text: `${r.name} · ${(r.company || "").replace(/有限公司/g, "")} · ${statTxt(r.status)}${r.owner ? " · " + r.owner : ""}`, tone: r.status === "closed" ? "" : "warn", dept: r.dept }); });
      STORE.on("leave:update", p => {
        const l = p && p.leave; if (!l) return;
        const s = l.gate === "back" ? "已返校销假" : l.gate === "out" ? "门禁核验出校" : l.gate === "overdue" ? "逾期未返校" : l.office === "pending" ? "待学生科审批" : l.teacher === "approved" ? "班主任已审批" : l.parent === "confirmed" ? "家长已确认" : l.parent === "rejected" || l.teacher === "rejected" ? "已驳回" : "新提交";
        push(el, { tag: "假条", text: `${l.name} ${l.type || ""} · ${s}`, tone: l.gate === "overdue" ? "accent" : "", dept: l.dept });
      });
      STORE.on("hazard:add", p => { const h = (p && p.item) || {}; push(el, { tag: "随手拍", text: `${h.place || h.location || ""} ${h.title || h.desc || h.content || "新隐患上报"}`.trim(), tone: "warn" }); });
      STORE.on("repair:update", p => { const o = (p && p.order) || {}; push(el, { tag: "报修", text: `${o.place || ""} ${o.desc || o.cat || ""} · ${o.status || "已更新"}`.trim(), tone: o.overtime ? "warn" : "" }); });

      st.clock = setInterval(() => {
        if (App.current() !== "cockpit") return;
        const d = new Date(DATA.TODAY.getTime() + (Date.now() - st.start));
        const c = $("[data-clock]", el); if (c) c.textContent = `${DATA.pad(d.getHours())}:${DATA.pad(d.getMinutes())}:${DATA.pad(d.getSeconds())}`;
      }, 1000);
      st.timer = setInterval(() => { if (App.current() === "cockpit" && !document.hidden) push(el, rnd.pick(POOL)()); }, 12000);
    },
    show(el) { requestAnimationFrame(() => fit(el)); }
  });
})();
