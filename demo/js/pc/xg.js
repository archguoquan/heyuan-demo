/* =========================================================
   PC · 学工德育（xg/*）
   主线 A：预警 → 加分扣分 → 文明班排名变化 → 一人一档 → 量化规则 → 心理健康
   写操作：改 DOMAIN → STORE.log 审计 → STORE.emit 广播 → 刷新
   ========================================================= */
(function () {
  "use strict";
  const { icon, esc, tag, kpis, card, table, ops, drawer, modal, desc, timeline, steps, form, readForm, toast, chart } = UI;
  const { SCHOOL, fmt, PERSONS, CLASSES, STUDENTS, makeRng, maskName, genName, fmtDate, daysAgo, pad } = DATA;
  const D = DOMAIN;
  const ME = PERSONS.officer.name;
  const nowStr = () => { const d = new Date(); return `${fmtDate(DATA.TODAY)} ${pad(d.getHours())}:${pad(d.getMinutes())}`; };
  const dt = (n, h, m) => fmtDate(daysAgo(n, h, m), true);
  const clsOf = n => CLASSES.find(c => c.name === n);
  const htOf = n => { const c = clsOf(n); return c ? c.headTeacher : "班主任"; };
  const stuOf = no => STUDENTS.find(s => s.no === no);
  const pts = p => `<b class="num" style="color:var(${p < 0 ? "--danger" : "--ok"})">${p > 0 ? "+" : ""}${p}</b>`;
  const handled = new WeakSet();
  const takeParam = ctx => { if (!ctx.params || handled.has(ctx.params)) return false; handled.add(ctx.params); return true; };
  function listen(el, evts, fn) { evts.split(" ").forEach(ev => { const off = STORE.on(ev, p => { if (!el.isConnected) { off(); return; } fn(p, ev); }); }); }
  const btnExp = `<button class="btn" data-exp>${icon("download-2-line")}导出</button>`;
  function bindExport(el, name, masked = "学生姓名已脱敏") { UI.on(el, "click", "[data-exp]", () => { STORE.log(ME, "导出" + name, name, "成功", masked); toast(`已导出《${name}.xlsx》（${masked}）`, "ok"); }); }
  const lock = `<span class="xg-lock">${icon("lock-line")}已加密</span>`;
  const profileLink = (no, text) => stuOf(no) ? `<button class="btn text" data-profile="${esc(no)}">${esc(text || "一人一档")}</button>` : "";
  function bindProfile(root, beforeGo) { UI.on(root, "click", "[data-profile]", (e, b) => { beforeGo && beforeGo(); PC.go("stu/profile", { no: b.dataset.profile }); }); }

  UI.style("xg", `
    .xg-notice{display:flex;align-items:center;gap:10px;padding:10px 14px;border:1px solid var(--brand-100);background:var(--brand-50);border-radius:var(--r-pc);font-size:13px;color:var(--fg);}
    .xg-notice > .ico{color:var(--brand);font-size:16px;flex:none;}
    .xg-notice.warn{border-color:#F7D6B8;background:var(--accent-50);} .xg-notice.warn > .ico{color:var(--accent);}
    .xg-notice .grow{min-width:0;}
    .xg-chg{display:inline-flex;align-items:center;gap:1px;font-family:var(--font-num);font-size:12px;font-weight:600;}
    .xg-chg.up{color:var(--ok);} .xg-chg.down{color:var(--danger);} .xg-chg.flat{color:var(--fg-4);font-weight:400;}
    .xg-rank{display:inline-grid;place-items:center;min-width:24px;height:22px;padding:0 4px;border-radius:var(--r-pc);font-family:var(--font-num);font-weight:600;background:var(--surface-2);color:var(--fg-2);font-size:12px;}
    .xg-rank.top{background:var(--brand);color:#fff;}
    .xg-dim{font-family:var(--font-num);font-size:12px;color:var(--fg-2);} .xg-dim.lo{color:var(--accent);font-weight:600;}
    .xg-photos{display:flex;gap:8px;flex-wrap:wrap;}
    .xg-photo{width:148px;height:100px;border:1px solid var(--line);background:var(--surface-2);border-radius:var(--r-pc);display:flex;flex-direction:column;align-items:center;justify-content:center;gap:4px;color:var(--fg-3);font-size:12px;}
    .xg-photo .ico{font-size:24px;color:var(--fg-4);}
    .xg-thumb{display:inline-grid;place-items:center;width:44px;height:32px;border:1px solid var(--line-2);background:var(--surface-2);border-radius:2px;color:var(--fg-4);font-size:16px;}
    .xg-lock{display:inline-flex;align-items:center;gap:4px;color:var(--fg-3);font-size:12px;}
    .xg-sec{font-weight:600;font-size:13px;margin:16px 0 8px;display:flex;align-items:center;gap:8px;}
    .xg-sec::before{content:"";width:3px;height:13px;background:var(--brand);border-radius:1px;}
    .xg-mini{width:100%;border-collapse:collapse;font-size:13px;}
    .xg-mini th{background:var(--surface-2);color:var(--fg-2);font-weight:600;text-align:left;padding:7px 10px;border-bottom:1px solid var(--line);}
    .xg-mini td{padding:7px 10px;border-bottom:1px solid var(--line-2);}
    .xg-mini td.r,.xg-mini th.r{text-align:right;}
    .xg-kv{display:flex;gap:24px;flex-wrap:wrap;font-size:13px;color:var(--fg-2);}
    .xg-kv b{color:var(--fg);font-family:var(--font-num);}
    .xg-info{padding:10px 14px;border:1px solid var(--line-2);border-radius:var(--r-pc);background:var(--surface-2);font-size:13px;color:var(--fg-2);}
    .xg-info b{color:var(--fg);}
    .xg-batch{border:1px solid var(--line-2);border-radius:var(--r-pc);padding:14px 16px;background:var(--surface);}
    .xg-batch + .xg-batch{margin-top:10px;}
  `);

  /* =========================================================
     0. 主线人物补充记录（运行时注入，保证一人一档 / 排名有内容）
     ========================================================= */
  (function seedPersons() {
    const S = PERSONS.student, A = PERSONS.alertStudent;
    const R = id => D.MORAL_RULES.find(r => r.id === id);
    const add = (id, p, ruleId, time, by, place, remark, count = 1) => { const r = R(ruleId); if (!r || D.MORAL_RECORDS.find(x => x.id === id)) return; D.MORAL_RECORDS.push({ id, no: p.no, name: p.name, cls: p.cls, dept: p.dept, ruleId, cat: r.cat, item: r.name, points: r.points * count, count, by, time, evidence: true, place, remark, status: "有效" }); };
    add("DY2026S001", A, "R01", dt(2, 7, 52), "值周教师", "校门", "07:52 到校，早读已开始");
    add("DY2026S002", A, "R01", dt(9, 7, 55), "值周教师", "校门", "07:55 到校");
    add("DY2026S003", A, "R01", dt(16, 7, 49), "值周教师", "校门", "07:49 到校");
    add("DY2026S004", A, "R05", dt(41, 7, 30), "宿管员", "5栋403", "床铺未整理，物品摆放杂乱");
    add("DY2026S005", A, "R12", dt(27, 15, 0), "团委", "源城区敬老院", "参加团委组织的敬老院志愿服务", 2);
    add("DY2026S011", S, "R10", dt(5, 12, 20), "班主任", "二楼食堂", "拾获校园卡及现金 200 元，主动交还失主");
    add("DY2026S012", S, "R12", dt(12, 9, 0), "团委", "万绿湖景区", "万绿湖环湖志愿服务 3 小时", 3);
    add("DY2026S013", S, "R11", dt(25, 16, 0), "学生科", "河源市技能大赛", "河源市职业院校技能大赛数控车项目二等奖");
    add("DY2026S014", S, "R13", dt(33, 10, 0), "教务科", "—", "取得 1+X 数控车铣加工职业技能等级证书（初级）");
    add("DY2026S015", S, "R04", dt(38, 10, 40), "任课教师", "崇德楼 305", "机械制图课使用手机，已提醒");
    // 少量申诉中记录
    D.MORAL_RECORDS.filter(r => !r.status).slice(6, 9).forEach((r, i) => { r.status = "申诉中"; r.appeal = ["当日已向班主任请假，有请假截图", "宿舍其他同学使用，非本人", "校服送洗，已向值周老师说明"][i]; });
    D.MORAL_RECORDS.sort((a, b) => b.time.localeCompare(a.time));
    const L = (o) => { if (!D.LEAVES.find(x => x.id === o.id)) D.LEAVES.push(o); };
    L({ id: "QJ2026111402", no: S.no, name: S.name, cls: S.cls, dept: S.dept, type: "公假", reason: "参加河源市职业院校技能大赛数控车项目集训", start: "2026-11-14 08:00", end: "2026-11-15 18:00", days: 2, parent: "confirmed", parentAt: "2026-11-13 18:02", teacher: "approved", teacherAt: "2026-11-13 18:30", office: "none", gate: "back", gateAt: "2026-11-15 17:42", createdAt: "2026-11-13 16:20" });
    L({ id: "QJ2026111805", no: A.no, name: A.name, cls: A.cls, dept: A.dept, type: "病假", reason: "牙痛，到河源市口腔医院就诊", start: "2026-11-18 13:30", end: "2026-11-18 17:30", days: 0.5, parent: "confirmed", parentAt: "2026-11-18 12:51", teacher: "approved", teacherAt: "2026-11-18 13:02", office: "none", gate: "back", gateAt: "2026-11-18 17:05", createdAt: "2026-11-18 12:40" });
  })();

  /* =========================================================
     1. 电子假条
     ========================================================= */
  const LEAVE_CFG = { officeDays: 3, overdueHours: 2, nightReturn: "22:00", parentTimeout: 2 };
  function normLeave(l) {
    l.parent = l.parent || "pending"; l.teacher = l.teacher || "pending"; l.office = l.office || "none"; l.gate = l.gate || "none";
    l.createdAt = l.createdAt || l.start || nowStr(); l.days = +l.days || 0;
    return l;
  }
  function leaveState(l) {
    normLeave(l);
    if (l.parent === "rejected") return { key: "rej", text: "家长不同意", tone: "danger" };
    if (l.teacher === "rejected") return { key: "rej", text: "班主任驳回", tone: "danger" };
    if (l.office === "rejected") return { key: "rej", text: "学生科驳回", tone: "danger" };
    if (l.parent === "pending") return { key: "parent", text: "待家长确认", tone: "" };
    if (l.teacher === "pending") return { key: "teacher", text: "待班主任审批", tone: "accent" };
    if (l.office === "pending") return { key: "office", text: "待学生科审批", tone: "accent" };
    if (l.gate === "out") return { key: "out", text: "已离校", tone: "brand" };
    if (l.gate === "back") return { key: "back", text: "已销假", tone: "ok" };
    if (l.gate === "overdue") return { key: "overdue", text: "逾期未归", tone: "danger" };
    return { key: "approved", text: "已批准 待离校", tone: "ok" };
  }
  const LST_OPTS = [["parent", "待家长确认"], ["teacher", "待班主任审批"], ["office", "待学生科审批"], ["approved", "已批准 待离校"], ["out", "已离校"], ["back", "已销假"], ["overdue", "逾期未归"], ["rej", "已驳回"]].map(([value, label]) => ({ value, label }));
  const isPending = l => { const k = leaveState(l).key; return k === "teacher" || k === "office"; };
  function leaveSteps(l) {
    const s = leaveState(l);
    const needOffice = l.days > LEAVE_CFG.officeDays || l.office !== "none";
    const list = [{ label: "学生申请", meta: l.createdAt.slice(5), state: "done" }];
    list.push({ label: "家长确认", meta: l.parent === "pending" ? "等待微信确认" : (l.parentAt || "").slice(5), state: l.parent === "confirmed" ? "done" : l.parent === "rejected" ? "err" : "cur" });
    list.push({ label: "班主任审批", meta: l.teacher === "pending" ? esc(htOf(l.cls)) : (l.teacherAt || "").slice(5), state: l.teacher === "approved" ? "done" : l.teacher === "rejected" ? "err" : l.parent === "confirmed" ? "cur" : "" });
    if (needOffice) list.push({ label: "学生科审批", meta: l.office === "pending" ? `超 ${LEAVE_CFG.officeDays} 天` : (l.officeAt || "").slice(5), state: l.office === "approved" ? "done" : l.office === "rejected" ? "err" : l.office === "pending" ? "cur" : "" });
    const approved = !["rej", "parent", "teacher", "office"].includes(s.key);
    list.push({ label: "门禁放行", meta: l.gate !== "none" && l.gateOutAt ? l.gateOutAt.slice(5) : l.gate === "out" && l.gateAt ? l.gateAt.slice(5) : "", state: ["out", "back", "overdue"].includes(l.gate) ? "done" : approved ? "cur" : "" });
    list.push({ label: "销假", meta: l.gate === "back" && l.gateAt ? l.gateAt.slice(5) : l.gate === "overdue" ? "已逾期" : "", state: l.gate === "back" ? "done" : l.gate === "overdue" ? "err" : l.gate === "out" ? "cur" : "" });
    return list;
  }
  function leaveFlow(l) {
    const p = PERSONS.parent, f = [];
    f.push({ time: l.createdAt, text: `${esc(l.name)} 通过小程序提交${esc(l.type)}申请，请假 ${l.days} 天` });
    if (l.parent !== "pending") f.push({ time: l.parentAt || l.createdAt, text: `家长${l.no === PERSONS.student.no ? `（${p.rel}）` : ""}微信确认：${l.parent === "confirmed" ? "同意" : "不同意"}`, tone: l.parent === "rejected" ? "danger" : "" });
    if (l.teacher !== "pending") f.push({ time: l.teacherAt || l.createdAt, text: `班主任 ${esc(l.teacherBy || htOf(l.cls))} ${l.teacher === "approved" ? "审批通过" : "驳回"}${l.teacherNote ? "：" + esc(l.teacherNote) : ""}`, tone: l.teacher === "rejected" ? "danger" : "ok" });
    if (l.office === "approved" || l.office === "rejected") f.push({ time: l.officeAt || l.teacherAt || l.createdAt, text: `学生科 ${esc(l.officeBy || ME)} ${l.office === "approved" ? "审批通过" : "驳回"}${l.officeNote ? "：" + esc(l.officeNote) : ""}`, tone: l.office === "rejected" ? "danger" : "ok" });
    if (l.gate === "out" || l.gate === "back" || l.gate === "overdue") f.push({ time: l.gateOutAt || (l.gate === "out" ? l.gateAt : l.start), text: "智威门禁：校门闸机刷脸出校，假条核验通过" });
    if (l.gate === "back") f.push({ time: l.gateAt || l.end, text: l.backBy ? `${esc(l.backBy)} 手工登记销假` : "智威门禁：返校刷脸，系统自动销假", tone: "ok" });
    if (l.gate === "overdue") f.push({ time: l.end, text: `超过假期结束时间 ${LEAVE_CFG.overdueHours} 小时未返校，已提醒班主任`, tone: "danger" });
    (l.flow || []).forEach(x => f.push(x));
    return f.sort((a, b) => String(a.time).localeCompare(String(b.time)));
  }
  function approveLeave(l, note) {
    const t = nowStr();
    if (l.teacher === "pending") { l.teacher = "approved"; l.teacherAt = t; l.teacherBy = htOf(l.cls); l.teacherNote = note || ""; if (l.days > LEAVE_CFG.officeDays) l.office = "pending"; }
    else if (l.office === "pending") { l.office = "approved"; l.officeAt = t; l.officeBy = ME; l.officeNote = note || ""; }
    else return false;
    STORE.log(ME, "审批通过假条", `${l.id} ${l.name} ${l.type}${l.days}天`);
    STORE.emit("leave:update", { leave: l });
    return true;
  }
  function rejectLeave(l, reason) {
    const t = nowStr();
    if (l.teacher === "pending") { l.teacher = "rejected"; l.teacherAt = t; l.teacherBy = htOf(l.cls); l.teacherNote = reason; }
    else if (l.office === "pending") { l.office = "rejected"; l.officeAt = t; l.officeBy = ME; l.officeNote = reason; }
    else return false;
    l.rejectReason = reason;
    STORE.log(ME, "驳回假条", `${l.id} ${l.name}`, "成功", `驳回原因：${reason}`);
    STORE.emit("leave:update", { leave: l });
    return true;
  }
  function leaveToAlert(l, done) {
    let a = l.alertId && D.ALERTS.find(x => x.id === l.alertId);
    if (!a) {
      a = { id: "YJ" + fmtDate(DATA.TODAY).replace(/-/g, "") + String(100 + D.ALERTS.length).slice(-3), level: "mid", type: "假条逾期", title: `假条 ${l.id} 已逾期未销假（${l.name}）`, target: l.name, targetNo: l.no, cls: l.cls, dept: l.dept, source: "电子假条", time: nowStr(), status: "todo", owner: "" };
      D.ALERTS.unshift(a); l.alertId = a.id;
      (l.flow = l.flow || []).push({ time: nowStr(), text: `${ME} 转入预警中心处置（${a.id}）`, tone: "warn" });
      STORE.log(ME, "假条逾期转预警", `${l.id} → ${a.id}`);
      STORE.emit("alert:update", { alert: a });
    }
    PC.openAlert(a, null, done);
  }

  function openLeave(l, onDone) {
    normLeave(l);
    const s = leaveState(l);
    const stu = stuOf(l.no);
    const cnt = D.LEAVES.filter(x => x.no === l.no).length;
    const canApprove = s.key === "teacher" || s.key === "office";
    const opField = [{ key: "note", label: "审批意见", type: "textarea", full: true, placeholder: "通过可不填；驳回时必须填写原因，将推送给学生和家长" }];
    const footer = canApprove ? [{ text: "取消" }, { text: "驳回", type: "danger", onClick: reject }, { text: s.key === "office" ? "学生科审批通过" : "审批通过", type: "primary", onClick: approve }]
      : s.key === "parent" ? [{ text: "关闭" }, { text: "催办家长", type: "primary", onClick: remind }]
      : s.key === "out" ? [{ text: "关闭" }, { text: "登记销假", type: "primary", onClick: back }]
      : s.key === "overdue" ? [{ text: "关闭" }, { text: "登记销假", onClick: back }, { text: "转预警处置", type: "primary", onClick: d => { d.close(); leaveToAlert(l, onDone); return false; } }]
      : [{ text: "关闭" }];
    const d = drawer({
      title: `假条详情 · ${l.id}`, width: 760,
      body: `
        <div class="row wrap" style="gap:8px;margin-bottom:14px;">${tag(s.text, s.tone)}${tag(l.type, "brand")}${l.days > LEAVE_CFG.officeDays ? tag(`超 ${LEAVE_CFG.officeDays} 天`, "warn") : ""}<b style="font-size:15px;">${esc(l.name)} · ${esc(l.cls)} · ${l.days} 天</b></div>
        ${steps(leaveSteps(l))}
        <div class="mt16">${desc([["学生", `${esc(l.name)}（${esc(l.no)}）${profileLink(l.no)}`], ["班级", esc(l.cls)], ["请假类型", esc(l.type)], ["请假天数", `${l.days} 天`], ["开始时间", esc(l.start)], ["结束时间", esc(l.end)], ["请假事由", esc(l.reason), true], ["班主任", esc(htOf(l.cls))], ["家长电话", l.no === PERSONS.student.no ? PERSONS.parent.phone + "（已绑定微信）" : stu ? "已绑定微信" : "—"], ["宿舍", esc(stu ? stu.dorm : "—")], ["本学期请假", `${cnt} 次`], ["附件", l.type === "病假" ? `${icon("image-line")} 就诊证明.jpg` : "—"], ["驳回原因", l.rejectReason ? `<span style="color:var(--danger)">${esc(l.rejectReason)}</span>` : ""]])}</div>
        <div class="xg-sec">流转记录</div>
        ${timeline(leaveFlow(l))}
        ${canApprove ? `<div class="xg-sec">审批处理 · 当前节点：${s.key === "office" ? `学生科审批（${esc(ME)}）` : `班主任审批（${esc(htOf(l.cls))}）`}</div>${form(opField)}` : ""}`,
      footer
    });
    bindProfile(d.el, () => d.close());
    const done = () => onDone && onDone();
    function approve(dd) {
      const v = readForm(dd.body, opField) || {};
      const toOffice = l.teacher === "pending" && l.days > LEAVE_CFG.officeDays;
      approveLeave(l, v.note); done();
      toast(toOffice ? `班主任已通过，超 ${LEAVE_CFG.officeDays} 天已流转至学生科审批` : "审批通过，电子假条已生效，门禁同步放行", "ok");
    }
    function reject(dd) {
      const fi = dd.body.querySelector('.fi[data-k="note"]');
      const v = (fi.querySelector("textarea").value || "").trim();
      fi.classList.remove("err"); const old = fi.querySelector(".errmsg"); if (old) old.remove();
      if (!v) { fi.classList.add("err"); fi.insertAdjacentHTML("beforeend", `<div class="errmsg">驳回时必须填写原因</div>`); return false; }
      rejectLeave(l, v); done(); toast("已驳回，原因已推送给学生和家长", "warn");
    }
    function remind() {
      (l.flow = l.flow || []).push({ time: nowStr(), text: `${ME} 发送微信 + 短信催办家长确认` });
      STORE.log(ME, "催办家长确认假条", l.id); STORE.emit("leave:update", { leave: l }); done();
      toast("已向家长发送微信与短信提醒", "ok");
    }
    function back() {
      l.gateOutAt = l.gateOutAt || l.gateAt || l.start; l.gate = "back"; l.gateAt = nowStr(); l.backBy = ME;
      STORE.log(ME, "登记销假", `${l.id} ${l.name}`); STORE.emit("leave:update", { leave: l }); done();
      toast("已登记销假", "ok");
    }
    return d;
  }

  PC.page("xg/leave", {
    render(el, ctx) {
      const known = new Set(D.LEAVES.map(l => l.id));
      const all = () => PC.scopeFilter(D.LEAVES.map(normLeave)).slice().sort((a, b) => (b._new ? 1 : 0) - (a._new ? 1 : 0) || b.createdAt.localeCompare(a.createdAt));
      el.innerHTML = `
        ${PC.header({ title: "电子假条 · 审批台账", desc: `学生申请 → 家长确认 → 班主任审批 → 超 ${LEAVE_CFG.officeDays} 天学生科审批 → 门禁放行 / 销假；假条状态与智威门禁实时同步`, actions: `<button class="btn" data-go="xg/leave-rule">${icon("settings-3-line")}请假规则</button><button class="btn" data-go="xg/leave-stat">${icon("bar-chart-box-line")}假条统计</button>${btnExp}` })}
        <div data-notice></div>
        <div data-kpi></div>
        <div class="card" data-tbl></div>`;
      const renderKpi = () => {
        const A = all(), c = k => A.filter(l => leaveState(l).key === k).length;
        el.querySelector("[data-kpi]").innerHTML = kpis([
          { label: "待我审批", value: c("teacher") + c("office"), unit: "条", icon: "file-list-3-line", tone: c("teacher") + c("office") ? "warn" : "", foot: `其中学生科 ${c("office")} 条` },
          { label: "待家长确认", value: c("parent"), unit: "条", icon: "parent-line", foot: `超 ${LEAVE_CFG.parentTimeout} 小时自动提醒` },
          { label: "当前离校", value: c("out"), unit: "人", icon: "door-open-line", foot: "门禁出校且未销假" },
          { label: "逾期未归", value: c("overdue"), unit: "人", icon: "alarm-warning-line", tone: c("overdue") ? "danger" : "", foot: "可转预警中心处置" },
          { label: "本学期假条", value: A.length, unit: "条", icon: "archive-line", foot: `已销假 ${c("back")} 条` }
        ], 5);
      };
      renderKpi();
      const t = table(el.querySelector("[data-tbl]"), {
        rowKey: "id", selectable: true, pageSize: 10, dataFn: all,
        filters: [
          { key: "q", placeholder: "搜索姓名 / 学号 / 假条号", width: 200, match: (r, v) => (r.name + r.no + r.id).includes(v) },
          { key: "type", label: "类型", type: "select", options: ["事假", "病假", "公假", "周末留宿"], width: 110 },
          { key: "st", label: "状态", type: "select", options: LST_OPTS, width: 140, match: (r, v) => leaveState(r).key === v },
          { key: "dept", label: "专业部", type: "select", options: DATA.DEPTS.map(d => d.name), width: 150 }
        ],
        batchActions: [
          { text: "批量通过", icon: "check-line", type: "primary", onClick: (rows, api) => { const ok = rows.filter(isPending); ok.forEach(l => approveLeave(l, "批量审批通过")); toast(ok.length ? `已批量通过 ${ok.length} 条${rows.length - ok.length ? `，${rows.length - ok.length} 条不在审批节点已跳过` : ""}` : "所选假条均不在待审批节点", ok.length ? "ok" : "warn"); api.clearSelection(); renderKpi(); } },
          { text: "导出所选", icon: "download-2-line", onClick: rows => { STORE.log(ME, "导出假条", `${rows.length} 条`, "成功", "学生姓名已脱敏"); toast(`已导出 ${rows.length} 条假条（姓名已脱敏）`, "ok"); } }
        ],
        columns: [
          { title: "假条编号", render: r => `<span class="num">${esc(r.id)}</span>${r._new ? " " + tag("新", "accent") : ""}` },
          { title: "学生", render: r => `${esc(r.name)}<div class="muted num" style="font-size:12px;">${esc(r.no)}</div>` },
          { title: "班级", render: r => esc(r.cls) },
          { title: "类型", width: 80, render: r => esc(r.type) },
          { title: "起止时间", render: r => `<span class="num" style="font-size:12px;">${esc(String(r.start).slice(5))} 至 ${esc(String(r.end).slice(5))}</span>` },
          { title: "天数", width: 60, align: "right", render: r => `<span class="num">${r.days}</span>` },
          { title: "当前状态", render: r => { const s = leaveState(r); return tag(s.text, s.tone); } },
          { title: "提交时间", render: r => `<span class="num muted">${esc(r.createdAt.slice(5))}</span>` },
          { title: "操作", cls: "c-ops", render: r => ops([{ op: "view", text: isPending(r) ? "审批" : "查看" }]) }
        ],
        onRowClick: r => openLeave(r, refresh),
        onOp: (op, r) => openLeave(r, refresh)
      });
      function refresh() { t.reload(); renderKpi(); }
      listen(el, "leave:update", p => {
        const l = p && p.leave;
        if (l && !D.LEAVES.find(x => x.id === l.id)) D.LEAVES.unshift(l);
        if (l && !known.has(l.id)) {
          known.add(l.id); l._new = true; normLeave(l);
          el.querySelector("[data-notice]").innerHTML = `<div class="xg-notice warn">${icon("notification-3-line")}<span class="grow">收到新的请假申请：<b>${esc(l.name)}</b>（${esc(l.cls)}）${esc(l.type)} ${l.days} 天，${esc(leaveState(l).text)}</span><button class="btn sm" data-open="${esc(l.id)}">查看</button></div>`;
        }
        refresh();
      });
      UI.on(el, "click", "[data-open]", (e, b) => { const l = D.findLeave(b.dataset.open); if (l) openLeave(l, refresh); });
      UI.on(el, "click", "[data-go]", (e, b) => PC.go(b.dataset.go));
      bindExport(el, "电子假条台账");
      if (ctx.params.id && takeParam(ctx)) { const l = D.findLeave(ctx.params.id); if (l) setTimeout(() => openLeave(l, refresh), 60); }
    }
  });

  // ---------- 假条统计 ----------
  PC.page("xg/leave-stat", {
    render(el, ctx) {
      const rng = makeRng(818);
      const n = PC.scopeNum;
      const days = Array.from({ length: 14 }, (_, i) => fmtDate(daysAgo(13 - i)).slice(5));
      const trend = days.map((d, i) => n(rng.int(48, 96) + (i % 7 === 4 ? 60 : 0), 1));
      const types = [["事假", 46], ["病假", 31], ["公假", 9], ["周末留宿", 14]];
      const total = trend.reduce((s, x) => s + x, 0);
      const rows = PC.scopeFilter(CLASSES.map(c => { const r = makeRng(c.name.length * 131 + c.size); const tot = r.int(2, 26); const sick = Math.round(tot * r.int(20, 45) / 100); return { cls: c.name, dept: c.dept, grade: c.grade, ht: c.headTeacher, size: c.size, tot, sick, personal: tot - sick - r.int(0, 2), avg: (r.int(6, 22) / 10).toFixed(1), overdue: r.chance(0.12) ? 1 : 0, timely: r.int(88, 100) }; }), "dept", "cls");
      el.innerHTML = `
        ${PC.header({ title: "假条统计", desc: `${SCHOOL.term} · 近 14 日 · 当前视角：${ctx.scope.label}`, actions: btnExp })}
        ${kpis([
          { label: "近 14 日假条", value: fmt(total), unit: "条", icon: "file-list-3-line" },
          { label: "日均请假", value: (total / 14).toFixed(1), unit: "人次", icon: "line-chart-line" },
          { label: "平均审批时长", value: "26", unit: "分钟", icon: "timer-line", foot: "班主任节点 18 分钟" },
          { label: "门禁核验率", value: "99.6", unit: "%", icon: "door-open-line", foot: "出校均核验电子假条" },
          { label: "逾期未销假", value: n(7, 0), unit: "人次", icon: "alarm-warning-line", tone: "warn" }
        ], 5)}
        <div class="grid" style="grid-template-columns:minmax(0,2fr) minmax(0,1fr);">
          ${card("请假趋势", chart.line({ labels: days, series: [{ name: "假条数", data: trend }], height: 220 }))}
          ${card("请假类型", `<div class="row" style="gap:20px;justify-content:center;">${chart.donut({ items: types.map(([l, v]) => ({ label: l, value: v })), center: [fmt(total), "近 14 日"] })}${chart.legend(types.map(([l, v]) => ({ label: l, value: v + "%" })))}</div>`)}
        </div>
        <div class="card"><div class="card-hd"><h3>班级请假统计</h3><div class="row muted" style="font-size:12px;">点击班级查看该班假条</div></div><div data-tbl></div></div>`;
      table(el.querySelector("[data-tbl]"), {
        rowKey: "cls", data: rows.sort((a, b) => b.tot - a.tot), pageSize: 10,
        filters: [{ key: "cls", placeholder: "搜索班级" }, { key: "grade", label: "年级", type: "select", options: ["2026级", "2025级", "2024级"], width: 110 }, { key: "dept", label: "专业部", type: "select", options: DATA.DEPTS.map(d => d.name), width: 150 }],
        columns: [
          { title: "班级", render: r => esc(r.cls) }, { title: "专业部", render: r => esc(r.dept) }, { title: "班主任", render: r => esc(r.ht) },
          { title: "人数", align: "right", render: r => `<span class="num">${r.size}</span>` },
          { title: "假条数", align: "right", render: r => `<b class="num">${r.tot}</b>` },
          { title: "病假", align: "right", render: r => `<span class="num">${r.sick}</span>` },
          { title: "事假", align: "right", render: r => `<span class="num">${Math.max(0, r.personal)}</span>` },
          { title: "平均时长(天)", align: "right", render: r => `<span class="num">${r.avg}</span>` },
          { title: "审批及时率", width: 160, render: r => UI.progress(r.timely, r.timely < 92 ? "warn" : "") },
          { title: "逾期", align: "right", render: r => r.overdue ? tag(r.overdue + " 次", "danger") : `<span class="muted">0</span>` }
        ],
        onRowClick: r => {
          const ls = D.LEAVES.filter(l => l.cls === r.cls);
          const dd = drawer({ title: `${r.cls} · 假条明细`, width: 760, body: `${desc([["班主任", esc(r.ht)], ["专业部", esc(r.dept)], ["近 14 日假条", r.tot + " 条"], ["审批及时率", r.timely + "%"]])}<div class="xg-sec">台账记录（${ls.length}）</div>${ls.length ? `<table class="xg-mini"><thead><tr><th>假条号</th><th>学生</th><th>类型</th><th>起止</th><th>状态</th></tr></thead><tbody>${ls.map(l => { const s = leaveState(l); return `<tr><td class="num"><button class="btn text" data-lid="${l.id}">${l.id}</button></td><td>${esc(l.name)}</td><td>${esc(l.type)}</td><td class="num">${esc(String(l.start).slice(5))}</td><td>${tag(s.text, s.tone)}</td></tr>`; }).join("")}</tbody></table>` : UI.empty("台账样本中暂无该班假条")}`, footer: [{ text: "关闭" }] });
          UI.on(dd.el, "click", "[data-lid]", (e, b) => { dd.close(); PC.go("xg/leave", { id: b.dataset.lid }); });
        }
      });
      bindExport(el, "假条统计报表", "按班级汇总，不含个人信息");
    }
  });

  // ---------- 请假规则 ----------
  const LEAVE_RULES = [
    { id: "LR01", type: "事假", maxDays: 7, parent: true, attach: "无", office: `超 ${LEAVE_CFG.officeDays} 天`, back: "门禁自动销假", enabled: true, note: "节假日前一天 12:00 后不受理事假" },
    { id: "LR02", type: "病假", maxDays: 15, parent: true, attach: "就诊证明（超 1 天必传）", office: `超 ${LEAVE_CFG.officeDays} 天`, back: "门禁自动销假", enabled: true, note: "急病可先离校后补假，24 小时内补齐" },
    { id: "LR03", type: "公假", maxDays: 10, parent: false, attach: "活动通知 / 集训文件", office: "全部", back: "班主任手工销假", enabled: true, note: "由带队教师统一发起" },
    { id: "LR04", type: "周末留宿", maxDays: 2, parent: true, attach: "无", office: "不需要", back: "宿管核验", enabled: true, note: "周五 16:00 前提交，宿管同步留宿名单" },
    { id: "LR05", type: "离校实习", maxDays: 180, parent: true, attach: "三方协议", office: "全部", back: "实习结束自动返校登记", enabled: true, note: "与实习就业模块联动" },
    { id: "LR06", type: "丧假", maxDays: 5, parent: true, attach: "无", office: `超 ${LEAVE_CFG.officeDays} 天`, back: "门禁自动销假", enabled: false, note: "按事假流程处理" }
  ];
  PC.page("xg/leave-rule", {
    render(el) {
      const flow = () => `<div class="flow">
        <div class="fn start"><div class="fn-t">学生申请</div><div class="fn-s">小程序</div></div><div class="farrow"></div>
        <div class="fn"><div class="fn-t">家长确认</div><div class="fn-s">微信 · 超 ${LEAVE_CFG.parentTimeout}h 提醒</div></div><div class="farrow"></div>
        <div class="fn"><div class="fn-t">班主任审批</div><div class="fn-s">≤${LEAVE_CFG.officeDays}天直接放行</div></div><div class="farrow cond-label"><span class="fl">超 ${LEAVE_CFG.officeDays} 天</span></div>
        <div class="fn cond"><div class="fn-t">专业部复审</div><div class="fn-s">系部学工副主任</div></div><div class="farrow cond-label"><span class="fl">超 5 天</span></div>
        <div class="fn cond"><div class="fn-t">学生科终审</div><div class="fn-s">${esc(ME)}</div></div><div class="farrow"></div>
        <div class="fn end"><div class="fn-t">门禁放行 / 销假</div><div class="fn-s">逾期 ${LEAVE_CFG.overdueHours}h 预警</div></div></div>`;
      el.innerHTML = `
        ${PC.header({ title: "请假规则", desc: "按请假类型配置时长上限、审批节点、附件与销假方式；流程节点与系统管理 · 流程配置保持一致", actions: `<button class="btn" data-param>${icon("equalizer-line")}全局参数</button><button class="btn primary" data-add>${icon("add-line")}新增类型</button>` })}
        ${card("审批流程", `<div data-flow>${flow()}</div><div class="xg-kv"><span>学生科审批阈值 <b data-v1>${LEAVE_CFG.officeDays}</b> 天</span><span>家长确认超时提醒 <b>${LEAVE_CFG.parentTimeout}</b> 小时</span><span>逾期预警 <b>${LEAVE_CFG.overdueHours}</b> 小时</span><span>晚归判定 <b>${LEAVE_CFG.nightReturn}</b></span></div>`, `<button class="btn text" data-go="sys/flow">流程配置 ${icon("arrow-right-s-line")}</button>`)}
        <div class="card" data-tbl></div>`;
      const fields = [
        { key: "type", label: "请假类型", type: "input", required: true },
        { key: "maxDays", label: "最长天数", type: "number", required: true },
        { key: "parent", label: "家长确认", type: "radio", options: ["需要", "不需要"], value: "需要" },
        { key: "office", label: "学生科审批", type: "select", options: [`超 ${LEAVE_CFG.officeDays} 天`, "全部", "不需要"] },
        { key: "attach", label: "附件要求", type: "input", placeholder: "例：就诊证明" },
        { key: "back", label: "销假方式", type: "select", options: ["门禁自动销假", "班主任手工销假", "宿管核验", "实习结束自动返校登记"] },
        { key: "note", label: "说明", type: "textarea", full: true }
      ];
      const t = table(el.querySelector("[data-tbl]"), {
        rowKey: "id", data: LEAVE_RULES, pager: false, toolbar: "", toolbarLeft: `<b>请假类型（${LEAVE_RULES.length}）</b>`,
        columns: [
          { title: "请假类型", render: r => `<b>${esc(r.type)}</b>` }, { title: "最长天数", align: "right", render: r => `<span class="num">${r.maxDays}</span>` },
          { title: "家长确认", render: r => r.parent ? tag("需要", "brand") : tag("不需要") }, { title: "学生科审批", render: r => esc(r.office) },
          { title: "附件要求", render: r => esc(r.attach) }, { title: "销假方式", render: r => esc(r.back) },
          { title: "说明", render: r => `<span class="muted">${esc(r.note)}</span>` },
          { title: "启用", render: r => `<button class="switch ${r.enabled ? "on" : ""}" data-toggle="${r.id}" title="启用 / 停用"></button>` },
          { title: "操作", cls: "c-ops", render: () => ops([{ op: "edit", text: "编辑" }]) }
        ],
        onRowClick: r => edit(r), onOp: (op, r) => edit(r)
      });
      UI.on(el, "click", "[data-toggle]", (e, b) => { const r = LEAVE_RULES.find(x => x.id === b.dataset.toggle); r.enabled = !r.enabled; STORE.log(ME, r.enabled ? "启用请假类型" : "停用请假类型", r.type); toast(`已${r.enabled ? "启用" : "停用"}「${r.type}」，小程序请假类型同步更新`, "ok"); t.reload(); });
      function edit(r) {
        const isNew = !r;
        drawer({ title: isNew ? "新增请假类型" : `编辑请假类型 · ${r.type}`, width: 560, body: form(fields, r ? { ...r, parent: r.parent ? "需要" : "不需要" } : {}), footer: [{ text: "取消" }, { text: "保存", type: "primary", onClick: d => {
          const v = readForm(d.body, fields); if (!v) return false;
          const obj = { ...v, maxDays: +v.maxDays, parent: v.parent !== "不需要" };
          if (isNew) LEAVE_RULES.push({ id: STORE.seq("LR"), enabled: true, ...obj }); else Object.assign(r, obj);
          STORE.log(ME, isNew ? "新增请假类型" : "修改请假规则", v.type); toast("规则已保存并生效", "ok"); t.setData(LEAVE_RULES);
        } }] });
      }
      UI.on(el, "click", "[data-add]", () => edit(null));
      UI.on(el, "click", "[data-go]", (e, b) => PC.go(b.dataset.go));
      UI.on(el, "click", "[data-param]", () => {
        const pf = [{ key: "officeDays", label: "学生科审批阈值（天）", type: "number", value: LEAVE_CFG.officeDays, required: true, hint: "请假天数超过该值需学生科审批" }, { key: "parentTimeout", label: "家长确认超时（小时）", type: "number", value: LEAVE_CFG.parentTimeout }, { key: "overdueHours", label: "逾期预警（小时）", type: "number", value: LEAVE_CFG.overdueHours }, { key: "nightReturn", label: "晚归判定时间", type: "input", value: LEAVE_CFG.nightReturn }];
        modal({ title: "全局参数", width: 720, body: form(pf), footer: [{ text: "取消" }, { text: "保存", type: "primary", onClick: m => { const v = readForm(m.body, pf); if (!v) return false; LEAVE_CFG.officeDays = +v.officeDays; LEAVE_CFG.parentTimeout = +v.parentTimeout || 2; LEAVE_CFG.overdueHours = +v.overdueHours || 2; LEAVE_CFG.nightReturn = v.nightReturn; STORE.log(ME, "修改请假全局参数", `学生科阈值 ${v.officeDays} 天`); toast("参数已保存，新提交的假条按新规则流转", "ok"); el.querySelector("[data-flow]").innerHTML = flow(); el.querySelector("[data-v1]").textContent = LEAVE_CFG.officeDays; } }] });
      });
    }
  });

  /* =========================================================
     2. 德育量化 + 文明班评比计算引擎
     ========================================================= */
  const DIMS = [
    { k: "att", name: "出勤考勤", s: "考勤", full: 10 }, { k: "class", name: "课堂纪律", s: "课堂", full: 10 }, { k: "ex", name: "两操集会", s: "两操", full: 8 },
    { k: "clean", name: "教室卫生", s: "卫生", full: 10 }, { k: "dormh", name: "宿舍内务", s: "内务", full: 10 }, { k: "dormd", name: "宿舍纪律", s: "宿纪", full: 8 },
    { k: "look", name: "仪容仪表", s: "仪表", full: 6 }, { k: "safe", name: "实训安全", s: "实训", full: 10 }, { k: "civ", name: "文明礼仪", s: "礼仪", full: 6 },
    { k: "good", name: "好人好事", s: "好事", full: 6, bonus: true }, { k: "skill", name: "技能竞赛", s: "竞赛", full: 8, bonus: true }, { k: "act", name: "班级活动", s: "活动", full: 8 }
  ];
  const DIM_NAME = Object.fromEntries(DIMS.map(d => [d.k, d.name]));
  const RULE_DIM = { R01: "att", R02: "att", R03: "dormd", R04: "class", R05: "dormh", R06: "dormd", R07: "dormd", R08: "look", R09: "safe", R10: "good", R11: "skill", R12: "good", R13: "skill", R14: "clean" };
  const CAT_DIM = { "纪律": "class", "宿舍": "dormd", "仪容": "look", "安全": "safe", "奖励": "good", "卫生": "clean", "文明": "civ", "活动": "act" };
  D.MORAL_RULES.forEach(r => { if (!r.dim) r.dim = RULE_DIM[r.id] || CAT_DIM[r.cat] || "civ"; if (!r.period) r.period = "按次"; });
  const ruleOf = id => D.MORAL_RULES.find(r => r.id === id);
  const dimOf = rec => { const r = ruleOf(rec.ruleId); return (r && r.dim) || RULE_DIM[rec.ruleId] || CAT_DIM[rec.cat] || "civ"; };
  const CIVIL = { k: 0.1, base: 100, cycleName: "第 14 周", W: ["2026-11-30", "2026-12-06"], W0: ["2026-11-23", "2026-11-29"], published: false, ratio: 30 };
  const GRADES = ["2026级", "2025级", "2024级"];
  const inRange = (t, r) => { const d = String(t).slice(0, 10); return d >= r[0] && d <= r[1]; };
  const BASE = {};
  (function () {
    const rng = makeRng(1414);
    CLASSES.forEach(c => { const b = {}; DIMS.forEach(d => { b[d.k] = d.bonus ? +(d.full * 0.45 + rng.int(0, 22) / 10).toFixed(1) : +(d.full - rng.int(0, 9) / 10).toFixed(1); }); BASE[c.name] = b; });
  })();
  function civilCompute(range) {
    const by = {};
    D.MORAL_RECORDS.forEach(r => { if (r.status !== "已撤销" && inRange(r.time, range)) (by[r.cls] = by[r.cls] || []).push(r); });
    const rows = CLASSES.map(c => {
      const b = BASE[c.name] || {}; const adj = {}; DIMS.forEach(d => (adj[d.k] = 0));
      (by[c.name] || []).forEach(r => { adj[dimOf(r)] += r.points * CIVIL.k; });
      const dims = {}; let total = 0;
      DIMS.forEach(d => { const v = Math.max(0, Math.min(d.full, (b[d.k] || 0) + adj[d.k])); dims[d.k] = v; total += v; });
      return { cls: c.name, dept: c.dept, grade: c.grade, ht: c.headTeacher, base: b, dims, adj, total: Math.round(total * 100) / 100, recs: by[c.name] || [] };
    });
    GRADES.forEach(g => rows.filter(r => r.grade === g).sort((a, b) => b.total - a.total || a.cls.localeCompare(b.cls)).forEach((r, i, arr) => { r.rank = i + 1; r.of = arr.length; }));
    return rows;
  }
  const rankMap = rows => Object.fromEntries(rows.map(r => [r.cls, r.rank]));
  // 演示校准：保证"24汽修2班 新增一条无假条夜不归宿"后年级名次恰好下降 2 位
  (function tuneKey() {
    const K = PERSONS.alertStudent.cls, kb = BASE[K], c = clsOf(K);
    if (!kb || !c) return;
    kb.dormd = 8; kb.act = 6; kb.civ = 4.2; kb.class = 8.2; kb.ex = 6.2; kb.look = 4.2;
    const rows = civilCompute(CIVIL.W);
    const me = rows.find(r => r.cls === K);
    const others = rows.filter(r => r.grade === c.grade && r.cls !== K).map(r => r.total);
    const drop = CIVIL.k * Math.abs((ruleOf("R03") || { points: -10 }).points);
    const rk = T => others.filter(x => x > T).length + 1;
    let best = null;
    for (let T = 99.5; T > 80; T = Math.round((T - 0.01) * 100) / 100) {
      const a = rk(T), b = rk(T - drop);
      if (b - a !== 2 || a < 4 || a > 14) continue;
      const m = Math.min(...others.map(x => Math.min(Math.abs(x - T), Math.abs(x - (T - drop)))));
      if (m > 0.03 && (!best || m > best.m + 0.02 || (Math.abs(m - best.m) <= 0.02 && a < best.a))) best = { T, m, a };
    }
    if (!best) return;
    let delta = best.T - me.total;
    for (const k of ["act", "civ", "class", "ex", "look", "att", "clean"]) {
      const full = DIMS.find(d => d.k === k).full;
      const room = delta > 0 ? full - me.dims[k] : -me.dims[k] + 0.5;
      const step = delta > 0 ? Math.min(delta, room) : Math.max(delta, room);
      kb[k] = Math.round((kb[k] + step) * 1000) / 1000; delta -= step;
      if (Math.abs(delta) < 0.001) break;
    }
  })();
  let civilPrev = rankMap(civilCompute(CIVIL.W0)), civilCur = rankMap(civilCompute(CIVIL.W)), civilNote = null;
  function civilRecalc(note) {
    civilPrev = civilCur; civilCur = rankMap(civilCompute(CIVIL.W));
    if (note) civilNote = { ...note, before: note.cls ? civilPrev[note.cls] : null, after: note.cls ? civilCur[note.cls] : null, time: nowStr() };
    return civilNote;
  }
  STORE.on("moral:add", p => { const r = p && p.record; civilRecalc(r ? { cls: r.cls, text: `${r.name} ${r.item} ${r.points > 0 ? "+" : ""}${r.points}` } : { text: "德育记录变动" }); });
  STORE.on("moral:update", p => { const r = p && p.record; civilRecalc(r ? { cls: r.cls, text: `${r.name} ${r.item} 记录${r.status === "已撤销" ? "撤销" : "变更"}` } : { text: "量化规则调整" }); });
  const chgHtml = (prev, cur) => { if (prev == null) return `<span class="xg-chg flat">新</span>`; const d = prev - cur; return d > 0 ? `<span class="xg-chg up">${icon("arrow-up-line")}${d}</span>` : d < 0 ? `<span class="xg-chg down">${icon("arrow-down-line")}${-d}</span>` : `<span class="xg-chg flat">—</span>`; };

  // ---------- 加分扣分 ----------
  const MST = { "有效": "ok", "申诉中": "warn", "已撤销": "" };
  function openMoralForm(preset, onSaved) {
    const studs = PC.scopeFilter(STUDENTS);
    const rules = D.MORAL_RULES.filter(r => r.enabled);
    const fields = [
      { key: "no", label: "选择学生", type: "select", multiple: true, required: true, full: true, placeholder: "点击搜索学号 / 姓名 / 班级，可多选学生批量录入", options: studs.map(s => ({ value: s.no, label: `${s.name} · ${s.no} · ${s.cls}` })), value: preset.no ? [preset.no] : [] },
      { key: "ruleId", label: "量化项目", type: "select", required: true, placeholder: "请选择（来自量化规则字典）", options: rules.map(r => ({ value: r.id, label: `[${r.cat}] ${r.name}（${r.points > 0 ? "+" : ""}${r.points} 分/${r.unit}）` })), value: preset.ruleId || "" },
      { key: "count", label: "次数 / 数量", type: "number", required: true, value: 1 },
      { key: "points", label: "分值", type: "input", value: "", hint: "按量化规则自动带出：单项分值 × 次数" },
      { key: "time", label: "发生时间", type: "datetime", required: true, value: nowStr().replace(" ", "T") },
      { key: "place", label: "发生地点", type: "input", placeholder: "例：5栋403 / 实训中心 E101" },
      { key: "by", label: "记录人", type: "select", options: ["学生科", "值周教师", "宿管员", "班主任", "任课教师"], value: "学生科" },
      { key: "scope", label: "计分范围", type: "readonly", value: `<span class="muted" data-scope>选择项目后显示</span>` },
      { key: "evidence", label: "佐证材料", type: "upload", placeholder: "现场照片 / 门禁记录截图", full: true },
      { key: "remark", label: "情况说明", type: "textarea", full: true, placeholder: "简要描述事实经过，将同步推送给班主任和家长" }
    ];
    const al = D.ALERTS.find(a => a.type === "未归寝" && a.targetNo && studs.find(s => s.no === a.targetNo));
    return drawer({
      title: "新增德育记录（支持搜索多选学生批量录入）", width: 760,
      body: (b) => {
        b.innerHTML = `${al ? `<div class="xg-notice warn">${icon("alarm-warning-line")}<span class="grow">关联预警：${esc(al.title)}（${esc(al.time.slice(5))}）</span><button class="btn sm" data-fill>带入预警信息</button></div>` : ""}
          <div class="xg-info mt12" data-info>请选择学生（支持按姓名、学号、班级搜索并多选），系统将自动带出班级、宿舍与近期德育情况</div>
          <div class="mt12">${form(fields)}</div>`;
        const $ = s => b.querySelector(s);
        const sel = $('[name="no"]'), rule = $('[name="ruleId"]'), cnt = $('[name="count"]'), p = $('[name="points"]');
        p.readOnly = true; p.style.background = "var(--surface-2)";
        const upd = () => {
          const nos = UI.getValues(sel);
          const list = nos.map(stuOf).filter(Boolean);
          const r = ruleOf(rule.value);
          if (list.length === 1) {
            const s = list[0];
            $("[data-info]").innerHTML = `<b>${esc(s.name)}</b>（${s.gender}） · ${esc(s.cls)} · ${esc(s.dorm)} · 班主任 ${esc(htOf(s.cls))} · 当前德育分 <b class="num">${s.moral}</b> · 近 30 日记录 <b class="num">${D.MORAL_RECORDS.filter(x => x.no === s.no && x.time >= dt(30)).length}</b> 条`;
          } else if (list.length > 1) {
            $("[data-info]").innerHTML = `已多选 <b class="num">${list.length}</b> 名学生批量录入：${list.slice(0, 5).map(s => `${esc(s.name)}（${esc(s.cls)}）`).join("、")}${list.length > 5 ? ` 等 ${list.length} 人` : ""}`;
          } else {
            $("[data-info]").innerHTML = "请选择学生（支持按姓名、学号、班级搜索并多选），系统将自动带出班级、宿舍与近期德育情况";
          }
          if (r) { const v = r.points * Math.max(1, +cnt.value || 1); p.value = (v > 0 ? "+" : "") + v; p.style.color = v < 0 ? "var(--danger)" : "var(--ok)"; $("[data-scope]").outerHTML = `<span data-scope>${esc(r.scope)} · 计入文明班「${esc(DIM_NAME[r.dim] || "文明礼仪")}」维度</span>`; }
        };
        sel.addEventListener("change", upd); rule.addEventListener("change", upd); cnt.addEventListener("input", upd);
        const fill = $("[data-fill]");
        if (fill) fill.addEventListener("click", () => { UI.setValues(sel, [al.targetNo]); UI.setValues(rule, ["R03"]); cnt.value = 1; $('[name="place"]').value = "5栋403"; UI.setValues($('[name="by"]'), ["宿管员"]); $('[name="remark"]').value = `${al.time.slice(5)} 门禁未刷卡归寝，无有效假条（预警 ${al.id}），次日已联系家长核实。`; upd(); });
        upd();
      },
      footer: [{ text: "取消" }, { text: "保存并推送", type: "primary", onClick: d => {
        const v = readForm(d.body, fields); if (!v) return false;
        const nos = Array.isArray(v.no) ? v.no : [v.no];
        const stus = nos.map(stuOf).filter(Boolean);
        const r = ruleOf(v.ruleId); if (!stus.length || !r) return false;
        const count = Math.max(1, +v.count || 1);
        let lastRec = null;
        stus.forEach(s => {
          const rec = { id: STORE.seq("DY2026N"), no: s.no, name: s.name, cls: s.cls, dept: s.dept, ruleId: r.id, cat: r.cat, item: r.name, points: r.points * count, count, by: v.by, time: v.time.replace("T", " "), place: v.place, remark: v.remark, evidence: !!v.evidence, status: "有效", createdBy: ME, createdAt: nowStr() };
          D.MORAL_RECORDS.unshift(rec);
          s.moral = Math.max(0, Math.min(100, s.moral + rec.points));
          STORE.emit("moral:add", { record: rec });
          lastRec = rec;
        });
        STORE.log(ME, "新增德育记录", `${stus.map(s => s.name).join("、")}（共 ${stus.length} 人）${r.name} ${r.points * count > 0 ? "+" : ""}${r.points * count}`);
        toast(stus.length > 1 ? `已批量保存 ${stus.length} 名学生的德育记录并推送班主任与家长` : `已保存，已推送班主任 ${htOf(stus[0].cls)} 及家长`, "ok");
        onSaved && onSaved(lastRec);
      } }]
    });
  }
  function openMoral(r, onDone) {
    const st = r.status || "有效";
    const reasonField = [{ key: "reason", label: st === "申诉中" ? "处理意见" : "撤销原因", type: "textarea", full: true, required: true }];
    const flow = [{ time: r.createdAt || r.time, text: `${esc(r.by)} 录入：${esc(r.item)} ${r.points > 0 ? "+" : ""}${r.points} 分` }, { time: r.createdAt || r.time, text: "系统推送班主任与家长（微信）" }]
      .concat(r.appeal ? [{ time: r.time, text: `学生申诉：${esc(r.appeal)}`, tone: "warn" }] : [])
      .concat(r.logs || []);
    const footer = st === "有效" ? [{ text: "关闭" }, { text: "撤销记录", type: "danger", onClick: d => act(d, "revoke") }]
      : st === "申诉中" ? [{ text: "关闭" }, { text: "申诉成立并撤销", onClick: d => act(d, "revoke") }, { text: "驳回申诉", type: "primary", onClick: d => act(d, "keep") }] : [{ text: "关闭" }];
    const d = drawer({
      title: `德育记录 · ${r.id}`, width: 760,
      body: `<div class="row wrap" style="gap:8px;margin-bottom:14px;">${tag(st, MST[st])}${tag(r.cat, "brand")}<b style="font-size:15px;">${esc(r.name)} · ${esc(r.item)}</b> ${pts(r.points)}</div>
        ${desc([["学生", `${esc(r.name)}（${esc(r.no)}）${profileLink(r.no)}`], ["班级", esc(r.cls)], ["量化项目", esc(r.item)], ["分值", pts(r.points)], ["计入维度", esc(DIM_NAME[dimOf(r)])], ["班级折算", `${(r.points * CIVIL.k).toFixed(1)} 分（系数 ${CIVIL.k}）`], ["记录人", esc(r.by)], ["发生时间", esc(r.time)], ["发生地点", esc(r.place || "")], ["情况说明", esc(r.remark || ""), true]])}
        <div class="xg-sec">佐证材料</div>${r.evidence ? `<div class="xg-photos"><div class="xg-photo">${icon("image-line")}现场照片 1</div><div class="xg-photo">${icon("image-line")}现场照片 2</div></div>` : `<div class="muted" style="font-size:13px;">未上传</div>`}
        <div class="xg-sec">处理记录</div>${timeline(flow)}
        ${st !== "已撤销" ? `<div class="mt12">${form(reasonField)}</div>` : `<div class="xg-notice mt12">${icon("information-line")}<span>撤销原因：${esc(r.revokeReason || "")}</span></div>`}`,
      footer
    });
    bindProfile(d.el, () => d.close());
    function act(dd, kind) {
      const v = readForm(dd.body, reasonField); if (!v) return false;
      r.logs = (r.logs || []).concat([{ time: nowStr(), text: `${ME}：${kind === "revoke" ? "撤销记录" : "驳回申诉，维持原记录"}，${esc(v.reason)}`, tone: kind === "revoke" ? "warn" : "" }]);
      if (kind === "revoke") { r.status = "已撤销"; r.revokeReason = v.reason; const s = stuOf(r.no); if (s) s.moral = Math.max(0, Math.min(100, s.moral - r.points)); }
      else r.status = "有效";
      STORE.log(ME, kind === "revoke" ? "撤销德育记录" : "驳回德育申诉", `${r.id} ${r.name} ${r.item}`, "成功", v.reason);
      STORE.emit("moral:update", { record: r });
      toast(kind === "revoke" ? "记录已撤销，个人与班级分值已回退" : "已驳回申诉，结果推送学生与家长", "ok");
      onDone && onDone();
    }
  }
  PC.page("xg/moral", {
    render(el, ctx) {
      const all = () => PC.scopeFilter(D.MORAL_RECORDS).slice().sort((a, b) => b.time.localeCompare(a.time));
      el.innerHTML = `
        ${PC.header({ title: "德育量化 · 加分扣分", desc: `按《学生德育量化考核细则》录入或 Excel 批量导入，个人分值实时计入一人一档并更新学期德育统计`, actions: `<button class="btn" data-import>${icon("file-excel-2-line")}Excel 导入</button><button class="btn" data-go="xg/moral-rule">${icon("list-settings-line")}量化规则</button>${btnExp}<button class="btn primary" data-new>${icon("add-line")}新增记录</button>` })}
        <div data-notice></div>
        <div data-kpi></div>
        <div class="card" data-tbl></div>`;
      const renderKpi = () => {
        const A = all().filter(r => r.status !== "已撤销"), W = A.filter(r => inRange(r.time, CIVIL.W));
        el.querySelector("[data-kpi]").innerHTML = kpis([
          { label: "本周扣分", value: W.filter(r => r.points < 0).length, unit: "人次", icon: "subtract-line", foot: `合计 ${W.filter(r => r.points < 0).reduce((s, r) => s + r.points, 0)} 分` },
          { label: "本周加分", value: W.filter(r => r.points > 0).length, unit: "人次", icon: "add-circle-line", foot: `合计 +${W.filter(r => r.points > 0).reduce((s, r) => s + r.points, 0)} 分` },
          { label: "涉及班级", value: new Set(W.map(r => r.cls)).size, unit: "个", icon: "team-line" },
          { label: "待处理申诉", value: A.filter(r => r.status === "申诉中").length, unit: "条", icon: "chat-3-line", tone: A.some(r => r.status === "申诉中") ? "warn" : "" },
          { label: "累计记录", value: A.length, unit: "条", icon: "archive-line", foot: "本学期" }
        ], 5);
      };
      renderKpi();
      const t = table(el.querySelector("[data-tbl]"), {
        rowKey: "id", selectable: true, pageSize: 10, dataFn: all,
        filters: [
          { key: "q", placeholder: "搜索姓名 / 学号 / 班级", width: 200, match: (r, v) => (r.name + r.no + r.cls).includes(v) },
          { key: "cat", label: "类别", type: "select", options: [...new Set(D.MORAL_RULES.map(r => r.cat))], width: 100 },
          { key: "dir", label: "方向", type: "select", options: [{ value: "-", label: "扣分" }, { value: "+", label: "加分" }], width: 90, match: (r, v) => v === "-" ? r.points < 0 : r.points > 0 },
          { key: "status", label: "状态", type: "select", options: ["有效", "申诉中", "已撤销"], width: 100, match: (r, v) => (r.status || "有效") === v }
        ],
        batchActions: [{ text: "导出所选", icon: "download-2-line", onClick: rows => { STORE.log(ME, "导出德育记录", rows.length + " 条", "成功", "姓名已脱敏"); toast(`已导出 ${rows.length} 条记录`, "ok"); } }],
        columns: [
          { title: "发生时间", render: r => `<span class="num">${esc(r.time.slice(5))}</span>` },
          { title: "学生", render: r => `${esc(r.name)}<div class="muted num" style="font-size:12px;">${esc(r.no)}</div>` },
          { title: "班级", render: r => esc(r.cls) },
          { title: "类别", width: 70, render: r => esc(r.cat) },
          { title: "量化项目", render: r => esc(r.item) + (r.count > 1 ? ` <span class="muted">×${r.count}</span>` : "") },
          { title: "分值", align: "right", width: 70, render: r => pts(r.points) },
          { title: "计入维度", render: r => `<span class="muted">${esc(DIM_NAME[dimOf(r)])}</span>` },
          { title: "记录人", render: r => esc(r.by) },
          { title: "佐证", width: 60, render: r => r.evidence ? `<span class="xg-chg flat" title="已上传">${icon("image-line")}</span>` : `<span class="muted">—</span>` },
          { title: "状态", width: 80, render: r => tag(r.status || "有效", MST[r.status || "有效"]) },
          { title: "操作", cls: "c-ops", render: r => ops([{ op: "view", text: r.status === "申诉中" ? "处理" : "查看" }]) }
        ],
        onRowClick: r => openMoral(r, refresh), onOp: (op, r) => openMoral(r, refresh)
      });
      function refresh() { t.reload(); renderKpi(); }
      function showNote(rec) {
        const n = civilNote; const c = clsOf(rec.cls);
        const chg = n && n.before && n.after ? n.after - n.before : 0;
        el.querySelector("[data-notice]").innerHTML = `<div class="xg-notice">${icon("checkbox-circle-line")}<span class="grow">已记录 <b>${esc(rec.name)}</b> ${esc(rec.item)} ${pts(rec.points)}；一人一档已同步；${esc(rec.cls)} 文明班评比已重新计算：${c ? c.grade : ""}第 <b class="num">${n ? n.after : "-"}</b> 名${chg ? `（${chg > 0 ? "下降" : "上升"} ${Math.abs(chg)} 名）` : "（名次不变）"}</span><button class="btn sm" data-go="xg/civil">查看排名</button><button class="btn sm" data-profile="${esc(rec.no)}">一人一档</button></div>`;
      }
      listen(el, "moral:add moral:update", (p, ev) => { refresh(); if (ev === "moral:add" && p && p.record) showNote(p.record); });
      const openNew = (preset = {}) => openMoralForm(preset);
      UI.on(el, "click", "[data-new]", () => openNew());
      UI.on(el, "click", "[data-import]", () => {
        const refStus = PC.scopeFilter(STUDENTS).slice(0, 5);
        const outStu = STUDENTS.find(s => PC.perm.allowStudent(s));
        const r0 = D.MORAL_RULES[0], r1 = D.MORAL_RULES.find(x => x.points > 0) || D.MORAL_RULES[1] || r0;
        const cols = [
          { key: "no", label: "学号", required: true, width: 120, note: PC.scope.level === "class" ? `仅限「${PC.scope.cls}」在籍学生学号` : "须与当前管理范围内在校生学号一致", example: refStus[0] ? refStus[0].no : "2024010315" },
          { key: "name", label: "学生姓名", width: 85, note: "用于人工核对（系统以学号匹配）", example: refStus[0] ? refStus[0].name : "黄*明", aliases: ["姓名"] },
          { key: "ruleName", label: "量化项目", required: true, width: 160, note: "填写量化规则中的项目名称或编号，如：" + r0.name, example: r1.name, aliases: ["项目名称", "规则编号"] },
          { key: "count", label: "次数", width: 64, note: "正整数，默认 1", example: "1" },
          { key: "time", label: "发生时间", width: 130, note: "YYYY-MM-DD HH:mm，默认当前时间", example: nowStr() },
          { key: "place", label: "发生地点", width: 120, note: "如 崇德楼 / 实训中心 / 宿舍楼", example: "崇德楼 204" },
          { key: "by", label: "记录人", width: 90, note: "学生科 / 值周教师 / 班主任 / 任课教师", example: "值周教师" },
          { key: "remark", label: "情况说明", width: 180, note: "选填，同步推送班主任与家长", example: "值周检查表现突出" }
        ];
        const findRule = v => D.MORAL_RULES.find(x => x.id === v || x.name === v);
        UI.excelImport({
          title: "Excel 批量导入德育量化记录",
          fileName: PC.scope.level === "class" ? `${PC.scope.cls}_德育量化导入模板` : "德育量化加扣分导入模板",
          scopeSubject: "德育量化记录",
          desc: "支持值周教师或班主任按周汇总德育加扣分记录批量导入，系统自动校验学生管理归属权限并按规则算分。",
          columns: cols,
          templateSamples: refStus.slice(0, 2).map((s, i) => ({
            no: s.no, name: s.name, ruleName: i ? r0.name : r1.name, count: "1",
            time: nowStr(), place: i ? "教学楼南门" : "崇德楼 204", by: "值周教师", remark: i ? "早读迟到 5 分钟" : "积极参加志愿服务"
          })),
          demoFileName: "第14周_德育量化加扣分汇总表.xlsx",
          demoRows: () => [
            { no: refStus[0].no, name: refStus[0].name, ruleName: r1.name, count: "1", time: nowStr(), place: "实训楼 201", by: "值周教师", remark: "主动整理实训工位" },
            { no: (refStus[1] || refStus[0]).no, name: (refStus[1] || refStus[0]).name, ruleName: r0.name, count: "1", time: nowStr(), place: "教学楼南门", by: "值周教师", remark: "早读迟到登记" },
            { no: (refStus[2] || refStus[0]).no, name: (refStus[2] || refStus[0]).name, ruleName: r1.name, count: "1", time: nowStr(), place: "田径场", by: "班主任", remark: "升旗仪式纪律优良" },
            { no: outStu ? outStu.no : "2099999999", name: outStu ? outStu.name : "异常行", ruleName: outStu ? r0.name : "不存在的量化项", count: "1", time: nowStr(), place: "", by: "值周教师", remark: "" }
          ],
          validate(r) {
            const errs = [];
            if (r.no) { const se = PC.perm.allowStudent(r.no); if (se) errs.push(se); }
            if (r.ruleName && !findRule(r.ruleName)) errs.push(`量化项目「${r.ruleName}」未匹配到规则`);
            if (r.count && (isNaN(+r.count) || +r.count < 1)) errs.push("次数须为正整数");
            return errs;
          },
          onTemplateDownload: fn => STORE.log(ME, "下载德育量化导入模板", fn),
          onCommit(validRows, { fileName, badCount }) {
            let lastRec = null;
            validRows.forEach(r => {
              const s = stuOf(r.no), rule = findRule(r.ruleName);
              if (!s || !rule) return;
              const cnt = Math.max(1, +r.count || 1);
              const rec = { id: STORE.seq("DY2026N"), no: s.no, name: s.name, cls: s.cls, dept: s.dept, ruleId: rule.id, cat: rule.cat, item: rule.name, points: rule.points * cnt, count: cnt, by: r.by || "值周教师", time: r.time || nowStr(), place: r.place || "", remark: r.remark || "", evidence: false, status: "有效", createdBy: ME, createdAt: nowStr() };
              D.MORAL_RECORDS.unshift(rec);
              s.moral = Math.max(0, Math.min(100, s.moral + rec.points));
              lastRec = rec;
            });
            STORE.log(ME, "Excel 批量导入德育量化", `${validRows.length} 条（${fileName}）`);
            if (lastRec) STORE.emit("moral:add", { record: lastRec });
            refresh();
            return `已导入 ${validRows.length} 条德育量化记录${badCount ? `，跳过 ${badCount} 条异常` : ""}`;
          }
        });
      });
      UI.on(el, "click", "[data-go]", (e, b) => PC.go(b.dataset.go));
      bindProfile(el);
      bindExport(el, "德育量化记录");
      if (ctx.params.action === "new" && takeParam(ctx)) setTimeout(() => openNew({ no: ctx.params.no, ruleId: ctx.params.ruleId }), 60);
    }
  });

  // ---------- 量化规则 ----------
  PC.page("xg/moral-rule", {
    render(el) {
      const cats = () => [...new Set(D.MORAL_RULES.map(r => r.cat))];
      const fields = () => [
        { key: "cat", label: "类别", type: "select", required: true, options: [...new Set(cats().concat(["纪律", "宿舍", "仪容", "安全", "卫生", "文明", "活动", "奖励"]))] },
        { key: "name", label: "项目名称", type: "input", required: true, placeholder: "例：晚自习迟到" },
        { key: "points", label: "分值", type: "number", required: true, hint: "扣分填负数，加分填正数" },
        { key: "unit", label: "计量单位", type: "select", options: ["次", "节", "小时", "项", "天"] },
        { key: "scope", label: "计分范围", type: "select", options: ["个人", "个人+班级", "个人+宿舍", "个人+宿舍+班级", "班级"] },
        { key: "dim", label: "计入评比维度", type: "select", options: DIMS.map(d => ({ value: d.k, label: d.name })) },
        { key: "period", label: "统计周期", type: "select", options: ["按次", "每周封顶", "每月封顶", "每学期封顶"] },
        { key: "enabled", label: "状态", type: "radio", options: ["启用", "停用"], value: "启用" }
      ];
      el.innerHTML = `
        ${PC.header({ title: "德育量化规则", desc: "扣分项、分值、计分范围、评比维度与统计周期均可由学校自行配置；调整后新记录与文明班排名即时按新规则计算", actions: `<button class="btn" data-param>${icon("equalizer-line")}评比参数</button>${btnExp}<button class="btn primary" data-add>${icon("add-line")}新增项目</button>` })}
        <div data-kpi></div>
        <div class="card" data-tbl></div>`;
      const renderKpi = () => { const R = D.MORAL_RULES; el.querySelector("[data-kpi]").innerHTML = kpis([
        { label: "量化项目", value: R.length, unit: "项", icon: "list-check" }, { label: "扣分项", value: R.filter(r => r.points < 0).length, unit: "项", icon: "subtract-line" },
        { label: "加分项", value: R.filter(r => r.points > 0).length, unit: "项", icon: "add-circle-line" }, { label: "已停用", value: R.filter(r => !r.enabled).length, unit: "项", icon: "forbid-line" },
        { label: "班级折算系数", value: CIVIL.k, icon: "scales-3-line", foot: `基础分 ${CIVIL.base} · 12 维` }], 5); };
      renderKpi();
      const t = table(el.querySelector("[data-tbl]"), {
        rowKey: "id", selectable: true, pageSize: 20, dataFn: () => D.MORAL_RULES,
        filters: [{ key: "name", placeholder: "搜索项目名称" }, { key: "cat", label: "类别", type: "select", options: cats(), width: 100 }, { key: "dir", label: "方向", type: "select", options: [{ value: "-", label: "扣分" }, { value: "+", label: "加分" }], width: 90, match: (r, v) => v === "-" ? r.points < 0 : r.points > 0 }, { key: "en", label: "状态", type: "select", options: [{ value: "1", label: "启用" }, { value: "0", label: "停用" }], width: 90, match: (r, v) => (r.enabled ? "1" : "0") === v }],
        batchActions: [
          { text: "批量启用", icon: "check-line", onClick: (rows, api) => { rows.forEach(r => (r.enabled = true)); STORE.log(ME, "批量启用量化项目", rows.length + " 项"); toast(`已启用 ${rows.length} 项`, "ok"); api.clearSelection(); renderKpi(); } },
          { text: "批量停用", icon: "forbid-line", onClick: (rows, api) => { rows.forEach(r => (r.enabled = false)); STORE.log(ME, "批量停用量化项目", rows.length + " 项"); toast(`已停用 ${rows.length} 项`, "ok"); api.clearSelection(); renderKpi(); } }
        ],
        columns: [
          { title: "编号", width: 70, render: r => `<span class="num muted">${esc(r.id)}</span>` },
          { title: "类别", width: 70, render: r => tag(r.cat, r.points > 0 ? "ok" : "brand") },
          { title: "项目名称", render: r => `<b>${esc(r.name)}</b>` },
          { title: "分值", align: "right", width: 70, render: r => pts(r.points) },
          { title: "单位", width: 60, render: r => esc(r.unit) },
          { title: "计分范围", render: r => esc(r.scope) },
          { title: "评比维度", render: r => esc(DIM_NAME[r.dim] || "") },
          { title: "统计周期", render: r => esc(r.period) },
          { title: "引用记录", align: "right", render: r => `<span class="num">${D.MORAL_RECORDS.filter(x => x.ruleId === r.id).length}</span>` },
          { title: "启用", width: 70, render: r => `<button class="switch ${r.enabled ? "on" : ""}" data-toggle="${r.id}"></button>` },
          { title: "操作", cls: "c-ops", render: () => ops([{ op: "edit", text: "编辑" }, { op: "del", text: "删除", danger: true }]) }
        ],
        onRowClick: r => edit(r),
        onOp: (op, r) => op === "edit" ? edit(r) : del(r)
      });
      const refresh = () => { t.reload(); renderKpi(); };
      UI.on(el, "click", "[data-toggle]", (e, b) => { const r = ruleOf(b.dataset.toggle); r.enabled = !r.enabled; STORE.log(ME, r.enabled ? "启用量化项目" : "停用量化项目", `${r.id} ${r.name}`); toast(`已${r.enabled ? "启用" : "停用"}「${r.name}」，录入表单同步更新`, "ok"); refresh(); });
      function edit(r) {
        const isNew = !r; const f = fields();
        drawer({ title: isNew ? "新增量化项目" : `编辑量化项目 · ${r.name}`, width: 560, body: `${form(f, r ? { ...r, enabled: r.enabled ? "启用" : "停用" } : { unit: "次", scope: "个人+班级", dim: "class", period: "按次" })}${!isNew ? `<div class="xg-notice mt12">${icon("information-line")}<span>已有 ${D.MORAL_RECORDS.filter(x => x.ruleId === r.id).length} 条记录引用该项目；修改分值只影响新录入的记录，修改评比维度将即时重算文明班排名。</span></div>` : ""}`,
          footer: [{ text: "取消" }, { text: "保存", type: "primary", onClick: d => {
            const v = readForm(d.body, f); if (!v) return false;
            const pv = +v.points; if (!pv) { toast("分值不能为 0", "warn"); return false; }
            const obj = { cat: v.cat, name: v.name, points: pv, unit: v.unit, scope: v.scope, dim: v.dim, period: v.period, enabled: v.enabled !== "停用" };
            const dimChanged = r && r.dim !== v.dim;
            if (isNew) { const id = "R" + String(D.MORAL_RULES.reduce((m, x) => Math.max(m, +String(x.id).replace(/\D/g, "") || 0), 0) + 1).padStart(2, "0"); D.MORAL_RULES.push({ id, ...obj }); }
            else Object.assign(r, obj);
            STORE.log(ME, isNew ? "新增量化项目" : "修改量化项目", `${v.name} ${pv > 0 ? "+" : ""}${pv}`);
            if (dimChanged) STORE.emit("moral:update", {});
            STORE.emit("moral:rule", { rule: r || D.MORAL_RULES[D.MORAL_RULES.length - 1] });
            toast(isNew ? "已新增项目，录入表单即刻可选" : "规则已更新", "ok"); refresh();
          } }] });
      }
      function del(r) {
        const n = D.MORAL_RECORDS.filter(x => x.ruleId === r.id).length;
        UI.confirm(`确定删除量化项目「${esc(r.name)}」？${n ? `<br><span class="muted">已有 ${n} 条历史记录引用，删除后历史记录保留，不再可选。</span>` : ""}`, () => {
          D.MORAL_RULES.splice(D.MORAL_RULES.indexOf(r), 1);
          STORE.log(ME, "删除量化项目", `${r.id} ${r.name}`); STORE.emit("moral:rule", { rule: r, removed: true }); toast("已删除", "ok"); refresh();
        }, { danger: true, okText: "删除" });
      }
      UI.on(el, "click", "[data-add]", () => edit(null));
      UI.on(el, "click", "[data-param]", () => {
        const pf = [{ key: "k", label: "个人分折算班级系数", type: "number", value: CIVIL.k, required: true, hint: "个人加扣分 × 系数 = 计入班级评比分值" }, { key: "base", label: "班级基础分", type: "number", value: CIVIL.base }, { key: "cycle", label: "评比周期", type: "select", options: ["每周", "每月", "每学期"], value: "每周" }, { key: "ratio", label: "文明班评定比例（%）", type: "number", value: CIVIL.ratio }];
        modal({ title: "文明班评比参数", width: 720, body: form(pf), footer: [{ text: "取消" }, { text: "保存", type: "primary", onClick: m => { const v = readForm(m.body, pf); if (!v) return false; CIVIL.k = +v.k || 0.1; CIVIL.ratio = +v.ratio || 30; STORE.log(ME, "修改文明班评比参数", `系数 ${CIVIL.k}，评定比例 ${CIVIL.ratio}%`); STORE.emit("moral:update", {}); toast("参数已保存，评比排名已重新计算", "ok"); renderKpi(); } }] });
      });
      bindExport(el, "德育量化规则", "无个人信息");
    }
  });

  // ---------- 学期统计 ----------
  PC.page("xg/moral-stat", {
    render(el, ctx) {
      const recs = PC.scopeFilter(D.MORAL_RECORDS).filter(r => r.status !== "已撤销");
      const catSum = {}; recs.forEach(r => { catSum[r.cat] = (catSum[r.cat] || 0) + 1; });
      const rng = makeRng(2027);
      const weeks = Array.from({ length: 14 }, (_, i) => "第" + (i + 1) + "周");
      const ded = weeks.map((w, i) => i === 13 ? recs.filter(r => inRange(r.time, CIVIL.W) && r.points < 0).length * 6 : PC.scopeNum(rng.int(140, 230), 1));
      const add = weeks.map((w, i) => i === 13 ? recs.filter(r => inRange(r.time, CIVIL.W) && r.points > 0).length * 6 : PC.scopeNum(rng.int(50, 110), 1));
      const byCls = {};
      PC.scopeFilter(CLASSES.map(c => ({ cls: c.name, dept: c.dept, grade: c.grade, ht: c.headTeacher, size: c.size }))).forEach(c => { const r = makeRng(c.cls.charCodeAt(2) * 97 + c.size); byCls[c.cls] = { ...c, ded: r.int(8, 46), add: r.int(4, 30), avg: (88 + r.int(0, 100) / 10).toFixed(1) }; });
      recs.forEach(r => { const c = byCls[r.cls]; if (c) { r.points < 0 ? c.ded++ : c.add++; } });
      const rows = Object.values(byCls).map(c => ({ ...c, net: c.add - c.ded }));
      el.innerHTML = `
        ${PC.header({ title: "德育学期统计", desc: `${SCHOOL.term} · 第 1–${SCHOOL.week} 周 · 当前视角：${ctx.scope.label}`, actions: btnExp })}
        ${kpis([
          { label: "累计扣分人次", value: fmt(ded.reduce((s, x) => s + x, 0)), icon: "subtract-line" },
          { label: "累计加分人次", value: fmt(add.reduce((s, x) => s + x, 0)), icon: "add-circle-line" },
          { label: "学生平均德育分", value: ctx.scope.level === "class" ? "93.6" : "92.8", unit: "分", icon: "medal-line" },
          { label: "德育分低于 80", value: PC.scopeNum(46, 1), unit: "人", icon: "alarm-warning-line", tone: "warn", foot: "已推送班主任重点帮扶" }
        ], 4)}
        <div class="grid" style="grid-template-columns:minmax(0,2fr) minmax(0,1fr);">
          ${card("周度加扣分趋势", `${chart.bar({ labels: weeks.map((w, i) => String(i + 1)), series: [{ name: "扣分人次", data: ded, color: "#8BA7CC" }, { name: "加分人次", data: add, color: "#2F8F5B" }], height: 220 })}${chart.legend([{ label: "扣分人次", color: "#8BA7CC" }, { label: "加分人次", color: "#2F8F5B" }])}`)}
          ${card("类别构成（台账）", `<div class="row" style="gap:16px;justify-content:center;">${chart.donut({ items: Object.entries(catSum).map(([l, v]) => ({ label: l, value: v })), center: [recs.length, "条记录"] })}${chart.legend(Object.entries(catSum).map(([l, v]) => ({ label: l, value: v })))}</div>`)}
        </div>
        <div class="card"><div class="card-hd"><h3>班级汇总</h3></div><div data-tbl></div></div>`;
      table(el.querySelector("[data-tbl]"), {
        rowKey: "cls", data: rows.sort((a, b) => a.net - b.net), pageSize: 10,
        filters: [{ key: "cls", placeholder: "搜索班级" }, { key: "grade", label: "年级", type: "select", options: GRADES, width: 110 }, { key: "dept", label: "专业部", type: "select", options: DATA.DEPTS.map(d => d.name), width: 150 }],
        columns: [{ title: "班级", render: r => esc(r.cls) }, { title: "专业部", render: r => esc(r.dept) }, { title: "班主任", render: r => esc(r.ht) }, { title: "人数", align: "right", render: r => `<span class="num">${r.size}</span>` },
          { title: "扣分人次", align: "right", render: r => `<span class="num">${r.ded}</span>` }, { title: "加分人次", align: "right", render: r => `<span class="num">${r.add}</span>` },
          { title: "净值", align: "right", render: r => pts(r.net) }, { title: "人均德育分", align: "right", render: r => `<b class="num">${r.avg}</b>` }],
        onRowClick: r => {
          const list = D.MORAL_RECORDS.filter(x => x.cls === r.cls);
          drawer({ title: `${r.cls} · 本学期德育记录`, width: 760, body: `${desc([["班主任", esc(r.ht)], ["人均德育分", r.avg], ["扣分人次", r.ded], ["加分人次", r.add]])}<div class="xg-sec">台账明细（${list.length}）</div>${list.length ? `<table class="xg-mini"><thead><tr><th>时间</th><th>学生</th><th>项目</th><th class="r">分值</th></tr></thead><tbody>${list.map(x => `<tr><td class="num">${x.time.slice(5)}</td><td>${esc(x.name)}</td><td>${esc(x.item)}</td><td class="r">${pts(x.points)}</td></tr>`).join("")}</tbody></table>` : UI.empty("台账样本中暂无记录")}`, footer: [{ text: "关闭" }] });
        }
      });
      bindExport(el, "德育学期统计", "按班级汇总");
    }
  });

  // ---------- 文明班评比排名 ----------
  function openCivil(row) {
    const prev = civilPrev[row.cls];
    const rng = makeRng(row.cls.length * 53 + row.total * 10 | 0);
    const trend = [9, 10, 11, 12, 13].map(() => Math.max(1, Math.min(row.of, row.rank + rng.int(-4, 4))));
    trend.push(row.rank);
    const d = drawer({
      title: `${row.cls} · 12 维评分明细`, width: 960,
      body: `
        ${desc([["班级", esc(row.cls)], ["班主任", esc(row.ht)], ["专业部", esc(row.dept)], ["评比周期", `${CIVIL.cycleName}（${CIVIL.W[0].slice(5)} 至 ${CIVIL.W[1].slice(5)}）`], ["总分", `<b class="num" style="font-size:16px;">${row.total.toFixed(2)}</b>`], ["年级名次", `${row.grade} 第 <b class="num">${row.rank}</b> / ${row.of} 名 ${chgHtml(prev, row.rank)}`]], 3)}
        <div class="grid g2 mt12" style="align-items:start;">
          <div><div class="xg-sec" style="margin-top:0;">维度得分</div>
            <table class="xg-mini"><thead><tr><th>维度</th><th class="r">满分</th><th class="r">基础分</th><th class="r">本周加减</th><th class="r">得分</th></tr></thead><tbody>
            ${DIMS.map(dm => `<tr><td>${dm.name}${dm.bonus ? ` <span class="muted" style="font-size:12px;">加分类</span>` : ""}</td><td class="r num">${dm.full}</td><td class="r num">${(+row.base[dm.k]).toFixed(1)}</td><td class="r">${row.adj[dm.k] ? pts(+row.adj[dm.k].toFixed(1)) : `<span class="muted">0</span>`}</td><td class="r"><b class="num ${row.dims[dm.k] < dm.full * 0.85 ? "xg-dim lo" : ""}">${row.dims[dm.k].toFixed(2)}</b></td></tr>`).join("")}
            <tr><td><b>合计</b></td><td class="r num">100</td><td></td><td></td><td class="r"><b class="num">${row.total.toFixed(2)}</b></td></tr></tbody></table></div>
          <div><div class="xg-sec" style="margin-top:0;">得分率</div>${chart.hbar({ items: DIMS.map(dm => ({ label: dm.name, value: Math.round(row.dims[dm.k] / dm.full * 100), display: Math.round(row.dims[dm.k] / dm.full * 100) + "%", tone: row.dims[dm.k] < dm.full * 0.85 ? "warn" : "" })), max: 100 })}
            <div class="xg-sec">近 6 周名次</div>${chart.line({ labels: ["第9周", "第10周", "第11周", "第12周", "第13周", "第14周"], series: [{ name: "名次", data: trend.map(x => row.of + 1 - x) }], height: 150, area: false })}<div class="muted" style="font-size:12px;">纵轴越高名次越靠前；本周第 ${row.rank} 名</div></div>
        </div>
        <div class="xg-sec">本周计分记录（${row.recs.length}）</div>
        ${row.recs.length ? `<table class="xg-mini"><thead><tr><th>时间</th><th>学生</th><th>量化项目</th><th>计入维度</th><th class="r">个人分</th><th class="r">计入班级</th><th></th></tr></thead><tbody>${row.recs.slice().sort((a, b) => b.time.localeCompare(a.time)).map(r => `<tr><td class="num">${r.time.slice(5)}</td><td>${esc(r.name)}</td><td>${esc(r.item)}</td><td>${esc(DIM_NAME[dimOf(r)])}</td><td class="r">${pts(r.points)}</td><td class="r">${pts(+(r.points * CIVIL.k).toFixed(1))}</td><td>${profileLink(r.no)}</td></tr>`).join("")}</tbody></table>` : UI.empty("本周暂无计分记录")}`,
      footer: [{ text: "关闭" }, { text: "录入德育记录", type: "primary", onClick: () => PC.go("xg/moral", { action: "new" }) }]
    });
    bindProfile(d.el, () => d.close());
  }
  PC.page("xg/civil", {
    render(el, ctx) {
      const noteCls = civilNote && civilNote.cls && clsOf(civilNote.cls);
      let grade = (noteCls && noteCls.grade) || "2025级";
      const rowsAll = () => civilCompute(CIVIL.W);
      el.innerHTML = `
        ${PC.header({ title: "文明班评比 · 排名", desc: `${CIVIL.cycleName}（${CIVIL.W[0]} 至 ${CIVIL.W[1]}）· 按年级分组 · 12 维评分实时取自德育量化记录`, tags: CIVIL.published ? tag("已公示", "ok") : tag("评比中", "brand"), actions: `<button class="btn" data-go="xg/civil-cycle">${icon("calendar-line")}评比周期</button><button class="btn" data-go="xg/moral-rule">${icon("list-settings-line")}量化规则</button>${btnExp}<button class="btn primary" data-pub>${icon("megaphone-line")}发布公示</button>` })}
        <div data-notice></div>
        <div data-kpi></div>
        <div class="card" data-tbl></div>`;
      const renderTop = () => {
        const rows = PC.scopeFilter(rowsAll().filter(r => r.grade === grade));
        const sorted = rows.slice().sort((a, b) => a.rank - b.rank);
        const avg = rows.length ? (rows.reduce((s, r) => s + r.total, 0) / rows.length).toFixed(2) : "-";
        el.querySelector("[data-kpi]").innerHTML = kpis([
          { label: "参评班级", value: rows.length, unit: "个", icon: "team-line", foot: `${grade} · ${ctx.scope.label}` },
          { label: "平均分", value: avg, unit: "分", icon: "bar-chart-2-line" },
          { label: "最高分", value: sorted[0] ? sorted[0].total.toFixed(2) : "-", icon: "trophy-line", foot: sorted[0] ? esc(sorted[0].cls) : "" },
          { label: "本周计分记录", value: rows.reduce((s, r) => s + r.recs.length, 0), unit: "条", icon: "file-list-3-line" },
          { label: "流动红旗", value: sorted.filter(r => r.rank <= 3).length, unit: "个", icon: "flag-line", foot: sorted.filter(r => r.rank <= 3).map(r => esc(r.cls)).join("、") || "—" }
        ], 5);
        const n = civilNote;
        el.querySelector("[data-notice]").innerHTML = n ? `<div class="xg-notice warn">${icon("refresh-line")}<span class="grow">${esc(n.time.slice(11))} 排名已重新计算：${esc(n.text)}${n.cls ? `；<b>${esc(n.cls)}</b> 由第 ${n.before} 名变为第 <b class="num">${n.after}</b> 名` : ""}。「较上次」列为本次变动前后的名次差。</span>${n.cls ? `<button class="btn sm" data-drill="${esc(n.cls)}">查看 12 维明细</button>` : ""}</div>` : "";
      };
      const thr = () => Math.max(3, Math.round(PC.scopeFilter(rowsAll().filter(r => r.grade === grade)).length * CIVIL.ratio / 100));
      const t = table(el.querySelector("[data-tbl]"), {
        rowKey: "cls", pageSize: 20,
        dataFn: () => PC.scopeFilter(rowsAll().filter(r => r.grade === grade)).sort((a, b) => a.rank - b.rank),
        toolbarLeft: `<div class="btn-group" data-grades>${GRADES.map(g => `<button class="btn sm ${g === grade ? "on" : ""}" data-grade="${g}">${g}</button>`).join("")}</div><span class="muted" style="font-size:12px;margin-left:8px;">点击班级下钻 12 维明细</span>`,
        toolbar: `<span class="muted" style="font-size:12px;">个人分折算系数 ${CIVIL.k} · 满分 100</span>`,
        filters: [{ key: "cls", placeholder: "搜索班级", width: 140 }, { key: "dept", label: "专业部", type: "select", options: DATA.DEPTS.map(d => d.name), width: 150 }],
        columns: [
          { title: "名次", width: 54, render: r => `<span class="xg-rank ${r.rank <= 3 ? "top" : ""}">${r.rank}</span>` },
          { title: civilNote ? "较上次" : "较上周", width: 64, render: r => chgHtml(civilPrev[r.cls], r.rank) },
          { title: "班级", render: r => `<b>${esc(r.cls)}</b>${civilNote && civilNote.cls === r.cls ? " " + tag("本次变动", "accent") : ""}<div class="muted" style="font-size:12px;">${esc(r.ht)}</div>` },
          ...DIMS.map(dm => ({ title: dm.s, align: "center", width: 46, render: r => `<span class="xg-dim ${r.dims[dm.k] < dm.full * 0.85 ? "lo" : ""}" title="${dm.name} 满分 ${dm.full}">${r.dims[dm.k].toFixed(1)}</span>` })),
          { title: "总分", align: "right", width: 70, render: r => `<b class="num" style="font-size:15px;">${r.total.toFixed(2)}</b>` },
          { title: "评定", width: 86, render: r => r.rank <= 3 ? tag("流动红旗", "brand") : r.rank <= thr() ? tag("文明班", "ok") : r.rank > r.of - 3 ? tag("待改进", "warn") : `<span class="muted">—</span>` }
        ],
        onRowClick: r => openCivil(r)
      });
      renderTop();
      UI.on(el, "click", "[data-grade]", (e, b) => { grade = b.dataset.grade; el.querySelectorAll("[data-grade]").forEach(x => x.classList.toggle("on", x === b)); t.reload(); renderTop(); });
      UI.on(el, "click", "[data-drill]", (e, b) => { const r = rowsAll().find(x => x.cls === b.dataset.drill); if (r) openCivil(r); });
      UI.on(el, "click", "[data-go]", (e, b) => PC.go(b.dataset.go));
      UI.on(el, "click", "[data-pub]", () => UI.confirm(`确认发布 ${CIVIL.cycleName} 文明班评比结果？发布后将在校园门户、班级群公示 3 天，公示期内班主任可提出复核。`, () => { CIVIL.published = true; STORE.log(ME, "发布文明班评比公示", CIVIL.cycleName); const cy = CYCLES.find(c => c.name === CIVIL.cycleName); if (cy) cy.status = "公示中"; toast("已发布公示，公示期 3 天", "ok"); ctx.refresh(); }, { okText: "发布" }));
      listen(el, "moral:add moral:update", () => { const nc = civilNote && civilNote.cls && clsOf(civilNote.cls); if (nc && nc.grade !== grade) { grade = nc.grade; el.querySelectorAll("[data-grade]").forEach(x => x.classList.toggle("on", x.dataset.grade === grade)); } t.reload(); renderTop(); });
      bindExport(el, "文明班评比排名", "班级维度，无个人信息");
    }
  });

  // ---------- 评比周期 ----------
  const CYCLES = [
    { id: "PB2026W14", name: "第 14 周", type: "周评比", range: "2026-11-30 至 2026-12-06", classes: CLASSES.length, status: "评比中", top: "" },
    { id: "PB2026W13", name: "第 13 周", type: "周评比", range: "2026-11-23 至 2026-11-29", classes: CLASSES.length, status: "已归档", top: "" },
    { id: "PB2026M11", name: "11 月", type: "月评比", range: "2026-11-01 至 2026-11-30", classes: CLASSES.length, status: "公示中", top: "" },
    { id: "PB2026W12", name: "第 12 周", type: "周评比", range: "2026-11-16 至 2026-11-22", classes: CLASSES.length, status: "已归档", top: "" },
    { id: "PB2026W11", name: "第 11 周", type: "周评比", range: "2026-11-09 至 2026-11-15", classes: CLASSES.length, status: "已归档", top: "" },
    { id: "PB2026W10", name: "第 10 周", type: "周评比", range: "2026-11-02 至 2026-11-08", classes: CLASSES.length, status: "已归档", top: "" },
    { id: "PB2026M10", name: "10 月", type: "月评比", range: "2026-10-01 至 2026-10-31", classes: CLASSES.length, status: "已归档", top: "" },
    { id: "PB2026W09", name: "第 9 周", type: "周评比", range: "2026-10-26 至 2026-11-01", classes: CLASSES.length, status: "已归档", top: "" },
    { id: "PB2026W08", name: "第 8 周", type: "周评比", range: "2026-10-19 至 2026-10-25", classes: CLASSES.length, status: "已归档", top: "" },
    { id: "PB2026W07", name: "第 7 周", type: "周评比", range: "2026-10-12 至 2026-10-18", classes: CLASSES.length, status: "已归档", top: "" },
    { id: "PB2026W06", name: "第 6 周", type: "周评比", range: "2026-10-05 至 2026-10-11", classes: CLASSES.length, status: "已归档", top: "" },
    { id: "PB2026M09", name: "9 月", type: "月评比", range: "2026-09-01 至 2026-09-30", classes: CLASSES.length, status: "已归档", top: "" }
  ];
  (function () { const rng = makeRng(31); CYCLES.forEach(c => { c.top = GRADES.map(g => rng.pick(CLASSES.filter(x => x.grade === g)).name).join("、"); }); })();
  const CST = { "评比中": "brand", "公示中": "accent", "已归档": "" };
  PC.page("xg/civil-cycle", {
    render(el) {
      el.innerHTML = `${PC.header({ title: "文明班评比周期", desc: "按周 / 月 / 学期设置评比周期，周期结束后生成排名、公示并归档", actions: `<button class="btn primary" data-add>${icon("add-line")}新建周期</button>` })}
        ${kpis([{ label: "本学期周期", value: CYCLES.length, unit: "个", icon: "calendar-line" }, { label: "评比中", value: CYCLES.filter(c => c.status === "评比中").length, icon: "timer-line" }, { label: "公示中", value: CYCLES.filter(c => c.status === "公示中").length, icon: "megaphone-line" }, { label: "参评班级", value: CLASSES.length, unit: "个", icon: "team-line" }], 4)}
        <div class="card" data-tbl></div>`;
      const fields = [{ key: "name", label: "周期名称", type: "input", required: true, placeholder: "例：第 15 周" }, { key: "type", label: "评比类型", type: "select", options: ["周评比", "月评比", "学期评比"] }, { key: "start", label: "开始日期", type: "date", required: true }, { key: "end", label: "结束日期", type: "date", required: true }, { key: "pub", label: "公示天数", type: "number", value: 3 }, { key: "note", label: "说明", type: "textarea", full: true }];
      const t = table(el.querySelector("[data-tbl]"), {
        rowKey: "id", data: CYCLES, pageSize: 10,
        filters: [{ key: "name", placeholder: "搜索周期" }, { key: "type", label: "类型", type: "select", options: ["周评比", "月评比", "学期评比"], width: 110 }, { key: "status", label: "状态", type: "select", options: ["评比中", "公示中", "已归档"], width: 100 }],
        columns: [{ title: "周期", render: r => `<b>${esc(r.name)}</b>` }, { title: "类型", render: r => esc(r.type) }, { title: "时间范围", render: r => `<span class="num">${esc(r.range)}</span>` }, { title: "参评班级", align: "right", render: r => `<span class="num">${r.classes}</span>` }, { title: "各年级第一", render: r => r.status === "评比中" ? `<span class="muted">评比中</span>` : esc(r.top) }, { title: "状态", render: r => tag(r.status, CST[r.status]) }, { title: "操作", cls: "c-ops", render: r => ops([{ op: "view", text: "查看" }, r.status === "公示中" && { op: "arch", text: "归档" }]) }],
        onRowClick: r => view(r), onOp: (op, r) => op === "arch" ? arch(r) : view(r)
      });
      function arch(r) { r.status = "已归档"; STORE.log(ME, "归档评比周期", r.name); toast(`${r.name} 已归档`, "ok"); t.reload(); }
      function view(r) {
        drawer({ title: `评比周期 · ${r.name}`, width: 760, body: `${desc([["周期", esc(r.name)], ["类型", esc(r.type)], ["时间范围", esc(r.range)], ["状态", tag(r.status, CST[r.status])], ["参评班级", r.classes], ["各年级第一", esc(r.top)]])}<div class="xg-sec">流程</div>${steps([{ label: "评比中", state: r.status === "评比中" ? "cur" : "done" }, { label: "生成排名", state: r.status === "评比中" ? "" : "done" }, { label: "公示", state: r.status === "公示中" ? "cur" : r.status === "已归档" ? "done" : "" }, { label: "归档", state: r.status === "已归档" ? "done" : "" }])}`,
          footer: r.status === "评比中" ? [{ text: "关闭" }, { text: "查看实时排名", type: "primary", onClick: () => PC.go("xg/civil") }] : [{ text: "关闭" }] });
      }
      UI.on(el, "click", "[data-add]", () => drawer({ title: "新建评比周期", width: 560, body: form(fields), footer: [{ text: "取消" }, { text: "保存", type: "primary", onClick: d => { const v = readForm(d.body, fields); if (!v) return false; CYCLES.unshift({ id: STORE.seq("PB"), name: v.name, type: v.type, range: `${v.start} 至 ${v.end}`, classes: CLASSES.length, status: "评比中", top: "" }); STORE.log(ME, "新建评比周期", v.name); toast("周期已创建", "ok"); t.setData(CYCLES); } }] }));
    }
  });

  /* =========================================================
     3. 奖惩处分
     ========================================================= */
  const REWARDS = (function () {
    const rng = makeRng(606);
    const P = ["警告", "严重警告", "记过", "留校察看"], A = ["通报表扬", "校级嘉奖", "优秀学生干部", "三好学生"];
    const reasonP = { "警告": ["多次无假条夜不归宿", "宿舍使用违规电器，屡教不改", "旷课累计 12 节"], "严重警告": ["校内打架，造成同学轻微受伤", "考试作弊"], "记过": ["夜不归宿累计 3 次", "实训期间违规操作造成设备损坏"], "留校察看": ["多次违纪且记过期间再次违纪"] };
    const reasonA = { "通报表扬": ["拾金不昧", "见义勇为，协助处置宿舍用电隐患"], "校级嘉奖": ["市技能大赛获奖", "省级文明风采大赛获奖"], "优秀学生干部": ["学生会工作表现突出"], "三好学生": ["学年综合测评前 5%"] };
    const list = [];
    for (let i = 0; i < 22; i++) {
      const c = rng.pick(CLASSES); const pun = rng.chance(0.55); const type = pun ? rng.pick(P) : rng.pick(A);
      const st = pun ? rng.weighted([["拟定", 2], ["公示中", 2], ["已生效", 6], ["已解除", 2]]) : rng.weighted([["拟定", 1], ["公示中", 1], ["已生效", 8]]);
      list.push({ id: "JC2026" + String(120 - i).padStart(3, "0"), kind: pun ? "处分" : "奖励", type, no: "20" + c.name.slice(0, 2) + String(rng.int(10000, 99999)), name: maskName(genName(rng)), cls: c.name, dept: c.dept, reason: rng.pick((pun ? reasonP : reasonA)[type]), doc: `河理工学〔2026〕${rng.int(20, 98)} 号`, date: fmtDate(daysAgo(rng.int(2, 90))), status: st, by: "学生科" });
    }
    return list;
  })();
  const RST = { "拟定": "", "公示中": "accent", "已生效": "brand", "已解除": "ok" };
  PC.page("xg/reward", {
    render(el) {
      const all = () => PC.scopeFilter(REWARDS);
      el.innerHTML = `${PC.header({ title: "奖惩处分", desc: "处分按《学生违纪处分办法》执行：拟定 → 公示 → 生效 → 期满解除；奖励记入一人一档与综合素质评价", actions: `${btnExp}<button class="btn primary" data-add>${icon("add-line")}新增奖惩</button>` })}<div data-kpi></div><div class="card" data-tbl></div>`;
      const renderKpi = () => { const A = all(); el.querySelector("[data-kpi]").innerHTML = kpis([{ label: "本学期处分", value: A.filter(r => r.kind === "处分").length, unit: "人", icon: "file-shield-2-line" }, { label: "本学期奖励", value: A.filter(r => r.kind === "奖励").length, unit: "人", icon: "award-line" }, { label: "公示中", value: A.filter(r => r.status === "公示中").length, icon: "megaphone-line", tone: "warn" }, { label: "可申请解除", value: A.filter(r => r.kind === "处分" && r.status === "已生效").length, icon: "lock-unlock-line", foot: "处分期满 6 个月" }], 4); };
      renderKpi();
      const fields = [{ key: "kind", label: "类别", type: "radio", options: ["处分", "奖励"], value: "处分" }, { key: "type", label: "等级 / 名称", type: "select", required: true, options: ["警告", "严重警告", "记过", "留校察看", "通报表扬", "校级嘉奖", "优秀学生干部", "三好学生"] }, { key: "no", label: "选择学生", type: "select", multiple: true, full: true, required: true, placeholder: "点击搜索姓名 / 学号 / 班级，支持多选批量登记", options: PC.scopeFilter(STUDENTS).map(s => ({ value: s.no, label: `${s.name} · ${s.no} · ${s.cls}` })) }, { key: "doc", label: "文号", type: "input", placeholder: "河理工学〔2026〕xx 号" }, { key: "reason", label: "事由", type: "textarea", full: true, required: true }, { key: "att", label: "附件", type: "upload", full: true, placeholder: "调查材料 / 本人陈述" }];
      const t = table(el.querySelector("[data-tbl]"), {
        rowKey: "id", selectable: true, dataFn: all,
        filters: [{ key: "q", placeholder: "搜索姓名 / 班级", match: (r, v) => (r.name + r.cls).includes(v) }, { key: "kind", label: "类别", type: "select", options: ["处分", "奖励"], width: 90 }, { key: "type", label: "等级", type: "select", options: ["警告", "严重警告", "记过", "留校察看", "通报表扬", "校级嘉奖", "优秀学生干部", "三好学生"], width: 120 }, { key: "status", label: "状态", type: "select", options: Object.keys(RST), width: 100 }],
        batchActions: [{ text: "批量发布公示", icon: "megaphone-line", onClick: (rows, api) => { const ok = rows.filter(r => r.status === "拟定"); ok.forEach(r => (r.status = "公示中")); STORE.log(ME, "批量发布奖惩公示", ok.length + " 条"); toast(`已发布 ${ok.length} 条公示`, "ok"); api.clearSelection(); renderKpi(); } }],
        columns: [{ title: "编号", render: r => `<span class="num">${r.id}</span>` }, { title: "类别", render: r => tag(r.kind, r.kind === "处分" ? "warn" : "ok") }, { title: "等级 / 名称", render: r => `<b>${esc(r.type)}</b>` }, { title: "学生", render: r => esc(r.name) }, { title: "班级", render: r => esc(r.cls) }, { title: "事由", render: r => `<div class="ellipsis" style="max-width:260px;">${esc(r.reason)}</div>` }, { title: "文号", render: r => `<span class="muted">${esc(r.doc)}</span>` }, { title: "日期", render: r => `<span class="num">${r.date}</span>` }, { title: "状态", render: r => tag(r.status, RST[r.status]) }],
        onRowClick: r => view(r)
      });
      function view(r) {
        const next = { "拟定": ["发布公示", "公示中"], "公示中": ["公示期满生效", "已生效"], "已生效": r.kind === "处分" ? ["期满解除", "已解除"] : null }[r.status];
        drawer({ title: `${r.kind} · ${r.type}`, width: 760, body: `${steps(["拟定", "公示中", "已生效"].concat(r.kind === "处分" ? ["已解除"] : []).map((s, i, a) => ({ label: s, state: a.indexOf(r.status) > i ? "done" : a.indexOf(r.status) === i ? (s === "已生效" && r.kind === "奖励" ? "done" : "cur") : "" })))}<div class="mt16">${desc([["学生", `${esc(r.name)}（${esc(r.no)}）`], ["班级", esc(r.cls)], ["类别", esc(r.kind)], ["等级 / 名称", esc(r.type)], ["文号", esc(r.doc)], ["日期", r.date], ["事由", esc(r.reason), true]])}</div><div class="xg-sec">处理记录</div>${timeline([{ time: r.date, text: `${esc(r.by)} 拟定${esc(r.kind)}：${esc(r.type)}` }].concat(r.logs || []))}`,
          footer: next ? [{ text: "关闭" }, { text: next[0], type: "primary", onClick: () => { r.status = next[1]; r.logs = (r.logs || []).concat([{ time: nowStr(), text: `${ME}：${next[0]}`, tone: "ok" }]); STORE.log(ME, `奖惩${next[0]}`, `${r.id} ${r.name} ${r.type}`); toast(`已${next[0]}`, "ok"); t.reload(); renderKpi(); } }] : [{ text: "关闭" }] });
      }
      UI.on(el, "click", "[data-add]", () => drawer({ title: "新增奖惩（支持搜索多选学生）", width: 760, body: form(fields), footer: [{ text: "取消" }, { text: "保存为拟定", type: "primary", onClick: d => { const v = readForm(d.body, fields); if (!v) return false; const nos = Array.isArray(v.no) ? v.no : [v.no]; const stus = nos.map(stuOf).filter(Boolean); stus.forEach(s => REWARDS.unshift({ id: STORE.seq("JC2026"), kind: v.kind, type: v.type, no: s.no, name: s.name, cls: s.cls, dept: s.dept, reason: v.reason, doc: v.doc || "待编号", date: fmtDate(DATA.TODAY), status: "拟定", by: ME })); STORE.log(ME, "新增奖惩", `${stus.map(s => s.name).join("、")} ${v.type}`); toast(`已为 ${stus.length} 名学生保存为拟定，可发布公示`, "ok"); t.reload(); renderKpi(); } }] }));
      bindExport(el, "奖惩处分台账");
    }
  });

  /* =========================================================
     4. 心理健康：普测批次 → 关注名单 → 干预记录
     ========================================================= */
  const PSY_AUTH = { on: false, at: "", reason: "" };
  const LVL = { 1: ["一级 重点", "danger"], 2: ["二级 关注", "warn"], 3: ["三级 一般", "brand"] };
  const COUNSELORS = ["何*（心理中心）", "曾*玲（心理中心）", "叶*（兼职心理教师）"];
  const FACTORS = ["抑郁", "焦虑", "人际关系敏感", "强迫", "敌对", "睡眠", "躯体化", "偏执"];
  const FAMILY = ["父母离异，随母亲生活", "留守，祖辈监护", "家庭经济困难（建档立卡）", "父母外出务工", "单亲家庭", "无特殊情况"];
  const PSY = (function () {
    const rng = makeRng(5150);
    const focus = [];
    const mk = (s, level, o = {}) => focus.push({ id: "XL" + String(focus.length + 1).padStart(3, "0"), no: s.no, name: s.name, cls: s.cls, dept: s.dept, gender: s.gender || "女", level, source: o.source || rng.pick(["普测筛查", "普测筛查", "班主任上报", "心理中心访谈"]), scale: o.scale || "SCL-90", score: o.score || (level === 1 ? rng.int(240, 286) : level === 2 ? rng.int(192, 238) : rng.int(162, 189)), factors: o.factors || rng.shuffle(FACTORS).slice(0, level === 1 ? 3 : 2), family: o.family || rng.pick(FAMILY), counselor: o.counselor || rng.pick(COUNSELORS), status: o.status || (level === 3 ? rng.pick(["跟踪中", "已结案"]) : "跟踪中"), since: o.since || fmtDate(daysAgo(rng.int(3, 70))), last: o.last || fmtDate(daysAgo(rng.int(0, 10))), alertId: o.alertId, note: o.note || "" });
    mk({ no: "2025040216", name: "吴*琪", cls: "25电商2班", dept: "商务管理专业部", gender: "女" }, 1, { source: "普测筛查", score: 268, factors: ["抑郁", "睡眠", "人际关系敏感"], family: "父母离异，随祖辈生活", counselor: COUNSELORS[0], since: fmtDate(DATA.TODAY), last: fmtDate(DATA.TODAY), alertId: "YJ20261204003", note: "普测第 9 题（自伤意念相关）阳性，已启动危机干预流程" });
    const A = PERSONS.alertStudent;
    mk({ no: A.no, name: A.name, cls: A.cls, dept: A.dept, gender: "男" }, 3, { source: "班主任上报", score: 171, factors: ["人际关系敏感", "敌对"], family: "父母外出务工", counselor: COUNSELORS[2], since: "2026-10-22", last: "2026-11-26", note: "与同宿舍同学存在矛盾，近期作息不规律" });
    STUDENTS.filter(s => s.psych !== "正常" && s.no !== A.no).forEach(s => mk(s, s.psych === "重点关注" ? rng.pick([1, 2]) : rng.pick([2, 3, 3])));
    const cases = [];
    focus.filter(f => f.level <= 2 || f.no === A.no).forEach((f, i) => {
      const closed = f.status === "已结案" || (f.level === 2 && rng.chance(0.25));
      if (closed) f.status = "已结案";
      const recs = [];
      const d0 = f.since;
      recs.push({ time: d0 + " 10:00", type: "建档", text: `${f.source}，建立心理档案（${f.scale} 总分已记录）`, by: f.counselor });
      recs.push({ time: d0 + " 15:30", type: "个体访谈", text: "首次一对一访谈，了解近期学习生活与情绪状态，签署知情同意", by: f.counselor });
      if (rng.chance(0.7) || f.level === 1) recs.push({ time: fmtDate(daysAgo(rng.int(1, 8))) + " 16:20", type: "家校沟通", text: "电话联系家长，反馈在校情况并建议家长加强陪伴与沟通", by: htOf(f.cls) });
      if (closed) recs.push({ time: fmtDate(daysAgo(rng.int(0, 3))) + " 11:00", type: "复评", text: "PHQ-9 复评 6 分（轻度以下），情绪稳定，同意结案并转入常规关注", by: f.counselor });
      cases.push({ id: "GY2026" + String(i + 1).padStart(3, "0"), focusId: f.id, no: f.no, name: f.name, cls: f.cls, dept: f.dept, level: f.level, type: f.level === 1 ? "危机干预" : rng.pick(["个体咨询", "团体辅导", "家校协同"]), counselor: f.counselor, status: closed ? "已结案" : "进行中", opened: d0, records: recs, next: closed ? "" : fmtDate(daysAgo(-rng.int(1, 6))), conclusion: closed ? "情绪稳定，转入常规关注" : "" });
    });
    const wu = cases.find(c => c.no === "2025040216");
    if (wu) { wu.records = [
      { time: dt(0, 11, 20), type: "预警", text: "普测量表得分超阈值，系统推送重点关注预警（YJ20261204003）", by: "系统" },
      { time: dt(0, 11, 45), type: "个体访谈", text: "心理中心接案，一对一访谈 40 分钟，评估为中度风险，未发现即时危险行为", by: COUNSELORS[0] },
      { time: dt(0, 14, 10), type: "家校沟通", text: "电话联系监护人（祖母），说明情况并约定周末接回陪伴；班主任安排同宿舍同学关注", by: "班主任 · 林*" },
      { time: dt(0, 15, 30), type: "转介评估", text: "建议至河源市第三人民医院心理科进一步评估，家长同意，已出具转介单", by: COUNSELORS[0] }
    ]; wu.next = fmtDate(daysAgo(-1)); }
    const gradeSize = g => CLASSES.filter(c => c.grade === g).reduce((s, c) => s + c.size, 0);
    const batches = [
      { id: "PC2026-04", name: "2026 级新生心理健康普测", scale: "SCL-90 + MHT", target: "2026级", start: "2026-11-24", end: "2026-12-08", total: gradeSize("2026级"), rate: 91.6, status: "进行中", screened: false },
      { id: "PC2026-03", name: "2025 级秋季心理健康复测", scale: "PHQ-9 / GAD-7", target: "2025级", start: "2026-11-10", end: "2026-11-21", total: gradeSize("2025级"), rate: 98.6, status: "已完成", screened: true },
      { id: "PC2026-02", name: "2024 级实习前心理状态评估", scale: "SCL-90", target: "2024级", start: "2026-10-08", end: "2026-10-17", total: gradeSize("2024级"), rate: 97.1, status: "已完成", screened: true },
      { id: "PC2026-01", name: "2026 年春季全员心理普测", scale: "SCL-90", target: "全校", start: "2026-03-09", end: "2026-03-27", total: SCHOOL.students, rate: 99.0, status: "已归档", screened: true }
    ];
    batches.forEach(b => { b.done = Math.round(b.total * b.rate / 100); b.logs = [{ time: b.start + " 08:00", text: `${COUNSELORS[0].split("（")[0]} 发布普测，推送至 ${b.target} 学生小程序` }]; });
    return { focus, cases, batches };
  })();
  function psyAuthorize(target, onOk) {
    const f = [{ key: "reason", label: "查看事由", type: "select", required: true, placeholder: "请选择", options: ["个案研判", "危机干预", "家校沟通", "上级督查"] }, { key: "code", label: "短信验证码", type: "input", required: true, placeholder: "演示环境输入任意 6 位数字" }, { key: "note", label: "补充说明", type: "textarea", full: true }];
    modal({ title: "授权查看心理敏感信息", width: 720, body: `<div class="xg-notice warn">${icon("shield-keyhole-line")}<span>测评得分、风险因子、家庭情况属于敏感个人信息。授权有效期 30 分钟，查看行为将记入审计日志并同步安全保密员。</span></div><div class="mt12">${form(f)}</div>`,
      footer: [{ text: "取消" }, { text: "确认授权", type: "primary", onClick: m => { const v = readForm(m.body, f); if (!v) return false; if (!/^\d{6}$/.test(v.code)) { toast("请输入 6 位数字验证码", "warn"); return false; } PSY_AUTH.on = true; PSY_AUTH.at = nowStr(); PSY_AUTH.reason = v.reason; STORE.log(ME, "授权查看心理敏感信息", target, "成功", `事由：${v.reason}；有效期 30 分钟`); toast("授权成功，敏感字段已解密显示", "ok"); onOk && onOk(); } }] });
  }
  const sens = html => PSY_AUTH.on ? html : lock;
  const caseOf = no => PSY.cases.find(c => c.no === no && c.status === "进行中") || PSY.cases.find(c => c.no === no);

  PC.page("xg/psy-batch", {
    render(el) {
      el.innerHTML = `${PC.header({ title: "心理普测批次", desc: "学生在小程序完成量表，系统自动计分并按阈值筛出一级 / 二级 / 三级关注名单", actions: `<button class="btn" data-go="xg/psy-focus">${icon("user-heart-line")}关注名单</button><button class="btn primary" data-add>${icon("add-line")}新建普测</button>` })}<div data-kpi></div><div data-list></div>`;
      const render = () => {
        const B = PSY.batches;
        el.querySelector("[data-kpi]").innerHTML = kpis([{ label: "本学期批次", value: B.length - 1, unit: "个", icon: "survey-line" }, { label: "进行中", value: B.filter(b => b.status === "进行中").length, icon: "timer-line" }, { label: "累计完成测评", value: fmt(B.filter(b => b.id !== "PC2026-01").reduce((s, b) => s + b.done, 0)), unit: "人次", icon: "checkbox-circle-line" }, { label: "当前关注学生", value: PSY.focus.filter(f => f.status !== "已结案").length, unit: "人", icon: "heart-pulse-line", tone: "warn", foot: `一级 ${PSY.focus.filter(f => f.level === 1 && f.status !== "已结案").length} 人` }], 4);
        el.querySelector("[data-list]").innerHTML = card("批次列表", B.map(b => `<div class="xg-batch"><div class="row between"><div class="row" style="gap:10px;"><b style="font-size:15px;">${esc(b.name)}</b>${tag(b.status, b.status === "进行中" ? "brand" : b.status === "已完成" ? "ok" : "")}${b.screened ? tag("已生成关注名单", "ok") : ""}</div><div class="row" style="gap:6px;">${b.status === "进行中" ? `<button class="btn sm" data-remind="${b.id}">催测提醒</button><button class="btn sm" data-finish="${b.id}">结束普测</button>` : ""}<button class="btn sm primary" data-view="${b.id}">查看详情</button></div></div>
          <div class="xg-kv mt8"><span>量表 <b>${esc(b.scale)}</b></span><span>对象 <b>${esc(b.target)}</b></span><span>时间 <b>${b.start.slice(5)} 至 ${b.end.slice(5)}</b></span><span>应测 <b>${fmt(b.total)}</b> 人</span><span>已测 <b>${fmt(b.done)}</b> 人</span></div>
          <div class="mt8" style="max-width:520px;">${UI.progress(+(b.done / b.total * 100).toFixed(1), b.done / b.total < 0.95 ? "warn" : "")}</div></div>`).join(""));
      };
      render();
      const byId = id => PSY.batches.find(b => b.id === id);
      UI.on(el, "click", "[data-view]", (e, b) => view(byId(b.dataset.view)));
      UI.on(el, "click", "[data-remind]", (e, b) => remind(byId(b.dataset.remind)));
      UI.on(el, "click", "[data-finish]", (e, b) => { const x = byId(b.dataset.finish); UI.confirm(`确定结束「${esc(x.name)}」？未完成的 ${x.total - x.done} 名学生将转为补测名单。`, () => { x.status = "已完成"; x.logs.push({ time: nowStr(), text: `${ME} 结束普测，未完成 ${x.total - x.done} 人转补测` }); STORE.log(ME, "结束心理普测", x.name); toast("普测已结束", "ok"); render(); }); });
      UI.on(el, "click", "[data-go]", (e, b) => PC.go(b.dataset.go));
      function remind(x) { const n = x.total - x.done; x.logs.push({ time: nowStr(), text: `${ME} 向未完成学生（${n} 人）及班主任发送催测提醒`, tone: "warn" }); STORE.log(ME, "心理普测催测", `${x.name} ${n} 人`); toast(`已向 ${n} 名未完成学生及其班主任发送提醒`, "ok"); }
      function view(x) {
        const rng = makeRng(x.total);
        const cls = CLASSES.filter(c => x.target === "全校" || c.grade === x.target).slice(0, 40).map(c => { const done = Math.min(c.size, Math.round(c.size * (x.rate / 100 + rng.int(-6, 4) / 100))); return { cls: c.name, ht: c.headTeacher, size: c.size, done }; });
        const lv = [Math.round(x.done * 0.011), Math.round(x.done * 0.032), Math.round(x.done * 0.061)];
        const d = drawer({ title: `普测详情 · ${x.name}`, width: 960,
          body: `${desc([["量表", esc(x.scale)], ["对象", esc(x.target)], ["时间", `${x.start} 至 ${x.end}`], ["应测 / 已测", `${fmt(x.total)} / ${fmt(x.done)}`], ["完成率", (x.done / x.total * 100).toFixed(1) + "%"], ["状态", tag(x.status, x.status === "进行中" ? "brand" : "ok")]], 3)}
            <div class="grid g2 mt12" style="align-items:start;">
              <div><div class="xg-sec" style="margin-top:0;">筛查结果</div><div class="row" style="gap:16px;">${chart.donut({ items: [{ label: "一级", value: lv[0], color: "#C23B30" }, { label: "二级", value: lv[1], color: "#E8710A" }, { label: "三级", value: lv[2], color: "#4A73AA" }, { label: "未见异常", value: x.done - lv[0] - lv[1] - lv[2], color: "#DDE2EA" }], center: [((lv[0] + lv[1] + lv[2]) / Math.max(1, x.done) * 100).toFixed(1) + "%", "检出率"] })}${chart.legend([{ label: "一级 重点", value: lv[0], color: "#C23B30" }, { label: "二级 关注", value: lv[1], color: "#E8710A" }, { label: "三级 一般", value: lv[2], color: "#4A73AA" }])}</div>
                <div class="muted mt8" style="font-size:12px;">阈值：SCL-90 总分 ≥ 160 或任一因子分 ≥ 2；含自伤意念条目阳性直接列为一级</div>
                <div class="xg-sec">操作记录</div>${timeline(x.logs)}</div>
              <div><div class="xg-sec" style="margin-top:0;">班级完成情况</div><div style="max-height:380px;overflow:auto;"><table class="xg-mini"><thead><tr><th>班级</th><th>班主任</th><th class="r">应测</th><th class="r">已测</th><th style="width:150px;">完成率</th></tr></thead><tbody>${cls.map(c => `<tr><td>${esc(c.cls)}</td><td>${esc(c.ht)}</td><td class="r num">${c.size}</td><td class="r num">${c.done}</td><td>${UI.progress(Math.round(c.done / c.size * 100), c.done / c.size < 0.9 ? "warn" : "")}</td></tr>`).join("")}</tbody></table></div></div>
            </div>`,
          footer: [{ text: "关闭" }].concat(x.status === "进行中" ? [{ text: "催测提醒", onClick: () => { remind(x); return false; } }] : []).concat(!x.screened ? [{ text: "生成关注名单", type: "primary", onClick: () => screen(x) }] : [{ text: "查看关注名单", type: "primary", onClick: () => PC.go("xg/psy-focus") }]) });
        return d;
      }
      function screen(x) {
        const rng = makeRng(x.done + 7);
        const pool = CLASSES.filter(c => c.grade === x.target);
        const add = [];
        [1, 2, 2, 3].forEach(lv => { const c = rng.pick(pool); const f = { id: "XL" + String(PSY.focus.length + 1).padStart(3, "0"), no: "2026" + String(rng.int(10000, 99999)), name: maskName(genName(rng)), cls: c.name, dept: c.dept, gender: rng.pick(["男", "女"]), level: lv, source: "普测筛查 · " + x.name, scale: "SCL-90", score: lv === 1 ? rng.int(240, 270) : lv === 2 ? rng.int(195, 230) : rng.int(165, 185), factors: rng.shuffle(FACTORS).slice(0, 2), family: rng.pick(FAMILY), counselor: rng.pick(COUNSELORS), status: "待约谈", since: fmtDate(DATA.TODAY), last: "", _new: true }; PSY.focus.unshift(f); add.push(f); });
        x.screened = true; x.logs.push({ time: nowStr(), text: `${ME} 按阈值生成关注名单：一级 1 人、二级 2 人、三级 1 人`, tone: "warn" });
        STORE.log(ME, "生成心理关注名单", x.name, "成功", "名单敏感字段默认加密");
        STORE.emit("psy:update", { batch: x });
        toast(`已生成关注名单，新增 ${add.length} 人，已推送心理中心约谈`, "ok"); render();
      }
      UI.on(el, "click", "[data-add]", () => {
        const f = [{ key: "name", label: "批次名称", type: "input", required: true, placeholder: "例：2025 级期末心理状态回访" }, { key: "scale", label: "量表", type: "select", options: ["SCL-90", "SCL-90 + MHT", "PHQ-9 / GAD-7", "MHT 中学生心理健康诊断"] }, { key: "target", label: "测评对象", type: "select", options: GRADES.concat(["全校"]) }, { key: "start", label: "开始日期", type: "date", required: true }, { key: "end", label: "结束日期", type: "date", required: true }, { key: "anon", label: "结果可见", type: "radio", options: ["仅心理中心", "心理中心 + 班主任"], value: "仅心理中心" }, { key: "note", label: "测评说明", type: "textarea", full: true, value: "本测评仅用于了解同学们的心理状态，结果严格保密。请在安静环境下独立完成，约 20 分钟。" }];
        drawer({ title: "新建普测批次", width: 760, body: form(f), footer: [{ text: "取消" }, { text: "发布", type: "primary", onClick: d => { const v = readForm(d.body, f); if (!v) return false; const total = v.target === "全校" ? SCHOOL.students : CLASSES.filter(c => c.grade === v.target).reduce((s, c) => s + c.size, 0); PSY.batches.unshift({ id: STORE.seq("PC2026-"), name: v.name, scale: v.scale, target: v.target, start: v.start, end: v.end, total, done: 0, rate: 0, status: "进行中", screened: false, logs: [{ time: nowStr(), text: `${ME} 发布普测，推送至 ${v.target} 学生小程序` }] }); STORE.log(ME, "发布心理普测", v.name); toast("已发布，学生小程序将收到测评任务", "ok"); render(); } }] });
      });
    }
  });

  function openFocus(f, onDone) {
    const c = caseOf(f.no);
    const al = f.alertId && D.ALERTS.find(a => a.id === f.alertId);
    const lvField = [{ key: "level", label: "调整等级", type: "select", options: [1, 2, 3].map(l => ({ value: l, label: LVL[l][0] })), value: f.level }, { key: "reason", label: "调整依据", type: "textarea", full: true, required: true }];
    const d = drawer({
      title: `关注学生 · ${f.name}`, width: 760, extra: PSY_AUTH.on ? tag("已授权", "ok") : `<button class="btn sm" data-auth>${icon("lock-unlock-line")}授权查看</button>`,
      body: `<div class="row wrap" style="gap:8px;margin-bottom:14px;">${tag(LVL[f.level][0], LVL[f.level][1])}${tag(f.status, f.status === "已结案" ? "ok" : f.status === "待约谈" ? "accent" : "brand")}<b style="font-size:15px;">${esc(f.name)} · ${esc(f.cls)}</b></div>
        ${desc([["学生", `${esc(f.name)}（${esc(f.no)}）${profileLink(f.no)}`], ["班级", esc(f.cls)], ["来源", esc(f.source)], ["负责老师", esc(f.counselor)], ["纳入时间", f.since], ["最近干预", f.last || "—"], ["量表得分", sens(`${esc(f.scale)} 总分 <b class="num">${f.score}</b>`)], ["主要因子", sens(esc(f.factors.join("、")))], ["家庭情况", sens(esc(f.family)), true], ["研判备注", sens(esc(f.note || "—")), true]])}
        ${al ? `<div class="xg-notice warn mt12">${icon("alarm-warning-line")}<span class="grow">关联预警：${esc(al.title)}（${tag((al.status === "closed" ? "已结案" : al.status === "doing" ? "处置中" : "待派发"), al.status === "closed" ? "ok" : "accent")}）</span><button class="btn sm" data-alert>预警处置</button></div>` : ""}
        <div class="xg-sec">干预记录 ${c ? `<span class="muted" style="font-weight:400;">${esc(c.id)} · ${esc(c.type)} · ${esc(c.status)}</span>` : ""}</div>
        ${c ? timeline(c.records.map(r => ({ time: r.time, text: `<b>${esc(r.type)}</b> · ${esc(r.text)} <span class="muted">（${esc(r.by)}）</span>`, tone: r.type === "预警" ? "danger" : r.type === "复评" ? "ok" : "" }))) : UI.empty("尚未建立干预个案")}
        <div class="xg-sec">调整关注等级</div>${form(lvField)}`,
      footer: [{ text: "关闭" }, { text: "调整等级", onClick: dd => { const v = readForm(dd.body, lvField); if (!v) return false; const old = f.level; f.level = +v.level; STORE.log(ME, "调整心理关注等级", `${f.name} ${LVL[old][0]} → ${LVL[f.level][0]}`, "成功", "依据内容已加密存储"); STORE.emit("psy:update", { focus: f }); toast("等级已调整", "ok"); onDone && onDone(); } }, { text: c ? "进入干预个案" : "建立干预个案", type: "primary", onClick: () => { let cc = c; if (!cc) { cc = { id: STORE.seq("GY2026"), focusId: f.id, no: f.no, name: f.name, cls: f.cls, dept: f.dept, level: f.level, type: f.level === 1 ? "危机干预" : "个体咨询", counselor: f.counselor, status: "进行中", opened: fmtDate(DATA.TODAY), records: [{ time: nowStr(), type: "建档", text: `由关注名单建立个案（${f.source}）`, by: ME }], next: "" }; PSY.cases.unshift(cc); f.status = "跟踪中"; STORE.log(ME, "建立心理干预个案", `${cc.id} ${f.name}`); STORE.emit("psy:update", { case: cc }); } PC.go("xg/psy-record", { id: cc.id }); } }]
    });
    bindProfile(d.el, () => d.close());
    UI.on(d.el, "click", "[data-auth]", () => psyAuthorize(`关注名单 · ${f.name}`, () => { d.close(); onDone && onDone(); setTimeout(() => openFocus(f, onDone), 280); }));
    UI.on(d.el, "click", "[data-alert]", () => { d.close(); PC.openAlert(al, null, onDone); });
  }
  PC.page("xg/psy-focus", {
    render(el, ctx) {
      const all = () => PC.scopeFilter(PSY.focus);
      el.innerHTML = `${PC.header({ title: "心理关注名单", desc: "分级关注、专人负责；测评得分、风险因子、家庭情况等敏感字段默认加密，授权后显示并留痕", tags: tag("仅心理中心与授权人员可见", ""), actions: `${PSY_AUTH.on ? `<span class="tag ok">${icon("lock-unlock-line")}已授权 · ${esc(PSY_AUTH.reason)}</span><button class="btn" data-unauth>结束授权</button>` : `<button class="btn" data-auth>${icon("lock-unlock-line")}授权查看敏感信息</button>`}${btnExp}<button class="btn primary" data-add>${icon("user-add-line")}上报关注</button>` })}<div data-kpi></div><div class="card" data-tbl></div>`;
      const renderKpi = () => { const A = all().filter(f => f.status !== "已结案"); el.querySelector("[data-kpi]").innerHTML = kpis([{ label: "一级 重点", value: A.filter(f => f.level === 1).length, unit: "人", icon: "alarm-warning-line", tone: "danger", foot: "每日跟进 · 24 小时内约谈" }, { label: "二级 关注", value: A.filter(f => f.level === 2).length, unit: "人", icon: "heart-pulse-line", tone: "warn", foot: "每周跟进" }, { label: "三级 一般", value: A.filter(f => f.level === 3).length, unit: "人", icon: "user-heart-line", foot: "每月回访" }, { label: "待约谈", value: A.filter(f => f.status === "待约谈").length, unit: "人", icon: "time-line" }, { label: "本学期结案", value: all().filter(f => f.status === "已结案").length, unit: "人", icon: "checkbox-circle-line" }], 5); };
      renderKpi();
      const t = table(el.querySelector("[data-tbl]"), {
        rowKey: "id", selectable: true, dataFn: () => all().slice().sort((a, b) => (a.status === "已结案") - (b.status === "已结案") || a.level - b.level),
        filters: [{ key: "q", placeholder: "搜索姓名 / 班级", match: (r, v) => (r.name + r.cls).includes(v) }, { key: "level", label: "等级", type: "select", options: [1, 2, 3].map(l => ({ value: String(l), label: LVL[l][0] })), width: 110, match: (r, v) => String(r.level) === v }, { key: "status", label: "状态", type: "select", options: ["待约谈", "跟踪中", "已结案"], width: 100 }, { key: "dept", label: "专业部", type: "select", options: DATA.DEPTS.map(d => d.name), width: 150 }],
        batchActions: [{ text: "批量分配心理老师", icon: "user-follow-line", onClick: (rows, api) => { rows.forEach(r => { r.counselor = COUNSELORS[0]; if (r.status === "待约谈") r.status = "跟踪中"; }); STORE.log(ME, "批量分配心理老师", rows.length + " 人"); toast(`已分配 ${rows.length} 人给 ${COUNSELORS[0]}`, "ok"); api.clearSelection(); renderKpi(); } }],
        columns: [
          { title: "等级", width: 90, render: r => tag(LVL[r.level][0], LVL[r.level][1]) },
          { title: "学生", render: r => `${esc(r.name)}${r._new ? " " + tag("新", "accent") : ""}<div class="muted" style="font-size:12px;">${esc(r.cls)}</div>` },
          { title: "来源", render: r => `<div class="ellipsis" style="max-width:180px;">${esc(r.source)}</div>` },
          { title: "量表得分", render: r => sens(`<span class="num">${esc(r.scale)} · ${r.score}</span>`) },
          { title: "主要因子", render: r => sens(esc(r.factors.join("、"))) },
          { title: "家庭情况", render: r => sens(`<div class="ellipsis" style="max-width:160px;">${esc(r.family)}</div>`) },
          { title: "负责老师", render: r => esc(r.counselor) },
          { title: "状态", width: 80, render: r => tag(r.status, r.status === "已结案" ? "ok" : r.status === "待约谈" ? "accent" : "brand") },
          { title: "最近干预", render: r => `<span class="num muted">${r.last ? r.last.slice(5) : "—"}</span>` }
        ],
        onRowClick: r => openFocus(r, () => ctx.refresh())
      });
      UI.on(el, "click", "[data-auth]", () => psyAuthorize("心理关注名单", () => ctx.refresh()));
      UI.on(el, "click", "[data-unauth]", () => { PSY_AUTH.on = false; STORE.log(ME, "结束心理敏感信息授权", "心理关注名单"); toast("已结束授权，敏感字段恢复加密", "info"); ctx.refresh(); });
      UI.on(el, "click", "[data-add]", () => {
        const f = [{ key: "no", label: "学生", type: "select", required: true, placeholder: "请选择", options: PC.scopeFilter(STUDENTS).map(s => ({ value: s.no, label: `${s.name} · ${s.cls}` })) }, { key: "level", label: "建议等级", type: "select", options: [1, 2, 3].map(l => ({ value: l, label: LVL[l][0] })), value: 3 }, { key: "source", label: "来源", type: "select", options: ["班主任上报", "宿管反映", "同学反映", "家长反映", "心理中心访谈"] }, { key: "note", label: "情况描述", type: "textarea", full: true, required: true, placeholder: "描述观察到的情绪或行为变化，提交后仅心理中心可见" }];
        drawer({ title: "上报心理关注", width: 560, body: form(f), footer: [{ text: "取消" }, { text: "提交", type: "primary", onClick: d => { const v = readForm(d.body, f); if (!v) return false; const s = stuOf(v.no); if (PSY.focus.find(x => x.no === s.no && x.status !== "已结案")) { toast("该学生已在关注名单中", "warn"); return false; } PSY.focus.unshift({ id: STORE.seq("XL"), no: s.no, name: s.name, cls: s.cls, dept: s.dept, gender: s.gender, level: +v.level, source: v.source, scale: "待测评", score: "—", factors: ["待评估"], family: "待了解", counselor: COUNSELORS[1], status: "待约谈", since: fmtDate(DATA.TODAY), last: "", note: v.note, _new: true }); STORE.log(ME, "上报心理关注", s.name, "成功", "情况描述加密存储"); STORE.emit("psy:update", {}); toast("已提交，心理中心将在 24 小时内约谈", "ok"); t.reload(); renderKpi(); } }] });
      });
      listen(el, "psy:update", () => { t.reload(); renderKpi(); });
      bindExport(el, "心理关注名单", "敏感字段未导出，仅含等级与负责人");
    }
  });

  function openCase(c, onDone) {
    const f = PSY.focus.find(x => x.id === c.focusId) || PSY.focus.find(x => x.no === c.no);
    const recField = [{ key: "type", label: "干预方式", type: "select", options: ["个体访谈", "家校沟通", "团体辅导", "转介评估", "电话回访", "宿舍走访"], value: "个体访谈" }, { key: "time", label: "时间", type: "datetime", value: nowStr().replace(" ", "T") }, { key: "text", label: "干预记录", type: "textarea", full: true, required: true, placeholder: "记录访谈要点、评估结论与下一步计划" }, { key: "next", label: "下次跟进", type: "date" }];
    const closeField = [{ key: "scale", label: "复评结果", type: "select", options: ["PHQ-9 < 5 分（无明显抑郁）", "PHQ-9 5–9 分（轻度）", "GAD-7 < 5 分", "SCL-90 总分 < 160"], required: true }, { key: "conclusion", label: "结案评估", type: "textarea", full: true, required: true, placeholder: "例：情绪稳定，社会功能恢复，转入常规关注" }];
    const stIdx = c.status === "已结案" ? 5 : c.records.some(r => r.type === "复评") ? 4 : c.records.length > 2 ? 3 : 2;
    const d = drawer({
      title: `干预个案 · ${c.id}`, width: 760,
      body: `<div class="row wrap" style="gap:8px;margin-bottom:14px;">${tag(LVL[c.level][0], LVL[c.level][1])}${tag(c.type, "brand")}${tag(c.status, c.status === "已结案" ? "ok" : "accent")}<b style="font-size:15px;">${esc(c.name)} · ${esc(c.cls)}</b></div>
        ${steps(["建档", "评估", "干预", "复评", "结案"].map((s, i) => ({ label: s, state: i + 1 < stIdx || c.status === "已结案" ? "done" : i + 1 === stIdx ? "cur" : "" })))}
        <div class="mt16">${desc([["学生", `${esc(c.name)}（${esc(c.no)}）${profileLink(c.no)}`], ["负责老师", esc(c.counselor)], ["建档日期", c.opened], ["下次跟进", c.next || "—"], ["结案评估", esc(c.conclusion || ""), true]])}</div>
        <div class="xg-sec">干预时间线（${c.records.length}）</div>
        ${timeline(c.records.slice().sort((a, b) => a.time.localeCompare(b.time)).map(r => ({ time: r.time, text: `<b>${esc(r.type)}</b> · ${esc(r.text)} <span class="muted">（${esc(r.by)}）</span>`, tone: r.type === "预警" ? "danger" : r.type === "复评" || r.type === "结案" ? "ok" : "" })))}
        ${c.status !== "已结案" ? `<div class="xg-sec">新增干预记录</div><div data-rec>${form(recField)}</div><div class="xg-sec">结案</div><div data-close>${form(closeField)}</div>` : ""}`,
      footer: c.status === "已结案" ? [{ text: "关闭" }] : [{ text: "关闭" }, { text: "保存记录", type: "primary", onClick: dd => {
        const v = readForm(dd.body.querySelector("[data-rec]"), recField); if (!v) return false;
        c.records.push({ time: v.time.replace("T", " "), type: v.type, text: v.text, by: ME }); if (v.next) c.next = v.next;
        if (f) { f.last = v.time.slice(0, 10); if (f.status === "待约谈") f.status = "跟踪中"; }
        STORE.log(ME, "新增心理干预记录", `${c.id} ${c.name} ${v.type}`, "成功", "记录内容加密存储"); STORE.emit("psy:update", { case: c });
        toast("干预记录已保存", "ok"); onDone && onDone();
      } }, { text: "结案", onClick: dd => {
        const v = readForm(dd.body.querySelector("[data-close]"), closeField); if (!v) return false;
        c.status = "已结案"; c.conclusion = `${v.scale}；${v.conclusion}`; c.records.push({ time: nowStr(), type: "结案", text: c.conclusion, by: ME });
        if (f) { f.status = "已结案"; f.last = fmtDate(DATA.TODAY); }
        STORE.log(ME, "心理干预个案结案", `${c.id} ${c.name}`); STORE.emit("psy:update", { case: c });
        toast("个案已结案，学生转入常规关注", "ok"); onDone && onDone();
      } }]
    });
    bindProfile(d.el, () => d.close());
  }
  PC.page("xg/psy-record", {
    render(el, ctx) {
      const all = () => PC.scopeFilter(PSY.cases);
      el.innerHTML = `${PC.header({ title: "心理干预记录", desc: "建档 → 评估 → 干预 → 复评 → 结案；记录内容加密存储，仅负责老师与心理中心可见", actions: `<button class="btn" data-go="xg/psy-focus">${icon("user-heart-line")}关注名单</button>${btnExp}` })}<div data-kpi></div><div class="card" data-tbl></div>`;
      const renderKpi = () => { const A = all(); el.querySelector("[data-kpi]").innerHTML = kpis([{ label: "进行中个案", value: A.filter(c => c.status === "进行中").length, icon: "psychotherapy-line" }, { label: "危机干预", value: A.filter(c => c.type === "危机干预" && c.status === "进行中").length, icon: "alarm-warning-line", tone: "danger" }, { label: "本周干预记录", value: A.reduce((s, c) => s + c.records.filter(r => inRange(r.time, CIVIL.W)).length, 0), unit: "条", icon: "file-text-line" }, { label: "已结案", value: A.filter(c => c.status === "已结案").length, icon: "checkbox-circle-line" }], 4); };
      renderKpi();
      const t = table(el.querySelector("[data-tbl]"), {
        rowKey: "id", dataFn: () => all().slice().sort((a, b) => (a.status === "已结案") - (b.status === "已结案") || a.level - b.level),
        filters: [{ key: "q", placeholder: "搜索姓名 / 个案号", match: (r, v) => (r.name + r.id).includes(v) }, { key: "type", label: "类型", type: "select", options: ["危机干预", "个体咨询", "团体辅导", "家校协同"], width: 110 }, { key: "status", label: "状态", type: "select", options: ["进行中", "已结案"], width: 100 }],
        columns: [{ title: "个案号", render: r => `<span class="num">${r.id}</span>` }, { title: "等级", render: r => tag(LVL[r.level][0], LVL[r.level][1]) }, { title: "学生", render: r => `${esc(r.name)}<div class="muted" style="font-size:12px;">${esc(r.cls)}</div>` }, { title: "类型", render: r => esc(r.type) }, { title: "负责老师", render: r => esc(r.counselor) }, { title: "建档", render: r => `<span class="num">${r.opened.slice(5)}</span>` }, { title: "记录数", align: "right", render: r => `<span class="num">${r.records.length}</span>` }, { title: "最近记录", render: r => { const l = r.records[r.records.length - 1]; return `<span class="muted">${esc(l.time.slice(5, 10))} ${esc(l.type)}</span>`; } }, { title: "下次跟进", render: r => r.next ? `<span class="num">${r.next.slice(5)}</span>` : `<span class="muted">—</span>` }, { title: "状态", render: r => tag(r.status, r.status === "已结案" ? "ok" : "accent") }],
        onRowClick: r => openCase(r, refresh)
      });
      function refresh() { t.reload(); renderKpi(); }
      listen(el, "psy:update", refresh);
      UI.on(el, "click", "[data-go]", (e, b) => PC.go(b.dataset.go));
      bindExport(el, "心理干预统计", "仅导出统计字段，不含记录内容");
      if (ctx.params.id && takeParam(ctx)) { const c = PSY.cases.find(x => x.id === ctx.params.id); if (c) setTimeout(() => openCase(c, refresh), 60); }
    }
  });

  /* =========================================================
     5. 安全隐患随手拍
     ========================================================= */
  const HZ_CATS = ["消防安全", "用电安全", "设施破损", "实训安全", "食品卫生", "交通安全", "其他"];
  const HZ_DEPT = { "消防安全": "总务科 · 张师傅", "用电安全": "总务科 · 电工班", "设施破损": "总务科 · 维修班", "实训安全": "实训中心 · 设备管理员", "食品卫生": "总务科 · 膳食组", "交通安全": "总务科 · 保卫组", "其他": "学生科 · 值班干事" };
  const HS = { pending: ["待受理", "accent"], fixing: ["整改中", "brand"], review: ["待复查", "warn"], done: ["已办结", "ok"], rejected: ["不予受理", ""] };
  const HZ = D.HAZARDS || (D.HAZARDS = []);
  (function seedHazards() {
    if (HZ.some(h => h._seed)) return;
    const rng = makeRng(9090);
    const seed = [
      ["尚技楼 3F 消防通道", "消防安全", "消防通道堆放纸箱约 20 个，影响疏散", "较大", "fixing", 0, "YJ20261204006"],
      ["5栋宿舍 2F 走廊", "用电安全", "走廊插座面板破损，铜片外露", "较大", "pending", 0],
      ["实训中心 E101", "实训安全", "数控车床防护门联锁开关失效，开门后主轴仍可启动", "重大", "review", 1],
      ["二楼食堂 后厨", "食品卫生", "留样柜温度显示 9℃，高于 0–8℃ 规定", "一般", "done", 2],
      ["校门口 东侧", "交通安全", "放学时段电动车逆行，缺少隔离护栏", "一般", "fixing", 2],
      ["明德楼 A306", "设施破损", "窗户合页松动，开窗时晃动明显", "一般", "done", 3],
      ["崇德楼 1F 配电间", "用电安全", "配电间门未上锁，门口堆放拖把杂物", "较大", "done", 4],
      ["运动场 看台", "设施破损", "看台第三排座椅断裂，有尖锐边角", "一般", "pending", 0],
      ["实训楼 T305", "实训安全", "无人机调试区未设置防护网", "较大", "fixing", 3],
      ["3栋宿舍 楼顶", "其他", "天台门未锁，可随意进出", "较大", "done", 6],
      ["图书馆 2F", "消防安全", "灭火器压力表指针在红区", "一般", "done", 7],
      ["实训中心 E204", "实训安全", "工业机器人工作区警戒线磨损看不清", "一般", "review", 2],
      ["学生宿舍 6栋 1F", "用电安全", "洗衣房插线板私拉乱接", "较大", "fixing", 1],
      ["崇德楼 C201", "食品卫生", "烹饪实训室燃气软管老化开裂", "重大", "done", 9],
      ["篮球场 西侧", "设施破损", "篮球架底座螺栓松动", "一般", "done", 10],
      ["行政楼 后门", "交通安全", "夜间路灯损坏两盏", "一般", "done", 11],
      ["尚技楼 G303", "实训安全", "新能源汽车实训台绝缘手套过期未更换", "较大", "done", 12],
      ["5栋宿舍 403", "用电安全", "查寝发现违规使用电热锅", "一般", "done", 1]
    ];
    seed.forEach(([place, cat, text, level, status, d, alertId], i) => {
      const time = dt(d, rng.int(8, 20), rng.int(0, 59));
      const role = rng.pick(["学生", "学生", "教师", "宿管"]);
      const reporter = role === "学生" ? maskName(genName(rng)) : role === "教师" ? maskName(genName(rng)) + "老师" : "宿管员";
      const owner = HZ_DEPT[cat];
      const logs = [{ time, text: `${esc(reporter)}（${role}）通过小程序随手拍上报` }];
      if (status !== "pending") logs.push({ time: time.slice(0, 11) + pad(Math.min(23, +time.slice(11, 13) + 1)) + time.slice(13), text: `学生科受理并派单至 ${esc(owner)}，时限 ${level === "重大" ? "4 小时" : level === "较大" ? "24 小时" : "3 日"}` });
      if (status === "review" || status === "done") logs.push({ time: dt(Math.max(0, d - 1), 15, rng.int(0, 59)), text: `${esc(owner)} 提交整改结果并上传整改照片` });
      if (status === "done") logs.push({ time: dt(Math.max(0, d - 1), 17, rng.int(0, 59)), text: "学生科复查通过，办结", tone: "ok" });
      HZ.push({ id: "YH" + time.slice(0, 10).replace(/-/g, "") + String(i + 1).padStart(2, "0"), place, cat, desc: text, level, status, reporter, role, time, owner: status === "pending" ? "" : owner, deadline: level === "重大" ? "4 小时" : level === "较大" ? "24 小时" : "3 日", photos: rng.int(1, 3), fixPhotos: status === "review" || status === "done" ? 2 : 0, logs, alertId, overdue: status === "fixing" && d >= 2, _seed: true });
    });
    HZ.sort((a, b) => b.time.localeCompare(a.time));
  })();
  function fillHz(h) {
    h.id = h.id || STORE.seq("YH"); h.place = h.place || h.location || "未填写位置"; h.cat = HZ_CATS.includes(h.cat) ? h.cat : (h.type && HZ_CATS.includes(h.type) ? h.type : h.cat || "其他");
    h.desc = h.desc || h.text || h.content || ""; h.level = h.level || "一般"; h.status = HS[h.status] ? h.status : "pending";
    h.reporter = h.reporter || h.name || PERSONS.student.name; h.role = h.role || "学生"; h.time = h.time || nowStr(); h.photos = +h.photos || (Array.isArray(h.photos) ? h.photos.length : 1);
    h.logs = h.logs || [{ time: h.time, text: `${esc(h.reporter)}（${h.role}）通过小程序随手拍上报` }]; h.deadline = h.deadline || (h.level === "重大" ? "4 小时" : h.level === "较大" ? "24 小时" : "3 日");
    return h;
  }
  STORE.on("hazard:add", p => { const it = p && (p.item || p); if (!it || typeof it !== "object") return; if (!HZ.includes(it) && !HZ.find(h => h.id && h.id === it.id)) HZ.unshift(it); fillHz(it); it._new = true; });
  const photoBox = (n, label) => `<div class="xg-photos">${Array.from({ length: Math.max(1, n) }, (_, i) => `<div class="xg-photo">${icon("image-line")}${label} ${i + 1}</div>`).join("")}</div>`;
  function openHazard(h, onDone) {
    fillHz(h);
    const al = h.alertId && D.ALERTS.find(a => a.id === h.alertId);
    const st = h.status;
    const assignF = [{ key: "owner", label: "责任部门 / 人", type: "select", required: true, options: [...new Set(Object.values(HZ_DEPT))], value: HZ_DEPT[h.cat] }, { key: "deadline", label: "整改时限", type: "select", options: ["4 小时", "24 小时", "3 日", "7 日"], value: h.deadline }, { key: "level", label: "隐患等级", type: "select", options: ["一般", "较大", "重大"], value: h.level }, { key: "req", label: "整改要求", type: "textarea", full: true, value: h.cat === "消防安全" ? "立即清理通道杂物，恢复疏散通道畅通，整改后上传照片。" : "" }];
    const fixF = [{ key: "text", label: "整改说明", type: "textarea", full: true, required: true, placeholder: "例：已清理纸箱 20 个，张贴禁止堆放标识" }, { key: "photo", label: "整改照片", type: "upload", full: true }];
    const revF = [{ key: "text", label: "复查意见", type: "textarea", full: true, placeholder: "退回整改时必须填写" }];
    const stepIdx = { pending: 1, fixing: 2, review: 3, done: 5, rejected: 1 }[st];
    const footer = st === "pending" ? [{ text: "不予受理", onClick: dd => { const v = dd.body.querySelector('[name="req"]').value.trim(); if (!v) { toast("请在整改要求中填写不予受理原因", "warn"); return false; } h.status = "rejected"; h.logs.push({ time: nowStr(), text: `${ME} 不予受理：${esc(v)}` }); STORE.log(ME, "随手拍不予受理", h.id, "成功", v); done("已标记为不予受理，结果推送上报人"); } }, { text: "受理并派单", type: "primary", onClick: dd => { const v = readForm(dd.body, assignF); if (!v) return false; h.status = "fixing"; h.owner = v.owner; h.deadline = v.deadline; h.level = v.level; h.logs.push({ time: nowStr(), text: `${ME} 受理并派单至 ${esc(v.owner)}，时限 ${v.deadline}${v.req ? "；要求：" + esc(v.req) : ""}` }); STORE.log(ME, "随手拍受理派单", `${h.id} → ${v.owner}`); done(`已派单至 ${v.owner}`); } }]
      : st === "fixing" ? [{ text: "关闭" }, { text: "登记整改结果", type: "primary", onClick: dd => { const v = readForm(dd.body, fixF); if (!v) return false; h.status = "review"; h.fixPhotos = v.photo ? 2 : 1; h.fixText = v.text; h.logs.push({ time: nowStr(), text: `${esc(h.owner)} 提交整改：${esc(v.text)}` }); STORE.log(ME, "登记隐患整改结果", h.id); done("已提交，等待复查"); } }]
      : st === "review" ? [{ text: "退回整改", type: "danger", onClick: dd => { const v = readForm(dd.body, revF) || {}; if (!v.text) { toast("退回整改需填写复查意见", "warn"); return false; } h.status = "fixing"; h.logs.push({ time: nowStr(), text: `${ME} 复查不通过，退回整改：${esc(v.text)}`, tone: "danger" }); STORE.log(ME, "隐患复查退回", h.id, "成功", v.text); done("已退回整改"); } }, { text: "复查通过并办结", type: "primary", onClick: dd => { const v = readForm(dd.body, revF) || {}; h.status = "done"; h.logs.push({ time: nowStr(), text: `${ME} 复查通过，办结${v.text ? "：" + esc(v.text) : ""}`, tone: "ok" }); if (al && al.status !== "closed") { al.status = "closed"; al.closedAt = nowStr(); al.result = "随手拍隐患已整改并复查通过"; STORE.emit("alert:update", { alert: al }); } STORE.log(ME, "隐患复查办结", h.id); done("已办结，结果推送上报人"); } }]
      : [{ text: "关闭" }];
    if ((h.level === "重大" || h.level === "较大") && !al && st !== "done" && st !== "rejected") footer.splice(footer.length - 1, 0, { text: "升级为预警", onClick: dd => { dd.close(); const a = { id: "YJ" + fmtDate(DATA.TODAY).replace(/-/g, "") + String(200 + D.ALERTS.length).slice(-3), level: h.level === "重大" ? "high" : "mid", type: "安全隐患", title: `随手拍：${h.place} ${h.desc}`, target: h.place, source: "安全隐患随手拍", time: nowStr(), status: "todo", owner: "" }; D.ALERTS.unshift(a); h.alertId = a.id; h.logs.push({ time: nowStr(), text: `${ME} 升级为预警（${a.id}）`, tone: "warn" }); STORE.log(ME, "随手拍升级预警", `${h.id} → ${a.id}`); STORE.emit("alert:update", { alert: a }); PC.openAlert(a, null, onDone); return false; } });
    const d = drawer({
      title: `隐患详情 · ${h.id}`, width: 760,
      body: `<div class="row wrap" style="gap:8px;margin-bottom:14px;">${tag(HS[st][0], HS[st][1])}${tag(h.level, h.level === "重大" ? "danger" : h.level === "较大" ? "warn" : "")}${tag(h.cat, "brand")}${h.overdue && st === "fixing" ? tag("已超时限", "danger") : ""}<b style="font-size:15px;">${esc(h.place)}</b></div>
        ${steps([{ label: "上报", meta: h.time.slice(5), state: "done" }, { label: "受理派单", state: stepIdx > 1 ? "done" : st === "rejected" ? "err" : "cur" }, { label: "整改", state: stepIdx > 2 ? "done" : stepIdx === 2 ? "cur" : "" }, { label: "复查", state: stepIdx > 3 ? "done" : stepIdx === 3 ? "cur" : "" }, { label: "办结", state: st === "done" ? "done" : "" }])}
        <div class="mt16">${desc([["隐患位置", esc(h.place)], ["隐患类别", esc(h.cat)], ["隐患描述", esc(h.desc), true], ["上报人", `${esc(h.reporter)}（${esc(h.role)}）`], ["上报时间", h.time], ["责任部门", esc(h.owner || "待派单")], ["整改时限", esc(h.deadline)]])}</div>
        ${al ? `<div class="xg-notice warn mt12">${icon("alarm-warning-line")}<span class="grow">已关联预警 ${esc(al.id)}：${esc(al.title)}</span><button class="btn sm" data-alert>预警处置</button></div>` : ""}
        <div class="xg-sec">现场照片</div>${photoBox(h.photos, "现场照片")}
        ${h.fixPhotos ? `<div class="xg-sec">整改照片</div>${photoBox(h.fixPhotos, "整改后")}` : ""}
        <div class="xg-sec">处置流转</div>${timeline(h.logs)}
        ${st === "pending" ? `<div class="xg-sec">受理派单</div>${form(assignF)}` : st === "fixing" ? `<div class="xg-sec">整改结果</div>${form(fixF)}` : st === "review" ? `<div class="xg-sec">复查</div>${form(revF)}` : ""}`,
      footer
    });
    UI.on(d.el, "click", "[data-alert]", () => { d.close(); PC.openAlert(al, null, onDone); });
    function done(msg) { STORE.emit("hazard:update", { item: h }); toast(msg, "ok"); onDone && onDone(); }
  }
  PC.page("xg/hazard", {
    render(el) {
      const all = () => HZ.map(fillHz);
      el.innerHTML = `${PC.header({ title: "安全隐患随手拍", desc: "师生通过小程序拍照上报，学生科受理派单，责任部门限时整改并上传照片，复查通过后办结", actions: `${btnExp}<button class="btn primary" data-add>${icon("camera-lens-line")}登记隐患</button>` })}<div data-notice></div><div data-kpi></div><div class="card" data-tbl></div>`;
      const renderKpi = () => { const A = all(), c = s => A.filter(h => h.status === s).length; el.querySelector("[data-kpi]").innerHTML = kpis([{ label: "本月上报", value: A.length, unit: "条", icon: "camera-lens-line" }, { label: "待受理", value: c("pending"), icon: "inbox-line", tone: c("pending") ? "warn" : "" }, { label: "整改中", value: c("fixing"), icon: "tools-line", foot: `超时限 ${A.filter(h => h.status === "fixing" && h.overdue).length} 条` }, { label: "待复查", value: c("review"), icon: "search-line" }, { label: "办结率", value: A.length ? (c("done") / A.length * 100).toFixed(1) : "0", unit: "%", icon: "shield-check-line", foot: "平均整改 19.6 小时" }], 5); };
      renderKpi();
      const t = table(el.querySelector("[data-tbl]"), {
        rowKey: "id", selectable: true, dataFn: all,
        filters: [{ key: "q", placeholder: "搜索位置 / 描述", match: (r, v) => (r.place + r.desc).includes(v) }, { key: "cat", label: "类别", type: "select", options: HZ_CATS, width: 110 }, { key: "level", label: "等级", type: "select", options: ["一般", "较大", "重大"], width: 90 }, { key: "status", label: "状态", type: "select", options: Object.entries(HS).map(([value, v]) => ({ value, label: v[0] })), width: 110 }],
        batchActions: [{ text: "批量派单至责任部门", icon: "send-plane-line", onClick: (rows, api) => { const ok = rows.filter(h => h.status === "pending"); ok.forEach(h => { h.status = "fixing"; h.owner = HZ_DEPT[h.cat]; h.logs.push({ time: nowStr(), text: `${ME} 批量受理并派单至 ${esc(h.owner)}` }); }); STORE.log(ME, "随手拍批量派单", ok.length + " 条"); toast(ok.length ? `已派单 ${ok.length} 条` : "所选记录均已受理", ok.length ? "ok" : "warn"); api.clearSelection(); renderKpi(); } }],
        columns: [
          { title: "照片", width: 60, render: () => `<span class="xg-thumb">${icon("image-line")}</span>` },
          { title: "隐患位置", render: r => `<b>${esc(r.place)}</b>${r._new ? " " + tag("新", "accent") : ""}<div class="muted ellipsis" style="font-size:12px;max-width:300px;">${esc(r.desc)}</div>` },
          { title: "类别", render: r => esc(r.cat) },
          { title: "等级", width: 70, render: r => tag(r.level, r.level === "重大" ? "danger" : r.level === "较大" ? "warn" : "") },
          { title: "上报人", render: r => `${esc(r.reporter)}<div class="muted" style="font-size:12px;">${esc(r.role)}</div>` },
          { title: "上报时间", render: r => `<span class="num">${esc(r.time.slice(5))}</span>` },
          { title: "责任部门", render: r => esc(r.owner || "—") },
          { title: "状态", render: r => tag(HS[r.status][0], HS[r.status][1]) + (r.overdue && r.status === "fixing" ? " " + tag("超时", "danger") : "") },
          { title: "操作", cls: "c-ops", render: r => ops([{ op: "view", text: r.status === "pending" ? "受理" : r.status === "review" ? "复查" : "查看" }]) }
        ],
        onRowClick: r => openHazard(r, refresh), onOp: (op, r) => openHazard(r, refresh)
      });
      function refresh() { t.reload(); renderKpi(); }
      listen(el, "hazard:add", p => { const it = p && (p.item || p); refresh(); if (it) el.querySelector("[data-notice]").innerHTML = `<div class="xg-notice warn">${icon("camera-lens-line")}<span class="grow">收到新的随手拍：<b>${esc(it.place)}</b> ${esc(it.desc)}（${esc(it.reporter)}）</span><button class="btn sm" data-open="${esc(it.id)}">立即受理</button></div>`; });
      listen(el, "hazard:update", refresh);
      UI.on(el, "click", "[data-open]", (e, b) => { const h = HZ.find(x => x.id === b.dataset.open); if (h) openHazard(h, refresh); });
      UI.on(el, "click", "[data-add]", () => {
        const f = [{ key: "place", label: "隐患位置", type: "input", required: true, placeholder: "例：尚技楼 3F 东侧楼梯" }, { key: "cat", label: "隐患类别", type: "select", options: HZ_CATS }, { key: "level", label: "隐患等级", type: "select", options: ["一般", "较大", "重大"] }, { key: "reporter", label: "上报人", type: "input", value: ME }, { key: "desc", label: "隐患描述", type: "textarea", full: true, required: true }, { key: "photo", label: "现场照片", type: "upload", full: true }];
        drawer({ title: "登记隐患", width: 560, body: form(f), footer: [{ text: "取消" }, { text: "提交", type: "primary", onClick: d => { const v = readForm(d.body, f); if (!v) return false; const h = fillHz({ id: STORE.seq("YH" + fmtDate(DATA.TODAY).replace(/-/g, "")), place: v.place, cat: v.cat, level: v.level, desc: v.desc, reporter: v.reporter, role: "教师", time: nowStr(), status: "pending", photos: v.photo ? 2 : 1 }); HZ.unshift(h); STORE.log(ME, "登记安全隐患", `${h.id} ${h.place}`); toast("已登记，待受理派单", "ok"); refresh(); } }] });
      });
      bindExport(el, "安全隐患台账", "上报人姓名已脱敏");
    }
  });

  /* =========================================================
     6. 班主任考核
     ========================================================= */
  const HT_ADJ = {};
  PC.page("xg/ht-eval", {
    render(el, ctx) {
      const civ = civilCompute(CIVIL.W);
      const rows = () => PC.scopeFilter(CLASSES.map(c => {
        const r = makeRng(c.name.charCodeAt(0) * 7 + c.name.charCodeAt(2) * 13 + c.size);
        const cv = civ.find(x => x.cls === c.name);
        const pct = cv ? 1 - (cv.rank - 1) / Math.max(1, cv.of - 1) : 0.5;
        const dims = { moral: +(22 + r.int(0, 80) / 10).toFixed(1), civil: +(12 + pct * 8).toFixed(1), leave: +(8 + r.int(0, 20) / 10).toFixed(1), safe: +(12 + r.int(0, 30) / 10).toFixed(1), home: +(7 + r.int(0, 30) / 10).toFixed(1), sat: +(11 + r.int(0, 40) / 10).toFixed(1) };
        const adj = (HT_ADJ[c.name] || []).reduce((s, a) => s + a.points, 0);
        const total = +(Object.values(dims).reduce((s, x) => s + x, 0) + adj).toFixed(1);
        return { cls: c.name, dept: c.dept, cls_: c, ht: c.headTeacher, dims, adj, total, grade: total >= 90 ? "优秀" : total >= 80 ? "良好" : total >= 70 ? "合格" : "待改进", civRank: cv ? `${cv.rank}/${cv.of}` : "—" };
      }), "dept", "cls");
      const HD = [["moral", "德育量化", 30], ["civil", "文明班评比", 20], ["leave", "假条审批及时", 10], ["safe", "安全稳定", 15], ["home", "家校沟通", 10], ["sat", "学生满意度", 15]];
      el.innerHTML = `${PC.header({ title: "班主任考核", desc: `${SCHOOL.term} · 月度考核 · 文明班评比与德育量化数据自动汇入，其余维度由学生科与问卷采集`, actions: `${btnExp}<button class="btn primary" data-add>${icon("add-line")}录入加减分</button>` })}<div data-kpi></div><div class="card" data-tbl></div>`;
      const renderKpi = () => { const R = rows(); el.querySelector("[data-kpi]").innerHTML = kpis([{ label: "参评班主任", value: R.length, unit: "人", icon: "user-star-line" }, { label: "平均分", value: R.length ? (R.reduce((s, r) => s + r.total, 0) / R.length).toFixed(1) : "-", icon: "bar-chart-2-line" }, { label: "优秀", value: R.filter(r => r.grade === "优秀").length, unit: "人", icon: "award-line" }, { label: "待改进", value: R.filter(r => r.grade === "待改进").length, unit: "人", icon: "alarm-warning-line", tone: "warn" }], 4); };
      renderKpi();
      const t = table(el.querySelector("[data-tbl]"), {
        rowKey: "cls", dataFn: () => rows().sort((a, b) => b.total - a.total),
        filters: [{ key: "q", placeholder: "搜索班主任 / 班级", match: (r, v) => (r.ht + r.cls).includes(v) }, { key: "dept", label: "专业部", type: "select", options: DATA.DEPTS.map(d => d.name), width: 150 }, { key: "grade", label: "等次", type: "select", options: ["优秀", "良好", "合格", "待改进"], width: 100 }],
        columns: [{ title: "班主任", render: r => `<b>${esc(r.ht)}</b>` }, { title: "班级", render: r => esc(r.cls) }, ...HD.map(([k, n, full]) => ({ title: `${n}(${full})`, align: "right", render: r => `<span class="num">${r.dims[k]}</span>` })), { title: "加减分", align: "right", render: r => r.adj ? pts(r.adj) : `<span class="muted">0</span>` }, { title: "总分", align: "right", render: r => `<b class="num">${r.total}</b>` }, { title: "等次", render: r => tag(r.grade, r.grade === "优秀" ? "ok" : r.grade === "待改进" ? "warn" : r.grade === "良好" ? "brand" : "") }],
        onRowClick: r => drawer({ title: `班主任考核 · ${r.ht}（${r.cls}）`, width: 760, body: `${desc([["班主任", esc(r.ht)], ["班级", esc(r.cls)], ["文明班名次", r.civRank], ["总分 / 等次", `${r.total} · ${r.grade}`]])}<div class="xg-sec">维度得分</div>${chart.hbar({ items: HD.map(([k, n, full]) => ({ label: `${n}（满分 ${full}）`, value: r.dims[k] / full * 100, display: r.dims[k] })), max: 100 })}<div class="xg-sec">加减分记录</div>${(HT_ADJ[r.cls] || []).length ? timeline(HT_ADJ[r.cls].map(a => ({ time: a.time, text: `${esc(a.item)} ${pts(a.points)}：${esc(a.note)}` }))) : `<div class="muted" style="font-size:13px;">暂无</div>`}`, footer: [{ text: "关闭" }, { text: "查看文明班明细", type: "primary", onClick: () => { const cv = civ.find(x => x.cls === r.cls); if (cv) setTimeout(() => openCivil(cv), 260); } }] })
      });
      UI.on(el, "click", "[data-add]", () => {
        const f = [{ key: "cls", label: "班主任（班级）", type: "select", required: true, placeholder: "请选择", options: PC.scopeFilter(CLASSES).map(c => ({ value: c.name, label: `${c.headTeacher} · ${c.name}` })) }, { key: "item", label: "项目", type: "select", options: ["主题班会示范课", "安全事故处置不及时", "家长会组织", "学生获奖指导", "材料迟交"] }, { key: "points", label: "分值", type: "number", required: true, hint: "加分填正数，减分填负数" }, { key: "note", label: "说明", type: "textarea", full: true, required: true }];
        drawer({ title: "录入班主任考核加减分", width: 560, body: form(f), footer: [{ text: "取消" }, { text: "保存", type: "primary", onClick: d => { const v = readForm(d.body, f); if (!v) return false; (HT_ADJ[v.cls] = HT_ADJ[v.cls] || []).push({ time: nowStr(), item: v.item, points: +v.points, note: v.note }); STORE.log(ME, "录入班主任考核加减分", `${htOf(v.cls)} ${v.item} ${v.points}`); toast("已保存，考核总分已更新", "ok"); t.reload(); renderKpi(); } }] });
      });
      bindExport(el, "班主任考核结果", "仅内部使用");
    }
  });

  // 供一人一档等模块读取
  window.XG = {
    leaveState, openLeave, openMoral, openMoralForm, civilCompute: () => civilCompute(CIVIL.W), DIM_NAME, dimOf,
    psy: { auth: PSY_AUTH, authorize: psyAuthorize, focusOf: no => PSY.focus.find(f => f.no === no && f.status !== "已结案") || PSY.focus.find(f => f.no === no), caseOf, LVL },
    hazards: HZ
  };
})();
