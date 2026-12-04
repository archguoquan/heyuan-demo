/* =========================================================
   PC · 收费管理（扩展模块）：收费项目 / 批次导入 / 缴费明细 / 对账催缴
   口径：应缴人数以 DATA.SCHOOL.students / boarders 为准；资金经学校自有商户直达学校账户
   ========================================================= */
(function () {
  "use strict";
  const { icon, esc, tag, kpis, card, table, ops, drawer, modal, desc, timeline, steps, form, readForm, toast, chart, tabs } = UI;
  const { SCHOOL, DEPTS, fmt, PERSONS, makeRng, fmtDate, daysAgo, pad, STUDENTS, CLASSES } = DATA;
  const OP = "财务室 · 李*梅";
  const EXT = UI.ext();
  const yuan = n => "¥" + Number(n).toLocaleString("zh-CN", { minimumFractionDigits: 0, maximumFractionDigits: 2 });
  const wan = n => (n / 10000).toFixed(n >= 1e6 ? 1 : 2) + " 万";

  UI.style("fee", `
    .page-root .grid.g5 { grid-template-columns: repeat(5, minmax(0, 1fr)); }
    .fe-upload { border: 1px dashed var(--line); border-radius: 4px; padding: 26px; text-align: center; color: var(--fg-3); cursor: pointer; background: var(--surface-2); }
    .fe-upload:hover { border-color: var(--brand-400); color: var(--brand); }
    .fe-upload .ico { font-size: 30px; display: block; margin: 0 auto 6px; }
    .fe-upload.done { border-style: solid; border-color: var(--brand-200); background: var(--brand-50); color: var(--brand); }
    .fe-wiz-ft { display: flex; justify-content: flex-end; gap: 8px; border-top: 1px solid var(--line-2); padding-top: 14px; margin-top: 18px; }
    .fe-check { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 10px; }
    .fe-check > div { border: 1px solid var(--line-2); border-radius: 4px; padding: 10px 12px; }
    .fe-check b { display: block; font-family: var(--font-num); font-size: 20px; margin-top: 2px; }
    .fe-tpl { font-size: 12px; color: var(--fg-3); margin-top: 8px; }
  `);

  // ---------- 收费项目 ----------
  const ITEMS = [
    ["FY01", "学费", "政策免收", 0, "元/学期", "全日制中职在校生", "《关于中等职业教育免学费政策的通知》", "每学期", "—"],
    ["FY02", "住宿费", "行政事业性收费", 500, "元/学期", "住校生", "河源市发改局住宿费收费标准批复", "每学期", "财政非税（校方代收）"],
    ["FY03", "教材费", "代收代管", 380, "元/学期", "全体在校生", "据实结算，学期末多退少补", "每学期", "学校自有商户"],
    ["FY04", "作业本费", "代收代管", 60, "元/学期", "全体在校生", "据实结算", "每学期", "学校自有商户"],
    ["FY05", "校服费", "代收代管（自愿）", 420, "元/套", "新生", "家长委员会议价确认", "一次性", "学校自有商户"],
    ["FY06", "学生意外伤害保险", "代收代管（自愿）", 80, "元/学年", "自愿参保学生", "保险公司统一承保", "每学年", "学校自有商户"],
    ["FY07", "新生体检费", "代收代管", 45, "元/人", "新生", "定点医院体检协议", "一次性", "学校自有商户"],
    ["FY08", "1+X 证书考核费", "代收代管", 360, "元/次", "报考学生", "评价组织收费标准（按证书）", "按次", "学校自有商户"],
    ["FY09", "职业技能等级认定费", "代收代管", 150, "元/次", "报考学生", "人社部门备案收费标准", "按次", "学校自有商户"],
    ["FY10", "实训耗材费", "代收代管", 300, "元/学期", "烹饪、服装、钣喷等专业", "据实结算", "每学期", "学校自有商户"],
    ["FY11", "军训服装及用品", "代收代管", 120, "元/套", "新生", "据实结算", "一次性", "学校自有商户"],
    ["FY12", "一卡通补卡费", "服务性收费", 20, "元/张", "补卡学生", "工本费", "按次", "学校自有商户"],
    ["FY13", "补考重修费", "行政事业性收费", 30, "元/科", "补考重修学生", "学校收费公示", "按次", "财政非税（校方代收）"]
  ].map(([code, name, type, std, unit, scope, basis, cycle, merchant]) => ({ code, name, type, std, unit, scope, basis, cycle, merchant, enabled: true, logs: [] }));

  // ---------- 批次 ----------
  const newStudents = CLASSES.filter(c => c.grade === "2026级").reduce((s, c) => s + c.size, 0);
  const BATCHES = [
    { id: "PC202609A", name: "2026 秋季学期住宿费", item: "FY02", month: "2026-09", cover: SCHOOL.boarders, std: 500, rate: 98.9, deadline: "2026-09-30", remind: "已推送", reminds: 3 },
    { id: "PC202609B", name: "2026 秋季学期教材及作业本费", item: "FY03", month: "2026-09", cover: SCHOOL.students, std: 440, rate: 97.6, deadline: "2026-09-30", remind: "已推送", reminds: 2 },
    { id: "PC202609C", name: "2026 级新生校服及体检费", item: "FY05", month: "2026-09", cover: newStudents, std: 465, rate: 99.3, deadline: "2026-09-15", remind: "已推送", reminds: 1 },
    { id: "PC202610A", name: "2026–2027 学年学生意外伤害保险", item: "FY06", month: "2026-10", cover: 4960, std: 80, rate: 95.2, deadline: "2026-10-31", remind: "已推送", reminds: 2 },
    { id: "PC202612A", name: "2026 年 12 月 1+X 证书考核费", item: "FY08", month: "2026-12", cover: 486, std: 360, rate: 61.3, deadline: "2026-12-15", remind: "已推送", reminds: 1 }
  ];
  [["PC202603A", "2026 春季学期住宿费", "FY02", "2026-03", SCHOOL.boarders - 46, 500, 99.6], ["PC202603B", "2026 春季学期教材及作业本费", "FY03", "2026-03", SCHOOL.students - 120, 440, 99.4], ["PC202603C", "2026 春季学期实训耗材费", "FY10", "2026-03", 868, 300, 99.8], ["PC202604A", "2026 年 4 月补考重修费", "FY13", "2026-04", 312, 30, 100], ["PC202605A", "2026 年 5 月 1+X 证书考核费", "FY08", "2026-05", 734, 360, 99.9], ["PC202606A", "2026 年 6 月职业技能等级认定费", "FY09", "2026-06", 1126, 150, 99.7], ["PC202606B", "2026 届毕业生一卡通补卡及清算", "FY12", "2026-06", 58, 20, 100]]
    .forEach(([id, name, item, month, cover, std, rate]) => BATCHES.push({ id, name, item, month, cover, std, rate, deadline: month + "-28", remind: "已推送", reminds: 2, archived: true }));
  const TERM = b => b.month >= "2026-09";
  BATCHES.forEach(b => { b.due = b.cover * b.std; b.paidN = Math.round(b.cover * b.rate / 100); b.paid = b.paidN * b.std; b.createdAt = b.month + "-0" + (b.month.endsWith("12") ? 1 : 3) + " 10:20"; b.by = OP; });
  const itemOf = code => ITEMS.find(i => i.code === code) || {};

  // ---------- 缴费明细（学生样本） ----------
  const orr = makeRng(7070);
  const ORDERS = [];
  STUDENTS.forEach((s, i) => {
    const list = [BATCHES[1]].concat(s.dorm !== "走读" ? [BATCHES[0]] : []).concat(orr.chance(0.85) ? [BATCHES[3]] : []).concat(i % 4 === 0 ? [BATCHES[4]] : []);
    list.forEach(b => {
      const paid = orr.next() * 100 < b.rate || (s.no === PERSONS.student.no);
      const d = b.id === "PC202612A" ? orr.int(0, 3) : orr.int(62, 90);
      ORDERS.push({ id: `${paid ? "WX" : "DD"}${fmtDate(daysAgo(d)).replace(/-/g, "")}${String(orr.int(100000, 999999))}`, batch: b.id, batchName: b.name, item: itemOf(b.item).name, no: s.no, name: s.name, cls: s.cls, dept: s.dept, amount: b.std, status: paid ? "已缴" : "未缴", channel: paid ? orr.weighted([["微信小程序", 86], ["现场POS", 9], ["银行转账", 5]]) : "", payAt: paid ? fmtDate(daysAgo(d, orr.int(8, 22), orr.int(0, 59)), true) : "", payer: paid ? orr.weighted([["家长", 74], ["学生本人", 26]]) : "", recon: paid ? (d < 1 ? "待对账" : "已对账") : "", reminds: paid ? 0 : b.reminds });
    });
  });
  const pickOne = ORDERS.find(o => o.status === "已缴" && o.batch === "PC202609B"); if (pickOne) pickOne.status = "已退费", pickOne.refund = "转学退费（教材未领取）";
  ORDERS.sort((a, b) => (b.payAt || "0").localeCompare(a.payAt || "0"));
  const scoped = rows => PC.scopeFilter(rows);
  const OST = { "已缴": "ok", "未缴": "accent", "已退费": "" };
  let tick = 0; const nowStr = () => `${fmtDate(DATA.TODAY)} 16:${pad(30 + (tick++ % 29))}`;

  // ---------- 收费项目页 ----------
  PC.page("fee/items", {
    render(el) {
      el.innerHTML = `
        ${PC.header({ title: "收费项目", tags: EXT, desc: "收费项目与标准统一维护，按文件依据公示；代收代管项目资金经学校自有商户直达学校账户", actions: `<button class="btn" data-pub>${icon("megaphone-line")}收费公示</button><button class="btn primary" data-add>${icon("add-line")}新增项目</button>` })}
        ${kpis([
          { label: "收费项目", value: ITEMS.length, unit: "项", icon: "price-tag-3-line", foot: `启用 ${ITEMS.filter(i => i.enabled).length} 项` },
          { label: "行政事业性收费", value: ITEMS.filter(i => i.type.startsWith("行政")).length, unit: "项", icon: "government-line" },
          { label: "代收代管", value: ITEMS.filter(i => i.type.startsWith("代收")).length, unit: "项", icon: "wallet-3-line", foot: "含自愿项目 2 项" },
          { label: "政策免收", value: ITEMS.filter(i => i.type === "政策免收").length, unit: "项", icon: "shield-check-line", foot: "全日制中职免学费" }
        ], 4)}
        <div class="card" data-tbl></div>`;
      const t = table(el.querySelector("[data-tbl]"), {
        rowKey: "code", pageSize: 10, data: ITEMS,
        filters: [
          { key: "q", placeholder: "项目名称", width: 150, match: (r, v) => r.name.includes(v) },
          { key: "type", label: "性质", type: "select", options: [...new Set(ITEMS.map(i => i.type))], width: 150 },
          { key: "cycle", label: "周期", type: "select", options: ["每学期", "每学年", "一次性", "按次"], width: 100 }
        ],
        columns: [
          { title: "编码", width: 64, render: r => `<span class="num">${r.code}</span>` },
          { title: "项目名称", render: r => esc(r.name) },
          { title: "性质", render: r => tag(r.type, r.type === "政策免收" ? "ok" : r.type.startsWith("行政") ? "brand" : "") },
          { title: "收费标准", align: "right", render: r => r.std ? `<span class="num">${r.std}</span> <span class="muted">${r.unit}</span>` : `<span class="muted">免收</span>` },
          { title: "适用范围", render: r => esc(r.scope) },
          { title: "周期", render: r => r.cycle },
          { title: "收款账户", render: r => `<span class="muted">${esc(r.merchant)}</span>` },
          { title: "启用", render: r => `<button class="switch ${r.enabled ? "on" : ""}" data-op="toggle"></button>` },
          { title: "操作", cls: "c-ops", render: () => ops([{ op: "edit", text: "编辑" }]) }
        ],
        onRowClick: r => openItem(r, () => t.reload()),
        onOp: (op, r) => { if (op === "toggle") { r.enabled = !r.enabled; r.logs.push({ time: nowStr(), text: `${OP} ${r.enabled ? "启用" : "停用"}项目` }); STORE.log(OP, r.enabled ? "启用收费项目" : "停用收费项目", `${r.code} ${r.name}`); toast(`${r.name} 已${r.enabled ? "启用" : "停用"}`, "ok"); t.reload(); } else editItem(r, () => t.reload()); }
      });
      UI.on(el, "click", "[data-add]", () => editItem(null, () => t.reload()));
      UI.on(el, "click", "[data-pub]", () => { STORE.log(OP, "发布收费公示", `${ITEMS.filter(i => i.enabled).length} 项`); toast("收费公示已推送至门户网站与家长小程序", "ok"); });
    }
  });
  const itemFields = [
    { key: "name", label: "项目名称", type: "input", required: true },
    { key: "type", label: "收费性质", type: "select", required: true, options: ["行政事业性收费", "代收代管", "代收代管（自愿）", "服务性收费", "政策免收"] },
    { key: "std", label: "收费标准（元）", type: "number", required: true },
    { key: "unit", label: "计费单位", type: "select", options: ["元/学期", "元/学年", "元/人", "元/套", "元/次", "元/科", "元/张"] },
    { key: "cycle", label: "收费周期", type: "select", options: ["每学期", "每学年", "一次性", "按次"] },
    { key: "merchant", label: "收款账户", type: "select", options: ["学校自有商户", "财政非税（校方代收）", "—"] },
    { key: "scope", label: "适用范围", type: "input", required: true, full: true },
    { key: "basis", label: "收费依据", type: "textarea", required: true, full: true, placeholder: "文件名称及文号" }
  ];
  function editItem(r, done) {
    drawer({ title: r ? `编辑收费项目 · ${r.code}` : "新增收费项目", width: 760, body: form(itemFields, r || { unit: "元/学期", cycle: "每学期", merchant: "学校自有商户" }), footer: [{ text: "取消" }, { text: "保存", type: "primary", onClick: d => {
      const v = readForm(d.body, itemFields); if (!v) return false; v.std = +v.std;
      if (r) { const old = r.std; Object.assign(r, v); r.logs.push({ time: nowStr(), text: `${OP} 修改项目${old !== v.std ? `，标准 ${old} → ${v.std}` : ""}` }); STORE.log(OP, "修改收费项目", `${r.code} ${r.name}`); }
      else { const code = "FY" + String(ITEMS.length + 1).padStart(2, "0"); ITEMS.push({ code, ...v, enabled: true, logs: [{ time: nowStr(), text: `${OP} 新增项目` }] }); STORE.log(OP, "新增收费项目", `${code} ${v.name}`); }
      toast("已保存，需重新发布收费公示", "ok"); done();
    } }] });
  }
  function openItem(r, done) {
    const bs = BATCHES.filter(b => b.item === r.code);
    drawer({ title: `收费项目 · ${r.name}`, width: 760, footer: [{ text: "关闭" }, { text: "编辑", type: "primary", onClick: () => editItem(r, done) }], body: el => {
      el.innerHTML = `${desc([["编码", r.code], ["项目名称", esc(r.name)], ["收费性质", esc(r.type)], ["收费标准", r.std ? `${r.std} ${r.unit}` : "免收"], ["收费周期", r.cycle], ["收款账户", esc(r.merchant)], ["适用范围", esc(r.scope), true], ["收费依据", esc(r.basis), true]])}<div class="mt12" data-t></div>`;
      tabs(el.querySelector("[data-t]"), [
        { key: "b", label: `关联批次（${bs.length}）`, render: b => (b.innerHTML = bs.length ? `<table class="tbl mt8"><thead><tr><th>批次</th><th>月份</th><th>覆盖人数</th><th>应收</th><th>缴费率</th></tr></thead><tbody>${bs.map(x => `<tr><td>${esc(x.name)}</td><td class="num">${x.month}</td><td class="num">${fmt(x.cover)}</td><td class="num">${yuan(x.due)}</td><td class="num">${x.rate}%</td></tr>`).join("")}</tbody></table>` : UI.empty("暂无关联批次")) },
        { key: "l", label: "变更记录", render: b => (b.innerHTML = `<div class="mt12">${timeline(r.logs.slice().reverse().concat([{ time: "2026-08-20 09:00", text: "2026–2027 学年收费标准经校务会审定并公示" }]))}</div>`) }
      ]);
    } });
  }

  // ---------- 批次导入 ----------
  PC.page("fee/batch", {
    render(el) {
      el.innerHTML = `
        ${PC.header({ title: "批次导入", tags: EXT, desc: "财务按月导入待缴名单：系统按学号匹配学籍与家长绑定关系，校验后推送缴费提醒，家长在小程序直接缴费", actions: `<button class="btn" data-tpl>${icon("file-excel-2-line")}下载导入模板</button><button class="btn primary" data-imp>${icon("upload-2-line")}导入缴费名单</button>` })}
        <div data-kpi></div>
        <div class="card" data-tbl></div>`;
      const renderKpi = () => { const TB = BATCHES.filter(TERM); const due = TB.reduce((s, b) => s + b.due, 0), paid = TB.reduce((s, b) => s + b.paid, 0); el.querySelector("[data-kpi]").innerHTML = kpis([
        { label: "本学期批次", value: TB.length, unit: "批", icon: "stack-line", foot: `累计 ${BATCHES.length} 批（含已归档）` },
        { label: "应收总额", value: wan(due), icon: "bill-line" },
        { label: "实收总额", value: wan(paid), icon: "money-cny-circle-line", foot: "经学校自有商户直达学校账户" },
        { label: "综合缴费率", value: DATA.pct(paid, due), unit: "%", icon: "pie-chart-2-line" },
        { label: "进行中批次", value: TB.filter(b => b.rate < 90).length, unit: "批", icon: "timer-line", tone: "warn" }
      ], 5); };
      renderKpi();
      const t = table(el.querySelector("[data-tbl]"), {
        rowKey: "id", pageSize: 10, data: BATCHES,
        filters: [{ key: "q", placeholder: "批次名称", width: 180, match: (r, v) => r.name.includes(v) }, { key: "month", label: "月份", type: "select", options: [...new Set(BATCHES.map(b => b.month))], width: 110 }, { key: "term", label: "学期", type: "select", options: [{ value: "1", label: "2026–2027 学年第一学期" }, { value: "0", label: "2025–2026 学年第二学期" }], width: 200, match: (r, v) => (v === "1") === TERM(r) }],
        columns: [
          { title: "批次号", render: r => `<span class="num">${r.id}</span>` },
          { title: "批次名称", render: r => esc(r.name) },
          { title: "月份", render: r => `<span class="num">${r.month}</span>` },
          { title: "覆盖人数", align: "right", render: r => `<span class="num">${fmt(r.cover)}</span>` },
          { title: "应收", align: "right", render: r => `<span class="num">${yuan(r.due)}</span>` },
          { title: "实收", align: "right", render: r => `<span class="num">${yuan(r.paid)}</span>` },
          { title: "缴费进度", width: 160, render: r => UI.progress(r.rate, r.rate >= 95 ? "ok" : r.rate < 80 ? "warn" : "") },
          { title: "截止", render: r => `<span class="num">${r.deadline}</span>` },
          { title: "状态", render: r => r.archived ? tag("已归档", "") : tag(`${r.remind} ${r.reminds} 次`, r.remind === "已推送" ? "brand" : "accent") },
          { title: "操作", cls: "c-ops", render: r => ops([r.archived ? null : { op: "remind", text: "催缴" }, { op: "view", text: "详情" }]) }
        ],
        onRowClick: r => openBatch(r, () => { t.reload(); renderKpi(); }),
        onOp: (op, r) => op === "remind" ? remindBatch(r, () => { t.reload(); renderKpi(); }) : openBatch(r, () => { t.reload(); renderKpi(); })
      });
      UI.on(el, "click", "[data-tpl]", () => { STORE.log(OP, "下载导入模板", "缴费名单模板"); toast("已下载《缴费名单导入模板.xlsx》", "ok"); });
      UI.on(el, "click", "[data-imp]", () => wizard(() => { t.reload(); renderKpi(); }));
    }
  });
  function remindBatch(b, done) {
    const un = b.cover - b.paidN;
    UI.confirm(`将向「${esc(b.name)}」未缴的 <b class="num">${fmt(un)}</b> 名学生及家长推送缴费提醒（小程序订阅消息 + 短信），并同步班主任。`, () => { b.reminds++; b.remind = "已推送"; ORDERS.filter(o => o.batch === b.id && o.status === "未缴").forEach(o => o.reminds++); STORE.log(OP, "批次催缴", `${b.id} ${un} 人`); toast(`已推送 ${fmt(un)} 条缴费提醒`, "ok"); done(); }, { okText: "推送提醒" });
  }
  function openBatch(b, done) {
    const r = makeRng(b.id.charCodeAt(7) * 13 + b.cover);
    const byDept = DEPTS.map(d => ({ label: d.short, value: Math.min(100, +(b.rate + (r.next() - 0.5) * 6).toFixed(1)) }));
    const os = ORDERS.filter(o => o.batch === b.id);
    drawer({ title: `缴费批次 · ${esc(b.name)}`, width: 760, footer: [{ text: "关闭" }, { text: "导出未缴名单", onClick: () => { STORE.log(OP, "导出未缴名单", b.id, "成功", "姓名已脱敏"); toast("已导出未缴名单", "ok"); return false; } }, { text: "推送催缴", type: "primary", onClick: () => remindBatch(b, done) }], body: el => {
      el.innerHTML = `${steps([{ label: "导入名单", meta: b.createdAt.slice(5), state: "done" }, { label: "校验匹配", meta: "通过", state: "done" }, { label: "推送提醒", meta: `${b.reminds} 次`, state: "done" }, { label: "缴费中", meta: b.rate + "%", state: b.rate >= 99 ? "done" : "cur" }, { label: "对账归档", state: b.rate >= 99 ? "cur" : "" }])}
        <div class="mt16">${desc([["批次号", b.id], ["收费项目", esc(itemOf(b.item).name)], ["覆盖人数", fmt(b.cover)], ["收费标准", b.std + " 元/人"], ["应收", yuan(b.due)], ["实收", yuan(b.paid)], ["已缴 / 未缴", `${fmt(b.paidN)} / ${fmt(b.cover - b.paidN)}`], ["截止日期", b.deadline], ["导入人", esc(b.by)], ["导入时间", b.createdAt]])}</div><div class="mt12" data-t></div>`;
      tabs(el.querySelector("[data-t]"), [
        { key: "d", label: "专业部缴费率", render: x => (x.innerHTML = `<div class="mt12">${chart.hbar({ items: byDept, unit: "%", max: 100 })}</div>`) },
        { key: "o", label: `样本明细（${os.length}）`, render: x => (x.innerHTML = `<table class="tbl mt8"><thead><tr><th>学生</th><th>班级</th><th>金额</th><th>状态</th><th>缴费时间</th></tr></thead><tbody>${os.slice(0, 10).map(o => `<tr><td>${esc(o.name)}</td><td>${esc(o.cls)}</td><td class="num">${o.amount}</td><td>${tag(o.status, OST[o.status])}</td><td class="num">${o.payAt ? o.payAt.slice(5) : "—"}</td></tr>`).join("")}</tbody></table>`) },
        { key: "l", label: "操作日志", render: x => (x.innerHTML = `<div class="mt12">${timeline([{ time: b.createdAt, text: `${esc(b.by)} 导入名单 ${fmt(b.cover)} 行，校验通过` }, { time: b.createdAt.replace("10:20", "10:32"), text: "推送缴费提醒（小程序订阅消息 + 短信）" }].concat((b.logs || [])).reverse())}</div>`) }
      ]);
    } });
  }
  // 导入向导：上传 → 校验 → 确认 → 推送提醒
  function wizard(done) {
    const st = { step: 0, item: "FY08", name: "2026 年 12 月职业技能等级认定费", deadline: "2026-12-20", file: "", rows: 0, errs: [], drop: true, ch: ["小程序订阅消息", "短信"] };
    const pool = STUDENTS.slice(2, 40);
    const d = drawer({ title: "导入缴费名单", width: 760, body: el => render(el) });
    function render(el) {
      const S = ["上传名单", "数据校验", "确认批次", "推送提醒"].map((l, i) => ({ label: l, state: i < st.step ? "done" : i === st.step ? "cur" : "" }));
      let body = "";
      if (st.step === 0) body = `${form([{ key: "item", label: "收费项目", type: "select", required: true, options: ITEMS.filter(i => i.enabled && i.std).map(i => ({ value: i.code, label: `${i.name}（${i.std} ${i.unit}）` })) }, { key: "deadline", label: "缴费截止", type: "date", required: true }, { key: "name", label: "批次名称", type: "input", required: true, full: true }], st)}
        <div class="mt16 fe-upload ${st.file ? "done" : ""}" data-up>${icon(st.file ? "file-excel-2-line" : "upload-2-line")}${st.file ? `${esc(st.file)} · ${st.rows} 行` : "点击选择 Excel 文件（.xlsx，单次不超过 10,000 行）"}</div>
        <div class="fe-tpl">模板字段：学号、姓名、班级、收费项目编码、金额、减免说明（选填）。系统按学号匹配学籍库与家长绑定关系。</div>`;
      if (st.step === 1) { const ok = st.rows - st.errs.length; body = `<div class="fe-check"><div><span class="muted">名单行数</span><b>${st.rows}</b></div><div><span class="muted">校验通过</span><b style="color:var(--ok)">${ok}</b></div><div><span class="muted">异常行</span><b style="color:var(--danger)">${st.errs.length}</b></div><div><span class="muted">已绑定家长</span><b>${Math.round(ok * 0.94)}</b></div></div>
        <div class="card mt12"><div class="card-hd"><h3>异常明细</h3><div class="row"><button class="btn sm" data-dl>${icon("download-2-line")}下载异常明细</button></div></div><div class="card-bd flush"><table class="tbl"><thead><tr><th>行号</th><th>学号</th><th>姓名</th><th>问题</th></tr></thead><tbody>${st.errs.map(e => `<tr><td class="num">${e.row}</td><td class="num">${e.no}</td><td>${esc(e.name)}</td><td>${tag(e.type, "danger")} <span class="muted">${esc(e.msg)}</span></td></tr>`).join("")}</tbody></table></div></div>
        <label class="chk mt12"><input type="checkbox" data-drop ${st.drop ? "checked" : ""}>剔除异常行，其余 ${ok} 行继续导入（异常行修正后可追加导入）</label>`; }
      if (st.step === 2) { const ok = st.rows - (st.drop ? st.errs.length : 0); const it = itemOf(st.item); body = desc([["批次名称", esc(st.name)], ["收费项目", `${esc(it.name)}（${esc(it.type)}）`], ["导入人数", ok], ["收费标准", `${it.std} ${it.unit}`], ["应收总额", yuan(ok * it.std)], ["缴费截止", st.deadline], ["收款账户", esc(it.merchant)], ["缴费入口", "家长 / 学生小程序“缴费”"], ["收费依据", esc(it.basis), true]]) + `<div class="mt12 muted" style="font-size:12px;">${icon("information-line")} 确认后生成缴费订单；资金经学校自有商户直达学校账户，T+1 自动生成对账单。</div>`; }
      if (st.step === 3) body = st.pushed ? `<div class="empty" style="padding:30px 0;">${icon("checkbox-circle-line")}<div>批次已生成，已推送 ${st.pushed} 条缴费提醒</div></div>` : `<div class="col" style="gap:10px;"><div>选择提醒渠道：</div><div class="row gap16">${["小程序订阅消息", "短信", "同步班主任"].map(c => `<label class="chk"><input type="checkbox" data-ch value="${c}" ${st.ch.includes(c) ? "checked" : ""}>${c}</label>`).join("")}</div>${form([{ key: "msg", label: "提醒内容", type: "textarea", full: true, value: `【河源理工学校】您的孩子有一笔「${itemOf(st.item).name}」待缴，金额 ${itemOf(st.item).std} 元，请于 ${st.deadline} 前在小程序“缴费”中完成支付。` }])}</div>`;
      const btns = st.step === 3 && st.pushed ? `<button class="btn primary" data-close>完成</button>` : `${st.step > 0 && !st.pushed ? `<button class="btn" data-prev>上一步</button>` : `<button class="btn" data-close>取消</button>`}<button class="btn primary" data-next>${["开始校验", "下一步", "确认生成批次", "推送提醒"][st.step]}</button>`;
      el.innerHTML = `${steps(S)}<div class="mt16">${body}</div><div class="fe-wiz-ft">${btns}</div>`;
    }
    const el = d.body;
    el.addEventListener("change", e => { if (e.target.matches("[data-drop]")) { st.drop = e.target.checked; render(el); } });
    el.addEventListener("click", e => {
      if (e.target.closest("[data-up]")) { st.file = "2026年12月职业技能等级认定名单.xlsx"; st.rows = 212; render(el); return; }
      if (e.target.closest("[data-dl]")) { toast("已下载异常明细", "ok"); return; }
      if (e.target.closest("[data-close]")) { d.close(); return; }
      if (e.target.closest("[data-prev]")) { st.step--; render(el); return; }
      if (!e.target.closest("[data-next]")) return;
      if (st.step === 0) {
        const f = [{ key: "item", label: "收费项目", type: "select", required: true }, { key: "deadline", label: "缴费截止", type: "date", required: true }, { key: "name", label: "批次名称", type: "input", required: true }];
        const v = readForm(el, f); if (!v) return;
        if (!st.file) { toast("请先选择 Excel 文件", "warn"); return; }
        Object.assign(st, v);
        st.errs = [{ type: "学号不存在", msg: "学籍库中无此学号" }, { type: "金额异常", msg: "与收费标准不符" }, { type: "重复记录", msg: "与第 37 行重复" }, { type: "学籍状态", msg: "学生已休学" }, { type: "学号不存在", msg: "疑似录入错位" }, { type: "金额异常", msg: "金额为空" }].map((x, i) => ({ ...x, row: [12, 37, 58, 101, 146, 190][i], no: pool[i * 5].no.slice(0, 8) + (i % 2 ? "XX" : String(i) + "9"), name: pool[i * 5].name }));
      }
      if (st.step === 2) {
        const it = itemOf(st.item); const n = st.rows - (st.drop ? st.errs.length : 0);
        const b = { id: "PC202612" + String.fromCharCode(66 + BATCHES.filter(x => x.month === "2026-12").length - 1), name: st.name, item: st.item, month: "2026-12", cover: n, std: it.std, rate: 0, deadline: st.deadline, remind: "待推送", reminds: 0, due: n * it.std, paidN: 0, paid: 0, createdAt: nowStr(), by: OP, logs: [] };
        BATCHES.unshift(b); st.batch = b;
        STORE.log(OP, "导入缴费名单", `${b.id} ${b.name} ${n} 行（剔除异常 ${st.drop ? st.errs.length : 0} 行）`);
        done();
      }
      if (st.step === 3) {
        st.ch = Array.from(el.querySelectorAll("[data-ch]:checked")).map(i => i.value);
        if (!st.ch.length) { toast("请至少选择一个提醒渠道", "warn"); return; }
        const b = st.batch; b.remind = "已推送"; b.reminds = 1; b.logs.push({ time: nowStr(), text: `推送缴费提醒（${st.ch.join(" + ")}）` });
        st.pushed = b.cover * (st.ch.includes("短信") ? 2 : 1);
        STORE.log(OP, "推送缴费提醒", `${b.id} ${st.ch.join("+")}`);
        toast(`已推送缴费提醒 ${st.pushed} 条`, "ok"); done(); render(el); return;
      }
      st.step++; render(el);
    });
  }

  // ---------- 缴费明细 ----------
  PC.page("fee/detail", {
    render(el, ctx) {
      const rows = () => scoped(ORDERS);
      el.innerHTML = `
        ${PC.header({ title: "缴费明细", tags: EXT, desc: `按订单查询缴费记录，支持退费登记。当前视角：${ctx.scope.label}（列表为学生样本订单）`, actions: `<button class="btn" data-exp>${icon("download-2-line")}导出</button>` })}
        <div data-kpi></div><div class="card" data-tbl></div>`;
      const renderKpi = () => { const n = PC.scopeNum; const paidN = Math.round(SCHOOL.students * 0.968); el.querySelector("[data-kpi]").innerHTML = kpis([
        { label: "应缴人数", value: fmt(n(SCHOOL.students)), unit: "人", icon: "team-line", foot: "教材及作业本费批次" },
        { label: "已缴人数", value: fmt(n(paidN)), unit: "人", icon: "checkbox-circle-line" },
        { label: "缴费率", value: DATA.pct(paidN, SCHOOL.students), unit: "%", icon: "pie-chart-2-line" },
        { label: "今日入账", value: yuan(rows().filter(o => o.payAt && o.payAt.startsWith(fmtDate(DATA.TODAY))).reduce((s, o) => s + o.amount, 0) * (ctx.scope.level === "school" ? 22 : 1)), icon: "money-cny-circle-line", foot: "学校自有商户实时到账" }
      ], 4); };
      renderKpi();
      const t = table(el.querySelector("[data-tbl]"), {
        rowKey: "id", pageSize: 10, dataFn: rows, selectable: true,
        filters: [
          { key: "q", placeholder: "订单号 / 学号 / 姓名", width: 180, match: (r, v) => (r.id + r.no + r.name).includes(v) },
          { key: "batch", label: "批次", type: "select", options: BATCHES.map(b => ({ value: b.id, label: b.name })), width: 200 },
          { key: "status", label: "状态", type: "select", options: Object.keys(OST), width: 90 },
          { key: "channel", label: "渠道", type: "select", options: ["微信小程序", "现场POS", "银行转账"], width: 110 }
        ],
        batchActions: [{ text: "催缴所选未缴", icon: "notification-3-line", onClick: (rs, api) => { const u = rs.filter(o => o.status === "未缴"); u.forEach(o => o.reminds++); STORE.log(OP, "催缴未缴订单", `${u.length} 条`); toast(u.length ? `已向 ${u.length} 名学生及家长推送提醒` : "所选订单均已缴费", u.length ? "ok" : "info"); api.clearSelection(); } }],
        columns: [
          { title: "订单号", render: r => `<span class="num">${r.id}</span>` },
          { title: "缴费项目", render: r => `<div class="ellipsis" style="max-width:200px;">${esc(r.batchName)}</div>` },
          { title: "学生", render: r => `${esc(r.name)} <span class="muted">${r.no}</span>` },
          { title: "班级", render: r => esc(r.cls) },
          { title: "金额", align: "right", render: r => `<span class="num">${r.amount.toFixed(2)}</span>` },
          { title: "渠道", render: r => r.channel ? `<span class="muted">${r.channel}</span>` : "—" },
          { title: "缴费时间", render: r => r.payAt ? `<span class="num">${r.payAt.slice(5)}</span>` : "—" },
          { title: "状态", render: r => tag(r.status, OST[r.status]) },
          { title: "对账", render: r => r.recon ? tag(r.recon, r.recon === "已对账" ? "" : "warn") : "—" },
          { title: "操作", cls: "c-ops", render: r => ops([r.status === "未缴" ? { op: "remind", text: "催缴" } : null, { op: "view", text: "详情" }]) }
        ],
        onRowClick: r => openOrder(r, () => t.reload()),
        onOp: (op, r) => { if (op === "remind") { r.reminds++; STORE.log(OP, "单笔催缴", `${r.id} ${r.name}`); toast(`已提醒 ${r.name} 及家长`, "ok"); t.reload(); } else openOrder(r, () => t.reload()); }
      });
      UI.on(el, "click", "[data-exp]", () => { STORE.log(OP, "导出缴费明细", "缴费明细", "成功", "姓名已脱敏"); toast("已导出《缴费明细.xlsx》", "ok"); });
    }
  });
  function openOrder(o, done) {
    const footer = o.status === "已缴" ? [{ text: "关闭" }, { text: "打印电子票据", onClick: () => { STORE.log(OP, "打印电子票据", o.id); toast("已生成电子票据 PDF", "ok"); return false; } }, { text: "退费登记", type: "danger", onClick: () => refund(o, done) }] : o.status === "未缴" ? [{ text: "关闭" }, { text: "线下收款登记", onClick: () => offline(o, done) }, { text: "催缴", type: "primary", onClick: () => { o.reminds++; STORE.log(OP, "单笔催缴", o.id); toast("已推送提醒", "ok"); done(); } }] : [{ text: "关闭" }];
    drawer({ title: `缴费订单 · ${o.id}`, width: 760, footer, body: `
      <div class="row" style="gap:8px;margin-bottom:12px;">${tag(o.status, OST[o.status])}${o.recon ? tag(o.recon, o.recon === "已对账" ? "" : "warn") : ""}<b style="font-size:15px;">${esc(o.batchName)} · ${yuan(o.amount)}</b></div>
      ${desc([["订单号", o.id], ["缴费批次", o.batch], ["收费项目", esc(o.item)], ["金额", yuan(o.amount)], ["学生", `${esc(o.name)}（${o.no}）`], ["班级", esc(o.cls)], ["专业部", esc(o.dept)], ["付款人", o.payer], ["缴费渠道", o.channel], ["缴费时间", o.payAt], ["商户流水号", o.status !== "未缴" ? "4200" + o.id.slice(2, 16) : ""], ["已提醒次数", o.reminds], ["退费说明", esc(o.refund || ""), true]])}
      <div class="card mt12"><div class="card-hd"><h3>流转记录</h3></div><div class="card-bd">${timeline([{ time: BATCHES.find(b => b.id === o.batch).createdAt, text: "批次导入生成待缴订单" }].concat(o.payAt ? [{ time: o.payAt, text: `${o.payer}通过${o.channel}完成支付`, tone: "ok" }] : []).concat(o.recon === "已对账" ? [{ time: o.payAt.slice(0, 10) + " 次日 06:00", text: "T+1 自动对账一致" }] : []).concat(o.refund ? [{ time: "2026-10-12 15:00", text: `退费：${esc(o.refund)}`, tone: "warn" }] : []).reverse())}</div></div>` });
  }
  function refund(o, done) {
    const f = [{ key: "reason", label: "退费原因", type: "select", required: true, options: ["转学", "退学", "重复缴费", "项目取消", "其他"] }, { key: "amount", label: "退费金额", type: "number", required: true, value: o.amount }, { key: "note", label: "说明", type: "textarea", full: true }];
    modal({ title: `退费登记 · ${o.id}`, width: 720, body: form(f), footer: [{ text: "取消" }, { text: "提交审批", type: "primary", onClick: m => { const v = readForm(m.body, f); if (!v) return false; o.status = "已退费"; o.refund = `${v.reason}，退 ${v.amount} 元${v.note ? "；" + v.note : ""}`; STORE.log(OP, "退费登记", `${o.id} ${v.amount} 元`); toast("退费已登记，原路退回", "ok"); done(); } }] });
  }
  function offline(o, done) {
    const f = [{ key: "channel", label: "收款方式", type: "select", required: true, options: ["现场POS", "银行转账"] }, { key: "voucher", label: "凭证号", type: "input", required: true }];
    modal({ title: `线下收款登记 · ${o.id}`, width: 720, body: form(f), footer: [{ text: "取消" }, { text: "确认", type: "primary", onClick: m => { const v = readForm(m.body, f); if (!v) return false; o.status = "已缴"; o.channel = v.channel; o.payAt = nowStr(); o.payer = "家长"; o.recon = "待对账"; o.id = "WX" + o.id.slice(2); STORE.log(OP, "线下收款登记", `${o.id} ${v.voucher}`); toast("已登记收款", "ok"); done(); } }] });
  }

  // ---------- 对账催缴 ----------
  const rr = makeRng(7171);
  const RECON = [];
  for (let i = 1; i <= 20; i++) {
    const n = i <= 3 ? rr.int(8, 40) : rr.int(20, 260); const amt = n * rr.pick([80, 360, 440, 500]);
    const diff = i === 1 ? 1 : i === 6 ? 2 : 0;
    RECON.push({ id: "DZ" + fmtDate(daysAgo(i)).replace(/-/g, ""), date: fmtDate(daysAgo(i)), mchN: n, mchAmt: amt, sysN: n - diff, sysAmt: amt - diff * 80, diff, status: diff ? (i === 6 ? "已处理" : "有差异") : "平账", fee: +(amt * 0.0025).toFixed(2) });
  }
  PC.page("fee/recon", {
    render(el, ctx) {
      el.innerHTML = `
        ${PC.header({ title: "对账催缴", tags: EXT, desc: "T+1 自动下载商户对账单与系统订单逐笔核对；未缴名单按批次一键催缴", actions: `<button class="btn" data-run>${icon("refresh-line")}立即对账</button>` })}
        <div data-kpi></div><div class="card" data-tabs style="padding:0 16px 16px;"></div>`;
      const renderKpi = () => el.querySelector("[data-kpi]").innerHTML = kpis([
        { label: "近 20 日对账", value: RECON.length, unit: "天", icon: "calendar-check-line" },
        { label: "平账", value: RECON.filter(r => r.status !== "有差异").length, unit: "天", icon: "checkbox-circle-line" },
        { label: "待处理差异", value: RECON.filter(r => r.status === "有差异").reduce((s, r) => s + r.diff, 0), unit: "笔", icon: "error-warning-line", tone: RECON.some(r => r.status === "有差异") ? "danger" : "" },
        { label: "未缴订单", value: scoped(ORDERS).filter(o => o.status === "未缴").length, unit: "笔", icon: "notification-3-line", foot: "学生样本", tone: "warn" }
      ], 4);
      renderKpi();
      tabs(el.querySelector("[data-tabs]"), [
        { key: "r", label: "每日对账", render: b => {
          const t = table(b, { rowKey: "id", pageSize: 10, data: RECON,
            filters: [{ key: "status", label: "结果", type: "select", options: ["平账", "有差异", "已处理"], width: 100 }],
            columns: [
              { title: "对账日期", render: r => `<span class="num">${r.date}</span>` },
              { title: "商户笔数", align: "right", render: r => `<span class="num">${r.mchN}</span>` },
              { title: "商户金额", align: "right", render: r => `<span class="num">${yuan(r.mchAmt)}</span>` },
              { title: "系统笔数", align: "right", render: r => `<span class="num">${r.sysN}</span>` },
              { title: "系统金额", align: "right", render: r => `<span class="num">${yuan(r.sysAmt)}</span>` },
              { title: "差异", align: "right", render: r => r.diff ? `<span class="num" style="color:var(--danger)">${r.diff}</span>` : `<span class="num muted">0</span>` },
              { title: "手续费", align: "right", render: r => `<span class="num muted">${r.fee.toFixed(2)}</span>` },
              { title: "结果", render: r => tag(r.status, r.status === "平账" ? "ok" : r.status === "有差异" ? "danger" : "") },
              { title: "操作", cls: "c-ops", render: r => ops([r.status === "有差异" ? { op: "fix", text: "处理差异" } : { op: "view", text: "查看" }]) }
            ],
            onRowClick: r => openRecon(r, () => { t.reload(); renderKpi(); }),
            onOp: (op, r) => openRecon(r, () => { t.reload(); renderKpi(); })
          });
        } },
        { key: "u", label: "未缴催缴", render: b => {
          const un = () => scoped(ORDERS).filter(o => o.status === "未缴");
          const t = table(b, { rowKey: "id", pageSize: 10, dataFn: un, selectable: true,
            filters: [{ key: "batch", label: "批次", type: "select", options: BATCHES.map(x => ({ value: x.id, label: x.name })), width: 220 }, { key: "dept", label: "专业部", type: "select", options: DEPTS.map(d => d.name), width: 140 }],
            batchActions: [{ text: "一键催缴", icon: "send-plane-line", onClick: (rs, api) => { rs.forEach(o => (o.reminds++, o.lastRemind = nowStr())); STORE.log(OP, "一键催缴", `${rs.length} 笔`); toast(`已向 ${rs.length} 名学生及家长推送缴费提醒，并同步班主任`, "ok"); api.clearSelection(); } }],
            columns: [
              { title: "学生", render: r => `${esc(r.name)} <span class="muted">${r.no}</span>` },
              { title: "班级", render: r => esc(r.cls) },
              { title: "批次", render: r => `<div class="ellipsis" style="max-width:220px;">${esc(r.batchName)}</div>` },
              { title: "金额", align: "right", render: r => `<span class="num">${r.amount.toFixed(2)}</span>` },
              { title: "已提醒", align: "right", render: r => `<span class="num">${r.reminds}</span> 次` },
              { title: "最近提醒", render: r => `<span class="num muted">${r.lastRemind ? r.lastRemind.slice(5) : "—"}</span>` },
              { title: "操作", cls: "c-ops", render: () => ops([{ op: "remind", text: "催缴" }, { op: "view", text: "订单" }]) }
            ],
            onRowClick: r => openOrder(r, () => t.reload()),
            onOp: (op, r) => { if (op === "remind") { r.reminds++; r.lastRemind = nowStr(); STORE.log(OP, "单笔催缴", `${r.id} ${r.name}`); toast(`已提醒 ${r.name} 及家长`, "ok"); t.reload(); } else openOrder(r, () => t.reload()); }
          });
        } }
      ]);
      UI.on(el, "click", "[data-run]", () => { STORE.log(OP, "手动触发对账", fmtDate(daysAgo(1))); toast("已重新下载商户对账单并完成核对", "ok"); });
    }
  });
  function openRecon(r, done) {
    const items = r.diff ? Array.from({ length: r.diff }, (_, i) => ({ no: `4200${r.id.slice(2)}${String(1000 + i * 37)}`, amt: 80, kind: "商户已收款，系统订单未回调" })) : [];
    drawer({ title: `对账单 · ${r.date}`, width: 760, footer: r.status === "有差异" ? [{ text: "关闭" }, { text: "补单并标记已处理", type: "primary", onClick: () => { r.status = "已处理"; r.sysN = r.mchN; r.sysAmt = r.mchAmt; STORE.log(OP, "对账差异补单", `${r.id} ${r.diff} 笔`); toast(`已补单 ${r.diff} 笔，对账平衡`, "ok"); done(); } }] : [{ text: "关闭" }], body: `
      ${desc([["对账日期", r.date], ["结果", tag(r.status, r.status === "平账" ? "ok" : r.status === "有差异" ? "danger" : "")], ["商户笔数 / 金额", `${r.mchN} / ${yuan(r.mchAmt)}`], ["系统笔数 / 金额", `${r.sysN} / ${yuan(r.sysAmt)}`], ["手续费", yuan(r.fee)], ["对账方式", "T+1 自动下载商户对账单"]])}
      <div class="card mt12"><div class="card-hd"><h3>差异明细</h3></div><div class="card-bd ${items.length ? "flush" : ""}">${items.length ? `<table class="tbl"><thead><tr><th>商户流水号</th><th>金额</th><th>差异类型</th><th>建议处理</th></tr></thead><tbody>${items.map(x => `<tr><td class="num">${x.no}</td><td class="num">${x.amt.toFixed(2)}</td><td>${tag(x.kind, "danger")}</td><td class="muted">按流水号补单，订单置为已缴</td></tr>`).join("")}</tbody></table>` : UI.empty("无差异，逐笔核对一致")}</div></div>` });
  }
})();
