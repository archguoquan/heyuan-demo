/* =========================================================
   PC · 实训管理：实训室档案 / 预约排期 / 安全准入 / 设备台账 / 仓库管理 / 耗材库存（扩展）
   - 预约排期：.sched 周视图；新建预约与 Excel 批量导入均校验班级安全准入，未通过即拦截
   - 监听小程序 STORE 事件 "lab:book" {booking}，写入日历并回传 "lab:book:result"
   - 仓库管理与耗材库存双向联动：库房 CRUD / 库间调拨 / 库存盘点 / 出入库总流水 / 全模块真实 Excel 批量导入导出
   ========================================================= */
(function () {
  "use strict";
  const { icon, esc, tag, kpis, card, table, ops, drawer, modal, desc, timeline, steps, form, readForm, toast, chart, confirm } = UI;
  const { SCHOOL, PERSONS, CLASSES, STUDENTS, DEPTS, makeRng, genName, maskName, fmt, pad, fmtDate, daysAgo } = DATA;
  const ME = "实训中心 · 叶*峰";
  const nowStr = () => { const d = new Date(); return `${fmtDate(DATA.TODAY)} ${pad(d.getHours())}:${pad(d.getMinutes())}`; };
  const hash = s => { let h = 2166136261; for (const c of String(s)) { h ^= c.charCodeAt(0); h = Math.imul(h, 16777619); } return h >>> 0; };
  const exportXls = (fileName, columns, rows, sheetTitle) => UI.exportExcel({
    fileName, sheetTitle, columns, rows,
    onExport: (fn, n) => STORE.log(ME, "Excel 导出", `${fn}（${n} 条）`)
  });
  const deptPermErr = dept => {
    if (PC.scope && PC.scope.level === "dept" && dept && dept !== PC.scope.dept) {
      return `越权：当前视角仅允许操作「${PC.scope.dept}」数据`;
    }
    return "";
  };
  const deptOpts = DEPTS.map(d => d.name);
  const clsDept = n => (CLASSES.find(c => c.name === n) || {}).dept || "";
  const clsSize = n => (CLASSES.find(c => c.name === n) || {}).size || 45;
  const RISK_TONE = { "高": "danger", "中": "warn", "低": "" };

  UI.style("lab", `
    .page-root .grid.g5 { grid-template-columns:repeat(5,minmax(0,1fr)); }
    .lb-wrap { display:grid; grid-template-columns:260px minmax(0,1fr); gap:12px; align-items:start; }
    .lb-list { max-height:640px; overflow:auto; }
    .lb-item { padding:9px 12px; border-bottom:1px solid var(--line-2); cursor:pointer; font-size:13px; }
    .lb-item:hover { background:var(--surface-2); }
    .lb-item.on { background:var(--brand-50); box-shadow:inset 3px 0 0 var(--brand); }
    .lb-item .lb-n { display:flex; justify-content:space-between; gap:6px; font-weight:600; }
    .lb-item .lb-s { color:var(--fg-3); font-size:12px; margin-top:2px; }
    .sched .sl { flex-direction:column; line-height:1.4; }
    .sched .sl b { color:var(--fg-2); }
    .sched > div.lb-past { background:repeating-linear-gradient(135deg, var(--surface-2) 0 6px, #fff 6px 12px); }
    .sched > div.lb-closed { background:var(--surface-2); color:var(--fg-4); display:flex; align-items:center; justify-content:center; }
    .sched .bk + .bk { margin-top:3px; }
    .sched .bk .bk-s { color:var(--fg-3); font-size:11px; }
    .sched .bk.pend { border-left-style:dashed; }
    .sched .free { min-height:36px; }
    .lb-chk { border:1px solid var(--line-2); border-radius:var(--r-pc); padding:10px 12px; font-size:13px; display:flex; gap:10px; align-items:flex-start; }
    .lb-chk .ico { font-size:18px; flex:none; margin-top:1px; }
    .lb-chk.ok { background:var(--ok-50); border-color:#CBE5D6; } .lb-chk.ok .ico { color:var(--ok); }
    .lb-chk.bad { background:var(--danger-50); border-color:#F1CCC8; } .lb-chk.bad .ico { color:var(--danger); }
    .lb-chk.na { background:var(--surface-2); } .lb-chk.na .ico { color:var(--fg-3); }
    .lb-rule { display:flex; align-items:center; gap:12px; padding:12px 0; border-bottom:1px dashed var(--line-2); font-size:13px; }
    .lb-rule .lb-rk { width:150px; flex:none; color:var(--fg-2); }
    .lb-qr { display:grid; grid-template-columns:repeat(21,6px); gap:0; padding:8px; border:1px solid var(--line-2); width:max-content; background:#fff; }
    .lb-qr i { width:6px; height:6px; background:#fff; } .lb-qr i.b { background:var(--fg); }
    .lb-wh .tn small { margin-left:auto; color:var(--fg-3); font-family:var(--font-num); }
  `);

  // ---------- 实训室档案（DOMAIN.LABS 12 间 + 生成补足至 SCHOOL.labs） ----------
  const TPL = {
    "智能制造专业部": { bld: "实训中心", pre: "E", names: ["普通车床实训室", "数控铣削实训室", "钳工实训室", "模具拆装实训室", "机电一体化实训室", "PLC 控制实训室", "液压与气动实训室", "工业机器人工作站", "三维设计机房", "精密测量室", "焊接实训室", "电工实训室"] },
    "电子信息专业部": { bld: "实训楼", pre: "T", names: ["电子技术实训室", "单片机实训室", "网络综合布线实训室", "计算机机房", "传感器实训室", "SMT 生产线实训室", "网络设备实训室", "云计算实训室", "无人机飞行训练场", "电子测量实训室"] },
    "交通旅游专业部": { bld: "尚技楼", pre: "G", names: ["汽车发动机实训室", "汽车底盘实训室", "汽车电气实训室", "钣金喷涂实训室", "整车维护实训室", "动力电池实训室", "客房服务实训室", "西餐实训室", "面点实训室", "茶艺实训室", "导游模拟实训室", "食品检测实训室"] },
    "商务管理专业部": { bld: "崇德楼", pre: "C", names: ["电子商务实训室", "物流仓储实训室", "会计手工实训室", "会计电算化机房", "市场营销模拟实训室", "跨境电商实训室", "直播间", "企业经营沙盘实训室"] },
    "艺术教育专业部": { bld: "明德楼", pre: "A", names: ["钢琴实训室", "舞蹈实训室", "美术画室", "手工实训室", "蒙台梭利实训室", "婴幼儿照护实训室", "服装制版实训室", "建筑装饰实训室", "养老护理实训室", "数码设计机房", "声乐实训室"] }
  };
  const riskOf = n => /车床|数控|铣|五轴|焊接|机器人|液压|电工|钣金|发动机|底盘|新能源|西餐|面点|烹饪|动力电池/.test(n) ? "高" : /电子|PLC|机电|单片机|SMT|无人机|模具|钳工|电气|整车|食品|物联网|服装/.test(n) ? "中" : "低";
  const CATS = ["机械加工安全", "电气安全", "汽车维修安全", "烹饪消防安全", "通用实训安全"];
  const catOf = lab => /汽车|新能源|钣金|发动机|底盘|整车|动力电池/.test(lab.name) ? "汽车维修安全" : /数控|车床|车削|铣|五轴|钳工|模具|焊接|机器人|液压|测量|加工/.test(lab.name) ? "机械加工安全" : /电子|电工|PLC|机电|单片机|SMT|传感|物联网|无人机|网络|电气/.test(lab.name) ? "电气安全" : /烹饪|西餐|面点|中餐|食品|茶艺/.test(lab.name) ? "烹饪消防安全" : "通用实训安全";
  const LABS = (() => {
    const rng = makeRng(13300);
    const used = new Set(DOMAIN.LABS.map(l => l.code));
    const out = DOMAIN.LABS.map((l, i) => ({ ...l, status: l.code === "E204" ? "维护中" : "正常", devices: 0, value: +(rng.int(60, 420) / 10).toFixed(1), built: 2014 + (i % 9), safety: maskName(genName(rng)) }));
    const seen = {};
    const weights = [["智能制造专业部", 29], ["电子信息专业部", 27], ["交通旅游专业部", 30], ["商务管理专业部", 18], ["艺术教育专业部", 19]];
    while (out.length < SCHOOL.labs) {
      const dept = rng.weighted(weights); const t = TPL[dept];
      const base = rng.pick(t.names); seen[base] = (seen[base] || 0) + 1;
      const name = seen[base] > 1 ? `${base}（${"一二三四五六"[seen[base] - 1] || seen[base]}）` : base;
      let code; do { code = `${t.pre}${rng.int(1, 5)}${pad(rng.int(1, 18))}`; } while (used.has(code)); used.add(code);
      const risk = riskOf(name);
      out.push({ id: "LAB" + code, code, name, dept, building: t.bld, seats: rng.pick([24, 30, 36, 40, 48]), util: rng.int(38, 92), admin: maskName(genName(rng)), risk, status: rng.weighted([["正常", 30], ["维护中", 1]]), devices: 0, value: +(rng.int(20, 360) / 10).toFixed(1), built: rng.int(2012, 2025), safety: maskName(genName(rng)) });
    }
    out.forEach(l => { l.cat = catOf(l); });
    return out;
  })();
  const labById = id => LABS.find(l => l.id === id || l.code === id);
  const scopedLabs = () => PC.scopeFilter(LABS);

  // ---------- 安全准入：题库 / 班级准入状态 / 场次 / 成绩 ----------
  const RULE = { enabled: true, mode: "全员通过", threshold: 95, levels: ["高", "中"], valid: "12 个月", passLine: 90 };
  const needExam = lab => RULE.enabled && RULE.levels.includes(lab.risk);
  const clsCats = cls => {
    const c = CLASSES.find(x => x.name === cls); const d = c ? c.dept : ""; const m = c ? c.major : "";
    const s = new Set(["通用实训安全"]);
    if (d === "智能制造专业部") { s.add("机械加工安全"); s.add("电气安全"); }
    if (d === "电子信息专业部") s.add("电气安全");
    if (/汽车|新能源|钣/.test(m) || cls === PERSONS.alertStudent.cls) s.add("汽车维修安全");
    if (/烹饪|食品|饭店/.test(m)) s.add("烹饪消防安全");
    return [...s];
  };
  const ACCESS = {};
  function getAccess(cls, cat) {
    const k = cls + "|" + cat;
    if (k in ACCESS) return ACCESS[k];
    if (!clsCats(cls).includes(cat)) return (ACCESS[k] = null);
    const rng = makeRng(hash(k));
    const total = clsSize(cls);
    let nf = rng.weighted([[0, 7], [1, 2], [2, 1], [3, .4]]);
    if (cls === PERSONS.student.cls) nf = 0;
    const fails = [...Array(nf)].map(() => ({ no: `20${cls.slice(0, 2)}${pad(rng.int(1, 5))}${rng.int(1000, 9999)}`, name: maskName(genName(rng)), score: rng.chance(.25) ? null : rng.int(52, 88), makeup: "" }));
    if (k === `${PERSONS.alertStudent.cls}|汽车维修安全`) { fails.length = 0; fails.push({ no: PERSONS.alertStudent.no, name: PERSONS.alertStudent.name, score: 72, makeup: "" }, { no: "2024030231", name: "钟*杰", score: null, makeup: "" }); }
    return (ACCESS[k] = { cls, dept: clsDept(cls), cat, total, fails, date: fmtDate(daysAgo(rng.int(10, 60))) });
  }
  function accessCheck(cls, lab) {
    if (!needExam(lab)) return { ok: true, kind: "na", text: `${lab.risk}风险实训室，按现行规则无需安全准入考试` };
    const a = getAccess(cls, lab.cat);
    if (!a) return { ok: false, kind: "bad", text: `${cls} 未参加《${lab.cat}准入考试》，按「未通过名单禁止预约」规则不可预约 ${lab.code}`, short: "未参加准入" };
    const passed = a.total - a.fails.length; const rate = passed / a.total * 100;
    const ok = RULE.mode === "全员通过" ? a.fails.length === 0 : rate >= RULE.threshold;
    return ok ? { ok: true, kind: "ok", text: `${cls} 已通过《${a.cat}准入考试》${passed}/${a.total} 人（${a.date}）`, acc: a }
      : { ok: false, kind: "bad", text: `${cls} 有 ${a.fails.length} 人未通过《${a.cat}准入考试》：${a.fails.map(f => f.name + (f.score == null ? "（缺考）" : `（${f.score} 分）`)).join("、")}。按「未通过名单禁止预约」规则拦截`, short: `${a.fails.length} 人未通过`, acc: a };
  }
  const chkBox = c => `<div class="lb-chk ${c.kind}">${icon(c.kind === "ok" ? "shield-check-line" : c.kind === "bad" ? "forbid-line" : "information-line")}<div class="grow">${esc(c.text)}</div></div>`;
  const INTERCEPTS = [
    { time: fmtDate(daysAgo(1, 15, 12), true), lab: "G103 汽车维修实训室", cls: PERSONS.alertStudent.cls, by: "黄*强", reason: "2 人未通过汽车维修安全准入", source: "小程序" },
    { time: fmtDate(daysAgo(3, 10, 40), true), lab: "E101 数控车削实训室", cls: "25数控1班", by: "实训指导教师", reason: "未参加机械加工安全准入", source: "PC" }
  ];

  const BANK = (() => {
    const raw = [
      ["机械加工安全", "单选", "操作车床时，下列做法正确的是？", ["戴棉纱手套操作", "佩戴防护眼镜并扎紧袖口", "用手清除切屑", "运转中测量工件尺寸"], "B"],
      ["机械加工安全", "单选", "数控机床加工中出现异常声响，应首先？", ["继续观察", "按下急停按钮", "打开防护门查看", "调低进给倍率"], "B"],
      ["机械加工安全", "判断", "工件装夹完成后，卡盘扳手可留在卡盘上以便下次使用。", ["正确", "错误"], "B"],
      ["机械加工安全", "单选", "长发学生进入机加工实训区必须？", ["扎成马尾", "盘入工作帽内", "披散但远离机床", "无特殊要求"], "B"],
      ["机械加工安全", "单选", "使用砂轮机时操作者应站在砂轮的？", ["正面", "侧面", "背面", "任意位置"], "B"],
      ["机械加工安全", "判断", "机床运转过程中操作者可以短暂离开工位。", ["正确", "错误"], "B"],
      ["电气安全", "单选", "发现有人触电，首先应？", ["用手拉开触电者", "切断电源", "拨打电话等待", "用湿木棍挑开电线"], "B"],
      ["电气安全", "单选", "一般环境下的安全电压不超过？", ["220V", "110V", "36V", "380V"], "C"],
      ["电气安全", "判断", "带电作业可以由一人单独完成。", ["正确", "错误"], "B"],
      ["电气安全", "单选", "电烙铁使用完毕后应？", ["放在桌面冷却", "放回烙铁架并断电", "浸入水中降温", "插电备用"], "B"],
      ["电气安全", "单选", "电气设备起火应使用？", ["泡沫灭火器", "水", "二氧化碳或干粉灭火器", "湿毛巾"], "C"],
      ["电气安全", "单选", "用万用表测量电阻前必须？", ["选择交流电压挡", "断开被测电路电源", "短接表笔", "调到最大电流挡"], "B"],
      ["汽车维修安全", "单选", "举升机举升车辆后，进入车底作业前必须？", ["拉紧手刹", "锁止举升机安全锁", "关闭车门", "放置三角木"], "B"],
      ["汽车维修安全", "单选", "新能源汽车高压系统维修，断开维修开关后应至少等待？", ["30 秒", "1 分钟", "5 分钟", "无需等待"], "C"],
      ["汽车维修安全", "单选", "高压部件作业必须佩戴？", ["棉纱手套", "绝缘手套（1000V 等级）", "皮手套", "一次性手套"], "B"],
      ["汽车维修安全", "判断", "发动机可以在门窗关闭的车间内长时间怠速运转。", ["正确", "错误"], "B"],
      ["汽车维修安全", "判断", "千斤顶顶起车辆后即可进入车底作业。", ["正确", "错误"], "B"],
      ["汽车维修安全", "单选", "更换下的废机油应？", ["倒入下水道", "倒入指定回收桶", "随生活垃圾处理", "留在油底壳"], "B"],
      ["烹饪消防安全", "单选", "油锅起火时正确的做法是？", ["用水浇灭", "盖上锅盖并关火", "端起油锅移走", "用嘴吹灭"], "B"],
      ["烹饪消防安全", "单选", "发现燃气泄漏，首先应？", ["开灯检查", "关闭阀门并开窗通风", "打电话报修", "点火确认"], "A"],
      ["烹饪消防安全", "判断", "湿手可以直接插拔电器插头。", ["正确", "错误"], "B"],
      ["烹饪消防安全", "单选", "刀具使用完毕后应？", ["随手放在案板上", "清洗后放回刀架", "放入水池浸泡", "交给同学"], "B"],
      ["烹饪消防安全", "单选", "液化气钢瓶应？", ["横放节省空间", "直立放置并远离热源", "放在灶台下", "倒置使用"], "B"],
      ["通用实训安全", "单选", "进入实训室首先应？", ["直接开机操作", "签到并听取安全交底", "自由分组", "调整设备参数"], "B"],
      ["通用实训安全", "判断", "实训室内允许饮食。", ["正确", "错误"], "B"],
      ["通用实训安全", "单选", "发生火灾疏散时应？", ["乘坐电梯", "沿安全出口指示低姿撤离", "返回取物品", "躲在卫生间"], "B"],
      ["通用实训安全", "单选", "实训结束后应？", ["直接离开", "关闭设备电源、整理工位", "保持设备运行", "只关照明"], "B"],
      ["通用实训安全", "单选", "设备出现故障时应？", ["自行拆修", "停止操作并报告指导教师", "继续使用", "换一台继续"], "B"],
      ["通用实训安全", "判断", "实训室消防器材可根据需要随意挪动位置。", ["正确", "错误"], "B"]
    ];
    const rng = makeRng(2929);
    return raw.map(([cat, type, stem, opts, ans], i) => ({ id: "TK" + String(i + 1).padStart(3, "0"), cat, type, stem, opts, ans, diff: rng.pick(["易", "易", "中", "中", "难"]), enabled: i !== 8, used: rng.int(80, 1600) }));
  })();

  let SCORES = null, SESSIONS = null;
  function scoreData() {
    if (SCORES) return SCORES;
    SCORES = []; SESSIONS = [];
    const rng = makeRng(3131);
    const cls = [PERSONS.student.cls, PERSONS.alertStudent.cls, "24网络1班", "25幼保1班"].concat(rng.shuffle(CLASSES.map(c => c.name)).slice(0, 14)).filter((v, i, a) => CLASSES.some(c => c.name === v) && a.indexOf(v) === i);
    const byCat = {};
    cls.forEach(c => clsCats(c).forEach(cat => { const a = getAccess(c, cat); if (!a) return; (byCat[cat] = byCat[cat] || []).push(a); }));
    let sid = 0;
    Object.entries(byCat).forEach(([cat, list]) => {
      for (let i = 0; i < list.length; i += 3) {
        const group = list.slice(i, i + 3);
        const s = { id: "KC" + (202612 - sid++) , name: `${cat}准入考试 · 第 ${Math.max(1, 13 - sid)} 场`, cat, date: group[0].date, time: "14:00-14:40", place: rng.pick(["崇德楼 C305 机房", "实训楼 T201 机房", "小程序线上（人脸核验）"]), classes: group.map(a => a.cls), should: group.reduce((x, a) => x + a.total, 0), passed: group.reduce((x, a) => x + a.total - a.fails.length, 0), absent: group.reduce((x, a) => x + a.fails.filter(f => f.score == null).length, 0), qcount: 20, passLine: RULE.passLine, status: "已结束" };
        SESSIONS.push(s);
        group.forEach(a => {
          a.fails.forEach(f => SCORES.push({ id: `CJ${hash(a.cls + a.cat + f.no)}`, sid: s.id, no: f.no, name: f.name, cls: a.cls, dept: a.dept, cat, score: f.score, result: f.score == null ? "缺考" : "未通过", time: a.date, acc: a, fail: f }));
          for (let k = 0; k < 2; k++) SCORES.push({ id: `CJ${hash(a.cls + a.cat + k)}`, sid: s.id, no: a.cls === PERSONS.student.cls && k === 0 ? PERSONS.student.no : `20${a.cls.slice(0, 2)}${pad(rng.int(1, 5))}${rng.int(1000, 9999)}`, name: a.cls === PERSONS.student.cls && k === 0 ? PERSONS.student.name : maskName(genName(rng)), cls: a.cls, dept: a.dept, cat, score: rng.int(90, 100), result: "通过", time: a.date });
        });
      }
    });
    SESSIONS.push({ id: "KC202613", name: "汽车维修安全准入考试 · 补考场", cat: "汽车维修安全", date: "2026-12-08", time: "16:00-16:40", place: "尚技楼 G201 机房", classes: [PERSONS.alertStudent.cls], should: 2, passed: 0, absent: 0, qcount: 20, passLine: RULE.passLine, status: "未开始", makeup: true });
    SESSIONS.push({ id: "KC202614", name: "机械加工安全准入考试 · 新生场", cat: "机械加工安全", date: "2026-12-09", time: "14:00-14:40", place: "崇德楼 C305 机房", classes: ["26数控1班"].filter(c => CLASSES.some(x => x.name === c)).concat(CLASSES.filter(c => c.grade === "2026级" && c.dept === "智能制造专业部").map(c => c.name)).filter((v, i, a) => a.indexOf(v) === i).slice(0, 2), should: 0, passed: 0, absent: 0, qcount: 20, passLine: RULE.passLine, status: "未开始" });
    SESSIONS.forEach(s => { if (s.status === "未开始" && !s.should) s.should = s.classes.reduce((x, c) => x + clsSize(c), 0); s.dept = clsDept(s.classes[0]); s.cls = s.classes[0]; });
    return SCORES;
  }
  function settleMakeup(row, score) {
    row.fail.makeup = score; row.score = score;
    if (score >= RULE.passLine) { row.result = "补考通过"; row.acc.fails = row.acc.fails.filter(f => f !== row.fail); }
    else row.result = "补考未通过";
  }

  // ---------- 预约数据 ----------
  const SLOTS = [["第 1-2 节", "08:00-09:30"], ["第 3-4 节", "09:50-11:20"], ["第 5-6 节", "14:00-15:30"], ["第 7-8 节", "15:50-17:20"], ["晚间", "19:00-20:30"]];
  const WDAYS = ["周一", "周二", "周三", "周四", "周五", "周六", "周日"];
  const BOOKINGS = []; const GEN = new Set();
  const monday = w => new Date(2026, 10, 30 + (w - SCHOOL.week) * 7);
  const dayDate = (w, d) => { const x = monday(w); x.setDate(x.getDate() + d); return x; };
  const isPast = (w, d, s) => { const x = dayDate(w, d); const [h, m] = SLOTS[s][1].slice(0, 5).split(":").map(Number); x.setHours(h, m); return x < DATA.TODAY; };
  function ensureWeek(lab, w) {
    const k = lab.id + "|" + w; if (GEN.has(k)) return; GEN.add(k);
    const rng = makeRng(hash(k));
    const pool = CLASSES.filter(c => c.dept === lab.dept); if (!pool.length) return;
    const course = lab.name.replace(/（.）/, "").replace(/实训室|工作站|机房|训练场|实训$/, "") + "实训";
    for (let d = 0; d < 6; d++) for (let s = 0; s < 5; s++) {
      const p = d === 5 ? .12 : s === 4 ? .15 : lab.util / 100 * .85;
      if (!rng.chance(p)) continue;
      const c = rng.pick(pool);
      BOOKINGS.push({ id: `YY${hash(k + d + s) % 1000000}`, labId: lab.id, week: w, day: d, slot: s, cls: c.name, dept: c.dept, course: d === 5 ? "技能竞赛集训" : course, teacher: maskName(genName(rng)), people: Math.min(lab.seats, c.size), source: d === 5 ? "PC 预约" : rng.chance(.85) ? "教务排课" : rng.pick(["PC 预约", "小程序"]), status: "已确认", time: fmtDate(daysAgo(rng.int(3, 20), 10, 0), true), logs: [] });
    }
  }
  const cellBookings = (lab, w, d, s) => { ensureWeek(lab, w); return BOOKINGS.filter(b => b.labId === lab.id && b.week === w && b.day === d && b.slot === s && ["已确认", "待审核"].includes(b.status)); };
  // 小程序已提交的待审核预约（演示种子）
  (function seedPending() {
    const add = (code, w, d, s, cls, course, by) => { const lab = labById(code); if (!lab || !CLASSES.some(c => c.name === cls)) return; ensureWeek(lab, w); BOOKINGS.filter(b => b.labId === lab.id && b.week === w && b.day === d && b.slot === s).forEach(b => (b.status = "已取消")); BOOKINGS.push({ id: STORE.seq("YY"), labId: lab.id, week: w, day: d, slot: s, cls, dept: clsDept(cls), course, teacher: by, people: Math.min(lab.seats, clsSize(cls)), source: "小程序", status: "待审核", time: fmtDate(daysAgo(0, 9, 20 + BOOKINGS.length % 30), true), logs: [{ time: fmtDate(daysAgo(0, 9, 20), true), text: `${esc(by)} 通过小程序提交预约` }] }); };
    add("G103", 15, 1, 1, PERSONS.alertStudent.cls, "汽车底盘拆装实训", "黄*强");
    add("T301", 15, 0, 2, "24网络1班", "物联网网关配置实训", "邓*");
    add("E101", 14, 5, 0, PERSONS.student.cls, "技能竞赛集训", PERSONS.headTeacher.name);
  })();
  function normBooking(b) {
    const key = b.labId || b.labCode || b.lab || b.labName || b.room;
    const lab = labById(key) || LABS.find(l => l.name === key || String(key || "").includes(l.code));
    if (!lab) return null;
    let week = b.week != null ? +b.week : SCHOOL.week, day = b.day != null ? +b.day : b.weekday != null ? +b.weekday - 1 : 0, slot = b.slot;
    if (b.date) { const d = new Date(String(b.date).slice(0, 10).replace(/-/g, "/")); const diff = Math.round((d - monday(SCHOOL.week)) / 86400000); week = SCHOOL.week + Math.floor(diff / 7); day = ((diff % 7) + 7) % 7; }
    if (typeof slot === "string") { const i = SLOTS.findIndex(x => slot.includes(x[0].replace(/\s/g, "")) || slot.replace(/\s/g, "").includes(x[0].replace(/\s/g, "")) || slot.includes(x[1].slice(0, 5))); slot = i < 0 ? (parseInt(slot.replace(/\D/g, "")) ? Math.min(4, Math.floor((parseInt(slot.replace(/\D/g, "")) - 1) / 2)) : 0) : i; }
    slot = Math.max(0, Math.min(4, +slot || 0)); day = Math.max(0, Math.min(6, day));
    const cls = b.cls || b.className || PERSONS.student.cls;
    return { id: b.id || STORE.seq("YY"), labId: lab.id, week, day, slot, cls, dept: clsDept(cls), course: b.course || b.purpose || b.project || "实训预约", teacher: b.teacher || b.by || b.applicant || "学生端", people: +b.people || +b.count || Math.min(lab.seats, clsSize(cls)), source: "小程序", status: "待审核", time: nowStr(), logs: [{ time: nowStr(), text: `${esc(b.by || b.applicant || b.teacher || "学生端")} 通过小程序提交预约` }] };
  }
  let liveSched = null; // 预约页挂载后的重绘函数
  STORE.on("lab:book", payload => {
    const raw = payload && (payload.booking || payload);
    const bk = raw && normBooking(raw); if (!bk) return;
    const lab = labById(bk.labId); ensureWeek(lab, bk.week);
    const chk = accessCheck(bk.cls, lab);
    if (!chk.ok) {
      bk.status = "已拦截"; bk.logs.push({ time: nowStr(), text: `系统拦截：${esc(chk.text)}`, tone: "danger" });
      INTERCEPTS.unshift({ time: nowStr(), lab: `${lab.code} ${lab.name}`, cls: bk.cls, by: bk.teacher, reason: chk.short || "准入未通过", source: "小程序" });
    } else if (cellBookings(lab, bk.week, bk.day, bk.slot).some(x => x.status === "已确认")) {
      bk.status = "已驳回"; bk.logs.push({ time: nowStr(), text: "系统驳回：该时段已被占用", tone: "danger" });
    }
    BOOKINGS.push(bk);
    STORE.log(bk.teacher, "小程序提交实训预约", `${lab.code} 第${bk.week}周 ${WDAYS[bk.day]} ${SLOTS[bk.slot][0]} ${bk.cls}`, bk.status === "待审核" ? "成功" : bk.status, "");
    STORE.emit("lab:book:result", { booking: bk, ok: bk.status === "待审核", status: bk.status, reason: bk.status === "待审核" ? "" : bk.logs[bk.logs.length - 1].text });
    if (liveSched && liveSched.el.isConnected) { liveSched.onIncoming(bk); }
  });

  // ---------- 实训室档案 ----------
  const DEV_TPL = {
    "机械加工安全": [["数控车床", "CK6140"], ["立式加工中心", "VMC850"], ["普通车床", "CA6140"], ["台式钻床", "Z4116"], ["砂轮机", "M3025"], ["工业机器人", "ABB IRB 120"], ["示教器", "FlexPendant"], ["三坐标测量机", "Global S 05.07.05"]],
    "电气安全": [["数字示波器", "DS1202Z-E"], ["直流稳压电源", "MP3005D"], ["PLC 实训台", "S7-1200"], ["恒温焊台", "HAKKO FX-951"], ["接入交换机", "S5735-L24T4S"], ["无人机套件", "F450"], ["SMT 贴片机", "TP50V"]],
    "汽车维修安全": [["四柱举升机", "QJY-4.0"], ["新能源整车实训台", "比亚迪 e5"], ["动力电池拆装台", "BMS-T1"], ["汽车故障诊断仪", "X-431 PRO"], ["轮胎拆装机", "LC-885"], ["四轮定位仪", "3D-V6"]],
    "烹饪消防安全": [["燃气炒灶", "双头大锅灶"], ["万能蒸烤箱", "iCombi Pro 6-1/1"], ["和面机", "HWT-25"], ["冷藏工作台", "1.8m 双温"]],
    "通用实训安全": [["交互一体机", "86 寸"], ["学生计算机", "启天 M437"], ["实物展台", "S500"], ["机架式服务器", "PowerEdge R740"]]
  };
  const DEVICES = (() => {
    const rng = makeRng(4040); const out = [];
    LABS.forEach((l, li) => {
      const tpl = DEV_TPL[l.cat]; const n = li < 40 ? rng.int(3, 6) : rng.int(2, 4);
      for (let i = 0; i < n; i++) {
        const [name, model] = tpl[i % tpl.length]; const y = rng.int(2014, 2025);
        out.push({ id: `SX-${y}-${String(rng.int(1, 9999)).padStart(4, "0")}`, name, model, labId: l.id, lab: `${l.code} ${l.name}`, dept: l.dept, building: l.building, qty: /计算机|一体机|焊台|稳压/.test(name) ? rng.int(8, 48) : rng.int(1, 6), buy: `${y}-${pad(rng.int(1, 12))}`, value: +(rng.int(5, 900) / 10).toFixed(1), status: rng.weighted([["正常", 40], ["维修中", 2], ["待报废", 1]]), maint: fmtDate(daysAgo(rng.int(5, 120))), keeper: l.admin, repairs: [] });
      }
      l.devices = out.filter(d => d.labId === l.id).reduce((s, d) => s + d.qty, 0);
    });
    const tp = out.find(d => d.labId === "LABE204" && d.name === "示教器"); if (tp) tp.status = "维修中";
    return out;
  })();
  STORE.on("repair:update", p => { const o = p && p.order; if (!o || !o.device) return; const d = DEVICES.find(x => x.id === o.device); if (d && ["已完成", "待评价"].includes(o.status)) d.status = "正常"; });

  function openLab(lab) {
    const devs = DEVICES.filter(d => d.labId === lab.id);
    ensureWeek(lab, SCHOOL.week);
    const wk = BOOKINGS.filter(b => b.labId === lab.id && b.week === SCHOOL.week && b.status === "已确认");
    drawer({
      title: `${lab.code} ${lab.name}`, width: 760,
      body: el => {
        el.innerHTML = `<div class="row" style="gap:8px;margin-bottom:12px;">${tag("安全等级 · " + lab.risk, RISK_TONE[lab.risk])}${tag(lab.status, lab.status === "正常" ? "ok" : "warn")}${needExam(lab) ? tag(`需通过${lab.cat}准入`, "brand") : tag("无需准入考试")}</div>
          ${desc([["所属专业部", esc(lab.dept)], ["楼宇 / 房间", `${esc(lab.building)} ${lab.code}`], ["工位数", lab.seats], ["设备数量", `${devs.length} 类 ${lab.devices} 台套`], ["资产原值", `${lab.value} 万元`], ["建成年份", lab.built], ["实训室管理员", esc(lab.admin)], ["安全员", esc(lab.safety)], ["本学期利用率", UI.progress(lab.util, lab.util < 50 ? "warn" : ""), true]])}
          <div class="mt12" data-t></div>`;
        UI.tabs(el.querySelector("[data-t]"), [
          { key: "dev", label: "设备清单", badge: devs.length, render: bd => (bd.innerHTML = `<table class="tbl"><thead><tr><th>资产编号</th><th>设备名称</th><th>型号</th><th>数量</th><th>购置</th><th>状态</th></tr></thead><tbody>${devs.map(d => `<tr><td class="num">${d.id}</td><td>${esc(d.name)}</td><td class="muted">${esc(d.model)}</td><td class="num">${d.qty}</td><td class="num">${d.buy}</td><td>${tag(d.status, d.status === "正常" ? "ok" : d.status === "维修中" ? "warn" : "danger")}</td></tr>`).join("")}</tbody></table>`) },
          { key: "safe", label: "安全管理", render: bd => (bd.innerHTML = desc([["安全等级", tag(lab.risk, RISK_TONE[lab.risk])], ["准入考试", needExam(lab) ? `${lab.cat}准入考试（${RULE.passLine} 分合格，有效期 ${RULE.valid}）` : "不要求"], ["个人防护", lab.cat === "汽车维修安全" ? "绝缘手套、护目镜、安全鞋" : lab.cat === "机械加工安全" ? "防护眼镜、工作帽、工装" : lab.cat === "烹饪消防安全" ? "厨师服、防滑鞋、隔热手套" : "按实训项目要求"], ["应急设施", "灭火器 4 具、急救箱 1 个、应急照明、紧急停止按钮"], ["最近安全检查", `${fmtDate(daysAgo(6))} 实训中心月度检查 · 合格`], ["安全制度", "《实训室安全操作规程》《学生实训守则》已上墙"]], 1)) },
          { key: "use", label: "利用率", render: bd => (bd.innerHTML = chart.line({ labels: [...Array(8)].map((_, i) => `第${SCHOOL.week - 7 + i}周`), series: [{ name: "利用率", data: [...Array(8)].map((_, i) => Math.max(20, Math.min(98, lab.util + ((i * 13 + lab.seats) % 17) - 8))) }], height: 180, unit: "%" }) + `<div class="mt12 muted" style="font-size:13px;">本周已排 ${wk.length} 个时段：${wk.slice(0, 6).map(b => `${WDAYS[b.day]} ${SLOTS[b.slot][0]} ${esc(b.cls)}`).join("；") || "无"}${wk.length > 6 ? " 等" : ""}</div>`) }
        ]);
      },
      footer: [{ text: "关闭" }, { text: "编辑档案", onClick: () => editLab(lab) }, { text: "查看排期", type: "primary", onClick: () => PC.go("lab/booking", { lab: lab.id }) }]
    });
  }
  let labTable = null;
  function editLab(lab) {
    const f = [
      { key: "code", label: "房间编号", type: "input", required: true, value: lab ? lab.code : "" },
      { key: "name", label: "实训室名称", type: "input", required: true, value: lab ? lab.name : "" },
      { key: "dept", label: "所属专业部", type: "select", options: deptOpts, value: lab ? lab.dept : deptOpts[0] },
      { key: "building", label: "楼宇", type: "select", options: ["实训中心", "实训楼", "尚技楼", "崇德楼", "明德楼"], value: lab ? lab.building : "实训中心" },
      { key: "seats", label: "工位数", type: "number", required: true, value: lab ? lab.seats : 40 },
      { key: "risk", label: "安全等级", type: "radio", options: ["高", "中", "低"], value: lab ? lab.risk : "中" },
      { key: "admin", label: "实训室管理员", type: "input", required: true, value: lab ? lab.admin : "" },
      { key: "status", label: "状态", type: "select", options: ["正常", "维护中", "停用"], value: lab ? lab.status : "正常" }
    ];
    drawer({ title: lab ? `编辑实训室 · ${lab.code}` : "新增实训室", width: 760, body: form(f), footer: [{ text: "取消" }, { text: "保存", type: "primary", onClick: dd => {
      const v = readForm(dd.body, f); if (!v) return false;
      if (!lab && labById(v.code)) { toast("房间编号已存在", "warn"); return false; }
      const tgt = lab || { id: "LAB" + v.code, util: 0, devices: 0, value: 0, built: 2026, safety: v.admin };
      Object.assign(tgt, { code: v.code, name: v.name, dept: v.dept, building: v.building, seats: +v.seats, risk: v.risk, admin: v.admin, status: v.status }); tgt.cat = catOf(tgt);
      if (!lab) LABS.unshift(tgt);
      STORE.log(ME, lab ? "编辑实训室档案" : "新增实训室", `${v.code} ${v.name}`); STORE.emit("lab:update", { lab: tgt });
      toast("实训室档案已保存", "ok"); labTable && labTable.reload();
    } }] });
  }
  PC.page("lab/rooms", {
    render(el) {
      const labExportCols = [
        { key: "code", label: "房间编号", width: 95 }, { key: "name", label: "实训室名称", width: 175 },
        { key: "dept", label: "所属专业部", width: 135 }, { key: "building", label: "楼宇", width: 95 },
        { key: "seats", label: "工位数", width: 75 }, { key: "devices", label: "设备台套", width: 85 },
        { key: "risk", label: "安全等级", width: 80 }, { key: "cat", label: "准入类别", width: 120 },
        { key: "util", label: "利用率(%)", width: 85 }, { key: "admin", label: "实训室管理员", width: 105 },
        { key: "status", label: "状态", width: 80 }
      ];
      el.innerHTML = `${PC.header({ title: "实训室档案", desc: `全校 ${SCHOOL.labs} 间实训室、${SCHOOL.trainingBases} 个校内实训基地，按专业部管理，安全等级决定准入考试要求`, actions: `<button class="btn" data-imp>${icon("upload-2-line")}Excel 批量导入</button><button class="btn" data-exp>${icon("download-2-line")}导出 Excel</button><button class="btn primary" data-new>${icon("add-line")}新增实训室</button>` })}<div data-kpi></div><div class="grid" style="grid-template-columns:minmax(0,2.6fr) minmax(0,1fr);align-items:start;"><div class="card" data-tbl></div><div data-side></div></div>`;
      const renderKpi = () => { const l = scopedLabs(); el.querySelector("[data-kpi]").innerHTML = kpis([
        { label: "实训室", value: l.length, unit: "间", icon: "settings-5-line", foot: `全校口径 ${SCHOOL.labs} 间` },
        { label: "工位总数", value: fmt(l.reduce((s, x) => s + x.seats, 0)), unit: "个", icon: "team-line" },
        { label: "平均利用率", value: l.length ? (l.reduce((s, x) => s + x.util, 0) / l.length).toFixed(1) : "—", unit: "%", icon: "bar-chart-box-line", foot: "本学期课表 + 预约" },
        { label: "高风险实训室", value: l.filter(x => x.risk === "高").length, unit: "间", icon: "shield-keyhole-line", tone: "warn", foot: "须通过安全准入" },
        { label: "维护中", value: l.filter(x => x.status !== "正常").length, unit: "间", icon: "tools-line" }
      ], 5);
      el.querySelector("[data-side]").innerHTML = card("各专业部实训室", chart.hbar({ items: DEPTS.map(d => ({ label: d.short, value: LABS.filter(x => x.dept === d.name).length, display: LABS.filter(x => x.dept === d.name).length + " 间" })) })) + `<div class="mt12">${card("安全等级分布", `<div class="row" style="gap:16px;justify-content:center;">${chart.donut({ items: ["高", "中", "低"].map((r, i) => ({ label: r + "风险", value: l.filter(x => x.risk === r).length, color: ["#C23B30", "#C98A06", "#8BA7CC"][i] })), center: [l.length, "间"] })}${chart.legend(["高", "中", "低"].map((r, i) => ({ label: r + "风险", value: l.filter(x => x.risk === r).length, color: ["#C23B30", "#C98A06", "#8BA7CC"][i] })))}</div>`)}</div>`; };
      renderKpi();
      labTable = table(el.querySelector("[data-tbl]"), { rowKey: "id", dataFn: scopedLabs, selectable: true,
        filters: [
          { key: "q", placeholder: "编号 / 名称 / 管理员", match: (r, v) => (r.code + r.name + r.admin).includes(v), width: 160 },
          { key: "dept", label: "专业部", type: "select", options: deptOpts, width: 140 },
          { key: "building", label: "楼宇", type: "select", options: ["实训中心", "实训楼", "尚技楼", "崇德楼", "明德楼"], width: 100 },
          { key: "risk", label: "安全等级", type: "select", options: ["高", "中", "低"], width: 80 }
        ],
        batchActions: [
          { text: "导出勾选 Excel", icon: "file-excel-2-line", onClick: (rows, api) => { exportXls("实训室档案（已勾选）", labExportCols, rows); api.clearSelection(); } },
          { text: "设为维护中", icon: "tools-line", onClick: (rows, api) => { rows.forEach(r => (r.status = "维护中")); STORE.log(ME, "批量设置实训室维护", rows.map(r => r.code).join("、")); toast(`已将 ${rows.length} 间设为维护中，期间不可预约`, "warn"); api.clearSelection(); renderKpi(); } },
          { text: "恢复正常", icon: "checkbox-circle-line", onClick: (rows, api) => { rows.forEach(r => (r.status = "正常")); STORE.log(ME, "批量恢复实训室", rows.length + " 间"); toast("已恢复", "ok"); api.clearSelection(); renderKpi(); } }
        ],
        columns: [
          { title: "编号", render: r => `<b class="num">${r.code}</b>` }, { title: "实训室名称", render: r => esc(r.name) }, { title: "专业部", render: r => esc(r.dept.replace("专业部", "")) }, { title: "楼宇", key: "building" },
          { title: "工位", align: "center", render: r => `<span class="num">${r.seats}</span>` }, { title: "设备", align: "center", render: r => `<span class="num">${r.devices}</span>` },
          { title: "安全等级", align: "center", render: r => tag(r.risk, RISK_TONE[r.risk]) }, { title: "利用率", width: 140, render: r => UI.progress(r.util, r.util < 50 ? "warn" : "") },
          { title: "管理员", key: "admin" }, { title: "状态", render: r => tag(r.status, r.status === "正常" ? "ok" : "warn") },
          { title: "操作", cls: "c-ops", render: r => ops([{ op: "book", text: "排期" }, { op: "edit", text: "编辑" }]) }
        ],
        onRowClick: openLab, onOp: (op, r) => op === "book" ? PC.go("lab/booking", { lab: r.id }) : editLab(r) });
      UI.on(el, "click", "[data-new]", () => editLab(null));
      UI.on(el, "click", "[data-exp]", () => exportXls("实训室档案台账", labExportCols, scopedLabs()));
      UI.on(el, "click", "[data-imp]", () => {
        const defDept = PC.scope && PC.scope.level === "dept" ? PC.scope.dept : "智能制造专业部";
        UI.excelImport({
          title: "Excel 批量导入实训室档案",
          fileName: "实训室档案导入模板",
          scopeSubject: "实训室档案",
          desc: "按标准模板批量导入新建或扩建实训室，系统自动匹配安全准入考试类别并校验专业部数据权限。",
          columns: [
            { key: "code", label: "房间编号", required: true, note: "全校唯一编号，如 E501", example: "E501", width: 95 },
            { key: "name", label: "实训室名称", required: true, note: "实训室全称", example: "五轴精密数控实训室", width: 170 },
            { key: "dept", label: "所属专业部", required: true, note: deptOpts.join(" / "), example: defDept, width: 140 },
            { key: "building", label: "楼宇", required: true, note: "实训中心 / 实训楼 / 尚技楼 / 崇德楼 / 明德楼", example: "实训中心", width: 100 },
            { key: "seats", label: "工位数", required: true, note: "正整数，如 36", example: "36", width: 80 },
            { key: "risk", label: "安全等级", required: true, note: "高 / 中 / 低", example: "高", width: 80 },
            { key: "admin", label: "管理员", required: true, note: "责任教师姓名", example: "陈*强", width: 95 },
            { key: "status", label: "状态", note: "正常 / 维护中 / 停用，默认 正常", example: "正常", width: 80 }
          ],
          templateSamples: [
            { code: "E501", name: "五轴精密数控实训室", dept: defDept, building: "实训中心", seats: "36", risk: "高", admin: "陈*强", status: "正常" },
            { code: "E502", name: "智能视觉检测实训室", dept: defDept, building: "实训中心", seats: "40", risk: "中", admin: "叶*峰", status: "正常" }
          ],
          demoRows: () => [
            { code: "E501", name: "五轴精密数控实训室", dept: defDept, building: "实训中心", seats: "36", risk: "高", admin: "陈*强", status: "正常" },
            { code: "E502", name: "智能视觉检测实训室", dept: defDept, building: "实训中心", seats: "40", risk: "中", admin: "叶*峰", status: "正常" }
          ],
          validate: (r, { seen }) => {
            const errs = [];
            if (!deptOpts.includes(r.dept)) errs.push(`专业部「${r.dept}」无效`);
            const pe = deptPermErr(r.dept); if (pe) errs.push(pe);
            if (labById(r.code) || seen.has(r.code)) errs.push(`房间编号 ${r.code} 重复`);
            seen.add(r.code);
            if (isNaN(+r.seats) || +r.seats <= 0) errs.push("工位数须为正整数");
            if (!["高", "中", "低"].includes(r.risk)) errs.push("安全等级须为 高/中/低");
            return errs;
          },
          onCommit: rows => {
            rows.forEach(r => {
              const obj = { id: "LAB" + r.code, code: r.code, name: r.name, dept: r.dept, building: r.building, seats: Math.round(+r.seats), util: 0, admin: r.admin, risk: r.risk, status: r.status || "正常", devices: 0, value: 0, built: 2026, safety: r.admin };
              obj.cat = catOf(obj);
              LABS.unshift(obj);
            });
            STORE.log(ME, "Excel 批量导入实训室", `新增 ${rows.length} 间`);
            STORE.emit("lab:update", {});
            labTable.reload(); renderKpi();
            return `已批量导入 ${rows.length} 间实训室档案`;
          }
        });
      });
    }
  });

  // ---------- 预约排期 ----------
  const BK_TONE = { "已确认": "ok", "待审核": "accent", "已拦截": "danger", "已驳回": "danger", "已取消": "" };
  PC.page("lab/booking", {
    render(el, ctx) {
      const labs = scopedLabs();
      const st = { labId: (ctx.params.lab && labById(ctx.params.lab) ? labById(ctx.params.lab).id : (labs.find(l => l.code === "G103") || labs[0] || LABS[0]).id), week: SCHOOL.week, q: "", dept: "" };
      el.innerHTML = `${PC.header({ title: "预约排期", desc: "课表导入的实训课自动占位；空闲时段可由教师在 PC 或小程序预约，提交时校验班级安全准入，未通过名单禁止预约", actions: `<button class="btn" data-go="lab/access">${icon("shield-check-line")}安全准入</button><button class="btn" data-imp-bk>${icon("upload-2-line")}Excel 导入排期</button><button class="btn" data-exp>${icon("download-2-line")}导出排期 Excel</button>` })}
        <div data-kpi></div>
        <div class="lb-wrap">
          <div class="card"><div class="card-hd"><h3>实训室</h3><span class="muted" style="font-size:12px;">${labs.length} 间</span></div>
            <div style="padding:10px 12px;border-bottom:1px solid var(--line-2);" class="col gap12"><span class="input-search">${icon("search-line")}<input class="input" data-q placeholder="编号 / 名称" style="width:100%;"></span><select class="select" data-dept><option value="">全部专业部</option>${[...new Set(labs.map(l => l.dept))].map(d => `<option>${d}</option>`).join("")}</select></div>
            <div class="lb-list" data-list></div></div>
          <div class="col gap12" style="min-width:0;">
            <div class="card"><div class="card-hd"><h3 data-title></h3><div class="row"><button class="btn sm" data-wk="-1">${icon("arrow-left-s-line")}上一周</button><b class="num" data-wlabel style="min-width:150px;text-align:center;"></b><button class="btn sm" data-wk="1">下一周${icon("arrow-right-s-line")}</button><button class="btn sm" data-wk="0">本周</button></div></div>
              <div class="card-bd"><div data-info></div><div class="sched mt12" data-sched></div>
              <div class="row mt12" style="gap:16px;font-size:12px;color:var(--fg-3);"><span><i class="dot" style="background:var(--brand)"></i> 已确认</span><span><i class="dot" style="background:var(--accent)"></i> 小程序预约</span><span>虚线框：待审核</span><span>斜纹：已过时段</span><span>点击空闲格新建预约</span></div></div></div>
            <div class="card" data-queue></div>
          </div>
        </div>`;
      const lab = () => labById(st.labId);
      const renderKpi = () => {
        const L = lab(); let occ = 0, open = 0;
        for (let d = 0; d < 6; d++) for (let s = 0; s < 5; s++) { open++; if (cellBookings(L, st.week, d, s).some(b => b.status === "已确认")) occ++; }
        const pend = BOOKINGS.filter(b => b.status === "待审核" && PC.scopeFilter([b]).length).length;
        el.querySelector("[data-kpi]").innerHTML = kpis([
          { label: "本周已排时段", value: occ, unit: `/ ${open}`, icon: "calendar-schedule-line", foot: `${L.code} · 第 ${st.week} 周` },
          { label: "时段利用率", value: DATA.pct(occ, open), unit: "%", icon: "bar-chart-box-line", foot: "周一至周六 5 个时段" },
          { label: "待审核预约", value: pend, unit: "条", icon: "time-line", tone: pend ? "warn" : "", foot: "含小程序提交" },
          { label: "准入拦截", value: INTERCEPTS.length, unit: "次", icon: "forbid-line", tone: "danger", foot: "未通过名单禁止预约" }
        ], 4);
      };
      const drawList = () => {
        const list = labs.filter(l => (!st.dept || l.dept === st.dept) && (!st.q || (l.code + l.name).includes(st.q)));
        el.querySelector("[data-list]").innerHTML = list.length ? list.map(l => `<div class="lb-item ${l.id === st.labId ? "on" : ""}" data-lab="${l.id}"><div class="lb-n"><span>${l.code} ${esc(l.name)}</span>${tag(l.risk, RISK_TONE[l.risk])}</div><div class="lb-s">${esc(l.building)} · ${l.seats} 工位 · 利用率 ${l.util}%</div></div>`).join("") : UI.empty("无匹配实训室");
      };
      const drawSched = () => {
        const L = lab(); const mon = monday(st.week);
        el.querySelector("[data-title]").innerHTML = `${L.code} ${esc(L.name)}`;
        el.querySelector("[data-wlabel]").textContent = `第 ${st.week} 周 ${pad(mon.getMonth() + 1)}-${pad(mon.getDate())} 起`;
        el.querySelector("[data-info]").innerHTML = `<div class="row wrap" style="gap:16px;font-size:13px;color:var(--fg-2);">${tag("安全等级 · " + L.risk, RISK_TONE[L.risk])}${needExam(L) ? tag(`需通过《${L.cat}准入考试》`, "brand") : tag("无需准入考试")}<span>${esc(L.dept)}</span><span>${esc(L.building)}</span><span>工位 <b class="num">${L.seats}</b></span><span>管理员 ${esc(L.admin)}</span>${L.status !== "正常" ? tag("维护中 · 暂停预约", "warn") : ""}</div>`;
        let h = `<div class="sh">时段</div>${WDAYS.map((d, i) => { const x = dayDate(st.week, i); return `<div class="sh">${d}<div class="muted" style="font-weight:400;">${pad(x.getMonth() + 1)}-${pad(x.getDate())}</div></div>`; }).join("")}`;
        SLOTS.forEach((s, si) => {
          h += `<div class="sl"><b>${s[0]}</b><span>${s[1]}</span></div>`;
          WDAYS.forEach((_, di) => {
            if (di === 6) { h += `<div class="lb-closed">闭馆</div>`; return; }
            const bs = cellBookings(L, st.week, di, si); const past = isPast(st.week, di, si);
            h += `<div class="${past && !bs.length ? "lb-past" : ""}">${bs.map(b => `<div class="bk ${b.source === "小程序" ? "mine" : ""} ${b.status === "待审核" ? "pend" : ""}" data-bk="${b.id}"><b>${esc(b.cls)}</b><div class="bk-s">${esc(b.course)}</div><div class="bk-s">${esc(b.teacher)}${b.status === "待审核" ? " · 待审核" : ""}</div></div>`).join("") || (past ? "" : L.status !== "正常" ? `<div class="free" style="cursor:not-allowed;">维护</div>` : `<div class="free" data-free="${di}-${si}">空闲</div>`)}</div>`;
          });
        });
        el.querySelector("[data-sched]").innerHTML = h;
      };
      let qt;
      const drawQueue = () => {
        const box = el.querySelector("[data-queue]");
        if (!qt) {
          box.innerHTML = `<div class="card-hd"><h3>预约审核</h3><span class="muted" style="font-size:12px;">小程序与 PC 提交的预约，审核时再次校验安全准入</span></div><div class="card-bd" data-qt></div>`;
          qt = table(box.querySelector("[data-qt]"), { rowKey: "id", pageSize: 5,
            dataFn: () => PC.scopeFilter(BOOKINGS.filter(b => b.source !== "教务排课" && ["待审核", "已拦截", "已驳回"].includes(b.status) || (b.source === "小程序" && b.time >= fmtDate(DATA.TODAY)))).slice().sort((a, b) => (a.status === "待审核" ? 0 : 1) - (b.status === "待审核" ? 0 : 1) || b.time.localeCompare(a.time)),
            filters: [{ key: "status", label: "状态", type: "select", options: ["待审核", "已确认", "已拦截", "已驳回"], width: 100 }],
            columns: [
              { title: "提交时间", render: r => `<span class="num">${r.time.slice(5)}</span>` },
              { title: "实训室", render: r => { const l = labById(r.labId); return `${l.code} ${esc(l.name)}`; } },
              { title: "时段", render: r => `第 ${r.week} 周 ${WDAYS[r.day]} ${SLOTS[r.slot][0]}` },
              { title: "班级", key: "cls" }, { title: "申请人", key: "teacher" },
              { title: "来源", render: r => tag(r.source, r.source === "小程序" ? "accent" : "") },
              { title: "准入校验", render: r => { const c = accessCheck(r.cls, labById(r.labId)); return c.kind === "na" ? tag("无需准入") : c.ok ? tag("已通过", "ok") : tag(c.short, "danger"); } },
              { title: "状态", render: r => tag(r.status, BK_TONE[r.status]) },
              { title: "操作", cls: "c-ops", render: r => ops([{ op: "v", text: r.status === "待审核" ? "审核" : "查看" }]) }
            ],
            onRowClick: openBk, onOp: (o, r) => openBk(r) });
        } else qt.reload();
      };
      const redraw = () => { drawSched(); renderKpi(); drawQueue(); };
      function openBk(b) {
        const L = labById(b.labId); const chk = accessCheck(b.cls, L);
        const footer = b.status === "待审核" ? [{ text: "取消" }, { text: "驳回", onClick: () => { b.status = "已驳回"; b.logs.push({ time: nowStr(), text: `${ME} 驳回`, tone: "danger" }); STORE.log(ME, "驳回实训预约", `${L.code} ${b.cls}`); STORE.emit("lab:book:result", { booking: b, ok: false, status: b.status }); toast("已驳回，申请人将收到小程序通知", "warn"); redraw(); } }, { text: "审核通过", type: "primary", onClick: () => {
            const c = accessCheck(b.cls, L);
            if (!c.ok) { b.status = "已拦截"; b.logs.push({ time: nowStr(), text: `审核时校验未通过：${esc(c.text)}`, tone: "danger" }); INTERCEPTS.unshift({ time: nowStr(), lab: `${L.code} ${L.name}`, cls: b.cls, by: b.teacher, reason: c.short, source: b.source }); STORE.log(ME, "审核实训预约", `${L.code} ${b.cls}`, "拦截", c.short); STORE.emit("lab:book:result", { booking: b, ok: false, status: b.status, reason: c.text }); toast(`准入校验未通过，已拦截：${c.short}`, "danger"); redraw(); return; }
            if (cellBookings(L, b.week, b.day, b.slot).some(x => x !== b && x.status === "已确认")) { toast("该时段已被占用，请驳回或协调调整", "warn"); return false; }
            b.status = "已确认"; b.logs.push({ time: nowStr(), text: `${ME} 审核通过`, tone: "ok" }); STORE.log(ME, "审核通过实训预约", `${L.code} 第${b.week}周 ${WDAYS[b.day]} ${SLOTS[b.slot][0]} ${b.cls}`); STORE.emit("lab:book:result", { booking: b, ok: true, status: b.status }); STORE.emit("lab:booking", { booking: b }); toast("已通过，日历已占位并通知申请人", "ok"); redraw();
          } }]
          : b.status === "已确认" && b.source !== "教务排课" && !isPast(b.week, b.day, b.slot) ? [{ text: "关闭" }, { text: "取消预约", type: "danger", onClick: () => { confirm(`确定取消 ${esc(b.cls)} 在 ${L.code} 第 ${b.week} 周 ${WDAYS[b.day]} ${SLOTS[b.slot][0]} 的预约？`, () => { b.status = "已取消"; b.logs.push({ time: nowStr(), text: `${ME} 取消预约`, tone: "warn" }); STORE.log(ME, "取消实训预约", `${L.code} ${b.cls}`); toast("已取消，时段已释放", "ok"); redraw(); }, { danger: true, okText: "取消预约" }); } }]
          : [{ text: "关闭" }];
        drawer({ title: `预约详情 · ${L.code}`, width: 560, body: `<div class="row" style="gap:8px;margin-bottom:12px;">${tag(b.status, BK_TONE[b.status])}${tag(b.source, b.source === "小程序" ? "accent" : "")}</div>${desc([["实训室", `${L.code} ${esc(L.name)}`], ["时段", `第 ${b.week} 周 ${WDAYS[b.day]} ${SLOTS[b.slot][0]}（${SLOTS[b.slot][1]}）`], ["班级", esc(b.cls)], ["实训项目", esc(b.course)], ["指导教师", esc(b.teacher)], ["人数", `${b.people} / ${L.seats} 工位`]], 1)}<div class="mt12">${chkBox(chk)}</div>${b.source === "教务排课" ? `<div class="mt12 muted" style="font-size:12px;">该时段由教务课表导入，如需调整请在「课表管理」登记调课。</div>` : ""}<div class="mt12">${card("流转记录", timeline((b.logs.length ? b.logs : [{ time: b.time, text: b.source === "教务排课" ? "教务课表导入自动占位" : `${esc(b.teacher)} 提交预约` }])))}</div>`, footer });
      }
      function newBk(di, si) {
        const L = lab();
        const pool = PC.scopeFilter(CLASSES, "dept", "name"); const prefer = pool.filter(c => c.dept === L.dept).concat(pool.filter(c => c.dept !== L.dept));
        const def = prefer.find(c => c.name === PERSONS.alertStudent.cls && L.cat === "汽车维修安全") || prefer[0];
        const f = [
          { key: "time", label: "时段", type: "readonly", value: `第 ${st.week} 周 ${WDAYS[di]} ${SLOTS[si][0]}（${SLOTS[si][1]}）` },
          { key: "cls", label: "预约班级", type: "select", required: true, options: prefer.map(c => c.name), value: def ? def.name : "" },
          { key: "course", label: "实训项目", type: "input", required: true, value: L.name.replace(/（.）/, "").replace(/实训室|工作站|机房/, "") + "项目实训" },
          { key: "teacher", label: "指导教师", type: "select", multiple: true, joinSep: "、", required: true, options: DATA.TEACHERS.map(t => ({ value: t.name, label: `${t.name} · ${t.org} · ${t.post}` })), placeholder: "搜索姓名或部门，支持双师多选" },
          { key: "people", label: "参训人数", type: "number", required: true, value: def ? Math.min(def.size, L.seats) : L.seats },
          { key: "note", label: "备注", type: "textarea", full: true, placeholder: "耗材需求、设备准备等" }
        ];
        modal({ title: `新建预约 · ${L.code} ${L.name}`, width: 720,
          body: m => { m.innerHTML = form(f) + `<div class="mt12" data-chk></div>`; const upd = () => { const c = accessCheck(m.querySelector("[name=cls]").value, L); m.querySelector("[data-chk]").innerHTML = chkBox(c) + (c.ok ? "" : `<div class="row mt8" style="justify-content:flex-end;"><button class="btn text" data-golist>查看未通过名单</button></div>`); }; upd(); m.querySelector("[name=cls]").addEventListener("change", upd); UI.on(m, "click", "[data-golist]", () => { const cls = m.querySelector("[name=cls]").value; PC.go("lab/access", { tab: "score", cls }); document.querySelectorAll(".modal, .mask.m2").forEach(x => x.remove()); }); },
          footer: [{ text: "取消" }, { text: "提交预约", type: "primary", onClick: mm => {
            const v = readForm(mm.body, f); if (!v) return false;
            if (+v.people > L.seats) { toast(`参训人数超过工位数（${L.seats}）`, "warn"); return false; }
            const c = accessCheck(v.cls, L);
            if (!c.ok) {
              INTERCEPTS.unshift({ time: nowStr(), lab: `${L.code} ${L.name}`, cls: v.cls, by: v.teacher, reason: c.short, source: "PC" });
              STORE.log(ME, "新建实训预约", `${L.code} 第${st.week}周 ${WDAYS[di]} ${SLOTS[si][0]} ${v.cls}`, "拦截", c.short);
              const box = mm.body.querySelector("[data-chk] .lb-chk"); if (box) { box.style.outline = "2px solid var(--danger)"; }
              toast(`已拦截：${v.cls} ${c.short}，请先安排补考`, "danger"); renderKpi(); return false;
            }
            if (cellBookings(L, st.week, di, si).length) { toast("该时段刚被占用，请选择其他时段", "warn"); return false; }
            const b = { id: STORE.seq("YY"), labId: L.id, week: st.week, day: di, slot: si, cls: v.cls, dept: clsDept(v.cls), course: v.course, teacher: v.teacher, people: +v.people, source: "PC 预约", status: "已确认", time: nowStr(), logs: [{ time: nowStr(), text: `${ME} 新建预约，准入校验：${c.kind === "na" ? "无需准入" : "通过"}`, tone: "ok" }] };
            BOOKINGS.push(b); STORE.log(ME, "新建实训预约", `${L.code} 第${st.week}周 ${WDAYS[di]} ${SLOTS[si][0]} ${v.cls}`); STORE.emit("lab:booking", { booking: b });
            toast("预约成功，已通知指导教师与班级", "ok"); redraw();
          } }] });
      }
      drawList(); redraw();
      liveSched = { el, onIncoming: bk => { if (bk.labId === st.labId && bk.week === st.week) drawSched(); renderKpi(); drawQueue(); if (el.closest(".pc-page.on")) toast(`收到小程序预约：${labById(bk.labId).code} ${bk.cls}（${bk.status}）`, bk.status === "待审核" ? "info" : "warn"); } };
      UI.on(el, "click", "[data-lab]", (e, b) => { st.labId = b.dataset.lab; drawList(); drawSched(); renderKpi(); });
      UI.on(el, "input", "[data-q]", (e, i) => { st.q = i.value.trim(); drawList(); });
      UI.on(el, "change", "[data-dept]", (e, s) => { st.dept = s.value; drawList(); });
      UI.on(el, "click", "[data-wk]", (e, b) => { const d = +b.dataset.wk; st.week = d === 0 ? SCHOOL.week : Math.max(1, Math.min(20, st.week + d)); drawSched(); renderKpi(); });
      UI.on(el, "click", "[data-free]", (e, b) => { const [di, si] = b.dataset.free.split("-").map(Number); newBk(di, si); });
      UI.on(el, "click", "[data-bk]", (e, b) => { const bk = BOOKINGS.find(x => x.id === b.dataset.bk); if (bk) openBk(bk); });
      UI.on(el, "click", "[data-go]", (e, b) => PC.go(b.dataset.go));
      UI.on(el, "click", "[data-imp-bk]", () => {
        const L = lab();
        const safeCls = (CLASSES.find(c => c.dept === L.dept && accessCheck(c.name, L).ok) || CLASSES.find(c => c.name === PERSONS.student.cls) || CLASSES[0]).name;
        UI.excelImport({
          title: "Excel 批量导入实训排期",
          fileName: "实训室预约排期导入模板",
          scopeSubject: "实训室预约排期",
          desc: "支持批量导入实训排课或集中集训排期；系统逐行校验班级安全准入资格与时段冲突，未通过准入的班级将被拦截。",
          columns: [
            { key: "code", label: "实训室编号", required: true, note: "如 E101 / G103", example: L.code, width: 100 },
            { key: "week", label: "周次", required: true, note: "1-20 的整数", example: String(st.week + 1), width: 70 },
            { key: "day", label: "星期", required: true, note: "周一 / 周二 / 周三 / 周四 / 周五 / 周六", example: "周六", width: 80 },
            { key: "slot", label: "节次", required: true, note: "第 1-2 节 / 第 3-4 节 / 第 5-6 节 / 第 7-8 节 / 晚间", example: "第 1-2 节", width: 105 },
            { key: "cls", label: "预约班级", required: true, note: "班级全称（自动校验安全准入）", example: safeCls, width: 115 },
            { key: "course", label: "实训项目", required: true, note: "实训课程或集训名称", example: "技能竞赛强化集训", width: 155 },
            { key: "teacher", label: "指导教师", required: true, note: "教师姓名", example: PERSONS.headTeacher.name, width: 95 },
            { key: "people", label: "参训人数", note: "留空默认班级人数与工位较小值", example: String(Math.min(L.seats, clsSize(safeCls))), width: 85 }
          ],
          templateSamples: [
            { code: L.code, week: String(st.week + 1), day: "周六", slot: "第 1-2 节", cls: safeCls, course: "技能竞赛强化集训", teacher: PERSONS.headTeacher.name, people: String(Math.min(L.seats, clsSize(safeCls))) },
            { code: L.code, week: String(st.week + 1), day: "周六", slot: "第 3-4 节", cls: safeCls, course: "实训综合项目考核", teacher: PERSONS.headTeacher.name, people: String(Math.min(L.seats, clsSize(safeCls))) }
          ],
          demoRows: () => [
            { code: L.code, week: String(st.week + 1), day: "周六", slot: "第 1-2 节", cls: safeCls, course: "技能竞赛强化集训", teacher: PERSONS.headTeacher.name, people: String(Math.min(L.seats, clsSize(safeCls))) },
            { code: L.code, week: String(st.week + 1), day: "周六", slot: "第 3-4 节", cls: safeCls, course: "实训综合项目考核", teacher: PERSONS.headTeacher.name, people: String(Math.min(L.seats, clsSize(safeCls))) }
          ],
          validate: r => {
            const errs = [];
            const tLab = labById(r.code);
            if (!tLab) { errs.push(`未找到实训室 ${r.code}`); return errs; }
            const pe = deptPermErr(tLab.dept); if (pe) errs.push(pe);
            if (tLab.status !== "正常") errs.push(`${tLab.code} 当前状态为「${tLab.status}」`);
            const wk = +r.week; if (isNaN(wk) || wk < 1 || wk > 20) errs.push("周次须为 1-20");
            const di = WDAYS.indexOf(r.day); if (di < 0 || di > 5) errs.push("星期须为 周一至周六");
            const si = SLOTS.findIndex(x => x[0].replace(/\s/g, "") === String(r.slot || "").replace(/\s/g, ""));
            if (si < 0) errs.push("节次格式无效");
            if (!CLASSES.some(c => c.name === r.cls)) errs.push(`班级「${r.cls}」不存在`);
            else {
              const chk = accessCheck(r.cls, tLab);
              if (!chk.ok) errs.push(`安全准入拦截：${chk.short || "未通过准入考试"}`);
            }
            if (r.people && +r.people > tLab.seats) errs.push(`人数超过工位（${tLab.seats}）`);
            if (di >= 0 && si >= 0 && wk >= 1 && wk <= 20 && cellBookings(tLab, wk, di, si).length) errs.push("该时段已有排期冲突");
            return errs;
          },
          onCommit: rows => {
            rows.forEach(r => {
              const tLab = labById(r.code);
              const wk = +r.week, di = WDAYS.indexOf(r.day), si = SLOTS.findIndex(x => x[0].replace(/\s/g, "") === String(r.slot || "").replace(/\s/g, ""));
              const b = { id: STORE.seq("YY"), labId: tLab.id, week: wk, day: di, slot: si, cls: r.cls, dept: clsDept(r.cls), course: r.course, teacher: r.teacher, people: Math.min(tLab.seats, +r.people || clsSize(r.cls)), source: "Excel 导入", status: "已确认", time: nowStr(), logs: [{ time: nowStr(), text: `${ME} 通过 Excel 批量导入排期，安全准入校验通过`, tone: "ok" }] };
              BOOKINGS.push(b);
            });
            STORE.log(ME, "Excel 批量导入实训排期", `成功排入 ${rows.length} 条`);
            redraw();
            return `已批量导入 ${rows.length} 条实训排期并写入周历`;
          }
        });
      });
      UI.on(el, "click", "[data-exp]", () => {
        const L = lab(); ensureWeek(L, st.week);
        const rows = BOOKINGS.filter(b => b.labId === L.id && b.week === st.week && b.status !== "已取消")
          .sort((a, b) => a.day - b.day || a.slot - b.slot);
        exportXls(`${L.code}_第${st.week}周实训排期`, [
          { key: "id", label: "预约单号", width: 110 }, { key: "lab", label: "实训室", width: 170, get: () => `${L.code} ${L.name}` },
          { key: "week", label: "周次", width: 70, get: r => `第 ${r.week} 周` },
          { key: "day", label: "星期", width: 75, get: r => WDAYS[r.day] },
          { key: "slot", label: "节次", width: 115, get: r => `${SLOTS[r.slot][0]} (${SLOTS[r.slot][1]})` },
          { key: "cls", label: "班级", width: 110 }, { key: "course", label: "实训项目", width: 165 },
          { key: "teacher", label: "指导教师", width: 95 }, { key: "people", label: "参训人数", width: 85 },
          { key: "source", label: "来源", width: 90 }, { key: "status", label: "状态", width: 85 }
        ], rows);
      });
    }
  });

  // ---------- 安全准入 ----------
  PC.page("lab/access", {
    render(el, ctx) {
      scoreData();
      el.innerHTML = `${PC.header({ title: "安全准入", desc: `按安全类别建立题库，学生在小程序完成准入考试（${RULE.passLine} 分合格）；班级存在未通过人员时，按规则禁止预约相应实训室`, actions: `<button class="btn" data-exp>${icon("download-2-line")}导出成绩</button><button class="btn primary" data-newsess>${icon("add-line")}新建考试场次</button>` })}<div data-kpi></div><div class="card" data-tabs style="padding:0 16px 12px;"></div>`;
      const restricted = () => { const out = []; PC.scopeFilter(CLASSES, "dept", "name").forEach(c => clsCats(c.name).forEach(cat => { const a = getAccess(c.name, cat); if (a && a.fails.length && (RULE.mode === "全员通过" || (a.total - a.fails.length) / a.total * 100 < RULE.threshold)) out.push(a); })); return out; };
      const renderKpi = () => { const sc = PC.scopeFilter(SCORES); const done = sc.filter(r => r.result !== "缺考"); el.querySelector("[data-kpi]").innerHTML = kpis([
        { label: "题库题量", value: BANK.length, unit: "题", icon: "question-line", foot: `${CATS.length} 个安全类别 · 启用 ${BANK.filter(q => q.enabled).length}` },
        { label: "本学期场次", value: SESSIONS.length, unit: "场", icon: "calendar-event-line", foot: `未开始 ${SESSIONS.filter(s => s.status === "未开始").length} 场` },
        { label: "准入通过率", value: (() => { const s = PC.scopeFilter(SESSIONS).filter(x => x.status === "已结束"); const a = s.reduce((x, y) => x + y.should, 0); return a ? DATA.pct(s.reduce((x, y) => x + y.passed, 0), a) : "—"; })(), unit: "%", icon: "shield-check-line" },
        { label: "未通过 / 缺考", value: sc.filter(r => ["未通过", "缺考", "补考未通过"].includes(r.result)).length, unit: "人", icon: "user-forbid-line", tone: "danger" },
        { label: "受限班级", value: restricted().length, unit: "个", icon: "forbid-line", tone: "warn", foot: RULE.enabled ? "禁止预约对应实训室" : "规则已停用" }
      ], 5); };
      renderKpi();
      let st_, sct;
      const tabs = UI.tabs(el.querySelector("[data-tabs]"), [
        { key: "bank", label: "题库管理", render: bd => {
          const bt = table(bd, { rowKey: "id", data: BANK, selectable: true,
            toolbar: `<button class="btn" data-expq>${icon("download-2-line")}导出题库 Excel</button><button class="btn" data-imp>${icon("upload-2-line")}Excel 批量导入试题</button><button class="btn primary" data-addq>${icon("add-line")}新增试题</button>`,
            filters: [{ key: "q", placeholder: "题干关键词", match: (r, v) => r.stem.includes(v), width: 180 }, { key: "cat", label: "类别", type: "select", options: CATS, width: 130 }, { key: "type", label: "题型", type: "select", options: ["单选", "判断"], width: 90 }, { key: "en", label: "状态", type: "select", options: ["启用", "停用"], match: (r, v) => (r.enabled ? "启用" : "停用") === v, width: 90 }],
            batchActions: [{ text: "启用", icon: "checkbox-circle-line", onClick: (rows, api) => { rows.forEach(r => (r.enabled = true)); STORE.log(ME, "批量启用试题", rows.length + " 题"); toast(`已启用 ${rows.length} 题`, "ok"); api.clearSelection(); renderKpi(); } }, { text: "停用", icon: "forbid-line", onClick: (rows, api) => { rows.forEach(r => (r.enabled = false)); STORE.log(ME, "批量停用试题", rows.length + " 题"); toast(`已停用 ${rows.length} 题`, "warn"); api.clearSelection(); renderKpi(); } }],
            columns: [
              { title: "编号", render: r => `<span class="num">${r.id}</span>` }, { title: "类别", render: r => tag(r.cat, "brand") }, { title: "题型", key: "type" },
              { title: "题干", render: r => `<div class="ellipsis" style="max-width:380px;" title="${esc(r.stem)}">${esc(r.stem)}</div>` },
              { title: "答案", align: "center", render: r => `<b>${r.type === "判断" ? (r.ans === "A" ? "正确" : "错误") : r.ans}</b>` }, { title: "难度", key: "diff" },
              { title: "被抽次数", align: "center", render: r => `<span class="num">${r.used}</span>` }, { title: "状态", render: r => r.enabled ? tag("启用", "ok") : tag("停用") },
              { title: "操作", cls: "c-ops", render: r => ops([{ op: "edit", text: "编辑" }, { op: "del", text: "删除", danger: true }]) }
            ],
            onRowClick: r => editQ(r), onOp: (op, r) => op === "edit" ? editQ(r) : confirm(`确定删除试题 ${r.id}？已组卷的历史场次不受影响。`, () => { BANK.splice(BANK.indexOf(r), 1); STORE.log(ME, "删除准入试题", r.id); toast("已删除", "ok"); bt.reload(); renderKpi(); }, { danger: true, okText: "删除" }) });
          function editQ(q) {
            const f = [{ key: "cat", label: "安全类别", type: "select", options: CATS, value: q ? q.cat : CATS[0] }, { key: "type", label: "题型", type: "radio", options: ["单选", "判断"], value: q ? q.type : "单选" }, { key: "stem", label: "题干", type: "textarea", required: true, full: true, value: q ? q.stem : "" },
              ...["A", "B", "C", "D"].map((k, i) => ({ key: "o" + i, label: `选项 ${k}`, type: "input", value: q ? q.opts[i] || "" : "" })),
              { key: "ans", label: "正确答案", type: "select", options: ["A", "B", "C", "D"], value: q ? q.ans : "A" }, { key: "diff", label: "难度", type: "select", options: ["易", "中", "难"], value: q ? q.diff : "中" }];
            drawer({ title: q ? `编辑试题 · ${q.id}` : "新增试题", width: 760, body: form(f) + `<div class="mt8 muted" style="font-size:12px;">判断题只需填写选项 A「正确」、选项 B「错误」。</div>`, footer: [{ text: "取消" }, { text: "保存", type: "primary", onClick: dd => { const v = readForm(dd.body, f); if (!v) return false; const opts = [v.o0, v.o1, v.o2, v.o3].filter(Boolean); if (opts.length < 2) { toast("至少填写两个选项", "warn"); return false; } const t = q || { id: "TK" + String(BANK.length + 1).padStart(3, "0"), enabled: true, used: 0 }; Object.assign(t, { cat: v.cat, type: v.type, stem: v.stem, opts, ans: v.ans, diff: v.diff }); if (!q) BANK.unshift(t); STORE.log(ME, q ? "编辑准入试题" : "新增准入试题", t.id); toast("试题已保存", "ok"); bt.reload(); renderKpi(); } }] });
          }
          UI.on(bd, "click", "[data-addq]", () => editQ(null));
          UI.on(bd, "click", "[data-expq]", () => exportXls("实训安全准入题库", [
            { key: "id", label: "编号", width: 85 }, { key: "cat", label: "安全类别", width: 125 }, { key: "type", label: "题型", width: 75 },
            { key: "stem", label: "题干", width: 260 }, { key: "o0", label: "选项A", width: 130, get: r => r.opts[0] || "" },
            { key: "o1", label: "选项B", width: 130, get: r => r.opts[1] || "" }, { key: "o2", label: "选项C", width: 130, get: r => r.opts[2] || "" },
            { key: "o3", label: "选项D", width: 130, get: r => r.opts[3] || "" }, { key: "ans", label: "正确答案", width: 85 },
            { key: "diff", label: "难度", width: 70 }, { key: "enabled", label: "状态", width: 75, get: r => r.enabled ? "启用" : "停用" }
          ], BANK));
          UI.on(bd, "click", "[data-imp]", () => {
            UI.excelImport({
              title: "Excel 批量导入安全准入试题",
              fileName: "安全准入题库导入模板",
              scopeSubject: "安全准入题库",
              desc: "支持单选题与判断题批量入库；判断题仅填写选项 A「正确」、选项 B「错误」。",
              columns: [
                { key: "cat", label: "安全类别", required: true, note: CATS.join(" / "), example: "机械加工安全", width: 125 },
                { key: "type", label: "题型", required: true, note: "单选 / 判断", example: "单选", width: 75 },
                { key: "stem", label: "题干", required: true, note: "题目内容", example: "数控铣床装夹工件后必须先执行的操作是？", width: 240 },
                { key: "o0", label: "选项A", required: true, note: "必填", example: "直接高速启动主轴", width: 125 },
                { key: "o1", label: "选项B", required: true, note: "必填", example: "关闭防护门并空运行校验", width: 135 },
                { key: "o2", label: "选项C", note: "单选题填写", example: "手动拨动刀具", width: 120 },
                { key: "o3", label: "选项D", note: "单选题填写", example: "离开工位等待", width: 120 },
                { key: "ans", label: "正确答案", required: true, note: "A / B / C / D", example: "B", width: 85 },
                { key: "diff", label: "难度", note: "易 / 中 / 难，默认 中", example: "中", width: 70 }
              ],
              templateSamples: [
                { cat: "机械加工安全", type: "单选", stem: "数控铣床装夹工件后必须先执行的操作是？", o0: "直接高速启动主轴", o1: "关闭防护门并空运行校验", o2: "手动拨动刀具", o3: "离开工位等待", ans: "B", diff: "中" },
                { cat: "电气安全", type: "判断", stem: "实训室配电箱前 1 米内禁止堆放杂物与实训耗材。", o0: "正确", o1: "错误", o2: "", o3: "", ans: "A", diff: "易" }
              ],
              demoRows: () => [
                { cat: "机械加工安全", type: "单选", stem: "数控铣床装夹工件后必须先执行的操作是？", o0: "直接高速启动主轴", o1: "关闭防护门并空运行校验", o2: "手动拨动刀具", o3: "离开工位等待", ans: "B", diff: "中" },
                { cat: "电气安全", type: "判断", stem: "实训室配电箱前 1 米内禁止堆放杂物与实训耗材。", o0: "正确", o1: "错误", o2: "", o3: "", ans: "A", diff: "易" }
              ],
              validate: r => {
                const errs = [];
                if (!CATS.includes(r.cat)) errs.push(`安全类别无效`);
                if (!["单选", "判断"].includes(r.type)) errs.push("题型须为 单选/判断");
                if (!["A", "B", "C", "D"].includes(String(r.ans || "").toUpperCase())) errs.push("答案须为 A/B/C/D");
                if (BANK.some(x => x.stem === r.stem)) errs.push("题干已存在（重复题）");
                return errs;
              },
              onCommit: rows => {
                rows.forEach(r => {
                  const opts = [r.o0, r.o1, r.o2, r.o3].filter(Boolean);
                  BANK.unshift({ id: "TK" + String(BANK.length + 1).padStart(3, "0"), cat: r.cat, type: r.type, stem: r.stem, opts, ans: String(r.ans).toUpperCase(), diff: r.diff || "中", enabled: true, used: 0 });
                });
                STORE.log(ME, "Excel 批量导入准入试题", `新增 ${rows.length} 题`);
                bt.reload(); renderKpi();
                return `已导入 ${rows.length} 道安全准入试题`;
              }
            });
          });
        } },
        { key: "sess", label: "考试场次", render: bd => {
          st_ = table(bd, { rowKey: "id", dataFn: () => PC.scopeFilter(SESSIONS),
            filters: [{ key: "cat", label: "类别", type: "select", options: CATS, width: 130 }, { key: "status", label: "状态", type: "select", options: ["未开始", "已结束"], width: 100 }],
            columns: [
              { title: "场次", render: r => `<b>${esc(r.name)}</b>` }, { title: "类别", render: r => tag(r.cat, "brand") }, { title: "考试时间", render: r => `<span class="num">${r.date} ${r.time}</span>` }, { title: "地点", key: "place" },
              { title: "参考班级", render: r => `<div class="ellipsis" style="max-width:200px;">${esc(r.classes.join("、"))}</div>` },
              { title: "应考", align: "center", render: r => `<span class="num">${r.should}</span>` }, { title: "通过", align: "center", render: r => r.status === "已结束" ? `<span class="num">${r.passed}</span>` : `<span class="muted">—</span>` },
              { title: "通过率", align: "center", render: r => r.status === "已结束" ? `<span class="num">${DATA.pct(r.passed, r.should)}%</span>` : `<span class="muted">—</span>` },
              { title: "状态", render: r => tag(r.status, r.status === "已结束" ? "" : "accent") }
            ],
            onRowClick: r => {
              const rows = SCORES.filter(x => x.sid === r.id);
              drawer({ title: r.name, width: 760, body: `${desc([["安全类别", esc(r.cat)], ["考试时间", `${r.date} ${r.time}`], ["地点", esc(r.place)], ["组卷规则", `题库随机抽取 ${r.qcount} 题 · ${r.passLine} 分合格 · 限时 40 分钟`], ["参考班级", esc(r.classes.join("、")), true], ["应考 / 通过 / 缺考", r.status === "已结束" ? `${r.should} / ${r.passed} / ${r.absent}` : `${r.should} / — / —`, true]])}<div class="mt12">${card("未通过与抽样成绩", rows.length ? `<table class="tbl"><thead><tr><th>姓名</th><th>班级</th><th>成绩</th><th>结果</th></tr></thead><tbody>${rows.map(x => `<tr><td>${esc(x.name)}</td><td>${esc(x.cls)}</td><td class="num">${x.score == null ? "—" : x.score}</td><td>${tag(x.result, x.result.includes("通过") && !x.result.includes("未") ? "ok" : "danger")}</td></tr>`).join("")}</tbody></table>` : UI.empty("考试尚未开始"), "", true)}</div>`,
                footer: r.status === "未开始" ? [{ text: "关闭" }, { text: "结束并发布成绩", type: "primary", onClick: () => publish(r) }] : [{ text: "关闭" }] });
            } });
        } },
        { key: "score", label: "考试成绩", render: bd => {
          sct = table(bd, { rowKey: "id", dataFn: () => PC.scopeFilter(SCORES), selectable: true,
            toolbar: `<button class="btn" data-impsc>${icon("upload-2-line")}Excel 批量导入成绩/补考</button>`,
            filters: [{ key: "q", placeholder: "姓名 / 班级", match: (r, v) => (r.name + r.cls).includes(v), width: 150 }, { key: "cat", label: "类别", type: "select", options: CATS, width: 130 }, { key: "result", label: "结果", type: "select", options: ["通过", "未通过", "缺考", "补考通过", "补考未通过"], width: 110 }, { key: "dept", label: "专业部", type: "select", options: deptOpts, width: 140 }],
            batchActions: [{ text: "通知补考", icon: "send-plane-line", onClick: (rows, api) => { const x = rows.filter(r => ["未通过", "缺考", "补考未通过"].includes(r.result)); STORE.log(ME, "通知准入补考", x.length + " 人"); toast(`已向 ${x.length} 名学生及班主任推送补考通知`, "ok"); api.clearSelection(); } }],
            columns: [
              { title: "姓名", render: r => `<span style="color:var(--brand);cursor:pointer;" data-profile="${r.no}">${esc(r.name)}</span>` }, { title: "班级", key: "cls" }, { title: "类别", render: r => tag(r.cat, "brand") }, { title: "考试日期", render: r => `<span class="num">${r.time}</span>` },
              { title: "成绩", align: "center", render: r => r.score == null ? `<span class="muted">—</span>` : `<b class="num" style="color:${r.score < RULE.passLine ? "var(--danger)" : "inherit"}">${r.score}</b>` },
              { title: "结果", render: r => tag(r.result, r.result === "通过" || r.result === "补考通过" ? "ok" : "danger") },
              { title: "预约资格", render: r => ["通过", "补考通过"].includes(r.result) ? (r.acc && r.acc.fails.length ? tag("班级受限", "warn") : tag("可预约", "ok")) : tag("禁止预约", "danger") },
              { title: "操作", cls: "c-ops", render: r => r.fail && ["未通过", "缺考", "补考未通过"].includes(r.result) ? ops([{ op: "mk", text: "录入补考" }]) : "" }
            ],
            onOp: (op, r) => { const f = [{ key: "s", label: "补考成绩", type: "number", required: true, hint: `${RULE.passLine} 分合格` }]; modal({ title: `录入补考成绩 · ${r.name}（${r.cls}）`, body: form(f), footer: [{ text: "取消" }, { text: "保存", type: "primary", onClick: m => { const v = readForm(m.body, f); if (!v) return false; settleMakeup(r, +v.s); STORE.log(ME, "录入准入补考成绩", `${r.name} ${r.cat} ${v.s}`); STORE.emit("lab:access", { cls: r.cls, cat: r.cat }); const rest = r.acc.fails.length; toast(r.result === "补考通过" ? (rest ? `补考通过，${r.cls} 仍有 ${rest} 人未通过` : `补考通过，${r.cls} 已解除预约限制`) : "补考未通过，仍禁止预约", r.result === "补考通过" ? "ok" : "warn"); sct.reload(); renderKpi(); } }] }); } });
          UI.on(bd, "click", "[data-profile]", (e, b) => PC.go("stu/profile", { no: b.dataset.profile }));
          UI.on(bd, "click", "[data-impsc]", () => {
            const failRow = PC.scopeFilter(SCORES).find(r => r.fail && ["未通过", "缺考"].includes(r.result)) || SCORES[0];
            UI.excelImport({
              title: "Excel 批量导入安全准入成绩",
              fileName: "安全准入成绩导入模板",
              scopeSubject: "安全准入成绩",
              desc: `支持导入线下机考或补考成绩（${RULE.passLine} 分合格）；匹配到未通过人员时自动核销补考并更新班级预约资格。`,
              columns: [
                { key: "no", label: "学号", required: true, note: "学生学号", example: failRow.no, width: 115 },
                { key: "name", label: "姓名", required: true, note: "学生姓名", example: failRow.name, width: 90 },
                { key: "cls", label: "班级", required: true, note: "所在班级", example: failRow.cls, width: 115 },
                { key: "cat", label: "安全类别", required: true, note: CATS.join(" / "), example: failRow.cat, width: 125 },
                { key: "score", label: "成绩", required: true, note: "0-100 整数", example: "95", width: 80 },
                { key: "date", label: "考试日期", note: "YYYY-MM-DD，默认今日", example: fmtDate(DATA.TODAY), width: 105 }
              ],
              templateSamples: [{ no: failRow.no, name: failRow.name, cls: failRow.cls, cat: failRow.cat, score: "96", date: fmtDate(DATA.TODAY) }],
              demoRows: () => [{ no: failRow.no, name: failRow.name, cls: failRow.cls, cat: failRow.cat, score: "96", date: fmtDate(DATA.TODAY) }],
              validate: r => {
                const errs = [];
                if (!CLASSES.some(c => c.name === r.cls)) errs.push(`班级「${r.cls}」不存在`);
                else { const pe = deptPermErr(clsDept(r.cls)); if (pe) errs.push(pe); }
                if (!CATS.includes(r.cat)) errs.push("安全类别无效");
                if (isNaN(+r.score) || +r.score < 0 || +r.score > 100) errs.push("成绩须为 0-100");
                return errs;
              },
              onCommit: rows => {
                rows.forEach(r => {
                  const scVal = Math.round(+r.score);
                  const exist = SCORES.find(x => x.no === r.no && x.cat === r.cat && x.fail);
                  if (exist) settleMakeup(exist, scVal);
                  else SCORES.unshift({ id: STORE.seq("CJ"), sid: "EXCEL", no: r.no, name: r.name, cls: r.cls, dept: clsDept(r.cls), cat: r.cat, score: scVal, result: scVal >= RULE.passLine ? "通过" : "未通过", time: r.date || fmtDate(DATA.TODAY) });
                });
                STORE.log(ME, "Excel 批量导入准入成绩", `导入 ${rows.length} 条`);
                STORE.emit("lab:access", {});
                sct.reload(); renderKpi();
                return `已导入 ${rows.length} 条准入成绩，班级预约资格已同步更新`;
              }
            });
          });
          if (ctx.params.cls) sct.setFilter("q", ctx.params.cls);
        } },
        { key: "rule", label: "准入规则", render: bd => {
          bd.innerHTML = `<div class="grid" style="grid-template-columns:minmax(0,1fr) minmax(0,1.4fr);align-items:start;margin-top:12px;">
            ${card("未通过名单禁止预约", `<div data-rf>
              <div class="lb-rule"><span class="lb-rk">启用规则</span><button class="switch ${RULE.enabled ? "on" : ""}" data-sw></button><span class="muted">关闭后仅提示，不拦截</span></div>
              <div class="lb-rule"><span class="lb-rk">判定方式</span><label class="chk"><input type="radio" name="mode" value="全员通过" ${RULE.mode === "全员通过" ? "checked" : ""}>班级全员通过</label><label class="chk"><input type="radio" name="mode" value="通过率" ${RULE.mode !== "全员通过" ? "checked" : ""}>通过率不低于</label><input class="input" name="th" type="number" value="${RULE.threshold}" style="width:72px;">%</div>
              <div class="lb-rule"><span class="lb-rk">适用安全等级</span>${["高", "中", "低"].map(r => `<label class="chk"><input type="checkbox" name="lv" value="${r}" ${RULE.levels.includes(r) ? "checked" : ""}>${r}风险</label>`).join("")}</div>
              <div class="lb-rule"><span class="lb-rk">合格分数线</span><input class="input" name="pl" type="number" value="${RULE.passLine}" style="width:72px;"> 分</div>
              <div class="lb-rule"><span class="lb-rk">成绩有效期</span><select class="select" name="valid" style="width:120px;">${["6 个月", "12 个月", "本学年"].map(x => `<option ${x === RULE.valid ? "selected" : ""}>${x}</option>`).join("")}</select></div>
              <div class="row mt12" style="justify-content:flex-end;"><button class="btn primary" data-save>${icon("check-line")}保存规则</button></div></div>`)}
            <div class="col gap12">${card("当前受限班级", `<div data-rt></div>`, "", true)}${card("最近拦截记录", `<div data-it></div>`, "", true)}</div></div>`;
          const sw = bd.querySelector("[data-sw]"); sw.addEventListener("click", () => sw.classList.toggle("on"));
          const drawR = () => {
            table(bd.querySelector("[data-rt]"), { rowKey: "cls", data: restricted().map(a => ({ ...a, key: a.cls + a.cat, ref: a })), pageSize: 5, columns: [{ title: "班级", key: "cls" }, { title: "类别", render: r => tag(r.cat, "brand") }, { title: "通过", align: "center", render: r => `<span class="num">${r.total - r.fails.length}/${r.total}</span>` }, { title: "未通过人员", render: r => `<span style="color:var(--danger)">${esc(r.fails.map(f => f.name).join("、"))}</span>` }, { title: "操作", cls: "c-ops", render: () => ops([{ op: "go", text: "处理" }]) }], onOp: (o, r) => { tabs.show("score"); sct && sct.setFilter("q", r.cls); } });
            table(bd.querySelector("[data-it]"), { rowKey: "time", data: INTERCEPTS, pageSize: 5, columns: [{ title: "时间", render: r => `<span class="num">${r.time.slice(5)}</span>` }, { title: "实训室", key: "lab" }, { title: "班级", key: "cls" }, { title: "来源", render: r => tag(r.source, r.source === "小程序" ? "accent" : "") }, { title: "原因", render: r => `<span style="color:var(--danger)">${esc(r.reason)}</span>` }] });
          };
          drawR();
          UI.on(bd, "click", "[data-save]", () => {
            const lv = [...bd.querySelectorAll("[name=lv]:checked")].map(i => i.value); if (!lv.length) { toast("至少选择一个安全等级", "warn"); return; }
            RULE.enabled = sw.classList.contains("on"); RULE.mode = bd.querySelector("[name=mode]:checked").value === "全员通过" ? "全员通过" : "通过率"; RULE.threshold = +bd.querySelector("[name=th]").value || 95; RULE.levels = lv; RULE.passLine = +bd.querySelector("[name=pl]").value || 90; RULE.valid = bd.querySelector("[name=valid]").value;
            STORE.log(ME, "修改安全准入规则", `${RULE.enabled ? "启用" : "停用"} · ${RULE.mode}${RULE.mode === "通过率" ? RULE.threshold + "%" : ""} · ${RULE.levels.join("/")}风险 · ${RULE.passLine} 分`);
            STORE.emit("lab:rule", { rule: { ...RULE } });
            toast("准入规则已保存，预约校验即时生效", "ok"); drawR(); renderKpi();
          });
        } }
      ], ctx.params.tab || "bank");
      function publish(s) {
        const rng = makeRng(hash(s.id + "pub"));
        let passed = 0, absent = 0;
        s.classes.forEach(cls => {
          const k = cls + "|" + s.cat;
          if (s.makeup) { SCORES.filter(r => r.cls === cls && r.cat === s.cat && r.fail && ["未通过", "缺考"].includes(r.result)).forEach(r => { const sc = rng.int(86, 98); settleMakeup(r, sc); if (r.result === "补考通过") passed++; }); return; }
          const total = clsSize(cls); const nf = rng.weighted([[0, 3], [1, 1]]);
          const fails = [...Array(nf)].map(() => ({ no: `20${cls.slice(0, 2)}${pad(rng.int(1, 5))}${rng.int(1000, 9999)}`, name: maskName(genName(rng)), score: rng.int(70, 88), makeup: "" }));
          ACCESS[k] = { cls, dept: clsDept(cls), cat: s.cat, total, fails, date: s.date };
          if (!clsCats(cls).includes(s.cat)) { /* 跨专业部考试，同样计入准入 */ }
          passed += total - nf;
          fails.forEach(f => SCORES.push({ id: `CJ${hash(k + f.no)}`, sid: s.id, no: f.no, name: f.name, cls, dept: clsDept(cls), cat: s.cat, score: f.score, result: "未通过", time: s.date, acc: ACCESS[k], fail: f }));
        });
        s.status = "已结束"; s.passed = passed; s.absent = absent;
        STORE.log(ME, "发布准入考试成绩", s.name); STORE.emit("lab:access", { session: s });
        toast(`成绩已发布：通过 ${passed} 人，班级准入状态已更新`, "ok"); st_ && st_.reload(); sct && sct.reload(); renderKpi();
      }
      const origCats = clsCats;
      const f = [{ key: "cat", label: "安全类别", type: "select", options: CATS }, { key: "cls", label: "参考班级", type: "select", required: true, options: PC.scopeFilter(CLASSES, "dept", "name").map(c => c.name) }, { key: "date", label: "考试日期", type: "date", required: true, value: "2026-12-10" }, { key: "time", label: "时间段", type: "select", options: ["14:00-14:40", "16:00-16:40", "19:00-19:40"] }, { key: "place", label: "考试地点", type: "select", options: ["崇德楼 C305 机房", "实训楼 T201 机房", "小程序线上（人脸核验）"] }, { key: "qcount", label: "抽题数量", type: "number", value: 20 }];
      UI.on(el, "click", "[data-newsess]", () => drawer({ title: "新建考试场次", width: 560, body: form(f) + `<div class="mt8 muted" style="font-size:12px;">从对应类别题库随机抽题，学生在小程序考试，${RULE.passLine} 分合格；成绩发布后自动更新班级预约资格。</div>`, footer: [{ text: "取消" }, { text: "创建", type: "primary", onClick: dd => { const v = readForm(dd.body, f); if (!v) return false; if (BANK.filter(q => q.cat === v.cat && q.enabled).length < 5) { toast("该类别启用试题不足，无法组卷", "warn"); return false; } const s = { id: STORE.seq("KC"), name: `${v.cat}准入考试 · ${v.cls}`, cat: v.cat, date: v.date, time: v.time, place: v.place, classes: [v.cls], should: clsSize(v.cls), passed: 0, absent: 0, qcount: +v.qcount || 20, passLine: RULE.passLine, status: "未开始", dept: clsDept(v.cls), cls: v.cls }; SESSIONS.unshift(s); STORE.log(ME, "新建准入考试场次", s.name); toast("场次已创建，考试通知已推送至学生小程序", "ok"); renderKpi(); tabs.show("sess"); } }] }));
      UI.on(el, "click", "[data-exp]", () => exportXls("安全准入考试成绩", [
        { key: "no", label: "学号", width: 115 }, { key: "name", label: "姓名", width: 90 }, { key: "cls", label: "班级", width: 115 },
        { key: "dept", label: "专业部", width: 130 }, { key: "cat", label: "安全类别", width: 125 },
        { key: "score", label: "成绩", width: 75, get: r => r.score == null ? "缺考" : r.score },
        { key: "result", label: "考试结果", width: 90 }, { key: "time", label: "考试日期", width: 105 }
      ], PC.scopeFilter(SCORES)));
      void origCats;
    }
  });

  // ---------- 设备台账 ----------
  const DEV_TONE = { "正常": "ok", "维修中": "warn", "待报废": "danger" };
  const qrSvg = seed => { const rng = makeRng(hash(seed)); let h = ""; for (let y = 0; y < 21; y++) for (let x = 0; x < 21; x++) { const fin = (a, b) => a < 7 && b < 7 && (a === 0 || a === 6 || b === 0 || b === 6 || (a > 1 && a < 5 && b > 1 && b < 5)); const on = fin(x, y) || fin(20 - x, y) || fin(x, 20 - y) ? true : (x < 8 && y < 8) || (x > 12 && y < 8) || (x < 8 && y > 12) ? false : rng.chance(.48); h += `<i class="${on ? "b" : ""}"></i>`; } return `<div class="lb-qr">${h}</div>`; };
  const labRepairs = () => DOMAIN.REPAIRS.filter(r => r.cat === "实训中心设备维护" || LABS.some(l => r.place.includes(l.code)));
  PC.page("lab/device", {
    render(el) {
      const all = () => PC.scopeFilter(DEVICES);
      const devExportCols = [
        { key: "id", label: "资产编号", width: 115 }, { key: "name", label: "设备名称", width: 145 }, { key: "model", label: "规格型号", width: 135 },
        { key: "lab", label: "所在实训室", width: 175 }, { key: "dept", label: "专业部", width: 130 },
        { key: "qty", label: "数量(台套)", width: 85 }, { key: "value", label: "单价(万元)", width: 90 },
        { key: "buy", label: "购置年月", width: 95 }, { key: "maint", label: "最近保养", width: 105 },
        { key: "keeper", label: "保管人", width: 90 }, { key: "status", label: "状态", width: 80 }
      ];
      el.innerHTML = `${PC.header({ title: "设备台账", desc: "实训设备按资产编号建档并张贴二维码；师生扫码即可报修，工单进入后勤报修系统统一派单", actions: `<button class="btn" data-imp-dev>${icon("upload-2-line")}Excel 批量导入</button><button class="btn" data-exp>${icon("download-2-line")}导出 Excel</button><button class="btn" data-print>${icon("qr-code-line")}打印二维码</button><button class="btn primary" data-new>${icon("add-line")}新增设备</button>` })}<div data-kpi></div><div class="card" data-tabs style="padding:0 16px 12px;"></div>`;
      const renderKpi = () => { const d = all(); el.querySelector("[data-kpi]").innerHTML = kpis([
        { label: "设备台账", value: d.length, unit: "条", icon: "cpu-line", foot: `${fmt(d.reduce((s, x) => s + x.qty, 0))} 台套` },
        { label: "资产原值", value: fmt(Math.round(d.reduce((s, x) => s + x.value * x.qty, 0))), unit: "万元", icon: "funds-line" },
        { label: "维修中", value: d.filter(x => x.status === "维修中").length, unit: "条", icon: "tools-line", tone: "warn" },
        { label: "待报废", value: d.filter(x => x.status === "待报废").length, unit: "条", icon: "delete-bin-line" },
        { label: "扫码报修（近 7 日）", value: labRepairs().length, unit: "单", icon: "qr-scan-2-line", foot: "同步后勤报修工单" }
      ], 5); };
      renderKpi();
      let dt, rt;
      const reload = () => { dt && dt.reload(); rt && rt.reload(); renderKpi(); };
      const report = dev => { const f = [{ key: "desc", label: "故障描述", type: "textarea", required: true, full: true, placeholder: "例：示教器开机黑屏，急停复位无效" }, { key: "level", label: "紧急程度", type: "radio", options: ["一般", "紧急（影响教学）"], value: "紧急（影响教学）" }, { key: "photo", label: "故障照片", type: "upload", full: true }];
        modal({ title: `设备报修 · ${dev.name}（${dev.id}）`, width: 720, body: form(f), footer: [{ text: "取消" }, { text: "提交报修", type: "primary", onClick: m => { const v = readForm(m.body, f); if (!v) return false; const l = labById(dev.labId);
          const o = { id: "BX" + (2026120500 + DOMAIN.REPAIRS.length), place: `${l.building} ${l.code}`, cat: "实训中心设备维护", desc: `${dev.name}（${dev.id}）：${v.desc}`, reporter: ME, worker: "", status: "待派单", time: nowStr(), overtime: false, score: null, device: dev.id, urgent: v.level !== "一般" };
          DOMAIN.REPAIRS.unshift(o); dev.status = "维修中"; dev.repairs.unshift({ time: o.time, text: `${ME} 报修：${esc(v.desc)}（工单 ${o.id}）`, tone: "warn" });
          STORE.log(ME, "设备扫码报修", `${o.id} ${dev.id}`); STORE.emit("repair:update", { order: o });
          toast(`已生成报修工单 ${o.id}，后勤将按派单规则派发`, "ok"); reload(); } }] }); };
      const openDev = dev => { const l = labById(dev.labId); const rs = DOMAIN.REPAIRS.filter(r => r.device === dev.id || (r.place.includes(l.code) && r.cat === "实训中心设备维护"));
        const d = drawer({ title: `${dev.name} · ${dev.id}`, width: 760,
          body: el2 => { el2.innerHTML = `<div class="row" style="gap:16px;align-items:flex-start;"><div class="grow">${desc([["资产编号", `<span class="num">${dev.id}</span>`], ["设备名称", esc(dev.name)], ["规格型号", esc(dev.model)], ["数量", dev.qty + " 台套"], ["所在实训室", esc(dev.lab)], ["专业部", esc(dev.dept)], ["购置年月", dev.buy], ["单价原值", dev.value + " 万元"], ["保管人", esc(dev.keeper)], ["状态", tag(dev.status, DEV_TONE[dev.status])]])}</div><div style="text-align:center;font-size:12px;color:var(--fg-3);">${qrSvg(dev.id)}<div class="mt8">扫码报修</div></div></div><div class="mt12" data-t></div>`;
            UI.tabs(el2.querySelector("[data-t]"), [
              { key: "r", label: "维修记录", badge: rs.length || "", render: bd => (bd.innerHTML = rs.length || dev.repairs.length ? timeline(dev.repairs.concat(rs.filter(r => !dev.repairs.some(x => x.text.includes(r.id))).map(r => ({ time: r.time, text: `${esc(r.id)} ${esc(r.desc)} · ${esc(r.status)}${r.worker ? " · 维修工 " + esc(r.worker) : ""}`, tone: r.status === "已完成" ? "ok" : "warn" })))) : UI.empty("暂无维修记录")) },
              { key: "m", label: "保养记录", render: bd => (bd.innerHTML = timeline([{ time: dev.maint, text: `${esc(dev.keeper)} 完成例行保养：清洁、润滑、紧固件检查`, tone: "ok" }, { time: fmtDate(daysAgo(120)), text: "学期初设备点检，运行正常" }, { time: `${dev.buy}-15`, text: "设备验收入账" }])) }
            ]); },
          footer: [{ text: "关闭" }, { text: "保养登记", onClick: () => { dev.maint = fmtDate(DATA.TODAY); STORE.log(ME, "设备保养登记", dev.id); toast("已登记保养", "ok"); reload(); } }, dev.status === "维修中" ? { text: "查看工单", type: "primary", onClick: () => PC.go("svc/repair") } : { text: "报修", type: "primary", onClick: () => report(dev) }] }); void d; };
      const tabs = UI.tabs(el.querySelector("[data-tabs]"), [
        { key: "d", label: "设备台账", render: bd => { dt = table(bd, { rowKey: "id", dataFn: all, selectable: true,
          filters: [{ key: "q", placeholder: "资产编号 / 设备 / 实训室", match: (r, v) => (r.id + r.name + r.lab).includes(v), width: 180 }, { key: "dept", label: "专业部", type: "select", options: deptOpts, width: 140 }, { key: "status", label: "状态", type: "select", options: ["正常", "维修中", "待报废"], width: 100 }],
          batchActions: [
            { text: "导出勾选 Excel", icon: "file-excel-2-line", onClick: (rows, api) => { exportXls("实训设备台账（已勾选）", devExportCols, rows); api.clearSelection(); } },
            { text: "打印二维码", icon: "printer-line", onClick: (rows, api) => { STORE.log(ME, "打印设备二维码", rows.length + " 张"); toast(`已生成 ${rows.length} 张设备二维码标签`, "info"); api.clearSelection(); } },
            { text: "申请报废", icon: "delete-bin-line", onClick: (rows, api) => { rows.forEach(r => (r.status = "待报废")); STORE.log(ME, "申请设备报废", rows.map(r => r.id).join("、").slice(0, 60)); toast(`已提交 ${rows.length} 条报废申请至 OA 资产流程`, "ok"); api.clearSelection(); renderKpi(); } }
          ],
          columns: [{ title: "资产编号", render: r => `<span class="num">${r.id}</span>` }, { title: "设备名称", render: r => `<b>${esc(r.name)}</b>` }, { title: "型号", render: r => `<span class="muted">${esc(r.model)}</span>` }, { title: "实训室", key: "lab" }, { title: "数量", align: "center", render: r => `<span class="num">${r.qty}</span>` }, { title: "购置", render: r => `<span class="num">${r.buy}</span>` }, { title: "最近保养", render: r => `<span class="num">${r.maint}</span>` }, { title: "状态", render: r => tag(r.status, DEV_TONE[r.status]) }, { title: "操作", cls: "c-ops", render: r => ops([r.status === "正常" ? { op: "rep", text: "报修" } : null, { op: "v", text: "详情" }]) }],
          onRowClick: openDev, onOp: (op, r) => op === "rep" ? report(r) : openDev(r) }); } },
        { key: "r", label: "扫码报修", render: bd => { rt = table(bd, { rowKey: "id", dataFn: labRepairs,
          filters: [{ key: "status", label: "状态", type: "select", options: ["待派单", "维修中", "待评价", "已完成"], width: 100 }, { key: "q", placeholder: "工单 / 地点 / 描述", match: (r, v) => (r.id + r.place + r.desc).includes(v), width: 160 }],
          columns: [{ title: "工单号", render: r => `<span class="num">${r.id}</span>` }, { title: "地点", key: "place" }, { title: "故障描述", render: r => `<div class="ellipsis" style="max-width:320px;">${esc(r.desc)}</div>` }, { title: "报修人", key: "reporter" }, { title: "维修工", render: r => esc(r.worker || "—") }, { title: "报修时间", render: r => `<span class="num">${r.time.slice(5)}</span>` }, { title: "状态", render: r => tag(r.status, r.status === "待派单" ? "accent" : r.status === "维修中" ? "brand" : "ok") }],
          onRowClick: r => drawer({ title: `报修工单 · ${r.id}`, width: 560, body: `${desc([["地点", esc(r.place)], ["类别", esc(r.cat)], ["故障描述", esc(r.desc), true], ["报修人", esc(r.reporter)], ["维修工", esc(r.worker || "待派单")], ["报修时间", r.time], ["状态", tag(r.status)]], 1)}${r.overtime ? `<div class="mt12">${tag("临近 3 小时处置时限", "danger")}</div>` : ""}`, footer: [{ text: "关闭" }, { text: "到报修工单处理", type: "primary", onClick: () => PC.go("svc/repair", { id: r.id }) }] }) }); } }
      ]);
      const f = [{ key: "name", label: "设备名称", type: "input", required: true }, { key: "model", label: "规格型号", type: "input", required: true }, { key: "lab", label: "所在实训室", type: "select", required: true, options: scopedLabs().map(l => ({ value: l.id, label: `${l.code} ${l.name}` })) }, { key: "qty", label: "数量", type: "number", required: true, value: 1 }, { key: "value", label: "单价（万元）", type: "number", required: true }, { key: "buy", label: "购置日期", type: "date", required: true }];
      UI.on(el, "click", "[data-new]", () => drawer({ title: "新增设备", width: 760, body: form(f), footer: [{ text: "取消" }, { text: "保存", type: "primary", onClick: dd => { const v = readForm(dd.body, f); if (!v) return false; const l = labById(v.lab); const dev = { id: `SX-2026-${String(DEVICES.length + 1000).slice(-4)}`, name: v.name, model: v.model, labId: l.id, lab: `${l.code} ${l.name}`, dept: l.dept, building: l.building, qty: +v.qty, buy: v.buy.slice(0, 7), value: +v.value, status: "正常", maint: v.buy, keeper: l.admin, repairs: [] }; DEVICES.unshift(dev); l.devices += dev.qty; STORE.log(ME, "新增设备台账", `${dev.id} ${dev.name}`); toast(`已入账，资产编号 ${dev.id}，可打印二维码张贴`, "ok"); tabs.show("d"); renderKpi(); } }] }));
      UI.on(el, "click", "[data-print]", () => { STORE.log(ME, "打印设备二维码", "全部"); toast("已生成二维码标签打印文件", "info"); });
      UI.on(el, "click", "[data-exp]", () => exportXls("实训设备台账", devExportCols, all()));
      UI.on(el, "click", "[data-imp-dev]", () => {
        const defLab = scopedLabs()[0] || LABS[0];
        UI.excelImport({
          title: "Excel 批量导入实训设备台账",
          fileName: "实训设备台账导入模板",
          scopeSubject: "实训设备台账",
          desc: "批量入账实训设备资产，自动生成资产编号与扫码报修二维码，并累加对应实训室设备台套数。",
          columns: [
            { key: "name", label: "设备名称", required: true, note: "设备全称", example: "五轴联动加工中心", width: 155 },
            { key: "model", label: "规格型号", required: true, note: "厂牌型号", example: "VMC-5X600", width: 130 },
            { key: "labCode", label: "实训室编号", required: true, note: "已建档房间编号，如 " + defLab.code, example: defLab.code, width: 105 },
            { key: "qty", label: "数量", required: true, note: "台套数（正整数）", example: "2", width: 75 },
            { key: "value", label: "单价(万元)", required: true, note: "正数", example: "42.5", width: 90 },
            { key: "buy", label: "购置年月", required: true, note: "YYYY-MM 格式", example: "2026-10", width: 95 },
            { key: "status", label: "状态", note: "正常 / 维修中 / 待报废，默认 正常", example: "正常", width: 80 },
            { key: "keeper", label: "保管人", note: "留空默认实训室管理员", example: defLab.admin, width: 90 }
          ],
          templateSamples: [
            { name: "五轴联动加工中心", model: "VMC-5X600", labCode: defLab.code, qty: "2", value: "42.5", buy: "2026-10", status: "正常", keeper: defLab.admin },
            { name: "高精度数字示波器", model: "DS2302A", labCode: defLab.code, qty: "12", value: "0.8", buy: "2026-11", status: "正常", keeper: defLab.admin }
          ],
          demoRows: () => [
            { name: "五轴联动加工中心", model: "VMC-5X600", labCode: defLab.code, qty: "2", value: "42.5", buy: "2026-10", status: "正常", keeper: defLab.admin },
            { name: "高精度数字示波器", model: "DS2302A", labCode: defLab.code, qty: "12", value: "0.8", buy: "2026-11", status: "正常", keeper: defLab.admin }
          ],
          validate: r => {
            const errs = [];
            const l = labById(r.labCode);
            if (!l) errs.push(`未找到实训室编号「${r.labCode}」`);
            else { const pe = deptPermErr(l.dept); if (pe) errs.push(pe); }
            if (isNaN(+r.qty) || +r.qty <= 0) errs.push("数量须大于 0");
            if (isNaN(+r.value) || +r.value < 0) errs.push("单价须为非负数");
            if (r.status && !["正常", "维修中", "待报废"].includes(r.status)) errs.push("状态须为 正常/维修中/待报废");
            return errs;
          },
          onCommit: rows => {
            rows.forEach(r => {
              const l = labById(r.labCode);
              const qty = Math.round(+r.qty);
              const dev = { id: `SX-2026-${String(DEVICES.length + 1000).slice(-4)}`, name: r.name, model: r.model, labId: l.id, lab: `${l.code} ${l.name}`, dept: l.dept, building: l.building, qty, buy: String(r.buy).slice(0, 7), value: +(+r.value).toFixed(1), status: r.status || "正常", maint: fmtDate(DATA.TODAY), keeper: r.keeper || l.admin, repairs: [] };
              DEVICES.unshift(dev);
              l.devices += qty;
            });
            STORE.log(ME, "Excel 批量导入设备台账", `新增 ${rows.length} 条资产`);
            reload();
            return `已批量导入 ${rows.length} 条实训设备台账并生成二维码`;
          }
        });
      });
    }
  });

  // ---------- 仓库管理 & 耗材库存（扩展模块 · 共享实时台账） ----------
  const WH_TYPES = ["校级总仓", "专业部分仓", "刀具危化专库", "实训耗材间", "周转库"];
  const WH_STATUS = ["正常", "盘点中", "停用"];
  const WH_STATUS_TONE = { "正常": "ok", "盘点中": "warn", "停用": "danger" };
  const whTypeOf = (name, dept) => {
    if (/总仓/.test(name)) return "校级总仓";
    if (/刀具|焊材|钣喷|冷库/.test(name)) return "刀具危化专库";
    if (/周转|办公|劳保|竞赛/.test(name)) return "周转库";
    if (/耗材间|器材间|布草间|材料间|耗材柜/.test(name)) return "实训耗材间";
    return dept ? "专业部分仓" : "校级总仓";
  };
  const whBldOf = (name, dept) => {
    if (/崇德楼/.test(name)) return "崇德楼";
    if (/实训楼/.test(name)) return "实训楼";
    if (/尚技楼|汽修|烹饪|面点|酒店|钣喷|新能源/.test(name)) return "尚技楼";
    if (/明德楼|美术|幼保|服装|建装/.test(name)) return "明德楼";
    if (dept === "商务管理专业部") return "崇德楼";
    if (dept === "电子信息专业部") return "实训楼";
    return "实训中心";
  };
  const WAREHOUSES = (() => {
    const base = [["崇德楼 109 总仓", ""], ["实训中心 E1 耗材仓", "智能制造专业部"], ["实训中心 E2 刀具库", "智能制造专业部"], ["实训中心 E3 焊材库", "智能制造专业部"], ["模具实训耗材间", "智能制造专业部"], ["电子信息部 F302 仓库", "电子信息专业部"], ["实训楼 T1 元器件库", "电子信息专业部"], ["网络耗材间", "电子信息专业部"], ["无人机备件库", "电子信息专业部"], ["实训中心 G103（汽修）仓", "交通旅游专业部"], ["新能源实训耗材间", "交通旅游专业部"], ["钣喷材料库", "交通旅游专业部"], ["烹饪专业仓库 105", "交通旅游专业部"], ["面点原料冷库", "交通旅游专业部"], ["酒店客房布草间", "交通旅游专业部"], ["电商摄影器材间", "商务管理专业部"], ["物流实训仓", "商务管理专业部"], ["会计实训耗材柜", "商务管理专业部"], ["直播间道具库", "商务管理专业部"], ["美术耗材间", "艺术教育专业部"], ["幼保实训用品库", "艺术教育专业部"], ["服装面料库", "艺术教育专业部"], ["建装材料间", "艺术教育专业部"], ["竞赛训练耗材保管室", ""], ["办公用品库", ""], ["教材周转库", ""], ["劳保用品库", ""]];
    return base.slice(0, SCHOOL.warehouses).map(([name, dept], i) => {
      const rng = makeRng(500 + i);
      const type = whTypeOf(name, dept);
      const building = whBldOf(name, dept);
      const rmMatch = name.match(/[A-Z]?\d{2,3}/);
      const room = rmMatch ? rmMatch[0] : `${["A", "C", "E", "G", "T"][i % 5]}${101 + i}`;
      const risk = type === "刀具危化专库" ? "高" : (type === "专业部分仓" || type === "校级总仓") ? "中" : "低";
      return {
        id: "CK" + pad(i + 1), name, type, dept, building, room,
        location: `${building} ${room}`, area: type === "校级总仓" ? 180 : rng.pick([35, 48, 60, 85, 110]),
        risk, keeper: maskName(genName(rng)), phone: `138${rng.int(1000, 9999)}${rng.int(1000, 9999)}`,
        status: i === 23 ? "盘点中" : "正常", note: type === "刀具危化专库" ? "双人双锁，需登记审批领用" : "实行扫码出入库与月度盘点"
      };
    });
  })();
  const whById = id => WAREHOUSES.find(w => w.id === id);
  const whByNameOrId = v => {
    const s = String(v || "").trim();
    return WAREHOUSES.find(w => w.id === s || w.name === s || w.name.includes(s));
  };
  const scopedWarehouses = () => WAREHOUSES.filter(w => PC.scope.level === "school" || !w.dept || PC.scopeFilter([w]).length);

  const MAT = {
    "智能制造专业部": [["45# 圆钢", "Φ40×100mm", "根"], ["铝棒 6061", "Φ50×120mm", "根"], ["硬质合金车刀片", "CNMG120408", "片"], ["立铣刀", "Φ10 四刃", "支"], ["焊条", "J422 Φ3.2", "公斤"], ["切削液", "乳化型 18L", "桶"]],
    "电子信息专业部": [["焊锡丝", "0.8mm 500g", "卷"], ["电阻元件包", "1/4W 30 种", "包"], ["杜邦线", "20cm 40P", "排"], ["超五类网线", "305m", "箱"], ["水晶头", "RJ45 超五类", "盒"], ["螺旋桨", "1045 正反桨", "对"]],
    "交通旅游专业部": [["机油", "5W-30 4L", "桶"], ["机油滤清器", "通用型", "个"], ["刹车片", "前轮", "套"], ["高筋面粉", "25kg", "袋"], ["食用油", "20L", "桶"], ["一次性手套", "PE 100只", "盒"]],
    "商务管理专业部": [["快递纸箱", "3 号", "个"], ["封箱胶带", "4.5cm", "卷"], ["记账凭证", "通用", "本"], ["补光灯管", "LED 45W", "支"], ["条码标签纸", "60×40mm", "卷"]],
    "艺术教育专业部": [["水彩颜料", "24 色", "盒"], ["超轻黏土", "24 色", "套"], ["纯棉白坯布", "1.5m 幅宽", "米"], ["缝纫线", "402 白", "个"], ["石膏板", "9.5mm", "张"]],
    "": [["A4 复印纸", "70g 500张", "包"], ["劳保手套", "棉纱", "双"], ["护目镜", "防冲击", "副"], ["中性笔", "0.5mm", "盒"]]
  };
  const STOCK_FLOWS = [];
  const STOCK = (() => {
    const rng = makeRng(2727); const out = []; let seq = 1;
    WAREHOUSES.forEach(w => {
      const list = MAT[w.dept] || MAT[""]; const n = rng.int(2, 4);
      for (let i = 0; i < n; i++) {
        const [name, spec, unit] = list[(i + rng.int(0, list.length)) % list.length];
        const safe = rng.int(10, 60);
        const stock = rng.chance(.18) ? rng.int(0, safe - 1) : rng.int(safe, safe * 6);
        const outQty = rng.int(2, Math.max(4, Math.min(20, safe)));
        const price = +(rng.int(5, 3000) / 10).toFixed(1);
        const id = `WL${String(rng.int(100000, 999999))}`;
        const tOut = fmtDate(daysAgo(rng.int(1, 20), 10, 0), true);
        const tIn = fmtDate(daysAgo(rng.int(21, 60), 9, 0), true);
        const taker = maskName(genName(rng));
        const item = {
          id, name, spec, unit, wid: w.id, warehouse: w.name, dept: w.dept, stock, safe, out: rng.int(0, safe * 2), price,
          flows: [
            { time: tOut, text: `出库 ${outQty} ${unit}，领用人 ${taker}（实训课领用）` },
            { time: tIn, text: `采购入库 ${safe * 3} ${unit}`, tone: "ok" }
          ]
        };
        out.push(item);
        if (seq <= 48) {
          STOCK_FLOWS.push({ id: `LS2026${String(1000 + seq++).slice(-4)}`, time: tOut, type: "实训领用出库", wid: w.id, warehouse: w.name, dept: w.dept, itemId: id, itemName: name, spec, unit, qty: -outQty, before: stock + outQty, after: stock, who: `${taker}（实训课领用）`, operator: w.keeper, note: "实训教学正常领用" });
          STOCK_FLOWS.push({ id: `LS2026${String(1000 + seq++).slice(-4)}`, time: tIn, type: "采购入库", wid: w.id, warehouse: w.name, dept: w.dept, itemId: id, itemName: name, spec, unit, qty: safe * 3, before: Math.max(0, stock + outQty - safe * 3), after: stock + outQty, who: "定点协议供应商", operator: w.keeper, note: "学期初集中采购验收入库" });
        }
      }
    });
    STOCK_FLOWS.sort((a, b) => b.time.localeCompare(a.time));
    return out;
  })();
  const low = r => r.stock < r.safe;
  const whItems = wid => STOCK.filter(s => s.wid === wid);
  const whValue = wid => whItems(wid).reduce((s, r) => s + r.stock * r.price, 0);

  function pushFlow({ type, item, qty, before, after, who, note }) {
    const rec = {
      id: STORE.seq("LS"), time: nowStr(), type,
      wid: item.wid, warehouse: item.warehouse, dept: item.dept,
      itemId: item.id, itemName: item.name, spec: item.spec, unit: item.unit,
      qty, before, after, who: who || ME, operator: ME, note: note || ""
    };
    STOCK_FLOWS.unshift(rec);
    item.flows.unshift({
      time: rec.time,
      text: `${type} ${Math.abs(qty)} ${item.unit}（${before} → ${after}），${esc(who || ME)}${note ? " · " + esc(note) : ""}`,
      tone: qty > 0 ? "ok" : (type.includes("盘亏") ? "danger" : "")
    });
    return rec;
  }

  const TRANSFERS = (() => {
    const w0 = WAREHOUSES[0], w1 = WAREHOUSES[1], w5 = WAREHOUSES[5], w9 = WAREHOUSES[9];
    const s0 = whItems(w0.id)[0] || STOCK[0];
    const s1 = whItems(w1.id)[0] || STOCK[1];
    const s5 = whItems(w5.id)[0] || STOCK[2];
    return [
      { id: "DB2026112801", time: fmtDate(daysAgo(6, 14, 20), true), fromWid: w0.id, fromName: w0.name, toWid: w1.id, toName: w1.name, dept: w1.dept, itemId: s0.id, itemName: s0.name, spec: s0.spec, unit: s0.unit, qty: 20, applicant: "吴*强（智能制造）", status: "已完成", note: "技能竞赛集训补库" },
      { id: "DB2026113002", time: fmtDate(daysAgo(4, 10, 15), true), fromWid: w1.id, fromName: w1.name, toWid: WAREHOUSES[2].id, toName: WAREHOUSES[2].name, dept: w1.dept, itemId: s1.id, itemName: s1.name, spec: s1.spec, unit: s1.unit, qty: 10, applicant: "李*华（实训员）", status: "已完成", note: "车削实训周临时调剂" },
      { id: "DB2026120203", time: fmtDate(daysAgo(2, 16, 40), true), fromWid: w0.id, fromName: w0.name, toWid: w5.id, toName: w5.name, dept: w5.dept, itemId: s0.id, itemName: s0.name, spec: s0.spec, unit: s0.unit, qty: 15, applicant: "周*敏（电子信息）", status: "已完成", note: "月度劳保补发" },
      { id: "DB2026120404", time: fmtDate(daysAgo(1, 9, 30), true), fromWid: w5.id, fromName: w5.name, toWid: w9.id, toName: w9.name, dept: w9.dept, itemId: s5.id, itemName: s5.name, spec: s5.spec, unit: s5.unit, qty: 8, applicant: "黄*强（汽修实训）", status: "已完成", note: "新能源电路实训借调" }
    ];
  })();

  const AUDITS = (() => {
    const mk = (id, dAgo, w, diffList) => {
      const items = whItems(w.id);
      const details = items.map((it, idx) => {
        const diff = diffList[idx] || 0;
        return { itemId: it.id, itemName: it.name, spec: it.spec, unit: it.unit, book: it.stock, actual: Math.max(0, it.stock + diff), diff };
      });
      const diffItems = details.filter(x => x.diff !== 0).length;
      const plus = details.filter(x => x.diff > 0).reduce((s, x) => s + x.diff, 0);
      const minus = details.filter(x => x.diff < 0).reduce((s, x) => s + Math.abs(x.diff), 0);
      return {
        id, date: fmtDate(daysAgo(dAgo)), wid: w.id, warehouse: w.name, dept: w.dept, checker: w.keeper,
        totalItems: details.length, diffItems,
        diffSummary: diffItems ? `盘盈 +${plus} / 盘亏 -${minus}` : "账实相符",
        status: "已完成", details
      };
    };
    return [
      mk("PD2026113001", 5, WAREHOUSES[0], [0, 2, -1, 0]),
      mk("PD2026120102", 4, WAREHOUSES[1], [0, 0, 0, 0]),
      mk("PD2026120203", 3, WAREHOUSES[2], [-2, 0, 1, 0]),
      mk("PD2026120304", 2, WAREHOUSES[5], [0, 0, 0, 0])
    ];
  })();

  function openWarehouseImport(onDone) {
    const cols = [
      { key: "id", label: "仓库编号", note: "如 CK28，留空自动生成", example: "CK28", width: 95 },
      { key: "name", label: "仓库名称", required: true, note: "库房全称（不可重复）", example: "智能制造五轴精加工专库", width: 170 },
      { key: "type", label: "库房类型", required: true, note: WH_TYPES.join(" / "), example: "刀具危化专库", width: 120 },
      { key: "dept", label: "所属专业部", note: "校级公用仓可留空或填「全校公用」", example: "智能制造专业部", width: 140 },
      { key: "building", label: "楼宇", required: true, note: "如 实训中心 / 实训楼 / 尚技楼 / 崇德楼 / 明德楼", example: "实训中心", width: 100 },
      { key: "room", label: "房间号", required: true, note: "如 E408", example: "E408", width: 90 },
      { key: "area", label: "库容面积(㎡)", note: "正整数，默认 50", example: "75", width: 105 },
      { key: "risk", label: "安全等级", note: "高 / 中 / 低，默认 中", example: "高", width: 85 },
      { key: "keeper", label: "仓管员", required: true, note: "负责人姓名", example: "陈*强", width: 95 },
      { key: "phone", label: "联系电话", note: "11 位手机号", example: "13800138901", width: 120 },
      { key: "status", label: "状态", note: "正常 / 盘点中 / 停用，默认 正常", example: "正常", width: 85 }
    ];
    const defDept = PC.scope && PC.scope.level === "dept" ? PC.scope.dept : "智能制造专业部";
    UI.excelImport({
      title: "Excel 批量导入仓库档案",
      fileName: "实训仓库档案导入模板",
      scopeSubject: "实训仓库档案",
      desc: "批量新建实训总仓、专业部分仓、刀具危化专库或耗材间，导入后自动同步至「耗材库存」左侧库房树。",
      columns: cols,
      templateSamples: [
        { id: "CK28", name: "智能制造五轴刀具专库", type: "刀具危化专库", dept: defDept, building: "实训中心", room: "E408", area: "75", risk: "高", keeper: "陈*强", phone: "13800138901", status: "正常" },
        { id: "CK29", name: "新能源电池检测备件仓", type: "专业部分仓", dept: defDept, building: "尚技楼", room: "G212", area: "60", risk: "中", keeper: "黄*强", phone: "13800138902", status: "正常" }
      ],
      demoRows: () => [
        { id: "CK28", name: "智能制造五轴刀具专库", type: "刀具危化专库", dept: defDept, building: "实训中心", room: "E408", area: "75", risk: "高", keeper: "陈*强", phone: "13800138901", status: "正常" },
        { id: "CK29", name: "新能源电池检测备件仓", type: "专业部分仓", dept: defDept, building: "尚技楼", room: "G212", area: "60", risk: "中", keeper: "黄*强", phone: "13800138902", status: "正常" },
        { id: "CK30", name: "技能竞赛应急周转库", type: "周转库", dept: PC.scope.level === "dept" ? defDept : "全校公用", building: "实训中心", room: "E115", area: "45", risk: "低", keeper: "叶*峰", phone: "13800138903", status: "正常" }
      ],
      validate: (r, { seen }) => {
        const errs = [];
        const dept = r.dept === "全校公用" ? "" : (r.dept || "");
        if (dept && !deptOpts.includes(dept)) errs.push(`专业部「${dept}」不在字典内`);
        const pe = deptPermErr(dept || (PC.scope.level === "dept" ? "全校公用" : ""));
        if (pe) errs.push(pe);
        if (!WH_TYPES.includes(r.type)) errs.push(`库房类型须为：${WH_TYPES.join("/")}`);
        if (r.id && whById(r.id)) errs.push(`仓库编号 ${r.id} 已存在`);
        if (WAREHOUSES.some(w => w.name === r.name) || seen.has("N:" + r.name)) errs.push(`仓库名称「${r.name}」重复`);
        seen.add("N:" + r.name);
        if (r.risk && !["高", "中", "低"].includes(r.risk)) errs.push("安全等级须为 高/中/低");
        if (r.status && !WH_STATUS.includes(r.status)) errs.push("状态须为 正常/盘点中/停用");
        return errs;
      },
      onCommit: rows => {
        rows.forEach(r => {
          const dept = r.dept === "全校公用" ? "" : (r.dept || "");
          const id = r.id || ("CK" + pad(WAREHOUSES.length + 1));
          WAREHOUSES.unshift({
            id, name: r.name, type: r.type, dept,
            building: r.building, room: r.room, location: `${r.building} ${r.room}`,
            area: Math.max(10, parseInt(r.area, 10) || 50),
            risk: r.risk || "中", keeper: r.keeper, phone: r.phone || "—",
            status: r.status || "正常", note: "Excel 批量导入建档"
          });
        });
        STORE.log(ME, "Excel 批量导入仓库档案", `新增 ${rows.length} 个仓库`);
        STORE.emit("lab:wh:update", {});
        onDone && onDone();
        return `已成功导入 ${rows.length} 个仓库档案，已同步至耗材库存`;
      }
    });
  }

  function openStockImport(onDone) {
    const whPool = scopedWarehouses().filter(w => w.status !== "停用");
    const defWh = whPool[0] || WAREHOUSES[0];
    const cols = [
      { key: "name", label: "物料名称", required: true, note: "耗材/工具名称", example: "硬质合金钻头", width: 150 },
      { key: "spec", label: "规格型号", required: true, note: "尺寸、牌号或包装规格", example: "Φ8×100mm", width: 130 },
      { key: "unit", label: "单位", required: true, note: "个 / 支 / 根 / 桶 / 盒 / 包", example: "支", width: 70 },
      { key: "warehouse", label: "所属库房", required: true, note: "填写仓库编号（如 CK02）或库房名称", example: defWh.name, width: 165 },
      { key: "stock", label: "期初库存", required: true, note: "非负整数", example: "80", width: 90 },
      { key: "safe", label: "安全库存", required: true, note: "低库存预警阈值（正整数）", example: "20", width: 90 },
      { key: "price", label: "参考单价(元)", note: "正数，默认 0", example: "18.5", width: 100 }
    ];
    UI.excelImport({
      title: "Excel 批量导入耗材物料",
      fileName: "实训耗材物料导入模板",
      scopeSubject: "实训耗材物料",
      desc: "批量建档耗材物料并写入对应库房期初库存，自动生成「期初建档入库」流水记录。",
      columns: cols,
      templateSamples: [
        { name: "硬质合金钻头", spec: "Φ8×100mm", unit: "支", warehouse: defWh.name, stock: "80", safe: "20", price: "18.5" },
        { name: "防静电手环", spec: "有绳可调", unit: "条", warehouse: defWh.name, stock: "50", safe: "15", price: "9.0" }
      ],
      demoRows: () => [
        { name: "硬质合金钻头", spec: "Φ8×100mm", unit: "支", warehouse: defWh.name, stock: "80", safe: "20", price: "18.5" },
        { name: "防静电手环", spec: "有绳可调", unit: "条", warehouse: defWh.name, stock: "50", safe: "15", price: "9.0" },
        { name: "精密游标卡尺", spec: "0-150mm 0.02", unit: "把", warehouse: defWh.name, stock: "12", safe: "15", price: "68.0" }
      ],
      validate: r => {
        const errs = [];
        const w = whByNameOrId(r.warehouse);
        if (!w) errs.push(`未找到库房「${r.warehouse}」`);
        else {
          if (w.status === "停用") errs.push(`库房「${w.name}」已停用`);
          const pe = deptPermErr(w.dept);
          if (pe) errs.push(pe);
        }
        if (isNaN(+r.stock) || +r.stock < 0) errs.push("期初库存须为非负数字");
        if (isNaN(+r.safe) || +r.safe < 0) errs.push("安全库存须为非负数字");
        if (r.price && (isNaN(+r.price) || +r.price < 0)) errs.push("参考单价须为非负数字");
        return errs;
      },
      onCommit: rows => {
        rows.forEach(r => {
          const w = whByNameOrId(r.warehouse);
          const qty = Math.round(+r.stock);
          const item = {
            id: STORE.seq("WL20"), name: r.name, spec: r.spec, unit: r.unit,
            wid: w.id, warehouse: w.name, dept: w.dept,
            stock: qty, safe: Math.round(+r.safe), out: 0, price: +(+(r.price || 0)).toFixed(1),
            flows: []
          };
          STOCK.unshift(item);
          pushFlow({ type: "Excel批量入库", item, qty, before: 0, after: qty, who: "Excel 期初建档", note: "批量导入新物料" });
        });
        STORE.log(ME, "Excel 批量导入耗材物料", `新增 ${rows.length} 种物料`);
        STORE.emit("lab:wh:update", {});
        onDone && onDone();
        return `已成功导入 ${rows.length} 种耗材物料并同步流水台账`;
      }
    });
  }

  function openStockMoveImport(onDone) {
    const scopedList = STOCK.filter(r => PC.scope.level === "school" || !r.dept || PC.scopeFilter([r]).length);
    const s1 = scopedList.find(x => x.stock >= 10) || scopedList[0] || STOCK[0];
    const s2 = scopedList.find(x => x !== s1 && x.stock >= 5) || s1;
    const cols = [
      { key: "itemKey", label: "物料编码或名称", required: true, note: "填写物料编码（如 WLxxxxxx）或物料名称", example: s1.id, width: 150 },
      { key: "warehouse", label: "所属库房", note: "同名物料跨库房时必填，按编码可留空", example: s1.warehouse, width: 165 },
      { key: "dir", label: "业务类型", required: true, note: "入库 / 出库", example: "入库", width: 90 },
      { key: "qty", label: "数量", required: true, note: "正整数；出库不可超过当前库存", example: "20", width: 80 },
      { key: "who", label: "领用人或供应商", required: true, note: "出库填领用人/班级，入库填供应商/采购单号", example: "河源精工耗材供应商 · CG202612", width: 175 },
      { key: "note", label: "用途备注", note: "选填", example: "第 14 周数控实训补库", width: 150 }
    ];
    const findItem = r => {
      const k = String(r.itemKey || "").trim();
      const w = r.warehouse ? whByNameOrId(r.warehouse) : null;
      return STOCK.find(x => x.id === k) || STOCK.find(x => x.name === k && (!w || x.wid === w.id));
    };
    UI.excelImport({
      title: "Excel 批量导入出入库单",
      fileName: "实训耗材批量出入库模板",
      scopeSubject: "耗材批量出入库",
      desc: "支持一次上传多条采购入库与实训领用出库记录；系统自动防负库存拦截并同步生成仓库总流水。",
      columns: cols,
      templateSamples: [
        { itemKey: s1.id, warehouse: s1.warehouse, dir: "入库", qty: "30", who: "定点协议供应商 · CG20261205", note: "期末实训集中补库" },
        { itemKey: s2.id, warehouse: s2.warehouse, dir: "出库", qty: "5", who: "24数控1班 · 实训领用", note: "第 14 周实训课领用" }
      ],
      demoRows: () => [
        { itemKey: s1.id, warehouse: s1.warehouse, dir: "入库", qty: "30", who: "定点协议供应商 · CG20261205", note: "期末实训集中补库" },
        { itemKey: s2.id, warehouse: s2.warehouse, dir: "出库", qty: String(Math.min(5, Math.max(1, s2.stock))), who: "24数控1班 · 实训领用", note: "第 14 周实训课领用" }
      ],
      validate: r => {
        const errs = [];
        const it = findItem(r);
        if (!it) { errs.push(`未匹配到物料「${r.itemKey}」`); return errs; }
        const w = whById(it.wid);
        if (w && w.status === "停用") errs.push(`库房「${w.name}」已停用`);
        const pe = deptPermErr(it.dept);
        if (pe) errs.push(pe);
        if (!["入库", "出库"].includes(r.dir)) errs.push("业务类型须为「入库」或「出库」");
        const q = +r.qty;
        if (isNaN(q) || q <= 0) errs.push("数量须大于 0");
        else if (r.dir === "出库" && q > it.stock) errs.push(`库存不足（当前仅剩 ${it.stock} ${it.unit}）`);
        return errs;
      },
      onCommit: rows => {
        rows.forEach(r => {
          const it = findItem(r); if (!it) return;
          const q = Math.round(+r.qty);
          const before = it.stock;
          if (r.dir === "出库") {
            it.stock = Math.max(0, it.stock - q);
            it.out += q;
            pushFlow({ type: "Excel批量出库", item: it, qty: -q, before, after: it.stock, who: r.who, note: r.note });
          } else {
            it.stock += q;
            pushFlow({ type: "Excel批量入库", item: it, qty: q, before, after: it.stock, who: r.who, note: r.note });
          }
        });
        STORE.log(ME, "Excel 批量导入出入库单", `完成 ${rows.length} 条出入库记账`);
        STORE.emit("lab:wh:update", {});
        onDone && onDone();
        return `已完成 ${rows.length} 条批量出入库记账，库存与总流水已更新`;
      }
    });
  }

  // ---------- 仓库管理（全新独立模块：库房档案 CRUD / 库间调拨 / 库存盘点 / 出入库总流水） ----------
  PC.page("lab/warehouse", {
    render(el, ctx) {
      el.innerHTML = `${PC.header({
        title: "仓库管理", tags: UI.ext(),
        desc: "统筹管理全校实训总仓、专业部分仓、刀具危化专库与周转库；支持库房档案维护、库间调拨、定期盘点调账、总流水审计及 Excel 批量导入导出",
        actions: `<button class="btn" data-go-stock>${icon("box-3-line")}耗材库存</button><button class="btn" data-imp-wh>${icon("upload-2-line")}Excel 导入仓库</button><button class="btn" data-exp-wh>${icon("download-2-line")}导出仓库 Excel</button><button class="btn" data-new-tr>${icon("exchange-line")}新建库间调拨</button><button class="btn primary" data-new-wh>${icon("add-line")}新增仓库</button>`
      })}<div data-kpi></div><div class="card" data-tabs style="padding:0 16px 12px;"></div>`;

      const renderKpi = () => {
        const ws = scopedWarehouses();
        const wids = new Set(ws.map(w => w.id));
        const stList = STOCK.filter(s => wids.has(s.wid));
        const totalVal = stList.reduce((s, r) => s + r.stock * r.price, 0);
        el.querySelector("[data-kpi]").innerHTML = kpis([
          { label: "实训仓库总数", value: ws.length, unit: "个", icon: "store-2-line", foot: `正常启用 ${ws.filter(w => w.status === "正常").length} 个` },
          { label: "危化与高风险专库", value: ws.filter(w => w.risk === "高").length, unit: "个", icon: "shield-keyhole-line", tone: "warn", foot: "双人双锁重点管控" },
          { label: "在库物料与低库存", value: stList.length, unit: "种", icon: "box-3-line", foot: `低库存预警 ${stList.filter(low).length} 种` },
          { label: "库存总估值", value: (totalVal / 10000).toFixed(2), unit: "万元", icon: "funds-line", foot: `累计调拨 ${TRANSFERS.length} 单 · 盘点 ${AUDITS.length} 次` },
          { label: "盘点中 / 停用", value: ws.filter(w => w.status !== "正常").length, unit: "个", icon: "clipboard-line", tone: ws.some(w => w.status !== "正常") ? "warn" : "" }
        ], 5);
      };
      renderKpi();

      let wt, trt, aut, flt;
      const reloadAll = () => { renderKpi(); wt && wt.reload(); trt && trt.reload(); aut && aut.reload(); flt && flt.reload(); };

      const whExportCols = [
        { key: "id", label: "仓库编号", width: 90 },
        { key: "name", label: "仓库名称", width: 170 },
        { key: "type", label: "库房类型", width: 115 },
        { key: "dept", label: "所属专业部", width: 130, get: r => r.dept || "全校公用" },
        { key: "location", label: "楼宇位置", width: 130 },
        { key: "area", label: "库容面积(㎡)", width: 95 },
        { key: "risk", label: "安全等级", width: 80 },
        { key: "keeper", label: "仓管员", width: 90 },
        { key: "phone", label: "联系电话", width: 115 },
        { key: "items", label: "在库品种", width: 85, get: r => whItems(r.id).length },
        { key: "low", label: "低库存品种", width: 90, get: r => whItems(r.id).filter(low).length },
        { key: "val", label: "库存估值(元)", width: 105, get: r => whValue(r.id).toFixed(1) },
        { key: "status", label: "状态", width: 80 }
      ];

      function editWarehouse(w) {
        const keeperOpts = DATA.TEACHERS.map(t => ({ value: t.name, label: `${t.name} · ${t.org} · ${t.post}` }));
        if (w && !keeperOpts.some(o => o.value === w.keeper)) keeperOpts.unshift({ value: w.keeper, label: `${w.keeper}（现仓管员）` });
        const f = [
          { key: "id", label: "仓库编号", type: "input", required: true, value: w ? w.id : ("CK" + pad(WAREHOUSES.length + 1)), placeholder: "例：CK28" },
          { key: "name", label: "仓库名称", type: "input", required: true, value: w ? w.name : "", placeholder: "例：实训中心 E4 五轴刀具专库" },
          { key: "type", label: "库房类型", type: "select", required: true, options: WH_TYPES, value: w ? w.type : "专业部分仓" },
          { key: "dept", label: "所属专业部", type: "select", options: [{ value: "", label: "全校公用（实训中心/总务）" }, ...deptOpts.map(d => ({ value: d, label: d }))], value: w ? w.dept : (PC.scope.level === "dept" ? PC.scope.dept : "") },
          { key: "building", label: "所在楼宇", type: "select", required: true, options: ["实训中心", "实训楼", "尚技楼", "崇德楼", "明德楼"], value: w ? w.building : "实训中心" },
          { key: "room", label: "房间号", type: "input", required: true, value: w ? w.room : "", placeholder: "例：E408" },
          { key: "area", label: "库容面积（㎡）", type: "number", required: true, value: w ? w.area : 60 },
          { key: "risk", label: "安全管控等级", type: "radio", options: ["高", "中", "低"], value: w ? w.risk : "中" },
          { key: "keeper", label: "责任仓管员", type: "select", required: true, options: keeperOpts, value: w ? w.keeper : "", placeholder: "搜索教职工姓名" },
          { key: "phone", label: "联系电话", type: "input", value: w ? w.phone : "13800138000" },
          { key: "status", label: "仓库状态", type: "radio", options: WH_STATUS, value: w ? w.status : "正常" },
          { key: "note", label: "管理说明", type: "textarea", full: true, value: w ? w.note : "实行扫码出入库与月度盘点" }
        ];
        drawer({
          title: w ? `编辑仓库档案 · ${w.id}` : "新增实训仓库", width: 760, body: form(f),
          footer: [{ text: "取消" }, {
            text: "保存仓库", type: "primary", onClick: dd => {
              const v = readForm(dd.body, f); if (!v) return false;
              const pe = deptPermErr(v.dept || (PC.scope.level === "dept" ? "全校公用" : ""));
              if (pe) { toast(pe, "danger"); return false; }
              if (!w && whById(v.id)) { toast("仓库编号已存在", "warn"); return false; }
              const tgt = w || { id: v.id };
              Object.assign(tgt, {
                id: v.id, name: v.name, type: v.type, dept: v.dept,
                building: v.building, room: v.room, location: `${v.building} ${v.room}`,
                area: Math.max(5, +v.area || 50), risk: v.risk, keeper: v.keeper,
                phone: v.phone || "—", status: v.status, note: v.note || ""
              });
              if (!w) WAREHOUSES.unshift(tgt);
              else STOCK.filter(s => s.wid === tgt.id).forEach(s => { s.warehouse = tgt.name; s.dept = tgt.dept; });
              STORE.log(ME, w ? "编辑仓库档案" : "新增实训仓库", `${tgt.id} ${tgt.name}`);
              STORE.emit("lab:wh:update", { warehouse: tgt });
              toast("仓库档案已保存并同步耗材台账", "ok");
              reloadAll();
            }
          }]
        });
      }

      function openWarehouseDetail(w) {
        const items = whItems(w.id);
        const flows = STOCK_FLOWS.filter(f => f.wid === w.id).slice(0, 12);
        drawer({
          title: `${w.name}（${w.id}）`, width: 780,
          body: el2 => {
            el2.innerHTML = `<div class="row" style="gap:8px;margin-bottom:12px;">${tag(w.type, "brand")}${tag("安全等级 · " + w.risk, RISK_TONE[w.risk])}${tag(w.status, WH_STATUS_TONE[w.status])}</div>
              ${desc([
                ["所属专业部", esc(w.dept || "全校公用")],
                ["楼宇 / 房号", esc(w.location)],
                ["库容面积", `${w.area} ㎡`],
                ["责任仓管员", `${esc(w.keeper)}（${esc(w.phone)}）`],
                ["在库品种 / 低库存", `${items.length} 种 / <b style="color:${items.filter(low).length ? "var(--danger)" : "var(--ok)"}">${items.filter(low).length}</b> 种`],
                ["库存估值", `${fmt(Math.round(whValue(w.id)))} 元`],
                ["管理说明", esc(w.note || "—"), true]
              ])}
              <div class="mt12" data-t></div>`;
            UI.tabs(el2.querySelector("[data-t]"), [
              { key: "s", label: "在库物料明细", badge: items.length, render: bd => (bd.innerHTML = items.length ? `<table class="tbl"><thead><tr><th>编码</th><th>物料名称</th><th>规格</th><th>当前库存</th><th>安全库存</th><th>状态</th></tr></thead><tbody>${items.map(r => `<tr><td class="num">${r.id}</td><td><b>${esc(r.name)}</b></td><td class="muted">${esc(r.spec)}</td><td class="num"><b>${r.stock}</b> ${r.unit}</td><td class="num">${r.safe}</td><td>${low(r) ? tag("低库存", "danger") : tag("正常", "ok")}</td></tr>`).join("")}</tbody></table>` : UI.empty("该库房暂无在库物料")) },
              { key: "f", label: "近期出入库流水", badge: flows.length, render: bd => (bd.innerHTML = flows.length ? timeline(flows.map(f => ({ time: f.time, text: `${esc(f.type)} · ${esc(f.itemName)} ${f.qty > 0 ? "+" : ""}${f.qty}${f.unit}（${f.before}→${f.after}） · ${esc(f.who)}`, tone: f.qty > 0 ? "ok" : "" }))) : UI.empty("暂无流水记录")) }
            ]);
          },
          footer: [
            { text: "关闭" },
            { text: "发起盘点", onClick: () => openAuditModal(w) },
            { text: "编辑档案", onClick: () => editWarehouse(w) },
            { text: "查看耗材库存", type: "primary", onClick: () => PC.go("lab/stock", { wid: w.id }) }
          ]
        });
      }

      function openTransferModal(presetFromWid) {
        const ws = scopedWarehouses().filter(w => w.status === "正常");
        if (ws.length < 2) { toast("至少需要 2 个正常启用库房才可发起调拨", "warn"); return; }
        const fromInit = (presetFromWid && ws.find(w => w.id === presetFromWid)) || ws.find(w => whItems(w.id).some(x => x.stock > 0)) || ws[0];
        const toInit = ws.find(w => w.id !== fromInit.id) || ws[1];
        modal({
          title: "新建库间调拨单（总仓 ⇄ 分仓）", width: 680,
          body: m => {
            m.innerHTML = `<div class="form">
              <div class="fi"><label class="req">调出库房</label><select class="select" name="fromWid">${ws.map(w => `<option value="${w.id}" ${w.id === fromInit.id ? "selected" : ""}>${esc(w.id + " " + w.name)}</option>`).join("")}</select></div>
              <div class="fi"><label class="req">调入库房</label><select class="select" name="toWid">${ws.map(w => `<option value="${w.id}" ${w.id === toInit.id ? "selected" : ""}>${esc(w.id + " " + w.name)}</option>`).join("")}</select></div>
              <div class="fi full"><label class="req">调出物料（自动读取调出仓实时可用库存）</label><select class="select" name="itemId"></select></div>
              <div class="fi"><label class="req">调拨数量</label><input class="input" type="number" name="qty" min="1" value="10"><div class="hint" data-max></div></div>
              <div class="fi"><label class="req">申请/经办人</label><input class="input" name="applicant" value="${esc(ME)}"></div>
              <div class="fi full"><label>调拨用途说明</label><input class="input" name="note" placeholder="例：实训周集中补库 / 技能竞赛应急调剂"></div>
            </div>`;
            const fillItems = () => {
              const fid = m.querySelector("[name=fromWid]").value;
              const items = whItems(fid).filter(x => x.stock > 0);
              const sel = m.querySelector("[name=itemId]");
              sel.innerHTML = items.length
                ? items.map(x => `<option value="${x.id}">${esc(x.name)}（${esc(x.spec)}） · 可用 ${x.stock} ${x.unit}</option>`).join("")
                : `<option value="">该库房暂无可用库存物料</option>`;
              UI.syncCombo && UI.syncCombo(sel);
              updHint();
            };
            const updHint = () => {
              const it = STOCK.find(x => x.id === m.querySelector("[name=itemId]").value);
              m.querySelector("[data-max]").textContent = it ? `当前可用库存：${it.stock} ${it.unit}，安全库存：${it.safe} ${it.unit}` : "请更换有库存的调出库房";
            };
            fillItems();
            m.querySelector("[name=fromWid]").addEventListener("change", fillItems);
            m.querySelector("[name=itemId]").addEventListener("change", updHint);
          },
          footer: [{ text: "取消" }, {
            text: "确认调拨并双边记账", type: "primary", onClick: mm => {
              const fromWid = mm.body.querySelector("[name=fromWid]").value;
              const toWid = mm.body.querySelector("[name=toWid]").value;
              const itemId = mm.body.querySelector("[name=itemId]").value;
              const qty = Math.round(+mm.body.querySelector("[name=qty]").value);
              const applicant = mm.body.querySelector("[name=applicant]").value.trim();
              const note = mm.body.querySelector("[name=note]").value.trim();
              if (fromWid === toWid) { toast("调出库房与调入库房不能相同", "warn"); return false; }
              const src = STOCK.find(x => x.id === itemId);
              if (!src) { toast("请选择有效物料", "warn"); return false; }
              if (!qty || qty <= 0) { toast("调拨数量须大于 0", "warn"); return false; }
              if (qty > src.stock) { toast(`调出库房库存不足（可用 ${src.stock} ${src.unit}）`, "danger"); return false; }
              if (!applicant) { toast("请填写经办人", "warn"); return false; }
              const fw = whById(fromWid), tw = whById(toWid);
              const srcBefore = src.stock;
              src.stock -= qty; src.out += qty;
              pushFlow({ type: "库间调出", item: src, qty: -qty, before: srcBefore, after: src.stock, who: `调至 ${tw.name}（${applicant}）`, note });
              let dst = STOCK.find(x => x.wid === tw.id && x.name === src.name && x.spec === src.spec);
              if (!dst) {
                dst = { id: STORE.seq("WL20"), name: src.name, spec: src.spec, unit: src.unit, wid: tw.id, warehouse: tw.name, dept: tw.dept, stock: 0, safe: src.safe, out: 0, price: src.price, flows: [] };
                STOCK.unshift(dst);
              }
              const dstBefore = dst.stock;
              dst.stock += qty;
              pushFlow({ type: "库间调入", item: dst, qty, before: dstBefore, after: dst.stock, who: `来自 ${fw.name}（${applicant}）`, note });
              const tr = { id: STORE.seq("DB"), time: nowStr(), fromWid: fw.id, fromName: fw.name, toWid: tw.id, toName: tw.name, dept: tw.dept || fw.dept, itemId: src.id, itemName: src.name, spec: src.spec, unit: src.unit, qty, applicant, status: "已完成", note: note || "库间调剂" };
              TRANSFERS.unshift(tr);
              STORE.log(ME, "库间调拨", `${tr.id} ${fw.name} → ${tw.name} ${src.name} ${qty}${src.unit}`);
              STORE.emit("lab:wh:update", { transfer: tr });
              toast(`调拨完成（${tr.id}）：已从「${fw.name}」调拨 ${qty} ${src.unit} 至「${tw.name}」`, "ok");
              reloadAll();
            }
          }]
        });
      }

      function openAuditModal(presetWh) {
        const ws = scopedWarehouses().filter(w => w.status !== "停用");
        const initW = presetWh || ws[0];
        if (!initW) { toast("暂无可盘点库房", "warn"); return; }
        drawer({
          title: "发起库房库存盘点（实盘调账）", width: 820,
          body: bd => {
            bd.innerHTML = `<div class="form" style="margin-bottom:12px;">
              <div class="fi"><label class="req">盘点库房</label><select class="select" name="wid">${ws.map(w => `<option value="${w.id}" ${w.id === initW.id ? "selected" : ""}>${esc(w.id + " " + w.name)}</option>`).join("")}</select></div>
              <div class="fi"><label class="req">盘点责任人</label><input class="input" name="checker" value="${esc(initW.keeper)}"></div>
            </div>
            <div class="card"><div class="card-hd"><h3>实盘数量录入（修改实盘数将实时计算盘盈/盘亏）</h3><span class="muted" data-sum style="font-size:12px;"></span></div><div data-audit-list style="max-height:420px;overflow:auto;"></div></div>`;
            const drawItems = () => {
              const wid = bd.querySelector("[name=wid]").value;
              const w = whById(wid);
              if (w) bd.querySelector("[name=checker]").value = w.keeper;
              const items = whItems(wid);
              const box = bd.querySelector("[data-audit-list]");
              if (!items.length) { box.innerHTML = UI.empty("该库房暂无在库物料"); bd.querySelector("[data-sum]").textContent = ""; return; }
              box.innerHTML = `<table class="tbl"><thead><tr><th>编码</th><th>物料名称</th><th>规格</th><th>账面库存</th><th>实盘数量</th><th>盈亏差额</th></tr></thead><tbody>${items.map(it => `<tr data-item="${it.id}"><td class="num">${it.id}</td><td><b>${esc(it.name)}</b></td><td class="muted">${esc(it.spec)}</td><td class="num">${it.stock} ${it.unit}</td><td><input class="input" type="number" min="0" data-act="${it.id}" data-book="${it.stock}" value="${it.stock}" style="width:96px;"></td><td data-diff="${it.id}">${tag("相符", "ok")}</td></tr>`).join("")}</tbody></table>`;
              const recalc = () => {
                let dCnt = 0, plus = 0, minus = 0;
                box.querySelectorAll("[data-act]").forEach(inp => {
                  const diff = Math.round(+inp.value) - (+inp.dataset.book);
                  const cell = box.querySelector(`[data-diff="${inp.dataset.act}"]`);
                  if (diff > 0) { dCnt++; plus += diff; cell.innerHTML = tag(`盘盈 +${diff}`, "brand"); }
                  else if (diff < 0) { dCnt++; minus += Math.abs(diff); cell.innerHTML = tag(`盘亏 ${diff}`, "danger"); }
                  else cell.innerHTML = tag("相符", "ok");
                });
                bd.querySelector("[data-sum]").textContent = dCnt ? `共 ${items.length} 种，差异 ${dCnt} 种（盘盈 +${plus} / 盘亏 -${minus}）` : `共 ${items.length} 种，全部账实相符`;
              };
              recalc();
              box.addEventListener("input", recalc);
            };
            drawItems();
            bd.querySelector("[name=wid]").addEventListener("change", drawItems);
          },
          footer: [{ text: "取消" }, {
            text: "提交盘点并自动调账", type: "primary", onClick: dd => {
              const wid = dd.body.querySelector("[name=wid]").value;
              const checker = dd.body.querySelector("[name=checker]").value.trim() || ME;
              const w = whById(wid);
              const items = whItems(wid);
              if (!items.length) { toast("该库房无在库物料", "warn"); return false; }
              const details = [];
              let plus = 0, minus = 0;
              items.forEach(it => {
                const inp = dd.body.querySelector(`[data-act="${it.id}"]`);
                const actual = Math.max(0, Math.round(+(inp ? inp.value : it.stock)));
                const book = it.stock;
                const diff = actual - book;
                details.push({ itemId: it.id, itemName: it.name, spec: it.spec, unit: it.unit, book, actual, diff });
                if (diff !== 0) {
                  it.stock = actual;
                  if (diff > 0) { plus += diff; pushFlow({ type: "盘盈入库", item: it, qty: diff, before: book, after: actual, who: `盘点人 ${checker}`, note: "库存盘点自动调账" }); }
                  else { minus += Math.abs(diff); pushFlow({ type: "盘亏出库", item: it, qty: diff, before: book, after: actual, who: `盘点人 ${checker}`, note: "库存盘点自动调账" }); }
                }
              });
              const diffItems = details.filter(x => x.diff !== 0).length;
              const au = {
                id: STORE.seq("PD"), date: fmtDate(DATA.TODAY), wid: w.id, warehouse: w.name, dept: w.dept, checker,
                totalItems: details.length, diffItems,
                diffSummary: diffItems ? `盘盈 +${plus} / 盘亏 -${minus}` : "账实相符",
                status: "已完成", details
              };
              AUDITS.unshift(au);
              if (w.status === "盘点中") w.status = "正常";
              STORE.log(ME, "库存盘点调账", `${au.id} ${w.name}（${au.diffSummary}）`);
              STORE.emit("lab:wh:update", { audit: au });
              toast(`盘点单 ${au.id} 已归档（${au.diffSummary}），账面库存已同步校准`, "ok");
              reloadAll();
            }
          }]
        });
      }

      const tabs = UI.tabs(el.querySelector("[data-tabs]"), [
        {
          key: "list", label: "库房档案", render: bd => {
            wt = table(bd, {
              rowKey: "id", dataFn: scopedWarehouses, selectable: true,
              filters: [
                { key: "q", placeholder: "编号 / 仓库名称 / 仓管员 / 位置", match: (r, v) => (r.id + r.name + r.keeper + r.location).includes(v), width: 200 },
                { key: "type", label: "库房类型", type: "select", options: WH_TYPES, width: 120 },
                { key: "dept", label: "专业部", type: "select", options: ["全校公用", ...deptOpts], match: (r, v) => (r.dept || "全校公用") === v, width: 140 },
                { key: "status", label: "状态", type: "select", options: WH_STATUS, width: 95 }
              ],
              batchActions: [
                { text: "导出勾选 Excel", icon: "file-excel-2-line", onClick: (rows, api) => { exportXls("实训仓库档案（已勾选）", whExportCols, rows); api.clearSelection(); } },
                { text: "设为盘点中", icon: "clipboard-line", onClick: (rows, api) => { rows.forEach(r => (r.status = "盘点中")); STORE.log(ME, "批量设库房盘点中", rows.map(r => r.id).join("、")); STORE.emit("lab:wh:update", {}); toast(`已将 ${rows.length} 个库房设为盘点中`, "warn"); api.clearSelection(); reloadAll(); } },
                { text: "停用库房", icon: "forbid-line", onClick: (rows, api) => { rows.forEach(r => (r.status = "停用")); STORE.log(ME, "批量停用库房", rows.map(r => r.id).join("、")); STORE.emit("lab:wh:update", {}); toast(`已停用 ${rows.length} 个库房，停用期间不可出入库`, "warn"); api.clearSelection(); reloadAll(); } },
                { text: "恢复启用", icon: "checkbox-circle-line", onClick: (rows, api) => { rows.forEach(r => (r.status = "正常")); STORE.log(ME, "批量恢复库房", rows.length + " 个"); STORE.emit("lab:wh:update", {}); toast("已恢复正常启用", "ok"); api.clearSelection(); reloadAll(); } }
              ],
              columns: [
                { title: "编号", render: r => `<b class="num">${r.id}</b>` },
                { title: "仓库名称", render: r => `<b>${esc(r.name)}</b>` },
                { title: "类型", render: r => tag(r.type, r.type === "刀具危化专库" ? "danger" : r.type === "校级总仓" ? "brand" : "") },
                { title: "归属专业部", render: r => esc(r.dept ? r.dept.replace("专业部", "") : "全校公用") },
                { title: "位置 / 面积", render: r => `${esc(r.location)} <span class="muted">(${r.area}㎡)</span>` },
                { title: "安全", align: "center", render: r => tag(r.risk, RISK_TONE[r.risk]) },
                { title: "仓管员", key: "keeper" },
                { title: "物料 / 低库存", align: "center", render: r => { const it = whItems(r.id); const lw = it.filter(low).length; return `<span class="num">${it.length}</span>${lw ? ` / <b style="color:var(--danger)">${lw}</b>` : ""}`; } },
                { title: "状态", render: r => tag(r.status, WH_STATUS_TONE[r.status]) },
                { title: "操作", cls: "c-ops", render: () => ops([{ op: "stock", text: "库存" }, { op: "audit", text: "盘点" }, { op: "edit", text: "编辑" }]) }
              ],
              onRowClick: openWarehouseDetail,
              onOp: (op, r) => op === "stock" ? PC.go("lab/stock", { wid: r.id }) : op === "audit" ? openAuditModal(r) : editWarehouse(r)
            });
          }
        },
        {
          key: "transfer", label: "库间调拨", render: bd => {
            trt = table(bd, {
              rowKey: "id", dataFn: () => TRANSFERS.filter(r => PC.scope.level === "school" || !r.dept || PC.scopeFilter([r]).length),
              toolbar: `<button class="btn" data-exp-tr>${icon("download-2-line")}导出调拨单 Excel</button><button class="btn primary" data-add-tr>${icon("exchange-line")}新建库间调拨</button>`,
              filters: [{ key: "q", placeholder: "单号 / 物料 / 库房 / 经办人", match: (r, v) => (r.id + r.itemName + r.fromName + r.toName + r.applicant).includes(v), width: 220 }],
              columns: [
                { title: "调拨单号", render: r => `<span class="num">${r.id}</span>` },
                { title: "调拨时间", render: r => `<span class="num">${r.time.slice(5)}</span>` },
                { title: "调出库房", key: "fromName" },
                { title: "调入库房", render: r => `<b>${esc(r.toName)}</b>` },
                { title: "物料与规格", render: r => `<b>${esc(r.itemName)}</b> <span class="muted">${esc(r.spec)}</span>` },
                { title: "调拨数量", align: "center", render: r => `<b class="num">${r.qty}</b> <span class="muted">${r.unit}</span>` },
                { title: "经办人", key: "applicant" },
                { title: "说明", render: r => `<span class="muted">${esc(r.note)}</span>` },
                { title: "状态", render: r => tag(r.status, "ok") }
              ]
            });
            UI.on(bd, "click", "[data-add-tr]", () => openTransferModal());
            UI.on(bd, "click", "[data-exp-tr]", () => exportXls("实训仓库库间调拨台账", [
              { key: "id", label: "调拨单号", width: 120 }, { key: "time", label: "调拨时间", width: 135 },
              { key: "fromName", label: "调出库房", width: 165 }, { key: "toName", label: "调入库房", width: 165 },
              { key: "itemName", label: "物料名称", width: 130 }, { key: "spec", label: "规格", width: 120 },
              { key: "qty", label: "调拨数量", width: 85 }, { key: "unit", label: "单位", width: 65 },
              { key: "applicant", label: "经办人", width: 125 }, { key: "note", label: "用途说明", width: 160 }, { key: "status", label: "状态", width: 80 }
            ], TRANSFERS));
          }
        },
        {
          key: "audit", label: "库存盘点", render: bd => {
            aut = table(bd, {
              rowKey: "id", dataFn: () => AUDITS.filter(r => PC.scope.level === "school" || !r.dept || PC.scopeFilter([r]).length),
              toolbar: `<button class="btn" data-exp-au>${icon("download-2-line")}导出盘点记录 Excel</button><button class="btn primary" data-add-au>${icon("clipboard-line")}发起库房盘点</button>`,
              filters: [{ key: "q", placeholder: "盘点单号 / 库房 / 盘点人", match: (r, v) => (r.id + r.warehouse + r.checker).includes(v), width: 200 }],
              columns: [
                { title: "盘点单号", render: r => `<span class="num">${r.id}</span>` },
                { title: "盘点日期", render: r => `<span class="num">${r.date}</span>` },
                { title: "盘点库房", render: r => `<b>${esc(r.warehouse)}</b>` },
                { title: "归属专业部", render: r => esc(r.dept ? r.dept.replace("专业部", "") : "全校公用") },
                { title: "盘点人", key: "checker" },
                { title: "盘点品种", align: "center", render: r => `<span class="num">${r.totalItems}</span>` },
                { title: "差异品种", align: "center", render: r => `<b class="num" style="color:${r.diffItems ? "var(--danger)" : "var(--ok)"}">${r.diffItems}</b>` },
                { title: "盈亏汇总", render: r => tag(r.diffSummary, r.diffItems ? "warn" : "ok") },
                { title: "操作", cls: "c-ops", render: () => ops([{ op: "v", text: "明细" }]) }
              ],
              onRowClick: openAuditDetail, onOp: (o, r) => openAuditDetail(r)
            });
            function openAuditDetail(r) {
              drawer({
                title: `盘点明细 · ${r.id}（${r.warehouse}）`, width: 720,
                body: `${desc([["盘点单号", r.id], ["盘点日期", r.date], ["盘点库房", esc(r.warehouse)], ["盘点责任人", esc(r.checker)], ["盈亏汇总", tag(r.diffSummary, r.diffItems ? "warn" : "ok")]])}<div class="mt12"><table class="tbl"><thead><tr><th>编码</th><th>物料名称</th><th>规格</th><th>账面库存</th><th>实盘数量</th><th>差额</th></tr></thead><tbody>${r.details.map(d => `<tr><td class="num">${d.itemId}</td><td><b>${esc(d.itemName)}</b></td><td class="muted">${esc(d.spec)}</td><td class="num">${d.book} ${d.unit}</td><td class="num">${d.actual} ${d.unit}</td><td>${d.diff > 0 ? tag(`+${d.diff}`, "brand") : d.diff < 0 ? tag(`${d.diff}`, "danger") : tag("相符", "ok")}</td></tr>`).join("")}</tbody></table></div>`,
                footer: [{ text: "关闭" }, { text: "导出本单明细 Excel", type: "primary", onClick: () => exportXls(`盘点明细_${r.id}`, [
                  { key: "itemId", label: "物料编码", width: 100 }, { key: "itemName", label: "物料名称", width: 140 }, { key: "spec", label: "规格", width: 120 },
                  { key: "book", label: "账面库存", width: 90 }, { key: "actual", label: "实盘数量", width: 90 }, { key: "diff", label: "盈亏差额", width: 90 }, { key: "unit", label: "单位", width: 65 }
                ], r.details) }]
              });
            }
            UI.on(bd, "click", "[data-add-au]", () => openAuditModal());
            UI.on(bd, "click", "[data-exp-au]", () => exportXls("实训仓库盘点汇总表", [
              { key: "id", label: "盘点单号", width: 120 }, { key: "date", label: "盘点日期", width: 105 }, { key: "warehouse", label: "盘点库房", width: 165 },
              { key: "dept", label: "专业部", width: 125, get: r => r.dept || "全校公用" }, { key: "checker", label: "盘点人", width: 95 },
              { key: "totalItems", label: "盘点品种", width: 85 }, { key: "diffItems", label: "差异品种", width: 85 }, { key: "diffSummary", label: "盈亏汇总", width: 145 }
            ], AUDITS));
          }
        },
        {
          key: "flows", label: "出入库总流水", render: bd => {
            flt = table(bd, {
              rowKey: "id", dataFn: () => STOCK_FLOWS.filter(r => PC.scope.level === "school" || !r.dept || PC.scopeFilter([r]).length),
              toolbar: `<button class="btn" data-exp-fl>${icon("download-2-line")}导出总流水 Excel</button>`,
              filters: [
                { key: "q", placeholder: "单号 / 物料 / 库房 / 领用人", match: (r, v) => (r.id + r.itemId + r.itemName + r.warehouse + r.who).includes(v), width: 210 },
                { key: "type", label: "业务类型", type: "select", options: ["采购入库", "实训领用出库", "库间调入", "库间调出", "盘盈入库", "盘亏出库", "Excel批量入库", "Excel批量出库"], width: 135 }
              ],
              columns: [
                { title: "流水号", render: r => `<span class="num">${r.id}</span>` },
                { title: "时间", render: r => `<span class="num">${r.time.slice(5)}</span>` },
                { title: "业务类型", render: r => tag(r.type, r.qty > 0 ? "ok" : r.type.includes("盘亏") ? "danger" : "brand") },
                { title: "库房", key: "warehouse" },
                { title: "物料", render: r => `<b>${esc(r.itemName)}</b> <span class="muted">${esc(r.spec)}</span>` },
                { title: "变动", align: "center", render: r => `<b class="num" style="color:${r.qty > 0 ? "var(--ok)" : "var(--danger)"}">${r.qty > 0 ? "+" : ""}${r.qty}</b> <span class="muted">${r.unit}</span>` },
                { title: "结存变更", align: "center", render: r => `<span class="num muted">${r.before} → <b>${r.after}</b></span>` },
                { title: "领用人 / 来源", render: r => esc(r.who) }
              ]
            });
            UI.on(bd, "click", "[data-exp-fl]", () => exportXls("实训仓库出入库总流水", [
              { key: "id", label: "流水号", width: 110 }, { key: "time", label: "操作时间", width: 135 }, { key: "type", label: "业务类型", width: 115 },
              { key: "warehouse", label: "所属库房", width: 165 }, { key: "itemId", label: "物料编码", width: 100 }, { key: "itemName", label: "物料名称", width: 135 },
              { key: "spec", label: "规格", width: 120 }, { key: "qty", label: "变动数量", width: 85 }, { key: "unit", label: "单位", width: 65 },
              { key: "before", label: "变更前库存", width: 90 }, { key: "after", label: "变更后库存", width: 90 }, { key: "who", label: "领用人/来源", width: 165 }, { key: "note", label: "备注", width: 140 }
            ], STOCK_FLOWS.filter(r => PC.scope.level === "school" || !r.dept || PC.scopeFilter([r]).length)));
          }
        }
      ], (ctx && ctx.params && ctx.params.tab) || "list");
      void tabs;

      STORE.on("lab:wh:update", () => { if (el.isConnected) reloadAll(); });
      UI.on(el, "click", "[data-go-stock]", () => PC.go("lab/stock"));
      UI.on(el, "click", "[data-new-wh]", () => editWarehouse(null));
      UI.on(el, "click", "[data-new-tr]", () => openTransferModal());
      UI.on(el, "click", "[data-imp-wh]", () => openWarehouseImport(reloadAll));
      UI.on(el, "click", "[data-exp-wh]", () => exportXls("实训仓库档案台账", whExportCols, scopedWarehouses()));
    }
  });

  // ---------- 耗材库存（与仓库管理实时同步 + Excel 批量导入物料/出入库/导出） ----------
  PC.page("lab/stock", {
    render(el, ctx) {
      const st = { wid: (ctx && ctx.params && ctx.params.wid) || "" };
      const all = () => STOCK.filter(r => (!st.wid || r.wid === st.wid) && (PC.scope.level === "school" || r.dept === "" || PC.scopeFilter([r]).length));
      el.innerHTML = `${PC.header({
        title: "耗材库存", tags: UI.ext(),
        desc: "与「仓库管理」实时联动，按库房管理全校耗材台账、扫码出入库、低库存采购及 Excel 批量导入导出",
        actions: `<button class="btn" data-go-wh>${icon("store-2-line")}仓库管理</button><button class="btn" data-imp-mat>${icon("upload-2-line")}Excel 导入物料</button><button class="btn" data-imp-mv>${icon("file-excel-2-line")}Excel 批量出入库</button><button class="btn" data-exp>${icon("download-2-line")}导出 Excel</button><button class="btn" data-po>${icon("file-list-3-line")}生成采购单</button><button class="btn primary" data-new>${icon("add-line")}新增物料</button>`
      })}<div data-kpi></div><div class="split"><div class="card"><div class="card-hd"><h3>库房</h3><span class="muted" data-wh-cnt style="font-size:12px;"></span></div><div class="tree lb-wh" data-tree style="max-height:620px;overflow:auto;"></div></div><div class="card" data-tbl></div></div>`;

      const stockExportCols = [
        { key: "id", label: "物料编码", width: 105 }, { key: "name", label: "物料名称", width: 145 }, { key: "spec", label: "规格型号", width: 130 },
        { key: "unit", label: "单位", width: 65 }, { key: "warehouse", label: "所属库房", width: 170 },
        { key: "dept", label: "所属专业部", width: 130, get: r => r.dept || "全校公用" },
        { key: "stock", label: "当前库存", width: 85 }, { key: "safe", label: "安全库存", width: 85 }, { key: "out", label: "本月出库", width: 85 },
        { key: "price", label: "参考单价(元)", width: 95 }, { key: "status", label: "库存状态", width: 85, get: r => low(r) ? "低库存" : "正常" }
      ];

      const renderKpi = () => {
        const ws = scopedWarehouses();
        const a = STOCK.filter(r => PC.scope.level === "school" || r.dept === "" || PC.scopeFilter([r]).length);
        el.querySelector("[data-kpi]").innerHTML = kpis([
          { label: "在管库房", value: ws.length, unit: "个", icon: "archive-line", foot: `正常 ${ws.filter(w => w.status === "正常").length} 个` },
          { label: "物料品种", value: a.length, unit: "种", icon: "box-3-line" },
          { label: "低于安全库存", value: a.filter(low).length, unit: "种", icon: "alarm-warning-line", tone: "warn" },
          { label: "本月出库", value: fmt(a.reduce((s, r) => s + r.out, 0)), unit: "件", icon: "truck-line" }
        ], 4);
      };
      const drawTree = () => {
        const ws = scopedWarehouses();
        el.querySelector("[data-wh-cnt]").textContent = `${ws.length} 个`;
        el.querySelector("[data-tree]").innerHTML = `<div class="tn ${!st.wid ? "on" : ""}" data-w="">${icon("stack-line")}全部库房<small>${STOCK.filter(r => PC.scope.level === "school" || !r.dept || PC.scopeFilter([r]).length).length}</small></div>` + ws.map(w => `<div class="tn ${st.wid === w.id ? "on" : ""}" data-w="${w.id}">${icon("archive-line")}<span class="ellipsis">${esc(w.name)}${w.status !== "正常" ? ` [${w.status}]` : ""}</span><small>${STOCK.filter(r => r.wid === w.id).length}</small></div>`).join("");
      };
      renderKpi(); drawTree();

      const move = (r, dir) => {
        const w = whById(r.wid);
        if (w && w.status === "停用") { toast(`所属库房「${w.name}」已停用，请先在「仓库管理」恢复启用`, "danger"); return; }
        const f = [{ key: "qty", label: `${dir}数量（${r.unit}）`, type: "number", required: true }, { key: "who", label: dir === "出库" ? "领用人 / 用途" : "供应商 / 采购单号", type: "input", required: true }];
        modal({
          title: `${dir} · ${r.name}`,
          body: desc([["所属库房", esc(r.warehouse)], ["当前库存", `${r.stock} ${r.unit}`], ["安全库存", `${r.safe} ${r.unit}`]]) + `<div class="mt12">${form(f)}</div>`,
          footer: [{ text: "取消" }, {
            text: "确认" + dir, type: "primary", onClick: m => {
              const v = readForm(m.body, f); if (!v) return false;
              const q = Math.round(+v.qty);
              if (q <= 0) { toast("数量应大于 0", "warn"); return false; }
              if (dir === "出库" && q > r.stock) { toast("库存不足", "danger"); return false; }
              const before = r.stock;
              r.stock += dir === "出库" ? -q : q;
              if (dir === "出库") r.out += q;
              pushFlow({ type: dir === "入库" ? "采购入库" : "实训领用出库", item: r, qty: dir === "入库" ? q : -q, before, after: r.stock, who: v.who });
              STORE.log(ME, "耗材" + dir, `${r.id} ${r.name} ${q}${r.unit}`);
              STORE.emit("lab:wh:update", {});
              toast(`${dir}完成，当前库存 ${r.stock} ${r.unit}${low(r) ? "（低于安全库存）" : ""}`, low(r) ? "warn" : "ok");
              t.reload(); renderKpi(); drawTree();
            }
          }]
        });
      };

      const t = table(el.querySelector("[data-tbl]"), {
        rowKey: "id", dataFn: all, selectable: true,
        filters: [{ key: "q", placeholder: "物料编码 / 名称 / 规格", match: (r, v) => (r.id + r.name + r.spec).includes(v), width: 180 }, { key: "low", label: "库存状态", type: "select", options: ["正常", "低库存"], match: (r, v) => (low(r) ? "低库存" : "正常") === v, width: 100 }],
        batchActions: [
          { text: "导出勾选 Excel", icon: "file-excel-2-line", onClick: (rows, api) => { exportXls("耗材库存台账（已勾选）", stockExportCols, rows); api.clearSelection(); } },
          { text: "生成采购单", icon: "file-list-3-line", onClick: (rows, api) => { STORE.log(ME, "生成耗材采购单", rows.length + " 种"); toast(`已生成采购申请（${rows.length} 种），推送 OA 采购流程`, "ok"); api.clearSelection(); } }
        ],
        columns: [{ title: "物料编码", render: r => `<span class="num">${r.id}</span>` }, { title: "名称", render: r => `<b>${esc(r.name)}</b>` }, { title: "规格", render: r => `<span class="muted">${esc(r.spec)}</span>` }, { title: "所属库房", key: "warehouse" }, { title: "当前库存", align: "center", render: r => `<b class="num" style="color:${low(r) ? "var(--danger)" : "inherit"}">${r.stock}</b> <span class="muted">${r.unit}</span>` }, { title: "安全库存", align: "center", render: r => `<span class="num">${r.safe}</span>` }, { title: "本月出库", align: "center", render: r => `<span class="num">${r.out}</span>` }, { title: "状态", render: r => low(r) ? tag("低库存", "danger") : tag("正常", "ok") }, { title: "操作", cls: "c-ops", render: () => ops([{ op: "in", text: "入库" }, { op: "out", text: "出库" }]) }],
        onOp: (op, r) => move(r, op === "in" ? "入库" : "出库"),
        onRowClick: r => drawer({ title: `${r.name} · ${r.id}`, width: 560, body: `${desc([["规格", esc(r.spec)], ["单位", r.unit], ["所属库房", esc(r.warehouse)], ["参考单价", r.price + " 元"], ["当前库存", `${r.stock} ${r.unit}`], ["安全库存", `${r.safe} ${r.unit}`]], 1)}<div class="mt12">${card("出入库流水", timeline(r.flows))}</div>`, footer: [{ text: "关闭" }, { text: "出库", onClick: () => move(r, "出库") }, { text: "入库", type: "primary", onClick: () => move(r, "入库") }] })
      });

      const refreshAll = () => { drawTree(); renderKpi(); t.reload(); };
      STORE.on("lab:wh:update", () => { if (el.isConnected) refreshAll(); });
      UI.on(el, "click", "[data-w]", (e, b) => { st.wid = b.dataset.w; drawTree(); t.reload(); });
      UI.on(el, "click", "[data-go-wh]", () => PC.go("lab/warehouse"));
      UI.on(el, "click", "[data-imp-mat]", () => openStockImport(refreshAll));
      UI.on(el, "click", "[data-imp-mv]", () => openStockMoveImport(refreshAll));
      UI.on(el, "click", "[data-po]", () => {
        const l = all().filter(low);
        if (!l.length) { toast("当前范围内暂无低于安全库存的物料", "info"); return; }
        STORE.log(ME, "生成耗材采购单", `低库存 ${l.length} 种`);
        exportXls("低库存耗材采购申请单", stockExportCols.concat([{ key: "suggest", label: "建议补采量", width: 95, get: r => Math.max(r.safe * 2 - r.stock, r.safe) }]), l);
      });
      UI.on(el, "click", "[data-new]", () => {
        const ws = scopedWarehouses().filter(w => w.status !== "停用");
        const f = [{ key: "name", label: "物料名称", type: "input", required: true }, { key: "spec", label: "规格", type: "input", required: true }, { key: "unit", label: "单位", type: "input", required: true, value: "个" }, { key: "wid", label: "所属库房", type: "select", required: true, options: ws.map(w => ({ value: w.id, label: `${w.id} ${w.name}` })), value: st.wid || (ws[0] && ws[0].id) || "" }, { key: "stock", label: "期初库存", type: "number", required: true, value: 0 }, { key: "safe", label: "安全库存", type: "number", required: true, value: 10 }, { key: "price", label: "参考单价（元）", type: "number", value: 0 }];
        drawer({
          title: "新增物料", width: 560, body: form(f),
          footer: [{ text: "取消" }, {
            text: "保存", type: "primary", onClick: dd => {
              const v = readForm(dd.body, f); if (!v) return false;
              const w = whById(v.wid); if (!w) { toast("请选择所属库房", "warn"); return false; }
              const qty = Math.max(0, Math.round(+v.stock));
              const item = { id: STORE.seq("WL20"), name: v.name, spec: v.spec, unit: v.unit, wid: w.id, warehouse: w.name, dept: w.dept, stock: qty, safe: Math.max(0, Math.round(+v.safe)), out: 0, price: +(+v.price || 0).toFixed(1), flows: [] };
              STOCK.unshift(item);
              pushFlow({ type: "采购入库", item, qty, before: 0, after: qty, who: "期初建档入库" });
              STORE.log(ME, "新增耗材物料", v.name);
              STORE.emit("lab:wh:update", {});
              toast("物料已建档并记入仓库流水", "ok");
              refreshAll();
            }
          }]
        });
      });
      UI.on(el, "click", "[data-exp]", () => {
        const w = st.wid ? whById(st.wid) : null;
        exportXls(w ? `耗材库存_${w.name}` : "全校实训耗材库存台账", stockExportCols, all());
      });
    }
  });
})();
