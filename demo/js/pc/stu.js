/* =========================================================
   PC · 学生管理（stu/*）
   学籍档案 → 一人一档（考勤门禁 / 德育时间线 / 成绩 / 宿舍 / 实习 / 假条 / 心理 / 缴费）
   班级管理 · 学籍异动（审批流）· 家长绑定 · 学业报告单
   ========================================================= */
(function () {
  "use strict";
  const { icon, esc, tag, kpis, card, table, ops, drawer, modal, desc, timeline, steps, form, readForm, toast, chart } = UI;
  const { SCHOOL, fmt, PERSONS, CLASSES, STUDENTS, DEPTS, makeRng, maskName, genName, maskPhone, fmtDate, daysAgo, pad } = DATA;
  const D = DOMAIN;
  const ME = PERSONS.officer.name;
  const nowStr = () => { const d = new Date(); return `${fmtDate(DATA.TODAY)} ${pad(d.getHours())}:${pad(d.getMinutes())}`; };
  const clsOf = n => CLASSES.find(c => c.name === n) || NEW_CLASSES.find(c => c.name === n);
  const htOf = n => { const c = clsOf(n); return c ? c.headTeacher : "—"; };
  const stuOf = no => STUDENTS.find(s => s.no === no);
  const rngFor = no => makeRng((+String(no).replace(/\D/g, "").slice(-7) || 7) * 31 + 11);
  const pts = p => `<b class="num" style="color:var(${p < 0 ? "--danger" : "--ok"})">${p > 0 ? "+" : ""}${p}</b>`;
  const XG = () => window.XG || {};
  const handled = new WeakSet();
  const takeParam = ctx => { if (!ctx.params || handled.has(ctx.params)) return false; handled.add(ctx.params); return true; };
  function listen(el, evts, fn) { evts.split(" ").forEach(ev => { const off = STORE.on(ev, p => { if (!el.isConnected) { off(); return; } fn(p, ev); }); }); }
  const btnExp = `<button class="btn" data-exp>${icon("download-2-line")}导出</button>`;
  function bindExport(el, name, masked = "身份证号、手机号已脱敏") { UI.on(el, "click", "[data-exp]", () => { STORE.log(ME, "导出" + name, name, "成功", masked); toast(`已导出《${name}.xlsx》（${masked}）`, "ok"); }); }
  const STATUS_TONE = { "在校": "ok", "在岗实习": "brand", "休学": "warn", "保留学籍": "warn", "退学": "danger", "转学": "" };
  const NEW_CLASSES = [];
  const S = PERSONS.student, A = PERSONS.alertStudent;
  const isKey = no => no === S.no || no === A.no;

  UI.style("stu", `
    .stu-hd{display:flex;align-items:center;gap:16px;}
    .stu-hd .grow{min-width:0;}
    .stu-hd-acts{display:flex;gap:8px;align-self:flex-start;}
    .stu-strip{display:grid;grid-template-columns:repeat(6,minmax(0,1fr));border-top:1px solid var(--line-2);}
    .stu-strip > div{padding:10px 16px;border-right:1px solid var(--line-2);}
    .stu-strip > div:last-child{border-right:0;}
    .stu-strip .k{font-size:12px;color:var(--fg-3);}
    .stu-strip .v{font-size:18px;font-weight:600;font-family:var(--font-num);margin-top:2px;}
    .stu-strip .v small{font-size:12px;color:var(--fg-3);font-weight:400;margin-left:2px;}
    .stu-sec{font-weight:600;font-size:13px;margin:16px 0 8px;display:flex;align-items:center;gap:8px;}
    .stu-sec::before{content:"";width:3px;height:13px;background:var(--brand);border-radius:1px;}
    .stu-sec:first-child{margin-top:0;}
    .stu-mini{width:100%;border-collapse:collapse;font-size:13px;}
    .stu-mini th{background:var(--surface-2);color:var(--fg-2);font-weight:600;text-align:left;padding:7px 10px;border-bottom:1px solid var(--line);white-space:nowrap;}
    .stu-mini td{padding:7px 10px;border-bottom:1px solid var(--line-2);}
    .stu-mini .r{text-align:right;}
    .stu-mini tr.bad td{background:var(--danger-50);}
    .stu-lock{display:flex;flex-direction:column;align-items:center;gap:10px;padding:48px 16px;color:var(--fg-2);font-size:13px;text-align:center;}
    .stu-lock > .ico{font-size:36px;color:var(--fg-4);}
    .stu-note{display:flex;align-items:center;gap:10px;padding:10px 14px;border:1px solid var(--brand-100);background:var(--brand-50);border-radius:var(--r-pc);font-size:13px;}
    .stu-note > .ico{color:var(--brand);font-size:16px;flex:none;}
    .stu-note.warn{border-color:#F7D6B8;background:var(--accent-50);} .stu-note.warn > .ico{color:var(--accent);}
    .stu-pane{padding:16px;}
    .stu-picker .tn .muted{font-size:12px;margin-left:auto;}
    .stu-rp td,.stu-rp th{border:1px solid var(--line);padding:6px 10px;font-size:13px;}
    .stu-rp{width:100%;border-collapse:collapse;margin:6px 0;}
    .stu-rp th{background:var(--surface-2);font-weight:600;text-align:center;}
    .stu-rp td.c{text-align:center;}
    .stu-sign{display:flex;justify-content:space-between;margin-top:28px;color:var(--fg-2);}
  `);

  /* ---------------- 档案派生数据（固定种子） ---------------- */
  const PUB = ["语文", "数学", "英语", "思想政治", "历史", "体育与健康", "信息技术"];
  const PRO = {
    "数控技术应用": ["机械制图", "机械基础", "数控车削编程与加工", "CAD/CAM 应用"], "汽车运用与维修": ["汽车发动机构造与维修", "汽车电气设备", "汽车底盘构造与维修", "汽车维护"],
    "工业机器人技术应用": ["电工电子技术", "工业机器人编程", "PLC 应用技术", "机械制图"], "计算机网络技术": ["网络设备配置", "Linux 操作系统", "综合布线", "网页设计"],
    "电子商务": ["电子商务基础", "网店运营", "商品拍摄与图片处理", "客户服务"], "幼儿保育": ["幼儿卫生保健", "幼儿心理", "幼儿游戏与活动指导", "乐理与视唱"]
  };
  const termsFor = s => { const g = +String(s.grade).slice(2, 4); const all = ["2024–2025 学年第一学期", "2024–2025 学年第二学期", "2025–2026 学年第一学期", "2025–2026 学年第二学期", "2026–2027 学年第一学期"]; return all.slice(g === 24 ? 0 : g === 25 ? 2 : 4); };
  function gradesFor(s, term) {
    const rng = makeRng((+String(s.no).slice(-6) || 3) + term.length * 17 + term.charCodeAt(5) * 3 + term.charCodeAt(12));
    const lvl = s.no === S.no ? 8 : s.no === A.no ? -6 : rng.int(-4, 4);
    const cur = term.startsWith("2026–2027");
    const pro = PRO[s.major] || ["专业基础", "专业核心课程", "专业技能实训", "职业素养"];
    const list = (cur ? PUB.slice(0, 4) : PUB.slice(0, 5)).concat(pro.slice(0, cur ? 3 : 4));
    return list.map(c => {
      const ps = Math.max(55, Math.min(98, 80 + lvl + rng.int(-8, 10)));
      const ex = Math.max(38, Math.min(99, 74 + lvl * 1.4 + rng.int(-14, 16)) | 0);
      const total = Math.round(ps * 0.4 + ex * 0.6);
      return { course: c, type: PUB.includes(c) ? "公共基础" : "专业课", credit: PUB.includes(c) ? 2 : rng.pick([3, 4]), ps, ex: cur ? null : ex, total: cur ? null : total, mid: cur ? Math.max(45, Math.min(98, 76 + lvl + rng.int(-12, 14))) : null, makeup: !cur && total < 60 ? (rng.chance(0.8) ? "补考通过" : "待补考") : "" };
    });
  }
  function gateLog(s) {
    const rng = rngFor(s.no), rows = [];
    const board = s.dorm && s.dorm !== "走读";
    for (let d = 0; d < 12; d++) {
      const day = daysAgo(d); const wd = day.getDay(); const date = fmtDate(day);
      if (wd === 0 || wd === 6) { if (board && d < 9 && rng.chance(0.3)) rows.push({ time: `${date} 10:${pad(rng.int(0, 59))}`, place: "宿舍 " + s.dorm.replace(/\d{3}$/, "栋").replace("栋栋", "栋"), dir: "出", way: "人脸", ok: "正常" }); continue; }
      const late = s.no === A.no ? d === 2 || d === 9 : rng.chance(0.04);
      if (board) rows.push({ time: `${date} 06:${pad(rng.int(38, 55))}`, place: `宿舍门禁 · ${s.dorm.split("栋")[0]}栋`, dir: "出", way: "人脸", ok: "正常" });
      else rows.push({ time: `${date} 07:${pad(rng.int(12, 35))}`, place: "校门闸机 · 南门", dir: "入", way: "人脸", ok: "正常" });
      rows.push({ time: `${date} 07:${late ? (s.no === A.no && d === 2 ? "52" : pad(rng.int(51, 58))) : pad(rng.int(18, 42))}`, place: "教学区闸机 · 崇德楼", dir: "入", way: "人脸", ok: late ? "迟到" : "正常" });
      if (s.no === S.no && d === 0) { rows.push({ time: `${date} 14:10`, place: "校门闸机 · 南门", dir: "出", way: "人脸 + 电子假条", ok: "假条放行", leave: "QJ2026120401" }); continue; }
      if (d === 0) continue;
      if (board) {
        if (s.no === A.no && d === 1) rows.push({ time: `${date} 22:30`, place: `宿舍门禁 · 5栋`, dir: "入", way: "—", ok: "未归寝", alert: "YJ20261204001" });
        else rows.push({ time: `${date} 21:${pad(rng.int(5, 45))}`, place: `宿舍门禁 · ${s.dorm.split("栋")[0]}栋`, dir: "入", way: "人脸", ok: "正常" });
      } else rows.push({ time: `${date} 17:${pad(rng.int(35, 58))}`, place: "校门闸机 · 南门", dir: "出", way: "人脸", ok: "正常" });
    }
    return rows.sort((a, b) => b.time.localeCompare(a.time));
  }
  function basicFor(s) {
    const rng = rngFor(s.no);
    const parentNames = { [S.no]: [PERSONS.parent.name, PERSONS.parent.rel, PERSONS.parent.phone], [A.no]: ["陈*平", "父亲", "136****2207"] };
    const pn = parentNames[s.no] || [s.name[0] + "*" + rng.pick(["强", "华", "平", "芳", "英", "军", "梅"]), rng.pick(["父亲", "母亲", "母亲", "祖父"]), maskPhone(rng)];
    const year = 2000 + +String(s.grade).slice(2, 4);
    return {
      birth: `${year - 15 - rng.int(0, 1)}-${pad(rng.int(1, 12))}-${pad(rng.int(1, 28))}`, nation: rng.weighted([["汉族", 92], ["客家（汉族）", 0], ["瑶族", 4], ["畲族", 4]]), politics: rng.chance(0.6) ? "共青团员" : "群众",
      idcard: `4416${pad(rng.int(2, 32))}**********${rng.int(1000, 9999)}`, xjh: `G4416${year}${String(rng.int(100000, 999999))}`, enroll: `${year}-09`, level: (DEPTS.find(d => d.name === s.dept) || { items: [] }).items.find(i => i.name === s.major)?.level || "全日制",
      aid: rng.weighted([["国家免学费", 80], ["国家免学费 + 国家助学金", 20]]), address: `河源市${s.origin}${rng.pick(["新江街道", "仙塘镇", "老隆镇", "紫城镇", "阳明镇", "黄田镇"])}****`,
      parent: s.parentName || pn[0], rel: pn[1], pphone: s.phone || pn[2], emergency: `${rng.pick(["叔叔", "姑姑", "舅舅"])} ${maskPhone(rng)}`, bed: s.no === S.no ? S.bed : s.dorm === "走读" ? "—" : rng.int(1, 6) + "号床",
      addressReal: s.address || ""
    };
  }

  /* ---------------- 学籍档案 ---------------- */
  PC.page("stu/list", {
    render(el, ctx) {
      const all = () => PC.scopeFilter(STUDENTS);
      const grades = ["2026级", "2025级", "2024级"];
      el.innerHTML = `
        ${PC.header({ title: "学籍档案", desc: `数据来源：中职学籍系统同步（每日 02:00），在校生口径 ${fmt(SCHOOL.students)} 人；列表为演示样本，点击任一学生打开一人一档`, actions: `<button class="btn" data-import>${icon("file-excel-2-line")}Excel 导入</button>${btnExp}<button class="btn primary" data-add>${icon("user-add-line")}新增学生</button>` })}
        <div data-kpi></div>
        <div class="card" data-tbl></div>`;
      const renderKpi = () => {
        const n = PC.scopeNum, R = all();
        el.querySelector("[data-kpi]").innerHTML = kpis([
          { label: "在籍学生", value: fmt(n(SCHOOL.students)), unit: "人", icon: "user-3-line", foot: `当前视角：${ctx.scope.label}` },
          { label: "住校生", value: fmt(n(SCHOOL.boarders)), unit: "人", icon: "hotel-bed-line", foot: `住校率 ${DATA.pct(SCHOOL.boarders, SCHOOL.students)}%` },
          { label: "在岗实习", value: fmt(n(SCHOOL.internsOnDuty)), unit: "人", icon: "briefcase-4-line", foot: "2024 级" },
          { label: "休学 / 保留学籍", value: R.filter(s => s.status === "休学" || s.status === "保留学籍").length, unit: "人", icon: "pause-circle-line".replace("pause-circle-line", "time-line"), foot: "样本统计" },
          { label: "家长绑定率", value: R.length ? (R.filter(s => s.parentBound).length / R.length * 100).toFixed(1) : "0", unit: "%", icon: "parent-line", foot: "微信公众号绑定" }
        ], 5);
      };
      renderKpi();
      const t = table(el.querySelector("[data-tbl]"), {
        rowKey: "no", selectable: true, pageSize: 10, dataFn: all,
        filters: [
          { key: "q", placeholder: "姓名 / 学号", width: 180, match: (r, v) => (r.name + r.no + (r.fullName || "")).includes(v) },
          { key: "dept", label: "专业部", type: "select", options: DEPTS.map(d => d.name), width: 150 },
          { key: "grade", label: "年级", type: "select", options: grades, width: 100 },
          { key: "status", label: "学籍状态", type: "select", options: ["在校", "在岗实习", "休学", "保留学籍", "退学"], width: 110 }
        ],
        batchActions: [
          { text: "批量调班", icon: "exchange-line", onClick: (rows, api) => batchMove(rows, api) },
          { text: "导出所选", icon: "download-2-line", onClick: rows => { STORE.log(ME, "导出学籍档案", `${rows.length} 人`, "成功", "身份证号、手机号已脱敏"); toast(`已导出 ${rows.length} 人档案（敏感字段已脱敏）`, "ok"); } }
        ],
        columns: [
          { title: "学号", render: r => `<span class="num">${esc(r.no)}</span>` },
          { title: "姓名", render: r => `<b>${esc(r.name)}</b>${isKey(r.no) ? "" : ""}` },
          { title: "性别", width: 54, render: r => esc(r.gender) },
          { title: "班级", render: r => esc(r.cls) },
          { title: "专业部", render: r => `<span class="muted">${esc(r.dept)}</span>` },
          { title: "宿舍", render: r => r.dorm === "走读" ? `<span class="muted">走读</span>` : `<span class="num">${esc(r.dorm)}</span>` },
          { title: "学籍状态", render: r => tag(r.status, STATUS_TONE[r.status] || "") },
          { title: "德育分", align: "right", render: r => `<b class="num" style="${r.moral < 85 ? "color:var(--accent)" : ""}">${r.moral}</b>` },
          { title: "家长绑定", render: r => r.parentBound ? tag("已绑定", "ok") : tag("未绑定") },
          { title: "一卡通", render: r => r.card === "正常" ? `<span class="muted">正常</span>` : tag(r.card, "warn") },
          { title: "操作", cls: "c-ops", render: () => ops([{ op: "profile", text: "一人一档" }, { op: "edit", text: "编辑" }]) }
        ],
        onRowClick: r => PC.go("stu/profile", { no: r.no }),
        onOp: (op, r) => op === "edit" ? editStudent(r, () => t.reload()) : PC.go("stu/profile", { no: r.no })
      });
      if (ctx.params.q) t.setFilter("q", ctx.params.q);
      function batchMove(rows, api) {
        const allowCls = PC.perm.allowedClasses();
        if (allowCls.length <= 1) { toast("当前仅管辖单个班级，跨班调动请提交专业部主任或学生科办理", "warn"); return; }
        const f = [{ key: "cls", label: "调入班级", type: "select", required: true, placeholder: "请选择", options: allowCls.map(c => c.name) }, { key: "reason", label: "调班原因", type: "textarea", full: true, required: true }];
        modal({ title: `批量调班（${rows.length} 人）`, width: 720, body: form(f), footer: [{ text: "取消" }, { text: "确认调班", type: "primary", onClick: m => { const v = readForm(m.body, f); if (!v) return false; const pe = PC.perm.allowClass(v.cls); if (pe) { toast(pe, "danger"); return false; } const c = clsOf(v.cls); rows.forEach(s => { s.cls = c.name; s.dept = c.dept; s.major = c.major; s.grade = c.grade; s.deptShort = c.deptShort; }); STORE.log(ME, "批量调班", `${rows.length} 人 → ${c.name}`, "成功", v.reason); STORE.emit("stu:update", {}); toast(`已将 ${rows.length} 人调入 ${c.name}，班主任与宿舍名单同步更新`, "ok"); api.clearSelection(); } }] });
      }
      UI.on(el, "click", "[data-add]", () => editStudent(null, () => { t.reload(); renderKpi(); }));
      UI.on(el, "click", "[data-import]", () => openImport(() => { t.reload(); renderKpi(); }));
      listen(el, "stu:update enroll:update moral:add moral:update", () => { t.reload(); renderKpi(); });
      bindExport(el, "学籍档案");
    }
  });
  function stuFields() {
    const allowCls = PC.perm.allowedClasses();
    const lockedCls = PC.scope.level === "class" ? PC.scope.cls : "";
    return [
      { key: "fullName", label: "姓名", type: "input", required: true }, { key: "gender", label: "性别", type: "radio", options: ["男", "女"], value: "男" },
      { key: "no", label: "学号", type: "input", required: true, hint: "与学籍系统学号一致" },
      { key: "cls", label: "班级", type: "select", required: true, placeholder: "请选择", options: allowCls.map(c => c.name), value: lockedCls || (allowCls.length === 1 ? allowCls[0].name : ""), hint: lockedCls ? `班主任权限已锁定：仅允许录入「${lockedCls}」` : PC.scope.level === "dept" ? `专业部权限：仅限「${PC.scope.dept}」下属班级` : "" },
      { key: "dorm", label: "宿舍", type: "input", placeholder: "例：5栋402，走读填“走读”" }, { key: "status", label: "学籍状态", type: "select", options: ["在校", "在岗实习", "休学", "保留学籍"] },
      { key: "origin", label: "生源地", type: "select", options: ["源城区", "东源县", "龙川县", "紫金县", "和平县", "连平县", "江东新区", "市直"] }, { key: "phone", label: "联系电话", type: "input" },
      { key: "idcard", label: "身份证号", type: "input", full: true, hint: "保存后仅显示前 6 位与后 4 位" }
    ];
  }
  function editStudent(s, onDone) {
    const f = stuFields(); const isNew = !s;
    const notice = PC.perm.bannerText("学生学籍");
    drawer({ title: isNew ? "新增学生" : `编辑档案 · ${s.name}`, width: 760, body: (notice ? `<div class="stu-note warn mb12">${icon("shield-keyhole-line")}<span>${esc(notice)}</span></div>` : "") + form(f, s ? { ...s, fullName: s.name } : { status: "在校", cls: PC.scope.level === "class" ? PC.scope.cls : "" }), footer: [{ text: "取消" }, { text: "保存", type: "primary", onClick: d => {
      const v = readForm(d.body, f); if (!v) return false;
      const pe = PC.perm.allowClass(v.cls);
      if (pe) { STORE.log(ME, "拦截越权录入学生", `${v.fullName} → ${v.cls}`, "已拦截", pe); toast(pe, "danger"); return false; }
      if (isNew && stuOf(v.no)) { toast("学号已存在", "warn"); return false; }
      const c = clsOf(v.cls);
      const obj = { name: isNew || v.fullName !== s.name ? maskName(v.fullName) : s.name, gender: v.gender, cls: c.name, dept: c.dept, deptShort: c.deptShort, major: c.major, grade: c.grade, dorm: v.dorm || "走读", status: v.status, origin: v.origin, phone: v.phone ? v.phone.replace(/^(\d{3})\d{4}(\d{4})$/, "$1****$2") : (s && s.phone) || "" };
      if (isNew) STUDENTS.unshift({ no: v.no, fullName: v.fullName, moral: 100, parentBound: false, card: "未激活", psych: "正常", ...obj });
      else Object.assign(s, obj);
      STORE.log(ME, isNew ? "新增学生档案" : "修改学生档案", `${obj.name}（${v.no}）`, "成功", "身份证号脱敏存储");
      STORE.emit("stu:update", {}); toast(isNew ? "已新增，统一身份账号与一卡通将自动开通" : "档案已保存", "ok"); onDone && onDone();
    } }] });
  }
  function openImport(onDone) {
    const allowed = PC.perm.allowedClasses();
    const pool = allowed.filter(c => c.grade === "2026级");
    const usePool = pool.length ? pool : allowed;
    const sampleCls = (usePool[0] || CLASSES[0]).name;
    const sampleCls2 = (usePool[1] || usePool[0] || CLASSES[0]).name;
    const outClsObj = CLASSES.find(c => PC.perm.allowClass(c.name));
    const cols = [
      { key: "no", label: "学号", required: true, width: 120, note: "8-12位学籍学号，系统内唯一不可重复", example: "2026018801" },
      { key: "fullName", label: "姓名", required: true, width: 90, note: "学生真实姓名，入库后前端按脱敏策略展示", example: "林嘉豪", aliases: ["学生姓名"] },
      { key: "gender", label: "性别", required: true, width: 64, note: "男 / 女", example: "男" },
      { key: "cls", label: "班级", required: true, width: 120, note: PC.scope.level === "class" ? `权限限定：仅允许填写「${PC.scope.cls}」` : PC.scope.level === "dept" ? `权限限定：仅限「${PC.scope.dept}」下属班级` : "须与系统内班级名称完全一致，如：" + sampleCls, example: sampleCls },
      { key: "dorm", label: "宿舍", width: 100, note: "填楼栋房号（如 5栋402）或“走读”", example: "5栋402" },
      { key: "status", label: "学籍状态", width: 90, note: "在校 / 在岗实习 / 休学 / 保留学籍，默认在校", example: "在校" },
      { key: "origin", label: "生源地", width: 90, note: "源城区/东源县/龙川县/紫金县/和平县/连平县/江东新区/市直", example: "源城区" },
      { key: "phone", label: "联系电话", width: 115, note: "11位手机号（选填）", example: "13800138801" },
      { key: "idcard", label: "身份证号", width: 165, note: "18位身份证号，SM4加密存储", example: "441602201008152316" },
      { key: "parent", label: "监护人姓名", width: 95, note: "填写后自动初始化家长绑定记录", example: "林志强", aliases: ["监护人"] },
      { key: "parentPhone", label: "监护人电话", width: 115, note: "11位手机号，用于家长绑定验证", example: "13900139901", aliases: ["家长电话"] }
    ];
    UI.excelImport({
      title: "批量导入学生（Excel）",
      fileName: PC.scope.level === "class" ? `${PC.scope.cls}_学生导入模板` : "学籍档案_学生导入模板",
      scopeSubject: "学生档案",
      desc: "下载标准学生导入模板并按规范填写后上传，系统自动校验学号唯一性、数据权限范围与证件格式，入库后同步初始化一卡通与家长绑定信息。",
      columns: cols,
      templateSamples: [
        { no: "2026018801", fullName: "林嘉豪", gender: "男", cls: sampleCls, dorm: "5栋402", status: "在校", origin: "源城区", phone: "13800138801", idcard: "441602201008152316", parent: "林志强", parentPhone: "13900139901" },
        { no: "2026018802", fullName: "陈思琪", gender: "女", cls: sampleCls2, dorm: "3栋218", status: "在校", origin: "东源县", phone: "13800138802", idcard: "44162520101106452X", parent: "陈丽华", parentPhone: "13900139902" }
      ],
      demoFileName: PC.scope.level === "class" ? `${PC.scope.cls}_学生导入名单.xlsx` : "2026级新生插班生学籍名单.xlsx",
      demoRows: () => {
        const rng = makeRng(2026120 + STUDENTS.length);
        const list = Array.from({ length: 8 }, (_, i) => {
          const c = rng.pick(usePool);
          const full = genName(rng);
          const no = `2026${String(DEPTS.findIndex(d => d.name === c.dept) + 1).padStart(2, "0")}${String(8900 + STUDENTS.length + i).slice(-4)}`;
          return {
            no, fullName: full, gender: rng.chance(0.55) ? "男" : "女",
            cls: i === 6 ? (outClsObj ? outClsObj.name : "26数控99班") : c.name,
            dorm: rng.chance(0.8) ? `${rng.int(1, 6)}栋${rng.int(101, 520)}` : "走读",
            status: "在校", origin: rng.pick(["源城区", "东源县", "龙川县", "紫金县"]),
            phone: `138${String(10000000 + rng.int(0, 89999999))}`,
            idcard: i === 3 ? "441602201099" : `44160220100${rng.int(1, 9)}${pad(rng.int(1, 28))}${rng.int(1000, 9999)}`,
            parent: full[0] + rng.pick(["志强", "丽华", "建国", "秀英"]),
            parentPhone: `139${String(10000000 + rng.int(0, 89999999))}`
          };
        });
        return list;
      },
      validate(r, { seen }) {
        const errs = [];
        if (r.no) {
          if (stuOf(r.no)) errs.push("学号已存在");
          else if (seen.has(r.no)) errs.push("表格内学号重复");
          else seen.add(r.no);
        }
        if (r.gender && !["男", "女"].includes(r.gender)) errs.push("性别须为男/女");
        if (r.cls) {
          const ce = PC.perm.allowClass(r.cls);
          if (ce) errs.push(ce);
        }
        if (r.idcard && !/^\d{17}[\dXx]$/.test(r.idcard)) errs.push("身份证号格式应为18位");
        if (r.phone && !/^1\d{10}$/.test(r.phone)) errs.push("学生手机号须为11位");
        if (r.parentPhone && !/^1\d{10}$/.test(r.parentPhone)) errs.push("监护人电话须为11位");
        return errs;
      },
      onTemplateDownload: fn => STORE.log(ME, "下载学生导入模板", fn),
      onCommit(validRows, { fileName, badCount }) {
        validRows.forEach(r => {
          const c = clsOf(r.cls) || CLASSES[0];
          const maskedPhone = r.phone ? r.phone.replace(/^(\d{3})\d{4}(\d{4})$/, "$1****$2") : "";
          const hasParent = !!(r.parent && r.parentPhone);
          const stu = {
            no: r.no, fullName: r.fullName, name: maskName(r.fullName), gender: r.gender || "男",
            dept: c.dept, deptShort: c.deptShort, cls: c.name, major: c.major, grade: c.grade,
            dorm: r.dorm || "走读", moral: 100, parentBound: hasParent, card: "未激活",
            status: ["在校", "在岗实习", "休学", "保留学籍"].includes(r.status) ? r.status : "在校",
            phone: maskedPhone, origin: r.origin || "源城区", psych: "正常"
          };
          STUDENTS.unshift(stu);
          if (hasParent) {
            BIND[r.no] = {
              no: r.no, sname: stu.name, cls: stu.cls, dept: stu.dept,
              parent: maskName(r.parent), rel: "父亲",
              phone: r.parentPhone.replace(/^(\d{3})\d{4}(\d{4})$/, "$1****$2"),
              status: "已绑定", at: fmtDate(DATA.TODAY), way: "Excel 批量导入", second: "",
              logs: [{ time: nowStr(), text: `${ME} 随学籍批量导入初始化绑定` }]
            };
          }
        });
        STORE.log(ME, "Excel 批量导入学生", `${validRows.length} 人（${fileName}）`, "成功", "身份证号、手机号已脱敏存储");
        STORE.emit("stu:update", {});
        onDone && onDone();
        return `已成功导入 ${validRows.length} 名学生${badCount ? `，跳过 ${badCount} 条异常行` : ""}`;
      }
    });
  }

  /* ---------------- 一人一档 ---------------- */
  const PROFILE_TAB = {};
  PC.page("stu/profile", {
    title: "一人一档", parent: "stu/list", multi: true,
    tabTitle: p => { const s = stuOf(p.no); return s ? `档案 · ${s.name}` : "一人一档"; },
    render(el, ctx) {
      const s = stuOf(ctx.params.no);
      if (!s) {
        const list = PC.scopeFilter(STUDENTS).slice(0, 12);
        el.innerHTML = `${PC.header({ title: "一人一档", desc: "请从学籍档案中选择学生，或在下方快速打开" })}${card("快速打开", `<div class="tree stu-picker">${list.map(x => `<div class="tn" data-no="${x.no}">${icon("user-3-line")}${esc(x.name)}<span class="muted">${esc(x.cls)} · ${x.no}</span></div>`).join("")}</div>`)}`;
        UI.on(el, "click", "[data-no]", (e, b) => PC.go("stu/profile", { no: b.dataset.no }));
        return;
      }
      const b = basicFor(s);
      const c = clsOf(s.cls) || {};
      const leaves = D.LEAVES.filter(l => l.no === s.no);
      const xg = XG();
      const curLeave = leaves.find(l => l.gate === "out");
      const records = () => D.MORAL_RECORDS.filter(r => r.no === s.no && r.status !== "已撤销");
      const gl = gateLog(s);
      const lateN = gl.filter(g => g.ok === "迟到").length;
      const term = termsFor(s); const lastTerm = term.length > 1 ? term[term.length - 2] : term[0];
      const lastG = gradesFor(s, lastTerm).filter(g => g.total != null);
      const avg = lastG.length ? (lastG.reduce((x, g) => x + g.total, 0) / lastG.length).toFixed(1) : "—";
      const state = curLeave ? ["请假离校", "brand"] : gl.find(g => g.alert) && s.no === A.no && (D.ALERTS.find(a => a.id === "YJ20261204001") || {}).status !== "closed" ? ["未归寝预警", "danger"] : ["在校", "ok"];
      el.innerHTML = `
        <div class="card">
          <div class="profile-hd stu-hd">
            <div class="avatar-lg">${esc(s.name[0])}</div>
            <div class="grow">
              <h2>${esc(s.name)} ${tag(s.status, STATUS_TONE[s.status] || "")} ${tag(state[0], state[1])} ${s.dorm !== "走读" ? tag("住校", "") : tag("走读", "")}${s.parentBound ? tag("家长已绑定", "") : ""}</h2>
              <div class="meta"><span>学号 <b class="num">${esc(s.no)}</b></span><span>${esc(s.dept)} · ${esc(s.cls)}</span><span>${esc(s.major)}（${esc(b.level)}）</span><span>宿舍 ${esc(s.dorm)}${b.bed !== "—" ? " · " + esc(b.bed) : ""}</span><span>班主任 ${esc(c.headTeacher || "—")}</span><span>监护人 ${esc(b.parent)}（${esc(b.rel)}）${esc(b.pphone)}</span></div>
            </div>
            <div class="stu-hd-acts"><button class="btn" data-edit>${icon("edit-line")}编辑</button><button class="btn" data-print>${icon("printer-line")}打印档案</button><button class="btn primary" data-moral>${icon("add-line")}录入德育</button></div>
          </div>
          <div class="stu-strip">
            <div><div class="k">德育分</div><div class="v" style="${s.moral < 85 ? "color:var(--accent)" : ""}">${s.moral}<small>/ 100</small></div></div>
            <div><div class="k">近两周到校</div><div class="v">${lateN ? `${lateN}<small>次迟到</small>` : "全勤"}</div></div>
            <div><div class="k">本学期假条</div><div class="v">${leaves.length}<small>次</small></div></div>
            <div><div class="k">上学期均分</div><div class="v">${avg}<small>分</small></div></div>
            <div><div class="k">一卡通</div><div class="v" style="font-size:15px;">${esc(s.card)}<small>余额 ¥${(rngFor(s.no).int(2000, 32000) / 100).toFixed(2)}</small></div></div>
            <div><div class="k">实习</div><div class="v" style="font-size:15px;">${s.no === S.no ? "跟岗中" : s.status === "在岗实习" ? "在岗" : String(s.grade).startsWith("2024") ? "待分配" : "未开始"}</div></div>
          </div>
        </div>
        ${curLeave ? `<div class="stu-note">${icon("file-list-3-line")}<span class="grow">当前持电子假条离校：${esc(curLeave.type)} ${esc(curLeave.start.slice(5))} 至 ${esc(curLeave.end.slice(5))}（${esc(curLeave.id)}），门禁 ${esc((curLeave.gateAt || "").slice(11))} 出校</span><button class="btn sm" data-leave="${curLeave.id}">查看假条</button></div>` : ""}
        ${state[1] === "danger" ? `<div class="stu-note warn">${icon("alarm-warning-line")}<span class="grow">12-03 22:30 宿舍门禁未刷卡归寝，且无有效假条，已产生高危预警</span><button class="btn sm" data-alert="YJ20261204001">预警处置</button></div>` : ""}
        <div class="card"><div class="card-bd" data-tabs></div></div>`;
      const tabsEl = el.querySelector("[data-tabs]");
      const items = [
        { key: "basic", label: "基本信息", render: x => renderBasic(x, s, b) },
        { key: "gate", label: "考勤门禁", badge: gl.some(g => g.ok === "未归寝") ? "1" : "", render: x => renderGate(x, s, gl) },
        { key: "moral", label: "德育时间线", render: x => renderMoral(x, s, records()) },
        { key: "score", label: "成绩", render: x => renderScore(x, s) },
        { key: "dorm", label: "宿舍", render: x => renderDorm(x, s, b, gl) },
        { key: "intern", label: "实习", render: x => renderIntern(x, s) },
        { key: "leave", label: "假条", badge: leaves.filter(l => ["teacher", "office", "parent"].includes(xg.leaveState ? xg.leaveState(l).key : "")).length || "", render: x => renderLeave(x, s) },
        { key: "psy", label: "心理", render: x => renderPsy(x, s, () => tabs.show("psy")) },
        { key: "fee", label: "缴费", render: x => renderFee(x, s) }
      ].map(it => ({ ...it, render: x => { PROFILE_TAB[s.no] = it.key; it.render(x); } }));
      const tabs = UI.tabs(tabsEl, items, PROFILE_TAB[s.no] || "basic");
      UI.on(el, "click", "[data-leave]", (e, btn) => PC.go("xg/leave", { id: btn.dataset.leave }));
      UI.on(el, "click", "[data-alert]", (e, btn) => { const a = D.ALERTS.find(x => x.id === btn.dataset.alert); if (a) PC.openAlert(a, null, () => ctx.refresh()); });
      UI.on(el, "click", "[data-edit]", () => editStudent(s, () => ctx.refresh()));
      UI.on(el, "click", "[data-print]", () => { STORE.log(ME, "打印学生档案", `${s.name}（${s.no}）`, "成功", "打印件身份证号已脱敏"); toast("已发送至打印队列（身份证号已脱敏）", "ok"); });
      UI.on(el, "click", "[data-moral]", () => { if (xg.openMoralForm) { PROFILE_TAB[s.no] = "moral"; xg.openMoralForm({ no: s.no }); } else PC.go("xg/moral", { action: "new", no: s.no }); });
      UI.on(el, "click", "[data-goleave]", (e, btn) => PC.go("xg/leave", { id: btn.dataset.goleave }));
      UI.on(el, "click", "[data-mrec]", (e, btn) => { const r = D.MORAL_RECORDS.find(x => x.id === btn.dataset.mrec); if (r && xg.openMoral) xg.openMoral(r, () => ctx.refresh()); });
      listen(el, "moral:add moral:update leave:update alert:update stu:update psy:update", (p, ev) => {
        if (ev === "moral:add" && p && p.record && p.record.no === s.no) PROFILE_TAB[s.no] = "moral";
        if (["moral:add", "moral:update"].includes(ev) && p && p.record && p.record.no !== s.no) return;
        if (ev === "leave:update" && p && p.leave && p.leave.no !== s.no) return;
        ctx.refresh();
      });
      STORE.log(ME, "查阅一人一档", `${s.name}（${s.no}）`, "成功", "敏感字段默认脱敏");
    }
  });
  function renderBasic(x, s, b) {
    const audits = STORE.audit.filter(a => String(a.target).includes(s.no) || String(a.target).includes(s.name)).slice(0, 6);
    const seedLog = [{ time: `${b.enroll}-01 09:00`, text: "新生报到，学籍系统建档，统一身份账号开通" }, { time: "2026-09-01 08:30", text: `学年升级：${esc(s.cls)}` }, { time: "2026-12-04 02:00", text: "学籍系统夜间同步，无变更" }];
    x.innerHTML = `
      <div class="stu-sec">学籍信息</div>
      ${desc([["姓名", `${esc(s.name)} <span class="muted" style="font-size:12px;">实名已脱敏</span>`], ["性别", s.gender], ["出生日期", b.birth], ["民族", b.nation], ["政治面貌", b.politics], ["身份证号", `<span class="num">${b.idcard}</span>`], ["学号", `<span class="num">${s.no}</span>`], ["全国学籍号", `<span class="num">${b.xjh}</span>`], ["入学年月", b.enroll], ["专业", esc(s.major)], ["培养层次", esc(b.level)], ["学制", "三年"], ["专业部", esc(s.dept)], ["班级", esc(s.cls)], ["学籍状态", tag(s.status, STATUS_TONE[s.status] || "")], ["生源地", esc(s.origin)], ["资助情况", esc(b.aid)], ["统一身份", "已开通（学生账号）"], ...(s.enrollAppId ? [["招生入籍关联", `${esc(s.enrollAppId)} · 通知书 ${esc(s.noticeNo || "—")}${s.regNo ? ` · 报到单 ${esc(s.regNo)}` : ""}`, true]] : [])], 3)}
      <div class="stu-sec">家庭信息</div>
      ${desc([["监护人", `${esc(b.parent)}（${esc(b.rel)}）`], ["监护人电话", `${esc(b.pphone)} ${s.parentBound ? tag("已绑定微信", "ok") : tag("未绑定")}`], ["紧急联系人", esc(b.emergency)], ["家庭住址", esc(b.addressReal || b.address)]])}
      <div class="stu-sec">校园服务</div>
      ${desc([["宿舍床位", `${esc(s.dorm)}${b.bed !== "—" ? " · " + esc(b.bed) : ""}`], ["一卡通", esc(s.card)], ["门禁人脸", "已采集（2026-08-28）"], ["学生证", "已发放"]], 3)}
      <div class="stu-sec">档案变更记录</div>
      ${timeline(audits.map(a => ({ time: a.time.slice(0, 16), text: `${esc(a.actor)} ${esc(a.action)}：${esc(a.target)}` })).concat(seedLog.reverse()))}`;
  }
  function renderGate(x, s, gl) {
    const days = new Set(gl.map(g => g.time.slice(0, 10))).size;
    x.innerHTML = `${kpis([{ label: "近两周记录", value: gl.length, unit: "条", icon: "door-open-line" }, { label: "到校天数", value: days, unit: "天", icon: "calendar-check-line" }, { label: "迟到", value: gl.filter(g => g.ok === "迟到").length, unit: "次", icon: "time-line", tone: gl.some(g => g.ok === "迟到") ? "warn" : "" }, { label: "未归寝", value: gl.filter(g => g.ok === "未归寝").length, unit: "次", icon: "alarm-warning-line", tone: gl.some(g => g.ok === "未归寝") ? "danger" : "" }], 4)}<div class="mt12" data-t></div>`;
    table(x.querySelector("[data-t]"), {
      data: gl, rowKey: "time", pageSize: 10,
      filters: [{ key: "ok", label: "结果", type: "select", options: ["正常", "迟到", "未归寝", "假条放行"], width: 110 }],
      columns: [{ title: "时间", render: r => `<span class="num">${r.time}</span>` }, { title: "地点 / 设备", render: r => esc(r.place) }, { title: "方向", width: 60, render: r => r.dir === "入" ? "进入" : "离开" }, { title: "核验方式", render: r => esc(r.way) },
        { title: "结果", render: r => r.ok === "正常" ? `<span class="muted">正常</span>` : r.ok === "迟到" ? tag("迟到", "warn") : r.ok === "未归寝" ? tag("未归寝", "danger") : tag("假条放行", "brand") },
        { title: "关联", render: r => r.leave ? `<button class="btn text" data-goleave="${r.leave}">假条 ${r.leave}</button>` : r.alert ? `<button class="btn text" data-alert="${r.alert}">预警 ${r.alert}</button>` : "" }]
    });
  }
  function renderMoral(x, s, recs) {
    const all = D.MORAL_RECORDS.filter(r => r.no === s.no).sort((a, b) => b.time.localeCompare(a.time));
    const plus = recs.filter(r => r.points > 0).reduce((t, r) => t + r.points, 0), minus = recs.filter(r => r.points < 0).reduce((t, r) => t + r.points, 0);
    const civ = (XG().civilCompute ? XG().civilCompute() : []).find(r => r.cls === s.cls);
    x.innerHTML = `${kpis([{ label: "当前德育分", value: s.moral, unit: "分", icon: "medal-line", tone: s.moral < 85 ? "warn" : "" }, { label: "本学期加分", value: "+" + plus, icon: "add-circle-line", foot: `${recs.filter(r => r.points > 0).length} 次` }, { label: "本学期扣分", value: minus, icon: "subtract-line", foot: `${recs.filter(r => r.points < 0).length} 次` }, { label: "所在班级文明班名次", value: civ ? civ.rank : "—", unit: civ ? `/ ${civ.of}` : "", icon: "trophy-line", foot: civ ? `${civ.grade} · 第 14 周` : "" }], 4)}
      <div class="stu-sec mt16">德育时间线（${all.length}）<span style="margin-left:auto;font-weight:400;"><button class="btn sm" data-moral>${icon("add-line")}录入德育记录</button></span></div>
      ${all.length ? timeline(all.map(r => ({ time: r.time, tone: r.status === "已撤销" ? "" : r.points < 0 ? "danger" : "ok", text: `<div class="row" style="gap:8px;flex-wrap:wrap;"><b style="${r.status === "已撤销" ? "text-decoration:line-through;color:var(--fg-3)" : ""}">${esc(r.item)}</b>${pts(r.points)}${tag(r.cat, "brand")}${r.status && r.status !== "有效" ? tag(r.status, r.status === "申诉中" ? "warn" : "") : ""}<span class="muted">${esc(r.by)}${r.place && r.place !== "—" ? " · " + esc(r.place) : ""}</span><button class="btn text" data-mrec="${r.id}">详情</button></div>${r.remark ? `<div class="muted" style="font-size:12px;margin-top:2px;">${esc(r.remark)}</div>` : ""}` }))) : UI.empty("本学期暂无德育记录")}`;
  }
  function renderScore(x, s) {
    const terms = termsFor(s);
    const avgs = terms.map(t => { const g = gradesFor(s, t); const v = g.filter(z => z.total != null); return v.length ? +(v.reduce((a, z) => a + z.total, 0) / v.length).toFixed(1) : +(g.reduce((a, z) => a + z.mid, 0) / g.length).toFixed(1); });
    const lvlRng = rngFor(s.no);
    const exam = String(s.grade).startsWith("2026") ? [] : [["语文", s.no === A.no ? "合格" : lvlRng.pick(["良好", "合格", "优秀"])], ["数学", s.no === S.no ? "良好" : lvlRng.pick(["合格", "合格", "良好"])], ["英语", s.no === A.no ? "合格" : lvlRng.pick(["合格", "良好"])]];
    const certs = s.no === S.no ? [["1+X 数控车铣加工职业技能等级证书（初级）", "2026-11", "已取得"], ["计算机应用能力（一级）", "2025-06", "已取得"]] : s.no === A.no ? [["1+X 汽车运用与维修（初级）", "2027-05", "已报名"]] : [];
    x.innerHTML = `<div class="grid" style="grid-template-columns:minmax(0,2fr) minmax(0,1fr);align-items:start;">
      <div><div class="row" style="gap:6px;margin-bottom:10px;" data-terms>${terms.map((t, i) => `<button class="btn sm ${i === terms.length - (terms.length > 1 ? 2 : 1) ? "primary" : ""}" data-term="${i}">${t.replace(" 学年", "").replace("学期", "")}</button>`).join("")}</div><div data-gt></div></div>
      <div>${card("各学期均分", chart.line({ labels: terms.map(t => t.slice(2, 4) + "-" + t.slice(7, 9) + (t.includes("第一") ? "上" : "下")), series: [{ name: "均分", data: avgs }], height: 160 }))}
        <div class="stu-sec">学业水平考试</div>${exam.length ? `<table class="stu-mini"><thead><tr><th>科目</th><th>等级</th><th>考试时间</th></tr></thead><tbody>${exam.map(e => `<tr><td>${e[0]}</td><td>${tag(e[1], e[1] === "优秀" || e[1] === "良好" ? "ok" : "")}</td><td class="num">2025-12</td></tr>`).join("")}</tbody></table>` : `<div class="muted" style="font-size:13px;">2026 级尚未参加</div>`}
        <div class="stu-sec">职业技能证书</div>${certs.length ? `<table class="stu-mini"><tbody>${certs.map(c => `<tr><td>${esc(c[0])}</td><td class="num">${c[1]}</td><td>${tag(c[2], c[2] === "已取得" ? "ok" : "brand")}</td></tr>`).join("")}</tbody></table>` : `<div class="muted" style="font-size:13px;">暂无</div>`}</div></div>`;
    const show = i => {
      const g = gradesFor(s, terms[i]); const cur = terms[i].startsWith("2026–2027");
      x.querySelectorAll("[data-term]").forEach(b => b.classList.toggle("primary", +b.dataset.term === i));
      x.querySelector("[data-gt]").innerHTML = `<table class="stu-mini"><thead><tr><th>课程</th><th>类别</th><th class="r">学分</th><th class="r">平时</th>${cur ? `<th class="r">期中</th>` : `<th class="r">期末</th><th class="r">总评</th><th>补考</th>`}</tr></thead><tbody>${g.map(z => `<tr><td>${esc(z.course)}</td><td class="muted">${z.type}</td><td class="r num">${z.credit}</td><td class="r num">${z.ps}</td>${cur ? `<td class="r num">${z.mid}</td>` : `<td class="r num">${z.ex}</td><td class="r"><b class="num" style="${z.total < 60 ? "color:var(--danger)" : ""}">${z.total}</b></td><td>${z.makeup ? tag(z.makeup, z.makeup === "待补考" ? "danger" : "warn") : ""}</td>`}</tr>`).join("")}</tbody></table><div class="muted mt8" style="font-size:12px;">${cur ? "本学期期末成绩未发布，显示期中成绩" : "总评 = 平时 40% + 期末 60%；数据来源：教务系统"}</div>`;
    };
    UI.on(x, "click", "[data-term]", (e, b) => show(+b.dataset.term));
    show(terms.length > 1 ? terms.length - 2 : 0);
  }
  function renderDorm(x, s, b, gl) {
    if (s.dorm === "走读") { x.innerHTML = UI.empty("走读生，无住宿信息", "home-4-line"); return; }
    const rng = rngFor(s.no + "d");
    const mates = Array.from({ length: 5 }, (_, i) => ({ name: maskName(genName(rng)), bed: (i + (i >= +String(b.bed)[0] - 1 ? 2 : 1)) + "号床", cls: s.cls }));
    const weeks = ["第 11 周", "第 12 周", "第 13 周", "第 14 周"].map((w, i) => ({ w, score: s.no === A.no && i === 3 ? 82 : rng.int(88, 98) }));
    const dormRec = D.MORAL_RECORDS.filter(r => r.no === s.no && r.cat === "宿舍");
    const back = gl.filter(g => g.place.startsWith("宿舍") && g.dir === "入").slice(0, 6);
    x.innerHTML = `${desc([["宿舍", esc(s.dorm)], ["床位", esc(b.bed)], ["宿管员", s.dorm.startsWith("5栋") ? "钟*（5栋）" : "宿管员"], ["舍长", esc(mates[0].name)], ["本周查寝", weeks[3].score + " 分"], ["归寝异常", back.some(g => g.ok === "未归寝") ? tag("1 次", "danger") : "无"]], 3)}
      <div class="grid g2 mt12" style="align-items:start;"><div><div class="stu-sec">同寝室成员</div><table class="stu-mini"><thead><tr><th>床位</th><th>姓名</th><th>班级</th></tr></thead><tbody><tr><td>${esc(b.bed)}</td><td><b>${esc(s.name)}</b>（本人）</td><td>${esc(s.cls)}</td></tr>${mates.map(m => `<tr><td>${m.bed}</td><td>${esc(m.name)}</td><td>${esc(m.cls)}</td></tr>`).join("")}</tbody></table>
        <div class="stu-sec">宿舍德育记录</div>${dormRec.length ? `<table class="stu-mini"><tbody>${dormRec.map(r => `<tr><td class="num">${r.time.slice(5)}</td><td>${esc(r.item)}</td><td class="r">${pts(r.points)}</td></tr>`).join("")}</tbody></table>` : `<div class="muted" style="font-size:13px;">无</div>`}</div>
      <div><div class="stu-sec">查寝评分</div>${chart.bar({ labels: weeks.map(w => w.w), series: [{ name: "查寝分", data: weeks.map(w => w.score) }], height: 150 })}
        <div class="stu-sec">最近归寝</div><table class="stu-mini"><tbody>${back.map(g => `<tr class="${g.ok === "未归寝" ? "bad" : ""}"><td class="num">${g.time}</td><td>${esc(g.place)}</td><td>${g.ok === "未归寝" ? tag("未归寝", "danger") : `<span class="muted">正常</span>`}</td></tr>`).join("")}</tbody></table></div></div>`;
  }
  function renderIntern(x, s) {
    if (s.no === S.no) {
      const risks = D.RISKS.filter(r => r.no === s.no);
      const weeks = [["第 14 周", risks[0] ? risks[0].text : "", risks[0] && risks[0].score || 94, "优秀"], ["第 13 周", "学习五轴加工中心对刀与坐标系设定，在师傅指导下完成首件试切。", 91, "优秀"], ["第 12 周", "熟悉车间 6S 管理与安全操作规程，参与数控车床日常点检。", 88, "良好"], ["第 11 周", "入岗培训：企业文化、质量体系与岗位安全教育。", 86, "良好"]];
      x.innerHTML = `${desc([["实习类型", "跟岗实习（每周三、周四在企业）"], ["实习单位", esc(PERSONS.mentor.company)], ["岗位", "数控加工 · 跟岗学徒"], ["企业导师", `${esc(PERSONS.mentor.name)} ${esc(PERSONS.mentor.phone)}`], ["校内指导教师", esc(PERSONS.headTeacher.name)], ["三方协议", tag("已签署", "ok") + " 2026-09-12"], ["打卡", "本月应打卡 8 次，已打卡 8 次"], ["企业考评", "阶段评价 优秀"]], 2)}
        <div class="stu-sec">实习周记（AI 初审）</div><table class="stu-mini"><thead><tr><th>周次</th><th>内容摘要</th><th class="r">AI 评分</th><th>结论</th></tr></thead><tbody>${weeks.map(w => `<tr><td>${w[0]}</td><td><div class="ellipsis" style="max-width:560px;">${esc(w[1])}</div></td><td class="r num">${w[2]}</td><td>${tag(w[3], "ok")}</td></tr>`).join("")}</tbody></table>
        <div class="row mt12" style="gap:8px;"><button class="btn" data-goi="intern/process">${icon("map-pin-2-line")}打卡记录</button><button class="btn" data-goi="intern/risk">${icon("robot-2-line")}AI 风险队列</button></div>`;
      UI.on(x, "click", "[data-goi]", (e, b) => PC.go(b.dataset.goi));
      return;
    }
    const g24 = String(s.grade).startsWith("2024");
    x.innerHTML = `<div class="stu-lock">${icon("briefcase-4-line")}<div>${g24 ? (s.status === "在岗实习" ? "顶岗实习中，详细过程数据见实习就业模块" : "2024 级，计划 2027 年 3 月进入顶岗实习，当前尚未分配实习单位") : "尚未进入实习阶段"}</div>${g24 ? `<div class="muted">已完成：2024 级实习前心理状态评估 · 实习安全教育（2026-10）</div>` : ""}<button class="btn" data-goi="intern/batch">查看实习批次</button></div>`;
    UI.on(x, "click", "[data-goi]", (e, b) => PC.go(b.dataset.goi));
  }
  function renderLeave(x, s) {
    const ls = D.LEAVES.filter(l => l.no === s.no).sort((a, b) => String(b.createdAt).localeCompare(String(a.createdAt)));
    const st = l => XG().leaveState ? XG().leaveState(l) : { text: l.teacher, tone: "" };
    x.innerHTML = `${kpis([{ label: "本学期假条", value: ls.length, unit: "次", icon: "file-list-3-line" }, { label: "累计天数", value: ls.reduce((t, l) => t + (+l.days || 0), 0), unit: "天", icon: "calendar-line" }, { label: "病假", value: ls.filter(l => l.type === "病假").length, unit: "次", icon: "first-aid-kit-line" }, { label: "逾期销假", value: ls.filter(l => l.gate === "overdue").length, unit: "次", icon: "alarm-warning-line" }], 4)}
      <div class="mt12">${ls.length ? `<table class="stu-mini"><thead><tr><th>假条号</th><th>类型</th><th>事由</th><th>起止时间</th><th class="r">天数</th><th>状态</th><th></th></tr></thead><tbody>${ls.map(l => { const z = st(l); return `<tr><td class="num">${l.id}</td><td>${esc(l.type)}</td><td><div class="ellipsis" style="max-width:280px;">${esc(l.reason)}</div></td><td class="num">${esc(String(l.start).slice(5))} 至 ${esc(String(l.end).slice(5))}</td><td class="r num">${l.days}</td><td>${tag(z.text, z.tone)}</td><td><button class="btn text" data-goleave="${l.id}">流转详情</button></td></tr>`; }).join("")}</tbody></table>` : `<div class="stu-note">${icon("information-line")}<span>本学期无请假记录${s.no === A.no ? "；12-03 夜间无有效假条" : ""}</span></div>`}</div>`;
  }
  function renderPsy(x, s, rerender) {
    const P = XG().psy;
    if (!P) { x.innerHTML = UI.empty("心理模块未加载"); return; }
    if (!P.auth.on) {
      x.innerHTML = `<div class="stu-lock">${icon("lock-line")}<b style="font-size:15px;color:var(--fg);">心理信息已加密</b><div>测评结果、关注等级与干预记录属于敏感个人信息，需授权后查看；查看行为将记入审计日志。</div><button class="btn primary" data-pauth>${icon("lock-unlock-line")}授权查看</button></div>`;
      UI.on(x, "click", "[data-pauth]", () => P.authorize(`一人一档 · ${s.name}（${s.no}）`, rerender));
      return;
    }
    STORE.log(ME, "查看心理档案", `${s.name}（${s.no}）`, "成功", `授权期内访问 · 事由：${P.auth.reason}`);
    const f = P.focusOf(s.no), c = P.caseOf(s.no);
    const tests = (String(s.grade).startsWith("2026") ? [["2026 级新生心理健康普测", "SCL-90 + MHT", "2026-11-26"]] : String(s.grade).startsWith("2025") ? [["2025 级秋季心理健康复测", "PHQ-9 / GAD-7", "2026-11-14"], ["2026 年春季全员心理普测", "SCL-90", "2026-03-16"]] : [["2024 级实习前心理状态评估", "SCL-90", "2026-10-12"], ["2026 年春季全员心理普测", "SCL-90", "2026-03-11"]]);
    x.innerHTML = `<div class="stu-note">${icon("shield-keyhole-line")}<span class="grow">已授权查看（${esc(P.auth.reason)} · ${esc(P.auth.at.slice(11))} 起 30 分钟内有效），本次访问已记入审计日志</span></div>
      <div class="stu-sec mt16">关注状态</div>
      ${f ? desc([["关注等级", tag(P.LVL[f.level][0], P.LVL[f.level][1])], ["状态", tag(f.status, f.status === "已结案" ? "ok" : "brand")], ["来源", esc(f.source)], ["负责老师", esc(f.counselor)], ["量表得分", `${esc(f.scale)} 总分 ${f.score}`], ["主要因子", esc(f.factors.join("、"))], ["家庭情况", esc(f.family), true], ["研判备注", esc(f.note || "—"), true]]) : `<div class="stu-note">${icon("checkbox-circle-line")}<span>未纳入心理关注名单，最近一次普测未见异常</span></div>`}
      <div class="stu-sec">普测记录</div><table class="stu-mini"><thead><tr><th>批次</th><th>量表</th><th>完成时间</th><th>结果</th></tr></thead><tbody>${tests.map((t, i) => `<tr><td>${esc(t[0])}</td><td>${esc(t[1])}</td><td class="num">${t[2]}</td><td>${i === 0 && f ? tag(P.LVL[f.level][0], P.LVL[f.level][1]) : `<span class="muted">未见异常</span>`}</td></tr>`).join("")}</tbody></table>
      <div class="stu-sec">干预记录</div>${c ? timeline(c.records.slice().sort((a, b) => a.time.localeCompare(b.time)).map(r => ({ time: r.time, text: `<b>${esc(r.type)}</b> · ${esc(r.text)} <span class="muted">（${esc(r.by)}）</span>` }))) + `<div class="mt8"><button class="btn sm" data-case="${c.id}">打开干预个案</button></div>` : `<div class="muted" style="font-size:13px;">无</div>`}`;
    UI.on(x, "click", "[data-case]", (e, b) => PC.go("xg/psy-record", { id: b.dataset.case }));
  }
  function renderFee(x, s) {
    const rng = rngFor(s.no + "f");
    const owe = s.no === A.no;
    const items = [["学费", "国家免学费政策", 0, "免缴"], ["住宿费", "2026–2027 学年第一学期", s.dorm === "走读" ? 0 : 600, s.dorm === "走读" ? "不适用" : "已缴"], ["教材费（代收）", "按实结算", 386 + rng.int(0, 60), owe ? "未缴" : "已缴"], ["学生平安保险（代收）", "自愿参保", 150, "已缴"], ["校服费（代收）", "两套夏装一套冬装", 320, String(s.grade).startsWith("2026") ? "已缴" : "不适用"]];
    x.innerHTML = `<div class="row" style="gap:8px;margin-bottom:10px;"><span class="muted" style="font-size:12px;">数据来源：财务管理系统（学生缴费明细）</span></div>
      <table class="stu-mini"><thead><tr><th>收费项目</th><th>说明</th><th class="r">金额（元）</th><th>状态</th><th>缴费时间</th></tr></thead><tbody>${items.map(i => `<tr><td>${i[0]}</td><td class="muted">${i[1]}</td><td class="r num">${i[2].toFixed(2)}</td><td>${tag(i[3], i[3] === "已缴" ? "ok" : i[3] === "未缴" ? "danger" : "")}</td><td class="num">${i[3] === "已缴" ? "2026-08-2" + rng.int(1, 9) : "—"}</td></tr>`).join("")}</tbody></table>
      ${owe ? `<div class="row mt12" style="gap:8px;"><button class="btn" data-remind>${icon("send-plane-line")}向家长发送缴费提醒</button></div>` : ""}`;
    UI.on(x, "click", "[data-remind]", () => { STORE.log(ME, "发送缴费提醒", `${s.name}（${s.no}）教材费`); toast("已通过微信向家长发送缴费提醒", "ok"); });
  }

  /* ---------------- 班级管理 ---------------- */
  PC.page("stu/class", {
    render(el, ctx) {
      const civ = () => XG().civilCompute ? XG().civilCompute() : [];
      const roomOf = clsName => (window.DOMAIN && DOMAIN.ROOMS ? DOMAIN.ROOMS.ofClass(clsName) : null);
      const all = () => {
        const cv = civ();
        return PC.scopeFilter(CLASSES.concat(NEW_CLASSES).map(c => {
          const r = cv.find(x => x.cls === c.name);
          const rm = roomOf(c.name);
          return { ...c, ref: c, cls: c.name, homeroom: rm ? rm.name : "", homeroomObj: rm, rank: r ? `${r.rank}/${r.of}` : "—", boarders: Math.round(c.size * (0.6 + (c.size % 7) / 20)) };
        }));
      };
      el.innerHTML = `${PC.header({ title: "班级管理", desc: `${DEPTS.length} 个专业部 · ${SCHOOL.majors} 个在招专业 · 行政班 ${SCHOOL.classes} 个；班主任任命与 OA 组织架构同步，固定课室与「上课地点管理」双向同步`, actions: `<button class="btn" data-go-rooms>${icon("building-2-line")}上课地点管理</button>${btnExp}<button class="btn primary" data-add>${icon("add-line")}新建班级</button>` })}<div data-kpi></div><div class="card" data-tbl></div>`;
      const renderKpi = () => { const R = all(); const boundCnt = R.filter(c => !!c.homeroom).length; el.querySelector("[data-kpi]").innerHTML = kpis([{ label: "行政班", value: PC.scopeNum(SCHOOL.classes, 1), unit: "个", icon: "team-line", foot: `已绑固定课室 ${boundCnt} 班` }, { label: "班主任", value: PC.scopeNum(SCHOOL.headTeachers, 1), unit: "人", icon: "user-star-line" }, { label: "实习年级班级", value: R.filter(c => c.status === "实习年级").length, unit: "个", icon: "briefcase-4-line", foot: "样本统计" }, { label: "平均班额", value: R.length ? (R.reduce((s, c) => s + c.size, 0) / R.length).toFixed(1) : "-", unit: "人", icon: "group-line" }], 4); };
      renderKpi();
      const t = table(el.querySelector("[data-tbl]"), {
        rowKey: "name", selectable: true, dataFn: all,
        filters: [{ key: "name", placeholder: "搜索班级 / 固定课室", match: (r, v) => (r.name + (r.homeroom || "") + r.headTeacher).includes(v) }, { key: "dept", label: "专业部", type: "select", options: DEPTS.map(d => d.name), width: 150 }, { key: "grade", label: "年级", type: "select", options: ["2026级", "2025级", "2024级"], width: 100 }, { key: "status", label: "状态", type: "select", options: ["在校", "实习年级"], width: 100 }],
        batchActions: [{ text: "导出花名册", icon: "download-2-line", onClick: rows => { STORE.log(ME, "导出班级花名册", rows.length + " 个班"); toast(`已导出 ${rows.length} 个班级花名册`, "ok"); } }],
        columns: [
          { title: "班级", render: r => `<b>${esc(r.name)}</b>` },
          { title: "年级", render: r => esc(r.grade) },
          { title: "专业部", render: r => esc(r.dept) },
          { title: "专业", render: r => esc(r.major) },
          { title: "班主任", render: r => esc(r.headTeacher) },
          { title: "固定课室", render: r => r.homeroomObj
            ? `<span>${esc(r.homeroomObj.name)}</span>${r.homeroomObj.status !== "可用" ? ` ${tag(r.homeroomObj.status, "warn")}` : ""}`
            : tag("未分配", "warn") },
          { title: "人数", align: "right", render: r => `<span class="num">${r.size}</span>` },
          { title: "文明班名次", align: "right", render: r => `<span class="num">${r.rank}</span>` },
          { title: "状态", render: r => tag(r.status, r.status === "在校" ? "ok" : "brand") },
          { title: "操作", cls: "c-ops", render: () => ops([{ op: "view", text: "详情" }, { op: "room", text: "换教室" }, { op: "ht", text: "更换班主任" }]) }
        ],
        onRowClick: r => view(r), onOp: (op, r) => op === "ht" ? changeHt(r) : op === "room" ? changeRoom(r) : view(r)
      });
      function view(r) {
        const roster = STUDENTS.filter(s => s.cls === r.name);
        const rng = makeRng(r.size * 3 + r.name.length);
        const rm = roomOf(r.name);
        const rmHtml = rm
          ? `<b>${esc(rm.name)}</b>（${esc(rm.code)} · ${rm.capacity}座）${rm.status !== "可用" ? ` ${tag(rm.status, "warn")}` : ""} <button class="btn text" data-go-rooms>查看课室排期</button>`
          : `${tag("暂未分配固定课室", "warn")} <button class="btn text" data-chg-room>立即分配</button>`;
        const d = drawer({ title: `班级详情 · ${r.name}`, width: 760, body: `${desc([["班级", esc(r.name)], ["年级", esc(r.grade)], ["专业部", esc(r.dept)], ["专业", esc(r.major)], ["班主任", esc(r.headTeacher)], ["人数", `${r.size} 人（住校 ${r.boarders}）`], ["固定课室", rmHtml], ["文明班名次", r.rank]])}
          <div class="stu-sec mt16">班委</div><div class="row wrap" style="gap:8px;">${["班长", "团支书", "学习委员", "纪律委员", "生活委员"].map(p => tag(`${p} · ${maskName(genName(rng))}`, "")).join("")}</div>
          <div class="stu-sec">学生名单（样本 ${roster.length} 人）</div>${roster.length ? `<table class="stu-mini"><thead><tr><th>学号</th><th>姓名</th><th>宿舍</th><th>状态</th><th class="r">德育分</th><th></th></tr></thead><tbody>${roster.map(s => `<tr><td class="num">${s.no}</td><td>${esc(s.name)}</td><td>${esc(s.dorm)}</td><td>${tag(s.status, STATUS_TONE[s.status] || "")}</td><td class="r num">${s.moral}</td><td><button class="btn text" data-p="${s.no}">一人一档</button></td></tr>`).join("")}</tbody></table>` : UI.empty("样本中暂无该班学生")}
          <div class="stu-sec">操作记录</div>${timeline((r.ref.logs || []).concat([{ time: "2026-09-01 08:00", text: "学年初始化，班级信息自学籍系统同步" }]))}`,
          footer: [{ text: "关闭" }, { text: "更换固定课室", onClick: () => { d.close(); changeRoom(r); } }, { text: "查看文明班评比", type: "primary", onClick: () => { d.close(); PC.go("xg/civil"); } }] });
        UI.on(d.el, "click", "[data-p]", (e, b) => { d.close(); PC.go("stu/profile", { no: b.dataset.p }); });
        UI.on(d.el, "click", "[data-go-rooms]", () => { d.close(); PC.go("edu/rooms"); });
        UI.on(d.el, "click", "[data-chg-room]", () => { d.close(); changeRoom(r); });
      }
      function changeRoom(r) {
        if (!window.DOMAIN || !DOMAIN.ROOMS) { toast("上课地点数据尚未初始化", "warn"); return; }
        const curRm = roomOf(r.name);
        const freeHrs = DOMAIN.ROOMS.homerooms().filter(x => !x.boundClass && x.status === "可用");
        const opts = [
          ...(curRm ? [{ value: curRm.id, label: `【当前课室】${curRm.name}（${curRm.code} · ${curRm.capacity}座）` }] : []),
          ...freeHrs.map(x => ({ value: x.id, label: `【空闲待分配】${x.name}（${x.code} · ${x.building} ${x.floor} · ${x.capacity}座）` })),
          { value: "", label: "暂不绑定（释放当前固定课室）" }
        ];
        const f = [
          { key: "room", label: "选择固定课室（仅展示本班现用与空闲待分配课室）", type: "select", options: opts, value: curRm ? curRm.id : (freeHrs[0] ? freeHrs[0].id : "") },
          { key: "allowBorrow", label: "本班外出实训 / 体育课时是否允许他班借用", type: "radio", required: true, options: ["允许空闲借用", "仅限本班"], value: curRm && curRm.allowBorrow === false ? "仅限本班" : "允许空闲借用" },
          { key: "reason", label: "更换原因", type: "input", placeholder: "例：学年升年级搬迁 / 多媒体设备检修临时更换" }
        ];
        drawer({
          title: `更换固定课室 · ${r.name}`, width: 560,
          body: `${desc([
            ["班级", `<b>${esc(r.name)}</b>（${esc(r.dept)}）`],
            ["当前固定课室", curRm ? `${esc(curRm.name)}（${esc(curRm.code)}）` : tag("未分配", "warn")]
          ])}<div class="mt12">${form(f)}</div>`,
          footer: [{ text: "取消" }, { text: "确认同步", type: "primary", onClick: d => {
            const v = readForm(d.body, f); if (!v) return false;
            const actor = (PC.persona && PC.persona().user) || ME;
            if (!v.room) {
              if (curRm) DOMAIN.ROOMS.unbindClass(curRm.id, actor);
              r.ref.homeroom = "";
              r.ref.logs = (r.ref.logs || []).concat([{ time: nowStr(), text: `${actor} 解除固定课室绑定（原：${curRm ? curRm.name : "无"}）` }]);
              toast(`已解除「${r.name}」的固定课室绑定`, "info");
            } else {
              const res = DOMAIN.ROOMS.bindClass(v.room, r.name, actor, { dept: r.dept, headTeacher: r.headTeacher });
              if (!res.ok) { toast(res.msg, "warn"); return false; }
              res.room.allowBorrow = v.allowBorrow === "允许空闲借用";
              r.ref.homeroom = res.room.name;
              r.ref.logs = (r.ref.logs || []).concat([{ time: nowStr(), text: `${actor} 更换固定课室：${curRm ? curRm.name : "无"} → ${res.room.name}${v.reason ? `（${esc(v.reason)}）` : ""}` }]);
              toast(`已将「${r.name}」固定课室切换为「${res.room.name}」，教务课表与调停课选单已实时同步`, "ok");
            }
            t.reload(); renderKpi();
          } }]
        });
      }
      function changeHt(r) {
        const f = [{ key: "ht", label: "新班主任", type: "select", required: true, placeholder: "请选择（来自 OA 组织架构）", options: DATA.TEACHERS.filter(x => x.post === "班主任" || x.post === "专任教师").map(x => `${x.name}（${x.org}）`) }, { key: "date", label: "生效日期", type: "date", required: true, value: fmtDate(DATA.TODAY) }, { key: "reason", label: "更换原因", type: "textarea", full: true, required: true }];
        drawer({ title: `更换班主任 · ${r.name}`, width: 560, body: `${desc([["当前班主任", esc(r.headTeacher)]])}<div class="mt12">${form(f)}</div>`, footer: [{ text: "取消" }, { text: "提交", type: "primary", onClick: d => { const v = readForm(d.body, f); if (!v) return false; const nm = v.ht.split("（")[0]; const old = r.ref.headTeacher; r.ref.headTeacher = nm; r.ref.logs = (r.ref.logs || []).concat([{ time: nowStr(), text: `${ME} 更换班主任：${esc(old)} → ${esc(nm)}，${esc(v.reason)}` }]); STORE.log(ME, "更换班主任", `${r.name}：${old} → ${nm}`); STORE.emit("stu:update", {}); toast("已更换，班主任权限与审批节点同步调整", "ok"); t.reload(); } }] });
      }
      UI.on(el, "click", "[data-go-rooms]", () => PC.go("edu/rooms"));
      UI.on(el, "click", "[data-add]", () => {
        const freeHrs = window.DOMAIN && DOMAIN.ROOMS ? DOMAIN.ROOMS.homerooms().filter(x => !x.boundClass && x.status === "可用") : [];
        const hrOpts = [{ value: "", label: "暂不分配（后续可在上课地点管理绑定）" }, ...freeHrs.map(x => ({ value: x.id, label: `${x.name}（${x.code} · ${x.capacity}座 · 空闲）` }))];
        const f = [{ key: "dept", label: "专业部", type: "select", required: true, options: DEPTS.map(d => d.name) }, { key: "major", label: "专业", type: "select", required: true, options: [...new Set(DEPTS.flatMap(d => d.majors))] }, { key: "grade", label: "年级", type: "select", options: ["2026级", "2025级", "2024级"] }, { key: "name", label: "班级名称", type: "input", required: true, placeholder: "例：26数控3班" }, { key: "ht", label: "班主任", type: "select", options: DATA.TEACHERS.slice(0, 30).map(x => x.name) }, { key: "size", label: "计划人数", type: "number", value: 45 }, { key: "homeroom", label: "分配固定课室（自动同步上课地点管理）", type: "select", options: hrOpts, value: freeHrs[0] ? freeHrs[0].id : "" }];
        drawer({ title: "新建班级", width: 560, body: form(f), footer: [{ text: "取消" }, { text: "保存", type: "primary", onClick: d => { const v = readForm(d.body, f); if (!v) return false; if (clsOf(v.name)) { toast("班级名称已存在", "warn"); return false; } const dp = DEPTS.find(x => x.name === v.dept); const nc = { id: v.name, name: v.name, grade: v.grade, dept: v.dept, deptShort: dp.short, major: v.major, size: +v.size || 45, headTeacher: v.ht, homeroom: "", status: "在校", logs: [{ time: nowStr(), text: `${ME} 新建班级` }] }; NEW_CLASSES.push(nc); if (v.homeroom && window.DOMAIN && DOMAIN.ROOMS) { const br = DOMAIN.ROOMS.bindClass(v.homeroom, v.name, ME, { dept: v.dept, headTeacher: v.ht }); if (br.ok) nc.homeroom = br.room.name; } STORE.log(ME, "新建班级", v.name); toast(nc.homeroom ? `班级已创建并绑定固定课室「${nc.homeroom}」` : "班级已创建，可在学籍档案中分班", "ok"); t.reload(); renderKpi(); } }] });
      });
      bindExport(el, "班级信息", "无敏感字段");
      const offRm = STORE.on("room:update", () => { if (el.isConnected) { t.reload(); renderKpi(); } });
      if (ctx && ctx.onDestroy) ctx.onDestroy(offRm);
    }
  });

  /* ---------------- 学籍异动 ---------------- */
  const NODES = ["班主任审核", "专业部审核", "学生科审批", "分管校长审批"];
  const CHANGES = (function () {
    const rng = makeRng(3131);
    const types = [["休学", 3], ["复学", 2], ["转专业", 3], ["转班", 2], ["留级", 1], ["退学", 2], ["转学", 1], ["保留学籍", 2]];
    const reasons = { "休学": ["因病需住院治疗（附三甲医院诊断证明）", "家庭变故需回家照顾"], "复学": ["休学期满，病愈复学（附复查证明）"], "转专业": ["对所学专业不适应，申请转入兴趣专业", "身体原因不适合实训岗位"], "转班": ["宿舍与班级调整", "随转专业同步转班"], "留级": ["本学年补考后仍有 4 门课程不及格", "休学复学后跟读下一年级"], "退学": ["家庭原因自愿退学", "已应征入伍"], "转学": ["随父母工作调动转学至惠州"], "保留学籍": ["应征入伍保留学籍", "参加省集训队保留学籍"] };
    const list = [];
    for (let i = 0; i < 18; i++) {
      const s = STUDENTS[rng.int(2, STUDENTS.length - 1)]; const type = rng.weighted(types);
      const node = rng.int(0, 4); const rej = node < 4 && rng.chance(0.12);
      const toCls = type === "转专业" || type === "转班" || type === "留级" ? rng.pick(CLASSES.filter(c => c.dept === s.dept || type === "转专业")).name : "";
      list.push({ id: "YD2026" + String(60 - i).padStart(3, "0"), no: s.no, name: s.name, cls: s.cls, dept: s.dept, type, from: s.cls, to: toCls, reason: rng.pick(reasons[type]), applyAt: fmtDate(daysAgo(rng.int(1, 60)), true).slice(0, 16), node, status: rej ? "已驳回" : node >= 4 ? "已生效" : "审批中", period: type === "休学" || type === "保留学籍" ? "2026-12 至 2027-06" : "", logs: [] });
    }
    // 演示用：一条待学生科审批的转专业申请
    list.unshift({ id: "YD2026061", no: "2025020133", name: "叶*晨", cls: "25电子1班", dept: "电子信息专业部", type: "转专业", from: "25电子1班", to: "25无人机1班", reason: "对无人机操控兴趣浓厚，已通过无人机专业面试；原专业成绩合格", applyAt: "2026-12-02 10:15", node: 2, status: "审批中", period: "", logs: [] });
    return list;
  })();
  const CH_TONE = { "审批中": "accent", "已生效": "ok", "已驳回": "danger" };
  PC.page("stu/change", {
    render(el) {
      const all = () => PC.scopeFilter(CHANGES);
      el.innerHTML = `${PC.header({ title: "学籍异动", desc: "休学 / 复学 / 转专业 / 转班 / 留级 / 退学 / 转学 / 保留学籍；审批流：班主任 → 专业部 → 学生科 → 分管校长，生效后自动同步学籍状态并上报学籍系统", actions: `${btnExp}<button class="btn primary" data-add>${icon("add-line")}新建异动申请</button>` })}<div data-kpi></div><div class="card" data-tbl></div>`;
      const renderKpi = () => { const R = all(); el.querySelector("[data-kpi]").innerHTML = kpis([{ label: "审批中", value: R.filter(c => c.status === "审批中").length, icon: "timer-line", tone: "warn", foot: `待学生科 ${R.filter(c => c.status === "审批中" && c.node === 2).length} 条` }, { label: "本学期生效", value: R.filter(c => c.status === "已生效").length, icon: "checkbox-circle-line" }, { label: "休学 / 保留学籍", value: R.filter(c => ["休学", "保留学籍"].includes(c.type) && c.status === "已生效").length, icon: "time-line" }, { label: "退学 / 转学", value: R.filter(c => ["退学", "转学"].includes(c.type) && c.status === "已生效").length, icon: "logout-box-r-line", foot: "计入巩固率统计" }], 4); };
      renderKpi();
      const t = table(el.querySelector("[data-tbl]"), {
        rowKey: "id", selectable: true, dataFn: all,
        filters: [{ key: "q", placeholder: "姓名 / 学号 / 单号", match: (r, v) => (r.name + r.no + r.id).includes(v) }, { key: "type", label: "异动类型", type: "select", options: ["休学", "复学", "转专业", "转班", "留级", "退学", "转学", "保留学籍"], width: 110 }, { key: "status", label: "状态", type: "select", options: ["审批中", "已生效", "已驳回"], width: 100 }, { key: "dept", label: "专业部", type: "select", options: DEPTS.map(d => d.name), width: 150 }],
        batchActions: [{ text: "批量通过当前节点", icon: "check-line", type: "primary", onClick: (rows, api) => { const ok = rows.filter(r => r.status === "审批中"); ok.forEach(r => advance(r, "批量审批通过")); toast(ok.length ? `已通过 ${ok.length} 条` : "所选记录不在审批中", ok.length ? "ok" : "warn"); api.clearSelection(); renderKpi(); } }],
        columns: [{ title: "单号", render: r => `<span class="num">${r.id}</span>` }, { title: "异动类型", render: r => tag(r.type, ["退学", "转学"].includes(r.type) ? "warn" : "brand") }, { title: "学生", render: r => `${esc(r.name)}<div class="muted num" style="font-size:12px;">${esc(r.no)}</div>` }, { title: "原班级", render: r => esc(r.from) }, { title: "异动去向", render: r => esc(r.to || r.period || "—") }, { title: "申请时间", render: r => `<span class="num">${r.applyAt.slice(5)}</span>` }, { title: "当前节点", render: r => r.status === "审批中" ? esc(NODES[r.node]) : `<span class="muted">—</span>` }, { title: "状态", render: r => tag(r.status, CH_TONE[r.status]) }, { title: "操作", cls: "c-ops", render: r => ops([{ op: "view", text: r.status === "审批中" ? "审批" : "查看" }]) }],
        onRowClick: r => view(r), onOp: (op, r) => view(r)
      });
      function advance(r, note) {
        r.logs.push({ time: nowStr(), text: `${NODES[r.node]}通过（${r.node === 2 ? ME : r.node === 0 ? htOf(r.from) : r.node === 1 ? "专业部主任" : "分管校长"}）${note ? "：" + esc(note) : ""}`, tone: "ok" });
        r.node++;
        if (r.node >= NODES.length) {
          r.status = "已生效";
          const s = stuOf(r.no);
          if (s) {
            const map = { "休学": "休学", "保留学籍": "保留学籍", "退学": "退学", "转学": "转学", "复学": "在校" };
            if (map[r.type]) s.status = map[r.type];
            if (r.to) { const c = clsOf(r.to); if (c) Object.assign(s, { cls: c.name, dept: c.dept, major: c.major, grade: c.grade, deptShort: c.deptShort }); }
          }
          r.logs.push({ time: nowStr(), text: "异动生效，学籍状态已更新并上报全国中职学籍系统", tone: "ok" });
          STORE.emit("stu:update", { change: r });
        }
        STORE.log(ME, "学籍异动审批通过", `${r.id} ${r.name} ${r.type}（${NODES[Math.min(r.node, NODES.length) - 1]}）`);
      }
      function view(r) {
        const op = [{ key: "note", label: "审批意见", type: "textarea", full: true, placeholder: "驳回时必须填写" }];
        const base = [{ time: r.applyAt, text: `${esc(htOf(r.from))}（班主任）代学生发起${esc(r.type)}申请` }].concat(Array.from({ length: Math.min(r.node, NODES.length) }, (_, i) => ({ time: r.applyAt, text: `${NODES[i]}通过`, tone: "ok" })).filter((x, i) => !r.logs.some(l => l.text.startsWith(NODES[i]))));
        const d = drawer({ title: `学籍异动 · ${r.id}`, width: 760, body: `<div class="row wrap" style="gap:8px;margin-bottom:14px;">${tag(r.status, CH_TONE[r.status])}${tag(r.type, "brand")}<b style="font-size:15px;">${esc(r.name)} · ${esc(r.from)}${r.to ? " → " + esc(r.to) : ""}</b></div>
          ${steps([{ label: "提交申请", state: "done", meta: r.applyAt.slice(5, 10) }].concat(NODES.map((n, i) => ({ label: n, state: r.status === "已驳回" && i === r.node ? "err" : i < r.node ? "done" : i === r.node && r.status === "审批中" ? "cur" : "" }))).concat([{ label: "生效同步", state: r.status === "已生效" ? "done" : "" }]))}
          <div class="mt16">${desc([["学生", `${esc(r.name)}（${esc(r.no)}）${stuOf(r.no) ? ` <button class="btn text" data-p="${r.no}">一人一档</button>` : ""}`], ["专业部", esc(r.dept)], ["异动类型", esc(r.type)], ["原班级", esc(r.from)], ["异动去向", esc(r.to || "—")], ["期限", esc(r.period || "—")], ["申请原因", esc(r.reason), true], ["证明材料", `${icon("file-text-line")} 申请表.pdf　${icon("image-line")} 证明材料.jpg`, true]])}</div>
          <div class="stu-sec">流转记录</div>${timeline(base.concat(r.logs))}
          ${r.status === "审批中" ? `<div class="stu-sec">审批 · 当前节点：${NODES[r.node]}</div>${form(op)}` : ""}`,
          footer: r.status === "审批中" ? [{ text: "取消" }, { text: "驳回", type: "danger", onClick: dd => { const v = dd.body.querySelector('[name="note"]').value.trim(); if (!v) { toast("驳回必须填写审批意见", "warn"); return false; } r.status = "已驳回"; r.logs.push({ time: nowStr(), text: `${NODES[r.node]}驳回（${ME}）：${esc(v)}`, tone: "danger" }); STORE.log(ME, "学籍异动驳回", `${r.id} ${r.name}`, "成功", v); toast("已驳回，结果通知班主任与家长", "warn"); t.reload(); renderKpi(); } }, { text: "通过", type: "primary", onClick: dd => { const v = dd.body.querySelector('[name="note"]').value.trim(); advance(r, v); toast(r.status === "已生效" ? "审批完成，异动已生效并同步学籍系统" : `已通过，流转至「${NODES[r.node]}」`, "ok"); t.reload(); renderKpi(); } }] : [{ text: "关闭" }] });
        UI.on(d.el, "click", "[data-p]", (e, b) => { d.close(); PC.go("stu/profile", { no: b.dataset.p }); });
      }
      UI.on(el, "click", "[data-add]", () => {
        const f = [{ key: "type", label: "异动类型", type: "select", required: true, options: ["休学", "复学", "转专业", "转班", "留级", "退学", "转学", "保留学籍"] }, { key: "no", label: "选择学生", type: "select", multiple: true, full: true, required: true, placeholder: "搜索姓名 / 学号 / 班级，可多选学生批量发起异动", options: PC.scopeFilter(STUDENTS).map(s => ({ value: s.no, label: `${s.name} · ${s.no} · ${s.cls}` })) }, { key: "to", label: "转入班级", type: "select", placeholder: "转专业 / 转班 / 留级时选择", options: CLASSES.map(c => c.name) }, { key: "period", label: "期限", type: "input", placeholder: "休学 / 保留学籍填写，例：2027-01 至 2027-06" }, { key: "reason", label: "申请原因", type: "textarea", full: true, required: true }, { key: "att", label: "证明材料", type: "upload", full: true, placeholder: "诊断证明 / 入伍通知书等" }];
        drawer({ title: "新建学籍异动申请（支持多选学生）", width: 760, body: form(f), footer: [{ text: "取消" }, { text: "提交审批", type: "primary", onClick: d => { const v = readForm(d.body, f); if (!v) return false; if (["转专业", "转班", "留级"].includes(v.type) && !v.to) { toast("请选择转入班级", "warn"); return false; } const nos = Array.isArray(v.no) ? v.no : [v.no]; const stus = nos.map(stuOf).filter(Boolean); stus.forEach(s => CHANGES.unshift({ id: STORE.seq("YD2026"), no: s.no, name: s.name, cls: s.cls, dept: s.dept, type: v.type, from: s.cls, to: v.to, reason: v.reason, applyAt: nowStr(), node: 1, status: "审批中", period: v.period, logs: [{ time: nowStr(), text: `班主任审核通过（${esc(htOf(s.cls))}）`, tone: "ok" }] })); STORE.log(ME, "新建学籍异动申请", `${stus.map(s => s.name).join("、")} ${v.type}`); toast(`已提交 ${stus.length} 条异动申请，流转至专业部审核`, "ok"); t.reload(); renderKpi(); } }] });
      });
      listen(el, "stu:update", () => { t.reload(); renderKpi(); });
      bindExport(el, "学籍异动台账");
    }
  });

  /* ---------------- 家长绑定 ---------------- */
  const BIND = {};
  function bindOf(s) {
    if (BIND[s.no]) return BIND[s.no];
    const b = basicFor(s); const rng = rngFor(s.no + "p");
    return (BIND[s.no] = { no: s.no, sname: s.name, cls: s.cls, dept: s.dept, parent: b.parent, rel: b.rel, phone: b.pphone, status: s.parentBound ? "已绑定" : rng.chance(0.4) ? "待审核" : "未绑定", at: s.parentBound ? fmtDate(daysAgo(rng.int(60, 400))) : "", way: rng.pick(["微信公众号", "小程序扫码", "班主任邀请"]), second: s.parentBound && rng.chance(0.35) ? `${rng.pick(["母亲", "祖母"])} · ${maskPhone(rng)}` : "", logs: [] });
  }
  const BT = { "已绑定": "ok", "待审核": "accent", "未绑定": "", "已邀请": "brand" };
  PC.page("stu/parent", {
    render(el) {
      const all = () => PC.scopeFilter(STUDENTS).map(bindOf).map(b => { const s = stuOf(b.no); if (s) { b.sname = s.name; b.cls = s.cls; b.dept = s.dept; } return b; });
      el.innerHTML = `${PC.header({ title: "家长绑定", desc: "家长通过微信公众号或小程序绑定学生，支持按标准 Excel 模板批量导入家长联系方式；一名学生最多绑定 3 位监护人", actions: `<button class="btn" data-import>${icon("file-excel-2-line")}Excel 导入</button>${btnExp}<button class="btn primary" data-add>${icon("user-add-line")}新增绑定</button>` })}<div data-kpi></div><div class="card" data-tbl></div>`;
      const renderKpi = () => { const R = all(), c = s => R.filter(b => b.status === s).length; el.querySelector("[data-kpi]").innerHTML = kpis([{ label: "绑定率", value: R.length ? (c("已绑定") / R.length * 100).toFixed(1) : "0", unit: "%", icon: "parent-line" }, { label: "已绑定", value: c("已绑定"), icon: "checkbox-circle-line" }, { label: "待审核", value: c("待审核"), icon: "time-line", tone: c("待审核") ? "warn" : "" }, { label: "未绑定", value: c("未绑定") + c("已邀请"), icon: "error-warning-line", foot: `已邀请 ${c("已邀请")}` }], 4); };
      renderKpi();
      const t = table(el.querySelector("[data-tbl]"), {
        rowKey: "no", selectable: true, dataFn: all,
        filters: [{ key: "q", placeholder: "学生 / 家长 / 学号", match: (r, v) => (r.sname + r.parent + r.no).includes(v) }, { key: "status", label: "状态", type: "select", options: Object.keys(BT), width: 100 }, { key: "dept", label: "专业部", type: "select", options: DEPTS.map(d => d.name), width: 150 }],
        batchActions: [
          { text: "审核通过", icon: "check-line", type: "primary", onClick: (rows, api) => { const ok = rows.filter(r => r.status === "待审核"); ok.forEach(r => { r.status = "已绑定"; r.at = fmtDate(DATA.TODAY); const s = stuOf(r.no); if (s) s.parentBound = true; r.logs.push({ time: nowStr(), text: `${ME} 审核通过` }); }); STORE.log(ME, "批量审核家长绑定", ok.length + " 条"); toast(ok.length ? `已通过 ${ok.length} 条绑定申请` : "所选记录无待审核申请", ok.length ? "ok" : "warn"); api.clearSelection(); renderKpi(); } },
          { text: "发送绑定邀请", icon: "send-plane-line", onClick: (rows, api) => { const ok = rows.filter(r => r.status === "未绑定"); ok.forEach(r => { r.status = "已邀请"; r.logs.push({ time: nowStr(), text: `${ME} 发送短信绑定邀请` }); }); STORE.log(ME, "发送家长绑定邀请", ok.length + " 人"); toast(ok.length ? `已向 ${ok.length} 位家长发送短信邀请` : "所选记录均已绑定或已邀请", ok.length ? "ok" : "warn"); api.clearSelection(); renderKpi(); } }
        ],
        columns: [{ title: "学生", render: r => `${esc(r.sname)}<div class="muted num" style="font-size:12px;">${r.no}</div>` }, { title: "班级", render: r => esc(r.cls) }, { title: "监护人", render: r => `${esc(r.parent)}（${esc(r.rel)}）` }, { title: "手机号", render: r => `<span class="num">${esc(r.phone)}</span>` }, { title: "其他监护人", render: r => r.second ? esc(r.second) : `<span class="muted">—</span>` }, { title: "绑定方式", render: r => r.status === "已绑定" ? esc(r.way) : `<span class="muted">—</span>` }, { title: "绑定时间", render: r => `<span class="num">${r.at || "—"}</span>` }, { title: "状态", render: r => tag(r.status, BT[r.status]) }],
        onRowClick: r => view(r)
      });
      function view(r) {
        const footer = r.status === "待审核" ? [{ text: "驳回", onClick: () => { r.status = "未绑定"; r.logs.push({ time: nowStr(), text: `${ME} 驳回：手机号与学籍登记不一致` }); STORE.log(ME, "驳回家长绑定", r.no); toast("已驳回", "warn"); t.reload(); renderKpi(); } }, { text: "审核通过", type: "primary", onClick: () => { r.status = "已绑定"; r.at = fmtDate(DATA.TODAY); const s = stuOf(r.no); if (s) s.parentBound = true; r.logs.push({ time: nowStr(), text: `${ME} 审核通过` }); STORE.log(ME, "审核家长绑定", r.no); toast("已通过，家长可接收假条确认与通知", "ok"); t.reload(); renderKpi(); } }]
          : r.status === "已绑定" ? [{ text: "关闭" }, { text: "解除绑定", type: "danger", onClick: () => { UI.confirm(`确定解除 ${esc(r.parent)} 与 ${esc(r.sname)} 的绑定？解除后家长将无法确认假条。`, () => { r.status = "未绑定"; r.at = ""; const s = stuOf(r.no); if (s) s.parentBound = false; r.logs.push({ time: nowStr(), text: `${ME} 解除绑定` }); STORE.log(ME, "解除家长绑定", `${r.sname}（${r.no}）`); toast("已解除绑定", "ok"); t.reload(); renderKpi(); }, { danger: true, okText: "解除" }); } }]
          : [{ text: "关闭" }, { text: "发送邀请", type: "primary", onClick: () => { r.status = "已邀请"; r.logs.push({ time: nowStr(), text: `${ME} 发送短信绑定邀请` }); STORE.log(ME, "发送家长绑定邀请", r.no); toast("已发送短信邀请", "ok"); t.reload(); renderKpi(); } }];
        drawer({ title: `家长绑定 · ${r.sname}`, width: 560, body: `${desc([["学生", `${esc(r.sname)}（${r.no}）`], ["班级", esc(r.cls)], ["监护人", `${esc(r.parent)}（${esc(r.rel)}）`], ["手机号", esc(r.phone)], ["其他监护人", esc(r.second || "—")], ["状态", tag(r.status, BT[r.status])], ["绑定方式", esc(r.status === "已绑定" ? r.way : "—")], ["绑定时间", r.at || "—"]], 2)}<div class="stu-sec">家长端权限</div><div class="row wrap" style="gap:8px;">${["假条确认", "考勤查看", "德育查看", "成绩查看", "缴费", "联系班主任"].map(x => tag(x, r.status === "已绑定" ? "brand" : "")).join("")}</div><div class="stu-sec">操作记录</div>${r.logs.length ? timeline(r.logs) : `<div class="muted" style="font-size:13px;">暂无</div>`}`, footer });
      }
      UI.on(el, "click", "[data-add]", () => {
        const f = [{ key: "no", label: "绑定学生", type: "select", multiple: true, full: true, required: true, placeholder: "搜索姓名 / 学号 / 班级，支持多子女家庭一次多选绑定", options: PC.scopeFilter(STUDENTS).map(s => ({ value: s.no, label: `${s.name} · ${s.no} · ${s.cls}` })) }, { key: "name", label: "监护人姓名", type: "input", required: true }, { key: "rel", label: "关系", type: "select", options: ["父亲", "母亲", "祖父", "祖母", "其他监护人"] }, { key: "phone", label: "手机号", type: "input", required: true }];
        drawer({ title: "新增家长绑定", width: 580, body: form(f), footer: [{ text: "取消" }, { text: "保存并发送验证短信", type: "primary", onClick: d => { const v = readForm(d.body, f); if (!v) return false; if (!/^1\d{10}$/.test(v.phone)) { toast("请输入 11 位手机号", "warn"); return false; } const nos = Array.isArray(v.no) ? v.no : [v.no]; const stus = nos.map(stuOf).filter(Boolean); const ph = v.phone.replace(/^(\d{3})\d{4}(\d{4})$/, "$1****$2"); stus.forEach(s => { const b = bindOf(s); if (b.status === "已绑定") b.second = `${v.rel} · ${ph}`; else Object.assign(b, { parent: maskName(v.name), rel: v.rel, phone: ph, status: "待审核" }); b.logs.push({ time: nowStr(), text: `${ME} 新增监护人 ${esc(maskName(v.name))}（${v.rel}）` }); }); STORE.log(ME, "新增家长绑定", `${stus.map(s => s.name).join("、")} ${v.rel}`, "成功", "手机号脱敏存储"); toast(`已为 ${stus.length} 名学生保存家长绑定，短信验证后生效`, "ok"); t.reload(); renderKpi(); } }] });
      });
      UI.on(el, "click", "[data-import]", () => {
        const unb = PC.scopeFilter(STUDENTS).filter(s => !s.parentBound);
        const refList = (unb.length >= 2 ? unb : PC.scopeFilter(STUDENTS)).slice(0, 6);
        const outStu = STUDENTS.find(s => PC.perm.allowStudent(s));
        const RELS = ["父亲", "母亲", "祖父", "祖母", "其他监护人"];
        const cols = [
          { key: "no", label: "学号", required: true, width: 120, note: PC.scope.level === "class" ? `仅限「${PC.scope.cls}」在籍学生学号` : "须与当前管理范围内在校生学号一致", example: refList[0] ? refList[0].no : "2024010315" },
          { key: "sname", label: "学生姓名", width: 90, note: "用于人工核对（系统以学号匹配）", example: refList[0] ? refList[0].name : "黄*明" },
          { key: "parent", label: "监护人姓名", required: true, width: 100, note: "填写真实姓名，入库后按脱敏策略展示", example: "黄志强" },
          { key: "rel", label: "与学生关系", required: true, width: 95, note: "父亲 / 母亲 / 祖父 / 祖母 / 其他监护人", example: "父亲", aliases: ["关系"] },
          { key: "phone", label: "监护人手机号", required: true, width: 125, note: "11位有效手机号，用于微信绑定及假条通知", example: "13829301122", aliases: ["手机号", "联系电话"] },
          { key: "mode", label: "导入方式", width: 100, note: "直接生效 / 待审核，默认直接生效", example: "直接生效" }
        ];
        UI.excelImport({
          title: "批量导入家长绑定（Excel）",
          fileName: PC.scope.level === "class" ? `${PC.scope.cls}_家长绑定导入模板` : "家长绑定导入模板",
          scopeSubject: "家长绑定",
          desc: "支持按班主任收集的家校联系表批量导入家长手机号；系统按学号校验管理范围权限并匹配学籍库。",
          columns: cols,
          templateSamples: refList.slice(0, 2).map((s, i) => ({
            no: s.no, sname: s.name, parent: (s.name[0] || "张") + (i ? "丽芳" : "建华"),
            rel: i ? "母亲" : "父亲", phone: `1382930${1122 + i * 11}`, mode: "直接生效"
          })),
          demoFileName: PC.scope.level === "class" ? `${PC.scope.cls}_家长联系方式绑定表.xlsx` : "2026秋_家长联系方式绑定汇总表.xlsx",
          demoRows: () => refList.map((s, i) => ({
            no: i === refList.length - 1 ? (outStu ? outStu.no : "2099999999") : s.no,
            sname: i === refList.length - 1 && outStu ? outStu.name : s.name,
            parent: (s.name[0] || "李") + ["志强", "秀兰", "伟明", "桂英", "建国", "玉梅"][i % 6],
            rel: RELS[i % 2],
            phone: i === 2 ? "1382930" : `1382930${2100 + i * 17}`,
            mode: i % 3 === 1 ? "待审核" : "直接生效"
          })),
          validate(r) {
            const errs = [];
            if (r.no) {
              const se = PC.perm.allowStudent(r.no);
              if (se) errs.push(se);
            }
            if (r.rel && !RELS.includes(r.rel)) errs.push("关系须为父亲/母亲/祖父/祖母/其他监护人");
            if (r.phone && !/^1\d{10}$/.test(r.phone)) errs.push("手机号须为11位数字");
            return errs;
          },
          onTemplateDownload: fn => STORE.log(ME, "下载家长绑定导入模板", fn),
          onCommit(validRows, { fileName, badCount }) {
            validRows.forEach(r => {
              const s = stuOf(r.no); if (!s) return;
              const b = bindOf(s);
              const ph = r.phone.replace(/^(\d{3})\d{4}(\d{4})$/, "$1****$2");
              const pName = maskName(r.parent);
              const active = r.mode !== "待审核";
              if (b.status === "已绑定" && b.parent !== pName) {
                b.second = `${r.rel} · ${ph}`;
              } else {
                Object.assign(b, { parent: pName, rel: r.rel, phone: ph, status: active ? "已绑定" : "待审核", at: active ? fmtDate(DATA.TODAY) : "", way: "Excel 批量导入" });
                if (active) s.parentBound = true;
              }
              b.logs.push({ time: nowStr(), text: `${ME} 通过 Excel 批量导入绑定 ${esc(pName)}（${r.rel}）` });
            });
            STORE.log(ME, "Excel 批量导入家长绑定", `${validRows.length} 条（${fileName}）`, "成功", "手机号已脱敏存储");
            STORE.emit("stu:update", {});
            t.reload(); renderKpi();
            return `已导入 ${validRows.length} 条家长绑定记录${badCount ? `，跳过 ${badCount} 条异常行` : ""}`;
          }
        });
      });
      bindExport(el, "家长绑定名单", "手机号已脱敏");
    }
  });

  /* ---------------- 学业报告单 ---------------- */
  const REPORT = { generated: new Set(["24数控1班", "24汽修2班"]), pushed: new Set(["24数控1班"]), comments: {} };
  function commentFor(s) {
    if (REPORT.comments[s.no]) return REPORT.comments[s.no];
    if (s.no === S.no) return "该生学习态度端正，专业技能扎实，在河源市职业院校技能大赛数控车项目中获得二等奖并取得 1+X 职业技能等级证书。热心集体事务，乐于助人。希望继续保持，在文化课上进一步提高。";
    if (s.no === A.no) return "该生动手能力较强，汽修实训课表现积极。本学期出现迟到与夜不归宿情况，作息纪律意识有待加强。希望家校共同督促，遵守校规校纪，把精力更多投入到学习中。";
    const rng = rngFor(s.no + "c");
    return rng.pick(["该生遵守校纪校规，学习认真，与同学相处融洽。", "该生积极参加班级活动，专业课成绩稳步提升。"]) + rng.pick(["希望在文化课上多下功夫。", "希望继续保持，争取更大进步。", "希望进一步加强时间管理。"]);
  }
  function reportHtml(s) {
    const term = termsFor(s); const t = term.length > 1 ? term[term.length - 2] : term[0];
    const g = gradesFor(s, t); const cur = t.startsWith("2026–2027");
    const recs = D.MORAL_RECORDS.filter(r => r.no === s.no && r.status !== "已撤销");
    const ls = D.LEAVES.filter(l => l.no === s.no);
    const late = gateLog(s).filter(x => x.ok === "迟到").length;
    return `<div class="report-paper">
      <h1>河源理工学校学生学业报告单</h1><div class="rp-sub">${esc(t)}</div>
      <table class="stu-rp"><tbody><tr><th>姓名</th><td class="c">${esc(s.name)}</td><th>学号</th><td class="c num">${s.no}</td><th>班级</th><td class="c">${esc(s.cls)}</td></tr><tr><th>专业</th><td class="c" colspan="3">${esc(s.major)}</td><th>班主任</th><td class="c">${esc(htOf(s.cls))}</td></tr></tbody></table>
      <h2>学业成绩</h2>
      <table class="stu-rp"><thead><tr><th>课程</th><th>类别</th><th>学分</th><th>平时</th><th>${cur ? "期中" : "期末"}</th><th>${cur ? "—" : "总评"}</th></tr></thead><tbody>${g.map(z => `<tr><td>${esc(z.course)}</td><td class="c">${z.type}</td><td class="c num">${z.credit}</td><td class="c num">${z.ps}</td><td class="c num">${cur ? z.mid : z.ex}</td><td class="c num">${cur ? "—" : z.total + (z.makeup ? "（" + z.makeup + "）" : "")}</td></tr>`).join("")}</tbody></table>
      <h2>德育与考勤</h2>
      <table class="stu-rp"><tbody><tr><th>德育分</th><td class="c num">${s.moral}</td><th>加分</th><td class="c num">+${recs.filter(r => r.points > 0).reduce((a, r) => a + r.points, 0)}</td><th>扣分</th><td class="c num">${recs.filter(r => r.points < 0).reduce((a, r) => a + r.points, 0)}</td></tr><tr><th>请假</th><td class="c">${ls.length} 次</td><th>近两周迟到</th><td class="c">${late} 次</td><th>奖惩</th><td class="c">${recs.some(r => r.ruleId === "R11") ? "市级技能竞赛获奖" : "无"}</td></tr></tbody></table>
      <h2>班主任评语</h2><p style="text-indent:2em;margin:6px 0;">${esc(commentFor(s))}</p>
      <h2>家长意见</h2><p class="muted" style="margin:6px 0;">（家长可在微信端查看并填写回执）</p>
      <div class="stu-sign"><span>班主任：${esc(htOf(s.cls))}</span><span>河源理工学校学生科（盖章）</span><span>${fmtDate(DATA.TODAY)}</span></div></div>`;
  }
  PC.page("stu/report", {
    render(el, ctx) {
      const classes = PC.scopeFilter(CLASSES.map(c => ({ ...c, cls: c.name })));
      let cls = (ctx.scope.level === "class" && ctx.scope.cls) || (classes.find(c => c.name === S.cls) ? S.cls : (classes[0] || {}).name);
      let cur = null;
      el.innerHTML = `${PC.header({ title: "学业报告单", desc: `${SCHOOL.term} · 汇总成绩、德育、考勤与班主任评语，生成后推送家长微信端`, actions: `<button class="btn" data-gen>${icon("file-chart-line")}生成本班报告单</button><button class="btn" data-print>${icon("printer-line")}打印</button><button class="btn primary" data-push>${icon("send-plane-line")}推送家长</button>` })}
        <div data-kpi></div>
        <div class="split"><div class="card"><div class="card-hd"><select class="select" data-cls style="width:100%;">${classes.map(c => `<option ${c.name === cls ? "selected" : ""}>${esc(c.name)}</option>`).join("")}</select></div><div class="tree" data-list style="max-height:560px;overflow:auto;"></div></div>
        <div><div class="card"><div class="card-hd"><h3 data-ttl>报告预览</h3><div class="row" data-st></div></div><div class="card-bd" data-pv style="background:var(--surface-2);"></div></div>
        <div class="card mt12"><div class="card-hd"><h3>编辑班主任评语</h3></div><div class="card-bd"><textarea class="textarea" data-cmt style="width:100%;min-height:80px;"></textarea><div class="row mt8" style="justify-content:flex-end;"><button class="btn primary sm" data-save>保存评语</button></div></div></div></div></div>`;
      const renderKpi = () => { const n = PC.scopeNum; el.querySelector("[data-kpi]").innerHTML = kpis([{ label: "应生成", value: fmt(n(SCHOOL.students)), unit: "份", icon: "file-list-2-line" }, { label: "已生成班级", value: REPORT.generated.size, unit: "个", icon: "file-chart-line" }, { label: "已推送班级", value: REPORT.pushed.size, unit: "个", icon: "send-plane-line" }, { label: "家长已查看", value: REPORT.pushed.size ? "86.4" : "0", unit: "%", icon: "eye-line", foot: "按已推送统计" }], 4); };
      const list = () => STUDENTS.filter(s => s.cls === cls);
      const renderList = () => {
        const L = list();
        el.querySelector("[data-list]").innerHTML = L.length ? L.map(s => `<div class="tn ${cur && cur.no === s.no ? "on" : ""}" data-no="${s.no}">${icon("user-3-line")}${esc(s.name)}<span class="cnt">${s.no.slice(-4)}</span></div>`).join("") : UI.empty("样本中暂无该班学生");
        if (!cur || cur.cls !== cls) { cur = L[0] || null; }
        renderPv();
      };
      const renderPv = () => {
        el.querySelectorAll("[data-no]").forEach(n => n.classList.toggle("on", cur && n.dataset.no === cur.no));
        el.querySelector("[data-st]").innerHTML = REPORT.pushed.has(cls) ? tag("已推送家长", "ok") : REPORT.generated.has(cls) ? tag("已生成", "brand") : tag("未生成");
        el.querySelector("[data-ttl]").textContent = cur ? `报告预览 · ${cur.name}` : "报告预览";
        el.querySelector("[data-pv]").innerHTML = cur ? reportHtml(cur) : UI.empty("请选择学生");
        el.querySelector("[data-cmt]").value = cur ? commentFor(cur) : "";
      };
      renderKpi(); renderList();
      UI.on(el, "change", "[data-cls]", (e, s) => { cls = s.value; cur = null; renderList(); });
      UI.on(el, "click", "[data-no]", (e, n) => { cur = stuOf(n.dataset.no); renderPv(); });
      UI.on(el, "click", "[data-save]", () => { if (!cur) return; const v = el.querySelector("[data-cmt]").value.trim(); if (!v) { toast("评语不能为空", "warn"); return; } REPORT.comments[cur.no] = v; STORE.log(ME, "修改学业报告单评语", `${cur.name}（${cur.no}）`); toast("评语已保存", "ok"); renderPv(); });
      UI.on(el, "click", "[data-gen]", () => { REPORT.generated.add(cls); STORE.log(ME, "生成学业报告单", cls); toast(`已生成 ${cls} 报告单`, "ok"); renderKpi(); renderPv(); });
      UI.on(el, "click", "[data-push]", () => { if (!REPORT.generated.has(cls)) { toast("请先生成本班报告单", "warn"); return; } UI.confirm(`确认将 ${esc(cls)} 学业报告单推送至家长微信端？`, () => { REPORT.pushed.add(cls); STORE.log(ME, "推送学业报告单", cls); toast("已推送，家长可在微信端查看并回执", "ok"); renderKpi(); renderPv(); }, { okText: "推送" }); });
      UI.on(el, "click", "[data-print]", () => { STORE.log(ME, "打印学业报告单", cur ? cur.name : cls); toast("已发送至打印队列", "ok"); });
    }
  });
})();
