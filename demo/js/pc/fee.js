/* =========================================================
   PC · 财务管理系统（需求第4项）：收费项目 / 批次导入 / 缴费明细 / 对账催缴 / 部门预算与报销 / 收支总账
   口径：应缴人数以 DATA.SCHOOL.students / boarders 为准；资金经学校自有商户直达学校账户
   ========================================================= */
(function () {
  "use strict";
  const { icon, esc, tag, kpis, card, table, ops, drawer, modal, desc, timeline, steps, form, readForm, toast, chart, tabs } = UI;
  const { SCHOOL, DEPTS, OFFICES, TEACHERS, fmt, PERSONS, makeRng, fmtDate, daysAgo, pad, STUDENTS, CLASSES } = DATA;
  const OP = "财务室 · 李*梅";
  const extTag = () => "";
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
    .fe-top-filter { background: var(--surface); border: 1px solid var(--line-2); border-radius: var(--r-pc); padding: 12px 16px; margin-bottom: 14px; display: flex; flex-direction: column; gap: 10px; }
    .fe-filter-row { display: flex; align-items: center; gap: 10px; flex-wrap: wrap; }
    .fe-filter-row .ff { display: inline-flex; align-items: center; gap: 6px; font-size: 12px; color: var(--fg-2); }
    .fe-quick-btns { display: inline-flex; gap: 4px; flex-wrap: wrap; }
    .fe-quick-btns .btn.sm.on { background: var(--brand-50); border-color: var(--brand-300); color: var(--brand); font-weight: 600; }
    .fe-date-stat { display: grid; grid-template-columns: 1fr 1.18fr; gap: 14px; margin-bottom: 14px; }
    @media (max-width: 1180px) { .fe-date-stat { grid-template-columns: 1fr; } }
    .fe-bars { display: flex; align-items: flex-end; gap: 8px; height: 176px; padding: 14px 8px 6px; border-bottom: 1px solid var(--line-2); overflow-x: auto; }
    .fe-bar-col { flex: 1; min-width: 44px; display: flex; flex-direction: column; align-items: center; gap: 4px; height: 100%; justify-content: flex-end; cursor: pointer; }
    .fe-bar-col:hover .fe-bar-fill { opacity: .88; }
    .fe-bar-col.on .fe-bar-fill { background: var(--accent); }
    .fe-bar-val { font-size: 10px; font-family: var(--font-num); color: var(--fg-2); white-space: nowrap; }
    .fe-bar-fill { width: 22px; min-height: 4px; border-radius: 3px 3px 0 0; background: linear-gradient(180deg, #2D6CC0, #1B4B8A); transition: height .25s, background .15s; }
    .fe-bar-lbl { font-size: 11px; font-family: var(--font-num); color: var(--fg-3); white-space: nowrap; }
    .fe-stat-tbl-wrap { max-height: 228px; overflow: auto; }
    .fe-stat-tbl-wrap .tbl th, .fe-stat-tbl-wrap .tbl td { padding: 7px 8px; font-size: 12px; white-space: nowrap; }
  `);

  // ---------- 收费项目（覆盖：学生 / 教职工 / 科室管理人员 / 师生通用） ----------
  const TARGET_TONE = { "学生": "", "教职工": "brand", "科室管理人员": "accent", "师生通用": "ok" };
  const ITEMS = [
    ["FY01", "学费", "政策免收", 0, "元/学期", "学生", "全日制中职在校生", "《关于中等职业教育免学费政策的通知》", "每学期", "—"],
    ["FY02", "住宿费", "行政事业性收费", 500, "元/学期", "学生", "住校生", "河源市发改局住宿费收费标准批复", "每学期", "财政非税（校方代收）"],
    ["FY03", "教材费", "代收代管", 380, "元/学期", "学生", "全体在校生", "据实结算，学期末多退少补", "每学期", "学校自有商户"],
    ["FY04", "作业本费", "代收代管", 60, "元/学期", "学生", "全体在校生", "据实结算", "每学期", "学校自有商户"],
    ["FY05", "校服费", "代收代管（自愿）", 420, "元/套", "学生", "新生", "家长委员会议价确认", "一次性", "学校自有商户"],
    ["FY06", "学生意外伤害保险", "代收代管（自愿）", 80, "元/学年", "学生", "自愿参保学生", "保险公司统一承保", "每学年", "学校自有商户"],
    ["FY07", "新生体检费", "代收代管", 45, "元/人", "学生", "新生", "定点医院体检协议", "一次性", "学校自有商户"],
    ["FY08", "1+X 证书考核费", "代收代管", 360, "元/次", "学生", "报考学生", "评价组织收费标准（按证书）", "按次", "学校自有商户"],
    ["FY09", "职业技能等级认定费", "代收代管", 150, "元/次", "学生", "报考学生", "人社部门备案收费标准", "按次", "学校自有商户"],
    ["FY10", "实训耗材费", "代收代管", 300, "元/学期", "学生", "烹饪、服装、钣喷等专业", "据实结算", "每学期", "学校自有商户"],
    ["FY11", "军训服装及用品", "代收代管", 120, "元/套", "学生", "新生", "据实结算", "一次性", "学校自有商户"],
    ["FY12", "一卡通补卡费", "服务性收费", 20, "元/张", "师生通用", "补卡学生与教职工", "工本费", "按次", "学校自有商户"],
    ["FY13", "补考重修费", "行政事业性收费", 30, "元/科", "学生", "补考重修学生", "学校收费公示", "按次", "财政非税（校方代收）"],
    ["FY14", "教职工工会会费", "代收代管", 120, "元/学年", "教职工", "全校工会会员教职工", "《基层工会经费收支管理办法》", "每学年", "学校工会专户"],
    ["FY15", "教职工周转房水电物业费", "服务性收费", 180, "元/月", "教职工", "入住校内教师周转房教职工", "学校后勤周转房水电分摊办法", "按月", "学校自有商户"],
    ["FY16", "科室专项培训与考评员认证费", "代收代管", 600, "元/次", "科室管理人员", "各行政科室与专业部参训/归口管理人员", "省职教考评员与专项管理培训通知", "按次", "学校自有商户"]
  ].map(([code, name, type, std, unit, targetType, scope, basis, cycle, merchant]) => ({ code, name, type, std, unit, targetType, scope, basis, cycle, merchant, enabled: true, logs: [] }));

  // ---------- 批次 ----------
  const newStudents = CLASSES.filter(c => c.grade === "2026级").reduce((s, c) => s + c.size, 0);
  const BATCHES = [
    { id: "PC202612C", name: "2026 年 12 月教职工周转房水电物业费", item: "FY15", targetType: "教职工", month: "2026-12", importDate: "2026-12-03", cover: 68, std: 180, rate: 91.2, deadline: "2026-12-15", remind: "已推送", reminds: 1 },
    { id: "PC202612B", name: "2026 年 12 月补考与工本费补录批次", item: "FY13", targetType: "学生", month: "2026-12", importDate: "2026-12-04", cover: 146, std: 30, rate: 78.1, deadline: "2026-12-18", remind: "已推送", reminds: 1 },
    { id: "PC202612A", name: "2026 年 12 月 1+X 证书考核费", item: "FY08", targetType: "学生", month: "2026-12", importDate: "2026-12-02", cover: 486, std: 360, rate: 64.2, deadline: "2026-12-15", remind: "已推送", reminds: 1 },
    { id: "PC202611B", name: "2026 年冬季各科室考评员培训费（归口）", item: "FY16", targetType: "科室管理人员", month: "2026-11", importDate: "2026-11-26", cover: 28, std: 600, rate: 89.3, deadline: "2026-12-12", remind: "已推送", reminds: 1 },
    { id: "PC202611A", name: "2026 年 11 月实训耗材补充批次", item: "FY10", targetType: "学生", month: "2026-11", importDate: "2026-11-28", cover: 312, std: 300, rate: 91.7, deadline: "2026-12-10", remind: "已推送", reminds: 2 },
    { id: "PC202610B", name: "2026 年度教职工工会会费集中收缴", item: "FY14", targetType: "教职工", month: "2026-10", importDate: "2026-10-15", cover: SCHOOL.teachers, std: 120, rate: 99.5, deadline: "2026-11-05", remind: "已推送", reminds: 2 },
    { id: "PC202610A", name: "2026–2027 学年学生意外伤害保险", item: "FY06", targetType: "学生", month: "2026-10", importDate: "2026-10-08", cover: 4960, std: 80, rate: 95.2, deadline: "2026-10-31", remind: "已推送", reminds: 2 },
    { id: "PC202609C", name: "2026 级新生校服及体检费", item: "FY05", targetType: "学生", month: "2026-09", importDate: "2026-09-05", cover: newStudents, std: 465, rate: 99.3, deadline: "2026-09-15", remind: "已推送", reminds: 1 },
    { id: "PC202609B", name: "2026 秋季学期教材及作业本费", item: "FY03", targetType: "学生", month: "2026-09", importDate: "2026-09-03", cover: SCHOOL.students, std: 440, rate: 97.6, deadline: "2026-09-30", remind: "已推送", reminds: 2 },
    { id: "PC202609A", name: "2026 秋季学期住宿费", item: "FY02", targetType: "学生", month: "2026-09", importDate: "2026-09-01", cover: SCHOOL.boarders, std: 500, rate: 98.9, deadline: "2026-09-30", remind: "已推送", reminds: 3 }
  ];
  [["PC202606B", "2026 届毕业生一卡通补卡及清算", "FY12", "2026-06", "2026-06-15", 58, 20, 100], ["PC202606A", "2026 年 6 月职业技能等级认定费", "FY09", "2026-06", "2026-06-03", 1126, 150, 99.7], ["PC202605A", "2026 年 5 月 1+X 证书考核费", "FY08", "2026-05", "2026-05-06", 734, 360, 99.9], ["PC202604A", "2026 年 4 月补考重修费", "FY13", "2026-04", "2026-04-08", 312, 30, 100], ["PC202603C", "2026 春季学期实训耗材费", "FY10", "2026-03", "2026-03-06", 868, 300, 99.8], ["PC202603B", "2026 春季学期教材及作业本费", "FY03", "2026-03", "2026-03-03", SCHOOL.students - 120, 440, 99.4], ["PC202603A", "2026 春季学期住宿费", "FY02", "2026-03", "2026-03-02", SCHOOL.boarders - 46, 500, 99.6]]
    .forEach(([id, name, item, month, importDate, cover, std, rate]) => BATCHES.push({ id, name, item, targetType: (ITEMS.find(x => x.code === item) || {}).targetType || "学生", month, importDate, cover, std, rate, deadline: month + "-28", remind: "已推送", reminds: 2, archived: true }));
  const TERM = b => b.month >= "2026-09";
  const itemOf = code => ITEMS.find(i => i.code === code) || {};
  BATCHES.forEach(b => { b.targetType = b.targetType || itemOf(b.item).targetType || "学生"; b.due = b.cover * b.std; b.paidN = Math.round(b.cover * b.rate / 100); b.paid = b.paidN * b.std; b.createdAt = `${b.importDate} 10:20`; b.by = OP; });

  // ---------- 每日收缴与导入统计聚合（按日期范围 + 粒度实时重算） ----------
  const DAILY_LEDGER = (() => {
    const r = makeRng(7211);
    const rows = [];
    // 为本学期及近期关键缴费窗口生成逐日流水统计（按批次分布）
    BATCHES.forEach(b => {
      const span = b.importDate >= "2026-11-25" ? 3 : 5;
      const baseDate = new Date(b.importDate + "T00:00:00");
      let remPaidN = b.paidN;
      for (let d = 0; d < span; d++) {
        const dt = new Date(baseDate.getTime() + d * 86400000);
        if (dt > DATA.TODAY) break;
        const ds = fmtDate(dt);
        const share = d === span - 1 ? 1 : (d === 0 ? 0.36 : 0.24 + r.next() * 0.08);
        const cnt = d === span - 1 ? remPaidN : Math.min(remPaidN, Math.round(b.paidN * share));
        remPaidN = Math.max(0, remPaidN - cnt);
        const refundN = (d === 1 && b.cover > 400) ? r.int(0, 2) : 0;
        rows.push({
          date: ds, batchId: b.id, item: b.item,
          importedBatches: d === 0 ? 1 : 0,
          importRows: d === 0 ? b.cover : 0,
          dueAmt: d === 0 ? b.due : 0,
          paidN: cnt, paidAmt: cnt * b.std,
          refundN, refundAmt: refundN * b.std
        });
      }
    });
    return rows;
  })();

  function weekBucket(dateStr) {
    const d = new Date(dateStr + "T00:00:00");
    const day = (d.getDay() + 6) % 7;
    const mon = new Date(d.getTime() - day * 86400000);
    return fmtDate(mon) + " 周";
  }
  function groupKey(dateStr, gran) {
    if (gran === "month") return dateStr.slice(0, 7);
    if (gran === "week") return weekBucket(dateStr);
    return dateStr;
  }

  // ---------- 缴费明细（涵盖学生、教职工、科室管理人员） ----------
  const orr = makeRng(7070);
  const ORDERS = [];
  const bMap = id => BATCHES.find(x => x.id === id) || BATCHES[0];
  STUDENTS.forEach((s, i) => {
    const list = [bMap("PC202609B")].concat(s.dorm !== "走读" ? [bMap("PC202609A")] : []).concat(orr.chance(0.85) ? [bMap("PC202610A")] : []).concat(i % 4 === 0 ? [bMap("PC202612A")] : []).concat(i % 6 === 0 ? [bMap("PC202611A")] : []);
    list.forEach(b => {
      const paid = orr.next() * 100 < b.rate || (s.no === PERSONS.student.no);
      const d = b.id === "PC202612A" ? orr.int(0, 2) : b.id === "PC202611A" ? orr.int(1, 6) : orr.int(30, 90);
      ORDERS.push({ id: `${paid ? "WX" : "DD"}${fmtDate(daysAgo(d)).replace(/-/g, "")}${String(orr.int(100000, 999999))}`, targetType: "学生", batch: b.id, batchName: b.name, itemCode: b.item, item: itemOf(b.item).name, no: s.no, name: s.name, cls: s.cls, dept: s.dept, amount: b.std, status: paid ? "已缴" : "未缴", channel: paid ? orr.weighted([["微信小程序", 86], ["现场POS", 9], ["银行转账", 5]]) : "", payDate: paid ? fmtDate(daysAgo(d)) : b.importDate, payAt: paid ? fmtDate(daysAgo(d, orr.int(8, 22), orr.int(0, 59)), true) : "", payer: paid ? orr.weighted([["家长", 74], ["学生本人", 26]]) : "", recon: paid ? (d < 1 ? "待对账" : "已对账") : "", reminds: paid ? 0 : b.reminds });
    });
  });
  // 补充教职工与科室管理人员缴费明细样本
  const bT1 = bMap("PC202612C"), bT2 = bMap("PC202610B"), bAdm = bMap("PC202611B");
  (TEACHERS || []).slice(0, 22).forEach((t, i) => {
    [bT1, bT2].forEach((b, k) => {
      if (k === 0 && i >= 12) return;
      const paid = i % 5 !== 0;
      const d = k === 0 ? (i % 2) : (25 + i % 15);
      ORDERS.push({ id: `${paid ? "WX" : "DD"}${fmtDate(daysAgo(d)).replace(/-/g, "")}${String(800000 + i * 31 + k)}`, targetType: "教职工", batch: b.id, batchName: b.name, itemCode: b.item, item: itemOf(b.item).name, no: t.no, name: t.name, cls: t.org, dept: t.org, amount: b.std, status: paid ? "已缴" : "未缴", channel: paid ? (i % 3 === 0 ? "银行转账" : "微信小程序") : "", payDate: paid ? fmtDate(daysAgo(d)) : b.importDate, payAt: paid ? fmtDate(daysAgo(d, 10 + (i % 8), (i * 11) % 60), true) : "", payer: paid ? "教职工本人" : "", recon: paid ? (d < 1 ? "待对账" : "已对账") : "", reminds: paid ? 0 : 1 });
    });
  });
  [
    ["T2018001", "刘*明", "党政办公室"], ["T2018002", "吴*平", "教务科"], ["T2018003", "周*敏", "学生科"],
    ["T2018004", "谢*军", "招生与就业指导科"], ["T2018005", "张*华", "总务科"], ["T2018006", "王*强", "实训中心"],
    ["T2018007", "陈*国", "智能制造专业部"], ["T2018008", "邓*勇", "交通旅游专业部"], ["T2018009", "罗*芬", "商务管理专业部"]
  ].forEach(([no, name, org], i) => {
    const paid = i !== 2 && i !== 7;
    const d = 3 + (i % 5);
    ORDERS.push({ id: `${paid ? "WX" : "DD"}${fmtDate(daysAgo(d)).replace(/-/g, "")}${String(910000 + i * 29)}`, targetType: "科室管理人员", batch: bAdm.id, batchName: bAdm.name, itemCode: bAdm.item, item: itemOf(bAdm.item).name, no, name, cls: org, dept: org, amount: bAdm.std, status: paid ? "已缴" : "未缴", channel: paid ? "银行转账" : "", payDate: paid ? fmtDate(daysAgo(d)) : bAdm.importDate, payAt: paid ? fmtDate(daysAgo(d, 14, 15 + i * 4), true) : "", payer: paid ? "科室归口代缴" : "", recon: paid ? "已对账" : "", reminds: paid ? 0 : 1 });
  });
  const pickOne = ORDERS.find(o => o.status === "已缴" && o.batch === "PC202609B"); if (pickOne) pickOne.status = "已退费", pickOne.refund = "转学退费（教材未领取）";
  ORDERS.sort((a, b) => (b.payAt || "0").localeCompare(a.payAt || "0"));
  const scoped = rows => PC.scope.level === "school" ? rows : rows.filter(r => r.targetType === "学生" ? (PC.scope.level === "class" ? r.cls === PC.scope.cls : r.dept === PC.scope.dept) : (PC.scope.level === "dept" ? r.dept === PC.scope.dept : false));
  const OST = { "已缴": "ok", "未缴": "accent", "已退费": "" };
  let tick = 0; const nowStr = () => `${fmtDate(DATA.TODAY)} 16:${pad(30 + (tick++ % 29))}`;

  // ---------- 收费项目页 ----------
  PC.page("fee/items", {
    render(el) {
      el.innerHTML = `
        ${PC.header({ title: "收费项目", tags: extTag(), desc: "统一维护面向学生、教职工及科室管理人员的全部收费项目与标准；代收代管与服务性收费资金直达学校自有商户", actions: `<button class="btn" data-pub>${icon("megaphone-line")}收费公示</button><button class="btn primary" data-add>${icon("add-line")}新增项目</button>` })}
        ${kpis([
          { label: "收费项目", value: ITEMS.length, unit: "项", icon: "price-tag-3-line", foot: `启用 ${ITEMS.filter(i => i.enabled).length} 项` },
          { label: "面向学生项目", value: ITEMS.filter(i => i.targetType === "学生" || i.targetType === "师生通用").length, unit: "项", icon: "user-3-line" },
          { label: "面向教职工 / 科室", value: ITEMS.filter(i => i.targetType === "教职工" || i.targetType === "科室管理人员" || i.targetType === "师生通用").length, unit: "项", icon: "user-star-line", foot: "工会/周转房/科室培训" },
          { label: "政策免收", value: ITEMS.filter(i => i.type === "政策免收").length, unit: "项", icon: "shield-check-line", foot: "全日制中职免学费" }
        ], 4)}
        <div class="card" data-tbl></div>`;
      const t = table(el.querySelector("[data-tbl]"), {
        rowKey: "code", pageSize: 20, data: ITEMS,
        filters: [
          { key: "q", placeholder: "项目名称", width: 150, match: (r, v) => r.name.includes(v) },
          { key: "targetType", label: "收费对象", type: "select", options: ["学生", "教职工", "科室管理人员", "师生通用"], width: 130 },
          { key: "type", label: "性质", type: "select", options: [...new Set(ITEMS.map(i => i.type))], width: 145 },
          { key: "cycle", label: "周期", type: "select", options: ["每学期", "每学年", "按月", "一次性", "按次"], width: 95 }
        ],
        columns: [
          { title: "编码", width: 64, render: r => `<span class="num">${r.code}</span>` },
          { title: "项目名称", render: r => esc(r.name) },
          { title: "收费对象", width: 112, render: r => tag(r.targetType, TARGET_TONE[r.targetType] || "") },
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
    { key: "targetType", label: "收费对象", type: "select", required: true, options: ["学生", "教职工", "科室管理人员", "师生通用"], value: "学生" },
    { key: "type", label: "收费性质", type: "select", required: true, options: ["行政事业性收费", "代收代管", "代收代管（自愿）", "服务性收费", "政策免收"] },
    { key: "std", label: "收费标准（元）", type: "number", required: true },
    { key: "unit", label: "计费单位", type: "select", options: ["元/学期", "元/学年", "元/月", "元/人", "元/套", "元/次", "元/科", "元/张"] },
    { key: "cycle", label: "收费周期", type: "select", options: ["每学期", "每学年", "按月", "一次性", "按次"] },
    { key: "merchant", label: "收款账户", type: "select", options: ["学校自有商户", "学校工会专户", "财政非税（校方代收）", "—"] },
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

  // ---------- 批次导入（筛选置于统计上方 + 按日期统计数据） ----------
  PC.page("fee/batch", {
    render(el) {
      const todayStr = fmtDate(DATA.TODAY);
      const qst = {
        preset: "term",
        start: "2026-09-01",
        end: todayStr,
        targetType: "",
        item: "",
        status: "",
        q: "",
        gran: "day",
        pickedBucket: ""
      };

      el.innerHTML = `
        ${PC.header({ title: "批次导入与按日统计", tags: extTag(), desc: "先按日期范围与项目筛选，实时联动统计卡片、按日期收缴汇总与下方导入批次列表；支持导入待缴名单并校验推送", actions: `<button class="btn" data-exp-daily>${icon("download-2-line")}导出按日统计</button><button class="btn" data-tpl>${icon("file-excel-2-line")}下载导入模板</button><button class="btn primary" data-imp>${icon("upload-2-line")}导入缴费名单</button>` })}
        <div class="fe-top-filter" data-top-filter>
          <div class="fe-filter-row">
            <span class="ff">${icon("calendar-check-line")}<span>日期范围</span>
              <input class="input" type="date" data-f-start value="${qst.start}" style="width:136px;">
              <span class="muted">至</span>
              <input class="input" type="date" data-f-end value="${qst.end}" style="width:136px;">
            </span>
            <div class="fe-quick-btns" data-quick>
              <button class="btn sm" data-p="today">今日</button>
              <button class="btn sm" data-p="7d">近 7 天</button>
              <button class="btn sm" data-p="30d">近 30 天</button>
              <button class="btn sm on" data-p="term">本学期</button>
              <button class="btn sm" data-p="all">全部</button>
            </div>
            <div style="margin-left:auto;display:flex;align-items:center;gap:6px;">
              <span class="muted" style="font-size:12px;">统计维度</span>
              <div class="btn-group" data-gran>
                <button class="btn sm on" data-g="day">按日统计</button>
                <button class="btn sm" data-g="week">按周统计</button>
                <button class="btn sm" data-g="month">按月统计</button>
              </div>
            </div>
          </div>
          <div class="fe-filter-row">
            <span class="ff"><span>收费对象</span>
              <select class="select" data-f-target multiple data-multi="1" data-compact="1" data-ph="全部对象" style="width:142px;"><option>学生</option><option>教职工</option><option>科室管理人员</option><option>师生通用</option></select>
            </span>
            <span class="ff"><span>收费项目</span>
              <select class="select" data-f-item multiple data-multi="1" data-compact="1" data-ph="全部收费项目" style="width:175px;">${ITEMS.filter(i => i.std > 0).map(i => `<option value="${i.code}">${esc(i.name)}（${esc(i.targetType)}）</option>`).join("")}</select>
            </span>
            <span class="ff"><span>批次状态</span>
              <select class="select" data-f-status multiple data-multi="1" data-compact="1" data-ph="全部状态" style="width:128px;"><option value="active">进行中</option><option value="done">已完成(≥95%)</option><option value="archived">已归档</option></select>
            </span>
            <span class="ff"><span class="input-search">${icon("search-line")}<input class="input" data-f-q placeholder="批次号 / 批次名称" style="width:200px;"></span></span>
            <button class="btn sm" data-f-reset>${icon("refresh-line")}重置筛选</button>
            <span class="muted" style="font-size:12px;margin-left:auto;" data-filter-hint></span>
          </div>
        </div>
        <div data-kpi></div>
        <div class="fe-date-stat">
          <div class="card">
            <div class="card-hd"><h3 data-chart-ttl>按日期收缴与导入趋势</h3><span class="muted" style="font-size:12px;">点击柱条可筛选该日期批次</span></div>
            <div class="card-bd" data-date-chart></div>
          </div>
          <div class="card">
            <div class="card-hd"><h3>按日期统计汇总</h3><span class="muted" style="font-size:12px;" data-stat-cnt></span></div>
            <div class="card-bd flush fe-stat-tbl-wrap" data-date-tbl></div>
          </div>
        </div>
        <div class="card">
          <div class="card-hd"><h3>导入批次明细</h3><span class="muted" style="font-size:12px;" data-batch-cnt></span></div>
          <div class="card-bd flush" data-tbl></div>
        </div>`;

      const matchBatch = b => {
        if (qst.start && b.importDate < qst.start) return false;
        if (qst.end && b.importDate > qst.end) return false;
        if (qst.targetType && qst.targetType.length && !(Array.isArray(qst.targetType) ? qst.targetType.includes(b.targetType) : b.targetType === qst.targetType)) return false;
        if (qst.item && qst.item.length && !(Array.isArray(qst.item) ? qst.item.includes(b.item) : b.item === qst.item)) return false;
        if (qst.status && qst.status.length) {
          const sts = Array.isArray(qst.status) ? qst.status : [qst.status];
          const bSt = b.archived ? "archived" : (b.rate >= 95 ? "done" : "active");
          if (!sts.includes(bSt)) return false;
        }
        if (qst.q && !(b.id + b.name).includes(qst.q)) return false;
        if (qst.pickedBucket && groupKey(b.importDate, qst.gran) !== qst.pickedBucket) return false;
        return true;
      };

      const computeDaily = filteredBatches => {
        const allowIds = new Set(filteredBatches.map(b => b.id));
        const map = {};
        DAILY_LEDGER.forEach(row => {
          if (qst.start && row.date < qst.start) return;
          if (qst.end && row.date > qst.end) return;
          if (qst.item && row.item !== qst.item) return;
          if (qst.targetType || qst.status || qst.q) { if (!allowIds.has(row.batchId)) return; }
          const k = groupKey(row.date, qst.gran);
          if (!map[k]) map[k] = { key: k, batches: 0, importRows: 0, dueAmt: 0, paidN: 0, paidAmt: 0, refundN: 0, refundAmt: 0 };
          map[k].batches += row.importedBatches;
          map[k].importRows += row.importRows;
          map[k].dueAmt += row.dueAmt;
          map[k].paidN += row.paidN;
          map[k].paidAmt += row.paidAmt;
          map[k].refundN += row.refundN;
          map[k].refundAmt += row.refundAmt;
        });
        // 补入新向导导入的批次
        filteredBatches.filter(b => b._fresh).forEach(b => {
          const k = groupKey(b.importDate, qst.gran);
          if (!map[k]) map[k] = { key: k, batches: 0, importRows: 0, dueAmt: 0, paidN: 0, paidAmt: 0, refundN: 0, refundAmt: 0 };
          map[k].batches += 1;
          map[k].importRows += b.cover;
          map[k].dueAmt += b.due;
          map[k].paidN += b.paidN;
          map[k].paidAmt += b.paid;
        });
        return Object.values(map).sort((a, b) => b.key.localeCompare(a.key));
      };

      let t = null;
      const refreshAll = () => {
        const list = BATCHES.filter(matchBatch);
        const daily = computeDaily(list);
        const due = list.reduce((s, b) => s + b.due, 0);
        const paid = list.reduce((s, b) => s + b.paid, 0);
        const cover = list.reduce((s, b) => s + b.cover, 0);
        const paidOrderCnt = daily.reduce((s, d) => s + d.paidN, 0);
        const paidRangeAmt = daily.reduce((s, d) => s + d.paidAmt, 0);

        el.querySelector("[data-filter-hint]").textContent =
          `当前统计口径：${qst.start || "不限"} ～ ${qst.end || "不限"}${qst.pickedBucket ? ` · 已下钻 ${qst.pickedBucket}` : ""}`;
        el.querySelector("[data-batch-cnt]").textContent = `共 ${list.length} 个导入批次（已按上方筛选条件同步）`;

        el.querySelector("[data-kpi]").innerHTML = kpis([
          { label: "筛选内导入批次", value: list.length, unit: "批", icon: "stack-line", foot: `覆盖 ${fmt(cover)} 人次` },
          { label: "批次应收总额", value: wan(due), icon: "bill-line", foot: yuan(due) },
          { label: "区间实收总额", value: wan(paidRangeAmt || paid), icon: "money-cny-circle-line", foot: `入账 ${fmt(paidOrderCnt)} 笔` },
          { label: "综合缴费率", value: due ? DATA.pct(paid, due) : "0.0", unit: "%", icon: "pie-chart-2-line", foot: "随顶部筛选实时重算" },
          { label: "进行中批次", value: list.filter(b => !b.archived && b.rate < 95).length, unit: "批", icon: "timer-line", tone: "warn" }
        ], 5);

        const granLbl = { day: "按日", week: "按周", month: "按月" }[qst.gran];
        el.querySelector("[data-chart-ttl]").textContent = `${granLbl}收缴与导入金额趋势`;
        el.querySelector("[data-stat-cnt]").textContent = `共 ${daily.length} 个统计周期`;

        // 柱状趋势图（按时间正序最多展示最近 14 个周期）
        const chartRows = daily.slice(0, 14).reverse();
        const maxAmt = Math.max(1, ...chartRows.map(d => d.paidAmt || d.dueAmt));
        el.querySelector("[data-date-chart]").innerHTML = chartRows.length
          ? `<div class="fe-bars">${chartRows.map(d => {
              const v = d.paidAmt || d.dueAmt;
              const h = Math.max(8, Math.round((v / maxAmt) * 124));
              const lbl = qst.gran === "day" ? d.key.slice(5) : d.key.replace(/^2026-/, "");
              return `<div class="fe-bar-col ${qst.pickedBucket === d.key ? "on" : ""}" data-pick-date="${esc(d.key)}" title="${esc(d.key)}：导入 ${d.batches} 批 / 实收 ${yuan(d.paidAmt)}（${fmt(d.paidN)} 笔）">
                <span class="fe-bar-val">${v >= 10000 ? (v / 10000).toFixed(1) + "万" : v}</span>
                <div class="fe-bar-fill" style="height:${h}px"></div>
                <span class="fe-bar-lbl">${esc(lbl)}</span>
              </div>`;
            }).join("")}</div>
            <div class="row between mt8" style="font-size:11px;color:var(--fg-3);">
              <span>柱高表示各周期实收金额（无实收时按导入应收显示）</span>
              ${qst.pickedBucket ? `<button class="btn text" data-clear-pick style="font-size:11px;">清除日期下钻 (${esc(qst.pickedBucket)})</button>` : `<span>点击任意日期柱可联动筛选下方批次</span>`}
            </div>`
          : UI.empty("当前日期范围内暂无导入或收缴数据");

        // 按日期汇总统计表
        el.querySelector("[data-date-tbl]").innerHTML = daily.length
          ? `<table class="tbl"><thead><tr><th>统计周期</th><th style="text-align:right;">导入批次</th><th style="text-align:right;">导入人次</th><th style="text-align:right;">实缴笔数</th><th style="text-align:right;">实收金额</th><th style="text-align:right;">退费</th></tr></thead>
            <tbody>${daily.map(d => `<tr data-pick-date="${esc(d.key)}" style="cursor:pointer;${qst.pickedBucket === d.key ? "background:var(--brand-50);" : ""}">
              <td class="num"><b>${esc(d.key)}</b></td>
              <td class="c-num">${d.batches ? tag(d.batches + " 批", "brand") : `<span class="muted">0</span>`}</td>
              <td class="c-num">${d.importRows ? fmt(d.importRows) : `<span class="muted">—</span>`}</td>
              <td class="c-num">${fmt(d.paidN)}</td>
              <td class="c-num" style="color:var(--brand);font-weight:600;">${yuan(d.paidAmt)}</td>
              <td class="c-num">${d.refundN ? `<span style="color:var(--danger)">-${yuan(d.refundAmt)}</span>` : `<span class="muted">0</span>`}</td>
            </tr>`).join("")}</tbody></table>`
          : UI.empty("暂无按日期统计数据");

        if (t) t.reload();
      };

      t = table(el.querySelector("[data-tbl]"), {
        rowKey: "id", pageSize: 10, dataFn: () => BATCHES.filter(matchBatch),
        columns: [
          { title: "导入日期", width: 98, render: r => `<span class="num" style="white-space:nowrap;">${r.importDate}</span>` },
          { title: "批次号", width: 100, render: r => `<span class="num" style="white-space:nowrap;">${r.id}</span>` },
          { title: "收费对象", width: 108, render: r => tag(r.targetType, TARGET_TONE[r.targetType] || "") },
          { title: "批次名称", render: r => `<div class="ellipsis" style="max-width:210px;" title="${esc(r.name)}">${esc(r.name)}</div>` },
          { title: "覆盖人数", align: "right", render: r => `<span class="num">${fmt(r.cover)}</span>` },
          { title: "应收", align: "right", render: r => `<span class="num" style="white-space:nowrap;">${yuan(r.due)}</span>` },
          { title: "实收", align: "right", render: r => `<span class="num" style="white-space:nowrap;">${yuan(r.paid)}</span>` },
          { title: "缴费进度", width: 136, render: r => UI.progress(r.rate, r.rate >= 95 ? "ok" : r.rate < 80 ? "warn" : "") },
          { title: "截止", width: 96, render: r => `<span class="num" style="white-space:nowrap;">${r.deadline}</span>` },
          { title: "状态", width: 94, render: r => r.archived ? tag("已归档", "") : tag(`${r.remind} ${r.reminds} 次`, r.remind === "已推送" ? "brand" : "accent") },
          { title: "操作", cls: "c-ops", render: r => ops([r.archived ? null : { op: "remind", text: "催缴" }, { op: "view", text: "详情" }]) }
        ],
        onRowClick: r => openBatch(r, refreshAll),
        onOp: (op, r) => op === "remind" ? remindBatch(r, refreshAll) : openBatch(r, refreshAll)
      });
      refreshAll();

      const syncDateInputs = () => {
        el.querySelector("[data-f-start]").value = qst.start;
        el.querySelector("[data-f-end]").value = qst.end;
        el.querySelectorAll("[data-quick] [data-p]").forEach(b => b.classList.toggle("on", b.dataset.p === qst.preset));
      };
      UI.on(el, "click", "[data-quick] [data-p]", (e, b) => {
        qst.preset = b.dataset.p;
        qst.pickedBucket = "";
        if (qst.preset === "today") { qst.start = todayStr; qst.end = todayStr; }
        else if (qst.preset === "7d") { qst.start = fmtDate(daysAgo(6)); qst.end = todayStr; }
        else if (qst.preset === "30d") { qst.start = fmtDate(daysAgo(29)); qst.end = todayStr; }
        else if (qst.preset === "term") { qst.start = "2026-09-01"; qst.end = todayStr; }
        else { qst.start = ""; qst.end = ""; }
        syncDateInputs();
        refreshAll();
      });
      UI.on(el, "change", "[data-f-start]", (e, i) => { qst.start = i.value; qst.preset = ""; qst.pickedBucket = ""; syncDateInputs(); refreshAll(); });
      UI.on(el, "change", "[data-f-end]", (e, i) => { qst.end = i.value; qst.preset = ""; qst.pickedBucket = ""; syncDateInputs(); refreshAll(); });
      UI.on(el, "change", "[data-f-target]", (e, s) => { qst.targetType = UI.getValues(s); qst.pickedBucket = ""; refreshAll(); });
      UI.on(el, "change", "[data-f-item]", (e, s) => { qst.item = UI.getValues(s); qst.pickedBucket = ""; refreshAll(); });
      UI.on(el, "change", "[data-f-status]", (e, s) => { qst.status = UI.getValues(s); qst.pickedBucket = ""; refreshAll(); });
      UI.on(el, "input", "[data-f-q]", (e, i) => { qst.q = i.value.trim(); refreshAll(); });
      UI.on(el, "click", "[data-gran] [data-g]", (e, b) => {
        qst.gran = b.dataset.g;
        qst.pickedBucket = "";
        el.querySelectorAll("[data-gran] [data-g]").forEach(x => x.classList.toggle("on", x.dataset.g === qst.gran));
        refreshAll();
      });
      UI.on(el, "click", "[data-pick-date]", (e, b) => {
        const k = b.dataset.pickDate;
        qst.pickedBucket = qst.pickedBucket === k ? "" : k;
        refreshAll();
      });
      UI.on(el, "click", "[data-clear-pick]", () => { qst.pickedBucket = ""; refreshAll(); });
      UI.on(el, "click", "[data-f-reset]", () => {
        Object.assign(qst, { preset: "term", start: "2026-09-01", end: todayStr, targetType: [], item: [], status: [], q: "", gran: "day", pickedBucket: "" });
        UI.setValues(el.querySelector("[data-f-target]"), [], true);
        UI.setValues(el.querySelector("[data-f-item]"), [], true);
        UI.setValues(el.querySelector("[data-f-status]"), [], true);
        el.querySelector("[data-f-q]").value = "";
        el.querySelectorAll("[data-gran] [data-g]").forEach(x => x.classList.toggle("on", x.dataset.g === "day"));
        syncDateInputs();
        refreshAll();
      });
      UI.on(el, "click", "[data-exp-daily]", () => { STORE.log(OP, "导出按日期财务统计", `${qst.start || "全期"}至${qst.end || todayStr}（${qst.gran}）`); toast("已导出《财务按日期统计汇总表.xlsx》", "ok"); });
      UI.on(el, "click", "[data-tpl]", () => {
        UI.downloadExcelTemplate({
          fileName: "财务缴费名单导入模板",
          sheetTitle: "河源理工学校财务管理系统 · 缴费名单导入模板（支持学生 / 教职工 / 科室管理人员，请从第 3 行起填写）",
          columns: [
            { key: "targetType", label: "对象类型", required: true, width: 105, note: "学生 / 教职工 / 科室管理人员", example: "学生" },
            { key: "no", label: "学号或工号", required: true, width: 120, note: "学生填学号，教职工/科室管理人员填工号", example: "2024010315" },
            { key: "name", label: "姓名", required: true, width: 90, note: "缴费人姓名", example: "黄*明" },
            { key: "cls", label: "班级或所属科室", required: true, width: 130, note: "学生填班级，教职工/管理人员填科室或专业部", example: "24数控1班" },
            { key: "itemCode", label: "收费项目编码", required: true, width: 115, note: "学生如FY02/FY03；教职工如FY14/FY15；科室如FY16", example: "FY03" },
            { key: "amount", label: "应缴金额", required: true, width: 90, note: "正数（元）", example: "380" },
            { key: "remark", label: "减免或备注说明", width: 160, note: "选填，如困难减免或科室归口说明", example: "" }
          ],
          samples: [
            { targetType: "学生", no: "2024010315", name: "黄*明", cls: "24数控1班", itemCode: "FY03", amount: "380", remark: "" },
            { targetType: "教职工", no: "T2019028", name: "陈*华", cls: "智能制造专业部", itemCode: "FY15", amount: "180", remark: "12月周转房水电费" },
            { targetType: "科室管理人员", no: "T2018004", name: "谢*军", cls: "招生与就业指导科", itemCode: "FY16", amount: "600", remark: "考评员专项培训费" }
          ],
          onDownload: fn => STORE.log(OP, "下载财务缴费导入模板", fn)
        });
      });
      UI.on(el, "click", "[data-imp]", () => wizard(refreshAll));
    }
  });
  function remindBatch(b, done) {
    const un = b.cover - b.paidN;
    const isStu = !b.targetType || b.targetType === "学生";
    const tip = isStu
      ? `将向「${esc(b.name)}」未缴的 <b class="num">${fmt(un)}</b> 名学生及家长推送缴费提醒（小程序订阅消息 + 短信），并同步班主任。`
      : `将向「${esc(b.name)}」未缴的 <b class="num">${fmt(un)}</b> 名${esc(b.targetType)}推送缴费提醒（教职工小程序 + OA 待办 + 短信）。`;
    UI.confirm(tip, () => { b.reminds++; b.remind = "已推送"; ORDERS.filter(o => o.batch === b.id && o.status === "未缴").forEach(o => o.reminds++); STORE.log(OP, "批次催缴", `${b.id} ${un} 人`); toast(`已推送 ${fmt(un)} 条缴费提醒`, "ok"); done(); }, { okText: "推送提醒" });
  }
  function openBatch(b, done) {
    const r = makeRng(b.id.charCodeAt(7) * 13 + b.cover);
    const isStu = !b.targetType || b.targetType === "学生";
    const byDept = isStu
      ? DEPTS.map(d => ({ label: d.short, value: Math.min(100, +(b.rate + (r.next() - 0.5) * 6).toFixed(1)) }))
      : ["党政办/教务/学生科", "招就/实训/总务科", "智能制造/电子信息部", "交通旅游/商管/艺教部"].map(lbl => ({ label: lbl, value: Math.min(100, +(b.rate + (r.next() - 0.5) * 5).toFixed(1)) }));
    const os = ORDERS.filter(o => o.batch === b.id);
    drawer({ title: `缴费批次 · ${esc(b.name)}`, width: 760, footer: [{ text: "关闭" }, { text: "导出未缴名单", onClick: () => { STORE.log(OP, "导出未缴名单", b.id, "成功", "姓名已脱敏"); toast("已导出未缴名单", "ok"); return false; } }, { text: "推送催缴", type: "primary", onClick: () => remindBatch(b, done) }], body: el => {
      el.innerHTML = `${steps([{ label: "导入名单", meta: b.createdAt.slice(5), state: "done" }, { label: "校验匹配", meta: "通过", state: "done" }, { label: "推送提醒", meta: `${b.reminds} 次`, state: "done" }, { label: "缴费中", meta: b.rate + "%", state: b.rate >= 99 ? "done" : "cur" }, { label: "对账归档", state: b.rate >= 99 ? "cur" : "" }])}
        <div class="mt16">${desc([["批次号", b.id], ["收费对象", tag(b.targetType || "学生", TARGET_TONE[b.targetType] || "")], ["收费项目", esc(itemOf(b.item).name)], ["覆盖人数", fmt(b.cover)], ["收费标准", b.std + " 元/人"], ["应收", yuan(b.due)], ["实收", yuan(b.paid)], ["已缴 / 未缴", `${fmt(b.paidN)} / ${fmt(b.cover - b.paidN)}`], ["截止日期", b.deadline], ["导入人", esc(b.by)], ["导入时间", b.createdAt]])}</div><div class="mt12" data-t></div>`;
      tabs(el.querySelector("[data-t]"), [
        { key: "d", label: isStu ? "专业部缴费率" : "科室 / 部门缴费率", render: x => (x.innerHTML = `<div class="mt12">${chart.hbar({ items: byDept, unit: "%", max: 100 })}</div>`) },
        { key: "o", label: `样本明细（${os.length}）`, render: x => (x.innerHTML = `<table class="tbl mt8"><thead><tr><th>对象</th><th>缴费人</th><th>班级 / 科室</th><th>金额</th><th>状态</th><th>缴费时间</th></tr></thead><tbody>${os.slice(0, 10).map(o => `<tr><td>${tag(o.targetType || "学生", TARGET_TONE[o.targetType] || "")}</td><td>${esc(o.name)}</td><td>${esc(o.cls)}</td><td class="num">${o.amount}</td><td>${tag(o.status, OST[o.status])}</td><td class="num">${o.payAt ? o.payAt.slice(5) : "—"}</td></tr>`).join("")}</tbody></table>`) },
        { key: "l", label: "操作日志", render: x => (x.innerHTML = `<div class="mt12">${timeline([{ time: b.createdAt, text: `${esc(b.by)} 导入${b.targetType || "学生"}名单 ${fmt(b.cover)} 行，校验通过` }, { time: b.createdAt.replace("10:20", "10:32"), text: isStu ? "推送缴费提醒（小程序订阅消息 + 短信）" : "推送缴费提醒（教职工小程序 + OA 待办）" }].concat((b.logs || [])).reverse())}</div>`) }
      ]);
    } });
  }
  // 导入向导：上传 → 校验 → 确认 → 推送提醒（支持学生 / 教职工 / 科室管理人员）
  function wizard(done) {
    const st = { step: 0, item: "FY08", name: "2026 年 12 月职业技能等级认定费", deadline: "2026-12-20", file: "", rows: 0, errs: [], drop: true, ch: ["小程序订阅消息", "短信"] };
    const pool = STUDENTS.slice(2, 40);
    const d = drawer({ title: "导入缴费名单", width: 760, body: el => render(el) });
    function render(el) {
      const itCur = itemOf(st.item);
      const tgt = itCur.targetType || "学生";
      const isStu = tgt === "学生";
      const S = ["上传名单", "数据校验", "确认批次", "推送提醒"].map((l, i) => ({ label: l, state: i < st.step ? "done" : i === st.step ? "cur" : "" }));
      let body = "";
      if (st.step === 0) body = `${form([{ key: "item", label: "收费项目", type: "select", required: true, options: ITEMS.filter(i => i.enabled && i.std).map(i => ({ value: i.code, label: `[${i.targetType || "学生"}] ${i.name}（${i.std} ${i.unit}）` })) }, { key: "deadline", label: "缴费截止", type: "date", required: true }, { key: "name", label: "批次名称", type: "input", required: true, full: true }], st)}
        <div class="mt16 fe-upload ${st.file ? "done" : ""}" data-up>${icon(st.file ? "file-excel-2-line" : "upload-2-line")}${st.file ? `${esc(st.file)} · ${st.rows} 行` : "点击选择 Excel 文件（.xlsx，单次不超过 10,000 行）"}</div>
        <div class="fe-tpl">模板字段：对象类型（学生/教职工/科室管理人员）、学号或工号、姓名、班级或所属科室、收费项目编码、金额、备注说明（选填）。系统自动按学籍库或教职工 OA 编制库校验匹配。</div>`;
      if (st.step === 1) { const ok = st.rows - st.errs.length; body = `<div class="fe-check"><div><span class="muted">名单行数</span><b>${st.rows}</b></div><div><span class="muted">校验通过</span><b style="color:var(--ok)">${ok}</b></div><div><span class="muted">异常行</span><b style="color:var(--danger)">${st.errs.length}</b></div><div><span class="muted">${isStu ? "已绑定家长" : "已打通 OA / 小程序"}</span><b>${isStu ? Math.round(ok * 0.94) : ok}</b></div></div>
        <div class="card mt12"><div class="card-hd"><h3>异常明细</h3><div class="row"><button class="btn sm" data-dl>${icon("download-2-line")}下载异常明细</button></div></div><div class="card-bd flush"><table class="tbl"><thead><tr><th>行号</th><th>${isStu ? "学号" : "工号"}</th><th>姓名</th><th>问题</th></tr></thead><tbody>${st.errs.map(e => `<tr><td class="num">${e.row}</td><td class="num">${e.no}</td><td>${esc(e.name)}</td><td>${tag(e.type, "danger")} <span class="muted">${esc(e.msg)}</span></td></tr>`).join("")}</tbody></table></div></div>
        <label class="chk mt12"><input type="checkbox" data-drop ${st.drop ? "checked" : ""}>剔除异常行，其余 ${ok} 行继续导入（异常行修正后可追加导入）</label>`; }
      if (st.step === 2) { const ok = st.rows - (st.drop ? st.errs.length : 0); const it = itemOf(st.item); const itTgt = it.targetType || "学生"; body = desc([["批次名称", esc(st.name)], ["收费对象", tag(itTgt, TARGET_TONE[itTgt] || "")], ["收费项目", `${esc(it.name)}（${esc(it.type)}）`], ["导入人数", ok], ["收费标准", `${it.std} ${it.unit}`], ["应收总额", yuan(ok * it.std)], ["缴费截止", st.deadline], ["收款账户", esc(it.merchant)], ["缴费入口", itTgt === "学生" ? "家长 / 学生小程序“缴费”" : itTgt === "师生通用" ? "家长/学生及教职工小程序“缴费”" : "教职工小程序“缴费” + OA 待办"], ["收费依据", esc(it.basis), true]]) + `<div class="mt12 muted" style="font-size:12px;">${icon("information-line")} 确认后生成缴费订单；资金经学校自有商户直达学校账户，T+1 自动生成对账单。</div>`; }
      if (st.step === 3) {
        const chOpts = isStu ? ["小程序订阅消息", "短信", "同步班主任"] : ["教职工小程序消息", "OA 待办提醒", "短信"];
        const defaultMsg = isStu
          ? `【河源理工学校】您的孩子有一笔「${itCur.name}」待缴，金额 ${itCur.std} 元，请于 ${st.deadline} 前在小程序“缴费”中完成支付。`
          : `【河源理工学校】您有一笔「${itCur.name}」（${tgt}）待缴，金额 ${itCur.std} 元，请于 ${st.deadline} 前在教职工小程序“缴费”中完成支付。`;
        body = st.pushed ? `<div class="empty" style="padding:30px 0;">${icon("checkbox-circle-line")}<div>批次已生成，已推送 ${st.pushed} 条缴费提醒</div></div>` : `<div class="col" style="gap:10px;"><div>选择提醒渠道（对象：${tag(tgt, TARGET_TONE[tgt] || "")}）：</div><div class="row gap16">${chOpts.map(c => `<label class="chk"><input type="checkbox" data-ch value="${c}" ${st.ch.includes(c) || chOpts.indexOf(c) < 2 ? "checked" : ""}>${c}</label>`).join("")}</div>${form([{ key: "msg", label: "提醒内容", type: "textarea", full: true, value: defaultMsg }])}</div>`;
      }
      const btns = st.step === 3 && st.pushed ? `<button class="btn primary" data-close>完成</button>` : `${st.step > 0 && !st.pushed ? `<button class="btn" data-prev>上一步</button>` : `<button class="btn" data-close>取消</button>`}<button class="btn primary" data-next>${["开始校验", "下一步", "确认生成批次", "推送提醒"][st.step]}</button>`;
      el.innerHTML = `${steps(S)}<div class="mt16">${body}</div><div class="fe-wiz-ft">${btns}</div>`;
    }
    const el = d.body;
    el.addEventListener("change", e => {
      if (e.target.matches("[data-drop]")) { st.drop = e.target.checked; render(el); return; }
      if (e.target.name === "item") {
        st.item = e.target.value;
        const it = itemOf(st.item);
        const nameInp = el.querySelector('[name="name"]');
        if (nameInp && it) { st.name = `2026 年 12 月${it.name}`; nameInp.value = st.name; }
      }
    });
    el.addEventListener("click", e => {
      if (e.target.closest("[data-up]")) {
        const it = itemOf(st.item);
        const isStu = !it.targetType || it.targetType === "学生";
        st.file = isStu ? "2026年12月职业技能等级认定名单.xlsx" : `2026年12月${it.targetType}${it.name}名单.xlsx`;
        st.rows = isStu ? 212 : it.targetType === "科室管理人员" ? 36 : 96;
        render(el); return;
      }
      if (e.target.closest("[data-dl]")) { toast("已下载异常明细", "ok"); return; }
      if (e.target.closest("[data-close]")) { d.close(); return; }
      if (e.target.closest("[data-prev]")) { st.step--; render(el); return; }
      if (!e.target.closest("[data-next]")) return;
      if (st.step === 0) {
        const f = [{ key: "item", label: "收费项目", type: "select", required: true }, { key: "deadline", label: "缴费截止", type: "date", required: true }, { key: "name", label: "批次名称", type: "input", required: true }];
        const v = readForm(el, f); if (!v) return;
        if (!st.file) { toast("请先选择 Excel 文件", "warn"); return; }
        Object.assign(st, v);
        const it = itemOf(st.item);
        const isStu = !it.targetType || it.targetType === "学生";
        st.errs = isStu
          ? [{ type: "学号不存在", msg: "学籍库中无此学号" }, { type: "金额异常", msg: "与收费标准不符" }, { type: "重复记录", msg: "与第 37 行重复" }, { type: "学籍状态", msg: "学生已休学" }, { type: "学号不存在", msg: "疑似录入错位" }, { type: "金额异常", msg: "金额为空" }].map((x, i) => ({ ...x, row: [12, 37, 58, 101, 146, 190][i], no: pool[i * 5].no.slice(0, 8) + (i % 2 ? "XX" : String(i) + "9"), name: pool[i * 5].name }))
          : [{ type: "工号不存在", msg: "OA 教职工库未匹配到该工号" }, { type: "金额异常", msg: "与项目收费标准不一致" }].map((x, i) => ({ ...x, row: [9, 24][i], no: "T20990" + (i + 1), name: i === 0 ? "林*测" : "张*误" }));
      }
      if (st.step === 2) {
        const it = itemOf(st.item); const n = st.rows - (st.drop ? st.errs.length : 0);
        const impDate = fmtDate(DATA.TODAY);
        const b = { id: "PC202612" + String.fromCharCode(66 + BATCHES.filter(x => x.month === "2026-12").length), name: st.name, item: st.item, targetType: it.targetType || "学生", month: impDate.slice(0, 7), importDate: impDate, cover: n, std: it.std, rate: 0, deadline: st.deadline, remind: "待推送", reminds: 0, due: n * it.std, paidN: 0, paid: 0, createdAt: nowStr(), by: OP, logs: [], _fresh: true };
        BATCHES.unshift(b); st.batch = b;
        STORE.log(OP, "导入缴费名单", `${b.id} [${b.targetType}] ${b.name} ${n} 行（剔除异常 ${st.drop ? st.errs.length : 0} 行）`);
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

  // ---------- 缴费明细（同样筛选置于统计上方） ----------
  PC.page("fee/detail", {
    render(el, ctx) {
      const todayStr = fmtDate(DATA.TODAY);
      const qf = { start: "2026-09-01", end: todayStr, targetType: "", batch: "", status: "", channel: "", q: "" };
      const rows = () => scoped(ORDERS).filter(o => {
        if (qf.start && o.payDate < qf.start) return false;
        if (qf.end && o.payDate > qf.end) return false;
        if (qf.targetType && qf.targetType.length && !(Array.isArray(qf.targetType) ? qf.targetType.includes(o.targetType) : o.targetType === qf.targetType)) return false;
        if (qf.batch && qf.batch.length && !(Array.isArray(qf.batch) ? qf.batch.includes(o.batch) : o.batch === qf.batch)) return false;
        if (qf.status && qf.status.length && !(Array.isArray(qf.status) ? qf.status.includes(o.status) : o.status === qf.status)) return false;
        if (qf.channel && qf.channel.length && !(Array.isArray(qf.channel) ? qf.channel.includes(o.channel) : o.channel === qf.channel)) return false;
        if (qf.q && !(o.id + o.no + o.name + o.cls).includes(qf.q)) return false;
        return true;
      });
      el.innerHTML = `
        ${PC.header({ title: "缴费明细", tags: extTag(), desc: `支持按对象类型（学生 / 教职工 / 科室管理人员）、日期与批次多选筛选全部缴费订单。当前视角：${ctx.scope.label}`, actions: `<button class="btn" data-exp>${icon("download-2-line")}导出</button>` })}
        <div class="fe-top-filter">
          <div class="fe-filter-row">
            <span class="ff">${icon("calendar-check-line")}<span>日期</span>
              <input class="input" type="date" data-d-start value="${qf.start}" style="width:136px;">
              <span class="muted">至</span>
              <input class="input" type="date" data-d-end value="${qf.end}" style="width:136px;">
            </span>
            <span class="ff"><span>对象</span><select class="select" data-d-target multiple data-multi="1" data-compact="1" data-ph="全部对象" style="width:130px;"><option>学生</option><option>教职工</option><option>科室管理人员</option></select></span>
            <span class="ff"><span>批次</span><select class="select" data-d-batch multiple data-multi="1" data-compact="1" data-ph="全部批次" style="width:190px;">${BATCHES.map(b => `<option value="${b.id}">${esc(b.name)}</option>`).join("")}</select></span>
            <span class="ff"><span>状态</span><select class="select" data-d-status multiple data-multi="1" data-compact="1" data-ph="全部状态" style="width:108px;">${Object.keys(OST).map(k => `<option>${k}</option>`).join("")}</select></span>
            <span class="ff"><span>渠道</span><select class="select" data-d-channel multiple data-multi="1" data-compact="1" data-ph="全部渠道" style="width:118px;"><option>微信小程序</option><option>现场POS</option><option>银行转账</option></select></span>
            <span class="ff"><span class="input-search">${icon("search-line")}<input class="input" data-d-q placeholder="订单号 / 学号工号 / 姓名" style="width:170px;"></span></span>
            <button class="btn sm" data-d-reset>${icon("refresh-line")}重置</button>
          </div>
        </div>
        <div data-kpi></div><div class="card" data-tbl></div>`;
      const renderKpi = () => {
        const list = rows();
        const paidList = list.filter(o => o.status === "已缴");
        const unpaidList = list.filter(o => o.status === "未缴");
        const paidAmt = paidList.reduce((s, o) => s + o.amount, 0);
        const dueAmt = list.reduce((s, o) => s + o.amount, 0);
        el.querySelector("[data-kpi]").innerHTML = kpis([
          { label: "筛选订单数", value: fmt(list.length), unit: "笔", icon: "team-line", foot: `应收 ${yuan(dueAmt)}` },
          { label: "已缴订单", value: fmt(paidList.length), unit: "笔", icon: "checkbox-circle-line", foot: `未缴 ${fmt(unpaidList.length)} 笔` },
          { label: "缴费率", value: list.length ? DATA.pct(paidList.length, list.length) : "0.0", unit: "%", icon: "pie-chart-2-line" },
          { label: "筛选区间实收", value: yuan(paidAmt), icon: "money-cny-circle-line", foot: "学校自有商户实时到账" }
        ], 4);
      };
      renderKpi();
      const t = table(el.querySelector("[data-tbl]"), {
        rowKey: "id", pageSize: 10, dataFn: rows, selectable: true,
        batchActions: [{ text: "催缴所选未缴", icon: "notification-3-line", onClick: (rs, api) => { const u = rs.filter(o => o.status === "未缴"); u.forEach(o => o.reminds++); STORE.log(OP, "催缴未缴订单", `${u.length} 条`); toast(u.length ? `已向 ${u.length} 名待缴人员按对应端推送缴费提醒` : "所选订单均已缴费", u.length ? "ok" : "info"); api.clearSelection(); } }],
        columns: [
          { title: "订单号", render: r => `<span class="num">${r.id}</span>` },
          { title: "缴费项目", render: r => `<div class="ellipsis" style="max-width:190px;">${esc(r.batchName)}</div>` },
          { title: "对象", width: 92, render: r => tag(r.targetType || "学生", TARGET_TONE[r.targetType] || "") },
          { title: "缴费人", render: r => `${esc(r.name)} <span class="muted">${r.no}</span>` },
          { title: "班级 / 科室", render: r => esc(r.cls) },
          { title: "金额", align: "right", render: r => `<span class="num">${r.amount.toFixed(2)}</span>` },
          { title: "渠道", render: r => r.channel ? `<span class="muted">${r.channel}</span>` : "—" },
          { title: "日期/时间", render: r => `<span class="num">${r.payAt ? r.payAt.slice(5) : r.payDate}</span>` },
          { title: "状态", render: r => tag(r.status, OST[r.status]) },
          { title: "对账", render: r => r.recon ? tag(r.recon, r.recon === "已对账" ? "" : "warn") : "—" },
          { title: "操作", cls: "c-ops", render: r => ops([r.status === "未缴" ? { op: "remind", text: "催缴" } : null, { op: "view", text: "详情" }]) }
        ],
        onRowClick: r => openOrder(r, () => { t.reload(); renderKpi(); }),
        onOp: (op, r) => { if (op === "remind") { r.reminds++; STORE.log(OP, "单笔催缴", `${r.id} ${r.name}`); toast(`已向 ${r.name}（${r.targetType || "学生"}）推送缴费提醒`, "ok"); t.reload(); } else openOrder(r, () => { t.reload(); renderKpi(); }); }
      });
      const upd = () => { renderKpi(); t.reload(); };
      UI.on(el, "change", "[data-d-start]", (e, i) => { qf.start = i.value; upd(); });
      UI.on(el, "change", "[data-d-end]", (e, i) => { qf.end = i.value; upd(); });
      UI.on(el, "change", "[data-d-target]", (e, s) => { qf.targetType = UI.getValues(s); upd(); });
      UI.on(el, "change", "[data-d-batch]", (e, s) => { qf.batch = UI.getValues(s); upd(); });
      UI.on(el, "change", "[data-d-status]", (e, s) => { qf.status = UI.getValues(s); upd(); });
      UI.on(el, "change", "[data-d-channel]", (e, s) => { qf.channel = UI.getValues(s); upd(); });
      UI.on(el, "input", "[data-d-q]", (e, i) => { qf.q = i.value.trim(); upd(); });
      UI.on(el, "click", "[data-d-reset]", () => {
        Object.assign(qf, { start: "2026-09-01", end: todayStr, targetType: [], batch: [], status: [], channel: [], q: "" });
        el.querySelector("[data-d-start]").value = qf.start;
        el.querySelector("[data-d-end]").value = qf.end;
        UI.setValues(el.querySelector("[data-d-target]"), [], true);
        UI.setValues(el.querySelector("[data-d-batch]"), [], true);
        UI.setValues(el.querySelector("[data-d-status]"), [], true);
        UI.setValues(el.querySelector("[data-d-channel]"), [], true);
        el.querySelector("[data-d-q]").value = "";
        upd();
      });
      UI.on(el, "click", "[data-exp]", () => { STORE.log(OP, "导出缴费明细", "缴费明细", "成功", "姓名已脱敏"); toast("已导出《缴费明细.xlsx》", "ok"); });
    }
  });
  function openOrder(o, done) {
    const tgt = o.targetType || "学生";
    const footer = o.status === "已缴" ? [{ text: "关闭" }, { text: "打印电子票据", onClick: () => { STORE.log(OP, "打印电子票据", o.id); toast("已生成电子票据 PDF", "ok"); return false; } }, { text: "退费登记", type: "danger", onClick: () => refund(o, done) }] : o.status === "未缴" ? [{ text: "关闭" }, { text: "线下收款登记", onClick: () => offline(o, done) }, { text: "催缴", type: "primary", onClick: () => { o.reminds++; STORE.log(OP, "单笔催缴", o.id); toast(`已向 ${o.name}（${tgt}）推送提醒`, "ok"); done(); } }] : [{ text: "关闭" }];
    drawer({ title: `缴费订单 · ${o.id}`, width: 760, footer, body: `
      <div class="row" style="gap:8px;margin-bottom:12px;">${tag(o.status, OST[o.status])}${tag(tgt, TARGET_TONE[tgt] || "")}${o.recon ? tag(o.recon, o.recon === "已对账" ? "" : "warn") : ""}<b style="font-size:15px;">${esc(o.batchName)} · ${yuan(o.amount)}</b></div>
      ${desc([["订单号", o.id], ["缴费批次", o.batch], ["收费对象", tag(tgt, TARGET_TONE[tgt] || "")], ["收费项目", esc(o.item)], ["金额", yuan(o.amount)], ["缴费人", `${esc(o.name)}（${o.no}）`], ["班级 / 所属科室", esc(o.cls)], ["归属部门", esc(o.dept)], ["付款人", o.payer], ["缴费渠道", o.channel], ["缴费时间", o.payAt], ["商户流水号", o.status !== "未缴" ? "4200" + o.id.slice(2, 16) : ""], ["已提醒次数", o.reminds], ["退费说明", esc(o.refund || ""), true]])}
      <div class="card mt12"><div class="card-hd"><h3>流转记录</h3></div><div class="card-bd">${timeline([{ time: BATCHES.find(b => b.id === o.batch).createdAt, text: "批次导入生成待缴订单" }].concat(o.payAt ? [{ time: o.payAt, text: `${o.payer}通过${o.channel}完成支付`, tone: "ok" }] : []).concat(o.recon === "已对账" ? [{ time: o.payAt.slice(0, 10) + " 次日 06:00", text: "T+1 自动对账一致" }] : []).concat(o.refund ? [{ time: "2026-10-12 15:00", text: `退费：${esc(o.refund)}`, tone: "warn" }] : []).reverse())}</div></div>` });
  }
  function refund(o, done) {
    const f = [{ key: "reason", label: "退费原因", type: "select", required: true, options: ["转学", "退学", "重复缴费", "项目取消", "其他"] }, { key: "amount", label: "退费金额", type: "number", required: true, value: o.amount }, { key: "note", label: "说明", type: "textarea", full: true }];
    modal({ title: `退费登记 · ${o.id}`, width: 720, body: form(f), footer: [{ text: "取消" }, { text: "提交审批", type: "primary", onClick: m => { const v = readForm(m.body, f); if (!v) return false; o.status = "已退费"; o.refund = `${v.reason}，退 ${v.amount} 元${v.note ? "；" + v.note : ""}`; STORE.log(OP, "退费登记", `${o.id} ${v.amount} 元`); toast("退费已登记，原路退回", "ok"); done(); } }] });
  }
  function offline(o, done) {
    const f = [{ key: "channel", label: "收款方式", type: "select", required: true, options: ["现场POS", "银行转账"] }, { key: "voucher", label: "凭证号", type: "input", required: true }];
    modal({ title: `线下收款登记 · ${o.id}`, width: 720, body: form(f), footer: [{ text: "取消" }, { text: "确认", type: "primary", onClick: m => { const v = readForm(m.body, f); if (!v) return false; o.status = "已缴"; o.channel = v.channel; o.payAt = nowStr(); o.payer = !o.targetType || o.targetType === "学生" ? "家长" : "本人"; o.recon = "待对账"; o.id = "WX" + o.id.slice(2); STORE.log(OP, "线下收款登记", `${o.id} ${v.voucher}`); toast("已登记收款", "ok"); done(); } }] });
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
        ${PC.header({ title: "对账催缴", tags: extTag(), desc: "T+1 自动下载商户对账单与系统订单逐笔核对；未缴名单按批次一键催缴", actions: `<button class="btn" data-run>${icon("refresh-line")}立即对账</button>` })}
        <div data-kpi></div><div class="card" data-tabs style="padding:0 16px 16px;"></div>`;
      const renderKpi = () => el.querySelector("[data-kpi]").innerHTML = kpis([
        { label: "近 20 日对账", value: RECON.length, unit: "天", icon: "calendar-check-line" },
        { label: "平账", value: RECON.filter(r => r.status !== "有差异").length, unit: "天", icon: "checkbox-circle-line" },
        { label: "待处理差异", value: RECON.filter(r => r.status === "有差异").reduce((s, r) => s + r.diff, 0), unit: "笔", icon: "error-warning-line", tone: RECON.some(r => r.status === "有差异") ? "danger" : "" },
        { label: "未缴订单", value: scoped(ORDERS).filter(o => o.status === "未缴").length, unit: "笔", icon: "notification-3-line", foot: "含学生 / 教职工 / 科室人员", tone: "warn" }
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
            filters: [{ key: "targetType", label: "对象", type: "select", options: ["学生", "教职工", "科室管理人员"], width: 120 }, { key: "batch", label: "批次", type: "select", options: BATCHES.map(x => ({ value: x.id, label: x.name })), width: 210 }, { key: "dept", label: "部门", type: "select", options: [...DEPTS.map(d => d.name), "教职工归口", "行政科室归口"], width: 140 }],
            batchActions: [{ text: "一键催缴", icon: "send-plane-line", onClick: (rs, api) => { rs.forEach(o => (o.reminds++, o.lastRemind = nowStr())); STORE.log(OP, "一键催缴", `${rs.length} 笔`); toast(`已向 ${rs.length} 名待缴人员按对应端（小程序 / OA 待办）推送提醒`, "ok"); api.clearSelection(); } }],
            columns: [
              { title: "对象", width: 92, render: r => tag(r.targetType || "学生", TARGET_TONE[r.targetType] || "") },
              { title: "缴费人", render: r => `${esc(r.name)} <span class="muted">${r.no}</span>` },
              { title: "班级 / 科室", render: r => esc(r.cls) },
              { title: "批次", render: r => `<div class="ellipsis" style="max-width:210px;">${esc(r.batchName)}</div>` },
              { title: "金额", align: "right", render: r => `<span class="num">${r.amount.toFixed(2)}</span>` },
              { title: "已提醒", align: "right", render: r => `<span class="num">${r.reminds}</span> 次` },
              { title: "最近提醒", render: r => `<span class="num muted">${r.lastRemind ? r.lastRemind.slice(5) : "—"}</span>` },
              { title: "操作", cls: "c-ops", render: () => ops([{ op: "remind", text: "催缴" }, { op: "view", text: "订单" }]) }
            ],
            onRowClick: r => openOrder(r, () => t.reload()),
            onOp: (op, r) => { if (op === "remind") { r.reminds++; r.lastRemind = nowStr(); STORE.log(OP, "单笔催缴", `${r.id} ${r.name}`); toast(`已向 ${r.name}（${r.targetType || "学生"}）推送缴费提醒`, "ok"); t.reload(); } else openOrder(r, () => t.reload()); }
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

  // ---------- 部门预算与报销审批（学校财务全流程 · 需求第 4 项） ----------
  const BUDGETS = [
    { id: "YS2026-01", year: "2026", dept: "智能制造专业部", cat: "实训设备与耗材", total: 2800000, used: 2345000, frozen: 185000, owner: "陈*国" },
    { id: "YS2026-02", year: "2026", dept: "电子信息专业部", cat: "实训室运维与教材", total: 1650000, used: 1320000, frozen: 92000, owner: "黄*涛" },
    { id: "YS2026-03", year: "2026", dept: "交通旅游专业部", cat: "汽修新能源实训经费", total: 1920000, used: 1618000, frozen: 110000, owner: "邓*勇" },
    { id: "YS2026-04", year: "2026", dept: "商务管理专业部", cat: "电商直播与教学经费", total: 980000, used: 794000, frozen: 42000, owner: "罗*芬" },
    { id: "YS2026-05", year: "2026", dept: "艺术教育专业部", cat: "幼保与实训场地经费", total: 860000, used: 712000, frozen: 36000, owner: "曾*丽" },
    { id: "YS2026-06", year: "2026", dept: "总务科", cat: "校园维修改造与水电", total: 3400000, used: 2890000, frozen: 215000, owner: "张*华" },
    { id: "YS2026-07", year: "2026", dept: "教务科 / 学生科", cat: "教研德育与竞赛补助", total: 1450000, used: 1186000, frozen: 68000, owner: "吴*平" },
    { id: "YS2026-08", year: "2026", dept: "信息中心", cat: "智慧校园与安全运维", total: 1800000, used: 1412000, frozen: 140000, owner: "陈*工" }
  ];
  const CLAIMS = [
    { id: "BX2026120401", date: "2026-12-04", dept: "智能制造专业部", applicant: "陈*国", type: "实训耗材采购", title: "12 月五轴数控铝材与刀具采购付款", amount: 46800, invoice: "数电票已验真", step: "待财务复核", status: "审批中" },
    { id: "BX2026120302", date: "2026-12-03", dept: "总务科", applicant: "张*华", type: "设施维修结算", title: "宿舍区 3-4 栋热水管道抢修结算款", amount: 18450, invoice: "数电票已验真", step: "待校领导审批", status: "审批中" },
    { id: "BX2026120103", date: "2026-12-01", dept: "教务科 / 学生科", applicant: "周*敏", type: "差旅与培训费", title: "省中职技能竞赛领队及裁判培训差旅报销", amount: 6420, invoice: "电子行程单已核", step: "财务已付款", status: "已付款" },
    { id: "BX2026112804", date: "2026-11-28", dept: "信息中心", applicant: "陈*工", type: "软件与安全运维", title: "128 台办公电脑软件正版化中期验收费", amount: 89600, invoice: "专票已验真", step: "财务已付款", status: "已付款" },
    { id: "BX2026112505", date: "2026-11-25", dept: "商务管理专业部", applicant: "罗*芬", type: "教学活动经费", title: "助农直播实训专场器材与场地布展费", amount: 12300, invoice: "数电票已验真", step: "财务已付款", status: "已付款" }
  ];

  PC.page("fee/budget", {
    render(el) {
      const f = { dept: "", status: "", q: "" };
      el.innerHTML = `
        ${PC.header({ title: "部门预算与报销审批", desc: "覆盖学校年度部门预算编制、执行预警与「申请 → 科室审核 → 财务复核 → 校领导审批 → 付款」财务内控全流程", actions: `<button class="btn primary" data-new-bx>${icon("add-line")}发起经费报销</button>` })}
        <div class="fe-top-filter">
          <div class="fe-filter-row">
            <span class="ff"><span>部门 / 专业部</span><select class="select" data-b-dept style="width:180px;"><option value="">全校全部部门</option>${BUDGETS.map(b => `<option>${esc(b.dept)}</option>`).join("")}</select></span>
            <span class="ff"><span>报销状态</span><select class="select" data-b-st style="width:120px;"><option value="">全部状态</option><option>审批中</option><option>已付款</option><option>已驳回</option></select></span>
            <span class="ff"><span class="input-search">${icon("search-line")}<input class="input" data-b-q placeholder="预算/报销事由或单号" style="width:200px;"></span></span>
            <button class="btn sm" data-b-reset>${icon("refresh-line")}重置</button>
          </div>
        </div>
        <div data-kpi></div>
        <div class="card" data-tabs></div>`;

      const filteredBudgets = () => BUDGETS.filter(b => (!f.dept || b.dept === f.dept) && (!f.q || (b.dept + b.cat).includes(f.q)));
      const filteredClaims = () => CLAIMS.filter(c => (!f.dept || c.dept === f.dept) && (!f.status || c.status === f.status) && (!f.q || (c.id + c.title + c.dept + c.applicant).includes(f.q)));

      const renderKpi = () => {
        const bs = filteredBudgets(), cs = filteredClaims();
        const tot = bs.reduce((s, b) => s + b.total, 0);
        const used = bs.reduce((s, b) => s + b.used, 0);
        const frz = bs.reduce((s, b) => s + b.frozen, 0);
        const todoN = cs.filter(c => c.status === "审批中").length;
        el.querySelector("[data-kpi]").innerHTML = kpis([
          { label: "年度预算总额", value: wan(tot), icon: "bill-line", foot: `${bs.length} 个预算归口部门` },
          { label: "已执行支出", value: wan(used), icon: "money-cny-circle-line", foot: `执行率 ${tot ? DATA.pct(used, tot) : "0.0"}%` },
          { label: "在途冻结额度", value: wan(frz), icon: "lock-line", foot: `剩余可用 ${wan(Math.max(0, tot - used - frz))}` },
          { label: "待审报销单", value: todoN, unit: "笔", icon: "survey-line", tone: todoN ? "warn" : "", foot: `审批中金额 ${wan(cs.filter(c => c.status === "审批中").reduce((s, c) => s + c.amount, 0))}` }
        ], 4);
      };
      renderKpi();

      let bt = null, ct = null;
      const reloadAll = () => { renderKpi(); bt && bt.reload(); ct && ct.reload(); };
      tabs(el.querySelector("[data-tabs]"), [
        {
          key: "claims", label: "经费报销与付款审批", badge: String(CLAIMS.filter(c => c.status === "审批中").length || ""),
          render(box) {
            ct = table(box, {
              rowKey: "id", pageSize: 10, dataFn: filteredClaims,
              columns: [
                { title: "报销单号", width: 122, render: r => `<span class="num">${r.id}</span>` },
                { title: "申请日期", width: 96, render: r => `<span class="num">${r.date}</span>` },
                { title: "申请部门 / 经办", render: r => `<b>${esc(r.dept)}</b> <span class="muted">${esc(r.applicant)}</span>` },
                { title: "费用类别", render: r => tag(r.type, "brand") },
                { title: "报销事由", render: r => esc(r.title) },
                { title: "金额", align: "right", render: r => `<span class="num" style="font-weight:600;">${yuan(r.amount)}</span>` },
                { title: "发票核验", render: r => tag(r.invoice, "ok") },
                { title: "当前环节", render: r => tag(r.step, r.status === "已付款" ? "ok" : r.status === "已驳回" ? "danger" : "accent") },
                { title: "操作", cls: "c-ops", render: r => r.status === "审批中" ? ops([{ op: "pass", text: "复核付款" }, { op: "rej", text: "退回", danger: true }]) : ops([{ op: "view", text: "详情" }]) }
              ],
              onOp: (op, r) => {
                if (op === "pass") {
                  r.status = "已付款"; r.step = "财务已付款";
                  const b = BUDGETS.find(x => x.dept === r.dept); if (b) { b.used += r.amount; b.frozen = Math.max(0, b.frozen - r.amount); }
                  const pz = { id: "PZ202612-" + pad(VOUCHERS.length + 1), date: fmtDate(DATA.TODAY), kind: "支出", subject: r.type, dept: r.dept, summary: r.title, amount: r.amount, source: "报销付款自动生单", by: OP };
                  VOUCHERS.unshift(pz);
                  STORE.emit("fee:voucher", { voucher: pz });
                  STORE.log(OP, "审批报销并付款入账", `${r.id} ${yuan(r.amount)}`);
                  toast(`报销单 ${r.id} 已付款并自动生成财务记账凭证`, "ok");
                  reloadAll();
                } else if (op === "rej") {
                  r.status = "已驳回"; r.step = "已退回补票";
                  STORE.log(OP, "退回报销单", r.id);
                  toast(`已退回报销单 ${r.id}`, "warn");
                  reloadAll();
                } else {
                  drawer({ title: `报销单详情 · ${r.id}`, width: 640, body: desc([["报销单号", r.id], ["申请日期", r.date], ["申请部门", esc(r.dept)], ["经办人", esc(r.applicant)], ["费用类别", esc(r.type)], ["报销金额", yuan(r.amount)], ["发票核验", esc(r.invoice)], ["审批进度", esc(r.step)], ["事由说明", esc(r.title), true]]), footer: [{ text: "关闭" }] });
                }
              }
            });
          }
        },
        {
          key: "budgets", label: "年度部门预算执行台账",
          render(box) {
            bt = table(box, {
              rowKey: "id", pageSize: 10, dataFn: filteredBudgets, pager: false,
              columns: [
                { title: "预算编码", width: 100, render: r => `<span class="num">${r.id}</span>` },
                { title: "部门 / 专业部", render: r => `<b>${esc(r.dept)}</b>` },
                { title: "主要支出方向", render: r => esc(r.cat) },
                { title: "年度预算", align: "right", render: r => `<span class="num">${wan(r.total)}</span>` },
                { title: "已执行", align: "right", render: r => `<span class="num">${wan(r.used)}</span>` },
                { title: "剩余可用", align: "right", render: r => `<span class="num" style="color:var(--ok)">${wan(Math.max(0, r.total - r.used - r.frozen))}</span>` },
                { title: "执行进度", width: 160, render: r => { const pct = +DATA.pct(r.used, r.total); return UI.progress(pct, pct > 90 ? "warn" : "ok"); } },
                { title: "负责人", render: r => esc(r.owner) }
              ]
            });
          }
        }
      ]);

      UI.on(el, "change", "[data-b-dept]", (e, s) => { f.dept = s.value; reloadAll(); });
      UI.on(el, "change", "[data-b-st]", (e, s) => { f.status = s.value; reloadAll(); });
      UI.on(el, "input", "[data-b-q]", (e, i) => { f.q = i.value.trim(); reloadAll(); });
      UI.on(el, "click", "[data-b-reset]", () => {
        Object.assign(f, { dept: "", status: "", q: "" });
        el.querySelector("[data-b-dept]").value = "";
        el.querySelector("[data-b-st]").value = "";
        el.querySelector("[data-b-q]").value = "";
        reloadAll();
      });
      UI.on(el, "click", "[data-new-bx]", () => {
        const fs = [
          { key: "dept", label: "申请部门", type: "select", required: true, options: BUDGETS.map(b => b.dept) },
          { key: "type", label: "费用类别", type: "select", required: true, options: ["实训耗材采购", "设施维修结算", "差旅与培训费", "办公用品采购", "学生活动经费"] },
          { key: "amount", label: "报销金额（元）", type: "number", required: true, value: 3800 },
          { key: "title", label: "报销事由", required: true, full: true, placeholder: "例：12 月教学实训耗材采购报销" }
        ];
        drawer({ title: "发起经费报销单", width: 580, body: form(fs), footer: [{ text: "取消" }, { text: "提交财务复核", type: "primary", onClick: d => {
          const v = readForm(d.body, fs); if (!v) return false;
          const id = "BX" + fmtDate(DATA.TODAY).replace(/-/g, "") + pad(CLAIMS.length + 1);
          CLAIMS.unshift({ id, date: fmtDate(DATA.TODAY), dept: v.dept, applicant: (PC.persona && PC.persona().user) || OP, type: v.type, title: v.title, amount: +v.amount, invoice: "数电票已验真", step: "待财务复核", status: "审批中" });
          const b = BUDGETS.find(x => x.dept === v.dept); if (b) b.frozen += +v.amount;
          STORE.log(OP, "发起经费报销", `${id} ${yuan(v.amount)}`);
          toast("报销单已提交，并自动冻结对应部门预算额度", "ok");
          reloadAll();
        } }] });
      });
    }
  });

  // ---------- 财务收支总账与报表（学校财务全流程 · 需求第 4 项） ----------
  const VOUCHERS = [
    { id: "PZ202612-01", date: "2026-12-04", kind: "收入", subject: "学生代收代缴汇总", dept: "财务室", summary: "12 月 4 日学生线上缴费 T+1 清算入账", amount: 40470, source: "收费对账自动生单", by: OP },
    { id: "PZ202612-02", date: "2026-12-02", kind: "收入", subject: "财政生均公用经费拨款", dept: "财务室", summary: "河源市财政局第四季度中职免学费补助与公用经费", amount: 3850000, source: "国库集中支付回单", by: OP },
    { id: "PZ202612-03", date: "2026-12-01", kind: "支出", subject: "教职工薪酬与绩效津贴", dept: "财务室", summary: "2026 年 11 月全校 386 名教职工工资及课时津贴发放", amount: 2680000, source: "银行代发回单", by: OP },
    { id: "PZ202611-18", date: "2026-11-28", kind: "支出", subject: "软件与安全运维", dept: "信息中心", summary: "128 台办公电脑软件正版化中期验收费", amount: 89600, source: "报销付款自动生单", by: OP },
    { id: "PZ202611-12", date: "2026-11-20", kind: "支出", subject: "实训设备与耗材", dept: "智能制造专业部", summary: "五轴数控实训基地秋季耗材结算款", amount: 164200, source: "合同付款单", by: OP },
    { id: "PZ202610-08", date: "2026-10-10", kind: "收入", subject: "学生住宿与教材代收", dept: "财务室", summary: "2026 秋季住宿费、教材费与保险费集中入账", amount: 5280000, source: "收费对账自动生单", by: OP },
    { id: "PZ202609-15", date: "2026-09-25", kind: "支出", subject: "校园维修改造与水电", dept: "总务科", summary: "教学楼与宿舍秋季维修改造及水电结算", amount: 642000, source: "合同付款单", by: OP }
  ];

  PC.page("fee/ledger", {
    render(el) {
      const todayStr = fmtDate(DATA.TODAY);
      const q = { start: "2026-09-01", end: todayStr, kind: "", text: "" };
      el.innerHTML = `
        ${PC.header({ title: "财务收支总账与报表", desc: "统一汇集财政拨款、学生收费入账、部门报销付款与薪酬发放记账凭证，实时核算学校收支结余并导出标准财务报表", actions: `<button class="btn" data-exp-rep>${icon("download-2-line")}导出财务月报</button><button class="btn primary" data-add-pz>${icon("add-line")}录入记账凭证</button>` })}
        <div class="fe-top-filter">
          <div class="fe-filter-row">
            <span class="ff">${icon("calendar-check-line")}<span>记账日期</span>
              <input class="input" type="date" data-l-start value="${q.start}" style="width:136px;">
              <span class="muted">至</span>
              <input class="input" type="date" data-l-end value="${q.end}" style="width:136px;">
            </span>
            <span class="ff"><span>收支方向</span><select class="select" data-l-kind style="width:110px;"><option value="">全部</option><option>收入</option><option>支出</option></select></span>
            <span class="ff"><span class="input-search">${icon("search-line")}<input class="input" data-l-q placeholder="凭证号 / 科目 / 摘要" style="width:200px;"></span></span>
            <button class="btn sm" data-l-reset>${icon("refresh-line")}重置</button>
          </div>
        </div>
        <div data-kpi></div>
        <div class="card" data-tbl></div>`;

      const list = () => VOUCHERS.filter(v => {
        if (q.start && v.date < q.start) return false;
        if (q.end && v.date > q.end) return false;
        if (q.kind && v.kind !== q.kind) return false;
        if (q.text && !(v.id + v.subject + v.summary + v.dept).includes(q.text)) return false;
        return true;
      });
      const renderKpi = () => {
        const L = list();
        const inc = L.filter(x => x.kind === "收入").reduce((s, x) => s + x.amount, 0);
        const exp = L.filter(x => x.kind === "支出").reduce((s, x) => s + x.amount, 0);
        const bal = inc - exp;
        el.querySelector("[data-kpi]").innerHTML = kpis([
          { label: "区间凭证总数", value: L.length, unit: "张", icon: "file-list-3-line", foot: "含收费对账与报销自动生单" },
          { label: "期间总收入", value: wan(inc), icon: "money-cny-circle-line", foot: "财政拨款 + 学生收费入账" },
          { label: "期间总支出", value: wan(exp), icon: "bill-line", foot: "薪酬 + 预算报销 + 运维支出" },
          { label: "当前收支结余", value: (bal >= 0 ? "+" : "-") + wan(Math.abs(bal)), icon: "pie-chart-2-line", tone: bal >= 0 ? "" : "danger", foot: "实时汇总记账口径" }
        ], 4);
      };
      renderKpi();
      const t = table(el.querySelector("[data-tbl]"), {
        rowKey: "id", pageSize: 10, dataFn: list,
        columns: [
          { title: "凭证字号", width: 118, render: r => `<span class="num">${r.id}</span>` },
          { title: "记账日期", width: 96, render: r => `<span class="num">${r.date}</span>` },
          { title: "方向", width: 72, render: r => tag(r.kind, r.kind === "收入" ? "ok" : "accent") },
          { title: "会计科目", render: r => `<b>${esc(r.subject)}</b>` },
          { title: "归口部门", render: r => esc(r.dept) },
          { title: "摘要", render: r => esc(r.summary) },
          { title: "金额", align: "right", render: r => `<span class="num" style="font-weight:600;color:${r.kind === "收入" ? "var(--ok)" : "var(--fg)"}">${r.kind === "收入" ? "+" : "-"}${yuan(r.amount)}</span>` },
          { title: "生单来源", render: r => `<span class="muted">${esc(r.source)}</span>` }
        ]
      });
      const upd = () => { renderKpi(); t.reload(); };
      const offV = STORE.on("fee:voucher", () => { if (!el.isConnected) { offV(); return; } upd(); });
      UI.on(el, "change", "[data-l-start]", (e, i) => { q.start = i.value; upd(); });
      UI.on(el, "change", "[data-l-end]", (e, i) => { q.end = i.value; upd(); });
      UI.on(el, "change", "[data-l-kind]", (e, s) => { q.kind = s.value; upd(); });
      UI.on(el, "input", "[data-l-q]", (e, i) => { q.text = i.value.trim(); upd(); });
      UI.on(el, "click", "[data-l-reset]", () => {
        Object.assign(q, { start: "2026-09-01", end: todayStr, kind: "", text: "" });
        el.querySelector("[data-l-start]").value = q.start;
        el.querySelector("[data-l-end]").value = q.end;
        el.querySelector("[data-l-kind]").value = "";
        el.querySelector("[data-l-q]").value = "";
        upd();
      });
      UI.on(el, "click", "[data-exp-rep]", () => { STORE.log(OP, "导出学校财务收支月报", `${q.start} 至 ${q.end}`); toast("已导出《学校财务收支总账与月度报表.xlsx》", "ok"); });
      UI.on(el, "click", "[data-add-pz]", () => {
        const fs = [
          { key: "date", label: "记账日期", type: "date", required: true, value: todayStr },
          { key: "kind", label: "收支方向", type: "radio", options: ["收入", "支出"], value: "支出" },
          { key: "subject", label: "会计科目", required: true, placeholder: "例：办公经费 / 专项补助收入" },
          { key: "dept", label: "归口部门", type: "select", options: ["财务室"].concat(BUDGETS.map(b => b.dept)) },
          { key: "amount", label: "金额（元）", type: "number", required: true, value: 10000 },
          { key: "summary", label: "凭证摘要", required: true, full: true }
        ];
        drawer({ title: "录入财务记账凭证", width: 580, body: form(fs), footer: [{ text: "取消" }, { text: "记账入册", type: "primary", onClick: d => {
          const v = readForm(d.body, fs); if (!v) return false;
          const id = "PZ202612-" + pad(VOUCHERS.length + 1);
          VOUCHERS.unshift({ id, date: v.date, kind: v.kind, subject: v.subject, dept: v.dept, summary: v.summary, amount: +v.amount, source: "财务手工制单", by: OP });
          STORE.log(OP, "录入财务记账凭证", `${id} ${v.kind} ${yuan(v.amount)}`);
          toast("记账凭证已入账", "ok"); upd();
        } }] });
      });
    }
  });
})();
