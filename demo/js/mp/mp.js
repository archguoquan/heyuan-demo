/* =========================================================
   微信小程序视图：手机模拟器 + 五端（学生 / 教师 / 家长 / 企业导师 / 维修工）
   左：角色与岗位切换；中：小程序（页面栈导航）；右：跨端联动日志 + 权限说明
   共享数据：DATA.PERSONS / DATA.SCHOOL / DOMAIN.*；写操作均 STORE.emit + STORE.log
   ========================================================= */
(function () {
  "use strict";
  const { esc, icon, emblem, on } = UI;
  const P = DATA.PERSONS, SC = DATA.SCHOOL, D = DOMAIN, pad = DATA.pad;
  const STU = P.student, HT = P.headTeacher, PAR = P.parent, MEN = P.mentor;
  const WRK = { name: "张师傅", fullName: "张建国", no: "W2018012", dept: "总务科维修组", trade: "水电 / 综合维修", phone: "136****5108" };
  const COMPANY = D.COMPANIES.find(c => c.name === MEN.company) || D.COMPANIES[0];
  const majorDept = m => { const d = DATA.DEPTS.find(x => x.majors.some(mm => mm.includes(m) || m.includes(mm.slice(0, 2)))); return d ? d.name : "智能制造专业部"; };
  const inferArea = p => /实训|尚技楼/.test(p) ? "实训区" : /宿舍/.test(p) ? "宿舍区" : /行政楼/.test(p) ? "行政区" : /食堂/.test(p) ? "生活区" : "教学区";
  const inferTrade = c => /空调/.test(c) ? "空调工" : /网络|多媒体/.test(c) ? "网络运维" : /实训/.test(c) ? "实训设备" : /电类|消防/.test(c) ? "电工" : /水具/.test(c) ? "水暖工" : /桌椅|门窗/.test(c) ? "木工" : "综合维修";

  // ---------- 演示时钟（从 DATA.TODAY 16:30 起走） ----------
  const T0 = Date.now();
  const clock = () => new Date(DATA.TODAY.getTime() + (Date.now() - T0));
  const hm = () => { const d = clock(); return pad(d.getHours()) + ":" + pad(d.getMinutes()); };
  const hms = () => { const d = clock(); return hm() + ":" + pad(d.getSeconds()); };
  const now = () => DATA.fmtDate(DATA.TODAY) + " " + hm();
  const money = n => Number(n).toFixed(2);
  const seq = (() => { let n = 0; return () => ++n; })();
  const short = t => (t || "").slice(5); // "2026-12-04 09:00" -> "12-04 09:00"

  // ---------- 本模块补充数据（固定种子） ----------
  const rngC = DATA.makeRng(31415);
  const ROOMS = ["5栋401", "5栋402", "5栋404", "5栋405", "5栋406", "5栋407"];
  const CLS_STU = [];
  for (let i = 1; i <= 46; i++) {
    const no = "20240103" + pad(i);
    let name = DATA.maskName(DATA.genName(rngC));
    if (no === STU.no) name = STU.name; else if (no === "2024010322") name = "陈*豪"; else if (no === "2024010307") name = "刘*涵";
    CLS_STU.push({ no, name, dorm: i <= 36 ? ROOMS[Math.floor((i - 1) / 6)] : "走读" });
  }
  // 林*宇固定住 5栋402
  { const me = CLS_STU.find(s => s.no === STU.no), sw = CLS_STU.find(s => s.dorm === "5栋402" && s.no !== STU.no); const d = me.dorm; me.dorm = "5栋402"; sw.dorm = d; }

  const C = (n, t, r) => ({ n, t, r });
  const BLOCKS = [["1-2节", "08:00", "09:30"], ["3-4节", "09:50", "11:20"], ["5-6节", "14:00", "15:30"], ["7-8节", "15:50", "17:20"]];
  const ROOM = "崇德楼 305";
  const STT = [
    [C("数控车削编程", HT.name, "E101"), C("机械制图", "李*文", ROOM), C("语文", "黄*婷", ROOM), C("体育与健康", "曾*强", "运动场")],
    [C("数学", "邓*", ROOM), C("CAD/CAM 应用", "罗*辉", "机房 F201"), C("数控铣削实训", "钟*明", "E102"), C("数控铣削实训", "钟*明", "E102")],
    [C("英语", "谢*雅", ROOM), C("数控车削编程", HT.name, "E101"), C("公差配合与测量", "李*文", ROOM), C("思想政治", "何*平", ROOM)],
    [C("电工电子基础", "温*", "F302"), C("数学", "邓*", ROOM), C("五轴加工技术", "王*健", "E102"), C("五轴加工技术", "王*健", "E102")],
    [C("语文", "黄*婷", ROOM), C("英语", "谢*雅", ROOM), C("数控车削实训", HT.name, "E101"), C("班会", HT.name, ROOM)]
  ];
  const TTT = [
    [C("数控车削编程", "24数控1班", "E101"), null, C("数控车削编程", "24数控2班", "E101"), null],
    [null, C("数控车削编程", "25数控1班", "E101"), null, C("教研活动", "专业部", "实训中心 3F")],
    [C("数控车削编程", "24数控2班", "E101"), C("数控车削编程", "24数控1班", "E101"), null, null],
    [null, null, C("数控车削编程", "25数控1班", "E101"), C("数控车削编程", "25数控1班", "E101")],
    [null, null, C("数控车削实训", "24数控1班", "E101"), C("班会", "24数控1班", ROOM)]
  ];
  const GRADES = {
    "2025–2026 学年第二学期": [["数控车削编程", 4, 92], ["机械制图", 3, 85], ["CAD/CAM 应用", 3, 88], ["数学", 4, 71], ["英语", 4, 66], ["语文", 4, 78], ["电工电子基础", 3, 58, 72], ["体育与健康", 2, 90], ["思想政治", 2, 83]],
    "2025–2026 学年第一学期": [["机械基础", 4, 81], ["机械制图", 3, 79], ["数学", 4, 75], ["英语", 4, 70], ["语文", 4, 82], ["钳工实训", 3, 90], ["体育与健康", 2, 87], ["思想政治", 2, 85]]
  };
  const NOTICE_BODY = {
    N01: ["元旦放假时间：2026 年 12 月 31 日（周四）17:30 离校，2027 年 1 月 4 日（周日）18:00 前返校。", "离校前请班主任组织安全教育主题班会，宿舍断电、关窗、锁门；住校生离校、返校均通过闸机刷脸登记。", "假期内外出请注意交通、用电、防溺水安全，家长请在小程序中确认学生到家。"],
    N02: ["第 15 周（12 月 7 日至 12 月 11 日）实训室预约现已开放。", "各班须由已通过安全准入考试的学生或任课教师提交预约，每班每周最多 4 个时段。", "实训中心将在预约次日 12:00 前确认排期，冲突时段以先提交为准。"],
    N03: ["心理健康普测面向 2025、2026 级全体学生，于 12 月 2 日至 12 月 10 日在小程序完成。", "问卷约 10 分钟，结果仅由心理健康教育中心查阅，不对外公开、不计入任何考核。", "如有咨询需要，可到明德楼 1F 心理咨询室预约。"],
    N04: ["即日起开展安全隐患随手拍专项活动，师生可在小程序上报消防通道堵塞、用电隐患、设施破损、实训安全等问题。", "总务科在 24 小时内派单处理，处理结果将通过消息中心反馈上报人。"],
    N05: ["2027 届顶岗实习双选会将于 12 月 18 日在体育馆举行，参会企业名单已在附件公示。", "请 2025 级学生提前准备电子简历，并在小程序中完善 1+X 证书与技能竞赛信息。"]
  };
  const CARD_FLOWS = (() => {
    const r = DATA.makeRng(8088), out = [];
    const items = [["二楼食堂", -12.5], ["一楼食堂", -9], ["校园超市", -6.8], ["宿舍热水", -1.2], ["洗衣房", -4], ["二楼食堂", -11], ["一楼食堂", -8.5]];
    for (let i = 0; i < 14; i++) {
      const d = DATA.daysAgo(Math.floor(i / 3), r.int(7, 20), r.int(0, 59));
      if (i === 5) { out.push({ t: "微信充值", amt: 100, time: DATA.fmtDate(d, true), kind: "in" }); continue; }
      const it = r.pick(items); out.push({ t: it[0], amt: it[1], time: DATA.fmtDate(d, true), kind: "out" });
    }
    return out;
  })();
  const MY_MORAL = [
    { item: "好人好事", points: 2, by: "班主任", time: "2026-12-01 16:20", cat: "奖励" },
    { item: "内务不整洁", points: -1, by: "宿管员", time: "2026-11-26 07:40", cat: "宿舍" },
    { item: "取得 1+X 证书", points: 5, by: "学生科", time: "2026-11-20 10:00", cat: "奖励" },
    { item: "志愿服务", points: 2, by: "团委", time: "2026-11-14 18:00", cat: "奖励" }
  ];
  const M_INTERNS = (() => {
    const r = DATA.makeRng(2718), posts = ["数控车床操作员", "加工中心操作员", "质检员", "CNC 编程助理", "装配钳工"], clsList = ["24数控1班", "24数控2班", "24机电1班", "24模具1班"];
    const arr = [{ no: STU.no, name: STU.name, cls: STU.cls, post: "加工中心操作员", start: "2026-09-01", clock: "07:52", st: "ok" }];
    for (let i = 0; i < 11; i++) {
      const cls = r.pick(clsList);
      const st = i === 3 ? "late" : i === 7 ? "none" : "ok";
      arr.push({ no: "2024" + (cls.includes("数控") ? "0103" : cls.includes("机电") ? "0105" : "0106") + pad(r.int(1, 46)), name: DATA.maskName(DATA.genName(r)), cls, post: r.pick(posts), start: "2026-09-01", clock: st === "late" ? "08:16" : st === "none" ? "" : "07:" + pad(r.int(35, 58)), st });
    }
    return arr;
  })();
  const DIARY_SAMPLES = {
    ok: "本周在五轴加工中心跟岗，师傅讲解了刀具补偿和对刀流程，我独立完成了 2 组铝合金零件的粗加工，质检合格率 100%。周四参加了车间安全例会，学习了急停与防护门联锁的检查方法。下周计划学习精加工参数设置。",
    risk: "这周车间赶订单，连续加班到凌晨一点，周末也没有休息。上个月的补贴还没发，问了几次都说再等等。晚上回宿舍很累，有点撑不住了，不知道该找谁说。"
  };
  const RISK_WORDS = ["加班到凌晨", "没有休息", "补贴还没发", "撑不住", "不知道该找谁"];

  // ---------- 状态 ----------
  const S = {
    role: null, loginRole: "student", posts: { head: true, fin: false, log: false },
    stack: [{ name: "login", params: {} }],
    card: { balance: 86.5, lost: false, no: "HY" + STU.no, flows: CARD_FLOWS },
    examPassed: false, psychDone: false, evalDone: {}, resumeSync: false,
    bookings: [], hazards: [], myRepairs: [{ id: "BX2026111802", place: "学生宿舍 5栋402", cat: "水具类", desc: "卫生间水龙头漏水", status: "已完成", worker: "张师傅", time: "2026-11-18 19:20" }],
    tRepairs: [{ id: "BX2026112405", place: "崇德楼 305", cat: "多媒体设备", desc: "讲台 HDMI 接口接触不良", status: "已完成", worker: "张师傅", time: "2026-11-24 10:15", score: 5 }],
    clock: { inFence: true, inAt: "", outAt: "" },
    diaries: [{ week: "第 13 周", score: 91, time: "2026-11-29 20:10" }, { week: "第 12 周", score: 88, time: "2026-11-22 21:02" }, { week: "第 11 周", score: 93, time: "2026-11-15 19:48" }],
    msgs: { student: [], teacher: [], parent: [], mentor: [], worker: [] },
    read: { student: new Set(["N03", "N04", "N05"]), teacher: new Set(["N03", "N04", "N05"]), parent: new Set(["N02", "N03", "N04", "N05"]), mentor: new Set(["N01", "N02", "N03", "N04"]), worker: new Set(["N03", "N04", "N05"]) },
    bills: [{ id: "B1", name: "2027 年春季教材费", amt: 320, due: "2026-12-20", paid: false }, { id: "B2", name: "2026 年秋季住宿费", amt: 750, paid: true, at: "2026-09-01" }, { id: "B3", name: "学生平安保险（年度）", amt: 150, paid: true, at: "2026-09-03" }],
    adjusts: [{ id: "TK1", type: "调课", course: "数控车削编程 · 24数控2班", from: "12-02 周三 1-2节", to: "12-03 周四 3-4节", reason: "参加市技能竞赛裁判培训", status: "已通过" }],
    inspects: {}, psychLog: [], scoreSubmitted: false,
    assess: {}, reviewed: {}, makeup: { "2024010509": "pending" }, labSel: null, labDate: null, labPeriod: null, tLabCls: HT.cls, ttWeek: SC.week, gradeTerm: "2025–2026 学年第二学期",
    hz: { photo: false }, repairForm: null, tRepairForm: null, chat: [], pFilter: "dept", jobFilter: "all"
  };
  const LOG = [];
  let screen, bodyEl, navEl, tabEl, footEl, sideL, sideR;
  let selfEmit = false;

  // ---------- 角色定义 ----------
  const ROLES = {
    student: { label: "学生", icon: "graduation-cap-line", who: STU.name, sub: STU.cls, home: "s-home", phone: STU.phone, acct: STU.no,
      tabs: [["s-home", "首页", "home-5-line"], ["msg", "消息", "message-3-line"], ["s-contacts", "通讯录", "contacts-book-2-line"], ["me", "我的", "user-3-line"]] },
    teacher: { label: "教师", icon: "user-star-line", who: HT.name, sub: HT.dept, home: "t-home", phone: HT.phone, acct: HT.no,
      tabs: [["t-home", "工作台", "apps-2-line"], ["msg", "消息", "message-3-line"], ["t-contacts", "通讯录", "contacts-book-2-line"], ["me", "我的", "user-3-line"]] },
    parent: { label: "家长", icon: "parent-line", who: PAR.name, sub: "绑定 " + STU.name, home: "p-home", phone: PAR.phone, acct: PAR.phone,
      tabs: [["p-home", "首页", "home-5-line"], ["msg", "消息", "message-3-line"], ["me", "我的", "user-3-line"]] },
    mentor: { label: "企业导师", icon: "briefcase-4-line", who: MEN.name, sub: "精密智造", home: "m-home", phone: MEN.phone, acct: MEN.phone,
      tabs: [["m-home", "首页", "home-5-line"], ["msg", "消息", "message-3-line"], ["me", "我的", "user-3-line"]] },
    worker: { label: "维修工", icon: "tools-line", who: WRK.name, sub: WRK.dept, home: "w-home", phone: WRK.phone, acct: WRK.no,
      tabs: [["w-home", "工单", "tools-line"], ["msg", "消息", "message-3-line"], ["me", "我的", "user-3-line"]] }
  };

  // =========================================================
  //  通用组件（手机内部）
  // =========================================================
  const A = (name, p) => `data-go="${name}"${p ? ` data-p="${esc(JSON.stringify(p))}"` : ""}`;
  const tag = (t, tone = "") => `<span class="mp-tag ${tone}">${esc(t)}</span>`;
  const btn = (text, act, cls = "primary", extra = "") => `<button class="mp-btn ${cls}" data-act="${act}" ${extra}>${text}</button>`;
  const empty = (t, ic = "inbox-line") => `<div class="mp-empty">${icon(ic)}<p>${esc(t)}</p></div>`;
  const avatar = (name, cls = "") => `<span class="mp-ava ${cls}">${esc((name || "?").replace(/\*/g, "").slice(0, 1))}</span>`;
  function ticker() {
    const top = D.NOTICES[0];
    return top ? `<button class="mp-ticker" ${A("notice", { id: top.id })}>${icon("notification-3-line")}<span class="ellipsis">${esc(top.title)}</span>${icon("arrow-right-s-line")}</button>` : "";
  }
  function grid(items) {
    return `<div class="mp-grid">${items.map(it => {
      const attr = it[2] && it[2].startsWith("act:") ? `data-act="${esc(it[2].slice(4))}"` : A(it[2], it[4]);
      return `<button class="mp-gi" ${attr}><span class="mp-gi-ic">${icon(it[1])}${it[3] ? `<i class="mp-badge">${it[3]}</i>` : ""}</span><span class="mp-gi-tx">${esc(it[0])}</span></button>`;
    }).join("")}</div>`;
  }
  const sec = (title, body, extra = "", cls = "") => `<section class="mp-sec ${cls}">${title ? `<div class="mp-sec-hd"><h4>${esc(title)}</h4>${extra}</div>` : ""}${body}</section>`;
  function cells(list) {
    return `<div class="mp-cells">${list.map(c => {
      const click = c.go || c.act;
      const attrs = (c.go ? A(c.go, c.p) : "") + (c.act ? ` data-act="${c.act}"${c.v != null ? ` data-v="${esc(c.v)}"` : ""}` : "");
      const tagName = click ? "button" : "div";
      return `<${tagName} class="mp-cell ${c.cls || ""}" ${attrs}>${c.icon ? `<span class="mp-cell-ic">${icon(c.icon)}</span>` : ""}${c.ava ? avatar(c.ava) : ""}<span class="mp-cell-main"><span class="mp-cell-t">${c.t}</span>${c.s ? `<span class="mp-cell-s">${c.s}</span>` : ""}</span>${c.r != null ? `<span class="mp-cell-r">${c.r}</span>` : ""}${click && c.arrow !== false ? icon("arrow-right-s-line", "mp-cell-arr") : ""}</${tagName}>`;
    }).join("")}</div>`;
  }
  const seg = (items, active, act, cls = "") => `<div class="mp-seg ${cls}">${items.map(([k, l, b]) => `<button class="${k === active ? "on" : ""}" data-act="${act}" data-v="${esc(k)}">${esc(l)}${b ? `<i class="mp-badge">${b}</i>` : ""}</button>`).join("")}</div>`;
  const field = (label, inner, req, hint) => `<div class="mp-fi"><label>${req ? "<i>*</i>" : ""}${esc(label)}</label><div class="mp-fi-c">${inner}</div>${hint ? `<div class="mp-fi-h">${hint}</div>` : ""}</div>`;
  const chips = (name, opts, val, multi) => `<div class="mp-chips" data-name="${name}"${multi ? " data-multi" : ""}>${opts.map(o => `<button type="button" class="mp-chip ${(multi ? (val || []).includes(o) : o === val) ? "on" : ""}" data-chip="${esc(o)}">${esc(o)}</button>`).join("")}</div>`;
  const chipVal = (root, name) => { const w = root.querySelector(`.mp-chips[data-name="${name}"]`); if (!w) return null; const sel = [...w.querySelectorAll(".mp-chip.on")].map(b => b.dataset.chip); return w.hasAttribute("data-multi") ? sel : (sel[0] || ""); };
  const val = (root, name) => { const el = root.querySelector(`[name="${name}"]`); return el ? el.value.trim() : ""; };
  const sel = (name, opts, v) => `<select class="mp-input" name="${name}">${opts.map(o => { const [k, l] = Array.isArray(o) ? o : [o, o]; return `<option value="${esc(k)}"${k === v ? " selected" : ""}>${esc(l)}</option>`; }).join("")}</select>`;
  const kv = rows => `<div class="mp-kv">${rows.map(([k, v]) => `<div><span>${esc(k)}</span><b>${v}</b></div>`).join("")}</div>`;
  const stats = list => `<div class="mp-stats">${list.map(([v, l, tone]) => `<div><b class="num ${tone || ""}">${v}</b><span>${esc(l)}</span></div>`).join("")}</div>`;
  function vsteps(list) {
    return `<div class="mp-vsteps">${list.map(s => `<div class="mp-vs ${s.state || ""}"><i></i><div><b>${esc(s.label)}</b><span>${s.meta || ""}</span></div></div>`).join("")}</div>`;
  }
  function qr(seed, size = 150) {
    const r = DATA.makeRng(seed), n = 25; let rects = "";
    const inFinder = (x, y) => (x < 8 && y < 8) || (x > n - 9 && y < 8) || (x < 8 && y > n - 9);
    for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) if (!inFinder(x, y) && r.next() < 0.48) rects += `<rect x="${x}" y="${y}" width="1" height="1"/>`;
    const finder = (x, y) => `<rect x="${x}" y="${y}" width="7" height="7"/><rect x="${x + 1}" y="${y + 1}" width="5" height="5" fill="#fff"/><rect x="${x + 2}" y="${y + 2}" width="3" height="3"/>`;
    return `<svg class="mp-qr" viewBox="-1 -1 ${n + 2} ${n + 2}" width="${size}" height="${size}" shape-rendering="crispEdges"><rect x="-1" y="-1" width="${n + 2}" height="${n + 2}" fill="#fff"/><g fill="#1E2633">${rects}${finder(0, 0)}${finder(n - 7, 0)}${finder(0, n - 7)}</g></svg>`;
  }

  // ---------- 浮层：toast / 对话框 / 底部面板 ----------
  function toast(msg, type = "ok") {
    screen.querySelectorAll(".mp-toast").forEach(t => t.remove());
    const el = document.createElement("div");
    const ic = { ok: "check-line", warn: "error-warning-line", danger: "close-line", loading: "refresh-line" }[type];
    el.className = `mp-toast ${ic ? "ico" : "txt"} ${type}`;
    el.innerHTML = (ic ? icon(ic) : "") + `<span>${esc(msg)}</span>`;
    screen.appendChild(el);
    setTimeout(() => el.classList.add("out"), 1700);
    setTimeout(() => el.remove(), 2000);
  }
  function dialog({ title, text, okText = "确定", cancelText = "取消", danger, onOk, noCancel }) {
    const m = document.createElement("div"); m.className = "mp-mask";
    m.innerHTML = `<div class="mp-dialog"><div class="mp-dlg-bd">${title ? `<h5>${esc(title)}</h5>` : ""}<div class="mp-dlg-tx">${text}</div></div><div class="mp-dlg-ft">${noCancel ? "" : `<button data-c>${esc(cancelText)}</button>`}<button data-o class="${danger ? "danger" : ""}">${esc(okText)}</button></div></div>`;
    screen.appendChild(m);
    requestAnimationFrame(() => m.classList.add("show"));
    const close = () => m.remove();
    m.querySelector("[data-o]").onclick = () => { close(); onOk && onOk(); };
    const c = m.querySelector("[data-c]"); if (c) c.onclick = close;
  }
  function sheet({ title, body, mount }) {
    const m = document.createElement("div"); m.className = "mp-mask sheet";
    m.innerHTML = `<div class="mp-sheet"><div class="mp-sheet-hd"><b>${esc(title || "")}</b><button data-x>${icon("close-line")}</button></div><div class="mp-sheet-bd">${body}</div></div>`;
    screen.appendChild(m);
    requestAnimationFrame(() => m.classList.add("show"));
    const ctx = { el: m, close() { m.classList.remove("show"); setTimeout(() => m.remove(), 200); } };
    m.querySelector("[data-x]").onclick = ctx.close;
    m.addEventListener("click", e => { if (e.target === m) ctx.close(); });
    on(m, "click", "[data-chip]", (e, b) => chipClick(b));
    mount && mount(m, ctx);
    return ctx;
  }
  function wxPay(amount, desc, done) {
    sheet({
      title: "微信支付",
      body: `<div class="mp-pay"><div class="mp-pay-desc">${esc(desc)}</div><div class="mp-pay-amt num">¥${money(amount)}</div>
        ${kv([["收款方", esc(SC.name)], ["支付方式", "零钱"]])}<button class="mp-btn primary block" data-pay>确认支付</button></div>`,
      mount(m, ctx) { m.querySelector("[data-pay]").onclick = () => { ctx.close(); toast("支付成功"); done(); }; }
    });
  }
  function chipClick(b) {
    const w = b.closest(".mp-chips");
    if (w.hasAttribute("data-multi")) b.classList.toggle("on");
    else { w.querySelectorAll(".mp-chip").forEach(x => x.classList.toggle("on", x === b)); }
    w.dispatchEvent(new CustomEvent("chip", { bubbles: true, detail: b.dataset.chip }));
  }

  // =========================================================
  //  跨端联动：emit + 日志 + 消息
  // =========================================================
  const pcT = (label, path) => ({ kind: "pc", label, path });
  const ckT = label => ({ kind: "ck", label });
  const entT = label => ({ kind: "ent", label });
  const sysT = label => ({ kind: "sys", label });
  function sync(dir, title, desc, targets) {
    LOG.unshift({ time: hms(), dir, title, desc, targets: targets || [] });
    if (LOG.length > 40) LOG.pop();
    renderSync();
  }
  function emit(evt, payload, title, desc, targets) {
    selfEmit = true;
    try { STORE.emit(evt, payload); } finally { selfEmit = false; }
    sync("out", title, desc, targets);
    renderChrome();
  }
  const actor = () => ({ student: "学生 " + STU.name, teacher: "教师 " + HT.name, parent: "家长 " + PAR.name, mentor: "企业导师 " + MEN.name, worker: "维修工 " + WRK.name }[S.role] || "小程序用户");
  const audit = (action, target, masked = "") => STORE.log(actor() + "（小程序）", action, target, "成功", masked);

  function msg(role, kind, title, text, go, p) {
    if (!S.msgs[role]) return;
    S.msgs[role].unshift({ id: "M" + seq(), kind, title, text, time: now(), go, p, read: false });
  }
  function unread(role) {
    const r = role || S.role; if (!r) return 0;
    return S.msgs[r].filter(m => !m.read).length + D.NOTICES.filter(n => !S.read[r].has(n.id)).length;
  }

  // 假条状态
  function leaveState(l) {
    if (l.cancelled) return ["已撤回", ""];
    if (l.parent === "rejected") return ["家长未同意", "danger"];
    if (l.teacher === "rejected") return ["班主任驳回", "danger"];
    if (l.parent === "pending") return ["待家长确认", "warn"];
    if (l.teacher === "pending") return ["待班主任审批", "warn"];
    if (l.office === "pending") return ["待学生科审批", "warn"];
    if (l.gate === "out") return ["已出校", "brand"];
    if (l.gate === "back") return ["已返校销假", "ok"];
    if (l.gate === "overdue") return ["逾期未归", "danger"];
    return ["已批准 · 门禁已放行", "ok"];
  }
  const seen = {};
  const snap = l => ({ parent: l.parent, teacher: l.teacher, office: l.office, gate: l.gate, cancelled: !!l.cancelled });
  D.LEAVES.forEach(l => { seen[l.id] = snap(l); });
  function leaveWatch(payload) {
    const l = payload && payload.leave; if (!l) return;
    const prev = seen[l.id]; seen[l.id] = snap(l);
    const mine = l.no === STU.no, cls = l.cls === STU.cls;
    if (!mine && !cls) return;
    const p = { id: l.id }, lbl = `${l.name} ${l.type}（${short(l.start)} 起）`;
    if (!prev) {
      if (mine) msg("parent", "approve", "假条待确认", `${lbl}，请确认是否同意离校。`, "leave-detail", p);
      if (cls && l.parent !== "pending" && l.teacher === "pending") msg("teacher", "approve", "假条待审批", lbl, "leave-detail", p);
      return;
    }
    if (prev.cancelled !== !!l.cancelled && l.cancelled) { if (mine) msg("parent", "approve", "假条已撤回", lbl, "leave-detail", p); return; }
    if (prev.parent !== l.parent) {
      if (l.parent === "confirmed") { mine && msg("student", "approve", "家长已确认", `${lbl}，已提交班主任审批。`, "leave-detail", p); msg("teacher", "approve", "假条待审批", `${lbl}，家长已确认。`, "leave-detail", p); }
      if (l.parent === "rejected" && mine) msg("student", "approve", "家长未同意请假", lbl, "leave-detail", p);
    }
    if (prev.teacher !== l.teacher) {
      if (l.teacher === "approved" && mine) { msg("student", "approve", "假条审批通过", `${lbl}，已同步门禁，可刷脸出校。`, "leave-detail", p); msg("parent", "approve", "假条审批通过", `${lbl}，班主任已批准。`, "leave-detail", p); }
      if (l.teacher === "rejected" && mine) { msg("student", "approve", "假条被驳回", lbl, "leave-detail", p); msg("parent", "approve", "假条被驳回", lbl, "leave-detail", p); }
    }
    if (prev.office !== l.office && l.office === "approved" && mine) msg("student", "approve", "学生科审批通过", lbl, "leave-detail", p);
    if (prev.gate !== l.gate && mine) {
      if (l.gate === "out") msg("parent", "alert", "孩子已出校", `${STU.name} ${short(l.gateAt || now())} 经南门闸机出校。`, "leave-detail", p);
      if (l.gate === "back") msg("parent", "alert", "孩子已返校", `${STU.name} ${short(l.gateAt || now())} 返校，假条自动销假。`, "leave-detail", p);
    }
  }
  function riskWatch(payload) {
    const r = payload && payload.risk; if (!r) return;
    if (r.cls === STU.cls && r.level !== "low" && r.status === "todo") msg("teacher", "alert", "实习预警", `${r.name} ${r.week}：${(r.hits || []).join("、") || "企业上报"}`, "t-risk-view", { id: r.id });
  }
  function repairWatch(payload) {
    const o = payload && payload.order; if (!o) return;
    if (o.reporter === STU.name) {
      if (o.status === "维修中") msg("student", "approve", "报修已接单", `${o.place} · ${o.desc}，维修人员 ${o.worker}。`, "s-repair");
      if (o.status === "待评价") msg("student", "approve", "报修已完工", `${o.place} · ${o.desc} 已修好，请评价。`, "s-repair");
    }
    if (o.reporter === HT.name) {
      if (o.status === "维修中") msg("teacher", "approve", "报修已接单", `${o.place} · ${o.desc}，维修人员 ${o.worker}。`, "t-new-repair");
      if (o.status === "待评价") msg("teacher", "approve", "报修已完工", `${o.place} · ${o.desc} 已修好，请评价。`, "t-new-repair");
    }
    if (!selfEmit && (o.status === "待接单" || o.status === "待派单")) {
      msg("worker", "approve", "新报修工单", `${o.place} · ${o.cat} · ${o.desc}`, "w-order", { id: o.id });
    }
  }
  function cmsWatch(payload) {
    const p = payload || {};
    const art = p.article;
    let notice = p.notice;
    if (art && art.status === "已发布" && (!art.channels || art.channels.includes("微信小程序"))) {
      const nid = art.noticeId || ("NCMS_" + art.id);
      let hit = D.NOTICES.find(n => n.id === nid || n.title === art.title);
      if (!hit) {
        hit = { id: nid, title: art.title, from: art.from || "党政办公室", time: now(), top: true, body: art.body || art.sum || "" };
        D.NOTICES.forEach(n => { n.top = false; });
        D.NOTICES.unshift(hit);
      } else if (art.body || art.sum) {
        hit.body = art.body || art.sum;
      }
      notice = hit;
    }
    const latest = notice || D.NOTICES[0];
    if (latest) {
      if (latest.body && !NOTICE_BODY[latest.id]) NOTICE_BODY[latest.id] = Array.isArray(latest.body) ? latest.body : String(latest.body).split(/\n+/).filter(Boolean);
      Object.keys(S.read).forEach(r => S.read[r].delete(latest.id));
    }
  }
  function appWatch(payload) {
    const a = payload && payload.app; if (!a || selfEmit) return;
    if (a.no === STU.no && (a.status === "已录用" || a.status === "面试邀请")) {
      msg("student", "approve", a.status === "已录用" ? "收到企业录用通知" : "收到企业面试邀请", `${a.company} · ${a.jobTitle}`, "s-jobs", { k: "mine" });
    }
  }
  function agreeWatch(payload) {
    const a = payload && payload.agreement; if (!a || selfEmit) return;
    if (a.no === STU.no && a.status === "待家长确认") msg("parent", "approve", "三方协议待签字", `${a.name} 顶岗实习三方协议（${a.company}）待监护人确认。`, "p-agree", { id: a.id });
    if (a.no === STU.no && (a.status === "待招就科备案" || a.status === "已生效")) msg("student", "approve", "三方协议进度更新", `${a.company} · ${a.status}`, "s-jobs", { k: "mine" });
  }

  // 初始消息
  msg("student", "approve", "假条审批通过", `${STU.name} 事假（12-04 14:00 起），已同步门禁。`, "leave-detail", { id: "QJ2026120401" });
  msg("student", "alert", "一卡通余额提醒", `校园卡余额 ¥${money(S.card.balance)}，低于 100 元。`, "s-card");
  msg("teacher", "approve", "假条待审批", "陈*豪 周末留宿（12-05 18:00 起），家长已确认。", "leave-detail", { id: "QJ2026120402" });
  msg("teacher", "alert", "成绩录入提醒", "数控车削编程 · 24数控1班 期中成绩请于 12-08 前提交。", "t-score");
  msg("parent", "approve", "三方协议待签字", `${STU.name} 顶岗实习三方协议（${MEN.company}）待监护人确认。`, "p-agree", { id: "XY20261201" });
  msg("parent", "alert", "孩子已出校", `${STU.name} 12-04 14:10 经南门闸机出校（事假）。`, "leave-detail", { id: "QJ2026120401" });
  msg("parent", "approve", "缴费通知", "2027 年春季教材费 ¥320.00，请于 12-20 前缴纳。", "p-fee");
  msg("mentor", "alert", "周记待评阅", "本周有实习生周记待评阅。", "m-diary");
  msg("mentor", "approve", "三方协议待盖章", `${D.AGREEMENTS.filter(a => a.company === MEN.company && a.status === "待企业盖章").length || 1} 份三方协议等待企业电子签章。`, "m-agree");
  msg("worker", "approve", "待接单报修提醒", "教学区与宿舍区有新报修工单待接单处理。", "w-home");
  msg("worker", "alert", "实训工单临近超时", "实训中心 E204 示教器故障，请注意 3 小时响应时限。", "w-home");
  Object.values(S.msgs).forEach(list => list.forEach((m, i) => { if (i > 0) m.read = true; m.time = i ? "2026-12-03 18:20" : "2026-12-04 15:40"; }));

  // =========================================================
  //  页面注册
  // =========================================================
  const PAGES = {};
  const page = (name, def) => { PAGES[name] = def; };
  const cur = () => S.stack[S.stack.length - 1];
  function go(name, params) { S.stack.push({ name, params: params || {} }); render(); }
  function back() { if (S.stack.length > 1) { S.stack.pop(); render(); } }
  function replace(name, params) { S.stack[S.stack.length - 1] = { name, params: params || {} }; render(); }
  function goTab(name) { S.stack = [{ name, params: {} }]; render(); }
  function refresh() { render(true); }
  function login(role) {
    if (screen) screen.querySelectorAll(".mp-toast").forEach(t => t.remove());
    S.role = role; S.loginRole = role;
    S.stack = [{ name: ROLES[role].home, params: {} }];
    render(); renderSide();
  }
  function logout() { if (screen) screen.querySelectorAll(".mp-toast").forEach(t => t.remove()); S.role = null; S.stack = [{ name: "login", params: {} }]; render(); renderSide(); }

  // =========================================================
  //  登录
  // =========================================================
  page("login", {
    title: "", bare: true,
    render() {
      const r = S.loginRole;
      return `<div class="mp-login">
        <div class="mp-login-hd">${emblem(64, false)}<h2>${esc(SC.name)}</h2><p>智慧校园</p></div>
        <div class="mp-login-role">
          <div class="mp-login-lbl">选择身份</div>
          ${seg(Object.entries(ROLES).map(([k, v]) => [k, v.label]), r, "pickRole", "block")}
        </div>
        <div class="mp-login-btns">
          <button class="mp-btn primary lg block" data-act="wx">${icon("wechat-line")}微信一键登录</button>
          <button class="mp-btn ghost lg block" ${A("login-sso")}>${icon("shield-keyhole-line")}统一身份认证登录</button>
        </div>
        <div class="mp-login-tip">首次登录请使用统一身份认证账号绑定微信；家长与企业导师使用学校登记的手机号。</div>
        <button class="mp-login-enroll" ${A("enroll")}>${icon("school-line")}<span><b>招生服务大厅</b><small>招生计划 · 预报名 · 录取查询 · 在线注册（免登录）</small></span>${icon("arrow-right-s-line")}</button>
        <div class="mp-login-ft">登录即表示同意《用户服务协议》和《个人信息保护指引》</div>
      </div>`;
    },
    acts: {
      pickRole(el) { S.loginRole = el.dataset.v; refresh(); renderSide(); },
      wx() {
        const r = ROLES[S.loginRole];
        sheet({
          title: "",
          body: `<div class="mp-auth"><div class="mp-auth-app">${emblem(28, false)}<b>${esc(SC.shortName)}智慧校园</b><span>申请</span></div>
            <h5>获取你的手机号</h5><p class="muted">用于匹配统一身份认证账号</p>
            <div class="mp-auth-phone"><b class="num">${esc(r.phone)}</b><span>微信绑定号码</span>${icon("check-line")}</div>
            <div class="mp-auth-ft"><button class="mp-btn ghost" data-no>拒绝</button><button class="mp-btn primary" data-yes>允许</button></div></div>`,
          mount(m, ctx) {
            m.querySelector("[data-no]").onclick = ctx.close;
            m.querySelector("[data-yes]").onclick = () => { ctx.close(); audit("微信授权登录", r.label + "端"); toast("登录成功"); setTimeout(() => login(S.loginRole), 300); };
          }
        });
      }
    }
  });
  page("login-sso", {
    title: "统一身份认证",
    render() {
      const r = ROLES[S.loginRole];
      return `<div class="mp-pad">
        <div class="mp-sso-hd">${icon("shield-keyhole-line")}<div><b>统一身份认证</b><span>与学校 OA、PC 管理端使用同一账号</span></div></div>
        ${seg(Object.entries(ROLES).map(([k, v]) => [k, v.label]), S.loginRole, "pickRole", "block")}
        <div class="mp-form mt12">
          ${field(S.loginRole === "student" ? "学号" : (S.loginRole === "teacher" || S.loginRole === "worker") ? "工号" : "手机号", `<input class="mp-input" name="acct" value="${esc(r.acct)}">`, true)}
          ${field("密码", `<input class="mp-input" type="password" name="pwd" value="hy@2026">`, true)}
        </div>
        <button class="mp-btn primary lg block mt16" data-act="go">登录并绑定微信</button>
        <div class="mp-row-links"><span>忘记密码</span><span>首次激活账号</span></div>
      </div>`;
    },
    acts: {
      pickRole(el) { S.loginRole = el.dataset.v; refresh(); renderSide(); },
      go(el, p, body) {
        if (!val(body, "acct") || !val(body, "pwd")) return toast("请输入账号和密码", "warn");
        audit("统一身份认证登录", ROLES[S.loginRole].label + "端"); toast("认证成功"); setTimeout(() => login(S.loginRole), 300);
      }
    }
  });
  page("enroll", {
    title: "招生服务大厅", deps: /^enroll:/,
    render(p) {
      const EN = D.ENROLL;
      const tab = p.tab || "plan"; // plan | apply | query | register
      const ws = EN.config.windows;
      const winList = [ws.apply, ws.query, ws.register];
      const regBadge = { "待发通知书": "", "已录取待注册": "warn", "已注册待建档": "brand", "已入籍建档": "ok" };

      const closedCard = w => `<div class="mp-card" style="text-align:center;padding:24px 16px;">
          <div style="font-size:34px;color:var(--fg-4);margin-bottom:8px;">${icon("time-line")}</div>
          <b style="font-size:15px;">${esc(w.title)}通道暂未开放</b>
          <div class="mp-li-s mt8">${esc(w.period)} · ${esc(w.start)} 至 ${esc(w.end)}</div>
          <div class="mp-li-s mt4" style="line-height:1.6;">${esc(w.desc)}</div>
          <div class="mp-note mt12">${icon("information-line")}通道开关由学校招就科在 PC 端「招生计划与通道管理」按年度招生节点定时启停。</div>
        </div>`;

      let content = "";
      if (tab === "plan") {
        content = `${sec("年度开放日程（同步后台定时开关）", cells(winList.map(w => ({
            icon: w.enabled ? "checkbox-circle-line" : "time-line",
            t: esc(w.title),
            s: `${esc(w.period)} · <span class="num">${esc(w.start.slice(5))} 至 ${esc(w.end.slice(5))}</span>`,
            r: tag(w.enabled ? "开放中" : "暂未开放", w.enabled ? "ok" : ""),
            act: "swTab", v: w.key
          }))), `<span class="mp-sec-ex">${esc(EN.config.year)} 季</span>`, "card")}
          ${sec("在招专业部（35 个招生项目）", cells(DATA.DEPTS.map(d => ({
            icon: "building-2-line",
            t: esc(d.name),
            s: esc(d.majors.slice(0, 3).join("、") + (d.majors.length > 3 ? ` 等 ${d.majors.length} 专业` : "")),
            r: d.items.length + " 项", act: "dept", v: d.key
          }))), "", "card")}
          ${sec("招生办咨询", kv([["招生热线", `<span class="num">${esc(EN.config.hotline)}</span>`], ["报到时间", esc(EN.config.reportDate)], ["校址", esc(SC.campus)]]), "", "card")}`;
      } else if (tab === "apply") {
        if (!ws.apply.enabled) {
          content = closedCard(ws.apply);
        } else if (p.appliedRec) {
          const r = p.appliedRec;
          content = `<div class="mp-result">${icon("checkbox-circle-line")}<b>预报名提交成功</b>
              <span>报名号 <b class="num">${esc(r.id)}</b> · 准考证号 <b class="num">${esc(r.examNo)}</b></span>
              <div class="mp-card" style="width:100%;text-align:left;margin-top:12px;">${kv([
                ["考生姓名", esc(r.name)], ["毕业初中", esc(r.school)], ["第一志愿", `${esc(r.item.name)}（${esc(r.item.level)}）`],
                ["第二志愿", `${esc(r.alt.name)}（${esc(r.alt.level)}）`], ["当前状态", tag("待审核", "warn")]
              ])}</div>
              <div class="mp-foot2" style="width:100%;margin-top:12px;">
                <button class="mp-btn ghost block" data-act="goQueryWith" data-v="${esc(r.id)}">查看录取进度</button>
                <button class="mp-btn primary block" data-act="resetApply">继续填报</button>
              </div></div>`;
        } else {
          const itemOpts = EN.items.filter(x => x.status !== "暂停").map(x => [x.id, `${x.name}（${x.level} · 余${Math.max(0, x.plan - x.count)}）`]);
          const counties = EN.counties.map(c => c[0]);
          content = `<div class="mp-banner ok">${icon("calendar-check-line")}<span>预报名通道开放中 · ${esc(ws.apply.start.slice(5))} 至 ${esc(ws.apply.end.slice(5))}</span></div>
            <div class="mp-form card">
              ${field("学生姓名", `<input class="mp-input" name="fullName" placeholder="请输入考生真实姓名">`, true)}
              ${field("性别与中考总分", `<div class="mp-dt">${sel("gender", ["男", "女"], "男")}<input class="mp-input" name="score" type="number" placeholder="中考总分(选填)" value="535"></div>`)}
              ${field("中考准考证号", `<input class="mp-input" name="examNo" placeholder="如：2026011520（选填，留空自动生成）">`)}
              ${field("毕业初中与县区", `<div class="mp-dt"><input class="mp-input" name="school" placeholder="如：河源市第二中学">${sel("county", counties, "源城区")}</div>`, true)}
              ${field("第一志愿专业", sel("itemId", itemOpts, itemOpts[0] ? itemOpts[0][0] : ""), true)}
              ${field("第二志愿专业", sel("altId", itemOpts, itemOpts[1] ? itemOpts[1][0] : ""))}
              ${field("服从专业调剂", chips("obey", ["服从调剂", "不服从"], "服从调剂"))}
              ${field("监护人姓名与手机", `<div class="mp-dt"><input class="mp-input" name="parent" placeholder="家长姓名"><input class="mp-input" name="phone" placeholder="11位手机号"></div>`, true)}
            </div>
            <div class="mp-pad"><button class="mp-btn primary lg block" data-act="submitApply">提交在线预报名</button></div>`;
        }
      } else if (tab === "query") {
        if (!ws.query.enabled) {
          content = closedCard(ws.query);
        } else {
          const res = p.qRes;
          let resHtml = "";
          if (res) {
            if (!res.found) {
              resHtml = `<div class="mp-card" style="text-align:center;padding:20px 14px;">
                <div style="font-size:30px;color:var(--fg-4);">${icon("search-line")}</div>
                <b style="display:block;margin-top:6px;">暂未查到「${esc(p.qKey)}」的本校录取记录</b>
                <div class="mp-li-s mt6">请核对姓名、报名号或中考准考证号是否正确；如参与补录可致电招生办 <span class="num">${esc(EN.config.hotline)}</span>。</div>
              </div>`;
            } else {
              const a = res.record;
              if (a.status === "已录取") {
                const isArch = a.regStatus === "已入籍建档";
                const isReg = a.regStatus === "已注册待建档";
                resHtml = `<div class="mp-card" style="border:1.5px solid var(--brand-200,#bfdbfe);background:linear-gradient(180deg,rgba(27,75,138,.05),#fff 42%);">
                  <div class="row between">
                    <b style="color:var(--brand);font-size:15px;">${icon("award-line")} 恭喜！已被本校正式录取</b>
                    ${tag(a.regStatus, regBadge[a.regStatus] || "ok")}
                  </div>
                  <div class="mt12">${kv([
                    ["考生姓名", `<b>${esc(a.name)}</b>（${a.gender}）`],
                    ["录取通知书号", `<span class="num">${esc(a.noticeNo)}</span>`],
                    ["中考准考证号", `<span class="num">${esc(a.examNo || "—")}</span>`],
                    ["录取专业部", esc(a.item.dept)],
                    ["录取专业", `<b>${esc(a.item.name)}（${esc(a.item.level)}）</b>`],
                    ["学制 / 学费", `${a.item.years}${typeof a.item.years === "number" ? " 年" : ""} · ${esc(a.item.fee)}`],
                    ["报到时间", esc(EN.config.reportDate)],
                    ...(isArch ? [["正式学号 / 班级", `<b class="num" style="color:var(--ok);">${esc(a.studentNo)}</b> · ${esc(a.assignedCls)}（${esc(a.assignedDorm)}）`]] : [])
                  ])}</div>
                  <div class="mt12">
                    ${isArch
                      ? `<div class="mp-banner ok" style="margin:0;">${icon("checkbox-circle-line")}<span>已完成注册报到并建档入籍，可使用学号 <b class="num">${esc(a.studentNo)}</b> 登录学生端！</span></div>`
                      : isReg
                        ? `<button class="mp-btn ghost lg block" data-act="goRegister" data-v="${esc(a.id)}">${icon("qr-code-line")}查看我的电子报到凭证</button>`
                        : `<button class="mp-btn primary lg block" data-act="goRegister" data-v="${esc(a.id)}">${icon("user-follow-line")}立即办理新生在线注册报到</button>`}
                  </div>
                </div>`;
              } else {
                const tone = a.status === "已退回" ? "danger" : "warn";
                resHtml = `<div class="mp-card">
                  <div class="row between"><b>${esc(a.name)} · 报名进度查询</b>${tag(a.status, tone)}</div>
                  <div class="mt8">${kv([
                    ["报名号", `<span class="num">${esc(a.id)}</span>`],
                    ["准考证号", `<span class="num">${esc(a.examNo || "—")}</span>`],
                    ["申报第一志愿", `${esc(a.item.name)}（${esc(a.item.level)}）`],
                    ["审核进度", a.status === "已通过" ? "审核已通过，正在分批生成电子录取通知书" : a.status === "已退回" ? `已退回：${esc(a.reason)}` : "招生办审核中，请留意短信及小程序通知"]
                  ])}</div>
                </div>`;
              }
            }
          }
          content = `<div class="mp-form card">
              ${field("查询条件（姓名 / 报名号 / 准考证号 / 通知书号）", `<input class="mp-input" name="qKey" value="${esc(p.qKey || "")}" placeholder="如：张明宇 或 2026010821 或 BM20260001">`, true)}
              ${field("快捷示例（点击一键查询）", `<div class="mp-quick">
                <button type="button" data-act="qDemo" data-v="张明宇">张明宇（已录取待注册）</button>
                <button type="button" data-act="qDemo" data-v="李思琪">李思琪（已注册待建档）</button>
                <button type="button" data-act="qDemo" data-v="王嘉诚">王嘉诚（已建档入籍）</button>
                <button type="button" data-act="qDemo" data-v="赵浩然">赵浩然（审核中）</button>
                <button type="button" data-act="qDemo" data-v="林未录">林未录（未录取）</button>
              </div>`)}
              <div class="mt12"><button class="mp-btn primary lg block" data-act="doQuery">${icon("search-line")}查询录取结果</button></div>
            </div>
            ${resHtml}`;
        }
      } else {
        // tab === "register"：录取新生在线注册报到系统
        if (!ws.register.enabled) {
          content = closedCard(ws.register);
        } else {
          const app = p.regAppId ? EN.apps.find(x => x.id === p.regAppId) : null;
          if (!app) {
            content = `<div class="mp-banner ok">${icon("user-follow-line")}<span>新生在线注册报到通道开放中 · 仅限本校已正式录取新生办理</span></div>
              <div class="mp-form card">
                ${field("核验录取身份（姓名 / 准考证号 / 通知书号）", `<input class="mp-input" name="regKey" value="${esc(p.regKey || "")}" placeholder="请输入已录取考生姓名或通知书编号">`, true)}
                ${field("快捷核验示例", `<div class="mp-quick">
                  <button type="button" data-act="regDemo" data-v="BM20260001">张明宇（待在线注册）</button>
                  <button type="button" data-act="regDemo" data-v="BM20260002">李思琪（查看已注册凭证）</button>
                  <button type="button" data-act="regDemo" data-v="BM20260003">王嘉诚（已建档入籍）</button>
                </div>`)}
                <div class="mt12"><button class="mp-btn primary lg block" data-act="verifyReg">核验录取资格并进入注册</button></div>
              </div>`;
          } else if (app.regInfo) {
            const ri = app.regInfo;
            const isArch = app.regStatus === "已入籍建档";
            content = `<div class="mp-card" style="text-align:center;">
                <div class="row between" style="margin-bottom:8px;"><b>电子注册报到凭证</b>${tag(app.regStatus, regBadge[app.regStatus] || "ok")}</div>
                <div style="display:inline-block;padding:10px;border:1px solid var(--line);border-radius:8px;background:#fff;margin:6px 0;">${qr(20260830 + EN.apps.indexOf(app), 124)}</div>
                <div class="num" style="font-size:13px;font-weight:600;color:var(--brand);">报到单号：${esc(ri.regNo)}</div>
                <div class="mp-li-s mt4">入校报到时向迎新志愿服务点出示此码核验</div>
                <div class="mt12" style="text-align:left;">${kv([
                  ["新生姓名", `<b>${esc(app.name)}</b>（${app.gender}）`],
                  ["录取专业", `${esc(app.item.name)}（${esc(app.item.level)}）`],
                  ["通知书号", `<span class="num">${esc(app.noticeNo)}</span>`],
                  ["住宿与校服", `${ri.needDorm ? "申请住校" : "走读"} · 尺码 ${esc(ri.uniformSize)}`],
                  ["监护人", `${esc(ri.guardian)} ${esc(ri.guardianPhone)}`],
                  ["家庭住址", esc(ri.address)],
                  ["缴费确认", `<b class="num">¥${ri.feeTotal}</b>（学费国家免缴）`],
                  ["注册时间", `<span class="num">${esc(ri.regTime)}</span>`],
                  ...(isArch ? [["正式学籍档案", `<b class="num" style="color:var(--ok);">${esc(app.studentNo)}</b> · ${esc(app.assignedCls)} · ${esc(app.assignedDorm)}`]] : [])
                ])}</div>
                <div class="mp-note mt12" style="text-align:left;">${icon("information-line")}${isArch ? "学校招就科与学生科已完成分班建档，学籍已同步至「学生管理 → 学籍档案」。" : "注册信息已实时同步至 PC 后台「录取通知与报到」，等待招就科分班并一键建档入籍。"}</div>
                <button class="mp-btn ghost sm block mt12" data-act="clearReg">切换其他新生核验</button>
              </div>`;
          } else {
            const needDorm = p.regDorm !== "走读";
            const feeTotal = needDorm ? 1456 : 856;
            content = `<div class="mp-card" style="background:var(--brand-50,#eff6ff);border:1px solid var(--brand-200,#bfdbfe);">
                <div class="row between"><b>${esc(app.name)} · 已通过录取资格核验</b><button class="mp-link" data-act="clearReg">切换</button></div>
                <div class="mp-li-s mt4">${esc(app.item.dept)} · <b>${esc(app.item.name)}（${esc(app.item.level)}）</b> · 通知书 <span class="num">${esc(app.noticeNo)}</span></div>
              </div>
              <div class="mp-form card">
                ${field("监护人姓名与手机", `<div class="mp-dt"><input class="mp-input" name="guardian" value="${esc(p.guardian || app.parent || "")}" placeholder="监护人姓名"><input class="mp-input" name="guardianPhone" value="${esc(p.guardianPhone || app.phone || "")}" placeholder="手机号"></div>`, true)}
                ${field("户籍所在县区", sel("hukou", EN.counties.map(c => c[0]), p.hukou || app.county || "源城区"), true)}
                ${field("家庭现住址", `<input class="mp-input" name="address" value="${esc(p.address || `河源市${app.county || "源城区"}新江街道88号`)}" placeholder="用于学籍档案登记">`, true)}
                ${field("住宿意愿", chips("needDorm", ["申请住校", "走读"], needDorm ? "申请住校" : "走读"), true, needDorm ? "住校生 600 元/学期，报到分班后自动分配床位" : "走读生免收住宿费")}
                ${field("校服尺码", chips("uniformSize", ["S", "M", "L", "XL", "XXL"], p.uniformSize || "L"), true)}
                ${field("健康与过敏备注", `<input class="mp-input" name="medicalNote" value="${esc(p.medicalNote || "无特殊病史")}" placeholder="如有过敏或慢性病请注明">`)}
                ${field("入学缴费确认（国家免学费）", `<div style="font-size:12px;line-height:1.7;color:var(--fg-2);background:var(--surface-2);padding:8px 10px;border-radius:6px;">
                  <div>学费：<b>¥0.00（国家免学费政策）</b></div>
                  <div>住宿费：<b>${needDorm ? "¥600.00" : "¥0.00（走读）"}</b> · 教材代收：¥386 · 校服：¥320 · 医保：¥150</div>
                  <div style="margin-top:4px;color:var(--brand);font-weight:600;">合计代收费：<span class="num">¥${feeTotal}.00</span>（确认后生成电子报到凭证）</div>
                </div>`)}
              </div>
              <div class="mp-pad"><button class="mp-btn primary lg block" data-act="submitReg">确认提交在线注册报到</button></div>`;
          }
        }
      }

      return `<div class="mp-enroll-hd"><b>${esc(EN.config.batchName)}</b><span>${SC.depts} 个专业部 · ${SC.majors} 个在招专业 · 定期开放招生全流程</span></div>
        <div class="mp-sticky">${seg([["plan", "招生计划"], ["apply", "预报名"], ["query", "查录取"], ["register", "注册报到"]], tab, "swTab")}</div>
        ${content}
        <div class="mp-gap"></div>`;
    },
    after(body, p) {
      const dormChips = body.querySelector('.mp-chips[data-name="needDorm"]');
      if (dormChips) {
        dormChips.addEventListener("chip", e => {
          p.regDorm = e.detail;
          p.guardian = val(body, "guardian");
          p.guardianPhone = val(body, "guardianPhone");
          p.hukou = val(body, "hukou");
          p.address = val(body, "address");
          p.uniformSize = chipVal(body, "uniformSize") || "L";
          p.medicalNote = val(body, "medicalNote");
          refresh();
        });
      }
    },
    acts: {
      swTab(el, p) { p.tab = el.dataset.v; refresh(); },
      dept(el) {
        const d = DATA.DEPTS.find(x => x.key === el.dataset.v);
        const list = D.ENROLL.items.filter(x => x.dept === d.name);
        sheet({ title: d.name, body: cells(list.map(it => ({ t: esc(it.name), s: `${esc(it.level)} · 计划 ${it.plan} / 已报 ${it.count}`, r: tag(it.status === "暂停" ? "暂停" : it.count >= it.plan ? "已满额" : "招生中", it.status === "暂停" ? "" : it.count >= it.plan ? "warn" : "ok") }))) });
      },
      submitApply(el, p, body) {
        const fullName = val(body, "fullName"), school = val(body, "school"), phone = val(body, "phone"), parent = val(body, "parent");
        if (!fullName || !school || !phone) return toast("请填写学生姓名、毕业初中与联系电话", "warn");
        const res = D.ENROLL.submitApply({
          fullName, gender: val(body, "gender") || "男", score: val(body, "score") || 520,
          examNo: val(body, "examNo"), school, county: val(body, "county") || "源城区",
          itemId: val(body, "itemId"), altId: val(body, "altId"),
          obey: chipVal(body, "obey") !== "不服从", parent: parent || (fullName[0] + "家长"), phone
        }, "招生小程序");
        if (!res.ok) return toast(res.msg, "warn");
        p.appliedRec = res.record;
        audit("提交招生预报名", res.record.id, "姓名、电话脱敏存储");
        emit("enroll:add", { item: res.record }, "新生预报名登记", `${res.record.name} · ${res.record.item.name}（${res.record.id}）`, [pcT("新生报名 / 报名登记与审核", "enroll/apply")]);
        toast("预报名已提交"); refresh();
      },
      resetApply(el, p) { p.appliedRec = null; refresh(); },
      goQueryWith(el, p) {
        p.tab = "query"; p.qKey = el.dataset.v;
        p.qRes = D.ENROLL.queryAdmission(p.qKey);
        refresh();
      },
      qDemo(el, p) {
        p.qKey = el.dataset.v;
        p.qRes = D.ENROLL.queryAdmission(p.qKey);
        refresh();
      },
      doQuery(el, p, body) {
        const kw = val(body, "qKey");
        if (!kw) return toast("请输入姓名、报名号或准考证号", "warn");
        const r = D.ENROLL.queryAdmission(kw);
        if (!r.ok) return toast(r.msg, "warn");
        p.qKey = kw; p.qRes = r; refresh();
      },
      goRegister(el, p) {
        p.tab = "register"; p.regAppId = el.dataset.v; p.regDorm = "申请住校"; refresh();
      },
      regDemo(el, p) {
        p.regAppId = el.dataset.v; p.regDorm = "申请住校"; refresh();
      },
      verifyReg(el, p, body) {
        const kw = val(body, "regKey");
        if (!kw) return toast("请输入姓名、准考证号或通知书编号", "warn");
        const r = D.ENROLL.queryAdmission(kw);
        if (!r.ok) return toast(r.msg, "warn");
        if (!r.found || r.record.status !== "已录取") return toast("未查到该考生的正式录取记录，暂不可办理注册报到", "warn");
        p.regAppId = r.record.id; p.regDorm = "申请住校"; refresh();
      },
      clearReg(el, p) { p.regAppId = ""; p.regKey = ""; refresh(); },
      submitReg(el, p, body) {
        const guardian = val(body, "guardian"), guardianPhone = val(body, "guardianPhone"), address = val(body, "address");
        if (!guardian || !guardianPhone || !address) return toast("请补全监护人姓名、电话和家庭住址", "warn");
        const res = D.ENROLL.submitRegister(p.regAppId, {
          guardian, guardianPhone, hukou: val(body, "hukou") || "源城区", address,
          needDorm: chipVal(body, "needDorm") !== "走读",
          uniformSize: chipVal(body, "uniformSize") || "L",
          medicalNote: val(body, "medicalNote")
        }, "招生小程序");
        if (!res.ok) return toast(res.msg, "warn");
        audit("新生在线注册报到", `${res.record.name} ${res.record.regInfo.regNo}`);
        emit("enroll:register", { record: res.record }, "新生在线注册报到", `${res.record.name} · ${res.record.item.name} · ${res.record.regInfo.regNo}`, [pcT("新生报名 / 录取通知与建档", "enroll/admit"), pcT("学生管理 / 学籍档案", "stu/list")]);
        toast("在线注册报到成功！电子报到凭证已生成");
        refresh();
      }
    }
  });

  // =========================================================
  //  消息中心 / 通知详情 / 个人中心（五端共用）
  // =========================================================
  const childAgrees = () => D.AGREEMENTS.filter(a => a.no === STU.no);
  const pendingParentAgree = () => childAgrees().filter(a => a.status === "待家长确认" && !a.parentSigned);
  const myApps = () => D.APPLICATIONS.filter(a => a.no === STU.no || a.cls === STU.cls).sort((a, b) => ((b.no === STU.no ? 1 : 0) - (a.no === STU.no ? 1 : 0)) || (b.appliedAt > a.appliedAt ? 1 : -1));
  const workerTodo = () => D.REPAIRS.filter(o => o.status === "待接单" || o.status === "待派单").sort((a, b) => ((b.worker === WRK.name ? 1 : 0) - (a.worker === WRK.name ? 1 : 0)) || (b.time > a.time ? 1 : -1));
  const workerDoing = () => D.REPAIRS.filter(o => o.status === "维修中").sort((a, b) => ((b.worker === WRK.name ? 1 : 0) - (a.worker === WRK.name ? 1 : 0)) || (b.time > a.time ? 1 : -1));
  const workerDone = () => D.REPAIRS.filter(o => o.status === "待评价" || o.status === "已完成").sort((a, b) => ((b.worker === WRK.name ? 1 : 0) - (a.worker === WRK.name ? 1 : 0)) || (b.time > a.time ? 1 : -1));
  const workerMonthDone = () => 42 + D.REPAIRS.filter(o => (o.status === "待评价" || o.status === "已完成") && o.worker === WRK.name).length;

  page("msg", {
    title: "消息", tab: true, deps: /./,
    render(p) {
      const k = p.k || "all", r = S.role;
      const notices = D.NOTICES.map(n => ({ id: n.id, kind: "notice", title: n.title, text: n.from, time: n.time, read: S.read[r].has(n.id), notice: true, top: n.top }));
      let list = S.msgs[r].concat(notices);
      const cnt = kind => list.filter(m => m.kind === kind && !m.read).length;
      if (k !== "all") list = list.filter(m => m.kind === k);
      list.sort((a, b) => (b.time > a.time ? 1 : -1));
      const ic = { notice: "notification-3-line", approve: "checkbox-multiple-line", alert: "alarm-warning-line" };
      const kname = { notice: "通知公告", approve: "审批结果", alert: "预警提醒" };
      return `<div class="mp-sticky">${seg([["all", "全部"], ["notice", "通知公告", cnt("notice")], ["approve", "审批结果", cnt("approve")], ["alert", "预警提醒", cnt("alert")]], k, "k")}</div>
        <div class="mp-msgs">${list.length ? list.map(m => `<button class="mp-msg ${m.read ? "" : "unread"}" data-act="open" data-v="${esc(m.id)}">
          <span class="mp-msg-ic ${m.kind}">${icon(ic[m.kind])}</span>
          <span class="mp-msg-main"><span class="mp-msg-hd"><b>${esc(kname[m.kind])}</b><time class="num">${esc(short(m.time))}</time></span>
          <span class="mp-msg-t">${m.top ? tag("置顶", "accent") + " " : ""}${esc(m.title)}</span><span class="mp-msg-s">${esc(m.text)}</span></span></button>`).join("") : empty("暂无消息")}</div>
        ${list.some(m => !m.read) ? `<div class="mp-center"><button class="mp-link" data-act="readAll">全部标为已读</button></div>` : ""}`;
    },
    acts: {
      k(el) { cur().params.k = el.dataset.v; refresh(); },
      open(el) {
        const id = el.dataset.v, r = S.role;
        if (D.NOTICES.some(n => n.id === id)) { S.read[r].add(id); renderChrome(); return go("notice", { id }); }
        const m = S.msgs[r].find(x => x.id === id); if (!m) return;
        m.read = true; renderChrome();
        if (m.go && PAGES[m.go]) go(m.go, m.p); else refresh();
      },
      readAll() { const r = S.role; S.msgs[r].forEach(m => { m.read = true; }); D.NOTICES.forEach(n => S.read[r].add(n.id)); refresh(); renderChrome(); }
    }
  });
  page("notice", {
    title: "通知详情",
    render(p) {
      const n = D.NOTICES.find(x => x.id === p.id) || D.NOTICES[0];
      const cmsArt = D.PORTAL && D.PORTAL.articles && D.PORTAL.articles.find(a => a.title === n.title);
      const rawBody = NOTICE_BODY[n.id] || (n.body ? (Array.isArray(n.body) ? n.body : String(n.body).split(/\n+/)) : null) || (cmsArt && (cmsArt.body || cmsArt.sum) ? String(cmsArt.body || cmsArt.sum).split(/\n+/) : null) || ["详见通知正文及附件。"];
      const body = rawBody.filter(Boolean);
      return `<article class="mp-article"><h3>${esc(n.title)}</h3><div class="mp-article-meta">${tag(n.from, "brand")}<time class="num">${esc(n.time)}</time></div>
        ${body.map(t => `<p>${esc(t)}</p>`).join("")}<p class="mp-article-sign">${esc(n.from)}<br>${esc((n.time || "").slice(0, 10))}</p></article>
        <div class="mp-pad"><div class="mp-read">${icon("eye-line")}已读 · 阅读回执已同步至发布部门</div></div>`;
    }
  });
  function meData() {
    const r = S.role;
    if (r === "student") return [[money(S.card.balance), "一卡通余额"], [moralScore(), "德育分"], [myLeaves().length, "请假记录"], [S.bookings.length, "实训预约"]];
    if (r === "teacher") return [[14, "本周课时"], [pendingTeacher().length, "待审批假条", pendingTeacher().length ? "accent" : ""], [D.MORAL_RECORDS.filter(x => x.by === "班主任 " + HT.name).length, "德育录入"]];
    if (r === "parent") return [[1, "绑定孩子"], [S.bills.filter(b => !b.paid).length, "待缴费用"], [pendingParent().length + pendingParentAgree().length, "待确认事项", (pendingParent().length + pendingParentAgree().length) ? "accent" : ""]];
    if (r === "worker") return [[workerTodo().length, "待接单", workerTodo().length ? "accent" : ""], [workerDoing().length, "维修中"], [workerMonthDone(), "本月完工"]];
    return [[M_INTERNS.length, "带教人数"], [diaryTodo().length, "待评周记"], [Object.keys(S.assess).length, "本月已考评"]];
  }
  page("me", {
    title: "我的", tab: true,
    render() {
      const R = ROLES[S.role];
      const info = { student: `${STU.dept} · ${STU.cls}<br>学号 ${STU.no}`, teacher: `${HT.dept} · 工号 ${HT.no}<br>${postLabels().join(" · ")}`, parent: `${PAR.rel} · ${PAR.phone}<br>已绑定：${STU.name}（${STU.cls}）`, mentor: `${MEN.company}<br>${MEN.phone}`, worker: `${WRK.dept} · 工号 ${WRK.no}<br>${WRK.trade}` }[S.role];
      return `<div class="mp-me-hd">${avatar(R.who, "lg")}<div><b>${esc(R.who)}</b><span>${info}</span></div></div>
        <div class="mp-card">${stats(meData())}</div>
        ${cells([
          { icon: "account-box-line", t: "个人信息", go: "me-info" },
          { icon: "shield-user-line", t: "账号与安全", s: "统一身份认证 · 微信已绑定", go: "me-account" },
          { icon: "notification-badge-line", t: "消息设置", go: "me-notify" },
          { icon: "information-line", t: "关于", r: "v1.0.0", go: "me-about" }
        ])}
        <div class="mp-pad"><button class="mp-btn ghost danger lg block" data-act="out">退出登录</button></div>`;
    },
    acts: { out() { dialog({ title: "退出登录", text: "退出后需重新授权登录。", okText: "退出", danger: true, onOk: logout }); } }
  });
  page("me-info", {
    title: "个人信息",
    render() {
      const rows = {
        student: [["姓名", STU.name], ["学号", STU.no], ["专业部", STU.dept], ["班级", STU.cls], ["宿舍", `${STU.dorm} ${STU.bed}`], ["手机号", STU.phone], ["班主任", HT.name], ["监护人", `${PAR.rel} ${PAR.fullName.slice(0, 1)}**`]],
        teacher: [["姓名", HT.name], ["工号", HT.no], ["部门", HT.dept], ["岗位", postLabels().join("、")], ["手机号", HT.phone]],
        parent: [["姓名", PAR.name], ["关系", PAR.rel], ["手机号", PAR.phone], ["绑定学生", `${STU.name} · ${STU.cls}`]],
        mentor: [["姓名", MEN.name], ["单位", MEN.company], ["手机号", MEN.phone], ["带教人数", M_INTERNS.length + " 人"]],
        worker: [["姓名", WRK.name], ["工号", WRK.no], ["班组", WRK.dept], ["负责工种", WRK.trade], ["手机号", WRK.phone]]
      }[S.role];
      return `<div class="mp-card">${kv(rows.map(([k, v]) => [k, esc(v)]))}</div><div class="mp-note">${icon("information-line")}信息来自学校主数据（学籍 / 人事系统），如有错误请联系${S.role === "mentor" ? "学校指导老师" : S.role === "worker" ? "总务科" : "班主任或学生科"}更正。</div>`;
    }
  });
  page("me-account", {
    title: "账号与安全",
    render() {
      const R = ROLES[S.role];
      return cells([{ t: "统一身份认证账号", r: esc(R.acct) }, { t: "微信", r: "已绑定" }, { t: "手机号", r: esc(R.phone) }, { t: "修改密码", act: "pwd" }, { t: "登录设备管理", r: "1 台", act: "dev" }]) +
        `<div class="mp-note">${icon("shield-check-line")}账号与学校 OA、PC 管理端互通，修改密码后三端同步生效。</div>`;
    },
    acts: { pwd() { dialog({ title: "修改密码", text: "将跳转统一身份认证中心修改密码。", okText: "前往", onOk: () => toast("已发送验证码") }); }, dev() { toast("当前仅本机登录", "text"); } }
  });
  page("me-notify", {
    title: "消息设置",
    render() {
      const items = { student: ["通知公告", "审批结果", "报修进度", "课程提醒", "双选录用"], teacher: ["通知公告", "假条审批", "报修进度", "实习预警", "调停课结果"], parent: ["通知公告", "假条确认", "三方协议签字", "出入校提醒", "缴费提醒"], mentor: ["通知公告", "周记提交", "考勤异常", "协议签署"], worker: ["通知公告", "新派工单", "超时提醒", "完工评价"] }[S.role];
      S.notify = S.notify || {};
      return `<div class="mp-cells">${items.map(t => `<div class="mp-cell"><span class="mp-cell-main"><span class="mp-cell-t">${t}</span></span><button class="switch ${S.notify[t] === false ? "" : "on"}" data-act="sw" data-v="${t}"></button></div>`).join("")}</div>
        <div class="mp-note">${icon("information-line")}订阅消息通过微信服务通知推送。</div>`;
    },
    acts: { sw(el) { S.notify[el.dataset.v] = S.notify[el.dataset.v] === false; refresh(); } }
  });
  page("me-about", {
    title: "关于",
    render: () => `<div class="mp-about">${emblem(56, false)}<b>${esc(SC.shortName)}智慧校园</b><span>版本 v1.0.0</span></div>${cells([{ t: "用户服务协议", act: "doc" }, { t: "个人信息保护指引", act: "doc" }, { t: "运营单位", r: esc(SC.name) }])}`,
    acts: { doc() { toast("已打开", "text"); } }
  });

  // =========================================================
  //  电子假条（四端共用详情）
  // =========================================================
  const myLeaves = () => D.LEAVES.filter(l => l.no === STU.no).sort((a, b) => (b.createdAt > a.createdAt ? 1 : -1));
  const pendingParent = () => myLeaves().filter(l => !l.cancelled && l.parent === "pending");
  const classLeaves = () => D.LEAVES.filter(l => l.cls === STU.cls && !l.cancelled);
  const pendingTeacher = () => classLeaves().filter(l => l.parent === "confirmed" && l.teacher === "pending");
  function leaveSteps(l) {
    const st = (v, okv) => v === okv ? "done" : v === "rejected" ? "err" : v === "pending" ? "cur" : "";
    const list = [{ label: "学生提交", meta: `${esc(l.name)} · ${esc(short(l.createdAt))}`, state: "done" }];
    list.push({ label: "家长确认", meta: l.parent === "confirmed" ? `已确认 · ${esc(short(l.parentAt))}` : l.parent === "rejected" ? "家长未同意" : "等待家长确认", state: l.cancelled ? "" : st(l.parent, "confirmed") });
    list.push({ label: "班主任审批", meta: l.teacher === "approved" ? `${HT.name} 已批准 · ${esc(short(l.teacherAt))}` : l.teacher === "rejected" ? "已驳回" : l.parent === "confirmed" ? "等待班主任审批" : "", state: l.cancelled || l.parent !== "confirmed" ? "" : st(l.teacher, "approved") });
    if (l.office !== "none") list.push({ label: "学生科审批", meta: l.office === "approved" ? "已批准" : "超过 3 天，需学生科审批", state: l.teacher === "approved" ? st(l.office, "approved") : "" });
    const passed = l.teacher === "approved" && (l.office === "none" || l.office === "approved");
    list.push({ label: "门禁放行", meta: l.gate === "out" || l.gate === "back" ? `已出校 · ${esc(short(l.gateAt || ""))}` : passed ? "已同步智威门禁，刷脸或出示放行码出校" : "审批通过后自动同步门禁", state: passed ? (l.gate === "none" ? "cur" : "done") : "" });
    list.push({ label: "返校销假", meta: l.gate === "back" ? "已返校，自动销假" : `应于 ${esc(short(l.end))} 前返校`, state: l.gate === "back" ? "done" : l.gate === "out" ? "cur" : "" });
    return list;
  }
  page("leave-detail", {
    title: "假条详情", deps: /^leave:/,
    render(p) {
      const l = D.findLeave(p.id);
      if (!l) return empty("假条不存在");
      const [s, tone] = leaveState(l);
      const passed = !l.cancelled && l.teacher === "approved" && (l.office === "none" || l.office === "approved");
      const pass = passed && l.gate !== "back" && S.role !== "teacher" ? `<div class="mp-card mp-pass"><div class="mp-pass-hd">${icon("door-open-line")}<b>电子放行凭证</b>${tag(l.gate === "out" ? "已出校" : "有效", l.gate === "out" ? "brand" : "ok")}</div>
          ${qr(l.id.split("").reduce((a, c) => a + c.charCodeAt(0), 7), 132)}<p>${esc(l.name)} · ${esc(l.cls)}<br><span class="num">${esc(short(l.start))} 至 ${esc(short(l.end))}</span></p><div class="mp-pass-ft">已同步智威门禁 · 南门 / 北门闸机</div></div>` : "";
      return `<div class="mp-card mp-leave-hd"><div class="row between"><b>${esc(l.type)}</b>${tag(s, tone)}</div>
          <div class="mp-leave-time num">${esc(short(l.start))} <span>至</span> ${esc(short(l.end))}</div>
          ${kv([["请假人", `${esc(l.name)} · ${esc(l.cls)}`], ["时长", l.days + " 天"], ["事由", esc(l.reason)], ["离校方式", esc(l.way || "家长接送")], ["假条编号", `<span class="num">${esc(l.id)}</span>`]])}</div>
        ${pass}
        ${sec("审批进度", `<div class="mp-card">${vsteps(leaveSteps(l))}</div>`)}`;
    },
    foot(p) {
      const l = D.findLeave(p.id); if (!l || l.cancelled) return "";
      if (S.role === "parent" && l.parent === "pending") return `<div class="mp-foot2">${btn("不同意", "pReject", "ghost danger")}${btn("确认请假", "pOk")}</div>`;
      if (S.role === "teacher" && S.posts.head && l.parent === "confirmed" && l.teacher === "pending") return `<div class="mp-foot2">${btn("驳回", "tReject", "ghost danger")}${btn("批准", "tOk")}</div>`;
      if (S.role === "teacher" && l.parent === "pending") return `<div class="mp-foot-tip">${icon("time-line")}等待家长确认后可审批</div>`;
      if (S.role === "student" && l.parent === "pending") return `<div class="mp-foot2">${btn("撤回申请", "cancel", "ghost")}</div>`;
      return "";
    },
    acts: {
      pOk(el, p) {
        const l = D.findLeave(p.id);
        dialog({ title: "确认请假", text: `确认同意 ${esc(l.name)} ${esc(short(l.start))} 至 ${esc(short(l.end))} 离校？确认后将提交班主任审批。`, okText: "确认", onOk() {
          l.parent = "confirmed"; l.parentAt = now(); audit("家长确认假条", l.id);
          emit("leave:update", { leave: l }, "家长确认假条", `${l.id} · ${l.name}，流转至班主任审批`, [pcT("学工德育 / 电子假条", "xg/leave")]);
          toast("已确认"); refresh();
        } });
      },
      pReject(el, p) {
        const l = D.findLeave(p.id);
        dialog({ title: "不同意请假", text: "将通知孩子本次请假未获家长同意。", okText: "不同意", danger: true, onOk() {
          l.parent = "rejected"; l.parentAt = now(); audit("家长驳回假条", l.id);
          emit("leave:update", { leave: l }, "家长未同意假条", `${l.id} · ${l.name}`, [pcT("学工德育 / 电子假条", "xg/leave")]);
          toast("已处理"); refresh();
        } });
      },
      tOk(el, p) {
        const l = D.findLeave(p.id);
        dialog({ title: "批准请假", text: `${esc(l.name)} ${esc(l.type)} ${l.days} 天。${l.office !== "none" ? "超过 3 天，批准后转学生科审批。" : "批准后自动同步门禁放行。"}`, okText: "批准", onOk() {
          l.teacher = "approved"; l.teacherAt = now(); audit("班主任批准假条", l.id);
          const gate = l.office === "none";
          emit("leave:update", { leave: l }, "班主任批准假条", `${l.id} · ${l.name}${gate ? "，门禁已放行" : "，转学生科审批"}`, [pcT("学工德育 / 电子假条", "xg/leave"), gate ? sysT("智威门禁 · 放行名单") : pcT("学生科审批", "xg/leave"), ckT("安全预警 · 在外学生")]);
          toast("已批准"); refresh();
        } });
      },
      tReject(el, p) {
        const l = D.findLeave(p.id);
        sheet({ title: "驳回原因", body: `${chips("why", ["请假理由不充分", "时间与课程冲突", "请先电话沟通", "其他"], "请先电话沟通")}<textarea class="mp-input ta mt12" name="txt" placeholder="补充说明（选填）"></textarea><button class="mp-btn primary block mt16" data-ok>确认驳回</button>`,
          mount(m, ctx) { m.querySelector("[data-ok]").onclick = () => {
            l.teacher = "rejected"; l.teacherAt = now(); l.rejectReason = chipVal(m, "why"); audit("班主任驳回假条", l.id);
            ctx.close(); emit("leave:update", { leave: l }, "班主任驳回假条", `${l.id} · ${l.rejectReason}`, [pcT("学工德育 / 电子假条", "xg/leave")]); toast("已驳回"); refresh();
          }; } });
      },
      cancel(el, p) {
        const l = D.findLeave(p.id);
        dialog({ title: "撤回申请", text: "撤回后家长与班主任将不再处理该假条。", okText: "撤回", danger: true, onOk() {
          l.cancelled = true; audit("学生撤回假条", l.id);
          emit("leave:update", { leave: l }, "学生撤回假条", l.id, [pcT("学工德育 / 电子假条", "xg/leave")]); toast("已撤回"); refresh();
        } });
      }
    }
  });

  // =========================================================
  //  AI 校园助手
  // =========================================================
  const QA = [
    ["请假需要哪些审批", ["请假", "假条"], "电子假条流程：学生在小程序提交 → 家长确认 → 班主任审批；请假超过 3 天还需学生科审批。审批通过后自动同步门禁，出校时刷脸或出示放行码；返校刷闸后自动销假。"],
    ["宿舍几点熄灯", ["熄灯", "归寝", "宿舍"], "周日至周四 22:00 前归寝、22:30 熄灯；周五、周六 23:00 熄灯。无假条未按时归寝的，宿舍门禁会提醒班主任。"],
    ["一卡通丢了怎么办", ["一卡通", "校园卡", "挂失"], "在「一卡通」页面点「挂失」，卡片立即冻结，门禁仍可刷脸通行。补卡请带学生证到行政楼 1F 一卡通服务点办理。"],
    ["补考怎么安排", ["补考", "不及格", "重修"], "补考名单由教务科在下学期开学第 2 周公布，无需另行报名。成绩单中标注「补考」的课程，考试安排会推送到消息中心。"],
    ["实训室怎么预约", ["实训", "预约", "准入"], "先在「实训预约」完成实训室安全准入考试（5 题，答对 4 题通过），再选择实训室和时段提交；每班每周最多预约 4 个时段，由实训中心确认排期。"],
    ["奖学金申请条件", ["奖学金", "助学金"], "学校奖学金每学年评定一次，基本条件：德育量化分 85 分以上、无违纪处分、课程无不及格。国家助学金按家庭经济困难认定结果评定，具体以学生科通知为准。"]
  ];
  page("ai", {
    title: "AI 校园助手",
    render() {
      if (!S.chat.length) S.chat.push({ me: false, t: `你好，我是${SC.shortName} AI 校园助手，可以回答校规制度和办事流程类问题。` });
      return `<div class="mp-chat">${S.chat.map(m => `<div class="mp-bub ${m.me ? "me" : ""}">${m.me ? "" : `<span class="mp-bot">${icon("robot-2-line")}</span>`}<div>${esc(m.t)}${m.src ? `<small>依据：${esc(m.src)}</small>` : ""}</div></div>`).join("")}</div>
        <div class="mp-qa">${QA.map((q, i) => `<button class="mp-chip" data-act="ask" data-v="${i}">${esc(q[0])}</button>`).join("")}</div>`;
    },
    foot: () => `<div class="mp-chat-in"><input class="mp-input" name="q" placeholder="输入问题，如：怎么挂失校园卡"><button class="mp-btn primary" data-act="send">${icon("send-plane-line")}</button></div>`,
    after(body) { body.scrollTop = body.scrollHeight; },
    acts: {
      ask(el) { const q = QA[+el.dataset.v]; answer(q[0]); },
      send() { const inp = footEl.querySelector("[name=q]"); const t = inp.value.trim(); if (!t) return; answer(t); }
    }
  });
  function answer(q) {
    S.chat.push({ me: true, t: q });
    const hit = QA.find(x => x[0] === q || x[1].some(k => q.includes(k)));
    S.chat.push(hit ? { me: false, t: hit[2], src: "《学生手册（2026 版）》" } : { me: false, t: "这个问题暂时没有找到准确的制度依据，已记录。可到学生科（行政楼 2F）或联系班主任咨询。" });
    refresh();
  }

  // =========================================================
  //  学生端
  // =========================================================
  const moralScore = () => 96 + D.MORAL_RECORDS.filter(r => r.no === STU.no).reduce((s, r) => s + r.points, 0);
  const minutes = t => { const [h, m] = t.split(":").map(Number); return h * 60 + m; };
  const nowMin = () => { const d = clock(); return d.getHours() * 60 + d.getMinutes(); };
  const evalCourses = () => { const m = new Map(); STT.flat().forEach(c => { if (c && c.n !== "班会" && !m.has(c.n)) m.set(c.n, c); }); return [...m.values()].slice(0, 8); };

  const isStd = () => !!(window.App && App.isStandard && App.isStandard());
  const goUnifiedEnt = (path = "intern/post") => {
    if (window.PC) { App.go("pc"); PC.go(path); }
    UI.toast(isStd() ? "企业资料统一在 PC 管理端「实习就业」维护" : "企业资料已整合至统一 PC 后台维护（企业协同账号属预算外选配权限）", "info");
  };
  page("s-home", {
    title: "", brand: true, tab: true, fab: !(window.App && App.isStandard && App.isStandard()), deps: /^(leave|repair|moral|job|app|agreement|cms):/,
    render() {
      const STD = isStd();
      const t = nowMin();
      const today = STT[4].map((c, i) => ({ c, b: BLOCKS[i] }));
      const todos = [];
      const offers = myApps().filter(a => a.status === "已录用");
      if (offers.length) todos.push(["录用通知待确认", `${offers[0].company} · ${offers[0].jobTitle}`, "s-jobs", "briefcase-4-line", { k: "mine" }]);
      if (!S.internExamDone) todos.push(["实习中期在线测评", "12-12 截止 · 3 道精选模拟题", "s-intern-exam", "survey-line"]);
      if (!STD && !S.psychDone) todos.push(["心理健康普测", "12-10 截止 · 约 10 分钟", "s-psych", "mental-health-line"]);
      const ev = evalCourses().filter(c => !S.evalDone[c.n]).length;
      if (ev) todos.push(["教学评价", `本学期 ${ev} 门课程待评`, "s-eval", "survey-line"]);
      if (!STD && !S.examPassed) todos.push(["实训室安全准入", "预约实训室前需通过考试", "s-exam", "shield-check-line"]);
      const coreSvc = STD ? [
        ["请假", "file-list-3-line", "s-leave"], ["课表成绩", "calendar-schedule-line", "s-timetable"], ["一卡通查询", "bank-card-line", "s-card"], ["在线报修", "tools-line", "s-repair"],
        ["德育日常", "medal-line", "s-dorm"], ["实习管理", "briefcase-4-line", "s-intern", offers.length || ""], ["实习测评", "survey-line", "s-intern-exam", S.internExamDone ? "" : 1], ["校企通讯", "chat-3-line", "s-intern-im"]
      ] : [
        ["请假", "file-list-3-line", "s-leave"], ["课表成绩", "calendar-schedule-line", "s-timetable"], ["一卡通", "bank-card-line", "s-card"], ["报修", "tools-line", "s-repair"],
        ["宿舍德育", "hotel-bed-line", "s-dorm"], ["实习", "briefcase-4-line", "s-intern", offers.length || ""], ["实训预约", "settings-5-line", "s-lab"], ["随手拍", "camera-lens-line", "s-hazard"]
      ];
      return `<div class="mp-hero"></div>
        <div class="mp-idcard">
          ${avatar(STU.name, "lg")}<div class="grow"><b>${esc(STU.name)}</b><span>${esc(STU.cls)} · ${esc(STU.no)}</span></div>
          <button class="mp-idbtn" data-act="idcode">${icon("qr-code-line")}<span>身份码</span></button>
        </div>
        ${ticker()}
        ${sec("今日课表", `<div class="mp-today">${today.map(({ c, b }) => {
          const s = t > minutes(b[2]) ? "done" : t >= minutes(b[1]) ? "now" : "next";
          return `<div class="mp-today-i ${s}"><span class="num">${b[1]}</span><b class="ellipsis">${esc(c.n)}</b><small>${esc(c.r)}</small>${s === "now" ? tag("上课中", "brand") : s === "done" ? `<em>已结束</em>` : ""}</div>`;
        }).join("")}</div>`, `<span class="mp-sec-ex">${DATA.fmtDate(DATA.TODAY).slice(5)} 周五 · 第 ${SC.week} 周</span>`, "card")}
        ${sec("常用服务", grid(coreSvc), "", "card")}
        ${STD ? sec("学习成长", grid([["教学评价", "star-line", "s-eval"], ["电子简历", "file-text-line", "s-resume"]]), "", "card") : sec("学习成长", grid([["教学评价", "survey-line", "s-eval"], ["心理普测", "mental-health-line", "s-psych"], ["安全准入", "shield-check-line", "s-exam"], ["实习测评", "checkbox-multiple-line", "s-intern-exam"], ["校企通讯", "chat-3-line", "s-intern-im"], ["电子简历", "file-text-line", "s-resume"]]), "", "card")}
        ${sec("待办", todos.length ? cells(todos.map(x => ({ icon: x[3], t: esc(x[0]), s: esc(x[1]), go: x[2], p: x[4] }))) : empty("暂无待办", "checkbox-circle-line"), todos.length ? `<span class="mp-sec-ex">${todos.length} 项</span>` : "", "card")}
        <div class="mp-gap"></div>`;
    },
    acts: {
      idcode() {
        sheet({ title: "电子身份码", body: `<div class="mp-idcode">${avatar(STU.name, "lg")}<b>${esc(STU.name)}</b><span>${esc(STU.cls)} · ${esc(STU.no)}</span>${qr(20240103, 180)}<small>${hm()} 生成 · 每 60 秒刷新 · 可用于门禁、食堂、图书馆</small></div>` });
      }
    }
  });

  // ---------- 请假 ----------
  page("s-leave", {
    title: "请假", deps: /^leave:/,
    render() {
      const list = myLeaves();
      return `${list.length ? `<div class="mp-list">${list.map(l => { const [s, tone] = leaveState(l); return `<button class="mp-card mp-li" ${A("leave-detail", { id: l.id })}>
          <div class="row between"><b>${esc(l.type)}</b>${tag(s, tone)}</div>
          <div class="mp-li-s num">${esc(short(l.start))} 至 ${esc(short(l.end))} · ${l.days} 天</div><div class="mp-li-s">${esc(l.reason)}</div></button>`; }).join("")}</div>` : empty("暂无请假记录")}
        <div class="mp-note">${icon("information-line")}流程：家长确认 → 班主任审批（超过 3 天需学生科审批）→ 自动同步门禁</div>`;
    },
    foot: () => `<button class="mp-btn primary lg block" ${A("s-leave-new")}>${icon("add-line")}新建请假</button>`
  });
  const LDATES = ["2026-12-04", "2026-12-05", "2026-12-06", "2026-12-07", "2026-12-08", "2026-12-09", "2026-12-10", "2026-12-11"];
  const WD = d => "日一二三四五六"[new Date(d + "T00:00").getDay()];
  const LTIMES = ["08:00", "10:00", "12:00", "14:00", "16:00", "17:30", "18:00", "20:00", "21:30"];
  page("s-leave-new", {
    title: "新建请假",
    render() {
      const dOpts = LDATES.map(d => [d, `${d.slice(5)} 周${WD(d)}`]);
      return `<div class="mp-form card">
        ${field("请假类型", chips("type", ["事假", "病假", "公假", "周末留宿"], "事假"), true)}
        ${field("开始时间", `<div class="mp-dt">${sel("sd", dOpts, "2026-12-08")}${sel("st", LTIMES, "14:00")}</div>`, true)}
        ${field("结束时间", `<div class="mp-dt">${sel("ed", dOpts, "2026-12-08")}${sel("et", LTIMES, "20:00")}</div>`, true, `<span data-days>时长 0.5 天</span>`)}
        ${field("请假事由", `<textarea class="mp-input ta" name="reason" maxlength="100" placeholder="请填写请假事由"></textarea><div class="mp-quick">${["家中有事需回家", "陪同家人就医", "办理身份证", "感冒发烧就医"].map(t => `<button type="button" data-act="quick" data-v="${t}">${t}</button>`).join("")}</div>`, true)}
        ${field("离校方式", chips("way", ["家长接送", "自行离校"], "家长接送"), true)}
        ${field("紧急联系人", `<div class="mp-ro">${esc(PAR.rel)} · ${esc(PAR.phone)}</div>`)}
      </div>
      <div class="mp-note">${icon("information-line")}提交后将推送给家长确认，再由班主任 ${esc(HT.name)} 审批。</div>`;
    },
    after(body) {
      const upd = () => { const d = calcDays(body); const el = body.querySelector("[data-days]"); if (el) el.textContent = d > 0 ? `时长 ${d} 天${d > 3 ? " · 需学生科审批" : ""}` : "结束时间需晚于开始时间"; };
      body.querySelectorAll("select").forEach(s => s.addEventListener("change", upd)); upd();
    },
    foot: () => `<button class="mp-btn primary lg block" data-act="submit">提交申请</button>`,
    acts: {
      quick(el, p, body) { body.querySelector("[name=reason]").value = el.dataset.v; },
      submit(el, p, body) {
        const days = calcDays(body), reason = val(body, "reason");
        if (days <= 0) return toast("结束时间需晚于开始时间", "warn");
        if (!reason) return toast("请填写请假事由", "warn");
        const l = { id: "QJ20261204" + pad(5 + seq()), no: STU.no, name: STU.name, cls: STU.cls, dept: STU.dept, type: chipVal(body, "type"), reason, way: chipVal(body, "way"),
          start: `${val(body, "sd")} ${val(body, "st")}`, end: `${val(body, "ed")} ${val(body, "et")}`, days, parent: "pending", teacher: "pending", office: days > 3 ? "pending" : "none", gate: "none", createdAt: now() };
        D.LEAVES.unshift(l); audit("提交电子假条", l.id);
        emit("leave:update", { leave: l }, "学生提交假条", `${l.id} · ${l.name} ${l.type} ${l.days} 天，已推送家长确认`, [pcT("学工德育 / 电子假条", "xg/leave"), ckT("安全预警 · 请假")]);
        toast("已提交"); S.stack.pop(); go("leave-detail", { id: l.id });
      }
    }
  });
  function calcDays(body) {
    const s = new Date(`${val(body, "sd")}T${val(body, "st")}`), e = new Date(`${val(body, "ed")}T${val(body, "et")}`);
    const h = (e - s) / 36e5; if (h <= 0) return 0;
    return Math.max(0.5, Math.ceil(h / 12) / 2);
  }

  // ---------- 课表 / 成绩 ----------
  function weekGrid(tt, week, isTeacher) {
    const mon = new Date(2026, 10, 30 + (week - SC.week) * 7);
    const days = [0, 1, 2, 3, 4].map(i => { const d = new Date(mon); d.setDate(d.getDate() + i); return d; });
    const today = DATA.fmtDate(DATA.TODAY);
    return `<div class="mp-week">
      <div class="mp-week-h"><span></span>${days.map((d, i) => `<span class="${DATA.fmtDate(d) === today ? "on" : ""}">周${"一二三四五"[i]}<small class="num">${pad(d.getMonth() + 1)}-${pad(d.getDate())}</small></span>`).join("")}</div>
      ${BLOCKS.map((b, bi) => `<div class="mp-week-r"><span class="mp-week-t"><b>${b[0]}</b><small class="num">${b[1]}</small></span>${tt.map((day, di) => { const c = day[bi]; return c ? `<button class="mp-crs ${isTeacher && c.n === "教研活动" ? "alt" : ""}" data-act="crs" data-v="${di}-${bi}"><b>${esc(c.n)}</b><small>${esc(isTeacher ? c.t : c.r)}</small></button>` : `<span class="mp-crs none"></span>`; }).join("")}</div>`).join("")}
    </div>`;
  }
  function crsSheet(tt, v, isTeacher) {
    const [di, bi] = v.split("-").map(Number), c = tt[di][bi], b = BLOCKS[bi];
    sheet({ title: c.n, body: kv([["时间", `周${"一二三四五"[di]} ${b[0]}（${b[1]}–${b[2]}）`], [isTeacher ? "班级" : "教师", esc(c.t)], ["地点", esc(c.r)], ["周次", `第 1–18 周`]]) });
  }
  page("s-timetable", {
    title: "课表成绩",
    render(p) {
      const k = p.k || "tt";
      const head = `<div class="mp-sticky">${seg([["tt", "课表"], ["grade", "成绩单"]], k, "k")}</div>`;
      if (k === "tt") return head + `<div class="mp-weeksw"><button data-act="wk" data-v="-1">${icon("arrow-left-s-line")}</button><b>第 ${S.ttWeek} 周</b>${S.ttWeek === SC.week ? tag("本周", "brand") : ""}<button data-act="wk" data-v="1">${icon("arrow-right-s-line")}</button></div>
        <div class="mp-card flush">${weekGrid(STT, S.ttWeek)}</div><div class="mp-note">${icon("information-line")}课表来自教务系统，调停课后自动更新。</div>`;
      const terms = Object.keys(GRADES);
      const term = S.gradeTerm, rows = GRADES[term];
      const credits = rows.reduce((s, r) => s + r[1], 0);
      const avg = rows.reduce((s, r) => s + r[2] * r[1], 0) / credits;
      return head + `<div class="mp-pad0">${seg([["cur", "本学期"], ...terms.map(t => [t, t.replace("2025–2026 学年", "25–26 ")])], term, "term", "sm")}</div>` +
        (term === "cur" ? `<div class="mp-card">${empty("本学期期末成绩将于 2027-01 发布", "time-line")}</div>` :
        `<div class="mp-card">${stats([[avg.toFixed(1), "加权平均分"], [credits, "已修学分"], [rows.filter(r => r[2] < 60).length, "补考门数", rows.some(r => r[2] < 60) ? "accent" : ""]])}</div>
        <div class="mp-card flush"><table class="mp-tbl"><thead><tr><th>课程</th><th>学分</th><th>总评</th></tr></thead><tbody>${rows.map(r => `<tr><td>${esc(r[0])}${r[3] ? " " + tag("补考 " + r[3], "warn") : ""}</td><td class="num">${r[1]}</td><td class="num ${r[2] < 60 ? "bad" : ""}">${r[2]}</td></tr>`).join("")}</tbody></table></div>`);
    },
    acts: {
      k(el) { cur().params.k = el.dataset.v; refresh(); },
      wk(el) { S.ttWeek = Math.min(20, Math.max(1, S.ttWeek + +el.dataset.v)); refresh(); },
      term(el) { S.gradeTerm = el.dataset.v; refresh(); },
      crs(el) { crsSheet(STT, el.dataset.v); }
    }
  });

  // ---------- 一卡通 ----------
  page("s-card", { title: "一卡通", render: cardRender, acts: cardActs() });
  function cardRender(p) {
    const k = (p && p.k) || "all";
    const list = S.card.flows.filter(f => k === "all" || f.kind === k);
    const month = S.card.flows.filter(f => f.kind === "out").reduce((s, f) => s + f.amt, 0);
    return `<div class="mp-bcard ${S.card.lost ? "lost" : ""}"><div class="row between"><span class="row">${emblem(22)}<b>${esc(SC.name)} 校园卡</b></span>${S.card.lost ? `<span class="mp-bcard-st">已挂失</span>` : `<span class="mp-bcard-st ok">正常</span>`}</div>
        <div class="mp-bcard-bal"><small>余额（元）</small><b class="num">${money(S.card.balance)}</b></div>
        <div class="row between mp-bcard-ft"><span class="num">${esc(S.card.no)}</span><span>${esc(STU.name)}</span></div></div>
      <div class="mp-actrow">
        <button data-act="recharge">${icon("add-circle-line")}<span>充值</span></button>
        <button data-act="lost">${icon(S.card.lost ? "lock-unlock-line" : "lock-line")}<span>${S.card.lost ? "解除挂失" : "挂失"}</span></button>
        <button data-act="gate">${icon("door-open-line")}<span>门禁记录</span></button>
      </div>
      ${sec("交易流水", `<div class="mp-pad0">${seg([["all", "全部"], ["out", "消费"], ["in", "充值"]], k, "fk", "sm")}</div>
        <div class="mp-flows">${list.map(f => `<div class="mp-flow"><span class="mp-flow-ic ${f.kind}">${icon(f.kind === "in" ? "wallet-3-line" : /食堂/.test(f.t) ? "restaurant-line" : /超市/.test(f.t) ? "store-2-line" : "water-flash-line")}</span><span class="grow"><b>${esc(f.t)}</b><small class="num">${esc(f.time)}</small></span><b class="num ${f.kind === "in" ? "in" : ""}">${f.amt > 0 ? "+" : ""}${money(f.amt)}</b></div>`).join("")}</div>`,
        `<span class="mp-sec-ex">近 5 日消费 ¥${money(-month)}</span>`, "card")}`;
  }
  function doRecharge(who) {
    sheet({
      title: "校园卡充值",
      body: `<div class="mp-form">${field("充值金额", chips("amt", ["50", "100", "200", "300"], "100"))}</div><p class="mp-sheet-tip">充值实时到账，可在食堂、超市、热水、洗衣房使用。</p><button class="mp-btn primary block mt12" data-ok>下一步</button>`,
      mount(m, ctx) {
        m.querySelector("[data-ok]").onclick = () => {
          const amt = +chipVal(m, "amt"); ctx.close();
          wxPay(amt, `校园卡充值 · ${STU.name}`, () => {
            S.card.balance += amt; S.card.flows.unshift({ t: who === "parent" ? "家长代充值" : "微信充值", amt, time: now(), kind: "in" });
            audit("校园卡充值", S.card.no, "金额 " + amt + " 元");
            emit("card:recharge", { no: S.card.no, amount: amt, by: who }, "校园卡充值", `${STU.name} +¥${money(amt)}，余额 ¥${money(S.card.balance)}`, [sysT("智威一卡通 · 实时到账"), pcT("收费管理 / 缴费明细", "fee/detail")]);
            refresh();
          });
        };
      }
    });
  }
  function cardActs() {
    return {
      fk(el) { cur().params.k = el.dataset.v; refresh(); },
      recharge() { doRecharge("student"); },
      lost() {
        const lost = S.card.lost;
        dialog({ title: lost ? "解除挂失" : "挂失校园卡", text: lost ? "解除后卡片恢复消费功能。" : "挂失后卡片立即冻结，消费与刷卡门禁失效；人脸通行不受影响。", okText: lost ? "解除挂失" : "确认挂失", danger: !lost, onOk() {
          S.card.lost = !lost; audit(lost ? "校园卡解挂" : "校园卡挂失", S.card.no);
          emit("card:lost", { no: S.card.no, lost: S.card.lost }, lost ? "校园卡解除挂失" : "校园卡挂失", `${STU.name} · ${S.card.no}`, [sysT("智威一卡通 · 卡状态"), sysT("门禁 · 卡权限" + (lost ? "恢复" : "冻结"))]);
          toast(lost ? "已解除挂失" : "已挂失"); refresh();
        } });
      },
      gate() {
        const recs = [["12-04 14:10", "南门闸机", "出校 · 请假"], ["12-04 07:12", "南门闸机", "入校"], ["12-03 21:48", "5栋宿舍门禁", "归寝"], ["12-03 07:08", "5栋宿舍门禁", "出寝"], ["12-02 21:52", "5栋宿舍门禁", "归寝"]];
        sheet({ title: "门禁记录", body: cells(recs.map(r => ({ icon: "door-open-line", t: esc(r[2]), s: esc(r[1]), r: `<span class="num">${r[0]}</span>` }))) });
      }
    };
  }

  // ---------- 报修 ----------
  function rateOrderSheet(o) {
    let stars = 5;
    sheet({
      title: "报修评价 · " + o.id,
      body: `<div class="mp-li-s">${esc(o.place)} · ${esc(o.desc)}</div>
        <div class="mp-rate mt8"><span>满意度评分</span><div data-stars>${[1, 2, 3, 4, 5].map(i => `<button type="button" data-st="${i}" class="on">${icon("star-fill")}</button>`).join("")}</div></div>
        <div class="mp-form"><textarea class="mp-input ta" name="cmt" placeholder="选填，如：响应迅速，已修好"></textarea></div>
        <button class="mp-btn primary block mt12" data-ok>提交评价</button>`,
      mount(m, ctx) {
        const box = m.querySelector("[data-stars]");
        const draw = () => { box.querySelectorAll("button").forEach(b => { const n = +b.dataset.st; b.classList.toggle("on", n <= stars); b.innerHTML = icon(n <= stars ? "star-fill" : "star-line"); }); };
        box.addEventListener("click", e => { const b = e.target.closest("button"); if (!b) return; stars = +b.dataset.st; draw(); });
        m.querySelector("[data-ok]").onclick = () => {
          o.status = "已完成"; o.score = stars; o.comment = val(m, "cmt"); o.rateAt = now();
          if (Array.isArray(o.logs)) o.logs.push({ time: now(), text: `报修人评价 ${stars} 星${o.comment ? "：" + o.comment : ""}`, tone: stars <= 3 ? "warn" : "ok" });
          audit("报修满意度评价", `${o.id} ${stars} 星`);
          ctx.close();
          emit("repair:update", { order: o }, "报修满意度评价", `${o.id} · ${stars} 星${stars <= 3 ? "（触发总务科回访）" : ""}`, [pcT("后勤服务 / 报修工单", "svc/repair"), pcT("满意度统计", "svc/satisfaction")]);
          toast("感谢评价"); refresh();
        };
      }
    });
  }
  page("s-repair", {
    title: "报修", deps: /^repair:/,
    render() {
      const f = S.repairForm || (S.repairForm = { place: "学生宿舍 5栋402", cat: "宿舍设施", desc: "", photo: false, scanned: "" });
      const mine = D.REPAIRS.filter(o => o.reporter === STU.name).concat(S.myRepairs);
      const stTone = { 待派单: "warn", 待接单: "warn", 维修中: "brand", 待评价: "accent", 已完成: "ok" };
      return `<button class="mp-scan" data-act="scan">${icon("qr-scan-2-line")}<span><b>扫码报修</b><small>扫描教室、实训设备、宿舍上的报修二维码，自动带出位置</small></span></button>
        <div class="mp-form card mt12">
          ${f.scanned ? `<div class="mp-scanned">${icon("checkbox-circle-line")}已识别：${esc(f.scanned)}</div>` : ""}
          ${field("报修位置", `<input class="mp-input" name="place" value="${esc(f.place)}">`, true)}
          ${field("报修类别", sel("cat", D.REPAIR_CATS, f.cat), true)}
          ${field("问题描述", `<textarea class="mp-input ta" name="desc" placeholder="请描述故障现象">${esc(f.desc)}</textarea>`, true)}
          ${field("现场照片", `<div class="mp-photos"><button class="mp-photo ${f.photo ? "has" : ""}" data-act="photo">${f.photo ? `${icon("image-line")}<small>IMG_1204</small>` : icon("camera-line")}</button></div>`)}
          ${field("上门时间", chips("when", ["尽快", "今天 18:00 后", "明天上午"], "尽快"))}
        </div>
        ${sec("我的报修", mine.length ? `<div class="mp-list">${mine.map(o => `<div class="mp-card mp-li"><div class="row between"><b>${esc(o.cat)}</b>${tag(o.status, stTone[o.status] || "")}</div><div class="mp-li-s">${esc(o.place)} · ${esc(o.desc)}</div><div class="mp-li-s num">${esc(o.id)} · ${esc(short(o.time))}${o.worker ? " · 维修：" + esc(o.worker) : ""}${o.score ? " · " + o.score + " 星" : ""}</div>${o.status === "待评价" ? `<div class="mp-li-op">${btn("满意度评价", "rate", "primary sm", `data-v="${esc(o.id)}"`)}</div>` : ""}</div>`).join("")}</div>` : empty("暂无报修"))}`;
    },
    foot: () => `<button class="mp-btn primary lg block" data-act="submit">提交报修</button>`,
    acts: {
      scan(el, p, body) {
        keepRepair(body); toast("识别中", "loading");
        setTimeout(() => { Object.assign(S.repairForm, { place: "实训中心 E204 · 工位 07", cat: "实训中心设备维护", scanned: "E204-07 工业机器人示教器" }); refresh(); toast("已识别设备"); }, 700);
      },
      photo(el, p, body) { keepRepair(body); S.repairForm.photo = true; refresh(); },
      rate(el) { const o = D.REPAIRS.find(x => x.id === el.dataset.v); if (o) rateOrderSheet(o); },
      submit(el, p, body) {
        keepRepair(body); const f = S.repairForm;
        if (!f.place || !f.desc) return toast("请填写位置和问题描述", "warn");
        const order = { id: "BX" + (2026120500 + seq()), place: f.place, cat: f.cat, desc: f.desc, reporter: STU.name, phone: STU.phone, worker: "", status: "待派单", time: now(), overtime: false, score: null, source: "小程序扫码", area: inferArea(f.place), trade: inferTrade(f.cat), limit: /实训/.test(f.cat) ? 3 : 12, priority: /实训|消防/.test(f.cat) ? "紧急" : "普通", when: chipVal(body, "when"), logs: [{ time: now(), text: `${STU.name} 通过小程序提交报修：${f.desc}` }] };
        D.REPAIRS.unshift(order); audit("提交报修工单", order.id);
        msg("worker", "approve", "新报修工单待接单", `${order.place} · ${order.cat} · ${order.desc}`, "w-order", { id: order.id });
        emit("repair:update", { order }, "新报修工单", `${order.id} · ${order.place} · ${order.desc}`, [pcT("后勤服务 / 报修工单", "svc/repair"), ckT("后勤 · 工单时效"), sysT("维修工端 · 待接单")]);
        S.repairForm = null; toast("已提交"); refresh(); bodyEl.scrollTop = 9999;
      }
    }
  });
  function keepRepair(body) { Object.assign(S.repairForm, { place: val(body, "place"), cat: val(body, "cat"), desc: val(body, "desc") }); }

  // ---------- 宿舍德育 ----------
  page("s-dorm", {
    title: "德育日常", deps: /^moral:/,
    render(p) {
      const STD = isStd();
      const k = STD ? "moral" : (p.k || "dorm");
      const head = STD ? "" : `<div class="mp-sticky">${seg([["dorm", "宿舍"], ["moral", "德育"]], k, "k")}</div>`;
      if (k === "dorm") {
        const mates = CLS_STU.filter(s => s.dorm === "5栋402");
        const ins = S.inspects["5栋402"];
        const back = [["12-03 周四", "21:48"], ["12-02 周三", "21:52"], ["12-01 周二", "21:40"], ["11-30 周一", "21:55"], ["11-29 周日", "20:36"]];
        return head + `<div class="mp-card">${kv([["宿舍", `${esc(STU.dorm)} · ${esc(STU.bed)}`], ["宿管", "5栋 值班室 · 叶*"], ["今晚状态", myLeaves().some(l => l.gate === "out") ? tag("请假离校", "brand") : tag("待归寝", "")]])}</div>
          ${sec("本周查寝", `<div class="mp-card">${stats([[ins ? ins.total : 92, "本周得分"], [ins ? ins.date : "12-02", "检查日期"], ["3 / 108", "楼栋排名"]])}${ins && ins.issues.length ? `<div class="mp-li-s">问题：${esc(ins.issues.join("、"))}</div>` : ""}</div>`)}
          ${sec("室友", cells(mates.map(s => ({ ava: s.name, t: esc(s.name) + (s.no === STU.no ? " " + tag("我", "brand") : ""), s: esc(s.no) }))))}
          ${sec("归寝记录", cells(back.map(b => ({ icon: "moon-line", t: b[0], r: `<span class="num">${b[1]}</span> ${tag("按时", "ok")}` }))))}`;
      }
      const recs = D.MORAL_RECORDS.filter(r => r.no === STU.no).map(r => ({ item: r.item, points: r.points, by: r.by, time: r.time, cat: r.cat })).concat(MY_MORAL);
      return head + `<div class="mp-card mp-moral"><div><small>本学期德育量化分</small><b class="num">${moralScore()}</b></div><div>${stats([["5 / 46", "班级排名"], [recs.filter(r => r.points > 0).length, "加分次数"], [recs.filter(r => r.points < 0).length, "扣分次数"]])}</div></div>
        ${sec("加扣分记录", cells(recs.map(r => ({ t: esc(r.item), s: `${esc(r.by)} · <span class="num">${esc(short(r.time))}</span>`, r: `<b class="num ${r.points > 0 ? "plus" : "minus"}">${r.points > 0 ? "+" : ""}${r.points}</b>` }))))}
        <div class="mp-note">${icon("information-line")}对扣分有异议，可在 3 个工作日内向班主任申诉。</div>`;
    },
    acts: { k(el) { cur().params.k = el.dataset.v; refresh(); } }
  });

  // ---------- 实习 & 岗位双选 ----------
  const agreeTone = s => s === "已生效" ? "ok" : s === "待家长确认" ? "accent" : s === "待企业盖章" ? "warn" : "brand";
  page("s-intern", {
    title: "实习", deps: /^(risk|job|app|agreement):/,
    render() {
      const fx = myDiary();
      const c = S.clock;
      const onlineCnt = D.JOBS.filter(j => j.status === "已上架").length;
      const offers = myApps().filter(a => a.status === "已录用");
      const myAg = childAgrees()[0];
      return `<div class="mp-card mp-intern-hd"><div class="row between"><b>${esc(MEN.company)}</b>${tag("在岗", "ok")}</div>
          ${kv([["岗位", "加工中心操作员（跟岗）"], ["企业导师", `${esc(MEN.name)} · ${esc(MEN.phone)}`], ["指导老师", esc(HT.name)], ["实习期", "2026-09-01 至 2027-06-30"]])}</div>
        ${sec("求职与互动", cells([
          { icon: "briefcase-4-line", t: "岗位双选", s: `${onlineCnt} 个校企上架岗位 · 一键投递电子简历`, r: offers.length ? tag(`${offers.length} 个录用待确认`, "accent") : tag("去双选", "brand"), go: "s-jobs" },
          myAg ? { icon: "contract-line", t: "我的三方协议", s: `${esc(myAg.company)} · ${esc(myAg.jobTitle)}`, r: tag(myAg.status, agreeTone(myAg.status)), go: "s-jobs", p: { k: "mine" } } : null,
          { icon: "survey-line", t: "实习在线测评", s: S.internExamDone ? `已完成 · 成绩 ${S.internExamScore} 分（合格）` : "第 14 周职业素养与安全规范在线测评", r: S.internExamDone ? tag("已合格", "ok") : tag("去测评", "accent"), go: "s-intern-exam" },
          { icon: "chat-3-line", t: "校企即时通讯", s: `指导老师 ${esc(HT.name)} / 企业导师 ${esc(MEN.name)} 在线沟通`, r: tag("沟通", "brand"), go: "s-intern-im" }
        ].filter(Boolean)), "", "card")}
        ${sec("定位打卡", `<div class="mp-map ${c.inFence ? "in" : "out"}"><div class="mp-fence"><span>电子围栏 · 半径 300 m</span></div><div class="mp-road r1"></div><div class="mp-road r2"></div><span class="mp-pin">${icon("map-pin-user-line")}</span><span class="mp-co">${icon("building-line")}精密智造 2 号厂房</span></div>
          <div class="mp-clock-loc">${seg([["1", "厂区内"], ["0", "宿舍（校外）"]], c.inFence ? "1" : "0", "loc", "sm")}<span>${c.inFence ? `${icon("checkbox-circle-line")}已进入考勤范围` : `${icon("error-warning-line")}距考勤点 3.2 km`}</span></div>
          <div class="mp-clock"><button class="mp-clock-btn ${c.inFence ? "" : "off"} ${c.inAt && c.outAt ? "done" : ""}" data-act="clock"><b>${c.inAt ? (c.outAt ? "已完成" : "下班打卡") : "上班打卡"}</b><span class="num">${hm()}</span></button>
          <div class="mp-clock-rec"><div><small>上班</small><b class="num">${c.inAt || "--:--"}</b></div><div><small>下班</small><b class="num">${c.outAt || "--:--"}</b></div></div></div>`, "", "card")}
        ${sec("实习周记", cells([
          { icon: "draft-line", t: `第 ${SC.week} 周 · 本周`, s: fx ? `AI 初审 ${fx.score != null ? fx.score + " 分" : ""} · ${fx.level === "high" ? "已推送指导老师" : "正常"}` : "待提交 · 周日 22:00 截止", r: fx ? tag(fx.level === "high" ? "风险" : "已提交", fx.level === "high" ? "danger" : "ok") : tag("待提交", "warn"), go: "s-diary" },
          ...S.diaries.map(d => ({ icon: "file-text-line", t: d.week, s: `AI 初审 ${d.score} 分 · ${esc(short(d.time))}`, r: tag("已评阅", "") }))
        ]), "", "card")}`;
    },
    acts: {
      loc(el) { S.clock.inFence = el.dataset.v === "1"; refresh(); },
      clock() {
        const c = S.clock;
        if (!c.inFence) return toast("不在电子围栏内，无法打卡", "warn");
        if (c.inAt && c.outAt) return toast("今日已完成打卡", "text");
        const t = hm(); const kind = c.inAt ? "下班" : "上班";
        if (c.inAt) c.outAt = t; else c.inAt = t;
        audit("实习定位打卡", `${kind} ${t}`, "坐标仅保留围栏判定结果");
        emit("intern:clock", { no: STU.no, kind, time: now(), company: MEN.company }, `实习${kind}打卡`, `${STU.name} · ${MEN.company} · 围栏内`, [pcT("实习就业 / 过程管理", "intern/process")]);
        toast(kind + "打卡成功"); refresh();
      }
    }
  });
  // ---------- 实习在线测评 & 校企即时通讯（需求书第 2 项） ----------
  const INTERN_QS = [
    ["顶岗实习学生每日工作时间一般不超过多少小时？", ["8 小时（不安排夜班）", "10 小时", "12 小时"], 0],
    ["在实训或实习车间操作数控设备时，必须做到？", ["穿戴规范劳保用品并严格按工艺规程操作", "凭经验免检直接开机", "多人同时操作同一控制面板"], 0],
    ["若企业临时拖欠实习报酬或安排高危作业，应第一时间？", ["通过平台向指导老师与学校招就科反馈申诉", "自行离岗不通知学校", "隐瞒不报"], 0]
  ];
  page("s-intern-exam", {
    title: "实习在线测评",
    render() {
      const ans = S.internAns || (S.internAns = {});
      if (S.internExamDone) {
        return `<div class="mp-card" style="text-align:center;padding:22px 14px;">
          <div style="font-size:36px;color:var(--ok);">${icon("checkbox-circle-line")}</div>
          <b style="font-size:17px;display:block;margin-top:6px;">测评已合格 · ${S.internExamScore} 分</b>
          <p class="muted" style="font-size:12px;margin:6px 0 0;">成绩已实时同步至 PC 管理端「实习就业 / 在线测评」</p>
        </div>`;
      }
      return `<div class="mp-note">${icon("shield-check-line")}第 14 周职业素养与安全规范在线测评（共 3 题，满分 100 分，80 分合格）</div>
        ${INTERN_QS.map((q, i) => `<div class="mp-card mt12"><b style="font-size:13px;display:block;margin-bottom:8px;">${i + 1}. ${esc(q[0])}</b>
          ${q[1].map((op, j) => `<button class="mp-opt ${ans[i] === j ? "on" : ""}" style="width:100%;text-align:left;padding:8px 10px;border:1px solid ${ans[i] === j ? "var(--brand)" : "var(--line-2)"};background:${ans[i] === j ? "var(--brand-50)" : "#fff"};border-radius:4px;margin-top:6px;font-size:12px;" data-act="pick" data-v="${i}-${j}">${"ABC"[j]}. ${esc(op)}</button>`).join("")}
        </div>`).join("")}`;
    },
    foot: () => S.internExamDone ? "" : `<button class="mp-btn primary lg block" data-act="submit">提交测评答卷</button>`,
    acts: {
      pick(el) { const [i, j] = el.dataset.v.split("-").map(Number); (S.internAns = S.internAns || {})[i] = j; refresh(); },
      submit() {
        const ans = S.internAns || {};
        if (Object.keys(ans).length < INTERN_QS.length) return toast("请先完成全部题目", "warn");
        const ok = INTERN_QS.filter((q, i) => ans[i] === q[2]).length;
        const score = Math.round((ok / INTERN_QS.length) * 100);
        S.internExamDone = true; S.internExamScore = score;
        audit("完成实习在线测评", `得分 ${score} 分`);
        emit("intern:exam", { no: STU.no, score }, "提交实习在线测评", `${STU.name} · 成绩 ${score} 分（${score >= 80 ? "合格" : "待补测"}）`, [pcT("实习就业 / 在线测评", "intern/exam")]);
        toast(`测评已提交，得分 ${score} 分`); refresh();
      }
    }
  });
  // ---------- 校企通讯共享组件（内聊 + 手机联系 + 角色隔离通讯录） ----------
  const mpContactMap = new Map();
  function mpRegContact(c) {
    const k = `${c.kind || "c"}_${c.id || c.no || c.name}`;
    mpContactMap.set(k, c);
    return k;
  }
  function mpContactRow(c, avaCls = "") {
    const k = mpRegContact(c);
    const sub = [c.role, c.dept && !String(c.role || "").includes(c.dept) ? c.dept : "", c.dorm && c.dorm !== "走读" ? c.dorm : ""].filter(Boolean).join(" · ");
    return `<div class="mp-ct-row">
      ${avatar(c.name, avaCls)}
      <div class="mp-ct-main">
        <span class="mp-ct-name"><span>${esc(c.name)}</span>${c.no ? `<small class="num muted" style="font-size:11px;font-weight:400;">${esc(c.no)}</small>` : ""}</span>
        <span class="mp-ct-sub">${esc(sub)}</span>
        <span class="mp-ct-tel">${icon("phone-line")}<span>${esc(c.phone || "138****0000")}</span>${c.parentPhone ? `<span style="color:var(--fg-3);font-family:var(--font);">· 含家长号</span>` : ""}</span>
      </div>
      <div class="mp-ct-ops">
        <button type="button" class="mp-act-btn chat" data-act="dm" data-v="${esc(k)}">${icon("chat-3-line")}内聊</button>
        <button type="button" class="mp-act-btn" data-act="tel" data-v="${esc(k)}">${icon("phone-line")}电话</button>
      </div>
    </div>`;
  }
  function mpOpenDm(c) {
    if (!c) return;
    let th;
    selfEmit = true;
    try { th = D.IM.openOrCreateDm(c, (ROLES[S.role] && ROLES[S.role].who) || STU.name); } finally { selfEmit = false; }
    sync("out", "发起校内私聊", `${actor()} → ${c.name}`, [pcT("实习就业 / 校企通讯与通知", "intern/comm")]);
    go("s-intern-im", { tid: th.id });
  }
  function mpOpenTel(c) {
    if (!c) return;
    const rows = [
      ["联系人", esc(c.name)],
      ["身份 / 部门", esc([c.role, c.dept].filter(Boolean).join(" · "))],
      ["脱敏手机号", `<b class="num" style="color:var(--brand);">${esc(c.phone || "138****0000")}</b>`]
    ];
    if (c.ext) rows.push(["办公电话", `<span class="num">${esc(c.ext)}</span>`]);
    if (c.parentPhone) rows.push(["监护人手机", `<span class="num">${esc(c.parentPhone)}</span>`]);
    sheet({
      title: `手机联系 · ${c.name}`,
      body: `<div class="mp-kv">${rows.map(([k, v]) => `<div><span>${esc(k)}</span><b>${v}</b></div>`).join("")}</div>
        <div class="mp-note" style="margin:10px 0 14px;">${icon("shield-check-line")}支持通过校内隐私虚拟号拨打或转入校内即时内聊。</div>
        <div class="mp-foot2">
          <button type="button" class="mp-btn ghost" data-go-dm>${icon("chat-3-line")}发起内聊</button>
          <button type="button" class="mp-btn primary" data-go-call>${icon("phone-line")}虚拟号拨打</button>
        </div>`,
      mount(m, ctx) {
        m.querySelector("[data-go-call]").onclick = () => {
          audit("校企通讯拨打电话", `${c.name}（${c.phone}）`);
          ctx.close();
          toast(`正在呼叫 ${c.name}（${c.phone}）`);
        };
        m.querySelector("[data-go-dm]").onclick = () => {
          ctx.close();
          mpOpenDm(c);
        };
      }
    });
  }

  page("s-contacts", {
    title: "通讯录", tab: true, deps: /^im:/,
    render(p) {
      mpContactMap.clear();
      const q = (p.q || "").trim().toLowerCase();
      const k = p.k || "all";
      const sdir = D.IM.studentDirectory(STU.no);
      const match = c => !q || (c.name || "").toLowerCase().includes(q) || (c.role || "").toLowerCase().includes(q) || (c.dept || "").toLowerCase().includes(q) || (c.no || "").toLowerCase().includes(q) || (c.phone || "").toLowerCase().includes(q);
      const ht = [sdir.headTeacher].filter(match);
      const tchs = sdir.subjectTeachers.filter(match);
      const mates = sdir.classmates.filter(match);
      const mnts = sdir.mentors.filter(match);
      let sections = "";
      if (k === "all" || k === "teachers") {
        if (ht.length) sections += sec("班主任", `<div class="mp-cells">${ht.map(c => mpContactRow(c, "mgr")).join("")}</div>`);
        if (tchs.length) sections += sec(`相关任课老师（${tchs.length}）`, `<div class="mp-cells">${tchs.map(c => mpContactRow(c)).join("")}</div>`);
      }
      if (k === "all" || k === "classmates") {
        if (mates.length) sections += sec(`${sdir.clsName} 本班同学（${mates.length}）`, `<div class="mp-cells">${mates.map(c => mpContactRow(c)).join("")}</div>`);
      }
      if (k === "all" || k === "mentors") {
        if (mnts.length) sections += sec("实习企业导师", `<div class="mp-cells">${mnts.map(c => mpContactRow(c, "ent")).join("")}</div>`);
      }
      if (!sections) sections = empty("未找到匹配的同学或老师", "search-line");
      return `<div class="mp-sticky pad">
          <div class="mp-search">${icon("search-line")}<input name="q" placeholder="搜索同学、班主任、任课老师或手机号" value="${esc(p.q || "")}"></div>
          <div class="mt8">${seg([["all", "全部"], ["teachers", "班主任/老师"], ["classmates", "本班同学"], ["mentors", "企业导师"]], k, "k", "sm")}</div>
        </div>
        ${cells([{ icon: "chat-3-line", t: "校企群聊与私信会话", s: `当前 ${D.IM.threads.length} 个会话 · 与 PC 后台实时同步`, r: tag("进入", "brand"), go: "s-intern-im" }])}
        ${sections}
        <div class="mp-note">${icon("shield-user-line")}学生通讯录按班级范围隔离，仅显示本班同学、班主任、相关任课老师与实习导师（建群权限仅对教师及以上开放）。</div>
        <div class="mp-gap"></div>`;
    },
    after(body) {
      const inp = body.querySelector("[name=q]");
      if (inp) inp.addEventListener("change", () => { cur().params.q = inp.value.trim(); refresh(); });
    },
    acts: {
      k(el) { cur().params.k = el.dataset.v; refresh(); },
      dm(el) { mpOpenDm(mpContactMap.get(el.dataset.v)); },
      tel(el) { mpOpenTel(mpContactMap.get(el.dataset.v)); }
    }
  });

  page("s-intern-im", {
    title: "校企通讯", deps: /^im:/,
    render(p) {
      const threads = D.IM.threads;
      if (!p.tid) {
        const isTeacher = S.role === "teacher";
        const isStudent = S.role === "student";
        const topBar = isTeacher
          ? `<div class="mp-pad0" style="display:flex;gap:8px;">
              <button type="button" class="mp-btn primary sm grow" ${A("t-new-group")}>${icon("group-line")}创建群组</button>
              <button type="button" class="mp-btn ghost sm grow" ${A("t-contacts")}>${icon("contacts-book-2-line")}教师通讯录</button>
            </div>`
          : isStudent
            ? `<div class="mp-pad0">
                <button type="button" class="mp-btn ghost sm block" ${A("s-contacts")}>${icon("contacts-book-2-line")}打开通讯录（找同学 / 班主任 / 任课老师）</button>
              </div>`
            : "";
        return `${topBar}
          ${sec("群聊与一对一会话", `<div class="mp-cells">${threads.map(th => {
            const last = th.msgs[th.msgs.length - 1];
            const isGrp = th.type === "group";
            return `<button type="button" class="mp-cell" data-act="openTh" data-v="${esc(th.id)}">
              <span class="mp-ava ${isGrp ? "grp" : ""}">${isGrp ? icon("group-line") : esc((th.peerName || th.title).replace(/\*/g, "").slice(0, 1))}</span>
              <span class="mp-cell-main">
                <span class="mp-cell-t">${esc(th.title)}</span>
                <span class="mp-cell-s">${tag(th.kind || (isGrp ? "群聊" : "私聊"), isGrp ? "brand" : "")} ${esc(last ? last.text : "")}</span>
              </span>
              <span class="mp-cell-r">${th.unread ? `<i class="mp-badge">${th.unread}</i>` : `<span class="num muted" style="font-size:11px;">${esc((th.lastTime || "").slice(-5))}</span>`}</span>
              ${icon("arrow-right-s-line", "mp-cell-arr")}
            </button>`;
          }).join("")}</div>`)}
          <div class="mp-note">${icon("information-line")}所有群聊与一对一私聊均与统一 PC 管理端「校企通讯」实时互通。</div>`;
      }
      const th = threads.find(x => x.id === p.tid) || threads[0];
      const isGrp = th.type === "group";
      const myWho = S.role === "student" ? STU.name : S.role === "teacher" ? HT.name : S.role === "mentor" ? MEN.name : (ROLES[S.role] && ROLES[S.role].who) || "";
      const topInfo = isGrp
        ? `<div class="mp-im-top">
            <div style="min-width:0;"><b style="font-size:13.5px;display:block;" class="ellipsis">${esc(th.title)}</b><span class="muted" style="font-size:11.5px;">${esc(th.kind || "群聊")} · 共 ${th.memberCount} 人</span></div>
            <button type="button" class="mp-act-btn chat" data-act="members">${icon("team-line")}成员</button>
          </div>`
        : `<div class="mp-im-top">
            <div style="min-width:0;"><b style="font-size:13.5px;display:block;" class="ellipsis">${esc(th.peerName || th.title)}</b><span class="muted" style="font-size:11.5px;">${esc(th.peerRole || "校内私聊")} · ${esc(th.peerPhone || "")}</span></div>
            <button type="button" class="mp-act-btn" data-act="callPeer">${icon("phone-line")}电话</button>
          </div>`;
      return `${topInfo}
        <div class="mp-chat">${th.msgs.map(m => {
          if (m.system) return `<div class="mp-bub sys"><div>${esc(m.text)}</div></div>`;
          const isMe = m.fromRole === S.role || (myWho && String(m.who || "").includes(myWho));
          return `<div class="mp-bub ${isMe ? "me" : ""}">${isMe ? "" : avatar(m.who.split("·").pop().trim(), "sm")}<div>${isMe ? "" : `<small style="display:block;margin-bottom:2px;color:var(--brand);margin-top:0;">${esc(m.who)}</small>`}${esc(m.text)}<small class="num">${esc(m.time)}</small></div></div>`;
        }).join("")}</div>`;
    },
    foot(p) {
      return p.tid ? `<div class="mp-chat-in"><input class="mp-input" name="im" placeholder="输入消息发送（实时同步 PC 后台）"><button class="mp-btn primary" data-act="send">${icon("send-plane-line")}</button></div>` : "";
    },
    after(body, p) { if (p.tid) body.scrollTop = body.scrollHeight; },
    acts: {
      openTh(el) {
        const th = D.IM.threads.find(x => x.id === el.dataset.v);
        if (th) th.unread = 0;
        go("s-intern-im", { tid: el.dataset.v });
      },
      callPeer(el, p) {
        const th = D.IM.threads.find(x => x.id === p.tid);
        if (th) mpOpenTel({ id: th.peerId, name: th.peerName || th.title, role: th.peerRole, dept: th.peerDept, phone: th.peerPhone });
      },
      members(el, p) {
        const th = D.IM.threads.find(x => x.id === p.tid);
        if (!th) return;
        sheet({
          title: `群成员（${th.memberCount} 人）`,
          body: `<div class="muted" style="font-size:12px;margin-bottom:10px;">群组：${esc(th.title)} · 创建人：${esc(th.creator || "教师")}</div>
            <div style="display:flex;flex-wrap:wrap;gap:6px;">${th.members.map(m => tag(m, m.includes("群主") || m.includes("班主任") ? "brand" : "")).join("")}</div>`
        });
      },
      send(el, p) {
        const inp = footEl.querySelector("[name=im]");
        const txt = inp && inp.value.trim();
        if (!txt || !p.tid) return;
        const sender = `${ROLES[S.role].label} · ${ROLES[S.role].who}`;
        selfEmit = true;
        try { D.IM.sendMessage(p.tid, { who: sender, text: txt, mine: false, fromRole: S.role }); } finally { selfEmit = false; }
        const th = D.IM.threads.find(x => x.id === p.tid);
        sync("out", "发送校企即时消息", `${sender} → ${th ? th.title : ""}：${txt.slice(0, 22)}`, [pcT("实习就业 / 校企通讯与通知", "intern/comm")]);
        toast("已发送");
        refresh();
      }
    }
  });

  page("s-jobs", {
    title: "岗位双选", deps: /^(job|app|agreement):/,
    render(p) {
      const k = p.k || "hall";
      const apps = myApps();
      const offerCnt = apps.filter(a => a.status === "已录用").length;
      const head = `<div class="mp-sticky">${seg([["hall", "校企岗位大厅"], ["mine", "我的投递与录用", offerCnt || ""]], k, "k")}</div>`;
      if (k === "hall") {
        let jobs = D.JOBS.filter(j => j.status === "已上架").slice();
        if (S.jobFilter === "dept") jobs = jobs.filter(j => j.dept === STU.dept);
        jobs.sort((a, b) => (b.dept === STU.dept ? 1 : 0) - (a.dept === STU.dept ? 1 : 0));
        return head + `<div class="mp-pad0">${seg([["all", "全部上架（本专业部优先）"], ["dept", "仅看本专业部"]], S.jobFilter, "jf", "sm")}</div>
          ${jobs.length ? `<div class="mp-list">${jobs.map(j => {
            const mine = D.APPLICATIONS.find(a => a.jobId === j.id && a.no === STU.no);
            const match = j.dept === STU.dept;
            return `<div class="mp-card mp-job">
              <div class="row between"><b class="mp-job-t">${esc(j.title)}</b><span class="mp-job-pay num">${esc(j.pay)}</span></div>
              <div class="mp-job-tags">${match ? tag("本专业部优先", "brand") : tag(j.dept.replace("专业部", ""), "")}${tag(j.major)}${tag("招 " + j.count + " 人")}</div>
              <div class="mp-li-s">${icon("building-line")} ${esc(j.company)} · ${esc(j.place)}</div>
              <div class="mp-li-s">${esc(j.desc)}</div>
              <div class="mp-job-ft"><span class="mp-li-s num">已投 ${j.applied || 0} 人 · 招就科已备案</span>
                ${mine ? tag("已投递 · " + mine.status, "ok") : `<button class="mp-btn primary sm" data-act="openJob" data-v="${esc(j.id)}">${icon("send-plane-line")}投递简历</button>`}
              </div>
            </div>`;
          }).join("")}</div>` : empty("暂无上架岗位")}
          <div class="mp-note">${icon("information-line")}所有岗位均经专业部对口初审、招就科终审上架；投递时自动附带 1+X 职业技能证书与在校表现。</div>`;
      }
      const appTone = { 已投递: "brand", 面试邀请: "warn", 已录用: "accent", 学生已确认: "ok", 已婉拒: "" };
      const clsAgrees = D.AGREEMENTS.filter(a => a.no === STU.no || a.cls === STU.cls);
      return head + `<div class="mp-card">${stats([[apps.length, "投递记录"], [apps.filter(a => a.status === "面试邀请").length, "面试邀请"], [offerCnt, "待确认录用", offerCnt ? "accent" : ""]])}</div>
        ${sec("投递与录用进度", apps.length ? `<div class="mp-list">${apps.map(a => `<div class="mp-card mp-li">
          <div class="row between"><b>${esc(a.jobTitle)}</b>${tag(a.status, appTone[a.status] || "")}</div>
          <div class="mp-li-s">${esc(a.company)} · ${a.no === STU.no ? tag("本人", "brand") : tag(a.name + " · 本班", "")} <span class="num">${esc(short(a.appliedAt))}</span></div>
          ${a.certs ? `<div class="mp-li-s">1+X 证书：${esc(a.certs)}</div>` : ""}
          ${a.interviewTime ? `<div class="mp-job-hint">${icon("calendar-event-line")}<span>面试安排：${esc(a.interviewTime)}</span></div>` : ""}
          ${a.offerNote ? `<div class="mp-job-hint ok">${icon("award-line")}<span>录用说明：${esc(a.offerNote)}</span></div>` : ""}
          ${a.status === "已录用" ? `<div class="mp-li-op">${btn("确认录用并生成三方协议", "acceptOffer", "primary sm", `data-v="${esc(a.id)}"`)}</div>` : ""}
        </div>`).join("")}</div>` : empty("暂无投递记录，前往岗位大厅一键投递"))}
        ${sec("三方协议进度", clsAgrees.length ? `<div class="mp-list">${clsAgrees.map(ag => `<div class="mp-card mp-li">
          <div class="row between"><b>${esc(ag.name)} · ${esc(ag.jobTitle)}</b>${tag(ag.status, agreeTone(ag.status))}</div>
          <div class="mp-li-s">${esc(ag.company)} · <span class="num">${esc(ag.start)} 至 ${esc(ag.end)}</span></div>
          <div class="mp-ag-dots">
            <span class="${ag.studentSigned ? "on" : ""}">学生确认</span>
            <span class="${ag.parentSigned ? "on" : ""}">家长签字</span>
            <span class="${ag.companySigned ? "on" : ""}">企业盖章</span>
            <span class="${ag.schoolFiled ? "on" : ""}">招就科备案</span>
          </div>
        </div>`).join("")}</div>` : empty("暂无三方协议"))}
        <div class="mp-gap"></div>`;
    },
    acts: {
      k(el) { cur().params.k = el.dataset.v; refresh(); },
      jf(el) { S.jobFilter = el.dataset.v; refresh(); },
      openJob(el) {
        const j = D.JOBS.find(x => x.id === el.dataset.v); if (!j) return;
        sheet({
          title: "岗位详情与投递",
          body: `<div class="mp-job-sheet">
            <div class="row between"><b>${esc(j.title)}</b><span class="mp-job-pay num">${esc(j.pay)}</span></div>
            ${kv([["招聘企业", esc(j.company)], ["对口专业部", esc(j.dept)], ["专业要求", esc(j.major)], ["招聘人数", j.count + " 人"], ["工作地点", esc(j.place)], ["审核备案", esc(j.officeCheck || "已备案上架")]])}
            <div class="mp-li-s mt8">${esc(j.desc)}</div>
            <div class="mp-cv-mini mt12">
              <div class="row between"><b>${icon("award-line")} 附带 1+X 电子简历</b>${tag("自动脱敏手机号", "brand")}</div>
              <div class="mp-li-s">${esc(STU.name)} · ${esc(STU.cls)} · 德育分 ${moralScore()} · 学业均分 81.6</div>
              <div class="mp-li-s">证书：数控车铣加工（中级）、低压电工作业 · 市赛二等奖</div>
            </div>
            <div class="mp-form mt8">${field("求职自荐（选填）", `<textarea class="mp-input ta" name="note">熟悉五轴数控加工与车间安全规范，已通过校内实训室安全准入考核。</textarea>`)}</div>
            <button class="mp-btn primary lg block mt12" data-apply>${icon("send-plane-line")}投递 1+X 电子简历</button>
          </div>`,
          mount(m, ctx) {
            m.querySelector("[data-apply]").onclick = () => {
              if (D.APPLICATIONS.some(a => a.jobId === j.id && a.no === STU.no)) { ctx.close(); return toast("已投递该岗位", "warn"); }
              const app = {
                id: "TD202612" + pad(10 + seq()), jobId: j.id, jobTitle: j.title, company: j.company,
                no: STU.no, name: STU.name, cls: STU.cls, dept: STU.dept,
                certs: "数控车铣加工（中级）· 低压电工作业 · 市赛二等奖", moral: moralScore(), gpa: 81.6,
                status: "已投递", appliedAt: now(), note: val(m, "note")
              };
              D.APPLICATIONS.unshift(app); j.applied = (j.applied || 0) + 1;
              audit("投递 1+X 电子简历", `${j.company} ${j.title}`, "隐藏详细联系方式");
              ctx.close();
              emit("app:add", { app, job: j }, "投递 1+X 电子简历", `${STU.name} → ${j.company} · ${j.title}`, [entT("简历筛选"), pcT("实习就业 / 岗位库", "intern/post")]);
              toast("已投递电子简历"); cur().params.k = "mine"; refresh();
            };
          }
        });
      },
      acceptOffer(el) {
        const a = D.APPLICATIONS.find(x => x.id === el.dataset.v); if (!a || a.status !== "已录用") return;
        dialog({
          title: "确认录用并生成三方协议",
          text: `确认接受「${esc(a.company)}」的 ${esc(a.jobTitle)} 录用通知？确认后将自动生成「待家长确认」三方协议，推送家长监护人签字并同步企业与学校。`,
          okText: "确认录用",
          onOk() {
            a.status = "学生已确认";
            const ag = {
              id: "XY202612" + pad(10 + seq()), no: a.no, name: a.name, cls: a.cls, dept: a.dept || STU.dept,
              company: a.company, jobTitle: a.jobTitle, mentor: a.company === MEN.company ? MEN.name : "企业带教导师",
              start: "2026-12-15", end: "2027-06-30", studentSigned: true, parentSigned: false, companySigned: false, schoolFiled: false,
              insurance: "", status: "待家长确认", createdAt: now()
            };
            D.AGREEMENTS.unshift(ag);
            if (a.no === STU.no) msg("parent", "approve", "三方协议待签字", `${ag.name} 已确认 ${ag.company} 录用，请监护人签字确认。`, "p-agree", { id: ag.id });
            audit("确认录用并生成三方协议", `${ag.id} ${ag.company}`);
            emit("agreement:sign", { agreement: ag, app: a, no: ag.no, company: ag.company, by: "student" }, "确认录用生成三方协议", `${ag.name} · ${ag.company} → 待家长确认`, [entT("三方协议"), pcT("实习就业 / 三方协议", "intern/agreement"), sysT("家长端 · 监护人签字")]);
            toast("已生成三方协议"); refresh();
          }
        });
      }
    }
  });
  const myDiary = () => D.RISKS.find(r => r.no === STU.no && r.week === `第 ${SC.week} 周`);
  page("s-diary", {
    title: "实习周记",
    render() {
      const fx = myDiary(), res = cur().params.result;
      if (res) {
        const r = D.RISKS.find(x => x.id === res);
        const hi = r.level === "high";
        return `<div class="mp-card mp-ai ${hi ? "risk" : ""}"><div class="mp-ai-hd">${icon("robot-2-line")}<b>AI 初审结果</b>${hi ? tag("高风险", "danger") : tag("正常", "ok")}</div>
          ${hi ? `<p>周记中出现以下内容，已推送指导老师 ${esc(HT.name)} 跟进：</p><div class="mp-hits">${r.hits.map(h => tag(h, "danger")).join("")}</div><p class="mp-ai-tx">${markHits(r.text, r.hits)}</p>
            <div class="mp-note warn">${icon("customer-service-2-line")}如遇到困难，可直接联系指导老师或学校心理中心，学校会为你保密。</div>`
          : `<div class="mp-ai-score"><b class="num">${r.score}</b><span>内容完整 · 岗位描述具体 · 无风险词</span></div><p class="mp-ai-tx">${esc(r.text)}</p>`}</div>
          <div class="mp-pad"><button class="mp-btn ghost lg block" data-back>返回</button></div>`;
      }
      return `<div class="mp-form card">
          ${field("周次", `<div class="mp-ro">第 ${SC.week} 周（11-30 至 12-06）${fx ? " · 已提交，可在周日 22:00 前修改" : ""}</div>`)}
          ${field("本周内容", `<textarea class="mp-input ta tall" name="txt" placeholder="记录本周岗位工作、学习收获与遇到的问题（不少于 50 字）">${esc(fx ? fx.text : "")}</textarea>`, true)}
          ${field("示例内容", `<div class="mp-quick"><button type="button" data-act="sample" data-v="ok">正常周记</button><button type="button" data-act="sample" data-v="risk">含风险描述</button></div>`)}
        </div><div class="mp-note">${icon("robot-2-line")}提交后 AI 自动初审：评估内容完整度，识别欠薪、超时加班、安全防护、情绪异常等风险。</div>`;
    },
    foot: () => cur().params.result ? "" : `<button class="mp-btn primary lg block" data-act="submit">提交周记</button>`,
    acts: {
      sample(el, p, body) { body.querySelector("[name=txt]").value = DIARY_SAMPLES[el.dataset.v]; },
      submit(el, p, body) {
        const txt = val(body, "txt");
        if (txt.length < 50) return toast("周记不少于 50 字", "warn");
        const hits = RISK_WORDS.filter(w => txt.includes(w));
        let r = myDiary();
        if (!r) { r = { id: "FX" + (100 + seq()), no: STU.no, name: STU.name, cls: STU.cls, dept: STU.dept, company: MEN.company, week: `第 ${SC.week} 周` }; D.RISKS.unshift(r); }
        if (hits.length) {
          Object.assign(r, { level: "high", hits, text: txt, suggestion: "核实加班时长与补贴发放情况，指导老师 24 小时内电话回访，关注学生情绪。", status: "todo", owner: "", time: now(), score: null });
          const i = D.RISKS.indexOf(r); if (i > 0) { D.RISKS.splice(i, 1); D.RISKS.unshift(r); }
        } else Object.assign(r, { level: "low", hits: [], text: txt, suggestion: "AI 评分 93 · 优秀，无需处置。", status: "closed", owner: "系统自动", time: now(), score: 93 });
        audit("提交实习周记", r.id, hits.length ? "命中风险词，推送指导老师" : "");
        emit("risk:update", { risk: r }, hits.length ? "AI 初审命中风险" : "周记 AI 初审通过", hits.length ? `${STU.name} · ${hits.join("、")}` : `${STU.name} · 第 ${SC.week} 周 · 93 分`,
          hits.length ? [pcT("实习就业 / AI 风险队列", "intern/risk"), ckT("安全预警 · 实习风险")] : [pcT("实习就业 / 过程管理", "intern/process")]);
        replace("s-diary", { result: r.id });
      }
    }
  });
  function markHits(text, hits) { let h = esc(text); (hits || []).forEach(w => { h = h.split(esc(w)).join(`<mark>${esc(w)}</mark>`); }); return h; }

  // ---------- 实训预约 + 安全准入 ----------
  const LAB_DATES = ["2026-12-07", "2026-12-08", "2026-12-09", "2026-12-10", "2026-12-11"];
  const PERIODS = ["1-2节", "3-4节", "5-6节", "7-8节"];
  const occupied = (lab, d, pi) => { const h = (lab.code + d + pi).split("").reduce((a, c) => (a * 31 + c.charCodeAt(0)) % 997, 7); return h % 3 === 0; };
  page("s-lab", {
    title: "实训预约", deps: /^lab:/,
    render() {
      const isT = S.role === "teacher";
      const dept = isT ? HT.dept : STU.dept;
      const labs = S.pFilter === "dept" ? D.LABS.filter(l => l.dept === dept) : D.LABS;
      const lab = D.LABS.find(l => l.id === S.labSel);
      const date = S.labDate || LAB_DATES[0];
      return `${isT ? `<div class="mp-banner ok">${icon("shield-check-line")}<span>教师教学实训预约 · 已具备安全准入资质</span></div>`
        : S.examPassed ? `<div class="mp-banner ok">${icon("shield-check-line")}<span>已通过实训室安全准入考试</span></div>`
        : `<div class="mp-banner warn">${icon("error-warning-line")}<span>预约前需通过实训室安全准入考试</span><button class="mp-btn sm primary" ${A("s-exam")}>去考试</button></div>`}
        ${isT ? sec("授课班级", chips("tcls", ["24数控1班", "24数控2班", "25数控1班"], S.tLabCls), "", "card") : ""}
        ${sec("选择实训室", `<div class="mp-pad0">${seg([["dept", "本专业部"], ["all", "全部"]], S.pFilter, "pf", "sm")}</div><div class="mp-labs">${labs.map(l => `<button class="mp-lab ${l.id === S.labSel ? "on" : ""}" data-act="lab" data-v="${l.id}"><b>${esc(l.name)}</b><small>${esc(l.building)} ${esc(l.code)} · ${l.seats} 座</small>${tag("风险" + l.risk, l.risk === "高" ? "accent" : "")}</button>`).join("")}</div>`, "", "card")}
        ${lab ? sec("选择时段", `<div class="mp-dates">${LAB_DATES.map(d => `<button class="${d === date ? "on" : ""}" data-act="date" data-v="${d}"><small>周${WD(d)}</small><b class="num">${d.slice(8)}</b></button>`).join("")}</div>
          <div class="mp-periods">${PERIODS.map((pp, i) => { const mine = S.bookings.find(b => b.labId === lab.id && b.date === date && b.period === pp); const occ = occupied(lab, date, i); const on = S.labPeriod === pp;
            return `<button class="${mine ? "mine" : occ ? "occ" : ""} ${on ? "on" : ""}" data-act="period" data-v="${pp}" ${occ || mine ? "disabled" : ""}><b>${pp}</b><small>${mine ? "已预约" : occ ? "已占用" : BLOCKS[i][1] + "–" + BLOCKS[i][2]}</small></button>`; }).join("")}</div>`, `<span class="mp-sec-ex">第 15 周</span>`, "card") : ""}
        ${sec("我的预约", S.bookings.length ? cells(S.bookings.map(b => ({ icon: "calendar-check-line", t: esc(b.lab), s: `<span class="num">${b.date.slice(5)}</span> 周${WD(b.date)} ${b.period} · ${esc(b.cls)}`, r: tag("待确认", "warn") }))) : empty("暂无预约"), "", "card")}`;
    },
    after(body) {
      const w = body.querySelector('.mp-chips[data-name="tcls"]');
      if (w) w.addEventListener("chip", e => { S.tLabCls = e.detail; });
    },
    foot: () => `<button class="mp-btn primary lg block" data-act="book">提交预约</button>`,
    acts: {
      pf(el) { S.pFilter = el.dataset.v; refresh(); },
      lab(el) { S.labSel = el.dataset.v; S.labPeriod = null; refresh(); },
      date(el) { S.labDate = el.dataset.v; S.labPeriod = null; refresh(); },
      period(el) { S.labPeriod = el.dataset.v; refresh(); },
      book() {
        const isT = S.role === "teacher";
        if (!isT && !S.examPassed) return dialog({ title: "需要安全准入", text: "你尚未通过实训室安全准入考试，通过后才能预约。", okText: "去考试", onOk: () => go("s-exam") });
        const lab = D.LABS.find(l => l.id === S.labSel);
        if (!lab) return toast("请选择实训室", "warn");
        if (!S.labPeriod) return toast("请选择时段", "warn");
        const date = S.labDate || LAB_DATES[0];
        const cls = isT ? S.tLabCls : STU.cls, by = isT ? HT.name : STU.name;
        const booking = { id: "YY" + (202612000 + seq()), lab: lab.name, labId: lab.id, code: lab.code, date, period: S.labPeriod, cls, by, status: "待确认", time: now() };
        S.bookings.unshift(booking); S.labPeriod = null; audit("提交实训室预约", `${lab.code} ${date} ${booking.period}`);
        emit("lab:book", { booking }, "实训室预约", `${lab.code} ${lab.name} · ${date.slice(5)} ${booking.period} · ${cls}`, [pcT("实训管理 / 预约排期", "lab/booking"), ckT("实训 · 预约量")]);
        toast("预约已提交"); refresh();
      }
    }
  });
  const EXAM = [
    ["进入数控实训室，下列着装要求正确的是", ["穿拖鞋、短裤，方便活动", "穿工作服、戴防护眼镜，长发盘入帽内", "戴手套操作旋转设备", "无特别要求"], 1],
    ["机床运行中出现异常声响，应当", ["继续加工，完成后再报告", "立即按下急停按钮，报告指导教师", "用手触摸主轴检查", "自行拆开防护罩检修"], 1],
    ["操作车床时，下列行为禁止的是", ["戴手套操作", "装夹后取下卡盘扳手", "关闭防护门后启动", "用铁钩清理铁屑"], 0],
    ["实训室发生电气火灾，首先应当", ["用水扑灭", "切断电源，再使用干粉灭火器", "打开门窗通风", "离开现场，不必报告"], 1],
    ["实训结束离开前，应当", ["直接离开", "关闭设备电源、清理工位、填写设备使用记录", "让设备继续空转", "把工具带回宿舍"], 1]
  ];
  page("s-exam", {
    title: "安全准入考试",
    render(p) {
      if (S.examPassed && !p.result) return `<div class="mp-result">${icon("shield-check-line")}<b>已通过安全准入</b><span>有效期至 2027-07-31 · 适用全部实训室</span><button class="mp-btn primary lg block" ${A("s-lab")}>去预约实训室</button></div>`;
      if (p.result) {
        const ok = p.result.ok;
        return `<div class="mp-result ${ok ? "" : "fail"}">${icon(ok ? "shield-check-line" : "close-circle-line")}<b>${ok ? "考试通过" : "未通过"}</b><span>答对 ${p.result.right} / ${EXAM.length} 题 · ${ok ? "已获得实训室准入资格" : "答对 4 题及以上通过，请复习后重考"}</span>
          ${ok ? `<button class="mp-btn primary lg block" data-act="toLab">去预约实训室</button>` : `<button class="mp-btn primary lg block" data-act="retry">重新考试</button>`}</div>
          ${ok ? "" : sec("错题", cells(p.result.wrong.map(i => ({ t: esc(EXAM[i][0]), s: "正确答案：" + esc(EXAM[i][1][EXAM[i][2]]) }))))}`;
      }
      const ans = p.ans || (p.ans = []);
      return `<div class="mp-exam-hd"><b>实训室安全准入考试</b><span>共 ${EXAM.length} 题 · 答对 4 题通过 · 已答 ${ans.filter(x => x != null).length} 题</span><div class="mp-prog"><i style="width:${ans.filter(x => x != null).length / EXAM.length * 100}%"></i></div></div>
        ${EXAM.map((q, qi) => `<div class="mp-card mp-q"><b><span class="num">${qi + 1}.</span>${esc(q[0])}</b>${q[1].map((o, oi) => `<button class="mp-opt ${ans[qi] === oi ? "on" : ""}" data-act="ans" data-v="${qi}-${oi}"><i>${"ABCD"[oi]}</i>${esc(o)}</button>`).join("")}</div>`).join("")}`;
    },
    foot: p => (p.result || S.examPassed) ? "" : `<button class="mp-btn primary lg block" data-act="submit">交卷</button>`,
    acts: {
      ans(el, p) { const [qi, oi] = el.dataset.v.split("-").map(Number); p.ans[qi] = oi; refresh(); },
      submit(el, p) {
        const ans = p.ans || [];
        if (ans.filter(x => x != null).length < EXAM.length) return toast("还有题目未作答", "warn");
        const wrong = EXAM.map((q, i) => ans[i] === q[2] ? -1 : i).filter(i => i >= 0);
        const right = EXAM.length - wrong.length, ok = right >= 4;
        if (ok) S.examPassed = true;
        audit("参加实训室安全准入考试", `得分 ${right * 20}`);
        emit("lab:exam", { no: STU.no, name: STU.name, score: right * 20, pass: ok }, "安全准入考试", `${STU.name} · ${right * 20} 分 · ${ok ? "通过" : "未通过"}`, [pcT("实训管理 / 安全准入", "lab/access"), ckT("实训 · 准入通过率")]);
        replace("s-exam", { result: { ok, right, wrong } });
      },
      retry() { replace("s-exam", {}); },
      toLab() { S.stack.pop(); if (cur().name === "s-lab") render(); else go("s-lab"); }
    }
  });

  // ---------- 随手拍 ----------
  const HZ_PLACES = ["尚技楼", "实训中心", "实训楼", "崇德楼", "明德楼", "学生宿舍 5栋", "二楼食堂", "运动场"];
  page("s-hazard", {
    title: "安全隐患随手拍",
    render() {
      const h = S.hz;
      return `<div class="mp-form card">
          ${field("现场照片", `<button class="mp-shot ${h.photo ? "has" : ""}" data-act="photo">${h.photo ? `<span class="mp-shot-img">${icon("landscape-line")}</span><span class="mp-shot-wm num">${DATA.fmtDate(DATA.TODAY)} ${h.photoAt} · ${esc(h.place || "尚技楼")}</span>` : `${icon("camera-line")}<span>拍照上传</span><small>仅支持现场拍摄，自动添加时间水印</small>`}</button>`, true)}
          ${field("隐患位置", `<div class="mp-dt">${sel("place", HZ_PLACES, h.place || "尚技楼")}${sel("floor", ["1F", "2F", "3F", "4F", "5F"], h.floor || "3F")}</div><button type="button" class="mp-link" data-act="locate">${icon("map-pin-2-line")}使用当前位置</button>`, true)}
          ${field("隐患类型", chips("type", ["消防通道", "用电安全", "设施破损", "实训安全", "其他"], h.type || "消防通道"), true)}
          ${field("情况描述", `<textarea class="mp-input ta" name="desc" placeholder="如：3 楼东侧消防通道堆放纸箱">${esc(h.desc || "")}</textarea>`, true)}
        </div>
        ${sec("我的上报", S.hazards.length ? cells(S.hazards.map(x => ({ icon: "camera-lens-line", t: esc(x.place), s: `${esc(x.desc)} · <span class="num">${esc(short(x.time))}</span>`, r: tag(x.status, "warn") }))) : empty("暂无上报"), "", "card")}`;
    },
    foot: () => `<button class="mp-btn primary lg block" data-act="submit">提交上报</button>`,
    acts: {
      photo(el, p, body) { keepHz(body); S.hz.photo = true; S.hz.photoAt = hm(); refresh(); },
      locate(el, p, body) { keepHz(body); S.hz.place = "尚技楼"; S.hz.floor = "3F"; toast("已定位：尚技楼"); refresh(); },
      submit(el, p, body) {
        keepHz(body); const h = S.hz;
        if (!h.photo) return toast("请先拍摄现场照片", "warn");
        if (!h.desc) return toast("请填写情况描述", "warn");
        const reporter = S.role === "teacher" ? HT.name : S.role === "worker" ? WRK.name : STU.name;
        const item = { id: "SSP" + (20261204000 + seq()), place: `${h.place} ${h.floor}`, desc: h.desc, type: h.type, reporter, time: now(), status: "待处理" };
        S.hazards.unshift(item); audit("上报安全隐患", item.id);
        emit("hazard:add", { item }, "安全隐患上报", `${item.place} · ${item.type} · ${item.desc}`, [pcT("学工德育 / 安全隐患随手拍", "xg/hazard"), ckT("校园安全 · 隐患点位")]);
        S.hz = { photo: false }; toast("已上报"); refresh();
      }
    }
  });
  function keepHz(body) { Object.assign(S.hz, { place: val(body, "place"), floor: val(body, "floor"), desc: val(body, "desc"), type: chipVal(body, "type") }); }

  // ---------- 教学评价 ----------
  const EVAL_DIMS = ["教学态度", "内容讲解", "实训指导", "课堂管理", "作业反馈"];
  page("s-eval", {
    title: "教学评价",
    render(p) {
      if (p.course) {
        const c = evalCourses().find(x => x.n === p.course);
        const sc = p.sc || (p.sc = {});
        return `<div class="mp-card"><b>${esc(c.n)}</b><div class="mp-li-s">任课教师 ${esc(c.t)} · 匿名评价</div></div>
          <div class="mp-card">${EVAL_DIMS.map(d => `<div class="mp-rate"><span>${d}</span><div>${[1, 2, 3, 4, 5].map(i => `<button data-act="star" data-v="${d}-${i}" class="${(sc[d] || 0) >= i ? "on" : ""}">${icon((sc[d] || 0) >= i ? "star-fill" : "star-line")}</button>`).join("")}</div></div>`).join("")}</div>
          <div class="mp-form card">${field("意见建议", `<textarea class="mp-input ta" name="cmt" placeholder="选填，教师只能看到汇总结果"></textarea>`)}</div>`;
      }
      const list = evalCourses();
      const done = list.filter(c => S.evalDone[c.n]).length;
      return `<div class="mp-card">${stats([[list.length, "本学期课程"], [done, "已评价"], [list.length - done, "待评价", list.length - done ? "accent" : ""]])}</div>
        ${cells(list.map(c => ({ icon: "book-open-line", t: esc(c.n), s: esc(c.t), r: S.evalDone[c.n] ? tag("已评", "ok") : tag("待评", "warn"), go: S.evalDone[c.n] ? null : "s-eval", p: { course: c.n } })))}
        <div class="mp-note">${icon("information-line")}评价匿名提交，截止 12-18。</div>`;
    },
    foot: p => p.course ? `<button class="mp-btn primary lg block" data-act="submit">提交评价</button>` : "",
    acts: {
      star(el, p) { const [d, i] = el.dataset.v.split("-"); p.sc[d] = +i; const cmt = bodyEl.querySelector("[name=cmt]"); p.cmt = cmt ? cmt.value : ""; refresh(); if (p.cmt) bodyEl.querySelector("[name=cmt]").value = p.cmt; },
      submit(el, p) {
        if (EVAL_DIMS.some(d => !p.sc[d])) return toast("请完成全部评分项", "warn");
        S.evalDone[p.course] = true;
        const avg = EVAL_DIMS.reduce((s, d) => s + p.sc[d], 0) / EVAL_DIMS.length;
        audit("提交教学评价", p.course, "匿名");
        emit("eval:submit", { course: p.course, avg }, "教学评价提交", `${p.course} · 匿名`, [pcT("教学教务 / 教学评价", "edu/eval"), ckT("教学 · 评教")]);
        toast("已提交"); back();
      }
    }
  });

  // ---------- 心理普测 ----------
  const PSY = ["最近两周，我感到心情愉快、精力充沛", "我容易感到紧张或担心", "我入睡困难或睡眠质量差", "我对以前喜欢的事情提不起兴趣", "我和同学、舍友相处融洽", "遇到困难时，我有可以倾诉的人", "我觉得自己没有价值", "我上课时注意力难以集中", "我容易发脾气或感到烦躁", "我对未来有信心"];
  const PSY_OPT = ["从不", "偶尔", "经常", "总是"];
  page("s-psych", {
    title: "心理普测",
    render(p) {
      if (S.psychDone) return `<div class="mp-result">${icon("checkbox-circle-line")}<b>已完成</b><span>感谢参与 2026 年秋季心理健康普测。<br>结果仅由心理健康教育中心查阅，不计入任何考核。</span></div>
        <div class="mp-note">${icon("heart-pulse-line")}如需倾诉或咨询，可到明德楼 1F 心理咨询室预约，工作日 8:30–17:30。</div>`;
      const ans = p.ans || (p.ans = []);
      const n = ans.filter(x => x != null).length;
      return `<div class="mp-exam-hd"><b>心理健康普测问卷</b><span>共 ${PSY.length} 题 · 请根据最近两周的真实感受作答</span><div class="mp-prog"><i style="width:${n / PSY.length * 100}%"></i></div></div>
        ${PSY.map((q, qi) => `<div class="mp-card mp-q"><b><span class="num">${qi + 1}.</span>${esc(q)}</b><div class="mp-opt4">${PSY_OPT.map((o, oi) => `<button class="${ans[qi] === oi ? "on" : ""}" data-act="ans" data-v="${qi}-${oi}">${o}</button>`).join("")}</div></div>`).join("")}`;
    },
    foot: () => S.psychDone ? "" : `<button class="mp-btn primary lg block" data-act="submit">提交问卷</button>`,
    acts: {
      ans(el, p) { const [qi, oi] = el.dataset.v.split("-").map(Number); p.ans[qi] = oi; const st = bodyEl.scrollTop; refresh(); bodyEl.scrollTop = st; },
      submit(el, p) {
        const n = (p.ans || []).filter(x => x != null).length;
        if (n < PSY.length) return toast(`还有 ${PSY.length - n} 题未作答`, "warn");
        S.psychDone = true; audit("提交心理普测问卷", "2026 秋季普测", "结果仅心理中心可见，前端不展示");
        emit("psych:submit", { no: STU.no, batch: "2026 秋季普测" }, "心理普测提交", `${STU.name} · 结果加密传输至心理中心`, [pcT("学工德育 / 普测批次", "xg/psy-batch")]);
        refresh();
      }
    }
  });

  // ---------- 1+X 电子简历 ----------
  page("s-resume", {
    title: "电子简历", deps: /^(job|app):/,
    render() {
      const onlineCnt = D.JOBS.filter(j => j.status === "已上架").length;
      return `<div class="mp-card mp-cv-hd">${avatar(STU.name, "lg")}<div class="grow"><b>${esc(STU.fullName.slice(0, 1))}*${esc(STU.fullName.slice(2))}</b><span>数控技术应用 · ${esc(STU.cls)}<br>2027 届 · ${esc(STU.phone)}</span></div></div>
        ${cells([{ icon: "briefcase-4-line", t: "岗位双选", s: `${onlineCnt} 个校企上架岗位 · 一键投递本简历`, r: tag("去投递", "brand"), go: "s-jobs" }])}
        ${sec("职业技能证书", cells([
          { icon: "award-line", t: "数控车铣加工（中级）", s: "1+X 职业技能等级证书 · 2026-06", r: tag("已取得", "ok") },
          { icon: "award-line", t: "多工序数控机床操作（初级）", s: "1+X 职业技能等级证书 · 2026-12 考核", r: tag("考核中", "warn") },
          { icon: "award-line", t: "低压电工作业", s: "特种作业操作证 · 2025-11", r: tag("已取得", "ok") }
        ]), "", "card")}
        ${sec("技能竞赛", cells([{ icon: "trophy-line", t: "河源市中职技能大赛 · 数控车", s: "2026-05 · 二等奖" }, { icon: "trophy-line", t: "校技能节 · 零件测绘", s: "2025-11 · 一等奖" }]), "", "card")}
        ${sec("实习经历", cells([{ icon: "briefcase-4-line", t: esc(MEN.company), s: `加工中心操作员（跟岗）· 2026-09 至今${S.assess[STU.no] ? ` · 企业考评 ${S.assess[STU.no].total} 分` : ""}` }]), "", "card")}
        ${sec("在校表现", `<div class="mp-card">${stats([[moralScore(), "德育分"], ["81.6", "学业均分"], ["4", "获奖次数"]])}</div>`)}
        <div class="mp-cells"><div class="mp-cell"><span class="mp-cell-main"><span class="mp-cell-t">同步至就业平台</span><span class="mp-cell-s">供双选会企业查看（隐藏联系方式）</span></span><button class="switch ${S.resumeSync ? "on" : ""}" data-act="sync"></button></div></div>`;
    },
    foot: () => `<div class="mp-foot2"><button class="mp-btn ghost" data-act="pdf">${icon("download-2-line")}导出 PDF</button><button class="mp-btn primary" ${A("s-jobs")}>${icon("briefcase-4-line")}岗位双选</button></div>`,
    acts: {
      sync() { S.resumeSync = !S.resumeSync; audit(S.resumeSync ? "简历同步就业平台" : "简历取消同步", STU.no); if (S.resumeSync) emit("resume:sync", { no: STU.no }, "电子简历同步", `${STU.name} · 证书 2 项 · 竞赛 2 项`, [pcT("实习就业 / 就业去向", "intern/destination")]); refresh(); },
      pdf() { toast("已生成，可在微信中转发"); }
    }
  });

  // =========================================================
  //  教师端
  // =========================================================
  const postLabels = () => ["专任教师", S.posts.head ? "班主任 · " + HT.cls : "", S.posts.fin ? "财务审核" : "", S.posts.log ? "后勤管理" : ""].filter(Boolean);
  const classRisks = () => D.RISKS.filter(r => r.cls === STU.cls);
  page("t-home", {
    title: "", brand: true, tab: true, deps: /^(leave|risk|repair|cms|oa|custom):/,
    render() {
      const STD = isStd();
      const pl = pendingTeacher().length, rk = classRisks().filter(r => r.status === "todo" && r.level !== "low").length;
      const rp = D.REPAIRS.filter(o => o.status === "待派单").length;
      const docPendStates = (D.OA && D.OA.DOC_PENDING_STATES) || ["待签批"];
      const oaPending = D.OA ? (D.OA.FLOWS.filter(x => x.status === "待审批").length + D.OA.DOCS.filter(x => docPendStates.includes(x.status)).length) : 0;
      const mpCustoms = (D.CUSTOM_MODULES || []).filter(m => m.enabled && m.targets && m.targets.mp);
      const myRpWait = D.REPAIRS.filter(o => o.reporter === HT.name && o.status === "待评价").length;
      const todos = [];
      if (oaPending) todos.push(["OA 审批与公文待办", `${oaPending} 项待签批处理`, "t-oa", "government-line"]);
      if (S.posts.head && pl) todos.push(["假条待审批", `${pl} 条 · ${HT.cls}`, "t-leave", "file-list-3-line"]);
      if (!STD && S.posts.head && rk) todos.push(["实习预警待处置", `${rk} 条`, "t-risk", "alarm-warning-line"]);
      if (!S.scoreSubmitted) todos.push(["期中成绩待提交", "数控车削编程 · 12-08 截止", "t-score", "edit-box-line"]);
      if (S.posts.log && rp) todos.push(["报修待派单", `${rp} 单`, "t-repair", "tools-line"]);
      if (myRpWait) todos.push(["报修完工待评价", `${myRpWait} 单`, "t-new-repair", "hammer-line"]);
      const genGrid = STD
        ? [["在线报修", "hammer-line", "t-new-repair", myRpWait || ""], ["OA 办公", "government-line", "t-oa", oaPending || ""], ["校企通讯", "chat-3-line", "s-intern-im"]]
        : [["在线报修", "hammer-line", "t-new-repair", myRpWait || ""], ["随手拍", "camera-lens-line", "s-hazard"], ["实训预约", "settings-5-line", "s-lab"], ["OA 办公", "government-line", "t-oa", oaPending || ""], ["校企通讯", "chat-3-line", "s-intern-im"]];
      const headGrid = STD
        ? [["假条审批", "checkbox-multiple-line", "t-leave", pl || ""], ["德育录入", "medal-line", "t-moral"], ["实习跟进", "briefcase-4-line", "t-risk", rk || ""]]
        : [["假条审批", "checkbox-multiple-line", "t-leave", pl || ""], ["归寝考勤", "moon-line", "t-dorm"], ["查寝打分", "hotel-bed-line", "t-inspect"], ["德育录入", "medal-line", "t-moral"], ["心理关注", "heart-pulse-line", "t-psych"], ["实习预警", "alarm-warning-line", "t-risk", rk || ""]];
      const postGrid = [S.posts.fin ? ["收缴统计", "wallet-3-line", "t-fee"] : null, S.posts.log ? ["报修派单", "tools-line", "t-repair", rp || ""] : null].filter(Boolean);
      const customSec = mpCustoms.length
        ? sec("自定义应用", `<div class="mp-grid" style="grid-template-columns:repeat(3,minmax(0,1fr));gap:10px 6px;">${mpCustoms.map(m => `<button class="mp-gi" style="min-width:0;" data-go="t-custom" data-p='${esc(JSON.stringify({ id: m.id }))}'><span class="mp-gi-ic">${icon(m.icon || "apps-2-line")}</span><span class="mp-gi-tx" style="white-space:normal;line-height:1.3;text-align:center;">${esc(m.name)}</span></button>`).join("")}</div>`, `<span class="mp-sec-ex">PC 动态加载</span>`, "card")
        : "";
      return `<div class="mp-hero"></div>
        <div class="mp-idcard">${avatar(HT.name, "lg")}<div class="grow"><b>${esc(HT.name)}</b><span>${esc(HT.dept)} · ${esc(HT.no)}</span><div class="mp-posts">${postLabels().map(t => tag(t, "brand")).join("")}</div></div></div>
        ${ticker()}
        ${sec("校园通用", grid(genGrid), `<span class="mp-sec-ex">全员教职工</span>`, "card")}
        ${customSec}
        ${sec("教学", grid([["我的课表", "calendar-schedule-line", "t-timetable"], ["成绩录入", "edit-box-line", "t-score"], ["调停课", "swap-line", "t-adjust"], ["评教结果", "bar-chart-box-line", "t-evalres"]]), "", "card")}
        ${S.posts.head ? sec("班主任", grid(headGrid), `<span class="mp-sec-ex">${esc(HT.cls)}</span>`, "card") : ""}
        ${postGrid.length ? sec("岗位权限", grid(postGrid), `<span class="mp-sec-ex">按授权显示</span>`, "card") : ""}
        ${sec("待办", todos.length ? cells(todos.map(x => ({ icon: x[3], t: esc(x[0]), s: esc(x[1]), go: x[2] }))) : empty("暂无待办", "checkbox-circle-line"), "", "card")}
        <div class="mp-gap"></div>`;
    }
  });
  page("t-oa", {
    title: "OA 协同办公", deps: /^(oa|custom):/,
    render(p) {
      const tab = p.k || "todo";
      const oa = D.OA || { DOCS: [], FLOWS: [], MEETINGS: [] };
      const mpCustoms = (D.CUSTOM_MODULES || []).filter(m => m.enabled && m.targets && m.targets.mp);
      const todoFlows = oa.FLOWS.filter(x => x.status === "待审批");
      const pendStates = oa.DOC_PENDING_STATES || ["待签批"];
      const todoDocs = oa.DOCS.filter(x => pendStates.includes(x.status));
      const recvDocs = oa.DOCS.filter(x => x.status === "已送达");
      const myUnreadDocs = recvDocs.filter(d => (d.deliveries || []).some(r => r.who === HT.name && !r.signed));
      let body = "";
      if (tab === "todo") {
        const docBtnLabel = { "待核稿": "核稿通过", "会签中": "同意会签", "待签批": "签批同意", "待用印": "套红用印并送达", "待拟办": "提交领导批示", "待批示": "批示并分发" };
        body = sec(`公文签收与转发（${recvDocs.length}）`, recvDocs.length ? recvDocs.map(d => {
          const myR = (d.deliveries || []).find(r => r.who === HT.name);
          const st = oa.docReceiptStats ? oa.docReceiptStats(d) : { signed: 0, total: 0 };
          return `<div class="mp-card">
            <div class="row between"><b>${esc(d.title)}</b>${myR ? tag(myR.signed ? "已签收" : "待签收", myR.signed ? "ok" : "accent") : tag("已送达", "brand")}</div>
            <div class="muted mt4" style="font-size:12px;">${esc(d.docNo)} · 签收 ${st.signed}/${st.total}${myR && myR.from ? ` · 来源：${esc(myR.from)}` : ""}</div>
            <div class="row mt8" style="gap:8px;">
              ${(!myR || !myR.signed) ? `<button class="mp-btn primary sm grow" data-act="docReceive" data-v="${esc(d.id)}">确认签收</button>` : ""}
              <button class="mp-btn ghost sm grow" data-act="docFwd" data-v="${esc(d.id)}">转发 / 转办</button>
            </div>
          </div>`;
        }).join("") : empty("暂无待签收公文", "checkbox-circle-line"))
        + sec(`待流转公文（核稿 / 签批 / 用印）`, todoDocs.length ? todoDocs.map(d => `<div class="mp-card">
          <div class="row between"><b>${esc(d.title)}</b>${tag(d.status, d.level === "特急" ? "danger" : "warn")}</div>
          <div class="muted mt4" style="font-size:12px;">${esc(d.kind)} · ${esc(d.docNo)} · ${esc(d.dept)}</div>
          <div class="muted mt4" style="font-size:11.5px;">当前节点：${esc(d.currentHandler || d.status)}</div>
          <div class="row mt8" style="gap:8px;">
            <button class="mp-btn ghost sm" data-act="docReturn" data-v="${esc(d.id)}">退回</button>
            <button class="mp-btn primary sm grow" data-act="docSign" data-v="${esc(d.id)}">${esc(docBtnLabel[d.status] || "同意流转")}</button>
          </div>
        </div>`).join("") : empty("暂无待签批公文", "checkbox-circle-line"))
        + sec("待审批行政流程", todoFlows.length ? todoFlows.map(f => `<div class="mp-card">
          <div class="row between"><b>${esc(f.title)}</b>${tag(f.type, "brand")}</div>
          <div class="muted mt4" style="font-size:12px;">${esc(f.applicant)} · ${esc(f.dept)} · ${esc(f.date)}</div>
          <p style="font-size:12.5px;color:var(--fg-2);margin:6px 0 10px;">${esc(f.detail)}</p>
          <div class="row" style="gap:8px;">
            <button class="mp-btn ghost sm grow" data-act="flowNo" data-v="${esc(f.id)}">驳回</button>
            <button class="mp-btn primary sm grow" data-act="flowOk" data-v="${esc(f.id)}">同意通过</button>
          </div>
        </div>`).join("") : empty("暂无待审批流程", "checkbox-circle-line"));
      } else if (tab === "meet") {
        body = sec("校内会议通知", oa.MEETINGS.filter(m => m.approval !== "已驳回" && m.status !== "已取消").map(m => `<div class="mp-card">
          <div class="row between"><b>${esc(m.title)}</b>${tag(m.status, m.status === "已结束" ? "ok" : m.status === "待审批" ? "warn" : "brand")}</div>
          <div class="muted mt4" style="font-size:12px;">${esc(m.date)} ${esc(m.slot)} · ${esc(m.room)}</div>
          <div class="row between mt8">
            <span class="muted" style="font-size:12px;">回执 ${m.confirmed}/${m.attendees} 人</span>
            ${m.status === "已结束" || m.status === "待审批" ? tag(m.status, m.status === "待审批" ? "warn" : "") : m.myConfirmed ? tag("已确认参会", "ok") : `<button class="mp-btn primary sm" data-act="meetOk" data-v="${esc(m.id)}">确认参会</button>`}
          </div>
        </div>`).join(""));
      } else if (tab === "rooms") {
        const rooms = oa.ROOMS || [];
        const rmTone = { "可用": "ok", "维护中": "warn", "已停用": "danger" };
        body = sec(`校内会议室（可用 ${rooms.filter(r => r.status === "可用").length}/${rooms.length} 间）`, rooms.map(r => {
          const booked = (oa.MEETINGS || []).filter(m => m.room === r.name && !["已结束", "已驳回", "已取消"].includes(m.status));
          return `<div class="mp-card">
            <div class="row between"><b>${esc(r.name)}</b><div class="row" style="gap:4px;">${tag(r.status, rmTone[r.status] || "")}${tag(r.cap + "人", "brand")}</div></div>
            <div class="muted mt4" style="font-size:12px;">${esc(r.building || "")} ${esc(r.floor || "")} · ${esc(r.type || "会议室")} · ${r.needApproval ? "需审批" : "免审即约"}</div>
            <div class="muted mt4" style="font-size:11.5px;">设备：${esc(r.equip)}</div>
            ${r.status !== "可用" ? `<div class="muted mt4" style="font-size:11.5px;color:var(--warn);">维护说明：${esc(r.note || "暂不可预约")}</div>` : ""}
            <div class="row between mt8">
              <span class="muted" style="font-size:11.5px;">近期预约 ${booked.length} 场 · 管理员 ${esc(r.manager || "党政办")}</span>
              ${r.status === "可用" ? `<button class="mp-btn primary sm" data-act="bookRoom" data-v="${esc(r.name)}">预约</button>` : tag(r.status, rmTone[r.status] || "")}
            </div>
          </div>`;
        }).join(""));
      } else {
        body = sec("自定义应用（动态加载自 PC 端）", mpCustoms.length
          ? cells(mpCustoms.map(m => ({ icon: m.icon || "apps-2-line", t: esc(m.name), s: esc((m.kind === "flow" ? "审批流程" : "数据台账") + " · " + (m.fields || []).length + " 字段 · " + (m.records || []).length + " 条记录"), go: "t-custom", p: { id: m.id } })))
          : empty("暂无发布到小程序的自定义模块，可在 PC 端「办公 OA → 自定义模块中心」开启", "apps-2-line"));
      }
      return `<div class="mp-pad">${seg([["todo", "待办", (todoFlows.length + todoDocs.length + myUnreadDocs.length) || ""], ["meet", "会议"], ["rooms", "会议室"], ["apps", "自定义", mpCustoms.length || ""]], tab, "tab", "block")}</div>${body}<div class="mp-gap"></div>`;
    },
    acts: {
      tab(el) { cur().params.k = el.dataset.v; refresh(); },
      bookRoom(el) {
        const roomName = el.dataset.v;
        const oa = D.OA;
        if (!oa || !oa.createRoomBooking) return;
        const slots = oa.ROOM_SLOTS || ["09:00-10:30", "10:30-12:00", "14:30-16:30", "16:30-18:00"];
        const d0 = DATA.fmtDate(DATA.TODAY), d1 = DATA.fmtDate(DATA.daysAgo(-1)), d2 = DATA.fmtDate(DATA.daysAgo(-2));
        sheet({
          title: `预约会议室 · ${roomName}`,
          body: `<div class="mp-form">
            ${field("会议主题", `<input class="mp-input" name="rtitle" placeholder="如：智能制造专业部教研例会">`, true)}
            ${field("使用日期", chips("rdate", [d0, d1, d2], d0), true)}
            ${field("预约时段", chips("rslot", slots, slots[0]), true)}
            ${field("预计人数", `<input class="mp-input num" name="rnum" value="18" inputmode="numeric">`, true)}
          </div>
          <button type="button" class="mp-btn primary block mt16" data-ok>提交预约</button>`,
          mount(m, ctx) {
            m.querySelector("[data-ok]").onclick = () => {
              const title = val(m, "rtitle");
              if (!title) return toast("请输入会议主题", "warn");
              const date = chipVal(m, "rdate") || d0;
              const slot = chipVal(m, "rslot") || slots[0];
              const attendees = Math.max(2, +val(m, "rnum") || 15);
              let res;
              selfEmit = true;
              try {
                res = oa.createRoomBooking({ title, room: roomName, date, slot, host: HT.name, applicant: HT.name, dept: HT.dept, attendees }, "小程序");
              } finally { selfEmit = false; }
              if (!res.ok) return toast(res.reason, "warn");
              ctx.close();
              sync("out", res.needApproval ? "提交会议室预约审批" : "预约校内会议室", `${roomName} · ${date} ${slot} · ${title}`, [pcT("办公 OA / 会议室管理", "oa/rooms")]);
              toast(res.needApproval ? "预约已提交，待党政办审批" : "会议室预约成功");
              refresh();
            };
          }
        });
      },
      flowOk(el) {
        const f = D.OA && D.OA.FLOWS.find(x => x.id === el.dataset.v); if (!f) return;
        f.status = "已通过"; f.node = "已完成"; f.logs.unshift({ time: now(), text: `${HT.name}（小程序）审批通过`, tone: "ok" });
        audit("OA流程审批通过", f.id);
        emit("oa:update", { type: "flow", flow: f }, "OA 流程通过", `${f.title}`, [pcT("办公 OA / 流程中心", "oa/flow")]);
        toast("已审批通过"); refresh();
      },
      flowNo(el) {
        const f = D.OA && D.OA.FLOWS.find(x => x.id === el.dataset.v); if (!f) return;
        f.status = "已驳回"; f.node = "已退回"; f.logs.unshift({ time: now(), text: `${HT.name}（小程序）驳回申请`, tone: "danger" });
        audit("OA流程驳回", f.id);
        emit("oa:update", { type: "flow", flow: f }, "OA 流程驳回", `${f.title}`, [pcT("办公 OA / 流程中心", "oa/flow")]);
        toast("已驳回"); refresh();
      },
      docSign(el) {
        const d = D.OA && D.OA.DOCS.find(x => x.id === el.dataset.v); if (!d) return;
        const actMap = { "待核稿": "review_ok", "会签中": "countersign_ok", "待签批": "approve_ok", "待用印": "seal_send", "待拟办": "propose_ok", "待批示": "instruct_send" };
        const act = actMap[d.status] || "approve_ok";
        selfEmit = true;
        try {
          D.OA.docAdvance(d, { action: act, actor: HT.name + "（小程序）", note: "手机端审核同意，按规范流转落实。" });
        } finally { selfEmit = false; }
        sync("out", `公文流转 · ${d.status}`, `${d.docNo} ${d.title}`, [pcT("办公 OA / 公文管理", "oa/doc")]);
        toast(`已流转至「${d.status}」`); refresh();
      },
      docReturn(el) {
        const d = D.OA && D.OA.DOCS.find(x => x.id === el.dataset.v); if (!d) return;
        selfEmit = true;
        try {
          D.OA.docAdvance(d, { action: "return_draft", actor: HT.name + "（小程序）", note: "请补充完善正文细节与附件后重新提交。" });
        } finally { selfEmit = false; }
        sync("out", "公文退回修改", `${d.docNo} ${d.title}`, [pcT("办公 OA / 公文管理", "oa/doc")]);
        toast("已退回拟稿人修改"); refresh();
      },
      docReceive(el) {
        const d = D.OA && D.OA.DOCS.find(x => x.id === el.dataset.v); if (!d) return;
        sheet({
          title: `签收公文 · ${d.docNo}`,
          body: `<div style="font-size:13.5px;font-weight:600;margin-bottom:10px;">${esc(d.title)}</div>
            <div class="mp-form">${field("签收与落实意见", `<textarea class="mp-input ta" name="reply">已签收阅知，将按要求向本班及教研组传达落实。</textarea>`, true)}</div>
            <button type="button" class="mp-btn primary block mt16" data-ok>确认签收</button>`,
          mount(m, ctx) {
            m.querySelector("[data-ok]").onclick = () => {
              const reply = val(m, "reply") || "已签收。";
              selfEmit = true;
              try { D.OA.docSignReceipt(d, HT.name, HT.dept, reply); } finally { selfEmit = false; }
              ctx.close();
              sync("out", "公文签收反馈", `${HT.name} 签收《${d.title.slice(0, 18)}…》`, [pcT("办公 OA / 公文管理", "oa/doc")]);
              toast("公文已签收"); refresh();
            };
          }
        });
      },
      docFwd(el) {
        const d = D.OA && D.OA.DOCS.find(x => x.id === el.dataset.v); if (!d) return;
        const peers = ["陈*强（智能制造专业部）", "李*文（智能制造专业部）", "罗*辉（智能制造专业部）", "钟*明（实训中心）", "教务科", "学生科"];
        sheet({
          title: `转发公文 · ${d.docNo}`,
          body: `<div class="mp-form">
            ${field("选择转发对象（多选）", chips("ftgt", peers, [peers[0]], true), true)}
            ${field("转发批示意见", `<textarea class="mp-input ta" name="fnote">请阅知并结合教学与班级实际抓好落实，完成后请及时签收。</textarea>`, true)}
          </div>
          <button type="button" class="mp-btn primary block mt16" data-ok>确认转发</button>`,
          mount(m, ctx) {
            m.querySelector("[data-ok]").onclick = () => {
              const targets = chipVal(m, "ftgt") || [];
              if (!targets.length) return toast("请至少选择 1 个转发对象", "warn");
              const note = val(m, "fnote") || "请阅知落实。";
              selfEmit = true;
              try { D.OA.docForward(d, { from: HT.name, fromDept: HT.dept, targets, note }); } finally { selfEmit = false; }
              ctx.close();
              sync("out", "手机端转发公文", `${HT.name} → ${targets.join("、")}`, [pcT("办公 OA / 公文管理", "oa/doc")]);
              toast(`已转发给 ${targets.length} 个对象`); refresh();
            };
          }
        });
      },
      meetOk(el) {
        const m = D.OA && D.OA.MEETINGS.find(x => x.id === el.dataset.v); if (!m) return;
        m.myConfirmed = true; m.confirmed++;
        audit("确认参加会议", m.id);
        emit("oa:update", { type: "meeting", meeting: m }, "会议参会回执", `${HT.name} 确认参加「${m.title}」`, [pcT("办公 OA / 会议管理", "oa/meeting")]);
        toast("已确认参会"); refresh();
      }
    }
  });
  page("t-custom", {
    title: "自定义应用", deps: /^(custom):/,
    render(p) {
      const mod = (D.CUSTOM_MODULES || []).find(m => m.id === p.id);
      if (!mod) return empty("该自定义模块已下线", "apps-2-line");
      const recs = mod.records || [];
      const ST = { "待审批": "accent", "已通过": "ok", "已驳回": "danger", "已登记": "brand" };
      const f0 = (mod.fields || [])[0], f1 = (mod.fields || [])[1], f2 = (mod.fields || [])[2];
      return `<div class="mp-pad">
        <div class="mp-card">
          <div class="row between"><b>${esc(mod.name)}</b>${tag("动态加载", "brand")}</div>
          <div class="muted mt4" style="font-size:12px;">${esc(mod.desc || "由 PC 端自定义模块中心动态发布至小程序前端")}</div>
        </div>
      </div>
      ${sec(`已提交记录（${recs.length}）`, recs.length ? recs.map(r => `<div class="mp-card">
        <div class="row between"><b>${esc((f0 && r[f0.key]) || r.id)}</b>${tag(r.status || "已登记", ST[r.status] || "")}</div>
        <div class="muted mt4" style="font-size:12px;">${[f1 && `${f1.label}：${r[f1.key] || "—"}`, f2 && `${f2.label}：${r[f2.key] || "—"}`].filter(Boolean).join(" · ")}</div>
        <div class="muted mt4" style="font-size:11px;">${esc(r.createdAt || "")} · 来源：${esc(r.source || "PC 端")}</div>
      </div>`).join("") : empty("暂无提交记录，点击下方按钮在线填报", "inbox-line"))}
      <div class="mp-gap"></div>`;
    },
    foot: p => {
      const mod = (D.CUSTOM_MODULES || []).find(m => m.id === p.id);
      return mod ? `<button class="mp-btn primary lg block" data-act="add">${icon("add-line")}${mod.kind === "flow" ? "发起申请" : "新增填报"} · ${esc(mod.name)}</button>` : "";
    },
    acts: {
      add(el, p) {
        const mod = (D.CUSTOM_MODULES || []).find(m => m.id === p.id); if (!mod) return;
        const fieldsHtml = (mod.fields || []).map(f => {
          const opts = (f.options || "").split(/[,，\n]/).map(s => s.trim()).filter(Boolean);
          let ctrl = `<input class="mp-input" name="${esc(f.key)}" placeholder="请输入${esc(f.label)}">`;
          if (f.type === "textarea") ctrl = `<textarea class="mp-input ta" name="${esc(f.key)}" placeholder="请输入${esc(f.label)}"></textarea>`;
          else if (f.type === "number") ctrl = `<input class="mp-input" type="number" name="${esc(f.key)}" placeholder="请输入数字">`;
          else if (f.type === "date") ctrl = `<input class="mp-input" type="date" name="${esc(f.key)}" value="${DATA.fmtDate(DATA.TODAY)}">`;
          else if (f.type === "select" || f.type === "radio") ctrl = sel(f.key, opts.length ? opts : ["选项一", "选项二"], opts[0] || "选项一");
          return field(f.label, ctrl, !!f.required);
        }).join("");
        sheet({
          title: `${mod.name} · 在线填报`,
          body: `<div class="mp-form">${fieldsHtml}</div><button class="mp-btn primary block mt16" data-ok>提交并同步 PC 端</button>`,
          mount(m, ctx) {
            m.querySelector("[data-ok]").onclick = () => {
              const data = {};
              for (const f of (mod.fields || [])) {
                const v = val(m, f.key);
                if (f.required && !v) return toast(`请填写「${f.label}」`, "warn");
                data[f.key] = v;
              }
              const rec = D.OA && D.OA.addCustomRecord(mod.id, data, "小程序");
              audit(`小程序提交·${mod.name}`, rec ? rec.id : mod.id);
              ctx.close(); toast("已提交，PC 端实时同步");
              sync("out", `自定义模块填报 · ${mod.name}`, `${rec ? rec.id : ""} 已同步至 PC 端台账`, [pcT(`自定义 / ${mod.name}`, `custom/${mod.id}`)]);
              refresh();
            };
          }
        });
      }
    }
  });
  page("t-new-repair", {
    title: "在线报修", deps: /^repair:/,
    render() {
      const f = S.tRepairForm || (S.tRepairForm = { place: "崇德楼 305", cat: "多媒体设备", desc: "", photo: false, scanned: "", when: "教学紧急" });
      const mine = D.REPAIRS.filter(o => o.reporter === HT.name).concat(S.tRepairs);
      const stTone = { 待派单: "warn", 待接单: "warn", 维修中: "brand", 待评价: "accent", 已完成: "ok" };
      return `<button class="mp-scan" data-act="scan">${icon("qr-scan-2-line")}<span><b>扫码报修</b><small>扫描教室多媒体、办公 IT 或实训室设备二维码，自动识别位置</small></span></button>
        <div class="mp-form card mt12">
          ${f.scanned ? `<div class="mp-scanned">${icon("checkbox-circle-line")}已识别：${esc(f.scanned)}</div>` : ""}
          ${field("报修位置", `<input class="mp-input" name="place" value="${esc(f.place)}"><div class="mp-quick">${["崇德楼 305", "实训中心 E101", "行政楼 201", "尚技楼 G303"].map(t => `<button type="button" data-act="qplace" data-v="${t}">${t}</button>`).join("")}</div>`, true)}
          ${field("报修类别", sel("cat", D.REPAIR_CATS, f.cat), true)}
          ${field("故障描述", `<textarea class="mp-input ta" name="desc" placeholder="如：投影仪开机无信号，影响下节实训课">${esc(f.desc)}</textarea><div class="mp-quick">${["投影仪无信号", "实训机床报警", "办公网络断线", "空调不制冷"].map(t => `<button type="button" data-act="qdesc" data-v="${t}">${t}</button>`).join("")}</div>`, true)}
          ${field("现场照片", `<div class="mp-photos"><button class="mp-photo ${f.photo ? "has" : ""}" data-act="photo">${f.photo ? `${icon("image-line")}<small>IMG_1508</small>` : icon("camera-line")}</button></div>`)}
          ${field("紧急程度", chips("when", ["教学紧急", "尽快", "今天下班前"], f.when || "教学紧急"))}
        </div>
        ${sec("我的报修", mine.length ? `<div class="mp-list">${mine.map(o => `<div class="mp-card mp-li"><div class="row between"><b>${esc(o.cat)}</b>${tag(o.status, stTone[o.status] || "")}</div><div class="mp-li-s">${esc(o.place)} · ${esc(o.desc)}</div><div class="mp-li-s num">${esc(o.id)} · ${esc(short(o.time))}${o.worker ? " · 维修：" + esc(o.worker) : ""}${o.score ? " · " + o.score + " 星" : ""}</div>${o.status === "待评价" ? `<div class="mp-li-op">${btn("满意度评价", "rate", "primary sm", `data-v="${esc(o.id)}"`)}</div>` : ""}</div>`).join("")}</div>` : empty("暂无报修"))}`;
    },
    foot: () => `<button class="mp-btn primary lg block" data-act="submit">提交报修</button>`,
    acts: {
      qplace(el, p, body) { keepTRepair(body); S.tRepairForm.place = el.dataset.v; refresh(); },
      qdesc(el, p, body) { keepTRepair(body); S.tRepairForm.desc = el.dataset.v; refresh(); },
      scan(el, p, body) {
        keepTRepair(body); toast("识别中", "loading");
        setTimeout(() => { Object.assign(S.tRepairForm, { place: "崇德楼 305", cat: "多媒体设备", scanned: "CD305-MM01 希沃智慧黑板" }); refresh(); toast("已识别教室设备"); }, 600);
      },
      photo(el, p, body) { keepTRepair(body); S.tRepairForm.photo = true; refresh(); },
      rate(el) { const o = D.REPAIRS.find(x => x.id === el.dataset.v); if (o) rateOrderSheet(o); },
      submit(el, p, body) {
        keepTRepair(body); const f = S.tRepairForm;
        if (!f.place || !f.desc) return toast("请填写位置和故障描述", "warn");
        const when = chipVal(body, "when") || "尽快";
        const order = {
          id: "BX" + (2026120600 + seq()), place: f.place, cat: f.cat, desc: f.desc,
          reporter: HT.name, phone: HT.phone, worker: "", status: "待派单", time: now(),
          overtime: false, score: null, source: "教师小程序报修", when,
          area: inferArea(f.place), trade: inferTrade(f.cat),
          limit: when === "教学紧急" || /实训|多媒体/.test(f.cat) ? 3 : 8,
          priority: when === "教学紧急" ? "紧急" : "普通",
          logs: [{ time: now(), text: `${HT.name}（教师）通过小程序提交报修：${f.desc}` }]
        };
        D.REPAIRS.unshift(order); audit("教师在线报修", order.id);
        msg("worker", "approve", "新报修工单待接单", `${order.place} · ${order.cat} · ${order.desc}`, "w-order", { id: order.id });
        emit("repair:update", { order }, "教师提交在线报修", `${order.id} · ${order.place} · ${order.desc}`, [pcT("后勤服务 / 报修工单", "svc/repair"), ckT("后勤 · 工单时效"), sysT("维修工端 · 待接单")]);
        S.tRepairForm = null; toast("报修已提交"); refresh(); bodyEl.scrollTop = 9999;
      }
    }
  });
  function keepTRepair(body) { if (S.tRepairForm) Object.assign(S.tRepairForm, { place: val(body, "place"), cat: val(body, "cat"), desc: val(body, "desc"), when: chipVal(body, "when") || S.tRepairForm.when }); }
  const ADJ_ST_MP = { dept_pending: ["待专业部审核", "warn"], edu_pending: ["待教务科审核", "accent"], approved: ["已通过", "ok"], rejected: ["已驳回", "danger"], cancelled: ["已撤回", ""] };
  const myAdjusts = () => (D.ADJUSTS || []).filter(a => a.applicant === HT.name || a.teacher === HT.name);
  page("t-timetable", {
    title: "我的课表", deps: /^course:adjust|^timetable:/,
    render: () => `<div class="mp-weeksw"><button data-act="wk" data-v="-1">${icon("arrow-left-s-line")}</button><b>第 ${S.ttWeek} 周</b>${S.ttWeek === SC.week ? tag("本周", "brand") : ""}<button data-act="wk" data-v="1">${icon("arrow-right-s-line")}</button></div>
      <div class="mp-card flush">${weekGrid(TTT, S.ttWeek, true)}</div><div class="mp-card">${stats([[14, "本周课时"], [3, "任教班级"], [myAdjusts().filter(a => a.status === "approved").length, "已生效调课"]])}</div>`,
    acts: { wk(el) { S.ttWeek = Math.min(20, Math.max(1, S.ttWeek + +el.dataset.v)); refresh(); }, crs(el) { crsSheet(TTT, el.dataset.v, true); } }
  });
  const SCORE_ROWS = (() => { const r = DATA.makeRng(606); return CLS_STU.map((s, i) => ({ ...s, usual: r.int(70, 98), exam: i === 11 || i === 27 ? "" : r.int(52, 98) })); })();
  page("t-score", {
    title: "成绩录入",
    render() {
      const done = S.scoreSubmitted;
      const missing = SCORE_ROWS.filter(s => s.exam === "").length;
      return `<div class="mp-card">${kv([["课程", "数控车削编程"], ["班级", `${esc(HT.cls)} · ${SCORE_ROWS.length} 人`], ["考试", "2026–2027 学年第一学期 期中"], ["计算规则", "总评 = 平时 40% + 期中 60%"]])}
          <div class="row between mt8">${done ? tag("已提交教务审核", "ok") : tag(missing ? `${missing} 人未录入` : "已全部录入", missing ? "warn" : "ok")}<span class="mp-li-s">截止 12-08</span></div></div>
        <div class="mp-card flush"><table class="mp-tbl score"><thead><tr><th>学生</th><th>平时</th><th>期中</th><th>总评</th></tr></thead><tbody>
          ${SCORE_ROWS.map((s, i) => { const t = s.exam === "" ? "" : Math.round(s.usual * 0.4 + s.exam * 0.6); return `<tr><td>${esc(s.name)}<small class="num">${s.no.slice(-2)}</small></td><td class="num">${s.usual}</td><td><input class="mp-input sm num ${s.exam === "" ? "empty" : ""}" data-i="${i}" value="${s.exam}" inputmode="numeric" ${done ? "disabled" : ""}></td><td class="num ${t !== "" && t < 60 ? "bad" : ""}" data-t="${i}">${t === "" ? "—" : t}</td></tr>`; }).join("")}
        </tbody></table></div>`;
    },
    after(body) {
      body.querySelectorAll("input[data-i]").forEach(inp => inp.addEventListener("input", () => {
        const s = SCORE_ROWS[+inp.dataset.i]; const v = inp.value.trim();
        s.exam = v === "" ? "" : Math.max(0, Math.min(100, +v || 0));
        inp.classList.toggle("empty", v === "");
        const t = s.exam === "" ? "" : Math.round(s.usual * 0.4 + s.exam * 0.6);
        const td = body.querySelector(`[data-t="${inp.dataset.i}"]`); td.textContent = t === "" ? "—" : t; td.classList.toggle("bad", t !== "" && t < 60);
      }));
    },
    foot: () => S.scoreSubmitted ? "" : `<div class="mp-foot2">${btn("暂存", "save", "ghost")}${btn("提交审核", "submit")}</div>`,
    acts: {
      save() { audit("暂存成绩", "数控车削编程 " + HT.cls); toast("已暂存"); },
      submit() {
        const missing = SCORE_ROWS.filter(s => s.exam === "");
        if (missing.length) return toast(`还有 ${missing.length} 名学生未录入：${missing.map(s => s.name).join("、")}`, "warn");
        dialog({ title: "提交审核", text: "提交后不可修改，如需更正须走教务科成绩更正流程。", okText: "提交", onOk() {
          S.scoreSubmitted = true; audit("提交成绩", "数控车削编程 " + HT.cls);
          const avg = SCORE_ROWS.reduce((s, r) => s + Math.round(r.usual * 0.4 + r.exam * 0.6), 0) / SCORE_ROWS.length;
          emit("score:submit", { course: "数控车削编程", cls: HT.cls, count: SCORE_ROWS.length, avg }, "成绩提交审核", `数控车削编程 · ${HT.cls} · ${SCORE_ROWS.length} 人 · 均分 ${avg.toFixed(1)}`, [pcT("教学教务 / 成绩管理", "edu/score")]);
          toast("已提交"); refresh();
        } });
      }
    }
  });
  page("t-adjust", {
    title: "调停课 / 代替课申请", deps: /^course:adjust|^room:/,
    render() {
      const courses = (D.COURSES && D.COURSES.length) ? D.COURSES : [
        { name: "艺术", dept: "全校公共", teachers: ["黄*婷", "李*文"] },
        { name: "英语", dept: "全校公共", teachers: ["谢*雅"] },
        { name: "数控车削编程与加工", dept: "智能制造专业部", teachers: [HT.name, "陈*强", "罗*辉"] },
        { name: "CAD/CAM 应用", dept: "智能制造专业部", teachers: ["罗*辉", "陈*强"] }
      ];
      const getCT = cn => (D.courseTeachers ? D.courseTeachers(cn) : ((courses.find(x => x.name === cn) || {}).teachers || [HT.name]));
      const initDay = 1, initBlk = 0; // 默认周二 1-2 节（艺术），便于演示对调周四 1-2 节英语或跨科替课
      const origCell = D.getTimetableCell ? D.getTimetableCell(HT.cls, SC.week, initDay, initBlk) : null;
      const initCourse = (origCell && courses.some(c => c.name === origCell.course)) ? origCell.course : (courses.find(c => c.name === "艺术") ? "艺术" : courses[0].name);
      const initTeachers = getCT(initCourse);
      const initTeacher = (origCell && origCell.course === initCourse && origCell.teacher) ? origCell.teacher.replace(/（.*?）/g, "") : (initTeachers[0] || HT.name);
      const allT = D.IM && D.IM.allTeachers ? D.IM.allTeachers() : [];
      const buildSubOpts = (cn, excl) => {
        const bound = getCT(cn).filter(n => n !== excl);
        const out = [["", "请选择代 / 替课教师"]];
        const seen = new Set([excl]);
        bound.forEach(n => { seen.add(n); out.push([n, `【本课授课推荐】${n}`]); });
        allT.filter(t => !seen.has(t.name)).slice(0, 14).forEach(t => { seen.add(t.name); out.push([t.name, `${t.name}（${t.dept}）`]); });
        return out;
      };
      const smartRoom = (clsName, courseName, kw = "") => {
        if (D.ROOMS && D.ROOMS.optionsForClass) return D.ROOMS.optionsForClass(clsName, { courseName, query: kw });
        const avail = (D.CLASSROOMS || []).filter(r => r.status === "可用");
        return { options: avail.map(r => ({ value: r.name, label: `${r.name} · ${r.type} · ${r.capacity}座` })), defaultRoom: avail[0] ? avail[0].name : "崇德楼 204", hrWarn: "", hiddenHomeroomCount: 0 };
      };
      const initSmart = smartRoom(HT.cls, initCourse, "");
      const roomOpts = initSmart.options.length
        ? initSmart.options.map(o => [o.value, o.label])
        : [["崇德楼 204", "【本班课室】崇德楼 204"], ["数控实训室 E101", "数控实训室 E101 · 45座"]];
      const clsOpts = DATA.CLASSES.filter(c => c.dept === HT.dept).slice(0, 8).map(c => [c.name, `${c.name}（${c.deptShort}）`]);
      const dayOpts = ["周一", "周二", "周三", "周四", "周五"].map((d, i) => [String(i), d]);
      const blkOpts = BLOCKS.slice(0, 4).map((b, i) => [String(i), b[0]]);
      const courseOpts = courses.map(c => [c.name, `${c.name}（${c.dept === "全校公共" ? "公共课" : c.dept.replace("专业部", "")}）`]);
      const list = myAdjusts();
      return `<div class="mp-form card">
          ${field("调整方式", chips("type", ["对调", "调至空节", "代课", "停课"], "对调"), true, "常规两节互换选「对调」；替上其他课且不动原排课选「代课 → 跨科替课」")}
          <div data-mp-adj-preview style="margin:6px 0 8px;"></div>
          ${field("涉及班级与原时段", `<div class="mp-dt">${sel("cls", clsOpts, HT.cls)}${sel("fromDay", dayOpts, String(initDay))}${sel("fromBlk", blkOpts, String(initBlk))}</div>`, true, "切换班级/原时段自动读取课表排课")}
          ${field("原课程（支持搜索）", `<input class="mp-input" name="courseQ" placeholder="输入课程名 / 专业部关键词实时筛选..." style="margin-bottom:6px;">${sel("course", courseOpts, initCourse)}`, true)}
          ${field("原授课教师（按课程联动）", sel("teacher", initTeachers.map(n => [n, `【本课授课】${n}`]), initTeacher), true, `已匹配「${esc(initCourse)}」${initTeachers.length} 位授课老师`)}
          <div data-sec-target>
            ${field("目标节次（对调 / 调至空节）", `<div class="mp-dt">${sel("toDay", dayOpts, "3")}${sel("toBlk", blkOpts, "0")}</div>`, true, "系统自动读取目标节次原排课并提示互换或冲突")}
          </div>
          <div data-sec-sub style="display:none;">
            ${field("代课方式（不动其他节次）", chips("subMode", ["同科代授", "跨科替课"], "同科代授"), true, "例：周四英语老师没空，请艺术老师来替上艺术课（周二原艺术课照常上）选「跨科替课」")}
            <div data-sec-subcourse style="display:none;">
              ${field("替上课程（跨科替课）", sel("subCourse", courseOpts, courses.some(c => c.name === "艺术") ? "艺术" : courses[0].name), true, "选定替上课程后自动筛选该课程授课教师")}
            </div>
            ${field("代 / 替课教师", sel("sub", buildSubOpts(initCourse, initTeacher), ""), true)}
          </div>
          <div data-sec-room>
            ${field("上课地点（置顶本班课室 + 公用场地）", `<div data-mp-hr-warn style="${initSmart.hrWarn ? "" : "display:none;"}margin-bottom:6px;padding:6px 8px;border-radius:6px;background:#fffbeb;border:1px solid #fde68a;color:#92400e;font-size:11.5px;">${esc(initSmart.hrWarn || "")}</div><input class="mp-input" name="roomQ" placeholder="输入房号 / 班名可按需检索借用他班空闲课室..." style="margin-bottom:6px;">${sel("room", roomOpts, initSmart.defaultRoom || roomOpts[0][0])}`, true, `精选 ${roomOpts.length} 间（本班课室 + 可用公用场地，已隐藏 ${initSmart.hiddenHomeroomCount} 间他班课室）`)}
          </div>
          <div data-sec-makeup style="display:none;">
            ${field("拟补课计划", `<input class="mp-input" name="makeupPlan" placeholder="例：第 15 周周三 7-8 节在本班课室补课">`, false)}
          </div>
          ${field("原因说明", `<textarea class="mp-input ta" name="reason" placeholder="请填写调课/对调/跨科替课原因"></textarea>`, true)}
        </div>
        ${sec(`申请记录（${list.length} 条 · 与 PC 后台实时同步）`, list.length ? cells(list.map(a => {
          const stI = ADJ_ST_MP[a.status] || [a.status, "warn"];
          const tpLbl = a.type === "代课" ? (a.subMode === "cross" ? "跨科替课" : "同科代授") : a.type;
          return {
            icon: "swap-line",
            t: `${esc(tpLbl)} · ${esc(a.course)} · ${esc(a.cls || "")}`,
            s: `${esc(a.from)} → ${esc(a.to)}${a.rejectReason ? ` · 驳回：${esc(a.rejectReason)}` : ""}`,
            r: tag(stI[0], stI[1])
          };
        })) : empty("暂无调停课记录"), "", "card")}`;
    },
    after(body) {
      const courses = (D.COURSES && D.COURSES.length) ? D.COURSES : [];
      const getCT = cn => (D.courseTeachers ? D.courseTeachers(cn) : [HT.name]);
      const allT = D.IM && D.IM.allTeachers ? D.IM.allTeachers() : [];
      const DAYS_MP = ["周一", "周二", "周三", "周四", "周五"];
      const cQ = body.querySelector("input[name='courseQ']");
      const cSel = body.querySelector("select[name='course']");
      const clsSel = body.querySelector("select[name='cls']");
      const fDaySel = body.querySelector("select[name='fromDay']");
      const fBlkSel = body.querySelector("select[name='fromBlk']");
      const tDaySel = body.querySelector("select[name='toDay']");
      const tBlkSel = body.querySelector("select[name='toBlk']");
      const tSel = body.querySelector("select[name='teacher']");
      const subCSel = body.querySelector("select[name='subCourse']");
      const subSel = body.querySelector("select[name='sub']");
      const rQ = body.querySelector("input[name='roomQ']");
      const rSel = body.querySelector("select[name='room']");
      const rWarn = body.querySelector("[data-mp-hr-warn]");
      const prevBox = body.querySelector("[data-mp-adj-preview]");
      const secTarget = body.querySelector("[data-sec-target]");
      const secSub = body.querySelector("[data-sec-sub]");
      const secSubC = body.querySelector("[data-sec-subcourse]");
      const secRoom = body.querySelector("[data-sec-room]");
      const secMakeup = body.querySelector("[data-sec-makeup]");
      const tHint = tSel && tSel.closest(".mp-fi") && tSel.closest(".mp-fi").querySelector(".mp-fi-h");
      const rHint = rSel && rSel.closest(".mp-fi") && rSel.closest(".mp-fi").querySelector(".mp-fi-h");

      const getType = () => chipVal(body, "type") || "对调";
      const getSubMode = () => chipVal(body, "subMode") || "同科代授";

      const syncSmartRooms = (fromQuery = false) => {
        if (!rSel) return;
        const clsName = (clsSel && clsSel.value) || HT.cls;
        const cn = (getType() === "代课" && getSubMode() === "跨科替课" && subCSel) ? subCSel.value : ((cSel && cSel.value) || "");
        const kw = (rQ && rQ.value.trim()) || "";
        if (D.ROOMS && D.ROOMS.optionsForClass) {
          const res = D.ROOMS.optionsForClass(clsName, { courseName: cn, query: kw });
          const filtered = kw
            ? res.options.filter(o => (o.label + o.value).toLowerCase().includes(kw.toLowerCase()))
            : res.options;
          rSel.innerHTML = filtered.length
            ? filtered.map(o => `<option value="${esc(o.value)}">${esc(o.label)}</option>`).join("")
            : `<option value="">未找到匹配场地（可清空搜索恢复本班+公用场地）</option>`;
          if (!fromQuery && res.defaultRoom && filtered.some(o => o.value === res.defaultRoom)) rSel.value = res.defaultRoom;
          if (rWarn) { rWarn.style.display = res.hrWarn ? "block" : "none"; rWarn.textContent = res.hrWarn || ""; }
          if (rHint) {
            rHint.textContent = kw
              ? `按「${kw}」检索到 ${filtered.length} 间可用场地（含可借用他班课室）`
              : `精选 ${filtered.length} 间（本班课室 + 可用公用场地，已隐藏 ${res.hiddenHomeroomCount} 间他班课室）`;
          }
        }
      };

      const syncSubTeachers = () => {
        if (!subSel) return;
        const isCross = getType() === "代课" && getSubMode() === "跨科替课";
        const cn = isCross && subCSel ? subCSel.value : (cSel ? cSel.value : "");
        const excl = isCross ? "" : (tSel ? tSel.value : "");
        const bound = getCT(cn).filter(n => n !== excl);
        const seen = new Set([excl]);
        const opts = [["", isCross ? "请选择替课教师" : "请选择代课教师"]];
        bound.forEach(n => { seen.add(n); opts.push([n, `【${isCross ? "替课" : "同科"}推荐】${n}`]); });
        allT.filter(t => !seen.has(t.name)).slice(0, 14).forEach(t => { seen.add(t.name); opts.push([t.name, `${t.name}（${t.dept}）`]); });
        subSel.innerHTML = opts.map(([v, l]) => `<option value="${esc(v)}">${esc(l)}</option>`).join("");
        if (isCross && bound.length) subSel.value = bound[0];
      };

      const syncOrigFromSlot = () => {
        if (!D.getTimetableCell || !clsSel || !fDaySel || !fBlkSel || !cSel || !tSel) return;
        const cell = D.getTimetableCell(clsSel.value, SC.week, +fDaySel.value, +fBlkSel.value);
        if (cell && cell.course) {
          const cleanC = cell.course.replace(/（.*?）/g, "");
          const cleanT = (cell.teacher || "").replace(/（.*?）/g, "");
          if (courses.some(c => c.name === cleanC)) {
            cSel.value = cleanC;
            const ts = getCT(cleanC);
            tSel.innerHTML = ts.map(n => `<option value="${esc(n)}">【本课授课】${esc(n)}</option>`).join("");
            tSel.value = ts.includes(cleanT) ? cleanT : (ts[0] || "");
            if (tHint) tHint.textContent = `已自动读取本节排课「${cleanC}」`;
          }
        }
      };

      const updatePreview = () => {
        const tp = getType();
        const sm = getSubMode();
        const isSub = tp === "代课";
        const isCross = isSub && sm === "跨科替课";
        if (secTarget) secTarget.style.display = (tp === "对调" || tp === "调至空节") ? "" : "none";
        if (secSub) secSub.style.display = isSub ? "" : "none";
        if (secSubC) secSubC.style.display = isCross ? "" : "none";
        if (secRoom) secRoom.style.display = tp !== "停课" ? "" : "none";
        if (secMakeup) secMakeup.style.display = tp === "停课" ? "" : "none";

        if (!prevBox) return;
        const clsName = (clsSel && clsSel.value) || HT.cls;
        const di = +(fDaySel && fDaySel.value || 0), bi = +(fBlkSel && fBlkSel.value || 0);
        const toDi = +(tDaySel && tDaySel.value || 0), toBi = +(tBlkSel && tBlkSel.value || 0);
        const cn = cSel ? cSel.value : "", tn = tSel ? tSel.value : "";
        const tgt = D.getTimetableCell ? D.getTimetableCell(clsName, SC.week, toDi, toBi) : null;

        if (tp === "对调") {
          prevBox.innerHTML = tgt
            ? `<div class="mp-banner" style="margin:0;background:#eff6ff;color:#1e3a8a;border:1px solid #bfdbfe;">${icon("exchange-line")}<span><b>双向对调：</b>${DAYS_MP[di]} ${BLOCKS[bi][0]}「${esc(cn)}」⇄ ${DAYS_MP[toDi]} ${BLOCKS[toBi][0]}「${esc(tgt.course)}（${esc(tgt.teacher)}）」，生效后两边互换。</span></div>`
            : `<div class="mp-banner warn" style="margin:0;">${icon("information-line")}<span>${DAYS_MP[toDi]} ${BLOCKS[toBi][0]} 当前为空节，建议直接切换为「调至空节」。</span></div>`;
        } else if (tp === "调至空节") {
          prevBox.innerHTML = tgt
            ? `<div class="mp-banner warn" style="margin:0;">${icon("alarm-warning-line")}<span>冲突：${DAYS_MP[toDi]} ${BLOCKS[toBi][0]} 原排「${esc(tgt.course)}（${esc(tgt.teacher)}）」，不可覆盖，请改选「对调」或另选空节。</span></div>`
            : `<div class="mp-banner ok" style="margin:0;">${icon("checkbox-circle-line")}<span>${DAYS_MP[toDi]} ${BLOCKS[toBi][0]} 当前空闲，单向移入后原节次置空。</span></div>`;
        } else if (tp === "代课") {
          const sc = isCross && subCSel ? subCSel.value : cn;
          const st = (subSel && subSel.value) || "待选老师";
          prevBox.innerHTML = isCross
            ? `<div class="mp-banner ok" style="margin:0;">${icon("swap-line")}<span><b>跨科替课（不调课）：</b>仅将 ${DAYS_MP[di]} ${BLOCKS[bi][0]}「${esc(cn)}」换由 ${esc(st)} 替上「${esc(sc)}」，替课教师原其它节次照常上！</span></div>`
            : `<div class="mp-banner" style="margin:0;background:#eff6ff;color:#1e3a8a;border:1px solid #bfdbfe;">${icon("user-follow-line")}<span><b>同科代授：</b>${DAYS_MP[di]} ${BLOCKS[bi][0]}「${esc(cn)}」由 ${esc(st)} 代上，不改动其他节次。</span></div>`;
        } else {
          prevBox.innerHTML = `<div class="mp-note" style="margin:0;">${icon("information-line")}暂停 ${DAYS_MP[di]} ${BLOCKS[bi][0]}「${esc(cn)}」，建议填写拟补课时间。</div>`;
        }
      };

      const syncTeachersByCourse = () => {
        if (!cSel || !tSel) return;
        const cn = cSel.value;
        const ts = getCT(cn);
        tSel.innerHTML = ts.map(n => `<option value="${esc(n)}">【本课授课】${esc(n)}</option>`).join("");
        if (ts.length) tSel.value = ts[0];
        if (tHint) tHint.textContent = `已匹配「${cn}」${ts.length} 位授课老师`;
        if (getType() === "代课" && getSubMode() === "同科代授") syncSubTeachers();
        syncSmartRooms(false);
        updatePreview();
      };

      const typeW = body.querySelector('.mp-chips[data-name="type"]');
      if (typeW) typeW.addEventListener("chip", () => { if (getType() === "代课") syncSubTeachers(); syncSmartRooms(false); updatePreview(); });
      const smW = body.querySelector('.mp-chips[data-name="subMode"]');
      if (smW) smW.addEventListener("chip", () => { syncSubTeachers(); syncSmartRooms(false); updatePreview(); });
      if (cQ && cSel && courses.length) {
        cQ.addEventListener("input", () => {
          const kw = cQ.value.trim().toLowerCase();
          const matched = kw ? courses.filter(c => (c.name + c.dept + (c.teachers || []).join("")).toLowerCase().includes(kw)) : courses;
          const prev = cSel.value;
          cSel.innerHTML = matched.length
            ? matched.map(c => `<option value="${esc(c.name)}">${esc(c.name)}（${esc(c.dept === "全校公共" ? "公共课" : c.dept.replace("专业部", ""))}）</option>`).join("")
            : `<option value="">未匹配到课程</option>`;
          if (matched.some(c => c.name === prev)) cSel.value = prev;
          if (matched.length) syncTeachersByCourse();
        });
      }
      if (cSel) cSel.addEventListener("change", syncTeachersByCourse);
      if (clsSel) clsSel.addEventListener("change", () => { syncOrigFromSlot(); syncSmartRooms(false); updatePreview(); });
      if (fDaySel) fDaySel.addEventListener("change", () => { syncOrigFromSlot(); updatePreview(); });
      if (fBlkSel) fBlkSel.addEventListener("change", () => { syncOrigFromSlot(); updatePreview(); });
      if (tDaySel) tDaySel.addEventListener("change", updatePreview);
      if (tBlkSel) tBlkSel.addEventListener("change", updatePreview);
      if (tSel) tSel.addEventListener("change", () => { if (getType() === "代课" && getSubMode() === "同科代授") syncSubTeachers(); updatePreview(); });
      if (subCSel) subCSel.addEventListener("change", () => { syncSubTeachers(); syncSmartRooms(false); updatePreview(); });
      if (subSel) subSel.addEventListener("change", updatePreview);
      if (rQ && rSel) rQ.addEventListener("input", () => syncSmartRooms(true));
      updatePreview();
    },
    foot: () => `<button class="mp-btn primary lg block" data-act="submit">提交专业部 / 教务科审核</button>`,
    acts: {
      submit(el, p, body) {
        const DAYS_MP = ["周一", "周二", "周三", "周四", "周五"];
        const courseName = val(body, "course"); if (!courseName) return toast("请选择原课程", "warn");
        const teacherName = val(body, "teacher") || HT.name;
        const roomName = val(body, "room");
        const reason = val(body, "reason"); if (!reason) return toast("请填写原因", "warn");
        const type = chipVal(body, "type") || "对调";
        const subModeVal = chipVal(body, "subMode") || "同科代授";
        const isCross = type === "代课" && subModeVal === "跨科替课";
        const subT = val(body, "sub");
        const subCourse = isCross ? val(body, "subCourse") : courseName;
        const di = +(val(body, "fromDay") || 0), bi = +(val(body, "fromBlk") || 0);
        const toDi = +(val(body, "toDay") || 0), toBi = +(val(body, "toBlk") || 0);
        const clsName = val(body, "cls") || HT.cls;
        const tgtCell = D.getTimetableCell ? D.getTimetableCell(clsName, SC.week, toDi, toBi) : null;

        if (type === "对调") {
          if (di === toDi && bi === toBi) return toast("对调的原节次与目标节次不能相同", "warn");
          if (!tgtCell) return toast("目标节次当前为空节，请切换为「调至空节」", "warn");
        }
        if (type === "调至空节") {
          if (di === toDi && bi === toBi) return toast("目标节次不能与原节次相同", "warn");
          if (tgtCell) return toast(`目标节次原排有「${tgtCell.course}」，请切换为「对调」两边互换`, "warn");
        }
        if (type === "代课" && !subT) return toast("请选择代 / 替课教师", "warn");
        if (type !== "停课" && !roomName) return toast("请选择上课地点", "warn");

        const clsObj = DATA.CLASSES.find(x => x.name === clsName);
        const makeupPlan = val(body, "makeupPlan");
        const nowT = now();
        const swapCourse = type === "对调" && tgtCell ? tgtCell.course.replace(/（.*?）/g, "") : "";
        const swapTeacher = type === "对调" && tgtCell ? tgtCell.teacher.replace(/（.*?）/g, "") : "";
        const swapRoom = type === "对调" && tgtCell ? tgtCell.room : "";
        const toTxt = type === "停课"
          ? `停课${makeupPlan ? `（${makeupPlan}）` : ""}`
          : type === "对调"
            ? `双向对调 ⇄ 第 ${SC.week} 周 ${DAYS_MP[toDi]} ${BLOCKS[toBi][0]} · ${swapCourse}（${swapTeacher}）`
            : type === "代课"
              ? (isCross ? `跨科替课：由 ${subT} 替上「${subCourse}」 · ${roomName}（不动其他节次）` : `同科代授：由 ${subT} 代授 · ${roomName}`)
              : `移至空节 → 第 ${SC.week} 周 ${DAYS_MP[toDi]} ${BLOCKS[toBi][0]} · ${roomName}`;
        const a = {
          id: "TK2026" + seq(), type, subMode: type === "代课" ? (isCross ? "cross" : "same") : "",
          cls: clsName, dept: (clsObj && clsObj.dept) || HT.dept,
          course: courseName, teacher: teacherName, applicant: HT.name,
          week: SC.week, day: di, block: bi,
          from: `第 ${SC.week} 周 ${DAYS_MP[di]} ${BLOCKS[bi][0]} · ${courseName}（${teacherName}）`,
          toWeek: SC.week, toDay: type === "代课" ? di : toDi, toBlock: type === "代课" ? bi : toBi,
          toRoom: type === "停课" ? "" : (roomName || ""),
          swapCourse, swapTeacher, swapRoom, peerConfirmed: type === "对调" || type === "代课",
          subTeacher: type === "代课" ? (subT || "") : "", subCourse: type === "代课" ? subCourse : "",
          to: toTxt, reason, makeupPlan: type === "停课" ? makeupPlan : "",
          source: "微信小程序", status: "dept_pending",
          deptReviewer: "", deptAt: "", eduReviewer: "", eduAt: "", rejectReason: "", time: nowT,
          logs: [{ time: nowT, text: `${HT.name} 通过微信小程序提交【${type === "代课" ? (isCross ? "跨科替课" : "同科代授") : type}】申请：${toTxt}` }]
        };
        D.ADJUSTS.unshift(a); audit("提交调停课申请", `${a.cls} ${a.course}`);
        emit("course:adjust", { adjust: a, action: "submit", teacher: HT.name }, `${type}申请`, `${a.cls} ${a.course} · ${a.to}`, [pcT("教学教务 / 调停课管理", "edu/adjust")]);
        toast("已提交审核，PC 调停课管理已同步"); refresh();
      }
    }
  });
  page("t-evalres", {
    title: "评教结果",
    render() {
      const dims = [["教学态度", 4.86], ["内容讲解", 4.71], ["实训指导", 4.82], ["课堂管理", 4.58], ["作业反馈", 4.63]];
      return `<div class="mp-card mp-moral"><div><small>2025–2026 学年第二学期综合评分</small><b class="num">4.72</b></div><div>${stats([["128", "参评人数"], ["96.2%", "参评率"], ["前 15%", "专业部排名"]])}</div></div>
        ${sec("分项得分", `<div class="mp-bars">${dims.map(([d, v]) => `<div><span>${d}</span><div class="mp-bar"><i style="width:${v / 5 * 100}%"></i></div><b class="num">${v.toFixed(2)}</b></div>`).join("")}</div>`, "", "card")}
        ${sec("学生意见（匿名）", cells([{ t: "实训课讲得很细，示范操作清楚。" }, { t: "希望多一些编程练习的时间。" }, { t: "安全要求严格，对我们很负责。" }]), "", "card")}`;
    }
  });
  page("t-leave", {
    title: "假条审批", deps: /^leave:/,
    render(p) {
      const k = p.k || "todo";
      const all = classLeaves();
      const groups = { todo: pendingTeacher(), parent: all.filter(l => l.parent === "pending"), done: all.filter(l => l.teacher !== "pending" || l.parent === "rejected") };
      const list = groups[k].sort((a, b) => (b.createdAt > a.createdAt ? 1 : -1));
      return `<div class="mp-sticky">${seg([["todo", "待审批", groups.todo.length], ["parent", "待家长确认"], ["done", "已处理"]], k, "k")}</div>
        ${list.length ? `<div class="mp-list">${list.map(l => { const [s, tone] = leaveState(l); return `<button class="mp-card mp-li" ${A("leave-detail", { id: l.id })}>
          <div class="row between"><b>${esc(l.name)} · ${esc(l.type)}</b>${tag(s, tone)}</div>
          <div class="mp-li-s num">${esc(short(l.start))} 至 ${esc(short(l.end))} · ${l.days} 天</div><div class="mp-li-s">${esc(l.reason)}</div></button>`; }).join("")}</div>` : empty(k === "todo" ? "没有待审批的假条" : "暂无记录")}`;
    },
    acts: { k(el) { cur().params.k = el.dataset.v; refresh(); } }
  });
  page("t-dorm", {
    title: "归寝考勤", deps: /^leave:/,
    render(p) {
      const k = p.k || "last";
      const boarders = CLS_STU.filter(s => s.dorm !== "走读");
      const out = classLeaves().filter(l => l.gate === "out");
      if (k === "tonight") {
        return `<div class="mp-sticky">${seg([["last", "12-03 晚"], ["tonight", "今晚"]], k, "k")}</div>
          <div class="mp-card">${stats([[boarders.length, "应归"], [out.filter(l => boarders.some(b => b.no === l.no)).length, "请假离校"], ["22:00", "统计开始"]])}</div>
          ${sec("已请假离校", out.length ? cells(out.map(l => ({ ava: l.name, t: esc(l.name), s: `${esc(l.type)} · 应于 <span class="num">${esc(short(l.end))}</span> 前返校`, r: tag("已出校", "brand"), go: "leave-detail", p: { id: l.id } }))) : empty("无"), "", "card")}
          <div class="mp-note">${icon("information-line")}22:00 起宿舍门禁自动统计，22:30 未归且无假条的学生将推送预警。</div>`;
      }
      const rooms = ROOMS.map(rm => ({ rm, list: boarders.filter(b => b.dorm === rm) }));
      return `<div class="mp-sticky">${seg([["last", "12-03 晚"], ["tonight", "今晚"]], k, "k")}</div>
        <div class="mp-card">${stats([[boarders.length, "应归"], [boarders.length - 1, "已归"], [1, "请假"], [0, "未归"]])}</div>
        ${rooms.map(r => sec(r.rm, `<div class="mp-dorm">${r.list.map((s, i) => { const lv = r.rm === "5栋405" && i === 2; return `<span class="${lv ? "lv" : ""}">${esc(s.name)}<small class="num">${lv ? "请假" : "21:" + pad(30 + (i * 7) % 28)}</small></span>`; }).join("")}</div>`, `<span class="mp-sec-ex">${r.list.length} 人</span>`, "card")).join("")}`;
    },
    acts: { k(el) { cur().params.k = el.dataset.v; refresh(); } }
  });
  const INS_ITEMS = [["内务", 30], ["卫生", 30], ["安全", 20], ["纪律", 20]];
  page("t-inspect", {
    title: "查寝打分",
    render(p) {
      const rm = p.rm || ROOMS[0];
      const f = p.f || (p.f = { 内务: 28, 卫生: 27, 安全: 20, 纪律: 19 });
      const total = INS_ITEMS.reduce((s, [k]) => s + f[k], 0);
      return `<div class="mp-pad0"><div class="mp-rooms">${ROOMS.map(r => `<button class="${r === rm ? "on" : ""}" data-act="rm" data-v="${r}">${r.slice(2)}${S.inspects[r] ? `<small class="num">${S.inspects[r].total}</small>` : `<small>未查</small>`}</button>`).join("")}</div></div>
        <div class="mp-card"><div class="row between"><b>${rm}</b><span class="mp-total"><b class="num">${total}</b> / 100</span></div>
          ${INS_ITEMS.map(([k, max]) => `<div class="mp-step"><span>${k}<small>满分 ${max}</small></span><div><button data-act="st" data-v="${k}--1">${icon("subtract-line")}</button><b class="num">${f[k]}</b><button data-act="st" data-v="${k}-1">${icon("add-line")}</button></div></div>`).join("")}</div>
        <div class="mp-form card">${field("发现问题", chips("issues", ["床铺不整", "垃圾未倒", "地面不洁", "违规电器", "物品乱放"], p.issues || [], true))}
          ${field("现场照片", `<div class="mp-photos"><button class="mp-photo ${p.photo ? "has" : ""}" data-act="photo">${p.photo ? `${icon("image-line")}<small>IMG_2031</small>` : icon("camera-line")}</button></div>`)}</div>`;
    },
    foot: () => `<button class="mp-btn primary lg block" data-act="submit">提交评分</button>`,
    acts: {
      rm(el, p) { p.rm = el.dataset.v; p.f = null; p.issues = []; p.photo = false; refresh(); },
      st(el, p, body) { p.issues = chipVal(body, "issues"); const [k, d] = el.dataset.v.split(/-(?=-?\d+$)/); const max = INS_ITEMS.find(x => x[0] === k)[1]; p.f[k] = Math.max(0, Math.min(max, p.f[k] + +d)); refresh(); },
      photo(el, p, body) { p.issues = chipVal(body, "issues"); p.photo = true; refresh(); },
      submit(el, p, body) {
        const rm = p.rm || ROOMS[0], issues = chipVal(body, "issues"), total = INS_ITEMS.reduce((s, [k]) => s + p.f[k], 0);
        S.inspects[rm] = { total, issues, date: DATA.fmtDate(DATA.TODAY).slice(5), by: HT.name };
        audit("查寝评分", `${rm} ${total} 分`);
        emit("dorm:inspect", { room: rm, total, issues, by: HT.name, time: now() }, "查寝评分", `${rm} · ${total} 分${issues.length ? " · " + issues.join("、") : ""}`, [pcT("宿舍管理 / 查寝评分", "dorm/check")]);
        toast(`${rm} 已提交`);
        const next = ROOMS.find(r => !S.inspects[r]);
        if (next) { p.rm = next; p.f = null; p.issues = []; p.photo = false; }
        refresh();
      }
    }
  });
  page("t-moral", {
    title: "德育录入", deps: /^moral:/,
    render() {
      const cats = [...new Set(D.MORAL_RULES.map(r => r.cat))];
      const rules = D.MORAL_RULES.filter(r => r.enabled);
      const recent = D.MORAL_RECORDS.filter(r => r.cls === HT.cls).slice(0, 6);
      return `<div class="mp-form card">
          ${field("学生", sel("no", CLS_STU.map(s => [s.no, `${s.name}（${s.no.slice(-2)} 号）`]), STU.no), true)}
          ${field("量化项目", `<select class="mp-input" name="rule">${cats.map(c => `<optgroup label="${c}">${rules.filter(r => r.cat === c).map(r => `<option value="${r.id}"${r.id === "R10" ? " selected" : ""}>${esc(r.name)}（${r.points > 0 ? "+" : ""}${r.points} / ${r.unit}）</option>`).join("")}</optgroup>`).join("")}</select>`, true, `<span data-pts></span>`)}
          ${field("情况说明", `<textarea class="mp-input ta" name="note" placeholder="如：拾金不昧，归还同学饭卡"></textarea>`, true)}
          ${field("佐证材料", `<div class="mp-photos"><button class="mp-photo" data-act="photo">${icon("camera-line")}</button></div>`)}
        </div>
        ${sec("本班最近记录", recent.length ? cells(recent.map(r => ({ t: `${esc(r.name)} · ${esc(r.item)}`, s: `${esc(r.by)} · <span class="num">${esc(short(r.time))}</span>`, r: `<b class="num ${r.points > 0 ? "plus" : "minus"}">${r.points > 0 ? "+" : ""}${r.points}</b>` }))) : empty("暂无记录"), "", "card")}
        <div class="mp-note">${icon("information-line")}量化项目与分值由学生科在 PC 端「量化规则」中配置。</div>`;
    },
    after(body) {
      const upd = () => { const r = D.MORAL_RULES.find(x => x.id === val(body, "rule")); body.querySelector("[data-pts]").innerHTML = r ? `分值 <b class="${r.points > 0 ? "plus" : "minus"}">${r.points > 0 ? "+" : ""}${r.points}</b> · 计入${esc(r.scope)}` : ""; };
      body.querySelector("[name=rule]").addEventListener("change", upd); upd();
    },
    foot: () => `<button class="mp-btn primary lg block" data-act="submit">提交</button>`,
    acts: {
      photo(el) { el.classList.add("has"); el.innerHTML = `${icon("image-line")}<small>IMG_3307</small>`; el.dataset.has = "1"; },
      submit(el, p, body) {
        const note = val(body, "note"); if (!note) return toast("请填写情况说明", "warn");
        const s = CLS_STU.find(x => x.no === val(body, "no")), r = D.MORAL_RULES.find(x => x.id === val(body, "rule"));
        const record = { id: "DY" + (202613000 + seq()), no: s.no, name: s.name, cls: HT.cls, dept: HT.dept, ruleId: r.id, cat: r.cat, item: r.name, points: r.points, by: "班主任 " + HT.name, time: now(), evidence: !!body.querySelector(".mp-photo.has"), note };
        D.MORAL_RECORDS.unshift(record); audit("德育量化录入", `${s.name} ${r.name} ${r.points}`);
        emit("moral:add", { record }, "德育量化录入", `${s.name} · ${r.name} ${r.points > 0 ? "+" : ""}${r.points}`, [pcT("学工德育 / 德育量化", "xg/moral"), pcT("文明班评比", "xg/civil"), pcT("一人一档", "stu/list")]);
        toast("已录入"); refresh();
      }
    }
  });
  page("t-psych", {
    title: "心理关注",
    render(p) {
      const list = [[CLS_STU[19], "一般关注", "2026-11-28", "情绪低落，已与家长沟通"], [CLS_STU[32], "一般关注", "2026-11-21", "宿舍人际关系紧张，已调解"]];
      return `<div class="mp-note warn">${icon("lock-line")}心理数据属于敏感信息，班主任仅可查看本班关注名单与干预记录，查看行为记入审计日志。</div>
        ${list.map(([s, lv, d, t], i) => `<div class="mp-card mp-li"><div class="row between"><b>${p.show ? esc(s.name) : esc(s.name.slice(0, 1)) + "**"}</b>${tag(lv, "warn")}</div><div class="mp-li-s">最近谈心：<span class="num">${d}</span> · ${p.show ? esc(t) : "内容已隐藏"}</div>${p.show ? `<div class="mp-li-op">${btn("新增谈心记录", "talk", "ghost sm", `data-v="${i}"`)}</div>` : ""}</div>`).join("")}
        ${p.show ? "" : `<div class="mp-pad"><button class="mp-btn ghost lg block" data-act="show">${icon("eye-line")}申请查看详情</button></div>`}
        ${S.psychLog.length ? sec("本次新增", cells(S.psychLog.map(x => ({ t: esc(x.name), s: esc(x.text), r: `<span class="num">${x.time.slice(11)}</span>` }))), "", "card") : ""}`;
    },
    acts: {
      show(el, p) { dialog({ title: "查看敏感信息", text: "本次查看将记入审计日志（操作人、时间、对象）。", okText: "继续查看", onOk() { p.show = true; audit("查看心理关注详情", HT.cls, "敏感数据访问留痕"); refresh(); } }); },
      talk(el) {
        const s = [CLS_STU[19], CLS_STU[32]][+el.dataset.v];
        sheet({ title: "谈心记录 · " + s.name, body: `<textarea class="mp-input ta" name="t" placeholder="谈话要点、学生状态、后续安排"></textarea><button class="mp-btn primary block mt12" data-ok>保存</button>`,
          mount(m, ctx) { m.querySelector("[data-ok]").onclick = () => { const t = val(m, "t"); if (!t) return toast("请填写内容", "warn"); S.psychLog.unshift({ name: s.name, text: t, time: now() }); audit("新增谈心记录", s.name, "内容仅心理中心与班主任可见"); ctx.close(); emit("psych:record", { no: s.no }, "谈心记录", `${s.name.slice(0, 1)}** · 内容加密存储`, [pcT("学工德育 / 干预记录", "xg/psy-record")]); toast("已保存"); refresh(); }; } });
      }
    }
  });
  page("t-risk", {
    title: "实习预警", deps: /^risk:/,
    render() {
      const list = classRisks();
      const lv = { high: ["高", "danger"], mid: ["中", "warn"], low: ["低", ""] }, st = { todo: ["待处置", "accent"], doing: ["跟进中", "brand"], closed: ["已结案", "ok"] };
      return list.length ? `<div class="mp-list">${list.map(r => `<button class="mp-card mp-li" ${A("t-risk-view", { id: r.id })}><div class="row between"><b>${esc(r.name)} · ${esc(r.week)}</b><span class="row">${tag(lv[r.level][0] + "风险", lv[r.level][1])}${tag(st[r.status][0], st[r.status][1])}</span></div>
          <div class="mp-li-s">${esc(r.company)}</div><div class="mp-li-s">${(r.hits || []).length ? "命中：" + esc(r.hits.join("、")) : esc(r.suggestion)}</div></button>`).join("")}</div>` : empty("本班暂无实习预警");
    }
  });
  page("t-risk-view", {
    title: "预警详情", deps: /^risk:/,
    render(p) {
      const r = D.RISKS.find(x => x.id === p.id); if (!r) return empty("记录不存在");
      return `<div class="mp-card"><div class="row between"><b>${esc(r.name)} · ${esc(r.cls)}</b>${tag(r.status === "closed" ? "已结案" : r.status === "doing" ? "跟进中" : "待处置", r.status === "closed" ? "ok" : "accent")}</div>${kv([["实习单位", esc(r.company)], ["周次", esc(r.week)], ["来源", esc(r.source || "AI 周记初审")], ["时间", `<span class="num">${esc(short(r.time))}</span>`]])}</div>
        ${sec("周记原文", `<div class="mp-card"><p class="mp-ai-tx">${markHits(r.text, r.hits)}</p></div>`)}
        ${sec("处置建议", `<div class="mp-card"><p class="mp-ai-tx">${esc(r.suggestion)}</p>${r.result ? `<div class="mp-li-s">回访结果：${esc(r.result)}</div>` : ""}</div>`)}`;
    },
    foot(p) { const r = D.RISKS.find(x => x.id === p.id); return r && r.status !== "closed" ? `<div class="mp-foot2">${r.status === "todo" ? btn("开始跟进", "doing", "ghost") : ""}${btn("登记回访并结案", "close")}</div>` : ""; },
    acts: {
      doing(el, p) { const r = D.RISKS.find(x => x.id === p.id); r.status = "doing"; r.owner = "班主任 · " + HT.name; audit("跟进实习预警", r.id); emit("risk:update", { risk: r }, "实习预警跟进", `${r.name} · 班主任 ${HT.name} 跟进`, [pcT("实习就业 / AI 风险队列", "intern/risk")]); refresh(); },
      close(el, p) {
        const r = D.RISKS.find(x => x.id === p.id);
        sheet({ title: "回访登记", body: `${chips("way", ["电话回访", "企业走访", "家长沟通"], "电话回访")}<textarea class="mp-input ta mt12" name="t" placeholder="回访结果">已电话联系学生与企业人事，确认本月补贴 12-10 发放，加班已调整为每周不超过 2 次。</textarea><button class="mp-btn primary block mt12" data-ok>结案</button>`,
          mount(m, ctx) { m.querySelector("[data-ok]").onclick = () => { r.status = "closed"; r.result = `${chipVal(m, "way")}：${val(m, "t")}`; r.owner = "班主任 · " + HT.name; r.closedAt = now(); audit("实习预警结案", r.id); ctx.close();
            emit("risk:update", { risk: r }, "实习预警结案", `${r.name} · ${chipVal(m, "way")}`, [pcT("实习就业 / AI 风险队列", "intern/risk"), ckT("安全预警 · 实习风险")]); toast("已结案"); refresh(); }; } });
      }
    }
  });
  page("t-fee", {
    title: "收缴统计",
    render() {
      const items = [["2027 年春季教材费", SC.students, 0.712], ["2026 年秋季住宿费", SC.boarders, 0.996], ["学生平安保险", SC.students, 0.981]];
      return `<div class="mp-card">${stats([[DATA.fmt(SC.students), "应缴人数"], ["3", "在收项目"], ["71.2%", "教材费缴费率", "accent"]])}</div>
        ${items.map(([n, base, r]) => sec(n, `<div class="mp-bars one"><div><span>已缴 ${DATA.fmt(Math.round(base * r))} / ${DATA.fmt(base)}</span><div class="mp-bar"><i style="width:${r * 100}%"></i></div><b class="num">${(r * 100).toFixed(1)}%</b></div></div>`, "", "card")).join("")}
        <div class="mp-note">${icon("information-line")}财务审核岗位授权可见；明细与对账在 PC 端「收费管理」处理。</div>`;
    },
    foot: () => `<button class="mp-btn primary lg block" data-act="remind">向未缴家长发送提醒</button>`,
    acts: { remind() { const n = Math.round(SC.students * 0.288); dialog({ title: "发送缴费提醒", text: `将向 ${DATA.fmt(n)} 名未缴学生家长推送教材费提醒。`, okText: "发送", onOk() { audit("发送缴费提醒", "教材费", `${n} 人`); emit("fee:remind", { item: "教材费", count: n }, "缴费提醒推送", `教材费 · ${DATA.fmt(n)} 人`, [pcT("收费管理 / 对账催缴", "fee/recon")]); toast("已发送"); } }); } }
  });
  const WORKERS = ["张师傅 · 水电综合", "李* · 空调", "何* · 网络", "邓* · 实训设备", "叶* · 木工门窗"];
  page("t-repair", {
    title: "报修派单", deps: /^repair:/,
    render(p) {
      const k = p.k || "待派单";
      const list = D.REPAIRS.filter(o => k === "维修中" ? (o.status === "维修中" || o.status === "待接单") : o.status === k).slice(0, 15);
      return `<div class="mp-sticky">${seg([["待派单", "待派单", D.REPAIRS.filter(o => o.status === "待派单").length], ["维修中", "处理中"], ["已完成", "已完成"]], k, "k")}</div>
        ${list.length ? `<div class="mp-list">${list.map(o => `<div class="mp-card mp-li"><div class="row between"><b>${esc(o.cat)}</b>${o.overtime ? tag("临近超时", "accent") : tag(o.status, o.status === "待派单" || o.status === "待接单" ? "warn" : o.status === "维修中" ? "brand" : "ok")}</div>
          <div class="mp-li-s">${esc(o.place)} · ${esc(o.desc)}</div><div class="mp-li-s num">${esc(o.id)} · ${esc(o.reporter)} · ${esc(short(o.time))}${o.worker ? " · " + esc(o.worker) : ""}</div>
          ${o.status === "待派单" ? `<div class="mp-li-op">${btn("派单", "assign", "primary sm", `data-v="${o.id}"`)}</div>` : ""}</div>`).join("")}</div>` : empty("暂无工单")}`;
    },
    acts: {
      k(el) { cur().params.k = el.dataset.v; refresh(); },
      assign(el) {
        const o = D.REPAIRS.find(x => x.id === el.dataset.v);
        sheet({ title: "派单 · " + o.id, body: `<div class="mp-li-s">${esc(o.place)} · ${esc(o.desc)}</div><div class="mp-form mt12">${field("维修人员", chips("w", WORKERS, /空调/.test(o.cat) ? WORKERS[1] : /网络|多媒体/.test(o.cat) ? WORKERS[2] : /实训/.test(o.cat) ? WORKERS[3] : WORKERS[0]))}${field("时限", chips("lim", ["2 小时", "4 小时", "24 小时"], "4 小时"))}</div><button class="mp-btn primary block mt16" data-ok>确认派单</button>`,
          mount(m, ctx) { m.querySelector("[data-ok]").onclick = () => { o.status = "待接单"; o.worker = chipVal(m, "w").split(" · ")[0]; o.dispatchAt = now(); o.limit = parseInt(chipVal(m, "lim"), 10) || 4; if (Array.isArray(o.logs)) o.logs.push({ time: now(), text: `后勤派单给 ${o.worker}，时限 ${o.limit} 小时` }); audit("报修派单", o.id, "维修人员 " + o.worker); ctx.close();
            msg("worker", "approve", "收到派单通知", `${o.place} · ${o.desc}，请及时接单。`, "w-order", { id: o.id });
            emit("repair:update", { order: o }, "报修派单", `${o.id} → ${o.worker}（待接单）`, [pcT("后勤服务 / 报修工单", "svc/repair"), ckT("后勤 · 工单时效"), sysT("维修工端 · 待接单")]); toast("已派单给 " + o.worker); refresh(); }; } });
      }
    }
  });
  page("t-contacts", {
    title: "通讯录", tab: true, deps: /^im:/,
    render(p) {
      mpContactMap.clear();
      const q = (p.q || "").trim().toLowerCase();
      const k = p.k || "classes"; // classes | teachers | managers | mentors
      const activeCls = p.cls || "";
      const dir = D.IM.staffDirectory({ personaKey: S.posts.head ? "ht" : "teacher", level: "class", cls: HT.cls, isTeacher: true, isHeadTeacher: S.posts.head });
      const match = c => !q || (c.name || "").toLowerCase().includes(q) || (c.role || "").toLowerCase().includes(q) || (c.dept || "").toLowerCase().includes(q) || (c.no || "").toLowerCase().includes(q) || (c.cls || "").toLowerCase().includes(q) || (c.phone || "").toLowerCase().includes(q);

      let bodyHtml = "";
      if (q) {
        const mgrs = dir.managers.filter(match);
        const tchs = dir.teachers.filter(match).slice(0, 20);
        const stus = [];
        dir.classes.forEach(c => c.students.forEach(s => { if (match(s) && stus.length < 24) stus.push(s); }));
        const mnts = dir.mentors.filter(match);
        if (mgrs.length) bodyHtml += sec(`管理人员（${mgrs.length}）`, `<div class="mp-cells">${mgrs.map(c => mpContactRow(c, "mgr")).join("")}</div>`);
        if (tchs.length) bodyHtml += sec(`全校教师（${tchs.length}）`, `<div class="mp-cells">${tchs.map(c => mpContactRow(c)).join("")}</div>`);
        if (stus.length) bodyHtml += sec(`所涉授课班级学生（${stus.length}）`, `<div class="mp-cells">${stus.map(c => mpContactRow(c)).join("")}</div>`);
        if (mnts.length) bodyHtml += sec(`企业导师（${mnts.length}）`, `<div class="mp-cells">${mnts.map(c => mpContactRow(c, "ent")).join("")}</div>`);
        if (!bodyHtml) bodyHtml = empty("未找到匹配的教师、管理人员或学生", "search-line");
      } else if (k === "classes") {
        if (activeCls) {
          const cObj = dir.classes.find(c => c.name === activeCls) || dir.classes[0];
          bodyHtml = `<div class="mp-pad0" style="display:flex;justify-content:space-between;align-items:center;gap:8px;">
              <button type="button" class="mp-btn ghost sm" data-act="backCls">${icon("arrow-left-s-line")}返回班级列表</button>
              <button type="button" class="mp-btn primary sm" ${A("t-new-group", { cls: cObj.name })}>${icon("group-line")}整班建群</button>
            </div>
            ${sec(`${cObj.name} 学生名单（${cObj.students.length} 人）`, `<div class="mp-cells">${cObj.students.map(s => mpContactRow(s)).join("")}</div>`, `<span class="mp-sec-ex">${esc(cObj.courseRole)}</span>`)}`;
        } else {
          bodyHtml = sec(`所涉及授课 / 管理班级（${dir.classes.length} 个班）`, cells(dir.classes.map(c => ({
            icon: "team-line", t: `${esc(c.name)} ${tag(c.size + " 人", "brand")}`,
            s: esc(c.courseRole), r: "查看学生", act: "openCls", v: c.name
          }))));
        }
      } else if (k === "teachers") {
        bodyHtml = sec(`全校教师（${dir.teachers.length} 人）`, `<div class="mp-cells">${dir.teachers.slice(0, 30).map(t => mpContactRow(t)).join("")}</div><div class="mp-center"><span class="mp-li-s">展示前 30 位教师，支持按姓名 / 专业部 / 手机号搜索全部 ${dir.teachers.length} 人</span></div>`);
      } else if (k === "managers") {
        bodyHtml = sec(`校领导与科室管理人员（${dir.managers.length} 人）`, `<div class="mp-cells">${dir.managers.map(m => mpContactRow(m, "mgr")).join("")}</div>`);
      } else {
        bodyHtml = sec(`合作企业带教导师（${dir.mentors.length} 人）`, `<div class="mp-cells">${dir.mentors.map(m => mpContactRow(m, "ent")).join("")}</div>`);
      }

      return `<div class="mp-sticky pad">
          <div class="mp-ct-bar">
            <div class="mp-search">${icon("search-line")}<input name="q" placeholder="搜索全校教师、管理人员或学生" value="${esc(p.q || "")}"></div>
            <button type="button" class="mp-btn primary sm" ${A("t-new-group")} style="flex:none;height:36px;padding:0 10px;">${icon("group-line")}建群</button>
          </div>
          <div class="mt8">${seg([["classes", "授课班级"], ["teachers", "全校教师"], ["managers", "管理人员"], ["mentors", "企业导师"]], k, "k", "sm")}</div>
        </div>
        ${cells([{ icon: "chat-3-line", t: "校企群聊与私信会话", s: `当前 ${D.IM.threads.length} 个会话 · 与 PC 后台实时同步`, r: tag("进入", "brand"), go: "s-intern-im" }])}
        ${bodyHtml}
        <div class="mp-gap"></div>`;
    },
    after(body) {
      const inp = body.querySelector("[name=q]");
      if (inp) inp.addEventListener("change", () => { cur().params.q = inp.value.trim(); refresh(); });
    },
    acts: {
      k(el) { cur().params.k = el.dataset.v; cur().params.cls = ""; refresh(); },
      openCls(el) { cur().params.cls = el.dataset.v; refresh(); },
      backCls() { cur().params.cls = ""; refresh(); },
      dm(el) { mpOpenDm(mpContactMap.get(el.dataset.v)); },
      tel(el) { mpOpenTel(mpContactMap.get(el.dataset.v)); }
    }
  });

  page("t-new-group", {
    title: "创建通讯群组",
    render(p) {
      const dir = D.IM.staffDirectory({ personaKey: S.posts.head ? "ht" : "teacher", level: "class", cls: HT.cls, isTeacher: true, isHeadTeacher: S.posts.head });
      if (!p._init) {
        p._init = true;
        p.gtitle = p.cls ? `${p.cls} · 师生协同群` : "";
        p.gkind = p.cls ? "班级群" : "校企实习群";
        p.pickedClasses = p.cls ? [p.cls] : [];
        p.pickedMembers = [];
        p.mcat = "teachers";
        p.mq = "";
      }
      const q = (p.mq || "").trim().toLowerCase();
      const pool = p.mcat === "managers"
        ? dir.managers.map(m => ({ val: `${m.name}（${m.dept}·${m.role}）`, name: m.name, sub: `${m.dept} · ${m.role}`, ava: "mgr" }))
        : p.mcat === "students"
          ? dir.classes.flatMap(c => c.students.slice(0, 12).map(s => ({ val: `${s.name}（${c.name}）`, name: s.name, sub: `${c.name} · ${s.no}`, ava: "" })))
          : p.mcat === "mentors"
            ? dir.mentors.map(m => ({ val: `${m.name}（${m.dept}）`, name: m.name, sub: `${m.dept} · ${m.role}`, ava: "ent" }))
            : dir.teachers.slice(0, 30).map(t => ({ val: `${t.name}（${t.dept}）`, name: t.name, sub: `${t.dept} · ${t.role}`, ava: "" }));
      const filtered = pool.filter(x => !q || x.name.toLowerCase().includes(q) || x.sub.toLowerCase().includes(q));
      const pickedSet = new Set(p.pickedMembers);
      return `<div class="mp-form card">
          ${field("群组名称", `<input class="mp-input" name="gtitle" value="${esc(p.gtitle || "")}" placeholder="如：24数控1班教学答疑群">`, true)}
          ${field("群组类型", `<div class="mp-chips">${["班级群", "校企实习群", "教研学科群", "专项工作群"].map(t => `<button type="button" class="mp-chip ${p.gkind === t ? "on" : ""}" data-act="gkind" data-v="${esc(t)}">${esc(t)}</button>`).join("")}</div>`, true)}
          ${field("按授课班级整班拉入（多选）", `<div class="mp-chips">${dir.classes.map(c => `<button type="button" class="mp-chip ${p.pickedClasses.includes(c.name) ? "on" : ""}" data-act="togCls" data-v="${esc(c.name)}">${esc(c.name)}（${c.size}人）</button>`).join("")}</div>`)}
        </div>
        <div class="mp-sec card">
          <div class="mp-sec-hd"><h4>搜索并多选群成员</h4><span class="mp-sec-ex">已单独选 ${p.pickedMembers.length} 人</span></div>
          <div class="mp-search" style="margin-bottom:8px;">${icon("search-line")}<input name="mq" placeholder="搜索教师、管理人员、学生或导师" value="${esc(p.mq || "")}"></div>
          <div style="margin-bottom:8px;">${seg([["teachers", "全校教师"], ["managers", "管理人员"], ["students", "班级学生"], ["mentors", "企业导师"]], p.mcat, "mcat", "sm")}</div>
          <div style="margin:0 -14px -12px;">${filtered.slice(0, 20).map(it => {
            const on = pickedSet.has(it.val);
            return `<button type="button" class="mp-pick-row ${on ? "on" : ""}" data-act="togMem" data-v="${esc(it.val)}">
              <span class="mp-pick-chk">${icon("check-line")}</span>
              ${avatar(it.name, "sm " + it.ava)}
              <span class="mp-cell-main"><span class="mp-cell-t">${esc(it.name)}</span><span class="mp-cell-s">${esc(it.sub)}</span></span>
            </button>`;
          }).join("") || empty("无匹配联系人", "search-line")}</div>
        </div>
        <div class="mp-gap"></div>`;
    },
    foot(p) {
      const clsCnt = (p.pickedClasses || []).length;
      const memCnt = (p.pickedMembers || []).length;
      return `<button type="button" class="mp-btn primary lg block" data-act="create">${icon("group-line")}确认创建群组（${clsCnt ? `${clsCnt} 个班 + ` : ""}${memCnt} 人）</button>`;
    },
    after(body) {
      const gt = body.querySelector("[name=gtitle]");
      if (gt) gt.addEventListener("input", () => { cur().params.gtitle = gt.value; });
      const mq = body.querySelector("[name=mq]");
      if (mq) mq.addEventListener("change", () => { cur().params.mq = mq.value.trim(); refresh(); });
    },
    acts: {
      gkind(el) { cur().params.gkind = el.dataset.v; refresh(); },
      mcat(el) { cur().params.mcat = el.dataset.v; refresh(); },
      togCls(el) {
        const list = cur().params.pickedClasses || (cur().params.pickedClasses = []);
        const v = el.dataset.v, i = list.indexOf(v);
        if (i >= 0) list.splice(i, 1); else list.push(v);
        refresh();
      },
      togMem(el) {
        const list = cur().params.pickedMembers || (cur().params.pickedMembers = []);
        const v = el.dataset.v, i = list.indexOf(v);
        if (i >= 0) list.splice(i, 1); else list.push(v);
        refresh();
      },
      create(el, p, body) {
        const title = (val(body, "gtitle") || p.gtitle || "").trim();
        if (!title) return toast("请填写群组名称", "warn");
        const pickedClasses = p.pickedClasses || [];
        const pickedMembers = p.pickedMembers || [];
        const dir = D.IM.staffDirectory({ personaKey: S.posts.head ? "ht" : "teacher", level: "class", cls: HT.cls, isTeacher: true, isHeadTeacher: S.posts.head });
        const clsMembers = [];
        let extra = 0;
        pickedClasses.forEach(cn => {
          const c = dir.classes.find(x => x.name === cn);
          if (c) {
            c.students.slice(0, 5).forEach(s => clsMembers.push(`${s.name}（${c.name}）`));
            extra += Math.max(0, (c.size || c.students.length) - Math.min(5, c.students.length));
          }
        });
        const all = [...new Set([...pickedMembers, ...clsMembers])];
        if (!all.length) return toast("请至少选择 1 个班级或 1 位群成员", "warn");
        let th;
        selfEmit = true;
        try {
          th = D.IM.createGroup({ title, kind: p.gkind || "校企实习群", creator: HT.name, members: all, memberCount: all.length + 1 + extra });
        } finally { selfEmit = false; }
        sync("out", "创建校企通讯群组", `${HT.name} 创建「${th.title}」（${th.memberCount} 人）`, [pcT("实习就业 / 校企通讯与通知", "intern/comm")]);
        toast(`已创建群组「${th.title}」`);
        S.stack.pop();
        go("s-intern-im", { tid: th.id });
      }
    }
  });

  // =========================================================
  //  家长端
  // =========================================================
  page("p-home", {
    title: "", brand: true, tab: true, deps: /^(leave|agreement|cms):/,
    render() {
      const pend = pendingParent();
      const pendAg = pendingParentAgree();
      const out = myLeaves().find(l => l.gate === "out");
      return `<div class="mp-hero"></div>
        <div class="mp-idcard child">${avatar(STU.name, "lg")}<div class="grow"><b>${esc(STU.name)}</b><span>${esc(STU.cls)} · 班主任 ${esc(HT.name)}</span>
          <div class="mp-child-io"><span>${icon("login-box-line")}今日入校 <b class="num">07:12</b></span><span>${out ? `${icon("logout-box-r-line")}请假离校 <b class="num">${esc((out.gateAt || "").slice(11))}</b>` : `${icon("map-pin-2-line")}在校`}</span></div></div>
          <button class="mp-idbtn" data-act="child">${icon("swap-line")}<span>切换</span></button></div>
        ${ticker()}
        ${(pend.length || pendAg.length) ? `<div class="mp-pending">
          ${pendAg.map(ag => `<div class="mp-pending-i agree"><div class="mp-pending-hd">${icon("contract-line")}<b>待签字 · 实习三方协议</b>${tag("待家长确认", "accent")}</div>
            <div class="mp-pending-bd"><b>${esc(ag.jobTitle)}</b><span>${esc(ag.company)}</span><span class="num">实习期：${esc(ag.start)} 至 ${esc(ag.end)}</span></div>
            <div class="mp-pending-ft"><button class="mp-btn ghost" ${A("p-agree", { id: ag.id })}>查看条款</button><button class="mp-btn primary" ${A("p-agree", { id: ag.id })}>去签字确认</button></div></div>`).join("")}
          ${pend.map(l => `<div class="mp-pending-i"><div class="mp-pending-hd">${icon("file-list-3-line")}<b>待确认假条</b>${tag("待确认", "accent")}</div>
            <div class="mp-pending-bd"><b>${esc(l.type)} · ${l.days} 天</b><span class="num">${esc(short(l.start))} 至 ${esc(short(l.end))}</span><span>${esc(l.reason)}</span></div>
            <div class="mp-pending-ft"><button class="mp-btn ghost" ${A("leave-detail", { id: l.id })}>查看详情</button><button class="mp-btn primary" data-act="ok" data-v="${l.id}">确认请假</button></div></div>`).join("")}
        </div>` : ""}
        ${sec("家校服务", grid([
          ["考勤", "calendar-check-line", "p-attend"], ["德育", "medal-line", "p-moral"], ["成绩", "bar-chart-box-line", "p-score"], ["缴费", "wallet-3-line", "p-fee", S.bills.filter(b => !b.paid).length || ""],
          ["充值", "bank-card-line", "p-recharge"], ["假条", "file-list-3-line", "p-leaves"], ["三方协议", "contract-line", "p-agree", pendAg.length || ""], ["联系老师", "phone-line", "p-contact"]
        ]), "", "card")}
        ${sec("最近动态", cells(S.msgs.parent.slice(0, 3).map(m => ({ icon: m.kind === "alert" ? "alarm-warning-line" : "checkbox-multiple-line", t: esc(m.title), s: esc(m.text), r: `<span class="num">${esc(short(m.time).slice(6))}</span>`, go: m.go && PAGES[m.go] ? m.go : null, p: m.p, arrow: !!(m.go && PAGES[m.go]) }))), "", "card")}
        <div class="mp-gap"></div>`;
    },
    acts: {
      child() { sheet({ title: "切换孩子", body: cells([{ ava: STU.name, t: esc(STU.name), s: esc(STU.cls), r: tag("当前", "brand") }, { icon: "user-add-line", t: "绑定其他孩子", s: "需孩子学号与身份证后 6 位", act: "bind" }]), mount(m, ctx) { on(m, "click", "[data-act=bind]", () => { ctx.close(); dialog({ title: "绑定孩子", text: "请联系班主任获取绑定码，或在孩子的小程序「我的 · 家长绑定」中发起邀请。", noCancel: true, okText: "知道了" }); }); } }); },
      ok(el) { PAGES["leave-detail"].acts.pOk(el, { id: el.dataset.v }); }
    }
  });
  page("p-agree", {
    title: "三方协议", deps: /^agreement:/,
    render(p) {
      const list = childAgrees();
      if (!list.length) return empty("暂无孩子的三方实习协议", "contract-line");
      const ag = (p.id && list.find(x => x.id === p.id)) || list.find(x => x.status === "待家长确认") || list[0];
      p.id = ag.id;
      const steps = [
        { label: "学生本人确认", meta: ag.studentSigned ? `${esc(ag.name)} 已确认 · ${esc(short(ag.createdAt))}` : "待学生确认", state: ag.studentSigned ? "done" : "cur" },
        { label: "监护人签字确认", meta: ag.parentSigned ? `${esc(PAR.name)}（${esc(PAR.rel)}）已微信签字${ag.parentSignedAt ? " · " + esc(short(ag.parentSignedAt)) : ""}` : "等待监护人阅读安全条款并签字", state: ag.parentSigned ? "done" : ag.studentSigned ? "cur" : "" },
        { label: "企业电子盖章与责任险", meta: ag.companySigned ? `${esc(ag.company)} 已盖章${ag.insurance ? " · " + esc(ag.insurance) : ""}` : "待企业 Web 端盖章并上传责任险保单", state: ag.companySigned ? "done" : ag.parentSigned ? "cur" : "" },
        { label: "招就科备案生效", meta: ag.schoolFiled ? "已归档进实习批次，正式生效" : "企业盖章后提交学校备案", state: ag.schoolFiled ? "done" : ag.companySigned ? "cur" : "" }
      ];
      return `${list.length > 1 ? `<div class="mp-pad0">${seg(list.map(x => [x.id, `${x.id.slice(-4)} · ${x.status}`]), ag.id, "pick", "sm")}</div>` : ""}
        <div class="mp-card mp-doc-hd">
          <div class="row between"><b>顶岗实习三方协议</b>${tag(ag.status, agreeTone(ag.status))}</div>
          ${kv([
            ["协议编号", `<span class="num">${esc(ag.id)}</span>`],
            ["实习学生", `${esc(ag.name)} · ${esc(ag.cls)}`],
            ["实习单位", esc(ag.company)],
            ["实习岗位", esc(ag.jobTitle)],
            ["企业导师", esc(ag.mentor || "待企业分配")],
            ["实习期限", `<span class="num">${esc(ag.start)} 至 ${esc(ag.end)}</span>`],
            ["实习责任险", ag.insurance ? tag("已投保", "ok") + " " + esc(ag.insurance) : "待企业盖章时上传保单"]
          ])}
        </div>
        ${sec("安全与权益条款", `<div class="mp-card mp-clauses">
          <p>1. 严格执行每日不超过 8 小时工作制，不安排未成年学生加班、夜班及高危作业。</p>
          <p>2. 实习单位须提供岗前安全培训、必要劳动防护用品，并依法投保学生实习责任险。</p>
          <p>3. 实习补贴按月足额发放，学生可通过小程序打卡与周记向学校指导教师实时反馈在岗情况。</p>
          <p>4. 遇安全隐患、岗位不符或违约情形，监护人与学校可随时启动解除协议及退岗重派流程。</p>
        </div>`)}
        ${sec("四方签署进度", `<div class="mp-card">${vsteps(steps)}</div>`)}
        ${ag.parentSigned ? `<div class="mp-note">${icon("shield-check-line")}监护人 ${esc(PAR.name)}（${esc(PAR.rel)}）已完成微信实名签字，协议已实时流转至企业端与学校招就科。</div>` : `<div class="mp-note warn">${icon("information-line")}中职在岗实习须经法定监护人知情同意，请核对单位、岗位与期限后签字确认。</div>`}`;
    },
    foot(p) {
      const ag = childAgrees().find(x => x.id === p.id) || childAgrees()[0];
      return ag && !ag.parentSigned && ag.status === "待家长确认" ? `<button class="mp-btn primary lg block" data-act="sign">${icon("shield-check-line")}微信监护人签字确认</button>` : "";
    },
    acts: {
      pick(el, p) { p.id = el.dataset.v; refresh(); },
      sign(el, p) {
        const ag = childAgrees().find(x => x.id === p.id) || childAgrees()[0]; if (!ag) return;
        sheet({
          title: "微信监护人实名签字",
          body: `<div class="mp-sign-box">
            ${kv([["监护人", `${esc(PAR.name)}（${esc(PAR.rel)}）`], ["实名手机号", `<span class="num">${esc(PAR.phone)}</span>`], ["学生", `${esc(ag.name)} · ${esc(ag.cls)}`], ["实习单位", esc(ag.company)], ["实习岗位", esc(ag.jobTitle)]])}
            <div class="mp-sign-pad"><span>电子签章预览</span><b>${esc(PAR.fullName)}</b><small class="num">微信实名核验 · ${DATA.fmtDate(DATA.TODAY)}</small></div>
            <p class="mp-sheet-tip">本人作为未成年学生法定监护人，已知晓上述实习岗位、期限与安全条款，同意学生赴该企业参加顶岗实习。</p>
            <button class="mp-btn primary lg block mt12" data-ok>${icon("check-line")}确认签字并提交企业盖章</button>
          </div>`,
          mount(m, ctx) {
            m.querySelector("[data-ok]").onclick = () => {
              ag.parentSigned = true; ag.parentSignedAt = now(); ag.status = "待企业盖章";
              audit("家长监护人签字三方协议", `${ag.id} ${ag.name}`);
              msg("student", "approve", "家长已签三方协议", `${ag.company} · ${ag.jobTitle}，已流转至企业盖章。`, "s-jobs", { k: "mine" });
              msg("mentor", "approve", "三方协议待企业盖章", `${ag.name}（${ag.cls}）家长已签字，请盖章并上传责任险。`, "m-agree");
              ctx.close();
              emit("agreement:sign", { agreement: ag, no: ag.no, company: ag.company, by: "parent" }, "监护人签字三方协议", `${ag.id} · ${ag.name} → 待企业盖章`, [entT("三方协议盖章"), pcT("实习就业 / 三方协议", "intern/agreement")]);
              toast("监护人已签字"); refresh();
            };
          }
        });
      }
    }
  });
  page("p-leaves", {
    title: "假条记录", deps: /^leave:/,
    render: () => myLeaves().length ? `<div class="mp-list">${myLeaves().map(l => { const [s, tone] = leaveState(l); return `<button class="mp-card mp-li" ${A("leave-detail", { id: l.id })}><div class="row between"><b>${esc(l.type)} · ${l.days} 天</b>${tag(s, tone)}</div><div class="mp-li-s num">${esc(short(l.start))} 至 ${esc(short(l.end))}</div><div class="mp-li-s">${esc(l.reason)}</div></button>`; }).join("")}</div>` : empty("暂无假条")
  });
  page("p-attend", {
    title: "考勤",
    render() {
      const st = { 1: "ok", 2: "ok", 3: "ok", 4: "leave" };
      const nov = { 9: "late", 20: "leave" };
      const first = new Date(2026, 11, 1).getDay(); // 周二
      const cellsHtml = [];
      for (let i = 0; i < (first + 6) % 7; i++) cellsHtml.push(`<span></span>`);
      for (let d = 1; d <= 31; d++) { const wd = new Date(2026, 11, d).getDay(); cellsHtml.push(`<span class="${d <= 4 ? st[d] : wd === 0 || wd === 6 ? "off" : "future"} ${d === 4 ? "today" : ""}"><b class="num">${d}</b></span>`); }
      return `<div class="mp-card">${stats([["18", "本月应到（天）"], ["3", "已到"], ["1", "请假"], ["0", "迟到"]])}</div>
        ${sec("2026 年 12 月", `<div class="mp-cal"><div class="mp-cal-h">${"一二三四五六日".split("").map(x => `<span>${x}</span>`).join("")}</div><div class="mp-cal-b">${cellsHtml.join("")}</div>
          <div class="mp-cal-lg"><span><i class="ok"></i>正常</span><span><i class="leave"></i>请假</span><span><i class="late"></i>迟到</span></div></div>`, "", "card")}
        ${sec("今日出入", cells([["14:10", "南门闸机 · 出校（事假）"], ["07:12", "南门闸机 · 入校"], ["07:05", "5栋宿舍门禁 · 出寝"]].map(r => ({ icon: "door-open-line", t: esc(r[1]), r: `<span class="num">${r[0]}</span>` }))), "", "card")}
        <div class="mp-note">${icon("information-line")}上月迟到 ${Object.values(nov).filter(x => x === "late").length} 次、请假 ${Object.values(nov).filter(x => x === "leave").length} 次。</div>`;
    }
  });
  page("p-moral", {
    title: "德育表现", deps: /^moral:/,
    render() {
      const recs = D.MORAL_RECORDS.filter(r => r.no === STU.no).map(r => ({ item: r.item, points: r.points, by: r.by, time: r.time })).concat(MY_MORAL);
      return `<div class="mp-card mp-moral"><div><small>本学期德育量化分</small><b class="num">${moralScore()}</b></div><div>${stats([["5 / 46", "班级排名"], ["92", "宿舍评分"], ["良好", "操行等级"]])}</div></div>
        ${sec("加扣分记录", cells(recs.map(r => ({ t: esc(r.item), s: `${esc(r.by)} · <span class="num">${esc(short(r.time))}</span>`, r: `<b class="num ${r.points > 0 ? "plus" : "minus"}">${r.points > 0 ? "+" : ""}${r.points}</b>` }))), "", "card")}`;
    }
  });
  page("p-score", {
    title: "成绩",
    render() {
      const rows = GRADES["2025–2026 学年第二学期"];
      return `<div class="mp-card">${kv([["学期", "2025–2026 学年第二学期"], ["加权平均分", "79.9"], ["班级排名", "12 / 46"]])}</div>
        <div class="mp-card flush"><table class="mp-tbl"><thead><tr><th>课程</th><th>总评</th></tr></thead><tbody>${rows.map(r => `<tr><td>${esc(r[0])}${r[3] ? " " + tag("补考 " + r[3], "warn") : ""}</td><td class="num ${r[2] < 60 ? "bad" : ""}">${r[2]}</td></tr>`).join("")}</tbody></table></div>
        <div class="mp-note">${icon("information-line")}本学期期末成绩将于 2027-01 发布，发布后推送通知。</div>`;
    }
  });
  page("p-fee", {
    title: "缴费",
    render() {
      return `<div class="mp-list">${S.bills.map(b => `<div class="mp-card mp-li"><div class="row between"><b>${esc(b.name)}</b>${b.paid ? tag("已缴", "ok") : tag("待缴", "accent")}</div>
          <div class="row between"><span class="mp-li-s">${b.paid ? "缴费时间 " + esc(b.at) : "截止 " + esc(b.due)}</span><b class="num mp-amt">¥${money(b.amt)}</b></div>
          <div class="mp-li-op">${b.paid ? btn("电子票据", "receipt", "ghost sm", `data-v="${b.id}"`) : btn("立即缴费", "pay", "primary sm", `data-v="${b.id}"`)}</div></div>`).join("")}</div>
        <div class="mp-note">${icon("information-line")}收款方为${esc(SC.name)}，缴费后自动开具财政电子票据。</div>`;
    },
    acts: {
      pay(el) { const b = S.bills.find(x => x.id === el.dataset.v); wxPay(b.amt, b.name + " · " + STU.name, () => { b.paid = true; b.at = DATA.fmtDate(DATA.TODAY); audit("家长缴费", b.name, "金额 " + b.amt + " 元"); emit("fee:pay", { bill: b, no: STU.no }, "家长缴费", `${STU.name} · ${b.name} ¥${money(b.amt)}`, [pcT("收费管理 / 缴费明细", "fee/detail"), ckT("收费 · 实时到账")]); refresh(); }); },
      receipt(el) { const b = S.bills.find(x => x.id === el.dataset.v); sheet({ title: "电子票据", body: kv([["票据名称", "广东省非税收入电子票据"], ["项目", esc(b.name)], ["金额", `¥${money(b.amt)}`], ["缴款人", esc(STU.name)], ["开票日期", esc(b.at)]]) }); }
    }
  });
  page("p-recharge", {
    title: "校园卡充值",
    render: () => `<div class="mp-card">${kv([["持卡人", `${esc(STU.name)} · ${esc(STU.cls)}`], ["卡号", `<span class="num">${esc(S.card.no)}</span>`], ["当前余额", `<b class="num mp-amt">¥${money(S.card.balance)}</b>`], ["卡状态", S.card.lost ? tag("已挂失", "danger") : tag("正常", "ok")]])}</div>
      ${sec("最近消费", cells(S.card.flows.filter(f => f.kind === "out").slice(0, 5).map(f => ({ t: esc(f.t), s: `<span class="num">${esc(f.time)}</span>`, r: `<span class="num">${money(f.amt)}</span>` }))), "", "card")}`,
    foot: () => `<button class="mp-btn primary lg block" data-act="go">充值</button>`,
    acts: { go() { doRecharge("parent"); } }
  });
  page("p-contact", {
    title: "联系班主任",
    render() {
      S.parentMsgs = S.parentMsgs || [{ me: false, t: "林*宇家长您好，本周实习周记已按时提交，表现良好。", time: "12-01 18:30" }];
      return `<div class="mp-card mp-li">${avatar(HT.name, "lg")}<div class="grow"><b>${esc(HT.name)}</b><div class="mp-li-s">${esc(HT.cls)} 班主任 · ${esc(HT.phone)}</div></div><button class="mp-btn ghost sm" data-act="call">${icon("phone-line")}拨打</button></div>
        ${sec("家校留言", `<div class="mp-chat">${S.parentMsgs.map(m => `<div class="mp-bub ${m.me ? "me" : ""}">${m.me ? "" : avatar(HT.name, "sm")}<div>${esc(m.t)}<small class="num">${esc(m.time)}</small></div></div>`).join("")}</div>`)}`;
    },
    foot: () => `<div class="mp-chat-in"><input class="mp-input" name="q" placeholder="给班主任留言"><button class="mp-btn primary" data-act="send">${icon("send-plane-line")}</button></div>`,
    acts: {
      call() { dialog({ title: HT.name, text: "将通过校内虚拟号拨打班主任电话。", okText: "呼叫", onOk: () => toast("正在呼叫", "text") }); },
      send() { const inp = footEl.querySelector("[name=q]"); const t = inp.value.trim(); if (!t) return; S.parentMsgs.push({ me: true, t, time: DATA.fmtDate(DATA.TODAY).slice(5) + " " + hm() }); msg("teacher", "approve", "家长留言", `${PAR.name}：${t}`, "t-contacts"); audit("家长留言", HT.name); sync("out", "家校留言", `${PAR.name} → 班主任 ${HT.name}`, [sysT("教师端 · 消息中心")]); renderChrome(); refresh(); }
    }
  });

  // =========================================================
  //  企业导师端（每个入口为独立页面）
  // =========================================================
  const diaryOf = s => {
    if (s.no === STU.no) { const r = myDiary(); return r ? { text: r.text, score: r.score, level: r.level, hits: r.hits || [], time: r.time } : null; }
    const r = DATA.makeRng(+s.no.slice(-4) + 9); if (r.chance(0.25)) return null;
    return { text: r.pick(["本周跟师傅学习加工中心换刀与对刀，完成 4 批次零件粗加工，掌握了量具的使用。", "本周在质检工位学习三坐标测量，独立完成 20 件产品的尺寸检测并填写报告。", "本周学习了 G 代码编程与仿真，在师傅指导下完成两个零件的程序编写和试切。"]), score: r.int(82, 95), level: "low", hits: [], time: "2026-12-0" + r.int(2, 4) + " 20:" + pad(r.int(0, 59)) };
  };
  const diaryTodo = () => M_INTERNS.filter(s => diaryOf(s) && !S.reviewed[s.no]);
  page("m-home", {
    title: "", brand: true, tab: true, deps: /^(risk|job|agreement|cms):/,
    render() {
      const onTime = M_INTERNS.filter(s => s.st !== "none").length;
      const todos = [];
      if (diaryTodo().length) todos.push(["周记待评阅", `${diaryTodo().length} 篇`, "m-diary", "draft-line"]);
      const sign = D.AGREEMENTS.filter(a => a.company === MEN.company && a.status === "待企业盖章").length;
      if (sign) todos.push(["三方协议待盖章", `${sign} 份`, "m-agree", "contract-line"]);
      const as = M_INTERNS.length - Object.keys(S.assess).length; if (as) todos.push(["12 月考评", `${as} 人待评 · 12-31 截止`, "m-assess", "star-line"]);
      return `<div class="mp-hero"></div>
        <div class="mp-idcard">${avatar(MEN.name, "lg")}<div class="grow"><b>${esc(MEN.name)}</b><span>${esc(MEN.company)}</span><div class="mp-posts">${tag("企业导师", "brand")}${tag("合作等级 " + COMPANY.rating, "")}</div></div></div>
        ${ticker()}
        <button class="mp-ent-jump" data-act="goEnt"><span class="mp-ent-ic">${icon("computer-line")}</span><span class="grow"><b>统一 PC 后台 · 实习就业</b><small>${isStd() ? "岗位、简历与协议统一由招就科在 PC 后台维护" : "岗位、简历与协议日常由招就科在统一后台代维护（企业开权属预算外选配）"}</small></span>${icon("arrow-right-up-line", "mp-ent-arr")}</button>
        <div class="mp-card mp-overview"><div class="mp-sec-hd"><h4>带教概况</h4><span class="mp-sec-ex">本企业在岗实习生 ${COMPANY.interns} 人</span></div>
          ${stats([[M_INTERNS.length, "我带教"], [`${onTime}/${M_INTERNS.length}`, "今日到岗"], [diaryTodo().length, "待评周记", diaryTodo().length ? "accent" : ""]])}</div>
        ${sec("带教管理", grid([["在岗名单", "team-line", "m-list"], ["考勤", "calendar-check-line", "m-attend"], ["周记评阅", "draft-line", "m-diary", diaryTodo().length || ""], ["考评打分", "star-line", "m-assess"], ["校企通讯", "chat-3-line", "s-intern-im"], ["岗位发布", "megaphone-line", "m-post"], ["三方协议", "contract-line", "m-agree", sign || ""], ["异常上报", "alarm-warning-line", "m-report"]]), "", "card")}
        ${sec("待办", todos.length ? cells(todos.map(x => ({ icon: x[3], t: esc(x[0]), s: esc(x[1]), go: x[2] }))) : empty("暂无待办", "checkbox-circle-line"), "", "card")}
        <div class="mp-gap"></div>`;
    },
    acts: {
      goEnt() { goUnifiedEnt("intern/post"); }
    }
  });
  page("m-list", {
    title: "在岗名单",
    render: () => `<div class="mp-card">${stats([[M_INTERNS.length, "带教人数"], [new Set(M_INTERNS.map(s => s.post)).size, "岗位"], [new Set(M_INTERNS.map(s => s.cls)).size, "来源班级"]])}</div>
      ${cells(M_INTERNS.map(s => ({ ava: s.name, t: esc(s.name), s: `${esc(s.cls)} · ${esc(s.post)}`, r: tag("在岗", "ok"), act: "info", v: s.no })))}`,
    acts: { info(el) { const s = M_INTERNS.find(x => x.no === el.dataset.v); sheet({ title: s.name, body: kv([["学号", `<span class="num">${s.no}</span>`], ["班级", esc(s.cls)], ["岗位", esc(s.post)], ["到岗日期", s.start], ["学校指导老师", esc(s.cls === STU.cls ? HT.name : "罗*辉")], ["紧急联系人", "家长（号码已脱敏）"]]) }); } }
  });
  page("m-attend", {
    title: "考勤",
    render(p) {
      const k = p.k || "today";
      if (k === "fix") {
        const s = M_INTERNS[3], st = S.makeup.state || "pending";
        return `<div class="mp-sticky">${seg([["today", "今日打卡"], ["fix", "补卡申请", st === "pending" ? 1 : 0]], k, "k")}</div>
          <div class="mp-card mp-li"><div class="row between"><b>${esc(s.name)} · 补卡</b>${tag(st === "pending" ? "待审批" : st === "ok" ? "已同意" : "已驳回", st === "pending" ? "warn" : st === "ok" ? "ok" : "danger")}</div>
          <div class="mp-li-s">12-03 上班卡 · 原因：手机没电，07:50 已到岗，有班组长签字</div>
          ${st === "pending" ? `<div class="mp-li-op">${btn("驳回", "fixNo", "ghost sm")}${btn("同意", "fixOk", "primary sm")}</div>` : ""}</div>`;
      }
      const cnt = t => M_INTERNS.filter(s => s.st === t).length;
      const stTag = { ok: tag("正常", "ok"), late: tag("迟到", "warn"), none: tag("未打卡", "danger") };
      return `<div class="mp-sticky">${seg([["today", "今日打卡"], ["fix", "补卡申请", (S.makeup.state || "pending") === "pending" ? 1 : 0]], k, "k")}</div>
        <div class="mp-card">${stats([[cnt("ok"), "正常"], [cnt("late"), "迟到", "accent"], [cnt("none"), "未打卡", "accent"]])}</div>
        ${cells(M_INTERNS.map(s => ({ ava: s.name, t: esc(s.name), s: s.clock ? `上班 <span class="num">${s.clock}</span> · 围栏内` : "今日未打卡", r: stTag[s.st] })))}
        <div class="mp-note">${icon("crosshair-2-line")}打卡范围：${esc(MEN.company)} 2 号厂房，半径 300 m；虚拟定位已自动拦截。</div>`;
    },
    acts: {
      k(el) { cur().params.k = el.dataset.v; refresh(); },
      fixOk() { S.makeup.state = "ok"; audit("同意补卡", M_INTERNS[3].name); emit("intern:makeup", { no: M_INTERNS[3].no, ok: true }, "补卡审批", `${M_INTERNS[3].name} · 12-03 上班卡 · 同意`, [pcT("实习就业 / 过程管理", "intern/process")]); toast("已同意"); refresh(); },
      fixNo() { S.makeup.state = "no"; audit("驳回补卡", M_INTERNS[3].name); toast("已驳回"); refresh(); }
    }
  });
  page("m-diary", {
    title: "周记评阅", deps: /^risk:/,
    render() {
      const rows = M_INTERNS.map(s => ({ s, d: diaryOf(s) }));
      return `<div class="mp-card">${stats([[rows.filter(r => r.d).length, "本周已交"], [rows.filter(r => !r.d).length, "未提交"], [diaryTodo().length, "待评阅", "accent"]])}</div>
        ${cells(rows.map(({ s, d }) => ({ ava: s.name, t: esc(s.name), s: d ? `AI 初审 ${d.level === "high" ? "高风险" : d.score + " 分"} · <span class="num">${esc(short(d.time))}</span>` : "第 14 周未提交", r: !d ? tag("未提交", "") : S.reviewed[s.no] ? tag("已评阅", "ok") : d.level === "high" ? tag("风险", "danger") : tag("待评阅", "warn"), go: d ? "m-diary-view" : null, p: { no: s.no } })))}`;
    }
  });
  page("m-diary-view", {
    title: "评阅周记",
    render(p) {
      const s = M_INTERNS.find(x => x.no === p.no), d = diaryOf(s), rv = S.reviewed[s.no];
      return `<div class="mp-card"><div class="row between"><b>${esc(s.name)} · 第 ${SC.week} 周</b>${d.level === "high" ? tag("AI 高风险", "danger") : tag("AI " + d.score + " 分", "ok")}</div><div class="mp-li-s">${esc(s.post)} · ${esc(s.cls)}</div><p class="mp-ai-tx">${markHits(d.text, d.hits)}</p></div>
        ${d.level === "high" ? `<div class="mp-note warn">${icon("alarm-warning-line")}AI 已将该周记推送学校指导老师，请企业关注学生工作时长与补贴发放。</div>` : ""}
        ${rv ? sec("我的评阅", `<div class="mp-card">${kv([["评价", esc(rv.level)], ["评语", esc(rv.cmt)]])}</div>`) :
        `<div class="mp-form card">${field("评价", chips("lv", ["优秀", "良好", "合格", "需改进"], "良好"), true)}${field("评语", `<textarea class="mp-input ta" name="cmt">岗位操作规范，记录真实具体，继续保持。</textarea>`, true)}</div>`}`;
    },
    foot: p => S.reviewed[p.no] ? "" : `<button class="mp-btn primary lg block" data-act="submit">提交评阅</button>`,
    acts: {
      submit(el, p, body) {
        const cmt = val(body, "cmt"); if (!cmt) return toast("请填写评语", "warn");
        const s = M_INTERNS.find(x => x.no === p.no);
        S.reviewed[p.no] = { level: chipVal(body, "lv"), cmt }; audit("企业导师评阅周记", s.name);
        emit("diary:review", { no: s.no, level: S.reviewed[p.no].level }, "周记评阅", `${s.name} · ${S.reviewed[p.no].level}`, [pcT("实习就业 / 过程管理", "intern/process")]);
        toast("已提交"); back();
      }
    }
  });
  const AS_DIMS = [["职业素养", 25], ["专业技能", 25], ["出勤纪律", 25], ["团队协作", 25]];
  page("m-assess", {
    title: "考评打分",
    render() {
      const done = Object.keys(S.assess).length;
      return `<div class="mp-card">${kv([["考评周期", "2026 年 12 月（月度）"], ["评分构成", "企业考评 50% + 学校考评 50%"], ["进度", `${done} / ${M_INTERNS.length}`]])}</div>
        ${cells(M_INTERNS.map(s => ({ ava: s.name, t: esc(s.name), s: esc(s.post), r: S.assess[s.no] ? `<b class="num">${S.assess[s.no].total}</b> 分` : tag("待评", "warn"), go: "m-assess-form", p: { no: s.no } })))}`;
    }
  });
  page("m-assess-form", {
    title: "月度考评",
    render(p) {
      const s = M_INTERNS.find(x => x.no === p.no);
      const f = p.f || (p.f = S.assess[s.no] ? { ...S.assess[s.no].f } : { 职业素养: 22, 专业技能: 21, 出勤纪律: 24, 团队协作: 22 });
      const total = AS_DIMS.reduce((a, [k]) => a + f[k], 0);
      return `<div class="mp-card mp-li">${avatar(s.name, "lg")}<div class="grow"><b>${esc(s.name)}</b><div class="mp-li-s">${esc(s.cls)} · ${esc(s.post)}</div></div><span class="mp-total"><b class="num">${total}</b> / 100</span></div>
        <div class="mp-card">${AS_DIMS.map(([k, max]) => `<div class="mp-step"><span>${k}<small>满分 ${max}</small></span><div><button data-act="st" data-v="${k}|-1">${icon("subtract-line")}</button><b class="num">${f[k]}</b><button data-act="st" data-v="${k}|1">${icon("add-line")}</button></div></div>`).join("")}</div>
        <div class="mp-form card">${field("综合评语", `<textarea class="mp-input ta" name="cmt">${esc(S.assess[s.no] ? S.assess[s.no].cmt : "工作认真，能按规程完成加工任务，安全意识较强。")}</textarea>`, true)}</div>`;
    },
    foot: () => `<button class="mp-btn primary lg block" data-act="submit">提交考评</button>`,
    acts: {
      st(el, p) { const [k, d] = el.dataset.v.split("|"); const max = AS_DIMS.find(x => x[0] === k)[1]; p.f[k] = Math.max(0, Math.min(max, p.f[k] + +d)); refresh(); },
      submit(el, p, body) {
        const s = M_INTERNS.find(x => x.no === p.no), total = AS_DIMS.reduce((a, [k]) => a + p.f[k], 0);
        S.assess[s.no] = { total, f: { ...p.f }, cmt: val(body, "cmt") }; audit("企业月度考评", `${s.name} ${total} 分`);
        emit("intern:assess", { no: s.no, name: s.name, total, by: MEN.name }, "企业考评", `${s.name} · ${total} 分`, [pcT("实习就业 / 企业考评", "intern/eval")]);
        toast("已提交"); back();
      }
    }
  });
  page("m-post", {
    title: "岗位发布", deps: /^job:/,
    render() {
      const jobs = D.JOBS.filter(j => j.company === MEN.company);
      const stTone = s => s === "已上架" ? "ok" : s === "待系部初审" ? "warn" : s === "待招就科终审" ? "brand" : "danger";
      return `<div class="mp-card">${stats([[jobs.length, "本企岗位"], [jobs.filter(j => j.status === "已上架").length, "已上架"], [jobs.filter(j => j.status.startsWith("待")).length, "审核中", jobs.some(j => j.status.startsWith("待")) ? "accent" : ""]])}</div>
        <div class="mp-list">${jobs.map(j => `<div class="mp-card mp-li">
          <div class="row between"><b>${esc(j.title)}</b>${tag(j.status, stTone(j.status))}</div>
          <div class="mp-li-s">招 ${j.count} 人 · 已投 ${j.applied || 0} · 录用 ${j.hired || 0} · ${esc(j.pay)}</div>
          <div class="mp-li-s">${esc(j.dept)} · ${esc(j.major)} · ${esc(j.place)}</div>
          <div class="mp-li-s num">初审：${esc(j.deptCheck || "待审")} · 终审：${esc(j.officeCheck || "待审")}</div>
        </div>`).join("")}</div>
        <div class="mp-note">${icon("information-line")}岗位经对口专业部初审、招就科终审上架后，自动展示在学生端「岗位双选」；批量筛选简历在<button class="mp-inline-link" data-act="goEnt">统一 PC 后台</button>完成。</div>`;
    },
    foot: () => `<button class="mp-btn primary lg block" ${A("m-post-new")}>${icon("add-line")}发布新岗位</button>`,
    acts: { goEnt() { goUnifiedEnt("intern/post"); } }
  });
  page("m-post-new", {
    title: "发布岗位",
    render: () => `<div class="mp-form card">
      ${field("岗位名称", `<input class="mp-input" name="name" value="数控编程工艺助理">`, true)}
      ${field("招聘人数", `<input class="mp-input num" name="n" value="4" inputmode="numeric">`, true)}
      ${field("专业要求", chips("major", ["数控技术应用", "工业机器人技术应用", "机电技术应用", "模具制造技术"], "数控技术应用"), true)}
      ${field("实习补贴", `<input class="mp-input" name="pay" value="3,500–4,200 元/月">`, true)}
      ${field("工作地点", `<input class="mp-input" name="place" value="河源高新区 2 号厂房">`, true)}
      ${field("岗位说明", `<textarea class="mp-input ta" name="desc">协助工艺工程师完成零件编程与仿真，8 小时白班，提供食宿与实习责任险。</textarea>`)}
    </div><div class="mp-note">${icon("information-line")}提交后将进入「待系部初审」，经专业部核验对口并由招就科上架后开放学生投递。</div>`,
    foot: () => `<button class="mp-btn primary lg block" data-act="submit">提交系部初审</button>`,
    acts: {
      submit(el, p, body) {
        if (!val(body, "name") || !(+val(body, "n") > 0)) return toast("请填写岗位名称和人数", "warn");
        const major = chipVal(body, "major");
        const job = {
          id: "GW2026" + pad(10 + seq()), company: MEN.company, title: val(body, "name"),
          dept: majorDept(major), major, count: +val(body, "n"), applied: 0, hired: 0,
          pay: val(body, "pay"), place: val(body, "place"), desc: val(body, "desc"),
          status: "待系部初审", deptCheck: "待审", officeCheck: "待审", createdAt: DATA.fmtDate(DATA.TODAY)
        };
        D.JOBS.unshift(job); audit("发布实习岗位", `${job.id} ${job.title}`);
        emit("job:add", { job }, "企业发布岗位", `${MEN.company} · ${job.title} ${job.count} 人（待系部初审）`, [pcT("实习就业 / 岗位库", "intern/post"), entT("岗位管理")]);
        toast("已提交系部初审"); back();
      }
    }
  });
  page("m-agree", {
    title: "三方协议", deps: /^agreement:/,
    render() {
      const list = D.AGREEMENTS.filter(a => a.company === MEN.company);
      const waitEnt = list.filter(a => a.status === "待企业盖章");
      return `<div class="mp-card">${stats([[list.length, "协议总数"], [list.filter(a => a.status === "已生效").length, "已生效"], [waitEnt.length, "待企业盖章", waitEnt.length ? "accent" : ""]])}</div>
        ${list.length ? cells(list.map(a => ({ icon: "contract-line", t: `${esc(a.name)} · ${esc(a.jobTitle)}`, s: `${esc(a.cls)} · <span class="num">${esc(a.start)} 至 ${esc(a.end)}</span>`, r: tag(a.status, agreeTone(a.status)), act: a.status === "待企业盖章" ? "sign" : "view", v: a.id }))) : empty("暂无三方协议")}
        <div class="mp-note">${icon("information-line")}批量协议盖章与责任险登记统一在<button class="mp-inline-link" data-act="goEnt">PC 后台 · 三方协议</button>维护${isStd() ? "。" : "（企业开权属预算外选配）。"}</div>`;
    },
    acts: {
      goEnt() { goUnifiedEnt("intern/agreement"); },
      view(el) {
        const a = D.AGREEMENTS.find(x => x.id === el.dataset.v); if (!a) return;
        sheet({ title: "三方协议 · " + a.id, body: kv([["学生", `${esc(a.name)} · ${esc(a.cls)}`], ["实习单位", esc(a.company)], ["实习岗位", esc(a.jobTitle)], ["实习期", `<span class="num">${esc(a.start)} 至 ${esc(a.end)}</span>`], ["签署进度", `${a.studentSigned ? "学生已签" : "待学生"} / ${a.parentSigned ? "家长已签" : "待家长"} / ${a.companySigned ? "企业已章" : "待企业"} / ${a.schoolFiled ? "招就科已备" : "待备案"}`], ["责任险保单", esc(a.insurance || "待上传")], ["当前状态", tag(a.status, agreeTone(a.status))]]) });
      },
      sign(el) {
        const a = D.AGREEMENTS.find(x => x.id === el.dataset.v); if (!a) return;
        dialog({ title: "企业电子签章", text: `对 ${esc(a.name)}（${esc(a.jobTitle)}）的三方协议加盖「${esc(MEN.company)}」电子印章，并附带本批次团体实习责任险保单。盖章后将提交学校招就科备案。`, okText: "确认盖章", onOk() {
          a.companySigned = true; a.insurance = a.insurance || `人保实习责任险_${a.id.slice(-4)}.pdf`; a.status = "待招就科备案";
          audit("企业电子签章", `${a.id} ${a.name}`);
          emit("agreement:sign", { agreement: a, no: a.no, company: a.company, by: "company" }, "企业电子签章", `${a.id} · ${a.name} → 待招就科备案`, [pcT("实习就业 / 三方协议", "intern/agreement"), entT("三方协议")]);
          toast("已盖章，提交招就科备案"); refresh();
        } });
      }
    }
  });
  page("m-report", {
    title: "异常上报",
    render: () => `<div class="mp-form card">
      ${field("实习生", sel("no", M_INTERNS.map(s => [s.no, `${s.name} · ${s.post}`]), M_INTERNS[7].no), true)}
      ${field("异常类型", chips("type", ["未到岗", "安全事故", "违纪", "离职意向", "身体不适"], "未到岗"), true)}
      ${field("情况说明", `<textarea class="mp-input ta" name="desc">今日未到岗，电话未接通，班组长已在宿舍区寻找。</textarea>`, true)}
      ${field("现场照片", `<div class="mp-photos"><button class="mp-photo" data-act="photo">${icon("camera-line")}</button></div>`)}
    </div><div class="mp-note">${icon("information-line")}上报后学校指导老师与班主任将同时收到预警，安全事故类同步学生科。</div>`,
    foot: () => `<button class="mp-btn primary lg block" data-act="submit">提交上报</button>`,
    acts: {
      photo(el) { el.classList.add("has"); el.innerHTML = `${icon("image-line")}<small>IMG_0921</small>`; },
      submit(el, p, body) {
        const desc = val(body, "desc"); if (!desc) return toast("请填写情况说明", "warn");
        const s = M_INTERNS.find(x => x.no === val(body, "no")), type = chipVal(body, "type");
        const risk = { id: "FX" + (200 + seq()), level: ["安全事故", "未到岗"].includes(type) ? "high" : "mid", no: s.no, name: s.name, cls: s.cls, dept: "智能制造专业部", company: MEN.company, week: `第 ${SC.week} 周`, hits: [type], text: desc, suggestion: "企业导师上报，指导老师 2 小时内联系学生与企业核实情况。", status: "todo", owner: "", time: now(), source: "企业导师上报" };
        D.RISKS.unshift(risk); audit("企业异常上报", `${s.name} ${type}`);
        emit("risk:update", { risk }, "企业异常上报", `${s.name} · ${type}`, [pcT("实习就业 / AI 风险队列", "intern/risk"), ckT("安全预警 · 实习风险")]);
        toast("已上报"); back();
      }
    }
  });

  // =========================================================
  //  后勤维修工端（张师傅 · 总务科维修组）
  // =========================================================
  const MAT_PRESETS = ["LED灯管 ×2", "水龙头阀芯 ×1", "空气开关 32A ×1", "HDMI线 ×1", "门锁锁芯 ×1", "无需耗材"];
  const RES_PRESETS = ["已更换配件并通电测试正常", "已紧固线路接口并复检正常", "已疏通清洁并交现场验收"];
  page("w-home", {
    title: "", brand: true, tab: true, deps: /^(repair|cms):/,
    render(p) {
      const k = p.k || "todo";
      const todo = workerTodo(), doing = workerDoing(), done = workerDone();
      const list = (k === "todo" ? todo : k === "doing" ? doing : done).slice(0, 14);
      const stTone = { 待派单: "warn", 待接单: "accent", 维修中: "brand", 待评价: "warn", 已完成: "ok" };
      return `<div class="mp-hero"></div>
        <div class="mp-idcard">${avatar(WRK.name, "lg")}<div class="grow"><b>${esc(WRK.name)}</b><span>${esc(WRK.dept)} · 工号 ${esc(WRK.no)}</span><div class="mp-posts">${tag(WRK.trade, "brand")}${tag("在岗值班", "ok")}</div></div></div>
        ${ticker()}
        <div class="mp-card">${stats([[todo.length, "待接单", todo.length ? "accent" : ""], [doing.length, "维修中"], [workerMonthDone(), "本月完工"]])}</div>
        <div class="mp-sec card mp-wrk-seg">${seg([["todo", "待接单", todo.length || ""], ["doing", "维修中", doing.length || ""], ["done", "已完工"]], k, "k")}</div>
        ${list.length ? `<div class="mp-list">${list.map(o => `<div class="mp-card mp-li">
          <div class="row between"><b>${esc(o.cat)}</b><span class="row">${o.overtime ? tag("临近超时", "danger") : ""}${o.priority === "紧急" ? tag("紧急", "accent") : ""}${tag(o.status, stTone[o.status] || "")}</span></div>
          <div class="mp-li-s">${icon("map-pin-2-line")} ${esc(o.place)} · ${esc(o.desc)}</div>
          <div class="mp-li-s num">${esc(o.id)} · 报修：${esc(o.reporter)} · ${esc(short(o.time))}${o.worker ? " · " + esc(o.worker) : ""}</div>
          ${o.result ? `<div class="mp-li-s">处理：${esc(o.result)}${o.parts ? " · 耗材：" + esc(o.parts) : ""}</div>` : ""}
          <div class="mp-li-op">
            ${k === "todo" ? `${btn("查看详情", "detail", "ghost sm", `data-v="${esc(o.id)}"`)}${btn("立即接单", "accept", "primary sm", `data-v="${esc(o.id)}"`)}`
              : k === "doing" ? `${btn("现场处置 / 扫码完工", "detail", "primary sm", `data-v="${esc(o.id)}"`)}`
              : `${btn("查看记录", "detail", "ghost sm", `data-v="${esc(o.id)}"`)}`}
          </div>
        </div>`).join("")}</div>` : empty(k === "todo" ? "暂无待接单工单" : k === "doing" ? "当前无维修中工单" : "暂无完工记录", "tools-line")}
        <div class="mp-gap"></div>`;
    },
    acts: {
      k(el) { cur().params.k = el.dataset.v; refresh(); },
      detail(el) { go("w-order", { id: el.dataset.v }); },
      accept(el) {
        const o = D.REPAIRS.find(x => x.id === el.dataset.v); if (!o) return;
        o.status = "维修中"; o.worker = WRK.name; o.acceptAt = now();
        if (Array.isArray(o.logs)) o.logs.push({ time: now(), text: `${WRK.name} 已接单（维修工小程序），正在前往现场` });
        audit("维修工接单", `${o.id} ${o.place}`);
        emit("repair:update", { order: o }, "维修工接单", `${o.id} · ${WRK.name} 接单前往 ${o.place}`, [pcT("后勤服务 / 报修工单", "svc/repair"), ckT("后勤 · 工单时效")]);
        toast("已接单，进入维修中"); cur().params.k = "doing"; refresh();
      }
    }
  });
  page("w-order", {
    title: "工单详情", deps: /^repair:/,
    render(p) {
      const o = D.REPAIRS.find(x => x.id === p.id);
      if (!o) return empty("工单不存在");
      const stTone = { 待派单: "warn", 待接单: "accent", 维修中: "brand", 待评价: "warn", 已完成: "ok" };
      const flow = ["报修", "派单", "接单", "完工", "评价"];
      const idx = { 待派单: 0, 待接单: 1, 维修中: 2, 待评价: 3, 已完成: 4 }[o.status] ?? 0;
      const stepList = flow.map((lb, i) => ({
        label: lb,
        meta: [short(o.time), o.dispatchAt ? short(o.dispatchAt) : "", o.acceptAt ? short(o.acceptAt) : "", o.doneAt ? short(o.doneAt) : "", o.rateAt ? short(o.rateAt) : ""][i] || "",
        state: i < idx || (idx === 4 && i === 4) ? "done" : i === idx ? "cur" : ""
      }));
      const isDoing = o.status === "维修中";
      const isWait = o.status === "待接单" || o.status === "待派单";
      return `<div class="mp-card mp-doc-hd">
          <div class="row between"><b>${esc(o.cat)}</b><span class="row">${o.overtime ? tag("临近超时", "danger") : ""}${tag(o.status, stTone[o.status] || "")}</span></div>
          ${kv([
            ["工单编号", `<span class="num">${esc(o.id)}</span>`],
            ["报修位置", esc(o.place)],
            ["故障描述", esc(o.desc)],
            ["报修人", `${esc(o.reporter)}${o.phone ? " · " + esc(o.phone) : ""}`],
            ["报修时间", `<span class="num">${esc(o.time)}</span>`],
            ["责任维修工", esc(o.worker || "待接单")],
            ["处理时限", `${o.limit || 4} 小时`]
          ])}
        </div>
        ${isDoing ? `<button class="mp-scan ${p.scanned ? "done" : ""}" data-act="scan">${icon(p.scanned ? "checkbox-circle-line" : "qr-scan-2-line")}<span><b>${p.scanned ? "已完成现场二维码核验" : "扫码核验维修点位"}</b><small>${p.scanned ? `已核验：${esc(o.place)} · 可执行完工核销` : "到达现场后扫描设备或房间二维码，用于完工核销留痕"}</small></span></button>
          <div class="mp-form card mt12">
            ${field("拍照留痕（维修前后）", `<button class="mp-shot ${p.photo ? "has" : ""}" data-act="photo">${p.photo ? `<span class="mp-shot-img">${icon("landscape-line")}</span><span class="mp-shot-wm num">${DATA.fmtDate(DATA.TODAY)} ${p.photoAt || hm()} · ${esc(o.place)}</span>` : `${icon("camera-line")}<span>现场拍照留痕</span><small>自动添加时间与点位水印，同步总务科台账</small>`}</button>`, true)}
            ${field("登记耗材领用", `${chips("mats", MAT_PRESETS, p.mats || [], true)}<input class="mp-input mt8" name="parts" value="${esc(p.parts || "")}" placeholder="其他耗材或数量（选填）">`)}
            ${field("处理结果说明", `<textarea class="mp-input ta" name="result" placeholder="填写故障排查与修复情况">${esc(p.result || "")}</textarea><div class="mp-quick">${RES_PRESETS.map(t => `<button type="button" data-act="qres" data-v="${t}">${t}</button>`).join("")}</div>`, true)}
          </div>` : ""}
        ${!isDoing && !isWait ? sec("完工记录", `<div class="mp-card">${kv([["处理结果", esc(o.result || "已修复")], ["领用耗材", esc(o.parts || "无")], ["完工时间", `<span class="num">${esc(o.doneAt || "—")}</span>`], ["报修评价", o.score ? `${o.score} 星${o.comment ? " · " + esc(o.comment) : ""}` : "等待报修人评价"]])}</div>`) : ""}
        ${sec("工单进度", `<div class="mp-card">${vsteps(stepList)}</div>`)}`;
    },
    foot(p) {
      const o = D.REPAIRS.find(x => x.id === p.id); if (!o) return "";
      if (o.status === "待派单" || o.status === "待接单") return `<button class="mp-btn primary lg block" data-act="accept">${icon("checkbox-circle-line")}立即接单</button>`;
      if (o.status === "维修中") return `<button class="mp-btn primary lg block" data-act="finish">${icon("qr-scan-2-line")}扫码完工核销</button>`;
      return "";
    },
    acts: {
      accept(el, p) {
        const o = D.REPAIRS.find(x => x.id === p.id); if (!o) return;
        o.status = "维修中"; o.worker = WRK.name; o.acceptAt = now();
        if (Array.isArray(o.logs)) o.logs.push({ time: now(), text: `${WRK.name} 已接单（维修工小程序），正在前往现场` });
        audit("维修工接单", `${o.id} ${o.place}`);
        emit("repair:update", { order: o }, "维修工接单", `${o.id} · ${WRK.name} 接单前往 ${o.place}`, [pcT("后勤服务 / 报修工单", "svc/repair"), ckT("后勤 · 工单时效")]);
        toast("已接单"); refresh();
      },
      photo(el, p, body) { keepWOrder(body, p); p.photo = true; p.photoAt = hm(); refresh(); },
      qres(el, p, body) { keepWOrder(body, p); p.result = el.dataset.v; refresh(); },
      scan(el, p, body) {
        keepWOrder(body, p); toast("核验点位二维码中", "loading");
        setTimeout(() => { p.scanned = true; refresh(); toast("点位核验通过"); }, 450);
      },
      finish(el, p, body) {
        keepWOrder(body, p);
        const o = D.REPAIRS.find(x => x.id === p.id); if (!o) return;
        if (!p.photo) return toast("请先完成维修现场拍照留痕", "warn");
        const result = p.result || "已修复并现场复检正常";
        const mats = (p.mats || []).filter(x => x !== "无需耗材");
        const parts = mats.concat(p.parts ? [p.parts] : []).join("、");
        const doneFn = () => {
          o.status = "待评价"; o.worker = WRK.name; o.doneAt = now(); o.result = result; o.parts = parts; o.photoDone = true;
          if (Array.isArray(o.logs)) o.logs.push({ time: now(), text: `${WRK.name} 扫码完工核销：${result}${parts ? "；领用耗材：" + parts : ""}`, tone: "ok" });
          audit("维修扫码完工核销", `${o.id} ${o.place}`, parts ? "耗材：" + parts : "");
          emit("repair:update", { order: o }, "维修扫码完工核销", `${o.id} · ${o.place} → 待评价${parts ? "（" + parts + "）" : ""}`, [pcT("后勤服务 / 报修工单", "svc/repair"), ckT("后勤 · 工单时效")]);
          toast("已完工核销"); refresh();
        };
        if (!p.scanned) {
          dialog({ title: "扫码完工核销", text: `确认核验「${esc(o.place)}」点位二维码并登记完工？${parts ? "领用耗材：" + esc(parts) + "。" : ""}完工后状态将变为「待评价」并同步总务科台账。`, okText: "确认核销", onOk() { p.scanned = true; doneFn(); } });
        } else doneFn();
      }
    }
  });
  function keepWOrder(body, p) {
    if (!body) return;
    p.mats = chipVal(body, "mats") || p.mats || [];
    p.parts = val(body, "parts");
    p.result = val(body, "result");
  }

  // =========================================================
  //  渲染：导航栏 / 页面 / 底部标签栏 / 底部操作栏
  // =========================================================
  const STATUS_SVG = `<svg viewBox="0 0 68 12" width="68" height="12" aria-hidden="true"><g fill="currentColor"><rect x="0" y="8" width="3" height="4" rx=".6"/><rect x="4.5" y="6" width="3" height="6" rx=".6"/><rect x="9" y="3.5" width="3" height="8.5" rx=".6"/><rect x="13.5" y="1" width="3" height="11" rx=".6"/>
    <path d="M28 3.2a9.6 9.6 0 0 1 12.8 0l-1.3 1.4a7.7 7.7 0 0 0-10.2 0zM30.4 5.9a6 6 0 0 1 8 0l-1.3 1.4a4.1 4.1 0 0 0-5.4 0zM32.8 8.6a2.4 2.4 0 0 1 3.2 0l-1.6 1.8z"/>
    <rect x="45.5" y=".5" width="20" height="11" rx="3" fill="none" stroke="currentColor" opacity=".45"/><rect x="47.2" y="2.2" width="14" height="7.6" rx="1.6"/><rect x="66.6" y="4" width="1.4" height="4" rx=".7" opacity=".45"/></g></svg>`;
  const CAPSULE = `<div class="mp-capsule"><span><svg viewBox="0 0 24 24" width="20" height="20"><circle cx="5" cy="12" r="2"/><circle cx="12" cy="12" r="2.6"/><circle cx="19" cy="12" r="2"/></svg></span><i></i><span><svg viewBox="0 0 24 24" width="18" height="18"><circle cx="12" cy="12" r="8" fill="none" stroke="currentColor" stroke-width="2"/><circle cx="12" cy="12" r="3"/></svg></span></div>`;

  function render(keepScroll) {
    const c = cur(), pg = PAGES[c.name];
    const st = keepScroll ? bodyEl.scrollTop : 0;
    screen.querySelectorAll(".mp-mask").forEach(m => m.remove());
    const brand = !!pg.brand, bare = !!pg.bare;
    screen.classList.toggle("brand", brand);
    screen.classList.toggle("bare", bare);
    const title = typeof pg.title === "function" ? pg.title(c.params) : pg.title;
    const left = brand ? `<div class="mp-nav-brand">${emblem(24)}<b>${esc(SC.shortName)}智慧校园</b></div>` : S.stack.length > 1 ? `<button class="mp-nav-back" data-back>${icon("arrow-left-s-line")}</button>` : "";
    navEl.innerHTML = `<div class="mp-nav-l">${left}</div><div class="mp-nav-t">${brand ? "" : esc(title || "")}</div><div class="mp-nav-r">${CAPSULE}</div>`;
    bodyEl.innerHTML = pg.render(c.params, c);
    bodyEl.scrollTop = st;
    const foot = pg.foot ? pg.foot(c.params) : "";
    footEl.innerHTML = foot; footEl.classList.toggle("hide", !foot);
    renderTabbar();
    const fab = screen.querySelector(".mp-fab"); if (fab) fab.remove();
    if (pg.fab) { const b = document.createElement("button"); b.className = "mp-fab"; b.dataset.go = "ai"; b.innerHTML = `${icon("robot-2-line")}<span>AI 助手</span>`; screen.appendChild(b); }
    pg.after && pg.after(bodyEl, c.params, c);
    renderSide();
  }
  function renderTabbar() {
    const c = cur();
    const R = S.role && ROLES[S.role];
    const isTab = R && S.stack.length === 1 && R.tabs.some(t => t[0] === c.name);
    tabEl.classList.toggle("hide", !isTab);
    if (!isTab) return;
    const n = unread();
    tabEl.innerHTML = R.tabs.map(([k, l, ic]) => `<button class="${k === c.name ? "on" : ""}" data-tab="${k}"><span>${icon(ic)}${k === "msg" && n ? `<i class="mp-badge">${n > 99 ? "99+" : n}</i>` : ""}</span><b>${l}</b></button>`).join("");
  }
  function renderChrome() { renderTabbar(); renderSide(); }

  // =========================================================
  //  左栏：角色 / 岗位 / 假条主线 ；右栏：联动日志 / 权限
  // =========================================================
  function renderSide() {
    if (!sideL) return;
    const active = S.role || S.loginRole;
    const l = myLeaves().find(x => !x.cancelled && x.gate !== "back") || myLeaves()[0];
    const lsteps = l ? (() => {
      const done = [true, l.parent === "confirmed", l.teacher === "approved", l.gate === "out" || l.gate === "back"];
      const err = [false, l.parent === "rejected", l.teacher === "rejected", false];
      return ["学生提交", "家长确认", "班主任审批", "门禁放行"].map((t, i) => `<span class="${done[i] ? "done" : err[i] ? "err" : ""}"><i>${done[i] ? icon("check-line") : i + 1}</i>${t}</span>`).join("");
    })() : "";
    const passed = l && !l.cancelled && l.teacher === "approved" && (l.office === "none" || l.office === "approved");
    const STD = isStd();
    const midPanel = active === "mentor"
      ? `<div class="mp-panel mp-side-ent"><div class="mp-panel-hd"><h3>校企分工</h3><span class="muted">统一后台 + 小程序</span></div>
          <p class="mp-side-tip">${STD ? "日常岗位、简历与协议由招就科在统一 PC 后台维护；小程序供企业导师进行考勤、周记与考评。" : "日常岗位、简历与协议由招就科在统一 PC 后台代维护（企业协同账号按需开权，不在本期预算内）；小程序供企业导师进行考勤、周记与考评。"}</p>
          <button class="btn primary sm block mt8" data-ent>${icon("computer-line")}前往统一 PC 后台</button></div>`
      : `<div class="mp-panel ${S.role === "teacher" ? "" : "dim"}"><div class="mp-panel-hd"><h3>教师岗位叠加</h3><span class="muted">${S.role === "teacher" ? "实时生效" : "切到教师端后可用"}</span></div>
          ${[["head", "班主任", HT.cls], ["fin", "财务审核", "收缴统计"], ["log", "后勤管理", "报修派单"]].map(([k, t, s]) => `<div class="mp-post"><span class="grow"><b>${t}</b><small>${s}</small></span><button class="switch ${S.posts[k] ? "on" : ""}" data-post="${k}" ${S.role === "teacher" ? "" : "disabled"}></button></div>`).join("")}</div>`;
    sideL.innerHTML = `
      <div class="mp-panel"><div class="mp-panel-hd"><h3>演示角色</h3><span class="muted">${S.role ? "已登录" : "未登录"}</span></div>
        <div class="mp-roles">${Object.entries(ROLES).map(([k, r]) => `<button class="mp-role ${k === active ? "on" : ""}" data-role="${k}"><span class="mp-role-ic">${icon(r.icon)}</span><span class="grow"><b>${r.label}</b><small>${esc(r.who)} · ${esc(r.sub)}</small></span>${k === S.role ? icon("checkbox-circle-fill", "mp-role-ok") : ""}</button>`).join("")}</div>
        <button class="btn sm block mt8" data-enroll-open>${icon("graduation-cap-line")}招生服务大厅（计划/查录取/注册）</button>
        <button class="btn sm block mt8" data-logout ${S.role ? "" : "disabled"}>${icon("logout-box-r-line")}退出到登录页</button></div>
      ${midPanel}
      ${l ? `<div class="mp-panel"><div class="mp-panel-hd"><h3>电子假条进度</h3><span class="num muted">${esc(l.id)}</span></div>
        <div class="mp-flow-steps">${lsteps}</div><div class="mp-flow-st">${tag(leaveState(l)[0], leaveState(l)[1])}<span class="muted">${esc(l.type)} · ${esc(short(l.start))}</span></div>
        ${passed && l.gate !== "back" ? `<div class="mp-gate"><span class="muted">门禁模拟</span><button class="btn sm" data-gate="out" ${l.gate === "out" ? "disabled" : ""}>闸机出校</button><button class="btn sm" data-gate="back" ${l.gate !== "out" ? "disabled" : ""}>返校刷闸</button></div>` : ""}</div>` : ""}`;
    renderPerm();
    if (window.DEPT_MP_HOOK) {
      window.DEPT_MP_HOOK({
        mode: window.__DEPT_MODE__,
        role: S.role,
        loginRole: S.loginRole,
        page: cur().name,
        sideL, sideR, ROLES,
        leave: l, lsteps, leaveStateHtml: l ? tag(leaveState(l)[0], leaveState(l)[1]) : "",
        leaveMeta: l ? `${esc(l.type)} · ${esc(short(l.start))}` : "",
        passed
      });
    }
  }
  function perms() {
    const r = S.role || S.loginRole;
    const STD = isStd();
    if (r === "student") return { scope: "仅本人数据 + 本班通讯录", allow: STD ? ["电子假条", "课表成绩", "一卡通", "校园报修", "德育日常", "岗位双选", "实习打卡与周记", "在线测评", "班级通讯录（内聊+电话）", "教学评价", "电子简历"] : ["电子假条", "课表成绩", "一卡通", "报修", "宿舍德育", "岗位双选", "实习打卡与周记", "班级通讯录（内聊+电话）", "实训预约", "随手拍", "问卷测评", "电子简历", "AI 助手"], deny: ["创建通讯群组", "全校教职工通讯录", "审批假条", "德育录入", "成绩录入"] };
    if (r === "teacher") {
      const allow = STD ? ["全校教职工/授课班级通讯录", "创建群组与内聊", "在线报修", "OA 办公", "我的课表", "成绩录入", "调停课", "评教结果"] : ["全校教职工/授课班级通讯录", "创建群组与内聊", "在线报修", "随手拍", "实训预约", "OA 办公", "我的课表", "成绩录入", "调停课", "评教结果"], deny = [];
      (S.posts.head ? allow : deny).push(...(STD ? ["假条审批", "德育录入", "实习预警"] : ["假条审批", "归寝考勤", "查寝打分", "德育录入", "心理关注", "实习预警"]));
      (S.posts.fin ? allow : deny).push("收缴统计");
      (S.posts.log ? allow : deny).push("报修派单");
      if (!STD) deny.push("心理测评原始分");
      return { scope: S.posts.head ? `本班 ${HT.cls}（${CLS_STU.length} 人）+ 任教课程` : "任教课程 + 全员校园通用", allow, deny };
    }
    if (r === "parent") return { scope: `绑定子女：${STU.name}`, allow: ["假条确认", "三方协议签字", "考勤", "德育", "成绩", "缴费", "校园卡充值", "联系班主任"], deny: ["其他学生数据", "修改学籍信息", "系统配置"] };
    if (r === "worker") return { scope: `${WRK.dept}（待接单与本人工单）`, allow: ["工单接单", "现场拍照留痕", "耗材领用登记", "扫码完工核销", "通知公告"], deny: ["学生学籍成绩", "假条审批", "财务收费", "三方协议"] };
    return { scope: `本企业带教实习生（${M_INTERNS.length} 人）`, allow: ["在岗名单", "考勤", "周记评阅", "考评打分", "校企通讯", "三方协议", "异常上报"], deny: ["学生成绩与学籍", "财务数据", "其他企业数据"] };
  }
  function renderPerm() {
    const pm = perms(), r = ROLES[S.role || S.loginRole];
    const el = sideR.querySelector(".mp-perm");
    if (!el) return;
    el.innerHTML = `<div class="mp-panel-hd"><h3>当前角色权限</h3><button class="btn text sm" data-pc="sys/role">在 PC 端配置</button></div>
      <div class="mp-perm-who">${icon(r.icon)}<b>${r.label}端</b><span class="muted">${esc(r.who)}</span></div>
      <div class="mp-perm-row"><span>数据范围</span><b>${esc(pm.scope)}</b></div>
      <div class="mp-perm-row top"><span>可用功能</span><div>${pm.allow.map(a => `<i class="ok">${esc(a)}</i>`).join("")}</div></div>
      <div class="mp-perm-row top"><span>不可用</span><div>${pm.deny.map(a => `<i>${esc(a)}</i>`).join("")}</div></div>`;
  }
  function renderSync() {
    if (!sideR) return;
    const el = sideR.querySelector(".mp-logs");
    el.innerHTML = LOG.length ? LOG.map(x => `<div class="mp-log ${x.dir}">
        <div class="mp-log-hd"><span class="mp-log-dir">${x.dir === "out" ? "小程序 → 后台" : "后台 → 小程序"}</span><b>${esc(x.title)}</b><time class="num">${x.time}</time></div>
        <div class="mp-log-d">${esc(x.desc)}</div>
        ${x.targets.length ? `<div class="mp-log-tg">${x.targets.map(t => t.kind === "pc" ? `<button data-pc="${t.path}">${icon("computer-line")}PC · ${esc(t.label)}</button>` : t.kind === "ck" ? `<button data-ck>${icon("tv-2-line")}驾驶舱 · ${esc(t.label)}</button>` : t.kind === "ent" ? `<button data-ent>${icon("building-line")}统一后台 · ${esc(t.label)}</button>` : `<span>${icon("link-m")}${esc(t.label)}</span>`).join("")}</div>` : ""}
      </div>`).join("") : `<div class="mp-logs-empty">${icon("exchange-line")}<p>在小程序中提交的操作会实时同步到统一 PC 管理端和领导驾驶舱，记录显示在这里。</p></div>`;
    const cnt = sideR.querySelector("[data-cnt]"); if (cnt) cnt.textContent = LOG.length ? `${LOG.length} 条` : "";
  }

  // =========================================================
  //  外部事件（PC / 企业 Web / 驾驶舱 → 小程序）
  // =========================================================
  STORE.on("leave:update", leaveWatch);
  STORE.on("risk:update", riskWatch);
  STORE.on("repair:update", repairWatch);
  STORE.on("cms:update", cmsWatch);
  STORE.on("app:add", appWatch);
  STORE.on("app:update", appWatch);
  STORE.on("agreement:sign", agreeWatch);
  STORE.on("course:adjust", p => {
    if (selfEmit || !p || !p.adjust) return;
    const a = p.adjust;
    if (a.applicant === HT.name || a.teacher === HT.name) {
      const lb = (ADJ_ST_MP[a.status] || [a.status])[0];
      msg("teacher", "approve", `调停课审批结果：${lb}`, `${a.type} · ${a.cls} ${a.course}（${a.from} → ${a.to}）${a.rejectReason ? " · 驳回理由：" + a.rejectReason : ""}`, "t-adjust");
    }
  });
  const EXT = {
    "course:adjust": p => p.adjust && [`调停课状态更新`, `${p.adjust.id} · ${p.adjust.cls || ""} ${p.adjust.course} · ${(ADJ_ST_MP[p.adjust.status] || [p.adjust.status])[0]}`],
    "room:update": p => p.room && [`上课地点同步`, `${p.room.name}（${p.room.status}）已同步至调停课选单`],
    "leave:update": p => p.leave && [`假条状态更新`, `${p.leave.id} · ${p.leave.name} · ${leaveState(p.leave)[0]}`],
    "risk:update": p => p.risk && [`实习风险处置`, `${p.risk.name} · ${p.risk.status === "closed" ? "已结案" : p.risk.status === "doing" ? "跟进中" : "待处置"}`],
    "repair:update": p => p.order && [`报修工单更新`, `${p.order.id} · ${p.order.status}`],
    "moral:add": p => p.record && [`德育记录新增`, `${p.record.name} · ${p.record.item} ${p.record.points}`],
    "alert:update": p => p.alert && [`预警状态更新`, `${p.alert.title}`],
    "hazard:add": p => p.item && [`隐患上报`, `${p.item.place} · ${p.item.desc}`],
    "job:add": p => p.job && [`企业岗位更新`, `${p.job.title} · ${p.job.status}`],
    "job:update": p => p.job && [`岗位审核更新`, `${p.job.title} · ${p.job.status}`],
    "app:add": p => p.app && [`求职投递更新`, `${p.app.name} · ${p.app.jobTitle} · ${p.app.status}`],
    "app:update": p => p.app && [`录用进度更新`, `${p.app.name} · ${p.app.jobTitle} · ${p.app.status}`],
    "agreement:sign": p => { const a = p.agreement || (p.no && D.AGREEMENTS.find(x => x.no === p.no)); return a ? [`三方协议更新`, `${a.name} · ${a.status}`] : [`三方协议更新`, `协议状态已同步`]; },
    "cms:update": p => { const t = (p.notice && p.notice.title) || (p.article && p.article.title) || (D.NOTICES[0] && D.NOTICES[0].title); return t ? [`门户通知同步`, t] : null; },
    "oa:update": p => [`OA 协同更新`, (p.doc && p.doc.title) || (p.flow && p.flow.title) || (p.meeting && p.meeting.title) || (p.room && `会议室 ${p.room.name}（${p.room.status}）`) || "会议室/日程状态已同步"],
    "im:msg": p => p.thread && p.msg ? [`校企即时消息`, `${p.thread.title} · ${p.msg.text.slice(0, 22)}`] : null,
    "im:group": p => p.thread ? [`校企通讯群组更新`, `${p.thread.title}（${p.thread.memberCount || 2} 人）`] : null,
    "custom:modules": () => [`自定义模块热加载`, `前端应用列表已实时更新`],
    "custom:record": p => p.mod ? [`自定义模块数据同步`, `${p.mod.name} · ${p.record ? p.record.id : ""}`] : null
  };
  STORE.on("*", (evt, p) => {
    if (selfEmit || !screen) return;
    const f = EXT[evt]; if (!f) return;
    const r = f(p || {}); if (!r) return;
    sync("in", r[0], r[1], [sysT("小程序已同步")]);
    const pg = PAGES[cur().name];
    if (pg.deps && pg.deps.test(evt) && !screen.querySelector(".mp-mask")) refresh(); else renderChrome();
  });

  // =========================================================
  //  挂载
  // =========================================================
  function mount(el) {
    el.innerHTML = `<div class="mp-stage">
      <aside class="mp-side l"></aside>
      <div class="mp-device"><div class="mp-phone"><div class="mp-screen">
        <div class="mp-status"><b class="num" data-clock>${hm()}</b>${STATUS_SVG}</div>
        <div class="mp-nav"></div>
        <div class="mp-body"></div>
        <div class="mp-footbar hide"></div>
        <nav class="mp-tabbar hide"></nav>
        <div class="mp-homebar"><i></i></div>
      </div></div><div class="mp-device-cap">微信小程序 · ${esc(SC.shortName)}智慧校园</div></div>
      <aside class="mp-side r">
        <div class="mp-panel grow-panel"><div class="mp-panel-hd"><h3><i class="mp-live"></i>跨端联动</h3><span class="muted" data-cnt></span></div><div class="mp-logs"></div></div>
        <div class="mp-panel mp-perm"></div>
      </aside></div>`;
    screen = el.querySelector(".mp-screen");
    bodyEl = el.querySelector(".mp-body"); navEl = el.querySelector(".mp-nav"); tabEl = el.querySelector(".mp-tabbar"); footEl = el.querySelector(".mp-footbar");
    sideL = el.querySelector(".mp-side.l"); sideR = el.querySelector(".mp-side.r");

    // 手机内部事件委托
    const handle = (e, b) => {
      const c = cur(), pg = PAGES[c.name], act = b.dataset.act;
      const fn = (pg.acts || {})[act];
      if (fn) fn(b, c.params, bodyEl, e);
    };
    on(screen, "click", "[data-go]", (e, b) => { if (b.disabled) return; go(b.dataset.go, b.dataset.p ? JSON.parse(b.dataset.p) : {}); });
    on(screen, "click", "[data-back]", () => back());
    on(screen, "click", "[data-tab]", (e, b) => goTab(b.dataset.tab));
    on(bodyEl, "click", "[data-act]", handle);
    on(footEl, "click", "[data-act]", handle);
    on(bodyEl, "click", "[data-chip]", (e, b) => chipClick(b));
    footEl.addEventListener("keydown", e => { if (e.key === "Enter" && (e.target.name === "q" || e.target.name === "im")) { const b = footEl.querySelector("[data-act=send]"); b && b.click(); } });

    // 左右栏
    on(sideL, "click", "[data-role]", (e, b) => { const r = b.dataset.role; if (S.role === r) { S.stack = [{ name: ROLES[r].home, params: {} }]; render(); } else login(r); });
    on(sideL, "click", "[data-enroll-open]", () => { S.stack = [{ name: "login", params: {} }, { name: "enroll", params: {} }]; render(); renderSide(); });
    on(sideL, "click", "[data-logout]", () => logout());
    on(sideL, "click", "[data-ent]", () => goUnifiedEnt("intern/post"));
    on(sideL, "click", "[data-post]", (e, b) => {
      const k = b.dataset.post; S.posts[k] = !S.posts[k];
      const name = { head: "班主任", fin: "财务审核", log: "后勤管理" }[k];
      STORE.log("系统管理员", S.posts[k] ? "授予岗位权限" : "收回岗位权限", `${HT.name} · ${name}`);
      sync("out", "岗位权限变更", `${HT.name} · ${name} ${S.posts[k] ? "已授权" : "已收回"}，小程序入口实时${S.posts[k] ? "显示" : "隐藏"}`, [pcT("系统管理 / 角色权限", "sys/role")]);
      if (S.role === "teacher") { S.stack = [{ name: "t-home", params: {} }]; render(); }
    });
    on(sideL, "click", "[data-gate]", (e, b) => {
      const l = myLeaves().find(x => !x.cancelled && x.gate !== "back"); if (!l) return;
      l.gate = b.dataset.gate; l.gateAt = now(); STORE.log("智威门禁", l.gate === "out" ? "闸机出校" : "返校刷闸", l.id);
      emit("leave:update", { leave: l }, l.gate === "out" ? "门禁出校" : "返校销假", `${l.name} · 南门闸机 · ${hm()}`, [sysT("智威门禁"), pcT("学工德育 / 电子假条", "xg/leave"), ckT("安全预警 · 在外学生")]);
      const pg = PAGES[cur().name]; if (pg.deps && pg.deps.test("leave:update")) refresh();
    });
    const openPc = path => { App.go("pc"); if (window.PC && PC.open) setTimeout(() => PC.open(path), 0); };
    on(sideR, "click", "[data-pc]", (e, b) => openPc(b.dataset.pc));
    on(sideR, "click", "[data-ck]", () => App.go("cockpit"));
    on(sideR, "click", "[data-ent]", () => goUnifiedEnt("intern/post"));

    setInterval(() => { const c = screen.querySelector("[data-clock]"); if (c) c.textContent = hm(); }, 15000);
    render(); renderSync();
  }

  App.view("mp", { label: "微信小程序", icon: "smartphone-line", group: "product", mount,
    show(el, sub) {
      if (!sub) return;
      if (sub === "enroll") { S.stack = [{ name: "login", params: {} }, { name: "enroll", params: {} }]; render(); renderSide(); return; }
      const [roleKey, pageKey] = sub.split("/");
      if (ROLES[roleKey]) {
        if (S.role !== roleKey) login(roleKey);
        else S.stack = [{ name: ROLES[roleKey].home, params: {} }];
        if (pageKey && PAGES[pageKey] && pageKey !== ROLES[roleKey].home) {
          S.stack.push({ name: pageKey, params: {} });
        }
        render(); renderSide();
      }
    } });
  function openPage(roleKey, pageKey) {
    if (roleKey === "enroll") { S.stack = [{ name: "login", params: {} }, { name: "enroll", params: {} }]; render(); renderSide(); return; }
    if (ROLES[roleKey]) {
      if (S.role !== roleKey) login(roleKey);
      else S.stack = [{ name: ROLES[roleKey].home, params: {} }];
      if (pageKey && PAGES[pageKey] && pageKey !== ROLES[roleKey].home) {
        S.stack.push({ name: pageKey, params: {} });
      }
      render(); renderSide();
    }
  }
  window.MP = { login, go, state: S, logout, openPage };
})();
