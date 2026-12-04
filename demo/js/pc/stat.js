/* =========================================================
   PC · 统计分析：学工 / 实习 / 实训 / 后勤专题（筛选 + 图表下钻 + 明细）+ 职教数据上报
   口径：全校总量一律来自 DATA.SCHOOL；专题明细为按班级 / 实训室 / 设备类别生成的可复现数据
   ========================================================= */
(function () {
  "use strict";
  const { icon, esc, tag, kpis, card, table, ops, drawer, modal, desc, timeline, steps, form, readForm, toast, chart, tabs } = UI;
  const { SCHOOL, DEPTS, CLASSES, MAJOR_ABBR, fmt, PERSONS, makeRng, fmtDate, pad } = DATA;
  const OP = PERSONS.officer.name;
  const TERMS = ["2026–2027 学年第一学期", "2025–2026 学年第二学期", "2025–2026 学年第一学期"];
  const DN = DEPTS.map(d => d.name);
  const short = n => (DEPTS.find(d => d.name === n) || { short: n }).short;
  const sum = (l, f) => l.reduce((s, x) => s + (typeof f === "function" ? f(x) : x[f]), 0);
  const wavg = (l, f, w) => { const W = sum(l, w); return W ? sum(l, x => x[f] * x[w]) / W : 0; };
  const r1 = v => Math.round(v * 10) / 10;
  const P = UI.chart.palette;

  UI.style("stat", `
    .page-root .grid.g5 { grid-template-columns: repeat(5, minmax(0, 1fr)); }
    .st-filter { display: flex; align-items: center; gap: 16px; padding: 10px 16px; flex-wrap: wrap; }
    .st-filter .ff { display: flex; align-items: center; gap: 8px; font-size: 13px; color: var(--fg-2); }
    .st-crumb { display: flex; align-items: center; gap: 6px; font-size: 13px; margin-left: auto; }
    .st-crumb a { color: var(--brand); cursor: pointer; }
    .st-crumb i { color: var(--fg-4); font-style: normal; }
    .st-drill rect { cursor: pointer; }
    .st-drill rect:hover { opacity: .78; }
    .st-hint { font-size: 12px; color: var(--fg-3); }
    .st-row-me td { background: var(--accent-50); }
    .st-rp-miss { color: var(--danger); }
    .st-src { font-size: 12px; color: var(--fg-3); }
  `);

  const groupBy = (list, key) => { const m = new Map(); list.forEach(u => { const k = u[key]; if (!m.has(k)) m.set(k, []); m.get(k).push(u); }); return [...m.entries()].map(([label, items]) => ({ label, items })); };
  // 归一化：让一组数之和等于目标值
  function normalize(list, key, target) { const s = sum(list, key) || 1; let acc = 0; list.forEach((u, i) => { u[key] = i === list.length - 1 ? target - acc : Math.round(u[key] * target / s); acc += u[key]; }); }

  // =========================================================
  // 专题数据
  // =========================================================
  const TOPICS = {};

  // ---------- 学工专题（单位：班级） ----------
  TOPICS.xg = {
    title: "学工专题", desc: "请假、德育量化、预警处置、心理关注、归寝考勤的分专业部统计", go: "xg/leave", unitLabel: "班级", subKey: "abbr",
    units(ti) {
      const r = makeRng(9100 + ti * 31);
      const k = SCHOOL.students / sum(CLASSES, "size");
      return CLASSES.map(c => {
        const size = Math.round(c.size * k);
        const lv = { "事假": r.int(4, 22), "病假": r.int(3, 16), "公假": r.int(0, 6), "周末留宿": r.int(0, 14) };
        const alerts = r.int(0, 6);
        return { name: c.name, dept: c.dept, abbr: MAJOR_ABBR[c.major], size, lv, leave: sum(Object.values(lv), x => x), moral: r1(86 + r.next() * 11 - (c.name === "24汽修2班" ? 4 : 0)), deduct: r.int(4, 40), alerts, closed: Math.max(0, alerts - (r.chance(0.15) ? 1 : 0)), psych: r.weighted([[0, 40], [1, 35], [2, 18], [3, 7]]), ret: r1(98 + r.next() * 2) };
      });
    },
    agg(l) { const lv = {}; ["事假", "病假", "公假", "周末留宿"].forEach(t => (lv[t] = sum(l, u => u.lv[t]))); const alerts = sum(l, "alerts"); return { size: sum(l, "size"), lv, leave: sum(l, "leave"), moral: r1(wavg(l, "moral", "size")), deduct: sum(l, "deduct"), alerts, closed: sum(l, "closed"), closeRate: alerts ? r1(sum(l, "closed") / alerts * 100) : 100, psych: sum(l, "psych"), ret: r1(wavg(l, "ret", "size")), n: l.length }; },
    kpis: (A, st) => [
      { label: "请假人次", value: fmt(A.leave), unit: "人次", icon: "file-list-3-line", foot: `事假 ${A.lv["事假"]} · 病假 ${A.lv["病假"]}` },
      { label: "德育均分", value: A.moral, unit: "分", icon: "medal-line", foot: `扣分记录 ${fmt(A.deduct)} 条` },
      { label: "预警数", value: A.alerts, unit: "条", icon: "alarm-warning-line", foot: `闭环率 ${A.closeRate}%` },
      { label: "心理关注", value: A.psych, unit: "人", icon: "heart-pulse-line", tone: "warn", foot: "一般关注 + 重点关注" },
      { label: "归寝率", value: A.ret, unit: "%", icon: "hotel-bed-line", foot: "智威门禁同步" }
    ],
    charts(G, A, st, r) {
      const types = ["事假", "病假", "公假", "周末留宿"];
      const wk = Array.from({ length: SCHOOL.week }, (_, i) => r1(A.moral - 1.6 + i * 0.12 + (r.next() - 0.5) * 0.8));
      const ded = DOMAIN.MORAL_RULES.filter(x => x.points < 0).map(x => ({ label: x.name, value: Math.round(A.deduct * (x.id === "R01" ? 0.28 : x.id === "R05" ? 0.18 : x.id === "R04" ? 0.14 : 0.04 + r.next() * 0.06)) })).sort((a, b) => b.value - a.value).slice(0, 6);
      const at = [["未归寝", 22], ["考勤异常", 30], ["心理关注", 14], ["实习风险", 12], ["安全隐患", 12], ["假条逾期", 10]].map(([l, w], i) => ({ label: l, value: Math.max(1, Math.round(A.alerts * w / 100)), color: P[i] }));
      return [
        { title: "请假人次（按类型）", drill: true, html: chart.bar({ labels: G.map(g => g.label), series: types.map((t, i) => ({ name: t, data: G.map(g => g.lv[t]), color: P[i] })), stacked: true, height: 210 }) + chart.legend(types.map((t, i) => ({ label: t, color: P[i] }))), S: 4 },
        { title: "德育均分周趋势", html: chart.line({ labels: wk.map((_, i) => `第${i + 1}周`), series: [{ name: "德育均分", data: wk }], height: 210 }) },
        { title: "预警类型分布", html: `<div class="row" style="gap:20px;justify-content:center;">${chart.donut({ items: at, center: [A.alerts, "预警"] })}${chart.legend(at)}</div>` },
        { title: "扣分记录与预警", drill: true, html: chart.bar({ labels: G.map(g => g.label), series: [{ name: "扣分记录", data: G.map(g => g.deduct) }, { name: "预警", data: G.map(g => g.alerts * 5), color: "#E8710A" }], height: 190 }) + chart.legend([{ label: "扣分记录（条）" }, { label: "预警（×5 条）", color: "#E8710A" }]), S: 2 },
        { title: "扣分项 Top 6", html: chart.hbar({ items: ded, unit: " 次" }) },
        { title: "心理关注人数", drill: true, html: chart.bar({ labels: G.map(g => g.label), series: [{ name: "关注人数", data: G.map(g => g.psych), color: "#E8710A" }], height: 210 }), S: 1 }
      ];
    },
    cols: [
      { title: "人数", align: "right", render: r => `<span class="num">${fmt(r.size)}</span>` },
      { title: "请假人次", align: "right", render: r => `<span class="num">${r.leave}</span>` },
      { title: "德育均分", align: "right", render: r => `<span class="num" style="${r.moral < 88 ? "color:var(--accent)" : ""}">${r.moral}</span>` },
      { title: "扣分记录", align: "right", render: r => `<span class="num">${r.deduct}</span>` },
      { title: "预警", align: "right", render: r => `<span class="num">${r.alerts}</span>` },
      { title: "闭环率", align: "right", render: r => `<span class="num">${r.closeRate != null ? r.closeRate : r.alerts ? r1(r.closed / r.alerts * 100) : 100}%</span>` },
      { title: "心理关注", align: "right", render: r => `<span class="num">${r.psych}</span>` },
      { title: "归寝率", align: "right", render: r => `<span class="num">${r.ret}%</span>` }
    ]
  };

  // ---------- 实习专题（单位：实习年级班级） ----------
  TOPICS.intern = {
    title: "实习专题", desc: "顶岗实习在岗、签约、打卡、周记、AI 风险与对口情况统计", go: "intern/batch", unitLabel: "班级", subKey: "abbr",
    units(ti) {
      const r = makeRng(9200 + ti * 31);
      const total = [SCHOOL.internsOnDuty, 1796, 1688][ti];
      const list = CLASSES.filter(c => c.grade === "2024级").map(c => {
        const on = Math.round(c.size * (0.8 + r.next() * 0.15));
        return { name: ti === 0 ? c.name : c.name.replace(/^24/, "23"), dept: c.dept, abbr: MAJOR_ABBR[c.major], on, match: r1(76 + r.next() * 18), checkin: r1(94 + r.next() * 5.6), weekly: r1(90 + r.next() * 9.5), high: r.weighted([[0, 70], [1, 25], [2, 5]]), mid: r.int(0, 3), low: r.int(0, 4), evalAvg: r1(82 + r.next() * 12), companies: r.int(3, 11) };
      });
      normalize(list, "on", total);
      return list;
    },
    agg(l) { return { on: sum(l, "on"), match: r1(wavg(l, "match", "on")), checkin: r1(wavg(l, "checkin", "on")), weekly: r1(wavg(l, "weekly", "on")), high: sum(l, "high"), mid: sum(l, "mid"), low: sum(l, "low"), evalAvg: r1(wavg(l, "evalAvg", "on")), companies: sum(l, "companies"), n: l.length }; },
    kpis: (A, st, all) => [
      { label: "在岗实习", value: fmt(A.on), unit: "人", icon: "briefcase-4-line", foot: st.term === 0 && !st.dept ? `合作企业 ${SCHOOL.partnerCompanies} 家` : TERMS[st.term].slice(0, 9) },
      { label: "对口率", value: A.match, unit: "%", icon: "link-m", foot: `全校就业对口率 ${SCHOOL.matchRate}%` },
      { label: "打卡率", value: A.checkin, unit: "%", icon: "map-pin-user-line", foot: "电子围栏 + 防虚拟定位" },
      { label: "周记提交率", value: A.weekly, unit: "%", icon: "draft-line" },
      { label: "AI 高危风险", value: A.high, unit: "条", icon: "alarm-warning-line", tone: A.high ? "danger" : "", foot: `中 ${A.mid} · 低 ${A.low}` }
    ],
    charts(G, A, st, r) {
      const wk = Array.from({ length: 12 }, (_, i) => i + 3);
      const top = DOMAIN.COMPANIES.slice().sort((a, b) => b.interns - a.interns).slice(0, 7).map(c => ({ label: c.name.replace(/有限公司|（河源）/g, ""), value: Math.round(c.interns * (st.dept ? 0.3 : 1)) }));
      const fun = [["分配", Math.round(A.on * 1.03)], ["签约", Math.round(A.on * 1.01)], ["在岗", A.on], ["考评", Math.round(A.on * 0.62)], ["去向登记", Math.round(A.on * 0.41)]].map(([label, value]) => ({ label, value }));
      return [
        { title: "在岗实习人数", drill: true, html: chart.bar({ labels: G.map(g => g.label), series: [{ name: "在岗", data: G.map(g => g.on) }], height: 210 }), S: 1 },
        { title: "实习进度", html: chart.funnel({ items: fun }) },
        { title: "打卡率与周记提交率（周）", html: chart.line({ labels: wk.map(w => `第${w}周`), series: [{ name: "打卡率", data: wk.map(() => r1(A.checkin + (r.next() - 0.5) * 2)) }, { name: "周记提交率", data: wk.map(() => r1(A.weekly + (r.next() - 0.5) * 3)), color: "#E8710A" }], height: 190, area: false }) + chart.legend([{ label: "打卡率" }, { label: "周记提交率", color: "#E8710A" }]) },
        { title: "对口率", drill: true, html: chart.bar({ labels: G.map(g => g.label), series: [{ name: "对口率", data: G.map(g => g.match), color: "#4A73AA" }], height: 210, unit: "%" }), S: 1 },
        { title: "AI 风险等级", html: `<div class="row" style="gap:20px;justify-content:center;">${chart.donut({ items: [{ label: "高危", value: A.high, color: "#C23B30" }, { label: "中危", value: A.mid, color: "#E8710A" }, { label: "低", value: A.low, color: "#8BA7CC" }], center: [A.high + A.mid + A.low, "风险"] })}${chart.legend([{ label: "高危", value: A.high, color: "#C23B30" }, { label: "中危", value: A.mid, color: "#E8710A" }, { label: "低", value: A.low, color: "#8BA7CC" }])}</div>` },
        { title: "企业在岗人数 Top 7", html: chart.hbar({ items: top, unit: " 人" }) }
      ];
    },
    cols: [
      { title: "在岗", align: "right", render: r => `<span class="num">${fmt(r.on)}</span>` },
      { title: "对口率", align: "right", render: r => `<span class="num">${r.match}%</span>` },
      { title: "打卡率", align: "right", render: r => `<span class="num">${r.checkin}%</span>` },
      { title: "周记提交率", align: "right", render: r => `<span class="num">${r.weekly}%</span>` },
      { title: "企业考评均分", align: "right", render: r => `<span class="num">${r.evalAvg}</span>` },
      { title: "高危风险", align: "right", render: r => r.high ? `<span class="num" style="color:var(--danger)">${r.high}</span>` : `<span class="num muted">0</span>` },
      { title: "中 / 低", align: "right", render: r => `<span class="num">${r.mid} / ${r.low}</span>` }
    ]
  };

  // ---------- 实训专题（单位：实训室，133 间） ----------
  const LAB_N = { "智能制造专业部": 34, "电子信息专业部": 30, "交通旅游专业部": 32, "商务管理专业部": 18, "艺术教育专业部": 19 };
  const LAB_BLD = { "智能制造专业部": ["E", "实训中心"], "电子信息专业部": ["T", "实训楼"], "交通旅游专业部": ["G", "尚技楼"], "商务管理专业部": ["C", "崇德楼"], "艺术教育专业部": ["A", "明德楼"] };
  const LAB_KIND = ["实训室", "一体化教室", "仿真实训室", "技能工作室", "理实一体化室"];
  function labList() {
    const r = makeRng(9333); const out = [];
    DEPTS.forEach(d => {
      const fixed = DOMAIN.LABS.filter(l => l.dept === d.name);
      fixed.forEach(l => out.push({ code: l.code, name: l.name, dept: d.name, abbr: MAJOR_ABBR[d.majors[0]], seats: l.seats, risk: l.risk }));
      const used = new Set(fixed.map(l => l.code));
      for (let i = fixed.length; i < LAB_N[d.name]; i++) {
        const m = r.pick(d.majors); let code;
        do { code = LAB_BLD[d.name][0] + r.int(1, 5) + String(r.int(1, 18)).padStart(2, "0"); } while (used.has(code)); used.add(code);
        out.push({ code, name: MAJOR_ABBR[m] + r.pick(LAB_KIND), dept: d.name, abbr: MAJOR_ABBR[m], seats: r.pick([24, 30, 32, 36, 40, 48]), risk: r.weighted([["高", 30], ["中", 45], ["低", 25]]) });
      }
    });
    return out;
  }
  const LABS133 = labList();
  TOPICS.lab = {
    title: "实训专题", desc: `${SCHOOL.labs} 间实训室的预约课时、利用率、安全准入与设备完好情况统计`, go: "lab/rooms", unitLabel: "实训室", subKey: "abbr",
    units(ti) {
      const r = makeRng(9300 + ti * 31);
      return LABS133.map(l => { const util = r1(48 + r.next() * 46); return { ...l, name: `${l.code} ${l.name}`, util, hours: Math.round(util * 4.2 * (ti === 0 ? SCHOOL.week / 18 : 1)), pass: r1(86 + r.next() * 13.5), devices: r.int(8, 60), intact: r1(93 + r.next() * 7) }; });
    },
    agg(l) { return { cnt: l.length, seats: sum(l, "seats"), util: r1(wavg(l, "util", "seats")), hours: sum(l, "hours"), pass: r1(wavg(l, "pass", "seats")), devices: sum(l, "devices"), intact: r1(wavg(l, "intact", "devices")), high: l.filter(x => x.risk === "高").length, n: l.length }; },
    kpis: (A, st) => [
      { label: "实训室", value: A.cnt, unit: "间", icon: "settings-5-line", foot: st.dept ? short(st.dept) : `实训基地 ${SCHOOL.trainingBases} 个` },
      { label: "平均利用率", value: A.util, unit: "%", icon: "pie-chart-2-line" },
      { label: "预约课时", value: fmt(A.hours), unit: "课时", icon: "calendar-schedule-line", foot: st.term === 0 ? `截至第 ${SCHOOL.week} 周` : "全学期" },
      { label: "安全准入通过率", value: A.pass, unit: "%", icon: "shield-check-line" },
      { label: "设备完好率", value: A.intact, unit: "%", icon: "tools-line", foot: `设备 ${fmt(A.devices)} 台套` }
    ],
    charts(G, A, st, r, cur) {
      const wk = Array.from({ length: SCHOOL.week }, (_, i) => Math.round(A.hours / SCHOOL.week * (0.7 + i * 0.03 + r.next() * 0.2)));
      const top = cur.slice().sort((a, b) => b.util - a.util).slice(0, 8).map(l => ({ label: l.name, value: l.util, display: l.util + "%" }));
      const rk = ["高", "中", "低"].map((k, i) => ({ label: k + "风险", value: cur.filter(x => x.risk === k).length, color: ["#C23B30", "#E8710A", "#8BA7CC"][i] }));
      return [
        { title: "实训室利用率", drill: true, html: chart.bar({ labels: G.map(g => g.label), series: [{ name: "利用率", data: G.map(g => g.util) }], height: 210, unit: "%" }), S: 1 },
        { title: "预约课时周趋势", html: chart.line({ labels: wk.map((_, i) => `第${i + 1}周`), series: [{ name: "预约课时", data: wk }], height: 210 }) },
        { title: "安全准入通过率", drill: true, html: chart.bar({ labels: G.map(g => g.label), series: [{ name: "通过率", data: G.map(g => g.pass), color: "#2F8F5B" }], height: 210, unit: "%" }), S: 1 },
        { title: "实训室风险等级", html: `<div class="row" style="gap:20px;justify-content:center;">${chart.donut({ items: rk, center: [cur.length, "实训室"] })}${chart.legend(rk)}</div>` },
        { title: "利用率 Top 8", html: chart.hbar({ items: top, max: 100 }) },
        { title: "实训室数量与设备台套", drill: true, html: chart.bar({ labels: G.map(g => g.label), series: [{ name: "实训室", data: G.map(g => g.cnt) }, { name: "设备（十台套）", data: G.map(g => Math.round(g.devices / 10)), color: "#8BA7CC" }], height: 190 }) + chart.legend([{ label: "实训室" }, { label: "设备（十台套）", color: "#8BA7CC" }]), S: 2 }
      ];
    },
    cols: [
      { title: "实训室 / 工位", align: "right", render: r => `<span class="num">${r.cnt != null ? r.cnt + " 间" : r.seats + " 工位"}</span>` },
      { title: "预约课时", align: "right", render: r => `<span class="num">${fmt(r.hours)}</span>` },
      { title: "利用率", align: "right", render: r => `<span class="num" style="${r.util < 60 ? "color:var(--accent)" : ""}">${r.util}%</span>` },
      { title: "准入通过率", align: "right", render: r => `<span class="num">${r.pass}%</span>` },
      { title: "设备台套", align: "right", render: r => `<span class="num">${r.devices}</span>` },
      { title: "完好率", align: "right", render: r => `<span class="num">${r.intact}%</span>` },
      { title: "风险", render: r => r.risk ? tag(r.risk, r.risk === "高" ? "danger" : r.risk === "中" ? "warn" : "") : `<span class="num">${r.high} 间高风险</span>` }
    ]
  };

  // ---------- 后勤专题（单位：区域 × 设备类别） ----------
  const PUBLIC = "公共区域";
  TOPICS.svc = {
    title: "后勤专题", desc: "报修工单量、响应与完工时效、超时率、满意度统计（专业部按所属教学楼归集，宿舍 / 行政 / 食堂计入公共区域）", go: "svc/repair", unitLabel: "设备类别", subKey: "cat", extra: [PUBLIC],
    units(ti) {
      const r = makeRng(9400 + ti * 31);
      const out = [];
      DN.concat([PUBLIC]).forEach(d => DOMAIN.REPAIR_CATS.forEach(c => {
        const base = d === PUBLIC ? (c === "宿舍设施" || c === "水具类" ? 220 : c === "空调维护" ? 160 : 60) : (c === "实训中心设备维护" ? 90 : c === "多媒体设备" || c === "网络及教师办公IT设备" ? 60 : c === "宿舍设施" ? 4 : 25);
        const n = Math.round(base * (0.6 + r.next() * 0.8) * (ti === 0 ? SCHOOL.week / 20 : 1));
        out.push({ name: c, cat: c, dept: d, orders: n, resp: Math.round(12 + r.next() * 30), done: r1(1.2 + r.next() * 5), over: r1(r.next() * 6), sat: +(4.55 + r.next() * 0.43).toFixed(2) });
      }));
      return out;
    },
    agg(l) { return { orders: sum(l, "orders"), resp: Math.round(wavg(l, "resp", "orders")), done: r1(wavg(l, "done", "orders")), over: r1(wavg(l, "over", "orders")), sat: +wavg(l, "sat", "orders").toFixed(2), n: l.length }; },
    kpis: (A, st) => [
      { label: "报修工单", value: fmt(A.orders), unit: "单", icon: "tools-line", foot: st.dept ? short(st.dept) : `历史累计 ${fmt(SCHOOL.legacy.repairOrders)} 单（含迁移）` },
      { label: "平均响应", value: A.resp, unit: "分钟", icon: "timer-line", foot: "报修到接单" },
      { label: "平均完工", value: A.done, unit: "小时", icon: "time-line" },
      { label: "超时率", value: A.over, unit: "%", icon: "alarm-warning-line", tone: A.over > 3 ? "warn" : "" },
      { label: "满意度", value: A.sat.toFixed(2), unit: "/ 5", icon: "thumb-up-line" }
    ],
    charts(G, A, st, r, cur) {
      const cats = groupBy(cur, "cat").map(g => ({ label: g.label, value: sum(g.items, "orders") })).sort((a, b) => b.value - a.value).slice(0, 8);
      const months = ["9月", "10月", "11月", "12月"];
      const ch = [["小程序", 68], ["扫码报修", 20], ["电话代报", 12]].map(([l, w], i) => ({ label: l, value: Math.round(A.orders * w / 100), color: P[i] }));
      return [
        { title: st.dept ? "工单量（按设备类别）" : "工单量", drill: true, html: chart.bar({ labels: G.map(g => g.label), series: [{ name: "工单量", data: G.map(g => g.orders) }], height: 210 }), S: 1 },
        { title: "设备类别 Top 8", html: chart.hbar({ items: cats, unit: " 单" }) },
        { title: "月度工单量与满意度", html: chart.bar({ labels: months, series: [{ name: "工单量", data: months.map((_, i) => Math.round(A.orders / 4 * (0.8 + i * 0.1 + r.next() * 0.15))) }], height: 150 }) + chart.line({ labels: months, series: [{ name: "满意度", data: months.map((_, i) => +(A.sat - 0.05 + i * 0.02).toFixed(2)), min: 4.4, color: "#E8710A" }], height: 110, area: false }) },
        { title: "超时率", drill: true, html: chart.bar({ labels: G.map(g => g.label), series: [{ name: "超时率", data: G.map(g => g.over), color: "#E8710A" }], height: 210, unit: "%" }), S: 1 },
        { title: "报修渠道", html: `<div class="row" style="gap:20px;justify-content:center;">${chart.donut({ items: ch, center: [fmt(A.orders), "工单"] })}${chart.legend(ch)}</div>` },
        { title: "平均完工时长（小时）", drill: true, html: chart.bar({ labels: G.map(g => g.label), series: [{ name: "完工时长", data: G.map(g => g.done), color: "#4A73AA" }], height: 210 }), S: 1 }
      ];
    },
    cols: [
      { title: "工单量", align: "right", render: r => `<span class="num">${fmt(r.orders)}</span>` },
      { title: "平均响应", align: "right", render: r => `<span class="num">${r.resp}</span> 分钟` },
      { title: "平均完工", align: "right", render: r => `<span class="num">${r.done}</span> 小时` },
      { title: "超时率", align: "right", render: r => `<span class="num" style="${r.over > 4 ? "color:var(--danger)" : ""}">${r.over}%</span>` },
      { title: "满意度", align: "right", render: r => `<span class="num">${r.sat.toFixed(2)}</span>` }
    ]
  };

  // =========================================================
  // 专题页面引擎：筛选（学期 / 专业部）→ KPI → 图表（点击专业部下钻）→ 明细
  // =========================================================
  Object.keys(TOPICS).forEach(key => {
    const T = TOPICS[key];
    const cache = {};
    const unitsOf = ti => (cache[ti] = cache[ti] || T.units(ti));
    PC.page("stat/" + key, {
      render(el, ctx) {
        const sc = ctx.scope;
        const myCls = sc.level === "class" ? sc.cls : "";
        const lock = sc.level === "dept" ? sc.dept : myCls ? (CLASSES.find(c => c.name === myCls) || {}).dept : "";
        const st = { term: 0, dept: lock || ctx.params.dept || "" };
        const groups = DN.concat(T.extra || []);
        el.innerHTML = `${PC.header({ title: T.title, desc: T.desc, actions: `<button class="btn" data-goto>${icon("external-link-line")}业务明细</button><button class="btn" data-exp>${icon("download-2-line")}导出报表</button>` })}
          <div class="card st-filter" data-f></div><div data-body></div>`;
        function drawFilter() {
          el.querySelector("[data-f]").innerHTML = `
            <div class="ff">学期<select class="select" data-term style="width:220px;">${TERMS.map((t, i) => `<option value="${i}" ${i === st.term ? "selected" : ""}>${t}</option>`).join("")}</select></div>
            <div class="ff">专业部<select class="select" data-dept style="width:170px;" ${lock ? "disabled" : ""}><option value="">全校</option>${groups.map(d => `<option ${d === st.dept ? "selected" : ""}>${d}</option>`).join("")}</select></div>
            <span class="st-hint">${lock ? `${icon("lock-line")} 已按数据视角锁定：${esc(sc.label)}` : "点击图表中的专业部柱形可下钻"}</span>
            <div class="st-crumb">${st.dept ? `${lock ? `<span>全校</span>` : `<a data-up>全校</a>`}<i>/</i><b>${esc(st.dept)}</b>` : `<b>全校</b>`}</div>`;
        }
        function draw() {
          drawFilter();
          const all = unitsOf(st.term);
          const cur = st.dept ? all.filter(u => u.dept === st.dept) : all;
          const A = T.agg(cur);
          const G = st.dept ? groupBy(cur, T.subKey).map(g => ({ label: g.label, ...T.agg(g.items) })) : groups.map(d => ({ label: d === PUBLIC ? "公共区域" : short(d), dept: d, ...T.agg(all.filter(u => u.dept === d)) }));
          const rng = makeRng(st.term * 97 + (st.dept ? st.dept.length * 13 : 7) + key.length);
          const C = T.charts(G, A, st, rng, cur);
          const body = el.querySelector("[data-body]");
          body.innerHTML = `${kpis(T.kpis(A, st), 5)}
            <div class="grid g3 mt12">${C.map(c => card(c.title + (c.drill && !st.dept ? ` <span class="st-hint" style="font-weight:400;">可下钻</span>` : ""), c.drill && !st.dept ? `<div class="st-drill" data-s="${c.S}" data-drill="${esc(JSON.stringify(G.map(g => g.dept)))}">${c.html}</div>` : c.html)).join("")}</div>
            <div class="card mt12" data-tbl></div>`;
          const rows = st.dept ? cur.slice() : G;
          if (myCls) { const i = rows.findIndex(r => r.name === myCls); if (i > 0) rows.unshift(rows.splice(i, 1)[0]); }
          const t = table(body.querySelector("[data-tbl]"), {
            rowKey: "name", pageSize: 10, data: rows, toolbar: "",
            toolbarLeft: `<b>${st.dept ? `${esc(st.dept)} · ${T.unitLabel}明细` : "专业部明细"}</b><span class="st-hint" style="margin-left:8px;">${st.dept ? "点击行查看详情" : "点击行下钻到专业部"}</span>`,
            filters: st.dept ? [{ key: "q", placeholder: `搜索${T.unitLabel}`, width: 160, match: (r, v) => r.name.includes(v) }] : [],
            columns: [{ title: st.dept ? T.unitLabel : "专业部", render: r => st.dept ? `${esc(r.name)}${r.name === myCls ? " " + tag("本班", "accent") : ""}` : `<a class="btn text" style="padding:0;">${esc(r.dept)}</a>` }].concat(T.cols),
            onRowClick: r => st.dept ? openUnit(r) : setDept(r.dept)
          });
          if (myCls) { const tr = body.querySelector(".tbl tbody tr"); if (tr && rows[0] && rows[0].name === myCls) tr.classList.add("st-row-me"); }
        }
        function setDept(d) { if (lock || !d) return; st.dept = d; draw(); }
        function openUnit(u) {
          const r = makeRng(u.name.length * 31 + u.name.charCodeAt(0));
          const pairs = T.cols.map(c => [c.title, c.render(u)]);
          drawer({ title: `${T.title} · ${esc(u.name)}`, width: 760, footer: [{ text: "关闭" }, { text: "进入业务模块", type: "primary", onClick: () => PC.go(T.go) }], body: `
            ${desc([["所属专业部", esc(u.dept)], ["统计学期", TERMS[st.term]]].concat(pairs))}
            <div class="card mt12"><div class="card-hd"><h3>近 8 周趋势</h3></div><div class="card-bd">${chart.line({ labels: Array.from({ length: 8 }, (_, i) => `第${SCHOOL.week - 7 + i}周`), series: [{ name: T.cols[1].title, data: Array.from({ length: 8 }, () => r.int(40, 100)) }], height: 180 })}</div></div>
            <div class="st-hint mt8">数据来源：${T.title.replace("专题", "")}业务库实时汇聚，每日 02:00 增量刷新</div>` });
        }
        el.addEventListener("change", e => {
          if (e.target.matches("[data-term]")) { st.term = +e.target.value; draw(); }
          if (e.target.matches("[data-dept]")) { st.dept = e.target.value; draw(); }
        });
        UI.on(el, "click", "[data-up]", () => { st.dept = ""; draw(); });
        UI.on(el, "click", ".st-drill rect", (e, rect) => {
          const box = rect.closest(".st-drill"); const rects = Array.from(box.querySelectorAll("rect"));
          const names = JSON.parse(box.dataset.drill); setDept(names[Math.floor(rects.indexOf(rect) / +box.dataset.s)]);
        });
        UI.on(el, "click", "[data-goto]", () => PC.go(T.go));
        UI.on(el, "click", "[data-exp]", () => { STORE.log(OP, "导出统计报表", `${T.title} ${TERMS[st.term]} ${st.dept || "全校"}`); toast(`已导出《${T.title}_${st.dept ? short(st.dept) : "全校"}.xlsx》`, "ok"); });
        draw();
      }
    });
  });

  // =========================================================
  // 职教数据上报（对接国家 / 省中职学校状态数据采集规范）
  // =========================================================
  const PERIODS = ["2026 年秋季学期（基表时点 2026-09-30）", "2026 年春季学期（基表时点 2026-03-31）", "2025 年秋季学期（基表时点 2025-09-30）"];
  const agesChecked = 5309;
  const RP = [
    { code: "A01", name: "学校基本信息", src: "系统管理 · 组织架构", path: "sys/org", fields: [["学校名称", SCHOOL.name], ["学校标识码", "4144012601"], ["举办者类型", "地方教育部门"], ["学校类别", "中等职业学校"], ["建设项目", SCHOOL.title], ["校区", SCHOOL.campus], ["专业部数", SCHOOL.depts], ["班级数", SCHOOL.classes]] },
    { code: "A02", name: "办学条件", src: "手工填报（总务科 / 资产）", path: "", fields: [["占地面积（㎡）", null], ["校舍建筑面积（㎡）", null], ["实训室数", SCHOOL.labs], ["校内实训基地数", SCHOOL.trainingBases], ["学生宿舍（栋 / 间）", `${SCHOOL.dormBuildings} / ${SCHOOL.dormRooms}`], ["教学仪器设备总值（万元）", null], ["耗材库房数", SCHOOL.warehouses]] },
    { code: "B01", name: "专业设置", src: "招生管理 · 招生计划", path: "enroll/plan", fields: [["在招专业数", SCHOOL.majors], ["招生项目数", SCHOOL.enrollItems], ["中高职贯通项目", "三二分段 / 3+4 中本贯通"], ["专业目录代码映射", `${SCHOOL.majors - 1} / ${SCHOOL.majors}`, { warn: "“直播电商服务”未映射到新版专业目录代码" }], ["专业带头人", `${SCHOOL.majors} 人`]] },
    { code: "C01", name: "在校生", src: "学生管理 · 学籍档案", path: "stu/list", fields: [["在校生数", fmt(SCHOOL.students)], ["住校生数", fmt(SCHOOL.boarders)], ["实习年级在校生", "按学籍状态统计"], ["本学期学籍异动", "按学籍异动台账统计"], ["身份证号校验", `${fmt(agesChecked)} / ${fmt(SCHOOL.students)}`, { warn: `${SCHOOL.students - agesChecked} 名学生身份证号校验位不通过` }]] },
    { code: "C02", name: "招生情况", src: "招生管理 · 报名审核", path: "enroll/apply", fields: [["计划招生数", "3,640"], ["自主招生登记", fmt(SCHOOL.enroll2026)], ["生源学校数", SCHOOL.feederSchools], ["生源县区分布", "8 个县区"]] },
    { code: "D01", name: "教职工", src: "系统管理 · 组织架构（同步 OA）", path: "sys/org", fields: [["教职工数", SCHOOL.teachers], ["班主任数", SCHOOL.headTeachers], ["专任教师数", null], ["职称结构", "已汇总"], ["学历结构", "已汇总"]] },
    { code: "D02", name: "双师型教师", src: "系统管理 · 用户管理（证书信息）", path: "sys/user", fields: [["双师型教师数", null], ["企业兼职教师数", 46], ["教师企业实践（人·天）", null]] },
    { code: "E01", name: "实训条件", src: "实训管理 · 实训室档案 / 设备台账", path: "lab/rooms", fields: [["实训室数", SCHOOL.labs], ["实训工位数", fmt(sum(LABS133, "seats"))], ["实训基地数", SCHOOL.trainingBases], ["安全准入覆盖率", "100%"], ["设备台套数", "按设备台账统计"]] },
    { code: "F01", name: "顶岗实习", src: "实习就业 · 实习批次 / 三方协议", path: "intern/batch", fields: [["在岗实习人数", fmt(SCHOOL.internsOnDuty)], ["合作企业数", SCHOOL.partnerCompanies], ["三方协议签订率", "100%"], ["实习责任保险投保率", "100%"], ["实习巡查记录", "已汇总"]] },
    { code: "F02", name: "毕业生就业", src: "实习就业 · 就业去向", path: "intern/destination", fields: [["就业率", SCHOOL.employmentRate + "%"], ["对口就业率", SCHOOL.matchRate + "%"], ["升学人数", null], ["起薪中位数", "按就业去向统计"]] },
    { code: "G01", name: "职业技能证书", src: "教学教务 · 1+X 证书", path: "edu/cert", fields: [["持证率", SCHOOL.certRate + "%"], ["1+X 试点证书数", 9], ["技能竞赛获奖", "已汇总"]] },
    { code: "H01", name: "学生资助", src: "收费管理〔扩展〕/ 手工填报", path: "fee/items", fields: [["免学费人数", fmt(SCHOOL.students)], ["国家助学金人数", null], ["资助资金（万元）", null]] },
    { code: "H02", name: "德育与安全", src: "学工德育", path: "xg/moral", fields: [["德育量化覆盖率", "100%"], ["心理普测覆盖率", "98.7%"], ["安全隐患处置率", "100%"], ["归寝率", SCHOOL.dormReturnRate + "%"]] }
  ];
  RP.forEach((r, i) => { r.fields = r.fields.map(([k, v, o]) => ({ k, v, warn: o && o.warn, src: r.src })); r.sync = `2026-12-0${i % 3 + 2} 0${2 + (i % 4)}:00`; r.checked = false; });
  const missing = r => r.fields.filter(f => f.v == null || f.v === "");
  const warns = r => r.fields.filter(f => f.warn);
  const comp = r => Math.round((r.fields.length - missing(r).length) / r.fields.length * 100);
  const HIST = [
    { id: "SB20260415", period: PERIODS[1], time: "2026-04-15 10:22", by: OP, items: 13, size: "2.3 MB", status: "省平台已接收", receipt: "GD-ZZ-2026-0415-0882" },
    { id: "SB20251020", period: PERIODS[2], time: "2025-10-20 16:05", by: OP, items: 13, size: "2.1 MB", status: "省平台已接收", receipt: "GD-ZZ-2025-1020-0517" },
    { id: "SB20251012", period: PERIODS[2], time: "2025-10-12 09:40", by: OP, items: 13, size: "2.1 MB", status: "退回修改", receipt: "", reason: "在校生数与学籍系统基表不一致（差 12 人）" },
    { id: "SB20250418", period: "2025 年春季学期（基表时点 2025-03-31）", time: "2025-04-18 11:30", by: "学生科 · 原管理员", items: 12, size: "1.9 MB", status: "省平台已接收", receipt: "GD-ZZ-2025-0418-0301" }
  ];
  let tick = 0; const nowStr = () => `${fmtDate(DATA.TODAY)} 16:${pad(30 + (tick++ % 29))}`;

  // =========================================================
  // 数据中台与校园系统集成汇集（对照需求书第 3 项）
  // =========================================================
  const HUB_SYSTEMS = [
    { id: "SYS-OA", name: "办公 OA 系统", mode: "集成优化 + 公文/审批/自定义模块汇集", protocol: "REST API / OAuth2", freq: "每 15 分钟增量", tables: 8, todayRows: 426, totalRows: 184200, quality: 99.6, status: "运行正常", lastSync: "2026-12-04 16:15", owner: "党政办公室", go: "oa/doc", fields: ["公文收发与领导签批", "行政审批流程与自定义表单", "校内会议预约与纪要", "教职工组织架构同步"] },
    { id: "SYS-CARD", name: "校园一卡通系统", mode: "运行数据汇集（只读汇聚）", protocol: "视图抽取 / 定时 ETL", freq: "每 5 分钟同步", tables: 6, todayRows: 14820, totalRows: 4268500, quality: 99.8, status: "运行正常", lastSync: "2026-12-04 16:25", owner: "信息中心 / 总务科", go: "stu/list", fields: ["食堂消费流水", "校门通行记录", "宿舍归寝刷脸/刷卡", "校园卡挂失状态"] },
    { id: "SYS-REPAIR", name: "校园报修系统", mode: "集成优化 + 工单数据汇集", protocol: "Webhook + API 双向", freq: "实时推送", tables: 5, todayRows: 64, totalRows: 28640, quality: 99.4, status: "运行正常", lastSync: "2026-12-04 16:28", owner: "总务科", go: "svc/repair", fields: ["报修工单与分类", "派单响应与完工时效", "维修满意率统计", "楼宇设备故障分布"] },
    { id: "SYS-ENROLL", name: "新生报名系统", mode: "集成优化 + 新生入学自动建档", protocol: "REST API / 实时接管", freq: "实时同步 + 每日归档", tables: 7, todayRows: 185, totalRows: 64800, quality: 98.9, status: "运行正常", lastSync: "2026-12-04 12:00", owner: "招生与就业指导科", go: "enroll/apply", fields: ["招生计划与志愿库", "小程序/现场报名审核", "生源初中学校分布", "电子录取与报到建档"] },
    { id: "SYS-PORTAL", name: "智慧门户网站系统", mode: "栏目资讯与访问态势汇集", protocol: "共享数据中台视图", freq: "实时同步", tables: 6, todayRows: 312, totalRows: 96400, quality: 99.9, status: "运行正常", lastSync: "2026-12-04 16:29", owner: "党政办公室", go: "cms/ops", fields: ["新闻公示与发布状态", "专业介绍与招生专栏", "站点安全与漏洞修复", "5 年运维服务工单"] }
  ];

  const HUB_CATALOG = [
    { id: "DM01", domain: "学生主数据域", tables: 6, fields: 94, src: "学籍档案 + 新生报名系统", rows: "5,312 人 / 118 班", std: "国标 JY/T 1001", quality: 99.9 },
    { id: "DM02", domain: "教职工与组织域", tables: 4, fields: 62, src: "办公 OA 系统（每日同步）", rows: "386 人 / 15 科室系部", std: "国标 JY/T 1002", quality: 99.8 },
    { id: "DM03", domain: "教学课程与成绩域", tables: 5, fields: 78, src: "课程/课表/成绩/教学评价", rows: "38 门课程 / 3,296 课时", std: "中职教学标准", quality: 99.6 },
    { id: "DM04", domain: "实习就业专题域", tables: 6, fields: 86, src: "实习平台（打卡/周记/测评/考评）", rows: "1,842 在岗 / 126 企业", std: "教育部实习管理规定", quality: 99.5 },
    { id: "DM05", domain: "一卡通与通行域", tables: 4, fields: 44, src: "校园一卡通系统（只读视图）", rows: "426.8 万条消费/通行", std: "校本主数据编码", quality: 99.8 },
    { id: "DM06", domain: "后勤报修服务域", tables: 3, fields: 36, src: "校园报修系统（实时推送）", rows: "2.86 万单工单与评价", std: "后勤 SLA 指标", quality: 99.4 },
    { id: "DM07", domain: "财务预算与收费域", tables: 4, fields: 52, src: "财务收费 / 预算 / 总账", rows: "7 批收费 / 8 部门预算", std: "政府会计制度", quality: 99.7 }
  ];
  const HUB_LOGS = [
    { id: "ETL120401", time: "2026-12-04 16:28", sys: "校园报修系统", mode: "实时 Webhook", rows: 14, cost: "0.4s", err: 0, status: "成功" },
    { id: "ETL120402", time: "2026-12-04 16:25", sys: "校园一卡通系统", mode: "5分钟增量 ETL", rows: 1246, cost: "1.8s", err: 0, status: "成功" },
    { id: "ETL120403", time: "2026-12-04 16:15", sys: "办公 OA 系统", mode: "15分钟增量 API", rows: 28, cost: "0.9s", err: 0, status: "成功" },
    { id: "ETL120404", time: "2026-12-04 12:00", sys: "新生报名系统", mode: "每日定时汇集", rows: 185, cost: "2.3s", err: 2, status: "告警（已清洗）" },
    { id: "ETL120405", time: "2026-12-04 08:00", sys: "智慧门户网站系统", mode: "共享视图刷新", rows: 312, cost: "0.6s", err: 0, status: "成功" }
  ];

  PC.page("stat/hub", {
    render(el) {
      el.innerHTML = `
        ${PC.header({
          title: "数据中台与系统集成汇集",
          desc: "对接需求书第 3 项：数据中台设计、运行数据汇集及报修、办公 OA、一卡通、新生报名、门户网站 5 大既有子系统数据梳理与实时同步监控",
          actions: `<button class="btn" data-go-ck>${icon("tv-2-line")}进入数据可视分析</button><button class="btn primary" data-sync-all>${icon("refresh-line")}全量汇集校验</button>`
        })}
        <div data-kpi></div>
        <div class="card" data-tabs></div>`;
      const renderKpi = () => {
        const totToday = HUB_SYSTEMS.reduce((s, x) => s + x.todayRows, 0);
        const totAll = HUB_SYSTEMS.reduce((s, x) => s + x.totalRows, 0);
        const avgQ = (HUB_SYSTEMS.reduce((s, x) => s + x.quality, 0) / HUB_SYSTEMS.length).toFixed(1);
        el.querySelector("[data-kpi]").innerHTML = kpis([
          { label: "已集成既有子系统", value: HUB_SYSTEMS.length, unit: "个", icon: "links-line", foot: "报修 / OA / 一卡通 / 报名 / 门户" },
          { label: "今日汇集运行数据", value: fmt(totToday), unit: "条", icon: "database-2-line", foot: `累计汇聚 ${(totAll / 10000).toFixed(1)} 万条` },
          { label: "中台标准主题域", value: HUB_CATALOG.length, unit: "大域", icon: "stack-line", foot: `32 张标准表 · 一致率 ${avgQ}%` },
          { label: "接口实时在线率", value: "100", unit: "%", icon: "heart-pulse-line", foot: "5 / 5 子系统心跳正常" }
        ], 4);
      };
      renderKpi();
      let t = null, lt = null;
      UI.tabs(el.querySelector("[data-tabs]"), [
        {
          key: "sys", label: "5 大既有子系统汇集", badge: String(HUB_SYSTEMS.length),
          render(box) {
            t = table(box, {
              rowKey: "id", pageSize: 10, dataFn: () => HUB_SYSTEMS, pager: false,
              toolbarLeft: `<b>校园既有子系统数据汇集清单</b><span class="muted" style="font-size:12px;margin-left:8px;">统一接入数据中台，为专题分析与领导驾驶舱供数</span>`,
              columns: [
                { title: "接入编号", width: 108, render: r => `<span class="num">${r.id}</span>` },
                { title: "子系统名称", render: r => `<b>${esc(r.name)}</b>` },
                { title: "集成与汇集模式", render: r => esc(r.mode) },
                { title: "对接方式", render: r => `<span class="muted">${esc(r.protocol)}</span>` },
                { title: "同步策略", render: r => `<span class="muted">${esc(r.freq)}</span>` },
                { title: "今日汇集量", align: "right", render: r => `<span class="num">${fmt(r.todayRows)}</span>` },
                { title: "数据质量", width: 140, render: r => UI.progress(r.quality, "ok") },
                { title: "最近同步", render: r => `<span class="num muted">${r.lastSync.slice(5)}</span>` },
                { title: "状态", render: r => tag(r.status, "ok") },
                { title: "操作", cls: "c-ops", render: r => ops([{ op: "go", text: "进入模块" }, { op: "sync", text: "立即同步" }, { op: "view", text: "数据目录" }]) }
              ],
              onRowClick: r => openHubSys(r),
              onOp: (op, r) => {
                if (op === "go" && r.go) { PC.go(r.go); return; }
                if (op === "sync") {
                  r.lastSync = nowStr();
                  r.todayRows += 12;
                  HUB_LOGS.unshift({ id: "ETL" + String(Date.now()).slice(-6), time: nowStr(), sys: r.name, mode: "手工触发增量", rows: 12, cost: "0.5s", err: 0, status: "成功" });
                  STORE.log(OP, "子系统数据汇集同步", `${r.name} 新增 12 条`);
                  toast(`${r.name} 增量汇集完成，主数据校验一致`, "ok");
                  t.reload(); lt && lt.reload(); renderKpi();
                } else openHubSys(r);
              }
            });
          }
        },
        {
          key: "cat", label: "数据中台主数据目录", badge: String(HUB_CATALOG.length),
          render(box) {
            table(box, {
              rowKey: "id", pageSize: 10, data: HUB_CATALOG, pager: false,
              toolbarLeft: `<span class="muted" style="font-size:12px;">按统一学号、工号、部门编码主数据标准设计 7 大数据域，消除跨系统孤岛</span>`,
              columns: [
                { title: "域编码", width: 76, render: r => `<span class="num">${r.id}</span>` },
                { title: "中台数据域", render: r => `<b>${esc(r.domain)}</b>` },
                { title: "标准表 / 字段", render: r => `<span class="num">${r.tables} 表 / ${r.fields} 字段</span>` },
                { title: "主要来源系统", render: r => esc(r.src) },
                { title: "当前资产规模", render: r => `<span class="num">${esc(r.rows)}</span>` },
                { title: "遵循标准", render: r => tag(r.std, "brand") },
                { title: "质量评分", width: 130, render: r => UI.progress(r.quality, "ok") }
              ]
            });
          }
        },
        {
          key: "logs", label: "运行汇集同步日志",
          render(box) {
            lt = table(box, {
              rowKey: "id", pageSize: 10, dataFn: () => HUB_LOGS, pager: false,
              filters: [{ key: "sys", label: "子系统", type: "select", options: HUB_SYSTEMS.map(x => x.name), width: 160 }],
              columns: [
                { title: "批次号", width: 108, render: r => `<span class="num">${r.id}</span>` },
                { title: "同步时间", width: 140, render: r => `<span class="num">${r.time}</span>` },
                { title: "来源子系统", render: r => `<b>${esc(r.sys)}</b>` },
                { title: "汇集模式", render: r => `<span class="muted">${esc(r.mode)}</span>` },
                { title: "写入条数", align: "right", render: r => `<span class="num">${fmt(r.rows)}</span>` },
                { title: "耗时", align: "right", render: r => `<span class="num muted">${r.cost}</span>` },
                { title: "异常清洗", align: "right", render: r => r.err ? tag(r.err + " 条已清洗", "warn") : `<span class="muted">0</span>` },
                { title: "状态", render: r => tag(r.status, r.status === "成功" ? "ok" : "warn") }
              ]
            });
          }
        }
      ]);
      function openHubSys(r) {
        drawer({
          title: `数据汇集配置 · ${esc(r.name)}`, width: 660,
          body: `${desc([["系统编号", r.id], ["归口科室", esc(r.owner)], ["集成模式", esc(r.mode), true], ["通信协议", esc(r.protocol)], ["同步频率", esc(r.freq)], ["梳理数据表", r.tables + " 张标准表"], ["累计汇集量", fmt(r.totalRows) + " 条"], ["数据质量评分", r.quality + "%"], ["最近成功同步", r.lastSync]])}
            <div class="card mt12"><div class="card-hd"><h3>已梳理并汇集的核心数据主题</h3></div><div class="card-bd"><div class="row wrap" style="gap:8px;">${r.fields.map(f => tag(f, "brand")).join("")}</div><div class="muted mt12" style="font-size:12px;">通过统一身份主数据（学号 / 工号 / 部门编码）清洗映射后写入校园数据中台，支撑多专题可视分析与上级数据上报。</div></div></div>`,
          footer: [{ text: "关闭" }, { text: "立即测试汇集", type: "primary", onClick: () => { r.lastSync = nowStr(); r.todayRows += 8; HUB_LOGS.unshift({ id: "ETL" + String(Date.now()).slice(-6), time: nowStr(), sys: r.name, mode: "单系统连通测试", rows: 8, cost: "0.4s", err: 0, status: "成功" }); STORE.log(OP, "测试数据汇集", r.name); toast(`${r.name} 连通性与字段校验通过`, "ok"); t && t.reload(); lt && lt.reload(); renderKpi(); } }]
        });
      }
      UI.on(el, "click", "[data-go-ck]", () => App.go("cockpit"));
      UI.on(el, "click", "[data-sync-all]", () => {
        HUB_SYSTEMS.forEach(s => { s.lastSync = nowStr(); s.todayRows += 15; });
        HUB_LOGS.unshift({ id: "ETL" + String(Date.now()).slice(-6), time: nowStr(), sys: "全校 5 大子系统", mode: "全量汇集校验", rows: 75, cost: "2.1s", err: 0, status: "成功" });
        STORE.log(OP, "数据中台全量汇集校验", "5 大既有子系统全部校验通过");
        toast("5 大校园子系统全量汇集校验完成，数据一致性 99.5%", "ok");
        t && t.reload(); lt && lt.reload(); renderKpi();
      });
    }
  });

  PC.page("stat/report", {
    render(el, ctx) {
      let period = 0;
      el.innerHTML = `${PC.header({ title: "职教数据上报", desc: "对接全国中职学校管理信息系统与广东省中职学校状态数据采集平台：业务数据自动汇聚、完整度校验、生成上报包", actions: `<button class="btn" data-check>${icon("shield-check-line")}全部校验</button><button class="btn" data-std>${icon("book-2-line")}采集规范</button><button class="btn primary" data-pack>${icon("file-upload-line")}生成上报包</button>` })}
        <div class="card st-filter"><div class="ff">采集期次<select class="select" data-period style="width:300px;">${PERIODS.map((p, i) => `<option value="${i}">${p}</option>`).join("")}</select></div><span class="st-hint">口径统一取自学校数据中心，与驾驶舱、门户一致</span></div>
        <div data-kpi></div><div class="card" data-tbl></div><div class="card" data-hist></div>`;
      const renderKpi = () => {
        const mf = sum(RP, r => missing(r).length), wf = sum(RP, r => warns(r).length), tf = sum(RP, r => r.fields.length);
        el.querySelector("[data-kpi]").innerHTML = kpis([
          { label: "上报项目", value: RP.length, unit: "项", icon: "list-check", foot: `${tf} 个数据字段` },
          { label: "整体完整度", value: DATA.pct(tf - mf, tf), unit: "%", icon: "pie-chart-2-line" },
          { label: "缺失字段", value: mf, unit: "个", icon: "error-warning-line", tone: mf ? "danger" : "", foot: "点击项目可定位到对应模块" },
          { label: "校验提示", value: wf, unit: "条", icon: "information-line", tone: wf ? "warn" : "" },
          { label: "上次上报", value: HIST[0].time.slice(0, 10), icon: "history-line", foot: HIST[0].status }
        ], 5);
      };
      renderKpi();
      const refresh = () => { t.reload(); renderKpi(); renderHist(); };
      const t = table(el.querySelector("[data-tbl]"), {
        rowKey: "code", pageSize: 20, data: RP, pager: false, toolbar: "", toolbarLeft: `<b>上报项目清单</b>`,
        filters: [{ key: "st", label: "校验结果", type: "select", options: ["通过", "缺失", "提示"], width: 110, match: (r, v) => v === "通过" ? !missing(r).length && !warns(r).length : v === "缺失" ? missing(r).length > 0 : warns(r).length > 0 }],
        columns: [
          { title: "编码", width: 60, render: r => `<span class="num">${r.code}</span>` },
          { title: "上报项目", render: r => `<b>${esc(r.name)}</b>` },
          { title: "数据来源", render: r => `<span class="st-src">${esc(r.src)}</span>` },
          { title: "字段", align: "right", render: r => `<span class="num">${r.fields.length}</span>` },
          { title: "完整度", width: 170, render: r => UI.progress(comp(r), comp(r) === 100 ? "ok" : "warn") },
          { title: "校验", render: r => missing(r).length ? tag(`缺失 ${missing(r).length} 项`, "danger") : warns(r).length ? tag(`提示 ${warns(r).length} 条`, "warn") : tag("通过", "ok") },
          { title: "最近同步", render: r => `<span class="num muted">${r.sync.slice(5)}</span>` },
          { title: "操作", cls: "c-ops", render: r => ops([{ op: "view", text: missing(r).length || warns(r).length ? "补全" : "查看" }, r.path && (missing(r).length || warns(r).length) ? { op: "go", text: "定位" } : null]) }
        ],
        onRowClick: r => openItem(r, refresh),
        onOp: (op, r) => op === "go" ? PC.go(r.path) : openItem(r, refresh)
      });
      function renderHist() {
        const box = el.querySelector("[data-hist]");
        table(box, {
          rowKey: "id", pageSize: 5, data: HIST, toolbar: "", toolbarLeft: `<b>上报历史</b>`,
          columns: [
            { title: "上报包编号", render: r => `<span class="num">${r.id}</span>` },
            { title: "采集期次", render: r => esc(r.period) },
            { title: "上报时间", render: r => `<span class="num">${r.time}</span>` },
            { title: "项目数", align: "right", render: r => `<span class="num">${r.items}</span>` },
            { title: "大小", render: r => `<span class="muted">${r.size}</span>` },
            { title: "上报人", render: r => esc(r.by) },
            { title: "状态", render: r => tag(r.status, r.status === "省平台已接收" ? "ok" : r.status === "退回修改" ? "danger" : "brand") },
            { title: "操作", cls: "c-ops", render: () => ops([{ op: "dl", text: "下载" }, { op: "view", text: "回执" }]) }
          ],
          onRowClick: r => receipt(r),
          onOp: (op, r) => { if (op === "dl") { STORE.log(OP, "下载上报包", r.id); toast(`已下载上报包 ${r.id}.zip`, "ok"); } else receipt(r); }
        });
      }
      renderHist();
      el.addEventListener("change", e => { if (e.target.matches("[data-period]")) { period = +e.target.value; toast(period ? "历史期次仅可查看，已上报数据不可修改" : "已切换到当前采集期次", "info"); } });
      UI.on(el, "click", "[data-check]", () => { RP.forEach(r => (r.sync = nowStr())); STORE.log(OP, "上报数据全部校验", PERIODS[period]); const mf = sum(RP, r => missing(r).length); toast(mf ? `校验完成：${mf} 个字段缺失，请补全后再生成上报包` : "校验完成：全部通过", mf ? "warn" : "ok"); refresh(); });
      UI.on(el, "click", "[data-std]", () => modal({ title: "采集规范说明", width: 720, body: `${desc([["依据", "全国中等职业学校管理信息系统数据标准；广东省中职学校状态数据采集指标", true], ["采集时点", "春季学期 3 月 31 日、秋季学期 9 月 30 日", true], ["上报方式", "生成标准数据包（XML + 附表 Excel），经校长签章后上传省平台", true], ["本系统覆盖", `${RP.length} 个上报项目，自动汇聚学籍、组织架构、招生、实训、实习就业、学工等业务数据`, true]])}` }));
      UI.on(el, "click", "[data-pack]", () => pack(refresh));
    }
  });

  function openItem(r, done) {
    drawer({
      title: `上报项目 · ${r.code} ${esc(r.name)}`, width: 760,
      footer: [{ text: "关闭" }].concat(r.path ? [{ text: "定位到来源模块", onClick: () => PC.go(r.path) }] : []).concat([{ text: "重新同步", onClick: () => { r.sync = nowStr(); STORE.log(OP, "上报项目重新同步", `${r.code} ${r.name}`); toast(`已从“${r.src}”重新同步`, "ok"); done(); } }, { text: "保存补录", type: "primary", onClick: d => {
        const ins = Array.from(d.body.querySelectorAll("[data-fill]")); let n = 0;
        ins.forEach(i => { if (i.value.trim()) { r.fields[+i.dataset.fill].v = i.value.trim(); r.fields[+i.dataset.fill].src = "手工补录 · " + OP; n++; } });
        if (!n && ins.length) { toast("请填写需要补录的字段", "warn"); return false; }
        if (n) { STORE.log(OP, "上报数据手工补录", `${r.code} ${n} 个字段`); toast(`已补录 ${n} 个字段，完整度 ${comp(r)}%`, "ok"); }
        done();
      } }]),
      body: el => {
        el.innerHTML = `${desc([["数据来源", esc(r.src)], ["最近同步", r.sync], ["完整度", `${comp(r)}%`], ["校验结果", missing(r).length ? tag(`缺失 ${missing(r).length} 项`, "danger") : warns(r).length ? tag(`提示 ${warns(r).length} 条`, "warn") : tag("通过", "ok")]])}
          <div class="card mt12"><div class="card-hd"><h3>字段明细</h3><div class="row"><span class="st-hint">缺失字段可直接补录，或定位到来源模块完善后重新同步</span></div></div><div class="card-bd flush"><table class="tbl"><thead><tr><th style="width:180px;">字段</th><th>值</th><th>来源</th><th style="width:90px;">状态</th></tr></thead><tbody>
          ${r.fields.map((f, i) => { const miss = f.v == null || f.v === ""; return `<tr><td>${esc(f.k)}</td><td>${miss ? `<input class="input" data-fill="${i}" placeholder="请填写${esc(f.k)}" style="height:28px;width:200px;">` : `<span class="num">${esc(f.v)}</span>${f.warn ? `<div class="st-hint" style="color:var(--accent)">${esc(f.warn)}</div>` : ""}`}</td><td class="st-src">${esc(f.src)}</td><td>${miss ? tag("缺失", "danger") : f.warn ? tag("提示", "warn") : tag("通过", "ok")}</td></tr>`; }).join("")}
          </tbody></table></div></div>
          ${warns(r).length && r.path ? `<div class="mt12"><button class="btn" data-loc>${icon("arrow-right-up-line")}到“${esc(r.src)}”处理校验提示</button></div>` : ""}`;
        UI.on(el, "click", "[data-loc]", () => PC.go(r.path));
      }
    });
  }
  function pack(done) {
    const mf = sum(RP, r => missing(r).length), wf = sum(RP, r => warns(r).length);
    const st = { step: 0 };
    const d = drawer({ title: "生成上报包", width: 760, body: el => draw(el) });
    function draw(el) {
      const S = ["完整度校验", "生成数据包", "校长签章", "上传省平台"].map((l, i) => ({ label: l, state: i < st.step ? "done" : i === st.step ? (i === 0 && mf ? "err" : "cur") : "" }));
      let body = "";
      if (st.step === 0) body = mf ? `<div class="card"><div class="card-bd"><div class="row" style="gap:10px;align-items:flex-start;"><span style="color:var(--danger);font-size:20px;">${icon("error-warning-line")}</span><div><b>存在 ${mf} 个缺失字段，不能生成正式上报包</b><div class="st-hint mt8">${RP.filter(r => missing(r).length).map(r => `${r.code} ${esc(r.name)}：${missing(r).map(f => esc(f.k)).join("、")}`).join("<br>")}</div></div></div></div></div>` : `<div class="empty" style="padding:24px 0;">${icon("checkbox-circle-line")}<div>${RP.length} 个项目完整度校验通过${wf ? `，另有 ${wf} 条校验提示（不阻断上报）` : ""}</div></div>`;
      if (st.step === 1) body = desc([["采集期次", PERIODS[0], true], ["数据包", `HYLG_ZZZT_20260930.zip（XML + 附表 Excel）`, true], ["项目数", RP.length], ["字段数", sum(RP, r => r.fields.length)], ["包大小", "2.4 MB"], ["生成时间", nowStr()]]);
      if (st.step === 2) body = `<div class="col" style="gap:12px;">${desc([["签章人", "校长 · 刘*平"], ["签章方式", "OA 电子签章（推送校长待办）"]])}<div class="st-hint">${icon("information-line")} 演示环境中签章将即时完成。</div></div>`;
      if (st.step === 3) body = st.done ? `<div class="empty" style="padding:24px 0;">${icon("checkbox-circle-line")}<div>已上传至省平台，回执号 ${st.done.receipt}</div></div>` : desc([["上报平台", "广东省中职学校状态数据采集平台"], ["上报账号", "hylg_admin（统一身份认证）"], ["数据包", "HYLG_ZZZT_20260930.zip"], ["签章", tag("已签章", "ok")]]);
      const btns = st.done ? `<button class="btn primary" data-close>完成</button>` : st.step === 0 && mf ? `<button class="btn" data-close>返回补全</button>` : `<button class="btn" data-close>取消</button><button class="btn primary" data-next>${["生成数据包", "提交签章", "确认签章", "上传省平台"][st.step]}</button>`;
      el.innerHTML = `${steps(S)}<div class="mt16">${body}</div><div class="row mt16" style="justify-content:flex-end;gap:8px;border-top:1px solid var(--line-2);padding-top:14px;">${btns}</div>`;
    }
    d.body.addEventListener("click", e => {
      if (e.target.closest("[data-close]")) return d.close();
      if (!e.target.closest("[data-next]")) return;
      if (st.step === 1) STORE.log(OP, "生成上报数据包", PERIODS[0]);
      if (st.step === 2) STORE.log("校长 · 刘*平", "上报包电子签章", PERIODS[0]);
      if (st.step === 3) {
        const rec = { id: "SB" + fmtDate(DATA.TODAY).replace(/-/g, ""), period: PERIODS[0], time: nowStr(), by: OP, items: RP.length, size: "2.4 MB", status: "省平台已接收", receipt: "GD-ZZ-2026-1204-" + String(1000 + HIST.length * 7) };
        HIST.unshift(rec); st.done = rec; STORE.log(OP, "上传职教数据上报包", `${rec.id} 回执 ${rec.receipt}`); toast("上报成功，已收到省平台回执", "ok"); done(); draw(d.body); return;
      }
      st.step++; draw(d.body);
    });
  }
  function receipt(r) {
    drawer({ title: `上报回执 · ${r.id}`, width: 560, footer: [{ text: "关闭" }], body: `${desc([["采集期次", esc(r.period), true], ["上报时间", r.time], ["上报人", esc(r.by)], ["项目数", r.items], ["数据包大小", r.size], ["状态", tag(r.status, r.status === "省平台已接收" ? "ok" : "danger")], ["回执号", r.receipt || "—"], ["退回原因", esc(r.reason || ""), true]])}
      <div class="card mt12"><div class="card-hd"><h3>处理记录</h3></div><div class="card-bd">${timeline([{ time: r.time, text: `${esc(r.by)} 上传上报包` }].concat(r.status === "退回修改" ? [{ time: r.time.slice(0, 10) + " 17:30", text: `省平台退回：${esc(r.reason)}`, tone: "danger" }] : [{ time: r.time.slice(0, 10) + " 18:00", text: `省平台校验通过，回执 ${r.receipt}`, tone: "ok" }]).reverse())}</div></div>` });
  }
})();
