/* =========================================================
   全局唯一数据口径 SCHOOL + 模拟数据生成器（固定种子，可复现）
   所有页面的数字必须从这里取，禁止在页面里另写口径。
   ========================================================= */
(function () {
  "use strict";

  // ---------- 固定种子随机 ----------
  function mulberry32(seed) {
    return function () {
      seed |= 0; seed = (seed + 0x6D2B79F5) | 0;
      let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  function makeRng(seed) {
    const r = mulberry32(seed);
    const api = {
      next: r,
      int: (a, b) => a + Math.floor(r() * (b - a + 1)),
      pick: arr => arr[Math.floor(r() * arr.length)],
      chance: p => r() < p,
      shuffle: arr => { const a = arr.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; },
      weighted: pairs => { const tot = pairs.reduce((s, p) => s + p[1], 0); let x = r() * tot; for (const [v, w] of pairs) { if ((x -= w) < 0) return v; } return pairs[pairs.length - 1][0]; }
    };
    return api;
  }

  // ---------- 演示“今天” ----------
  const TODAY = new Date(2026, 11, 4, 16, 30); // 2026-12-04 周五 16:30
  const pad = n => String(n).padStart(2, "0");
  const fmtDate = (d, withTime) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}` + (withTime ? ` ${pad(d.getHours())}:${pad(d.getMinutes())}` : "");
  const daysAgo = (n, h, m) => { const d = new Date(TODAY); d.setDate(d.getDate() - n); if (h != null) d.setHours(h, m || 0); return d; };

  // ---------- 学校口径 ----------
  // 说明：在校生按考勤/缴费口径反推（约 5,300）；22,926 / 2,976 为原易行平台累计账号，仅用于迁移台账。
  const SCHOOL = {
    name: "河源理工学校",
    shortName: "河源理工",
    english: "HEYUAN TECHNOLOGY SCHOOL",
    nationalTitle: "国家级示范中职学校",
    title: "广东省高水平中职学校建设单位",
    campus: "河源市东环路大学城校本部",
    founded: 1987,
    historyYears: 39,
    areaMu: 600,
    buildArea: "20.3 万㎡",
    greenRate: "42.6%",
    buildings: 18,
    devices: 2860,
    cameras: 368,
    gates: 48,
    provincialAwards: 36,
    cityAwards: 128,
    schoolAwards: 286,
    term: "2026–2027 学年第一学期",
    week: 14,
    students: 5312,          // 在校生（主口径）
    boarders: 3890,          // 住校生
    teachers: 386,           // 教职工（待校方确认）
    headTeachers: 118,       // 班主任
    classes: 118,
    depts: 5,
    majors: 26,              // 在招专业（去重）
    enrollItems: 35,         // 招生项目（专业 × 培养层次）
    labs: 133,               // 实训室
    trainingBases: 12,
    warehouses: 27,          // 耗材库房（扩展模块）
    dormBuildings: 6,
    dormRooms: 648,
    internsOnDuty: 1842,     // 在岗实习
    partnerCompanies: 126,
    employmentRate: 96.4,
    matchRate: 84.2,
    certRate: 78.6,          // 1+X / 职业技能证书持证率
    attendanceRate: 98.4,
    dormReturnRate: 99.2,
    enroll2026: 2835,        // 2026 自主招生登记
    feederSchools: 445,
    legacy: {                // 原平台（yxle.net）迁移口径
      vendor: "易行校园 SaaS",
      expire: "2027-05",
      accounts: 22926,
      staffAccounts: 2976,
      repairOrders: 54526,
      dirtyRepairOwners: 32601,
      enrollYears: 7,
      blacklist: 2101,
      skus: 6767,
      stockOrders: 18751,
      cardFlows: 2280000
    }
  };

  // ---------- 专业部与招生项目（35 个招生项目 = 26 个专业 × 培养层次） ----------
  const DEPTS = [
    { key: "zz", name: "智能制造专业部", short: "智能制造", items: [
      ["数控技术应用", "3+4中本贯通", 96, 90], ["工业机器人技术应用", "三二分段", 132, 130], ["数控技术应用", "全日制", 118, 120],
      ["模具制造技术", "全日制", 74, 85], ["机电技术应用", "全日制", 112, 120], ["工业机器人技术应用", "全日制", 92, 100]] },
    { key: "dz", name: "电子信息专业部", short: "电子信息", items: [
      ["电子技术应用", "3+4中本贯通", 92, 90], ["电子技术应用", "三二分段", 114, 120], ["电子技术应用", "全日制", 86, 95],
      ["计算机网络技术", "全日制", 148, 150], ["物联网技术应用", "全日制", 104, 110], ["无人机操控与维护", "全日制", 122, 120]] },
    { key: "jt", name: "交通旅游专业部", short: "交通旅游", items: [
      ["高星级饭店运营与管理", "三二分段", 165, 180], ["汽车运用与维修", "全日制", 142, 150], ["新能源汽车运用与维修", "全日制", 188, 180],
      ["汽车车身修复", "全日制", 64, 80], ["旅游服务与管理", "全日制", 78, 90], ["中餐烹饪", "全日制", 126, 130], ["食品加工工艺", "全日制", 54, 70]] },
    { key: "sw", name: "商务管理专业部", short: "商务管理", items: [
      ["物流服务与管理", "三二分段", 94, 100], ["电子商务", "全日制", 138, 140], ["直播电商服务", "全日制", 116, 120],
      ["物流服务与管理", "全日制", 72, 80], ["市场营销", "全日制", 64, 80], ["会计事务", "全日制", 88, 95]] },
    { key: "ys", name: "艺术教育专业部", short: "艺术教育", items: [
      ["幼儿保育", "三二分段", 112, 120], ["艺术设计与制作", "三二分段", 94, 100], ["建筑装饰技术", "三二分段", 68, 80],
      ["民族音乐与舞蹈", "三二分段", 52, 60], ["服装设计与工艺", "三二分段", 48, 60], ["幼儿保育", "全日制", 96, 100],
      ["艺术设计与制作", "全日制", 82, 90], ["服装设计与工艺", "全日制", 44, 60], ["建筑装饰技术", "全日制", 58, 70], ["智慧健康养老服务", "全日制", 62, 75]] }
  ].map(d => ({ ...d, items: d.items.map(([name, level, count, plan]) => ({ name, level, count, plan })), majors: [...new Set(d.items.map(i => i[0]))] }));

  // 专业 → 班级简称
  const MAJOR_ABBR = {
    "数控技术应用": "数控", "工业机器人技术应用": "机器人", "模具制造技术": "模具", "机电技术应用": "机电",
    "电子技术应用": "电子", "计算机网络技术": "网络", "物联网技术应用": "物联网", "无人机操控与维护": "无人机",
    "高星级饭店运营与管理": "酒店", "汽车运用与维修": "汽修", "新能源汽车运用与维修": "新能源", "汽车车身修复": "钣喷",
    "旅游服务与管理": "旅游", "中餐烹饪": "烹饪", "食品加工工艺": "食品", "物流服务与管理": "物流", "电子商务": "电商",
    "直播电商服务": "直播", "市场营销": "营销", "会计事务": "会计", "幼儿保育": "幼保", "艺术设计与制作": "艺设",
    "建筑装饰技术": "建装", "民族音乐与舞蹈": "音舞", "服装设计与工艺": "服装", "智慧健康养老服务": "养老"
  };

  // ---------- 统一虚拟人物（附录 A） ----------
  const PERSONS = {
    student: { name: "林*宇", fullName: "林嘉宇", no: "2024010315", dept: "智能制造专业部", cls: "24数控1班", dorm: "5栋402", bed: "3号床", phone: "138****6215" },
    headTeacher: { name: "陈*华", fullName: "陈志华", no: "T2019028", dept: "智能制造专业部", cls: "24数控1班", phone: "139****8821" },
    parent: { name: "林*宇家长", rel: "父亲", fullName: "林国强", phone: "137****0412" },
    mentor: { name: "王主管", fullName: "王建军", company: "河源高新区精密智造有限公司", phone: "135****7730" },
    officer: { name: "周*敏", fullName: "周慧敏", no: "T2018091", dept: "学生科" },
    alertStudent: { name: "陈*明", fullName: "陈俊明", no: "2024030218", dept: "交通旅游专业部", cls: "24汽修2班", dorm: "5栋403", headTeacher: "黄*强" },
    admin: { name: "系统管理员", no: "admin" }
  };

  // ---------- 姓名生成 ----------
  const SURNAMES = "陈李黄张林刘王吴杨何钟罗曾叶邓赖谢朱徐郑邱梁蓝温古巫丘廖彭江卢".split("");
  const GIVEN = "嘉宇俊明子豪浩然梓涵欣怡思琪雨轩家乐志强文杰晓东海燕佳慧伟健振华锦鹏立新宏达婷婷诗雅美玲晨曦博文泽楷楚瑶宛彤".split("");
  function genName(rng) { return rng.pick(SURNAMES) + rng.pick(GIVEN) + (rng.chance(0.7) ? rng.pick(GIVEN) : ""); }
  function maskName(n) { if (!n) return ""; if (n.length <= 2) return n[0] + "*"; return n[0] + "*" + n.slice(2); }
  function maskPhone(rng) { return `1${rng.pick(["3", "5", "7", "8", "9"])}${rng.int(0, 9)}****${String(rng.int(0, 9999)).padStart(4, "0")}`; }

  // ---------- 班级 ----------
  function buildClasses() {
    const rng = makeRng(20261204);
    const list = [];
    for (const d of DEPTS) {
      for (const m of d.majors) {
        for (const g of [24, 25, 26]) {
          const n = rng.int(1, g === 26 ? 2 : 2);
          for (let i = 1; i <= n; i++) {
            list.push({ id: `${g}${MAJOR_ABBR[m]}${i}`, name: `${g}${MAJOR_ABBR[m]}${i}班`, grade: `20${g}级`, dept: d.name, deptShort: d.short, major: m, size: rng.int(38, 50), headTeacher: maskName(genName(rng)), status: g === 24 ? "实习年级" : "在校" });
          }
        }
      }
    }
    // 保证关键班级存在且名字固定
    const fix = (name, dept, major, ht) => { const c = list.find(x => x.name === name); if (c) c.headTeacher = ht; else list.unshift({ id: name, name, grade: "20" + name.slice(0, 2) + "级", dept, deptShort: dept.slice(0, 4), major, size: 46, headTeacher: ht, status: "在校" }); };
    fix("24数控1班", "智能制造专业部", "数控技术应用", "陈*华");
    fix("24汽修2班", "交通旅游专业部", "汽车运用与维修", "黄*强");
    return list;
  }
  const CLASSES = buildClasses();

  // ---------- 学生样本（用于列表演示；总量以 SCHOOL.students 为准） ----------
  function buildStudents(n) {
    const rng = makeRng(77);
    const arr = [];
    for (let i = 0; i < n; i++) {
      const c = rng.pick(CLASSES);
      const full = genName(rng);
      const g = c.name.slice(0, 2);
      arr.push({
        no: `20${g}${String(DEPTS.findIndex(d => d.name === c.dept) + 1).padStart(2, "0")}${String(rng.int(1, 9999)).padStart(4, "0")}`,
        fullName: full, name: maskName(full), gender: rng.chance(0.58) ? "男" : "女",
        dept: c.dept, deptShort: c.deptShort, cls: c.name, major: c.major, grade: c.grade,
        dorm: rng.chance(0.73) ? `${rng.int(1, 6)}栋${rng.int(1, 6)}${String(rng.int(1, 18)).padStart(2, "0")}` : "走读",
        moral: rng.int(78, 100), parentBound: rng.chance(0.86), card: rng.weighted([["正常", 95], ["挂失", 2], ["未激活", 3]]),
        status: c.status === "实习年级" ? rng.weighted([["在岗实习", 85], ["在校", 15]]) : rng.weighted([["在校", 97], ["休学", 1], ["保留学籍", 2]]),
        phone: maskPhone(rng), origin: rng.pick(["源城区", "东源县", "龙川县", "紫金县", "和平县", "连平县", "江东新区", "市直"]),
        psych: rng.weighted([["正常", 92], ["一般关注", 6], ["重点关注", 2]])
      });
    }
    // 关键人物
    const s = PERSONS.student, a = PERSONS.alertStudent;
    arr.unshift({ no: a.no, fullName: a.fullName, name: a.name, gender: "男", dept: a.dept, deptShort: "交通旅游", cls: a.cls, major: "汽车运用与维修", grade: "2024级", dorm: a.dorm, moral: 81, parentBound: true, card: "正常", status: "在校", phone: "136****2207", origin: "龙川县", psych: "一般关注" });
    arr.unshift({ no: s.no, fullName: s.fullName, name: s.name, gender: "男", dept: s.dept, deptShort: "智能制造", cls: s.cls, major: "数控技术应用", grade: "2024级", dorm: s.dorm, moral: 96, parentBound: true, card: "正常", status: "在校", phone: s.phone, origin: "源城区", psych: "正常" });
    return arr;
  }
  const STUDENTS = buildStudents(240);

  // ---------- 教职工样本 ----------
  const OFFICES = ["党政办公室", "教务科", "学生科", "招生与就业指导科", "实训中心", "总务科", "财务室", "培训科", "团委", "心理健康教育中心"];
  function buildTeachers(n) {
    const rng = makeRng(99);
    const arr = [];
    for (let i = 0; i < n; i++) {
      const full = genName(rng);
      const inDept = rng.chance(0.7);
      arr.push({ no: `T20${rng.int(10, 24)}${String(rng.int(1, 999)).padStart(3, "0")}`, fullName: full, name: maskName(full), gender: rng.chance(0.5) ? "男" : "女", org: inDept ? rng.pick(DEPTS).name : rng.pick(OFFICES), title: rng.pick(["讲师", "高级讲师", "助理讲师", "实习指导教师", "高级实习指导教师", "工程师"]), post: rng.weighted([["专任教师", 60], ["班主任", 25], ["行政", 10], ["后勤", 5]]), phone: maskPhone(rng), oa: true });
    }
    return arr;
  }
  const TEACHERS = buildTeachers(80);

  // ---------- 通用小工具 ----------
  const fmt = n => (typeof n === "number" ? n.toLocaleString("zh-CN") : n);
  const pct = (a, b, d = 1) => (b ? (a / b * 100).toFixed(d) : "0.0");

  window.DATA = { SCHOOL, DEPTS, MAJOR_ABBR, PERSONS, CLASSES, STUDENTS, TEACHERS, OFFICES, TODAY, makeRng, genName, maskName, maskPhone, fmtDate, daysAgo, fmt, pct, pad };
})();
