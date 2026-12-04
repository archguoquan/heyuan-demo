/* =========================================================
   领导驾驶舱 · 展厅参观多大屏总控（1920×1080 等比自适应舞台）
   原则：主视角优先（≥50% 居中视觉），核心精简数据退居两侧
   口径：DATA.SCHOOL / DATA.DEPTS；联动：DOMAIN.SCREEN / ALERTS / RISKS / LEAVES / LABS / COMPANIES / PORTAL
   ========================================================= */
(function () {
  "use strict";
  const { $, $$, esc, icon, emblem, on, chart } = UI;
  const S = DATA.SCHOOL, DEPTS = DATA.DEPTS, fmt = DATA.fmt;
  const SCR = DOMAIN.SCREEN;
  const WEEK = ["日", "一", "二", "三", "四", "五", "六"];
  const DEPT_COLORS = ["#4EA8FF", "#3AD1C5", "#6E8BFF", "#F0B94A", "#56D692"];

  // ---------- 专业部口径缩放（固定种子） ----------
  const deptCount = d => d.items.reduce((s, i) => s + i.count, 0);
  const deptPlan = d => d.items.reduce((s, i) => s + i.plan, 0);
  const TOTAL_ENROLL = DEPTS.reduce((s, d) => s + deptCount(d), 0);
  const TOTAL_PLAN = DEPTS.reduce((s, d) => s + deptPlan(d), 0);
  const DELTA = { all: { att: 0, cls: 0, emp: 0, cert: 0, ev: 0, acc: 0, clock: 0 } };
  DEPTS.forEach((d, i) => {
    const r = DATA.makeRng(9100 + i * 7);
    DELTA[d.key] = {
      att: r.int(-8, 6) / 10, cls: r.int(-7, 6) / 10, emp: r.int(-15, 11) / 10,
      cert: r.int(-55, 50) / 10, ev: r.int(-18, 14) / 10, acc: r.int(-36, 30) / 10,
      clock: r.int(-18, 12) / 10
    };
  });

  // ---------- 全局状态（标准版与完整版统一完整驾驶舱框架，模块差异按版本无痕替换） ----------
  const STD = !!(window.App && App.isStandard && App.isStandard());
  const TOUR_STOPS = [
    { screen: "overview", scheme: "C", label: "迎宾宣传剧场" },
    { screen: "overview", scheme: "A", label: "3D航拍总览" },
    { screen: "overview", scheme: "B", label: STD ? "3D+数据中台" : "3D+监控物联" },
    { screen: "teach", scheme: null, label: STD ? "教学与课程运行" : "教学与智慧实训" },
    { screen: "intern", scheme: null, label: STD ? "实习与就业服务" : "产教融合与实习" },
    { screen: "safety", scheme: null, label: STD ? "校园服务与德育" : "校园安全与德育" }
  ];
  const SCREEN_TITLES = STD ? {
    overview: "智慧校园综合驾驶舱",
    teach: "教学与课程运行驾驶舱",
    intern: "实习与就业服务驾驶舱",
    safety: "校园服务与德育驾驶舱"
  } : {
    overview: "智慧校园综合驾驶舱",
    teach: "教学与智慧实训驾驶舱",
    intern: "产教融合与实习驾驶舱",
    safety: "校园安全与德育驾驶舱"
  };

  const st = {
    screen: "overview",          // overview | teach | intern | safety
    scheme: SCR.defaultScheme || "A", // A | B | C
    dept: "all",                 // all | zz | dz | jt | sw | ys
    selectedBld: null,           // 方案 A 选中的楼宇浮标
    persp: "3d",                 // 方案 B 主视角：3d | cruise | real | iot
    cruiseIdx: 0,                // 全景巡航点位索引
    realIdx: 0,                  // 实景风貌图片索引 0=校门 1=实训车间
    vidId: SCR.activeVideoId || (SCR.videos[0] && SCR.videos[0].id) || "VID01",
    vidChapIdx: 0,
    vidSec: 0,
    vidPlaying: true,
    playingKey: "",
    theaterExpanded: false,
    teachDept: "all",            // 教学实训热力矩阵筛选
    selLabCode: "E204",
    selRegion: "河源高新区",       // 产教融合飞线图选中区域
    selSecPin: null,             // 校园安全 3D 点位选中
    tourOn: !!SCR.autoTour,
    tourSec: 15,
    tourLeft: 15,
    feed: [],
    start: Date.now(),
    clockTimer: null,
    feedTimer: null,
    cruiseTimer: null,
    vidTimer: null,
    tourTimer: null
  };

  // ---------- 工具函数 ----------
  const isMasked = () => !!(SCR.welcomeEnabled || SCR.privacyMask);
  const mask = t => (isMasked() ? String(t == null ? "" : t).replace(/([\u4e00-\u9fa5])\*[\u4e00-\u9fa5]?/g, "$1**") : String(t == null ? "" : t));
  const today = DATA.fmtDate(DATA.TODAY);
  const hm = t => { if (!t) return ""; const [d, h] = t.split(" "); return d === today ? h : "昨日 " + (h || ""); };
  const nowStr = () => {
    const d = new Date(DATA.TODAY.getTime() + (Date.now() - st.start));
    return `${DATA.fmtDate(d)} ${DATA.pad(d.getHours())}:${DATA.pad(d.getMinutes())}`;
  };
  const parseSec = str => {
    const p = String(str || "0:00").split(":").map(Number);
    return p.length === 2 ? (p[0] || 0) * 60 + (p[1] || 0) : 180;
  };
  const fmtSec = sec => {
    const s = Math.max(0, Math.floor(sec));
    return `${DATA.pad(Math.floor(s / 60))}:${DATA.pad(s % 60)}`;
  };
  const lvTag = lv => `<span class="ck-lv ${lv}">${{ high: "高", mid: "中", low: "低" }[lv] || "-"}</span>`;
  const statTxt = s => ({ todo: "待处置", doing: "处置中", closed: "已结案" }[s] || s);

  const panel = (title, body, opts = {}) => {
    const ic = opts.icon ? icon(opts.icon) : "";
    const pbCls = opts.top ? "ck-pb top" : "ck-pb";
    const style = opts.flex ? `style="flex:${opts.flex}"` : "";
    return `<section class="ck-panel ${opts.cls || ""}" ${style}>
      <div class="ck-ph"><h3>${ic}${title}</h3><div class="ck-ph-x">${opts.extra || ""}</div></div>
      <div class="${pbCls}">${body}</div>
    </section>`;
  };

  const bars = (items, max, wide = false) => {
    const mx = max || Math.max(...items.map(i => i.value)) || 1;
    return `<div class="ck-bars">${items.map(i => `
      <div class="ck-bar ${wide ? "wide" : ""}">
        <span class="ellipsis">${esc(i.label)}</span>
        <i><b style="width:${Math.min(100, (i.value / mx * 100)).toFixed(1)}%" class="${i.tone || ""}"></b></i>
        <em class="num">${esc(i.display ?? i.value)}</em>
      </div>`).join("")}</div>`;
  };

  function metrics() {
    const k = st.dept, dl = DELTA[k] || DELTA.all;
    const dept = k === "all" ? null : DEPTS.find(d => d.key === k);
    const sh = dept ? deptCount(dept) / TOTAL_ENROLL : 1;
    const inDept = r => !dept || !r.dept || r.dept === dept.name;
    const labs = DOMAIN.LABS.filter(inDept);
    const students = Math.round(S.students * sh);
    const interns = Math.round(S.internsOnDuty * sh);
    const onCampus = Math.max(0, students - interns);
    const attendance = +(S.attendanceRate + dl.att).toFixed(1);
    const stdExAl = { "未归寝": 1, "心理关注": 1, "安全隐患": 1, "实习风险": 1 };
    const openAlerts = DOMAIN.ALERTS.filter(a => a.status !== "closed" && inDept(a) && (!STD || !stdExAl[a.type]));
    const highAlerts = openAlerts.filter(a => a.level === "high");
    const openRisks = DOMAIN.RISKS.filter(r => r.status !== "closed" && inDept(r));
    const leaves = DOMAIN.LEAVES.filter(inDept);
    return {
      k, dept, sh, inDept, labs, students, interns, onCampus, attendance,
      teachers: dept ? Math.round(S.teachers * sh) : S.teachers,
      boarders: Math.round(S.boarders * sh),
      classes: dept ? Math.round(S.classes * sh) : S.classes,
      majors: dept ? dept.majors.length : S.majors,
      enrollItems: dept ? dept.items.length : S.enrollItems,
      labCount: dept ? Math.round(S.labs * sh) : S.labs,
      devices: dept ? Math.round(S.devices * sh) : S.devices,
      companies: dept ? Math.max(12, Math.round(S.partnerCompanies * sh * 1.4)) : S.partnerCompanies,
      employment: +(S.employmentRate + dl.emp).toFixed(1),
      match: +(S.matchRate + dl.emp * 1.2).toFixed(1),
      cert: +(S.certRate + dl.cert).toFixed(1),
      classAtt: +(97.6 + dl.cls).toFixed(1),
      evalScore: +(93.1 + dl.ev).toFixed(1),
      evalJoin: +(95.2 + dl.ev / 2).toFixed(1),
      labUtil: +(labs.reduce((s, l) => s + l.util, 0) / Math.max(1, labs.length)).toFixed(1),
      accessPass: +(91.4 + dl.acc).toFixed(1),
      clockRate: +(96.8 + dl.clock).toFixed(1),
      diaryRate: +(93.5 + dl.clock * 1.1).toFixed(1),
      bookings: Math.round(412 * sh),
      bookingsToday: Math.round(86 * sh),
      openAlerts, highAlerts, openRisks, leaves,
      leaveOut: leaves.filter(l => l.gate === "out").length,
      leavePending: leaves.filter(l => l.parent === "pending" || l.teacher === "pending" || l.office === "pending").length,
      leaveOver: leaves.filter(l => l.gate === "overdue").length,
      leaveBack: leaves.filter(l => l.gate === "back").length
    };
  }

  function schoolDays(n) {
    const out = [];
    const d = new Date(DATA.TODAY);
    while (out.length < n) {
      if (d.getDay() !== 0 && d.getDay() !== 6) out.unshift(`${d.getMonth() + 1}/${d.getDate()}`);
      d.setDate(d.getDate() - 1);
    }
    return out;
  }
  function trend(base, seed, n = 7, amp = 7) {
    const r = DATA.makeRng(seed);
    const arr = Array.from({ length: n }, () => +(base + r.int(-amp, amp) / 10).toFixed(1));
    arr[n - 1] = base;
    return arr;
  }

  // ---------- 8 栋 3D 校园楼宇浮标定义（标准版自动替换超纲模块指标） ----------
  const BUILDINGS = [
    STD ? {
      key: "lab_smart", name: "智能制造教学中心", sub: "尚技楼 · 专业核心课与技能教学",
      left: 17, top: 36, icon: "book-open-line", img: "assets/campus-lab.jpg", camId: "CAM02",
      alertMatch: () => false,
      stats: m => [
        ["开设专业课程", "14 门"],
        ["授课教师", Math.round(m.teachers * 0.24) + " 人"],
        ["今日到课率", m.classAtt + "%"],
        ["评教均分", m.evalScore + " 分"]
      ]
    } : {
      key: "lab_smart", name: "智能制造实训中心", sub: "尚技楼 · 五轴数控 / 工业机器人",
      left: 17, top: 36, icon: "robot-2-line", img: "assets/campus-lab.jpg", camId: "CAM02",
      alertMatch: a => /实训中心|尚技楼|E\d{3}|G\d{3}/.test(a.title),
      stats: m => [
        ["实训室数量", Math.round(m.labCount * 0.32) + " 间"],
        ["实训设备", fmt(Math.round(m.devices * 0.36)) + " 台套"],
        ["当前在训", fmt(Math.round(620 * m.sh)) + " 人"],
        ["准入通过率", m.accessPass + "%"]
      ]
    },
    STD ? {
      key: "lab_base", name: "招生就业服务中心", sub: "校企协同 · 岗位双选与四方电子协议",
      left: 22, top: 52, icon: "briefcase-4-line", img: "assets/campus-lab.jpg", camId: "CAM02",
      alertMatch: () => false,
      stats: m => [
        ["合作企业", m.companies + " 家"],
        ["在岗实习生", fmt(m.interns) + " 人"],
        ["就业落实率", m.employment + "%"],
        ["专业对口率", m.match + "%"]
      ]
    } : {
      key: "lab_base", name: "产教融合实训基地", sub: "校企共建基地 · 现代学徒制工坊",
      left: 22, top: 52, icon: "settings-5-line", img: "assets/campus-lab.jpg", camId: "CAM02",
      alertMatch: () => false,
      stats: m => [
        ["校内实训基地", S.trainingBases + " 个"],
        ["合作企业", m.companies + " 家"],
        ["本周预约", m.bookings + " 节次"],
        ["设备在线率", "98.6%"]
      ]
    },
    {
      key: "teach", name: "教学楼群", sub: "崇德楼 · 明德楼 · 智慧教室",
      left: 40, top: 44, icon: "book-open-line", img: "assets/campus-3d.jpg", camId: "CAM03",
      alertMatch: a => a.type === "考勤异常",
      stats: m => [
        ["教学班级", m.classes + " 个"],
        ["今日到课率", m.classAtt + "%"],
        ["开设课程", "38 门"],
        ["评教均分", m.evalScore + " 分"]
      ]
    },
    {
      key: "admin", name: STD ? "行政楼 · 数据中台中心" : "行政楼 · 图书信息中心",
      sub: STD ? "5 大系统集成中枢 · OA 办公与财务对账" : "一站式师生服务中心 · 10G 核心机房",
      left: 50, top: 21, icon: "government-line", img: "assets/campus-gate.jpg", camId: "CAM01",
      alertMatch: () => false,
      stats: m => STD ? [
        ["5大集成系统", "100% 在线"],
        ["今日中台汇集", "15,807 条"],
        ["今日 OA 办件", "38 件"],
        ["办公正版化", "128 台"]
      ] : [
        ["教职工", fmt(m.teachers) + " 人"],
        ["今日 OA 办件", "38 件"],
        ["在馆阅览", Math.round(326 * m.sh) + " 人"],
        ["校园网带宽", "10.0 Gbps"]
      ]
    },
    STD ? {
      key: "dorm", name: "学生德育与服务中心", sub: "学工协同 · 德育量化与电子假条",
      left: 69, top: 25, icon: "medal-line", img: "assets/campus-3d.jpg", camId: "CAM04",
      alertMatch: a => a.type === "假条逾期",
      stats: m => [
        ["在校学生", fmt(m.students) + " 人"],
        ["德育优良率", "96.8%"],
        ["电子假条在途", (m.leaveOut + m.leavePending) + " 条"],
        ["收费完成率", "97.6%"]
      ]
    } : {
      key: "dorm", name: "学生宿舍区", sub: "1–6 栋 · 智威人脸门禁考勤",
      left: 69, top: 25, icon: "hotel-bed-line", img: "assets/campus-3d.jpg", camId: "CAM04",
      alertMatch: a => a.type === "未归寝" || /栋/.test(a.title),
      stats: m => {
        const unret = m.openAlerts.filter(a => a.type === "未归寝").length;
        return [
          ["住校学生", fmt(m.boarders) + " 人"],
          ["宿舍规模", `${S.dormBuildings} 栋 · ${S.dormRooms} 间`],
          ["昨日归寝率", S.dormReturnRate + "%"],
          ["未归寝待核", unret + " 人", unret > 0]
        ];
      }
    },
    {
      key: "sports", name: "标准田径运动场", sub: "400 米塑胶跑道 · 体育教学活动区",
      left: 78, top: 48, icon: "compass-3-line", img: "assets/campus-3d.jpg", camId: "CAM05",
      alertMatch: () => false,
      stats: m => [
        ["当前体育课", "4 个班"],
        ["在场师生", Math.round(216 * m.sh) + " 人"],
        ["晚间场馆预约", "篮球馆 19:00"],
        ["校园巡检", "正常"]
      ]
    },
    {
      key: "canteen", name: "学生食堂", sub: "一 / 二楼食堂 · 一卡通与卫检监管",
      left: 77, top: 68, icon: "restaurant-line", img: "assets/campus-gate.jpg", camId: "CAM06",
      alertMatch: () => false,
      stats: m => [
        ["今日就餐", fmt(Math.round(8960 * m.sh)) + " 人次"],
        ["一卡通汇集", "14,820 条/日"],
        ["食品留样", "已完成"],
        ["一卡通消费", (9.4 * m.sh).toFixed(1) + " 万元"]
      ]
    },
    {
      key: "gate", name: "校南门 · 智威闸机", sub: "东环路大学城主入口 · 人脸假条联动",
      left: 50, top: 76, icon: "door-open-line", img: "assets/campus-gate.jpg", camId: "CAM01",
      alertMatch: a => a.type === "假条逾期",
      stats: m => [
        ["今日通行", "12,680 人次"],
        ["人脸闸机", S.gates + " 处"],
        ["假条核验出校", m.leaveOut + " 人"],
        ["访客预约", "14 人"]
      ]
    }
  ];

  // ---------- 方案 B 全景巡航 4 个导览航点 ----------
  const CRUISE_STOPS = [
    {
      name: "校南门广场 · 智威门禁中枢",
      tag: "航点 1 / 4",
      transform: "scale(1.36) translate(0%, -13%)",
      cap: "河源理工学校坐落于东环路大学城，占地 600 亩。校南门部署人脸识别闸机与电子假条实时联动核验，日均通行 12,680 人次。"
    },
    STD ? {
      name: "尚技楼 · 专业教学与技能培养区",
      tag: "航点 2 / 4",
      transform: "scale(1.42) translate(16%, 2%)",
      cap: "覆盖智能制造、电子信息、交通旅游等 5 大专业部 26 个专业与 38 门核心课程，课程 100% 自动关联授课教师，产教协同高效运行。"
    } : {
      name: "尚技楼 · 智能制造与产教实训区",
      tag: "航点 2 / 4",
      transform: "scale(1.42) translate(16%, 2%)",
      cap: "汇聚五轴数控、工业机器人、新能源汽车三电等 133 间现代化实训室与 2,860 台套专业设备，实行安全准入刷卡联锁管控。"
    },
    {
      name: STD ? "行政数据中台与崇德 / 明德教学楼群" : "中轴景观与崇德 / 明德教学楼群",
      tag: "航点 3 / 4",
      transform: "scale(1.34) translate(2%, 11%)",
      cap: STD
        ? "行政楼数据中台实时汇集办公 OA、一卡通、报修、新生报名与智慧门户 5 大系统，今日数据一致率 99.5%，课堂到课率达 97.6%。"
        : "行政图书信息中心与 118 间智慧教室沿中轴对称排布，10G 校园骨干网全覆盖，今日课堂到课率达 97.6%。"
    },
    STD ? {
      name: "学生生活服务区与标准田径运动场",
      tag: "航点 4 / 4",
      transform: "scale(1.38) translate(-15%, 4%)",
      cap: "覆盖德育量化考评、后勤报修工单闭环、财务收缴对账与一卡通就餐服务，等保二级基线与 128 台办公软件正版化全面达标。"
    } : {
      name: "学生宿舍区与标准田径运动场",
      tag: "航点 4 / 4",
      transform: "scale(1.38) translate(-15%, 4%)",
      cap: "6 栋学生宿舍服务 3,890 名住校生，昨日归寝率 99.2%；毗邻标准田径场与明厨亮灶食堂，生活服务与安全态势全程可视。"
    }
  ];

  const REAL_VIEWS = [
    {
      title: "河源理工学校 · 校南门与中轴景观实景",
      sub: "东环路大学城校本部 · 国家级示范中职学校校门石碑与迎宾广场",
      img: "assets/campus-gate.jpg"
    },
    STD ? {
      title: "智能制造专业部 · 专业课程与校企协同教学现场",
      sub: "尚技楼专业课教学现场 · 校企双导师带教 · 过程考核与成绩回写全闭环",
      img: "assets/campus-lab.jpg"
    } : {
      title: "智能制造专业部 · 工业机器人与数控实训车间",
      sub: "尚技楼真实产线实训现场 · 双导师现场指导 · 实训安全准入 100% 联锁",
      img: "assets/campus-lab.jpg"
    }
  ];

  const IOT_MARKERS = STD ? [
    { left: 50, top: 76, label: "南门闸机 · 假条核验在线", cls: "blue" },
    { left: 19, top: 38, label: "专业教学 · 38 门课关联师资", cls: "" },
    { left: 39, top: 44, label: "教学楼群 · 118 班到课 97.6%", cls: "blue" },
    { left: 50, top: 22, label: "数据中台 · 5 大系统 100% 在线", cls: "blue" },
    { left: 69, top: 26, label: "后勤报修 · 按时闭环监测", cls: "" },
    { left: 77, top: 66, label: "一卡通汇集 · 14,820 条/日", cls: "" },
    { left: 78, top: 48, label: "等保二级 · 128 台正版化达标", cls: "blue" }
  ] : [
    { left: 50, top: 76, label: "南门闸机 · 12 通道在线", cls: "blue" },
    { left: 19, top: 38, label: "实训设备网关 · 98.4% 在线", cls: "" },
    { left: 39, top: 44, label: "智慧教室中控 · 118 间在线", cls: "blue" },
    { left: 50, top: 22, label: "10G 核心机房 · 负载 34%", cls: "blue" },
    { left: 69, top: 26, label: "宿舍人脸门禁 · 6 栋联动", cls: "" },
    { left: 77, top: 66, label: "能效电水监测 · AQI 42 优", cls: "" },
    { left: 78, top: 48, label: "周界高清球机 · 368 路全在线", cls: "blue" }
  ];

  // ---------- 产教融合区域飞线数据（总计 126 家企业 · 1,842 名实习生，与 SCHOOL 口径严格一致） ----------
  const INTERN_REGIONS = [
    { key: "河源高新区", label: "河源高新区", group: "local", x: 472, y: 222, side: "left", companies: 52, interns: 648, majors: "数控技术 / 工业机器人 / 电子技术 / 物联网" },
    { key: "源城区", label: "河源源城区", group: "county", x: 668, y: 158, side: "right", companies: 24, interns: 312, majors: "汽车维修 / 物流管理 / 电商直播 / 幼保康养" },
    { key: "东源县", label: "河源东源县", group: "county", x: 758, y: 242, side: "right", companies: 14, interns: 196, majors: "模具制造 / 高星级饭店 / 旅游服务 / 烹饪" },
    { key: "惠州", label: "惠州产业带", group: "gh", x: 676, y: 374, side: "right", companies: 8, interns: 118, majors: "电子信息 / 智能终端制造 / 机电技术" },
    { key: "深圳坪山", label: "深圳坪山", group: "sd", x: 548, y: 452, side: "right", companies: 12, interns: 264, majors: "新能源汽车三电 / 精密装配 / 工业自动化" },
    { key: "东莞", label: "东莞智造带", group: "sd", x: 382, y: 416, side: "left", companies: 11, interns: 238, majors: "电子装配 / 计算机网络 / 精密模具" },
    { key: "广州", label: "广州现代服务", group: "gh", x: 248, y: 334, side: "left", companies: 5, interns: 66, majors: "电子商务 / 直播运营 / 艺术设计" }
  ];
  const ORIGIN_PT = { x: 565, y: 108 };

  // 各路监控独立视角裁切（标准版同步替换超纲模块点位文案）
  const CAM_CROP = { CAM03: "teach", CAM04: "dorm", CAM05: "sports", CAM06: "canteen" };
  const camImg = c => (c.id === "CAM06" ? "assets/campus-3d.jpg" : c.img);
  const camCropAttr = c => (CAM_CROP[c.id] ? `data-cam-crop="${CAM_CROP[c.id]}"` : "");
  const camView = c => {
    if (!STD || !c) return c;
    if (c.id === "CAM02") return { ...c, name: "尚技楼 · 专业课程教学中心", zone: "尚技教学区", status: "在线", metric: "今日到课率 97.9% · 课程排期正常", alert: false };
    if (c.id === "CAM04") return { ...c, name: "学生生活与报修服务中心", zone: "生活服务区", status: "在线", metric: "后勤报修按时闭环 · 服务平稳", alert: false };
    return c;
  };

  // ---------- 实时动态池 ----------
  const rnd = DATA.makeRng(5150);
  const FEED_POOL = STD ? [
    () => ({ tag: "门禁", text: `校南门闸机 假条核验放行 · ${DATA.maskName(DATA.genName(rnd))} ${DATA.CLASSES[rnd.int(0, DATA.CLASSES.length - 1)].name}` }),
    () => ({ tag: "中台", text: `${rnd.pick(["办公 OA", "校园一卡通", "校园报修", "新生报名", "智慧门户"])} 增量数据同步完成 · 校验一致率 99.6%` }),
    () => ({ tag: "实习", text: `第 ${S.week} 周实习周记与在线测评提交 ${rnd.int(12, 28)} 份 · 合格率 96.4%` }),
    () => ({ tag: "财务", text: `收缴对账入账 ${rnd.int(4, 18)} 笔 · 财政非税通道实时回写` }),
    () => ({ tag: "德育", text: `${rnd.pick(["24数控1班", "25电商1班", "25幼保1班", "24机器人1班"])} 文明班晚间量化考核 · 优` })
  ] : [
    () => ({ tag: "门禁", text: `校南门闸机 假条核验放行 · ${DATA.maskName(DATA.genName(rnd))} ${DATA.CLASSES[rnd.int(0, DATA.CLASSES.length - 1)].name}` }),
    () => ({ tag: "实训", text: `${rnd.pick(DOMAIN.LABS).name} 第 9–10 节实训预约生效` }),
    () => ({ tag: "周记", text: `AI 实习周记初审完成 ${rnd.int(8, 24)} 篇 · 状态正常` }),
    () => ({ tag: "物联", text: `${rnd.pick(["尚技楼 2F", "崇德楼 305", "宿舍 4 栋", "实训楼 T301"])} 传感设备巡检在线` }),
    () => ({ tag: "德育", text: `${rnd.pick(["24数控1班", "25电商1班", "25幼保1班", "24机器人1班"])} 文明班晚间量化考核 · 优` })
  ];

  function seedFeed() {
    const items = [];
    const stdExcludeTypes = new Set(["未归寝", "心理关注", "安全隐患", "实习风险"]);
    const stdTitle = t => (STD ? String(t || "").replace(/实训中心\s*E\d+\s*工业机器人示教器故障/g, "崇德楼 305 多媒体投影设备故障") : t);
    DOMAIN.ALERTS.filter(a => !STD || !stdExcludeTypes.has(a.type)).forEach(a =>
      items.push({ t: a.time, tag: a.type, text: stdTitle(a.title), tone: a.level === "high" ? "accent" : a.level === "mid" ? "warn" : "", dept: a.dept })
    );
    if (!STD) {
      DOMAIN.RISKS.filter(r => r.status !== "closed").forEach(r => items.push({ t: r.time, tag: "AI周记", text: `${r.name} · ${r.company.replace(/有限公司|（河源）/g, "")} · 命中“${r.hits.join("、")}”`, tone: r.level === "high" ? "accent" : "warn", dept: r.dept }));
    } else {
      items.push({ t: `${today} 15:50`, tag: "中台", text: "5 大集成系统整点汇集 15,807 条 · 标准一致率 99.5%", tone: "" });
      items.push({ t: `${today} 15:18`, tag: "OA公文", text: "《2026-2027学年期末教学检查通知》完成签批送达", tone: "" });
      items.push({ t: `${today} 14:42`, tag: "财务", text: "今日学杂费与代收费日清对账完成 · 完成率 97.6%", tone: "" });
      items.push({ t: `${today} 13:20`, tag: "测评", text: "24数控1班 42 人完成第 14 周实习在线测评 · 合格率 97.6%", tone: "", dept: "智能制造专业部" });
    }
    DOMAIN.LEAVES.filter(l => l.gateAt).forEach(l => items.push({ t: l.gateAt, tag: "门禁", text: `${l.name} 假条核验${l.gate === "back" ? "返校" : "出校"} · ${l.cls}`, tone: "", dept: l.dept }));
    DOMAIN.REPAIRS.slice(0, 6).forEach(r => items.push({ t: r.time, tag: "报修", text: `${r.place} ${r.desc} · ${r.status}`, tone: r.overtime ? "warn" : "" }));
    st.feed = items.filter(i => i.t).sort((a, b) => b.t.localeCompare(a.t)).slice(0, 24);
  }

  // ---------- 舞台主骨架 ----------
  function skeleton() {
    return `
    <div class="ck-m-ctrl">
      <div class="ck-m-tabs">
        <button class="ck-m-btn on" data-screen="overview">综合总览</button>
        <button class="ck-m-btn" data-screen="teach">${STD ? "教学课程" : "教学实训"}</button>
        <button class="ck-m-btn" data-screen="intern">${STD ? "实习就业" : "产教实习"}</button>
        <button class="ck-m-btn" data-screen="safety">${STD ? "服务德育" : "安全德育"}</button>
      </div>
      <div class="ck-m-tip">${icon("smartphone-line")}<span>1920×1080 展厅大屏已等比适配，建议横屏查看更清晰</span></div>
    </div>
    <div class="ck-stage">
      <header class="ck-hd">
        <div class="ck-hd-l">
          <div class="ck-crest">${emblem(34)}</div>
          <div>
            <div class="ck-school">${esc(S.name)}</div>
            <div class="ck-school-sub">${esc(S.nationalTitle)} · ${esc(S.english)}</div>
          </div>
        </div>
        <div class="ck-hd-mid">
          <svg class="ck-canopy" viewBox="0 0 560 68" preserveAspectRatio="none" aria-hidden="true">
            <defs>
              <linearGradient id="ckCapBg" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stop-color="#1E5CA8" stop-opacity="0.46"/>
                <stop offset="100%" stop-color="#0B274D" stop-opacity="0.88"/>
              </linearGradient>
              <linearGradient id="ckCapRim" x1="0" y1="0" x2="1" y2="0">
                <stop offset="0%" stop-color="#3A8CE8" stop-opacity="0.1"/>
                <stop offset="22%" stop-color="#6AC8FF" stop-opacity="0.9"/>
                <stop offset="50%" stop-color="#B8E8FF" stop-opacity="1"/>
                <stop offset="78%" stop-color="#6AC8FF" stop-opacity="0.9"/>
                <stop offset="100%" stop-color="#3A8CE8" stop-opacity="0.1"/>
              </linearGradient>
            </defs>
            <path d="M 8 0 L 552 0 L 508 56 Q 498 65 480 65 L 80 65 Q 62 65 52 56 Z" fill="url(#ckCapBg)" stroke="rgba(94,178,255,0.34)" stroke-width="1"/>
            <path d="M 68 65 L 492 65" stroke="url(#ckCapRim)" stroke-width="2.2"/>
            <path d="M 18 14 L 46 50 M 542 14 L 514 50" stroke="rgba(104,194,255,0.45)" stroke-width="1.5"/>
          </svg>
          <h1 data-main-title>${SCREEN_TITLES.overview}</h1>
          <div class="ck-title-sub">${esc(S.term)} · 第 ${S.week} 周 · ${esc(S.title)}</div>
        </div>
        <div class="ck-hd-r">
          <div class="ck-clock">
            <b class="num" data-clock>16:30:00</b>
            <span>${today} 星期${WEEK[DATA.TODAY.getDay()]}</span>
          </div>
          <div class="ck-weather" title="河源市东环路大学城实时气象">
            ${icon("cloud-line")}<b class="num">21℃</b><span>河源</span>
          </div>
          <button class="ck-ctl-btn" data-welcome-btn title="设置来访单位欢迎横幅与隐私脱敏">
            ${icon("flag-line")}<span>来访迎宾</span>
          </button>
          <button class="ck-ctl-btn" data-tour-btn title="开启后每 15 秒自动巡展轮播，手动点击即暂停">
            ${icon("play-circle-line")}<span>自动轮播</span><em class="ck-tour-cd num hide" data-tour-cd>15s</em>
          </button>
          <button class="ck-ibtn" data-fs title="全屏投屏">${icon("fullscreen-line")}</button>
        </div>
      </header>

      <div class="ck-navrow">
        <div class="ck-nav-l">
          <span class="ck-live"><i></i>实时联动 <b class="num" data-upd>${nowStr()}</b></span>
          <span class="ck-kbd-hint">← / → 切屏</span>
        </div>
        <div class="ck-nav-mid">
          <nav class="ck-tabs" data-main-tabs>
            <button class="ck-tab on" data-screen="overview">${icon("home-5-line")}校园总览</button>
            <button class="ck-tab" data-screen="teach">${icon("book-open-line")}${STD ? "教学与课程运行" : "教学与智慧实训"}</button>
            <button class="ck-tab" data-screen="intern">${icon("briefcase-4-line")}${STD ? "实习与就业服务" : "产教融合与实习"}</button>
            <button class="ck-tab" data-screen="safety">${icon("shield-check-line")}${STD ? "校园服务与德育" : "校园安全与德育"}</button>
          </nav>
          <div class="ck-scheme-wrap" data-scheme-wrap>
            <button class="ck-scheme-btn" data-scheme="A">${icon("global-line")}方案 A · 3D航拍总览</button>
            <button class="ck-scheme-btn" data-scheme="B">${icon(STD ? "database-2-line" : "vidicon-line")}${STD ? "方案 B · 3D+数据中台" : "方案 B · 3D+监控物联"}</button>
            <button class="ck-scheme-btn" data-scheme="C">${icon("slideshow-line")}方案 C · 迎宾宣传剧场</button>
          </div>
        </div>
        <div class="ck-nav-r">
          <div class="ck-dept-box">
            ${icon("filter-3-line")}
            <select class="ck-dept-sel" data-dept-sel aria-label="专业部筛选">
              <option value="all">全校（5 个专业部）</option>
              ${DEPTS.map(d => `<option value="${d.key}">${esc(d.name)}</option>`).join("")}
            </select>
          </div>
          ${STD
            ? `<button class="ck-cms-link" data-go-hub title="前往 PC 后台数据中台与系统集成汇集">${icon("database-2-line")}<span>数据中台汇集</span></button>`
            : `<button class="ck-cms-link" data-go-cms title="前往 PC 后台宣传片与大屏总控">${icon("settings-3-line")}<span>去后台控屏</span></button>`}
        </div>
      </div>

      <div class="ck-welcome ${SCR.welcomeEnabled ? "" : "hide"}" data-welcome-bar>
        <div class="ck-welcome-l">${icon("flag-line")}<span data-welcome-org>${esc(SCR.welcomeOrg || "来访考察团")}</span></div>
        <div class="ck-welcome-text" data-welcome-text>${esc(SCR.welcomeText || `热烈欢迎各位领导莅临${S.name}考察指导`)}</div>
        <div class="ck-welcome-r">
          <span class="ck-mask-pill">${icon("eye-off-line")}视察脱敏已开启</span>
          <button class="ck-welcome-edit" data-welcome-btn>${icon("edit-line")}修改</button>
        </div>
      </div>

      <div class="ck-body" data-body></div>
      <div data-modal-host></div>
    </div>`;
  }

  // =========================================================
  // 方案 A：3D 航拍生态总览屏（标准版与完整版统一架构 · 柱形/扇形/条形/折线全图形化）
  // =========================================================
  function renderSchemeA(m) {
    // 顶部 6 张通透核心家底卡（标准版无痕替换为在岗实习生与数据中台集成）
    const assets = [
      { ico: "user-3-line", label: "在校学生", val: fmt(m.students), unit: "人", sub: STD ? `5 大专业部全覆盖` : `住校生 ${fmt(m.boarders)} 人` },
      { ico: "team-line", label: "教职工", val: fmt(m.teachers), unit: "人", sub: `班主任 ${S.headTeachers} 人` },
      { ico: "graduation-cap-line", label: "在招专业", val: m.majors, unit: "个", sub: `${m.enrollItems} 个招生项目` },
      { ico: "community-line", label: "教学班级", val: m.classes, unit: "个", sub: m.dept ? m.dept.short : "5 大专业部" },
      STD
        ? { ico: "briefcase-4-line", label: "在岗实习生", val: fmt(m.interns), unit: "人", sub: `合作企业 ${m.companies} 家` }
        : { ico: "flask-line", label: "实训室", val: m.labCount, unit: "间", sub: `${S.trainingBases} 个实训基地` },
      STD
        ? { ico: "database-2-line", label: "数据中台集成", val: "5", unit: "大系统", sub: "接口在线率 100%" }
        : { ico: "cpu-line", label: "实训设备", val: fmt(m.devices), unit: "台套", sub: "物联在线率 98.6%" }
    ];

    // 左 1：专业建设实心扇形图（5 大专业部在校生结构占比）
    const deptItems = DEPTS.map((d, i) => ({
      key: d.key, label: d.short, majors: d.majors.length,
      value: deptCount(d), color: DEPT_COLORS[i]
    }));
    const majorBody = `
      <div class="ck-donut-row">
        <div class="ck-donut-wrap">
          ${chart.pie({ items: deptItems, size: 118, dark: true })}
        </div>
        <div class="ck-dept-list">
          ${deptItems.map(d => `
            <div class="ck-dept-item ${st.dept === d.key ? "on" : ""}" data-pick-dept="${d.key}">
              <i style="background:${d.color}"></i>
              <span>${esc(d.label)}</span>
              <b class="num">${d.majors}专业</b>
              <em class="num">${Math.round(d.value / TOTAL_ENROLL * 100)}%</em>
            </div>`).join("")}
        </div>
      </div>`;

    // 左 2：教学运行折线面积图
    const attTrend = trend(m.classAtt, 301 + DEPTS.findIndex(d => d.key === m.k), 7, 6);
    const teachBody = `
      <div class="ck-mini-grid g3" style="margin-bottom:6px;">
        <div class="ck-mini-tile"><div class="ck-mini-l">今日到课率</div><div class="ck-mini-v"><b class="num">${m.classAtt}</b><small>%</small></div></div>
        <div class="ck-mini-tile"><div class="ck-mini-l">评教均分</div><div class="ck-mini-v"><b class="num">${m.evalScore}</b><small>分</small></div></div>
        ${STD
          ? `<div class="ck-mini-tile"><div class="ck-mini-l">成绩及格率</div><div class="ck-mini-v"><b class="num ck-ok">94.8</b><small>%</small></div></div>`
          : `<div class="ck-mini-tile"><div class="ck-mini-l">1+X 持证率</div><div class="ck-mini-v"><b class="num">${m.cert}</b><small>%</small></div></div>`}
      </div>
      <div style="font-size:11px;color:var(--ck-fg-2);margin-bottom:2px;">近 7 个教学日课堂到课率趋势</div>
      ${chart.line({ labels: schoolDays(7), width: 344, series: [{ name: "到课率", data: attTrend, color: "#58B8FF" }], height: 92, dark: true, unit: "%" })}`;

    // 左 3：柱形图（完整版：近 3 年竞赛获奖分组柱形图；标准版：5 大专业部招生计划与实际在校分组柱形图）
    const left3Body = STD ? `
      <div class="ck-chart-leg">
        <span><i style="background:#3B86E8"></i>招生计划</span>
        <span><i style="background:#4CE09A"></i>实际在校</span>
        <span style="margin-left:auto;">完成率 <b class="num ck-ok">${(TOTAL_ENROLL / TOTAL_PLAN * 100).toFixed(1)}%</b></span>
      </div>
      ${chart.bar({
        labels: DEPTS.map(d => d.short),
        width: 344, height: 118, dark: true, showVal: true,
        series: [
          { name: "招生计划", data: DEPTS.map(d => deptPlan(d)), color: "#3B86E8" },
          { name: "实际在校", data: DEPTS.map(d => deptCount(d)), color: "#4CE09A" }
        ]
      })}` : `
      <div class="ck-chart-leg">
        <span><i style="background:#F0B94A"></i>省级奖 <b class="num">${S.provincialAwards}</b></span>
        <span><i style="background:#4EA8FF"></i>市级奖 <b class="num">${S.cityAwards}</b></span>
        <span><i style="background:#3AD1C5"></i>校级奖 <b class="num">${S.schoolAwards}</b></span>
      </div>
      ${chart.bar({
        labels: ["2024年", "2025年", "2026年"],
        width: 344, height: 118, dark: true, showVal: true,
        series: [
          { name: "省级奖", data: [8, 12, 16], color: "#F0B94A" },
          { name: "市级奖", data: [34, 42, 52], color: "#4EA8FF" },
          { name: "校级奖", data: [78, 96, 112], color: "#3AD1C5" }
        ]
      })}`;

    // 右 1：学生管理与德育量化柱形图
    const deptMoralScores = [94.6, 93.4, 92.8, 94.1, 95.2];
    const stuBody = `
      <div class="ck-mini-grid g3" style="margin-bottom:6px;">
        <div class="ck-mini-tile"><div class="ck-mini-l">今日到校率</div><div class="ck-mini-v"><b class="num ck-hi">${m.attendance}</b><small>%</small></div></div>
        ${STD
          ? `<div class="ck-mini-tile"><div class="ck-mini-l">德育优良率</div><div class="ck-mini-v"><b class="num ck-ok">96.8</b><small>%</small></div></div>`
          : `<div class="ck-mini-tile"><div class="ck-mini-l">昨日归寝率</div><div class="ck-mini-v"><b class="num ck-ok">${S.dormReturnRate}</b><small>%</small></div></div>`}
        <div class="ck-mini-tile ${m.leaveOver > 0 ? "warn" : ""}"><div class="ck-mini-l">假条在途</div><div class="ck-mini-v"><b class="num">${m.leaveOut + m.leavePending}</b><small>条</small></div></div>
      </div>
      <div style="font-size:11px;color:var(--ck-fg-2);margin-bottom:2px;">5 大专业部德育量化均分对比（满分 100）</div>
      ${chart.bar({
        labels: DEPTS.map(d => d.short),
        width: 344, height: 96, dark: true, showVal: true, min: 86, max: 100, colors: DEPT_COLORS,
        series: [{ name: "德育均分", data: deptMoralScores }]
      })}`;

    // 右 2：毕业生去向结构实心扇形图
    const empSlices = [
      { label: "河源本地就业", value: 52.0, color: "#4EA8FF" },
      { label: "珠三角就业", value: 26.0, color: "#3AD1C5" },
      { label: "贯通/三二升学", value: 18.4, color: "#F0B94A" },
      { label: "跟进落实中", value: 3.6, color: "#4A668A" }
    ];
    const empBody = `
      <div class="ck-donut-row">
        <div class="ck-donut-wrap">
          ${chart.pie({ items: empSlices, size: 112, dark: true })}
        </div>
        <div class="ck-dept-list" style="gap:5px;">
          ${empSlices.map(s => `
            <div class="ck-dept-item" style="cursor:default;padding:2px 4px;">
              <i style="background:${s.color}"></i>
              <span>${s.label}</span>
              <b class="num">${s.value}%</b>
            </div>`).join("")}
          <div style="display:flex;justify-content:space-between;font-size:11px;padding:4px 6px;border-radius:4px;background:rgba(20,58,110,.55);border:1px solid rgba(76,148,232,.26);margin-top:2px;">
            <span>就业率 <b class="num ck-hi">${m.employment}%</b></span>
            <span>对口率 <b class="num ck-ok">${m.match}%</b></span>
          </div>
        </div>
      </div>`;

    // 右 3：水平条形图（完整版：校园安全态势条形指标；标准版：数据中台·财务·报修·等保合规运行条形图）
    const R = DOMAIN.REPAIRS;
    const ontimeVal = +((1 - R.filter(r => r.overtime).length / Math.max(1, R.length)) * 100).toFixed(1);
    const safeWarn = !STD && m.highAlerts.length >= 4;
    const right3Body = STD ? `
      <div class="ck-safe-top" style="margin-bottom:8px;padding:6px 10px;">
        <div style="display:flex;align-items:center;gap:6px;font-size:12px;color:#EAF4FF;">
          ${icon("shield-check-line")}<span>等保二级基线达标 · 正版化 128 台</span>
        </div>
        <span class="ck-safe-pill">合规</span>
      </div>
      ${bars([
        { label: "中台数据一致率", value: 99.5, display: "99.5%", tone: "ok" },
        { label: "OA 公文按期办结", value: 98.2, display: "98.2%", tone: "" },
        { label: "财务收费完成率", value: 97.6, display: "97.6%", tone: "gold" },
        { label: "后勤报修按时率", value: ontimeVal, display: ontimeVal + "%", tone: "ok" }
      ], 100)}` : `
      <div class="ck-safe-top ${safeWarn ? "warn" : ""}" style="margin-bottom:8px;padding:6px 10px;">
        <div style="display:flex;align-items:center;gap:6px;font-size:12px;color:#EAF4FF;">
          ${icon("shield-check-line")}<span>校园安全运行态势</span>
        </div>
        <span class="ck-safe-pill" data-screen="safety" style="cursor:pointer;">待处置 ${m.openAlerts.length} 项 →</span>
      </div>
      ${bars([
        { label: `视频监控 (${S.cameras}路)`, value: 100, display: "100%", tone: "ok" },
        { label: `智威门禁 (${S.gates}处)`, value: 99.6, display: "99.6%", tone: "" },
        { label: "宿舍归寝核验率", value: S.dormReturnRate, display: S.dormReturnRate + "%", tone: "ok" },
        { label: "隐患按时整改率", value: 95.8, display: "95.8%", tone: m.highAlerts.length ? "warn" : "ok" }
      ], 100)}`;

    // 中央 3D 校园浮标 + 悬浮楼宇详情卡
    const pinsHtml = BUILDINGS.map(b => {
      const als = m.openAlerts.filter(b.alertMatch);
      const isOn = st.selectedBld === b.key;
      return `
        <button class="ck-bpin ${isOn ? "on" : ""} ${als.length ? "has-alert" : ""}" data-bpin="${b.key}" style="left:${b.left}%;top:${b.top}%;">
          <span class="ck-bpin-tag">
            ${icon(b.icon)}<span>${esc(b.name)}</span>
            ${als.length ? `<i class="ck-bpin-alertdot" title="${als.length} 条待处置事项"></i>` : ""}
          </span>
          <span class="ck-bpin-stem"></span>
          <span class="ck-bpin-dot"></span>
        </button>`;
    }).join("");

    let bcardHtml = "";
    if (st.selectedBld) {
      const b = BUILDINGS.find(x => x.key === st.selectedBld);
      if (b) {
        const als = m.openAlerts.filter(b.alertMatch);
        bcardHtml = `
          <div class="ck-bcard">
            <div class="ck-bcard-thumb">
              <img src="${b.img}" alt="${esc(b.name)}">
              <span>${esc(b.name.split(" · ")[0])}</span>
            </div>
            <div class="ck-bcard-mid">
              <div class="ck-bcard-hd"><b>${esc(b.name)}</b><span>${esc(b.sub)}</span></div>
              <div class="ck-bcard-stats">
                ${b.stats(m).map(([k, v, w]) => `<div class="${w ? "warn" : ""}"><span>${k}</span><strong class="num">${v}</strong></div>`).join("")}
              </div>
            </div>
            <div class="ck-bcard-r">
              <button class="ck-bcard-close" data-close-bcard title="收起">${icon("close-line")}</button>
              ${als.length
                ? `<div class="ck-bcard-al">${lvTag(als[0].level)}<span class="ellipsis">${esc(mask(als[0].title))}</span></div>`
                : `<div class="ck-bcard-ok">${icon("checkbox-circle-line")}<span>本楼宇当前运行平稳，无未处置事项</span></div>`}
              <div class="ck-bcard-btns">
                <button class="ck-btn-sm pri" data-open-cam="${b.camId}">${icon("vidicon-line")}查看实景</button>
                <button class="ck-btn-sm" data-scheme="C">${icon("play-circle-line")}播宣传片</button>
              </div>
            </div>
          </div>`;
      }
    }

    return `
      <div class="ck-grid-3">
        <div class="ck-col">
          ${panel("专业建设与规模分布", majorBody, { icon: "pie-chart-2-line", extra: `<span class="ck-tagline">${m.dept ? esc(m.dept.short) : "扇形占比 · 可点击联动"}</span>`, flex: 1.04 })}
          ${panel("教学运行趋势", teachBody, { icon: "line-chart-line", extra: `<span class="ck-tagline">${STD ? "教务 · 评教 · 成绩" : "教务 · 评教 · 考证"}</span>`, flex: 1.04 })}
          ${panel(STD ? "专业部招生与在校对比" : "近 3 年技能竞赛获奖", left3Body, { icon: STD ? "bar-chart-2-line" : "trophy-line", extra: `<span class="ck-tagline">${STD ? "分组柱形对比" : `累计 <b class="num">${S.provincialAwards + S.cityAwards + S.schoolAwards}</b> 项`}</span>`, flex: 1.02 })}
        </div>
        <div class="ck-mid">
          <div class="ck-asset-strip">
            ${assets.map(a => `
              <div class="ck-asset-card">
                <div class="ck-asset-ico">${icon(a.ico)}</div>
                <div class="ck-asset-info">
                  <div class="ck-asset-l">${a.label}</div>
                  <div class="ck-asset-v"><b class="num">${a.val}</b><small>${a.unit}</small></div>
                  <div class="ck-asset-s">${a.sub}</div>
                </div>
              </div>`).join("")}
          </div>
          <div class="ck-3d-stage">
            <div class="ck-3d-media">
              <img class="ck-3d-img" src="assets/campus-3d.jpg" alt="河源理工学校 3D 航拍校园全景">
              <div class="ck-3d-vignette"></div>
            </div>
            <div class="ck-3d-hud-tl">
              <span class="ck-hud-pill">${icon("map-pin-2-line")}${esc(S.campus)}</span>
              ${m.openAlerts.length ? `<span class="ck-hud-pill warn">${icon("alarm-warning-line")}待处置事项 <b class="num">${m.openAlerts.length}</b> 项</span>` : ""}
            </div>
            <div class="ck-pin-layer">${pinsHtml}</div>
            ${bcardHtml || `<div class="ck-3d-tip">${icon("compass-3-line")}点击校园内任意楼宇浮标，查看实景画面与实时运行指标</div>`}
          </div>
        </div>
        <div class="ck-col">
          ${panel("学生管理与德育态势", stuBody, { icon: "bar-chart-box-line", extra: `<span class="ck-tagline">${STD ? "考勤 · 德育 · 假条" : "考勤 · 宿管 · 德育"}</span>`, flex: 1.04 })}
          ${panel("毕业生去向与就业服务", empBody, { icon: "pie-chart-2-line", extra: `<span class="ck-tagline">2026–2027 届扇形分析</span>`, flex: 1.04 })}
          ${panel(STD ? "中台 · 财务与合规运行" : "校园安全运行态势", right3Body, { icon: "shield-check-line", extra: `<span class="ck-tagline">${STD ? "等保二级 · 128正版化" : "监控 · 门禁 · 整改"}</span>`, flex: 1.00 })}
        </div>
      </div>
      <div class="ck-foot-bar">
        <div class="ck-foot-title">${icon("dashboard-3-line")}<span>校园运行总览</span></div>
        <div class="ck-foot-items">
          <div class="ck-foot-item"><div class="ck-foot-ico">${icon("landscape-line")}</div><div><span>校园占地面积</span><b class="num">${S.areaMu}<small>亩</small></b></div></div>
          <div class="ck-foot-item"><div class="ck-foot-ico">${icon("building-4-line")}</div><div><span>总建筑面积</span><b class="num">${S.buildArea}</b></div></div>
          <div class="ck-foot-item"><div class="ck-foot-ico">${icon("sparkling-line")}</div><div><span>绿化覆盖率</span><b class="num">${S.greenRate}</b></div></div>
          <div class="ck-foot-item"><div class="ck-foot-ico">${icon("building-2-line")}</div><div><span>在用建筑楼栋</span><b class="num">${S.buildings}<small>栋</small></b></div></div>
        </div>
        <button class="ck-foot-cta" data-scheme="C">${icon("play-circle-line")}<span>打开宣传片剧场</span></button>
      </div>`;
  }

  // =========================================================
  // 方案 B：3D 实景 + 监控物联屏（标准版：3D 实景 + 数据中台汇集屏）
  // =========================================================
  function renderSchemeB(m) {
    // 左 1：学校基本概况
    const baseBody = `
      <div style="display:flex;align-items:center;gap:10px;padding:7px 10px;border-radius:5px;background:rgba(24,68,128,.32);border:1px solid rgba(84,158,240,.28);margin-bottom:8px;">
        <div style="width:36px;height:36px;border-radius:6px;background:rgba(56,144,240,.22);display:grid;place-items:center;color:#7CD0FF;font-size:20px;flex:none;">${icon("school-line")}</div>
        <div>
          <div style="font-size:13px;font-weight:600;color:#fff;">${S.founded} 年创办 · ${S.historyYears} 年办学历史</div>
          <div style="font-size:11px;color:#9BBBE0;">${esc(S.nationalTitle)} · 占地 ${S.areaMu} 亩</div>
        </div>
      </div>
      <div class="ck-mini-grid g2">
        <div class="ck-mini-tile"><div class="ck-mini-l">在校学生</div><div class="ck-mini-v"><b class="num">${fmt(m.students)}</b><small>人</small></div></div>
        <div class="ck-mini-tile"><div class="ck-mini-l">教职工</div><div class="ck-mini-v"><b class="num">${fmt(m.teachers)}</b><small>人</small></div></div>
        <div class="ck-mini-tile"><div class="ck-mini-l">在招专业</div><div class="ck-mini-v"><b class="num ck-hi">${m.majors}</b><small>个</small></div></div>
        ${STD
          ? `<div class="ck-mini-tile"><div class="ck-mini-l">教学班级</div><div class="ck-mini-v"><b class="num">${m.classes}</b><small>个</small></div></div>`
          : `<div class="ck-mini-tile"><div class="ck-mini-l">实训室 / 基地</div><div class="ck-mini-v"><b class="num">${m.labCount}</b><small>间</small></div></div>`}
      </div>`;

    // 左 2：师生结构实心扇形图
    const totalPop = m.students + m.teachers;
    const dayStu = Math.max(0, m.students - m.boarders);
    const structSlices = STD ? [
      { label: "在校学习生", value: m.onCampus, color: "#4EB8FF" },
      { label: "在岗实习生", value: m.interns, color: "#3AD1C5" },
      { label: "教职工", value: m.teachers, color: "#F0B94A" }
    ] : [
      { label: "住校学生", value: m.boarders, color: "#4EB8FF" },
      { label: "走读学生", value: dayStu, color: "#3AD1C5" },
      { label: "教职工", value: m.teachers, color: "#F0B94A" }
    ];
    const structBody = `
      <div class="ck-donut-row">
        <div class="ck-donut-wrap">
          ${chart.pie({ items: structSlices, size: 110, dark: true })}
        </div>
        <div class="ck-dept-list">
          ${structSlices.map(s => `
            <div class="ck-dept-item" style="cursor:default;">
              <i style="background:${s.color}"></i>
              <span>${s.label}</span>
              <b class="num">${fmt(s.value)}</b>
              <em class="num">${(s.value / totalPop * 100).toFixed(1)}%</em>
            </div>`).join("")}
          <div class="ck-dept-item" style="cursor:default;">
            <i style="background:#6E8BFF"></i>
            <span>${STD ? "招生项目数" : "在岗实习生"}</span>
            <b class="num">${STD ? m.enrollItems + " 项" : fmt(m.interns)}</b>
            <em class="num">${STD ? "5部" : Math.round(m.interns / Math.max(1, m.students) * 100) + "%"}</em>
          </div>
        </div>
      </div>`;

    // 左 3：重点专业在校规模 TOP 5 水平条形图
    const keyMajors = [
      { label: "数控技术应用", value: Math.round(920 * m.sh), tone: "gold" },
      { label: "新能源汽车维修", value: Math.round(860 * m.sh), tone: "" },
      { label: "计算机网络技术", value: Math.round(740 * m.sh), tone: "" },
      { label: "工业机器人技术", value: Math.round(680 * m.sh), tone: "ok" },
      { label: "电子商务与直播", value: Math.round(640 * m.sh), tone: "" }
    ];
    const majorBarBody = bars(keyMajors.map(km => ({
      label: km.label, value: km.value, display: fmt(km.value) + " 人", tone: km.tone
    })), undefined, false);

    // 中央主视角（支持 4 种模式切换）
    let stageInner = "";
    if (st.persp === "3d") {
      stageInner = `
        <div class="ck-3d-media">
          <img class="ck-3d-img" src="assets/campus-3d.jpg" alt="3D 校园全景">
          <div class="ck-3d-vignette"></div>
        </div>
        <div class="ck-pin-layer">
          ${BUILDINGS.map(b => {
            const als = m.openAlerts.filter(b.alertMatch);
            return `<button class="ck-bpin ${als.length ? "has-alert" : ""}" data-open-cam="${b.camId}" style="left:${b.left}%;top:${b.top}%;">
              <span class="ck-bpin-tag">${icon(b.icon)}<span>${esc(b.name.split(" · ")[0])}</span>${als.length ? `<i class="ck-bpin-alertdot"></i>` : ""}</span>
              <span class="ck-bpin-stem"></span><span class="ck-bpin-dot"></span>
            </button>`;
          }).join("")}
        </div>
        <div class="ck-3d-tip">${icon("vidicon-line")}点击楼宇浮标或右侧 6 路视频墙，调取高清实景巡检画面</div>`;
    } else if (st.persp === "cruise") {
      const stop = CRUISE_STOPS[st.cruiseIdx % CRUISE_STOPS.length];
      stageInner = `
        <div class="ck-3d-media">
          <img class="ck-3d-img" data-cruise-img src="assets/campus-3d.jpg" style="transform:${stop.transform};" alt="全景巡航视角">
          <div class="ck-3d-vignette"></div>
        </div>
        <div class="ck-cruise-hud" data-cruise-hud>
          <div>
            <div class="ck-cruise-tag">${icon("compass-3-line")}全景自动漫游 · ${stop.tag}</div>
            <div class="ck-cruise-title">${stop.name}</div>
            <div class="ck-cruise-cap">${stop.cap}</div>
          </div>
          <div class="ck-cruise-dots">
            ${CRUISE_STOPS.map((cs, i) => `<button class="ck-cruise-dot ${i === st.cruiseIdx ? "on" : ""}" data-cruise-i="${i}">${i + 1}</button>`).join("")}
          </div>
        </div>`;
    } else if (st.persp === "real") {
      const rv = REAL_VIEWS[st.realIdx % REAL_VIEWS.length];
      stageInner = `
        <div class="ck-3d-media">
          <img class="ck-3d-img" src="${rv.img}" alt="${esc(rv.title)}">
          <div class="ck-3d-vignette"></div>
        </div>
        <div class="ck-real-bar">
          <div>
            <div style="font-size:15px;font-weight:600;color:#fff;">${esc(rv.title)}</div>
            <div style="font-size:12px;color:#A8C8EC;margin-top:2px;">${esc(rv.sub)}</div>
          </div>
          <div class="ck-real-thumbs">
            ${REAL_VIEWS.map((v, i) => `
              <button class="ck-real-th ${i === st.realIdx ? "on" : ""}" data-real-i="${i}">
                <img src="${v.img}" alt="${esc(v.title)}">
                <span>${i === 0 ? "校南门实景" : (STD ? "专业教学实景" : "实训车间实景")}</span>
              </button>`).join("")}
          </div>
        </div>`;
    } else {
      stageInner = `
        <div class="ck-3d-media">
          <img class="ck-3d-img" src="assets/campus-3d.jpg" style="filter:saturate(0.82) brightness(0.86);" alt="${STD ? "数据中台节点分布视图" : "物联设备分布视图"}">
          <div class="ck-3d-vignette"></div>
        </div>
        ${IOT_MARKERS.map(mk => `
          <div class="ck-iot-dot ${mk.cls}" style="left:${mk.left}%;top:${mk.top}%;"><i></i><span>${mk.label}</span></div>`).join("")}
        <div class="ck-3d-tip">${icon(STD ? "database-2-line" : "cpu-line")}${STD ? "5 大既有系统接口 100% 在线 · 今日数据中台汇集 15,807 条 · 标准一致率 99.5%" : "全校物联感知终端 4,152 个 · 设备在线率 98.6% · 10G 骨干网运行正常"}</div>`;
    }

    const perspBtns = [
      ["3d", "global-line", "3D 校园"],
      ["cruise", "compass-3-line", "全景巡航"],
      ["real", "landscape-line", "实景风貌"],
      ["iot", STD ? "database-2-line" : "cpu-line", STD ? "中台节点" : "物联分布"]
    ];

    // 中央底部左：完整版=物联设备状态；标准版=数据中台 5 大系统集成汇集
    const hubs = [
      ["办公 OA", "426/日", "99.6%"],
      ["一卡通", "1.48万", "99.8%"],
      ["校园报修", "64/日", "99.4%"],
      ["新生报名", "185/日", "98.9%"],
      ["智慧门户", "312/日", "99.9%"]
    ];
    const botLeftBody = STD ? `
      <div class="ck-iot-row" style="gap:10px;">
        <div class="ck-donut-wrap">
          ${chart.donut({
            items: [{ label: "一致", value: 99.5, color: "#4AD991" }, { label: "待洗", value: 0.5, color: "rgba(255,255,255,0.08)" }],
            size: 86, thickness: 10, center: ["99.5%", "一致率"], dark: true
          })}
        </div>
        <div class="ck-std-hub-grid">
          ${hubs.map(([n, c, q]) => `
            <div class="ck-std-hub-chip">
              <div class="t"><span class="ellipsis">${n}</span><i></i></div>
              <div class="v num">${c}</div>
              <div class="s">校验 ${q}</div>
            </div>`).join("")}
        </div>
      </div>` : `
      <div class="ck-iot-row" style="gap:10px;">
        <div class="ck-donut-wrap">
          ${chart.donut({
            items: [{ label: "在线", value: 98.6, color: "#4AD991" }, { label: "离线", value: 1.4, color: "rgba(255,255,255,0.08)" }],
            size: 86, thickness: 10, center: ["98.6%", "在线率"], dark: true
          })}
        </div>
        <div class="ck-iot-cards c2">
          <div class="ck-iot-card"><div class="h">${icon("computer-line")}多媒体教室</div><div class="v num">118<small>间 · 99.2%</small></div></div>
          <div class="ck-iot-card"><div class="h">${icon("robot-2-line")}实训设备</div><div class="v num">${fmt(S.devices)}<small>台 · 98.4%</small></div></div>
          <div class="ck-iot-card"><div class="h">${icon("server-line")}信息化终端</div><div class="v num">1,174<small>台 · 98.8%</small></div></div>
          <div class="ck-iot-card"><div class="h">${icon("global-line")}10G 校园网</div><div class="v num">10.0<small>Gbps 正常</small></div></div>
        </div>
      </div>`;

    // 中央底部右：竖向柱形图（完整版：近 7 日通行量与在训量；标准版：近 7 日中台数据汇集量万条/日）
    const R = DOMAIN.REPAIRS;
    const ontime = ((1 - R.filter(r => r.overtime).length / Math.max(1, R.length)) * 100).toFixed(1);
    const botRightBody = STD ? `
      <div class="ck-chart-leg" style="margin-bottom:2px;">
        <span><i style="background:#4EA8FF"></i>历史日汇集</span>
        <span><i style="background:#F0B94A"></i>今日 15.8 万条</span>
        <span style="margin-left:auto;">累计主数据 <b class="num ck-gold">464.3 万</b></span>
      </div>
      ${chart.bar({
        labels: ["11/28", "11/29", "11/30", "12/01", "12/02", "12/03", "今日"],
        width: 460, height: 120, dark: true, showVal: true, unit: "万",
        colors: ["#3E92EB", "#3E92EB", "#4EA8FF", "#4EA8FF", "#4EA8FF", "#58B8FF", "#F0B94A"],
        series: [{ name: "汇集量", data: [14.2, 13.8, 15.1, 16.4, 15.9, 16.8, 15.8] }]
      })}` : `
      <div class="ck-chart-leg" style="margin-bottom:2px;">
        <span><i style="background:#4EA8FF"></i>闸机通行(千人次)</span>
        <span><i style="background:#3AD1C5"></i>在训人天(百人)</span>
        <span style="margin-left:auto;">报修按时 <b class="num ck-ok">${ontime}%</b></span>
      </div>
      ${chart.bar({
        labels: schoolDays(7),
        width: 460, height: 120, dark: true, showVal: true,
        series: [
          { name: "闸机通行(千)", data: [11.8, 12.2, 12.5, 11.9, 12.9, 12.4, 12.7], color: "#4EA8FF" },
          { name: "在训人天(百)", data: [13.2, 13.8, 14.1, 13.5, 14.6, 13.9, 14.2], color: "#3AD1C5" }
        ]
      })}`;

    // 右 1：课程与考勤（今日）折线面积图
    const courseTrend = trend(m.classAtt, 610, 7, 5);
    const courseBody = `
      <div class="ck-mini-grid g3" style="margin-bottom:6px;">
        <div class="ck-mini-tile"><div class="ck-mini-l">今日课节</div><div class="ck-mini-v"><b class="num">312</b><small>节</small></div></div>
        <div class="ck-mini-tile"><div class="ck-mini-l">今日到课率</div><div class="ck-mini-v"><b class="num ck-hi">${m.classAtt}</b><small>%</small></div></div>
        <div class="ck-mini-tile"><div class="ck-mini-l">到校出勤率</div><div class="ck-mini-v"><b class="num ck-ok">${m.attendance}</b><small>%</small></div></div>
      </div>
      ${chart.line({ labels: schoolDays(7), width: 384, series: [{ name: "到课率", data: courseTrend, color: "#4AD991" }], height: 86, dark: true, unit: "%" })}`;

    // 右 2：6 路校园实景视频墙
    const cams = (SCR.cameras || []).map(camView);
    const camWallBody = `
      <div class="ck-cam-grid">
        ${cams.slice(0, 6).map(c => `
          <button class="ck-cam-tile ${c.alert ? "alert" : ""}" ${camCropAttr(c)} data-open-cam="${c.id}" title="点击放大查看 ${esc(c.name)}">
            <img src="${camImg(c)}" alt="${esc(c.name)}">
            <span class="ck-cam-live"><i></i>${c.alert ? "预警" : "LIVE"}</span>
            <span class="ck-cam-play">${icon("play-circle-line")}</span>
            <span class="ck-cam-cap">${esc(c.name)}</span>
          </button>`).join("")}
      </div>`;

    // 右 3：水平条形图（完整版：预警与服务态势；标准版：7 项建设需求运行达标率）
    const devAl = m.openAlerts.filter(a => a.type === "报修超时").length;
    const secAl = m.openAlerts.filter(a => a.type === "未归寝" || a.type === "安全隐患").length;
    const svcOver = R.filter(r => r.overtime && r.status !== "已完成").length;
    const svcBody = STD ? bars([
      { label: "学生综合与教务", value: 100, display: "已上线", tone: "ok" },
      { label: "实习测评与通讯", value: 96.4, display: "96.4%", tone: "" },
      { label: "5大系统数据汇集", value: 99.5, display: "99.5%", tone: "ok" },
      { label: "财务收缴与对账", value: 97.6, display: "97.6%", tone: "gold" },
      { label: "正版化与等保二级", value: 100, display: "128台", tone: "ok" }
    ], 100) : `
      <div class="ck-svc-shield">
        <div class="ck-svc-rows">
          <div class="ck-svc-r"><span>物联设备告警</span><b class="num ${devAl ? "ck-or" : "ck-ok"}">${devAl} 条</b></div>
          <div class="ck-svc-r"><span>安防与归寝预警</span><b class="num ${secAl ? "ck-or" : "ck-ok"}">${secAl} 条</b></div>
          <div class="ck-svc-r"><span>后勤超时工单</span><b class="num ${svcOver ? "ck-or" : "ck-ok"}">${svcOver} 单</b></div>
        </div>
        <div class="ck-svc-badge ${m.highAlerts.length >= 4 ? "warn" : ""}">
          ${icon("shield-check-line")}
          <b>${m.highAlerts.length >= 4 ? "安全有序 · 关注中" : "校园运行安全稳定"}</b>
        </div>
      </div>`;

    return `
      <div class="ck-grid-b">
        <div class="ck-col">
          ${panel("学校基本概况", baseBody, { icon: "building-2-line", extra: `<span class="ck-tagline">省高水平建设单位</span>`, flex: 0.96 })}
          ${panel("师生结构分布", structBody, { icon: "pie-chart-2-line", extra: `<span class="ck-tagline">总计 <b class="num">${fmt(totalPop)}</b> 人</span>`, flex: 0.98 })}
          ${panel("重点专业在校规模 TOP 5", majorBarBody, { icon: "bar-chart-box-line", extra: `<span class="ck-tagline">${m.majors} 专业 · 条形排行</span>`, flex: 1.12 })}
        </div>
        <div class="ck-mid">
          <div class="ck-3d-stage">
            <div class="ck-3d-hud-tl">
              <span class="ck-hud-pill">${icon("live-line")}${STD ? "实景中台主视角" : "实景物联主视角"} · ${perspBtns.find(p => p[0] === st.persp)[2]}</span>
            </div>
            ${stageInner}
            <div class="ck-persp-rail">
              ${perspBtns.map(([k, ic, lb]) => `
                <button class="ck-persp-btn ${st.persp === k ? "on" : ""}" data-persp="${k}">
                  ${icon(ic)}<span>${lb}</span>
                </button>`).join("")}
            </div>
          </div>
          <div class="ck-b-bottom cols2">
            ${panel(STD ? "数据中台 · 5 大系统集成汇集" : "设备运行状态（物联感知）", botLeftBody, { icon: STD ? "database-2-line" : "cpu-line", extra: `<span class="ck-tagline">${STD ? "5大系统 100% 在线" : "实时心跳监测 · 正常"}</span>` })}
            ${panel(STD ? "近 7 日中台数据汇集量（万条/日）" : "近 7 日校园通行与实训柱形图", botRightBody, { icon: "bar-chart-2-line", extra: `<span class="ck-tagline">${STD ? "每日自动汇集" : "日均 1.24 万通行"}</span>` })}
          </div>
        </div>
        <div class="ck-col">
          ${panel("课程与考勤（今日）", courseBody, { icon: "book-open-line", extra: `<span class="ck-tagline">第 ${S.week} 周</span>`, flex: 0.88 })}
          ${panel("校园实景视频墙（6 路）", camWallBody, { icon: "vidicon-line", extra: `<span class="ck-tagline">在线 <b class="num ck-ok">${S.cameras}</b> 路 · 点击放大</span>`, flex: 1.38, top: true })}
          ${panel(STD ? "核心需求模块运行达标率" : "智慧服务与预警", svcBody, { icon: "shield-check-line", extra: `<span class="ck-tagline">${STD ? "7 项需求全覆盖" : "跨端联动"}</span>`, flex: 0.86 })}
        </div>
      </div>`;
  }

  // =========================================================
  // 方案 C：迎宾接待 · 宣传片剧场屏
  // =========================================================
  function getActiveVideo() {
    const vids = SCR.videos || [];
    return vids.find(v => v.id === st.vidId) || vids.find(v => v.isDefault) || vids[0];
  }
  function getVideoChapter(vid, sec) {
    const chs = (vid && vid.chapters) || [];
    if (!chs.length) return { idx: 0, chap: { t: "00:00", title: vid ? vid.title : "", img: "assets/campus-gate.jpg", cap: vid ? vid.summary : "" } };
    let idx = 0;
    for (let i = 0; i < chs.length; i++) {
      if (sec >= parseSec(chs[i].t)) idx = i;
    }
    return { idx, chap: chs[idx] };
  }

  function renderSchemeC() {
    const P = DOMAIN.PORTAL.siteConfig;
    const vids = SCR.videos || [];
    const vid = getActiveVideo();
    const totalSec = parseSec(vid.duration);
    if (st.vidSec >= totalSec) st.vidSec = 0;
    const { idx: cIdx, chap } = getVideoChapter(vid, st.vidSec);
    st.vidChapIdx = cIdx;
    const pct = Math.min(100, (st.vidSec / Math.max(1, totalSec)) * 100);

    // 左 1：校训与 1366 校园文化墙
    const cultureBody = `
      <div class="ck-motto-box">
        <div class="ck-motto-k">河源理工学校 · 校训</div>
        <div class="ck-motto-v">${esc(P.motto || "精益求精")}</div>
        <div class="ck-motto-p">“${esc(P.philosophy || "品质成就人生，技能改变命运")}”</div>
        <div class="ck-motto-g">育人目标：${esc(P.goal || "人品佳、就好业、上大学")} · 1366 育人体系</div>
      </div>
      <div class="ck-culture-grid">
        <div class="ck-culture-item"><span>校风</span><b>${esc(P.schoolSpirit || "崇德尚技")}</b></div>
        <div class="ck-culture-item"><span>教风</span><b>${esc(P.teachStyle || "厚生乐教")}</b></div>
        <div class="ck-culture-item"><span>学风</span><b>${esc(P.studyStyle || "善学笃行")}</b></div>
      </div>`;

    // 左 2：国家级示范校与荣誉殿堂
    const honors = [
      ["国家中等职业教育改革发展示范学校", "教育部、人社部、财政部联合验收"],
      ["广东省高水平中职学校建设单位", "省高水平专业群与智慧校园建设"],
      ["广东省重点中等职业学校", "粤东北职业教育排头兵 · 600 亩校园"],
      [`省级以上技能大赛获奖 ${S.provincialAwards} 项`, `市级获奖 ${S.cityAwards} 项 · 校级 ${S.schoolAwards} 项`]
    ];
    const honorBody = `
      <div class="ck-honor-list">
        ${honors.map(([t, s]) => `
          <div class="ck-honor-item">
            ${icon("trophy-line")}
            <div><b>${t}</b><span>${s}</span></div>
          </div>`).join("")}
      </div>`;

    // 右 1：选片播放列表（4 部）
    const vlistBody = `
      <div class="ck-vlist">
        ${vids.map(v => `
          <button class="ck-vcard ${v.id === vid.id ? "on" : ""}" data-pick-vid="${v.id}">
            <div class="ck-vcard-th">
              <img src="${v.cover}" alt="${esc(v.title)}">
              <span class="ck-vcard-dur num">${esc(v.duration)}</span>
            </div>
            <div class="ck-vcard-meta">
              <div class="ck-vcard-top">
                <span class="ck-vcard-tag">${esc(v.tag)}</span>
                ${v.id === vid.id ? `<span style="font-size:10px;color:#7CE8AC;">正在播放</span>` : ""}
              </div>
              <div class="ck-vcard-t">${esc(v.title)}</div>
            </div>
          </button>`).join("")}
      </div>`;

    // 右 2：实时来访迎宾词卡片
    const guestBody = `
      <div class="ck-guest-card">
        <div style="display:flex;align-items:center;justify-content:space-between;">
          <span style="font-size:11px;color:#FFC47A;display:inline-flex;align-items:center;gap:5px;">${icon("flag-line")}当前接待配置</span>
          <span class="ck-tagline ${SCR.welcomeEnabled ? "ck-ok" : ""}">${SCR.welcomeEnabled ? "迎宾横幅已开启" : "未开启横幅"}</span>
        </div>
        <div class="ck-guest-org">${esc(SCR.welcomeOrg || "兄弟院校及上级领导考察团")}</div>
        <div class="ck-guest-txt">${esc(SCR.welcomeText)}</div>
        <button class="ck-btn-sm acc" data-welcome-btn>${icon("edit-line")}现场修改来访单位 / 开关迎宾</button>
      </div>`;

    // 中央 16:9 沉浸宣传片剧场
    const chaps = vid.chapters || [];
    const ms = window.MEDIA ? MEDIA.state : { voiceOn: true, bgmOn: true, bgmStyle: "epic", speaking: false, autoplayBlocked: false };
    const bgmVal = vid.bgm || ms.bgmStyle || "epic";
    const bgmOpts = [
      ["epic", "恢弘弦乐"],
      ["tech", "现代科技"],
      ["warm", "温暖人文"],
      ["none", "无配乐"]
    ];
    const theaterHtml = `
      <div class="ck-theater ${st.theaterExpanded ? "expanded" : ""}" data-theater>
        <div class="ck-screen-box">
          <img class="ck-screen-img ${st.vidPlaying ? "" : "paused"}" data-vid-img src="${chap.img}" alt="${esc(vid.title)}">
          <div class="ck-screen-scrim"></div>
          <div class="ck-screen-top">
            <div style="display:flex;align-items:center;gap:10px;min-width:0;">
              <span class="ck-vid-badge">${esc(vid.tag)}</span>
              <span class="ck-vid-headtitle ellipsis">${esc(vid.title)}</span>
              <span class="ck-voice-pill" data-aud-pill>
                <span class="ck-wave ${ms.speaking ? "speaking" : ""}" data-aud-wave><i></i><i></i><i></i><i></i></span>
                <span>${esc(vid.voice || "播音解说")}</span>
              </span>
            </div>
            <div style="display:flex;align-items:center;gap:8px;flex:none;">
              <button class="ck-aud-btn warn ${ms.autoplayBlocked ? "" : "hide"}" data-aud-unlock>${icon("volume-up-line")}点击开启声音</button>
              <button class="ck-btn-sm" data-scheme="A">${icon("global-line")}切回 3D 校园</button>
              <button class="ck-btn-sm pri" data-theater-fs>${icon(st.theaterExpanded ? "fullscreen-exit-line" : "fullscreen-line")}${st.theaterExpanded ? "退出剧场全屏" : "全屏剧场"}</button>
            </div>
          </div>
          ${st.vidPlaying ? "" : `<button class="ck-screen-center-play" data-vid-toggle title="播放宣传片（含播音解说与配乐）">${icon("play-circle-line")}</button>`}
          <div class="ck-screen-sub">
            <div class="ck-sub-chap" data-vid-chap-t>${icon("slideshow-line")}<span>第 ${cIdx + 1}/${chaps.length} 章 · ${esc(chap.title)}</span></div>
            <div class="ck-sub-cap" data-vid-cap>${esc(chap.cap)}</div>
          </div>
        </div>
        <div class="ck-player-bar">
          <div class="ck-seek" data-vid-seek title="点击拖拽调整播放进度">
            <div class="ck-seek-track">
              <div class="ck-seek-fill" data-vid-fill style="width:${pct.toFixed(2)}%"></div>
              ${chaps.map(c => `<i class="ck-seek-tick" style="left:${(parseSec(c.t) / Math.max(1, totalSec) * 100).toFixed(1)}%"></i>`).join("")}
            </div>
          </div>
          <div class="ck-player-ctls">
            <div class="ck-player-l">
              <button class="ck-play-btn" data-vid-toggle title="${st.vidPlaying ? "暂停" : "播放"}">${icon(st.vidPlaying ? "pause-circle-line" : "play-circle-line")}</button>
              <span class="ck-vid-time num" data-vid-time>${fmtSec(st.vidSec)} / ${esc(vid.duration)}</span>
            </div>
            <div class="ck-chaps" data-vid-chaps>
              ${chaps.map((c, i) => `
                <button class="ck-chap-pill ${i === cIdx ? "on" : ""}" data-vid-chap="${i}">
                  <span class="num">${esc(c.t)}</span><span>${esc(c.title.split(" · ")[0])}</span>
                </button>`).join("")}
            </div>
            <div class="ck-aud-group">
              <button class="ck-aud-btn ${ms.voiceOn ? "on" : ""}" data-aud-voice title="开关播音解说">${icon(ms.voiceOn ? "mic-line" : "mic-off-line")}<span>播音</span></button>
              <button class="ck-aud-btn ${ms.bgmOn && bgmVal !== "none" ? "on" : ""}" data-aud-bgm title="开关背景配乐">${icon("music-2-line")}<span>配乐</span></button>
              <select class="ck-aud-sel" data-aud-bgm-style title="切换背景配乐风格">
                ${bgmOpts.map(([k, l]) => `<option value="${k}" ${bgmVal === k ? "selected" : ""}>${l}</option>`).join("")}
              </select>
              <button class="ck-btn-sm" style="flex:none;" data-vid-next>下一部 ${icon("arrow-right-s-line")}</button>
            </div>
          </div>
        </div>
      </div>`;

    // 底部 39 年发展里程碑时间轴
    const milestones = [
      ["1987", "创办起步", "建校肇始，扎根河源职教"],
      ["2005", "合并组建", "整合工科资源，拓展规模"],
      ["2009", "新校落成", "迁入东江教育城 600 亩新校"],
      ["2010", "正式更名", "更名为河源理工学校"],
      ["2015", "国家示范", "获评国家级示范中职学校", true],
      ["2026", "智慧高水平", "省高水平建设与智慧校园升级", true]
    ];

    return `
      <div class="ck-grid-c">
        <div class="ck-col">
          ${panel("校训与“1366”校园文化墙", cultureBody, { icon: "star-fill", flex: 1.05 })}
          ${panel("国家级示范校 · 荣誉殿堂", honorBody, { icon: "trophy-line", flex: 1.05 })}
        </div>
        <div class="ck-mid">${theaterHtml}</div>
        <div class="ck-col">
          ${panel("校园宣传片片单", vlistBody, { icon: "slideshow-line", extra: `<span class="ck-tagline">${vids.length} 部校方影片</span>`, flex: 1.38, top: true })}
          ${panel("来访迎宾实时配置", guestBody, { icon: "flag-line", extra: `<span class="ck-tagline">同步 PC 后台</span>`, flex: 0.72 })}
        </div>
      </div>
      <div class="ck-timeline-bar">
        <div class="ck-tl-hd">
          <span style="display:inline-flex;align-items:center;gap:7px;">${icon("time-line")}河源理工学校 39 年办学发展里程碑（1987–2026）</span>
          <span class="ck-tagline">薪火相传 · 匠心筑梦 · 服务河源高质量发展</span>
        </div>
        <div class="ck-tl-track">
          ${milestones.map(([yr, t, d, hi]) => `
            <div class="ck-tl-node ${hi ? "hi" : ""}">
              <span class="ck-tl-dot"></span>
              <span class="ck-tl-yr num">${yr}</span>
              <span class="ck-tl-t">${t}</span>
              <span class="ck-tl-d">${d}</span>
            </div>`).join("")}
        </div>
      </div>`;
  }

  // =========================================================
  // 专题业务屏 1：教学与智慧实训（标准版：教学与课程运行 · 全图形化可视化）
  // =========================================================
  function renderTeachScreen(m) {
    const activeDeptKey = st.dept !== "all" ? st.dept : st.teachDept;
    const activeDept = activeDeptKey === "all" ? null : DEPTS.find(d => d.key === activeDeptKey);
    const allItems = DEPTS.flatMap(d => d.items);
    const cnt34 = allItems.filter(i => i.level === "3+4中本贯通").length;
    const cnt32 = allItems.filter(i => i.level === "三二分段").length;

    // 左 1：专业结构与贯通培养（条形图 + 贯通 KPI）
    const structBody = `
      <div class="ck-mini-grid g3" style="margin-bottom:10px;">
        <div class="ck-mini-tile"><div class="ck-mini-l">在招专业</div><div class="ck-mini-v"><b class="num ck-hi">${m.majors}</b><small>个</small></div></div>
        <div class="ck-mini-tile"><div class="ck-mini-l">3+4 中本贯通</div><div class="ck-mini-v"><b class="num ck-gold">${cnt34}</b><small>项目</small></div></div>
        <div class="ck-mini-tile"><div class="ck-mini-l">三二分段</div><div class="ck-mini-v"><b class="num ck-ok">${cnt32}</b><small>项目</small></div></div>
      </div>
      <div style="font-size:11px;color:var(--ck-fg-2);margin-bottom:8px;">5 大专业部在校规模排行（条形图）</div>
      ${bars(DEPTS.map((d) => ({
        label: `${d.short} (${d.majors.length}专业)`,
        value: deptCount(d),
        display: fmt(Math.round(S.students * deptCount(d) / TOTAL_ENROLL)) + " 人",
        tone: activeDeptKey === d.key ? "gold" : ""
      })))}
      <div class="ck-mini-grid g2" style="margin-top:12px;">
        <div class="ck-mini-tile"><div class="ck-mini-l">“双师型”教师占比</div><div class="ck-mini-v"><b class="num ck-ok">76.5</b><small>%</small></div><div class="ck-mini-f">教职工 ${S.teachers} 人</div></div>
        ${STD
          ? `<div class="ck-mini-tile"><div class="ck-mini-l">开设核心课程</div><div class="ck-mini-v"><b class="num ck-hi">38</b><small>门</small></div><div class="ck-mini-f">100% 关联授课教师</div></div>`
          : `<div class="ck-mini-tile"><div class="ck-mini-l">校内实训基地</div><div class="ck-mini-v"><b class="num ck-hi">${S.trainingBases}</b><small>个</small></div><div class="ck-mini-f">实训设备 ${fmt(S.devices)} 台套</div></div>`}
      </div>`;

    // 左 2：教学运行与趋势（折线面积图）
    const att10 = trend(m.classAtt, 700, 10, 7);
    const runBody = `
      <div class="ck-mini-grid g3" style="margin-bottom:8px;">
        <div class="ck-mini-tile"><div class="ck-mini-l">今日到课率</div><div class="ck-mini-v"><b class="num ck-hi">${m.classAtt}</b><small>%</small></div></div>
        <div class="ck-mini-tile"><div class="ck-mini-l">评教均分</div><div class="ck-mini-v"><b class="num">${m.evalScore}</b><small>分</small></div></div>
        <div class="ck-mini-tile"><div class="ck-mini-l">评教参评率</div><div class="ck-mini-v"><b class="num ck-ok">${m.evalJoin}</b><small>%</small></div></div>
      </div>
      <div style="font-size:11px;color:var(--ck-fg-2);margin-bottom:3px;">近 10 个教学日课堂到课率趋势</div>
      ${chart.line({ labels: schoolDays(10), width: 344, series: [{ name: "到课率", data: att10, color: "#58B8FF" }], height: 112, dark: true, unit: "%" })}`;

    // 中央主区域：完整版=133间实训室热力矩阵 + 车间实景；标准版=教学资源分组柱形图 + 双扇形图 + 到课率对比柱形图
    const majorList = activeDept ? activeDept.majors : DEPTS.flatMap(d => d.majors);
    let midHtml = "";
    if (STD) {
      const deptTeacherCnt = [72, 68, 76, 62, 64];
      const deptClassCnt = [24, 24, 26, 20, 24];
      const deptCourseCnt = [14, 13, 15, 11, 12];
      const courseSlices = [
        { label: "专业核心课", value: 17, color: "#4EA8FF" },
        { label: "专业技能课", value: 12, color: "#3AD1C5" },
        { label: "公共基础课", value: 9, color: "#F0B94A" }
      ];
      const scoreSlices = [
        { label: "优秀 (≥85)", value: 28, color: "#4CE09A" },
        { label: "良好 (75–84)", value: 41, color: "#4EA8FF" },
        { label: "合格 (60–74)", value: 26, color: "#F0B94A" },
        { label: "待补考 (<60)", value: 5, color: "#E8710A" }
      ];
      const stdCenterTop = `
        <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:6px;gap:8px;">
          <div class="ck-heat-filters">
            <button class="ck-chip ${activeDeptKey === "all" ? "on" : ""}" data-teach-dept="all">全部 5 个专业部</button>
            ${DEPTS.map(d => `<button class="ck-chip ${activeDeptKey === d.key ? "on" : ""}" data-teach-dept="${d.key}">${esc(d.short)}</button>`).join("")}
          </div>
          <div class="ck-chart-leg" style="margin:0;">
            <span><i style="background:#4EA8FF"></i>专任教师</span>
            <span><i style="background:#3AD1C5"></i>教学班级</span>
            <span><i style="background:#F0B94A"></i>开设课程</span>
          </div>
        </div>
        ${chart.bar({
          labels: DEPTS.map(d => d.name.replace("专业部", "")),
          width: 960, height: 184, dark: true, showVal: true,
          series: [
            { name: "专任教师(人)", data: deptTeacherCnt, color: "#4EA8FF" },
            { name: "教学班级(个)", data: deptClassCnt, color: "#3AD1C5" },
            { name: "开设课程(门)", data: deptCourseCnt, color: "#F0B94A" }
          ]
        })}
        <div class="ck-std-teach-pies">
          <div class="ck-pie-card">
            <div class="ck-pie-card-t"><span>全校课程结构占比（扇形图）</span><span>共 38 门 · 100% 关联教师</span></div>
            <div class="ck-donut-row" style="gap:12px;">
              <div class="ck-donut-wrap">${chart.pie({ items: courseSlices, size: 108, dark: true })}</div>
              <div class="ck-dept-list" style="gap:5px;">
                ${courseSlices.map(s => `
                  <div class="ck-dept-item" style="cursor:default;padding:2px 4px;">
                    <i style="background:${s.color}"></i><span>${s.label}</span>
                    <b class="num">${s.value} 门</b><em class="num">${Math.round(s.value / 38 * 100)}%</em>
                  </div>`).join("")}
              </div>
            </div>
          </div>
          <div class="ck-pie-card">
            <div class="ck-pie-card-t"><span>期中成绩等级分布（扇形图）</span><span>综合及格率 94.8%</span></div>
            <div class="ck-donut-row" style="gap:12px;">
              <div class="ck-donut-wrap">${chart.pie({ items: scoreSlices, size: 108, dark: true })}</div>
              <div class="ck-dept-list" style="gap:4px;">
                ${scoreSlices.map(s => `
                  <div class="ck-dept-item" style="cursor:default;padding:2px 4px;">
                    <i style="background:${s.color}"></i><span>${s.label}</span>
                    <b class="num">${s.value}%</b>
                  </div>`).join("")}
              </div>
            </div>
          </div>
        </div>
        <div class="ck-major-pills" style="margin-top:8px;">
          <span style="font-size:11px;color:#8AB6E4;line-height:22px;margin-right:4px;">${activeDept ? esc(activeDept.name) : "全校"}在招专业（${majorList.length}）：</span>
          ${majorList.slice(0, 14).map(mj => `<span class="ck-mpill ${mj === "数控技术应用" || mj === "电子技术应用" ? "hi" : ""}">${esc(mj)}</span>`).join("")}
          ${majorList.length > 14 ? `<span class="ck-mpill">等 ${majorList.length} 个专业</span>` : ""}
        </div>`;

      const deptAttArr = [98.2, 97.4, 96.9, 97.6, 98.1];
      const stdCenterBot = `
        <div class="ck-lab-showcase">
          <div class="ck-workshop-win">
            <img src="assets/campus-gate.jpg" alt="崇德楼明德楼教学区实景">
            <div class="ck-3d-hud-tl">
              <span class="ck-hud-pill">${icon("live-line")}崇德楼 · 明德楼智慧教学区</span>
            </div>
            <div class="ck-workshop-cap">
              <div>
                <b>全校 118 个教学班课表排课与成绩闭环</b>
                <span>本周排课 1,480 节次 · 评教参评率 ${m.evalJoin}% · 课程 100% 绑定任课教师</span>
              </div>
              <button class="ck-btn-sm pri" style="flex:none;" data-open-cam="CAM03">${icon("vidicon-line")}教学区实景</button>
            </div>
          </div>
          ${panel("各专业部今日到课率对比（柱形图）", `
            ${chart.bar({
              labels: DEPTS.map(d => d.short),
              width: 440, height: 146, dark: true, showVal: true, min: 92, max: 100, unit: "%", colors: DEPT_COLORS,
              series: [{ name: "今日到课率", data: deptAttArr }]
            })}`, { icon: "bar-chart-2-line", extra: `<span class="ck-tagline">全校均率 <b class="num ck-hi">${m.classAtt}%</b></span>` })}
        </div>`;

      midHtml = `
        ${panel("5 大专业部教学资源与课程成绩可视化分析", stdCenterTop, { icon: "bar-chart-2-line", extra: `<span class="ck-tagline">分组柱形 + 双扇形分析</span>`, flex: 1, top: true })}
        ${stdCenterBot}`;
    } else {
      const labRows = DOMAIN.LABS;
      const selLab = labRows.find(l => l.code === st.selLabCode) || labRows[0];
      const matrixBody = `
        <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:8px;gap:8px;">
          <div class="ck-heat-filters">
            <button class="ck-chip ${activeDeptKey === "all" ? "on" : ""}" data-teach-dept="all">全部 133 间</button>
            ${DEPTS.map(d => `<button class="ck-chip ${activeDeptKey === d.key ? "on" : ""}" data-teach-dept="${d.key}">${esc(d.short)}</button>`).join("")}
          </div>
          <div style="display:flex;align-items:center;gap:10px;font-size:11px;color:var(--ck-fg-2);">
            <span><i style="display:inline-block;width:8px;height:8px;border-radius:2px;background:#E8710A;margin-right:4px;"></i>高负荷 ≥85%</span>
            <span><i style="display:inline-block;width:8px;height:8px;border-radius:2px;background:#4EA8FF;margin-right:4px;"></i>活跃 60–84%</span>
            <span><i style="display:inline-block;width:8px;height:8px;border-radius:2px;background:#244B7D;margin-right:4px;"></i>空闲 &lt;60%</span>
          </div>
        </div>
        <div class="ck-lab-matrix">
          ${labRows.map(l => {
            const match = !activeDept || l.dept === activeDept.name;
            const heat = l.util >= 85 ? "hot" : l.util >= 60 ? "mid" : "";
            return `
              <button class="ck-lab-cell ${heat} ${match ? "" : "dim"} ${selLab.code === l.code ? "sel" : ""}" data-lab-code="${l.code}">
                <div class="ck-lab-top">
                  <span class="ck-lab-code num">${esc(l.code)} · ${esc(l.building)}</span>
                  <span class="ck-lab-risk ${l.risk === "高" ? "hi" : ""}">${l.risk}风险</span>
                </div>
                <div class="ck-lab-name" title="${esc(l.name)}">${esc(l.name)}</div>
                <div class="ck-lab-meta"><span>${esc(l.dept.replace("专业部", ""))} · ${l.seats}工位</span><b class="num" style="color:#fff;">${l.util}%</b></div>
                <div class="ck-lab-bar"><i style="width:${l.util}%"></i></div>
              </button>`;
          }).join("")}
        </div>
        <div class="ck-major-pills">
          <span style="font-size:11px;color:#8AB6E4;line-height:22px;margin-right:4px;">${activeDept ? esc(activeDept.name) : "全校"}开设专业（${majorList.length}）：</span>
          ${majorList.slice(0, 16).map(mj => `<span class="ck-mpill ${mj === "数控技术应用" || mj === "电子技术应用" ? "hi" : ""}">${esc(mj)}</span>`).join("")}
          ${majorList.length > 16 ? `<span class="ck-mpill">等 ${majorList.length} 个专业</span>` : ""}
        </div>`;

      const labShowcaseHtml = `
        <div class="ck-lab-showcase">
          <div class="ck-workshop-win">
            <img src="assets/campus-lab.jpg" alt="智能制造实训中心车间实景">
            <div class="ck-3d-hud-tl">
              <span class="ck-hud-pill">${icon("live-line")}尚技楼 · 智能制造车间实景</span>
            </div>
            <div class="ck-workshop-cap">
              <div>
                <b>五轴数控加工与工业机器人实训基地</b>
                <span>当前聚焦：${esc(selLab.code)} ${esc(selLab.name)}（${esc(selLab.building)} · ${selLab.seats} 工位 · 利用率 ${selLab.util}%）</span>
              </div>
              <button class="ck-btn-sm pri" style="flex:none;" data-open-cam="CAM02">${icon("vidicon-line")}高清巡检</button>
            </div>
          </div>
          ${panel("虚拟仿真与排期运行", `
            <div class="ck-mini-grid g2" style="margin-bottom:8px;">
              <div class="ck-mini-tile"><div class="ck-mini-l">本周实训预约</div><div class="ck-mini-v"><b class="num ck-hi">${m.bookings}</b><small>节次</small></div></div>
              <div class="ck-mini-tile"><div class="ck-mini-l">今日实训排课</div><div class="ck-mini-v"><b class="num">${m.bookingsToday}</b><small>节次</small></div></div>
              <div class="ck-mini-tile"><div class="ck-mini-l">仿真教学资源</div><div class="ck-mini-v"><b class="num ck-ok">28</b><small>模块</small></div></div>
              <div class="ck-mini-tile"><div class="ck-mini-l">平均利用率</div><div class="ck-mini-v"><b class="num">${m.labUtil}</b><small>%</small></div></div>
            </div>
            <div style="font-size:11px;color:#9BBBE0;line-height:1.5;padding:7px 9px;border-radius:4px;background:rgba(16,48,92,.48);border:1px solid rgba(72,138,224,.22);">
              选中室管理员：<b style="color:#fff;">${esc(mask(selLab.admin))}</b> · 高危设备刷卡联锁已启用，在线通过安全准入方可启动实训工位。
            </div>`, { icon: "flask-line", extra: `<span class="ck-tagline">国家级基地</span>` })}
        </div>`;

      midHtml = `
        ${panel("5 大专业部 × 133 间实训室交互热力矩阵", matrixBody, { icon: "settings-5-line", extra: `<span class="ck-tagline">总计 <b class="num">${S.labs}</b> 间 · 实时负荷监测</span>`, flex: 1, top: true })}
        ${labShowcaseHtml}`;
    }

    // 右 1：条形图（完整版：实训室利用率 TOP 5；标准版：各专业部评教均分排行）
    const topLabs = m.labs.slice().sort((a, b) => b.util - a.util).slice(0, 5);
    const right1Body = STD ? bars([
      { label: "智能制造专业部", value: 94.2, display: "94.2 分", tone: "gold" },
      { label: "艺术教育专业部", value: 93.8, display: "93.8 分", tone: "ok" },
      { label: "商务管理专业部", value: 93.4, display: "93.4 分", tone: "" },
      { label: "电子信息专业部", value: 92.9, display: "92.9 分", tone: "" },
      { label: "交通旅游专业部", value: 92.4, display: "92.4 分", tone: "" }
    ], 100, true) : bars(topLabs.map(l => ({
      label: `${l.code} ${l.name}`, value: l.util, display: l.util + "%", tone: l.util >= 88 ? "warn" : ""
    })), 100, true);

    // 右 2：环形图（完整版：实训安全准入通过率；标准版：全校课程成绩及格率）
    const right2Body = STD ? `
      <div class="ck-donut-row">
        <div class="ck-donut-wrap">
          ${chart.donut({
            items: [{ label: "及格", value: 94.8, color: "#4AD991" }, { label: "待补考", value: 5.2, color: "rgba(255,255,255,0.08)" }],
            size: 102, thickness: 13, center: ["94.8%", "成绩及格率"], dark: true
          })}
        </div>
        <div class="ck-mini-grid" style="flex:1;gap:6px;">
          <div class="ck-mini-tile"><div class="ck-mini-l">课程关联教师率</div><div class="ck-mini-v"><b class="num ck-ok">100</b><small>%</small></div></div>
          <div class="ck-mini-tile"><div class="ck-mini-l">本周已排课节</div><div class="ck-mini-v"><b class="num ck-hi">1,480</b><small>节</small></div></div>
        </div>
      </div>` : `
      <div class="ck-donut-row">
        <div class="ck-donut-wrap">
          ${chart.donut({
            items: [{ label: "通过", value: m.accessPass, color: "#4AD991" }, { label: "待重考", value: +(100 - m.accessPass).toFixed(1), color: "rgba(255,255,255,0.08)" }],
            size: 102, thickness: 13, center: [m.accessPass + "%", "准入通过率"], dark: true
          })}
        </div>
        <div class="ck-mini-grid" style="flex:1;gap:6px;">
          <div class="ck-mini-tile"><div class="ck-mini-l">高危实训室联锁</div><div class="ck-mini-v"><b class="num ck-ok">100</b><small>%</small></div></div>
          <div class="ck-mini-tile"><div class="ck-mini-l">今日准入核验</div><div class="ck-mini-v"><b class="num ck-hi">${Math.round(342 * m.sh)}</b><small>人次</small></div></div>
        </div>
      </div>`;

    // 右 3：竖向柱形图（完整版：5 大专业部 1+X 持证率柱形图；标准版：5 大专业部成绩优良率柱形图）
    const deptCertArr = [84.2, 81.5, 76.4, 74.8, 79.2];
    const deptGoodArr = [72.6, 69.8, 66.4, 70.5, 74.2];
    const right3Body = STD ? `
      <div style="display:flex;justify-content:space-between;align-items:center;padding:6px 10px;border-radius:4px;background:rgba(20,58,110,.55);border:1px solid rgba(76,148,232,.26);margin-bottom:6px;font-size:12px;">
        <span>全校优良率 <b class="num ck-hi" style="font-size:15px;">69.0%</b></span>
        <span>期中成绩录入 <b class="num ck-ok">100%</b></span>
      </div>
      ${chart.bar({
        labels: DEPTS.map(d => d.short),
        width: 344, height: 146, dark: true, showVal: true, min: 55, max: 85, unit: "%", colors: DEPT_COLORS,
        series: [{ name: "成绩优良率", data: deptGoodArr }]
      })}` : `
      <div style="display:flex;justify-content:space-between;align-items:center;padding:6px 10px;border-radius:4px;background:rgba(20,58,110,.55);border:1px solid rgba(76,148,232,.26);margin-bottom:6px;font-size:12px;">
        <span>1+X 持证率 <b class="num ck-hi" style="font-size:15px;">${m.cert}%</b></span>
        <span>省奖 <b class="num ck-gold">${S.provincialAwards}</b> · 市奖 <b class="num">${S.cityAwards}</b></span>
      </div>
      ${chart.bar({
        labels: DEPTS.map(d => d.short),
        width: 344, height: 146, dark: true, showVal: true, min: 60, max: 95, unit: "%", colors: DEPT_COLORS,
        series: [{ name: "1+X 持证率", data: deptCertArr }]
      })}`;

    return `
      <div class="ck-grid-3">
        <div class="ck-col">
          ${panel("专业结构与贯通培养", structBody, { icon: "graduation-cap-line", extra: `<span class="ck-tagline">${S.enrollItems} 个招生项目</span>`, flex: 1.08 })}
          ${panel("教学运行与课堂质量", runBody, { icon: "line-chart-line", extra: `<span class="ck-tagline">教学诊改常态化</span>`, flex: 0.96 })}
        </div>
        <div class="ck-mid">${midHtml}</div>
        <div class="ck-col">
          ${panel(STD ? "各专业部评教均分 TOP 5" : "实训室利用率 TOP 5", right1Body, { icon: "bar-chart-box-line", extra: `<span class="ck-tagline">${STD ? "学生评教条形榜" : "本周排期"}</span>`, flex: 0.98 })}
          ${panel(STD ? "课程成绩与排课总览" : "实训安全准入考核", right2Body, { icon: STD ? "pie-chart-2-line" : "shield-check-line", extra: `<span class="ck-tagline">${STD ? "全校期中统计" : "刷卡联锁"}</span>`, flex: 0.86 })}
          ${panel(STD ? "各专业部成绩优良率柱形图" : "各专业部 1+X 持证率柱形图", right3Body, { icon: STD ? "bar-chart-2-line" : "trophy-line", extra: `<span class="ck-tagline">${STD ? "柱形对比分析" : "岗课赛证融通"}</span>`, flex: 1.18 })}
        </div>
      </div>`;
  }

  // =========================================================
  // 专题业务屏 2：产教融合与实习
  // =========================================================
  function renderInternScreen(m) {
    // 左 1：1,842 名在岗实习漏斗与打卡率
    const agDone = DOMAIN.AGREEMENTS.filter(a => a.status === "已生效").length;
    const internBody = `
      <div class="ck-mini-grid g3" style="margin-bottom:10px;">
        <div class="ck-mini-tile"><div class="ck-mini-l">在岗实习</div><div class="ck-mini-v"><b class="num ck-hi">${fmt(m.interns)}</b><small>人</small></div></div>
        <div class="ck-mini-tile"><div class="ck-mini-l">今日打卡率</div><div class="ck-mini-v"><b class="num ck-ok">${m.clockRate}</b><small>%</small></div></div>
        <div class="ck-mini-tile"><div class="ck-mini-l">周记提交率</div><div class="ck-mini-v"><b class="num">${m.diaryRate}</b><small>%</small></div></div>
      </div>
      <div style="font-size:11px;color:var(--ck-fg-2);margin-bottom:6px;">2027 届顶岗实习全过程转化（第 ${S.week} 周）</div>
      ${chart.funnel({
        items: [
          { label: "岗位分配", value: m.interns + Math.round(48 * m.sh), color: "#214D86" },
          { label: "三方签约", value: m.interns + Math.round(18 * m.sh), color: "#2E6DB8" },
          { label: "在岗实习", value: m.interns, color: "#4EB8FF" }
        ], dark: true
      })}
      <div style="margin-top:10px;padding:7px 10px;border-radius:4px;background:rgba(16,48,92,.5);border:1px solid rgba(72,138,224,.22);font-size:11px;color:#A8C8EC;display:flex;justify-content:space-between;">
        <span>四方电子签章：学生 → 家长 → 企业 → 招就科</span>
        <b class="num ck-ok">示例生效 ${agDone}/${DOMAIN.AGREEMENTS.length}</b>
      </div>`;

    // 左 2：升学就业去向结构扇形图
    const destSlices = [
      { label: "河源本地就业", value: 52.0, color: "#4EA8FF" },
      { label: "珠三角就业", value: 26.0, color: "#3AD1C5" },
      { label: "三二分段升学", value: 14.5, color: "#F0B94A" },
      { label: "3+4 贯通升本", value: 3.9, color: "#6E8BFF" },
      { label: "待确认跟进", value: 3.6, color: "#4A668A" }
    ];
    const bridgeBody = `
      <div class="ck-donut-row" style="margin-bottom:8px;">
        <div class="ck-donut-wrap">
          ${chart.pie({ items: destSlices, size: 112, dark: true })}
        </div>
        <div class="ck-dept-list" style="gap:4px;">
          ${destSlices.map(s => `
            <div class="ck-dept-item" style="cursor:default;padding:2px 4px;">
              <i style="background:${s.color}"></i>
              <span>${s.label}</span>
              <b class="num">${s.value}%</b>
            </div>`).join("")}
        </div>
      </div>
      <div class="ck-mini-grid g3">
        <div class="ck-mini-tile"><div class="ck-mini-l">就业落实率</div><div class="ck-mini-v"><b class="num ck-hi">${m.employment}</b><small>%</small></div></div>
        <div class="ck-mini-tile"><div class="ck-mini-l">专业对口率</div><div class="ck-mini-v"><b class="num ck-ok">${m.match}</b><small>%</small></div></div>
        <div class="ck-mini-tile"><div class="ck-mini-l">3+4 / 三二</div><div class="ck-mini-v"><b class="num ck-gold">1,117</b><small>人</small></div></div>
      </div>`;

    // 中央：河源高新区 + 珠三角 126 家合作企业 SVG 区域流向飞线图
    const curReg = INTERN_REGIONS.find(r => r.key === st.selRegion) || INTERN_REGIONS[0];
    const regCompanies = DOMAIN.COMPANIES.filter(c => c.area === curReg.key || (curReg.key === "源城区" && c.area === "源城区"));

    const svgLines = INTERN_REGIONS.map(r => {
      const mx = (ORIGIN_PT.x + r.x) / 2 + (r.x < ORIGIN_PT.x ? -42 : 42);
      const my = (ORIGIN_PT.y + r.y) / 2 - 28;
      const d = `M ${ORIGIN_PT.x} ${ORIGIN_PT.y} Q ${mx} ${my} ${r.x} ${r.y}`;
      const isOn = r.key === curReg.key;
      return `<path class="ck-arc-path" d="${d}"/><path class="ck-arc-flow ${isOn ? "on" : ""}" d="${d}"/>`;
    }).join("");

    const svgNodes = INTERN_REGIONS.map(r => {
      const isOn = r.key === curReg.key;
      const rad = Math.max(7, Math.min(15, 6 + r.interns / 75));
      const boxW = 144;
      const boxX = r.side === "left" ? -(rad + boxW + 10) : (rad + 10);
      return `
        <g class="ck-map-node ${isOn ? "on" : ""}" data-region="${r.key}" transform="translate(${r.x}, ${r.y})">
          <circle class="pulse" r="${rad + 8}"/>
          <circle r="${rad}" fill="${isOn ? "#E8710A" : "#3B9EFF"}" fill-opacity="0.95" stroke="#fff" stroke-width="1.8"/>
          <rect x="${boxX}" y="-22" width="${boxW}" height="44" rx="5" fill="${isOn ? "rgba(38,24,14,0.95)" : "rgba(7,24,52,0.95)"}" stroke="${isOn ? "#FFA448" : "rgba(96,178,255,0.58)"}" stroke-width="1.2"/>
          <text x="${boxX + 11}" y="-4" fill="#fff" style="font-size:13px;font-weight:600;">${esc(r.label)}</text>
          <text x="${boxX + 11}" y="13" fill="${isOn ? "#FFD39E" : "#9EC8F2"}" style="font-size:11px;font-family:var(--font-num);">${r.companies} 家企 · ${r.interns} 人</text>
        </g>`;
    }).join("");

    const flowMapHtml = `
      <div class="ck-flow-stage">
        <div class="ck-3d-hud-tl">
          <span class="ck-hud-pill">${icon("route-line")}河源高新区 + 珠三角产教融合流向图</span>
          <span class="ck-hud-pill">${icon("building-line")}合作企业 <b class="num">${S.partnerCompanies}</b> 家 · 在岗 <b class="num">${fmt(S.internsOnDuty)}</b> 人</span>
        </div>
        <svg class="ck-flow-svg" viewBox="0 0 1060 560" preserveAspectRatio="xMidYMid meet">
          <defs>
            <pattern id="ckMapGrid" width="36" height="36" patternUnits="userSpaceOnUse">
              <path d="M 36 0 L 0 0 0 36" fill="none" stroke="rgba(94,174,255,0.06)" stroke-width="1"/>
            </pattern>
            <radialGradient id="ckHubGlow" cx="50%" cy="50%" r="50%">
              <stop offset="0%" stop-color="#58C4FF" stop-opacity="0.45"/>
              <stop offset="100%" stop-color="#58C4FF" stop-opacity="0"/>
            </radialGradient>
          </defs>
          <rect width="1060" height="560" fill="url(#ckMapGrid)"/>
          <!-- 粤东北与珠三角抽象地理轮廓 -->
          <path d="M 150 280 Q 240 160 440 85 Q 640 50 860 120 Q 940 220 840 360 Q 720 490 540 520 Q 350 515 200 445 Z"
            fill="rgba(20, 62, 122, 0.22)" stroke="rgba(82, 162, 248, 0.28)" stroke-width="1.5" stroke-dasharray="6 4"/>
          <path d="M 435 90 Q 590 70 790 140 Q 825 255 690 292 Q 515 305 450 230 Z"
            fill="rgba(34, 102, 194, 0.22)" stroke="rgba(104, 188, 255, 0.42)" stroke-width="1.2"/>
          <text x="802" y="130" fill="rgba(148,194,240,0.55)" style="font-size:12px;letter-spacing:2px;">河源市域产业圈</text>
          <text x="180" y="458" fill="rgba(148,194,240,0.48)" style="font-size:12px;letter-spacing:2px;">粤港澳大湾区 · 珠三角制造带</text>
          <!-- 发射源雷达光环 -->
          <circle cx="${ORIGIN_PT.x}" cy="${ORIGIN_PT.y}" r="88" fill="url(#ckHubGlow)"/>
          <circle cx="${ORIGIN_PT.x}" cy="${ORIGIN_PT.y}" r="42" fill="none" stroke="rgba(106,198,255,0.34)" stroke-dasharray="4 4"/>
          <circle cx="${ORIGIN_PT.x}" cy="${ORIGIN_PT.y}" r="74" fill="none" stroke="rgba(106,198,255,0.18)"/>
          ${svgLines}
          ${svgNodes}
          <!-- 河源理工学校原点 -->
          <g transform="translate(${ORIGIN_PT.x}, ${ORIGIN_PT.y})">
            <circle r="13" fill="#1860B8" stroke="#9EE0FF" stroke-width="2.5"/>
            <circle r="5" fill="#fff"/>
            <rect x="-86" y="-48" width="172" height="28" rx="14" fill="rgba(20, 74, 148, 0.94)" stroke="#84D4FF" stroke-width="1.2"/>
            <text x="0" y="-30" text-anchor="middle" fill="#fff" style="font-size:13px;font-weight:600;letter-spacing:1px;">河源理工学校（出发点）</text>
          </g>
        </svg>
        <div class="ck-region-card">
          <div>
            <div style="font-size:15px;font-weight:600;color:#fff;display:flex;align-items:center;gap:6px;">
              ${icon("map-pin-2-line")}<span>${esc(curReg.label)}</span>
            </div>
            <div style="font-size:12px;color:#8ED2FF;margin-top:3px;">合作企业 <b class="num">${curReg.companies}</b> 家 · 在岗实习 <b class="num">${curReg.interns}</b> 人</div>
            <div style="font-size:11px;color:var(--ck-fg-2);margin-top:2px;">对口专业：${esc(curReg.majors)}</div>
          </div>
          <div class="ck-region-cos">
            ${regCompanies.length ? regCompanies.map(c => `
              <div class="ck-co-chip ${c.risk ? "risk" : ""}">
                <span>${esc(c.name.replace(/有限公司/g, ""))}</span>
                <b class="num">${c.interns} 人</b>
                <span style="font-size:10px;color:#8FA6C4;">${esc(c.rating)}级</span>
              </div>`).join("") : `<div class="ck-co-chip">区域合作企业 ${curReg.companies} 家 · 全部投保实习责任险</div>`}
          </div>
        </div>
      </div>
      <div class="ck-region-strip">
        <button class="ck-reg-btn ${curReg.key === "河源高新区" ? "on" : ""}" data-region="河源高新区">
          <div class="t"><span>河源高新区</span><span class="ck-tagline">本地核心</span></div>
          <div class="n num">648 <small style="font-size:11px;color:var(--ck-fg-2);font-weight:400;">人 / 52 家企</small></div>
          <div class="s">精密智造 · 中兴新支点 · 华达集团</div>
        </button>
        <button class="ck-reg-btn ${curReg.key === "源城区" || curReg.key === "东源县" ? "on" : ""}" data-region="源城区">
          <div class="t"><span>源城与东源</span><span class="ck-tagline">服务县域</span></div>
          <div class="n num">508 <small style="font-size:11px;color:var(--ck-fg-2);font-weight:400;">人 / 38 家企</small></div>
          <div class="s">京东物流 · 龙记汽车 · 巴伐利亚</div>
        </button>
        <button class="ck-reg-btn ${curReg.key === "深圳坪山" || curReg.key === "东莞" ? "on" : ""}" data-region="深圳坪山">
          <div class="t"><span>深莞先进制造带</span><span class="ck-tagline">大湾区</span></div>
          <div class="n num">502 <small style="font-size:11px;color:var(--ck-fg-2);font-weight:400;">人 / 23 家企</small></div>
          <div class="s">深圳比亚迪 · 东莞立讯精密</div>
        </button>
        <button class="ck-reg-btn ${curReg.key === "惠州" || curReg.key === "广州" ? "on" : ""}" data-region="惠州">
          <div class="t"><span>广惠产业协作带</span><span class="ck-tagline">珠三角</span></div>
          <div class="n num">184 <small style="font-size:11px;color:var(--ck-fg-2);font-weight:400;">人 / 13 家企</small></div>
          <div class="s">惠州 TCL · 广州唯品会电商</div>
        </button>
      </div>`;

    // 右 1：完整版=AI 周记风控分布条形图+队列；标准版=实习在线测评柱形图+四方电子协议扇形图
    const riskList = DOMAIN.RISKS.filter(r => m.inDept(r)).slice(0, 4);
    const highRiskCnt = m.openRisks.filter(r => r.level === "high").length;
    const agList = DOMAIN.AGREEMENTS || [];
    const agStatusCounts = [
      { label: "已生效备案", value: Math.max(1, agList.filter(a => a.status === "已生效").length), color: "#4CE09A" },
      { label: "待招就科备案", value: Math.max(1, agList.filter(a => a.status === "待招就科备案").length), color: "#4EA8FF" },
      { label: "待企业盖章", value: Math.max(1, agList.filter(a => a.status === "待企业盖章").length), color: "#F0B94A" },
      { label: "待家长确认", value: Math.max(1, agList.filter(a => a.status === "待家长确认").length), color: "#E8710A" }
    ];
    const evalPassRates = [97.2, 95.8, 94.6, 96.4, 96.9];
    const right1InternBody = STD ? `
      <div style="font-size:11px;color:var(--ck-fg-2);margin-bottom:2px;">5 大专业部实习在线测评合格率（柱形图）</div>
      ${chart.bar({
        labels: DEPTS.map(d => d.short),
        width: 344, height: 126, dark: true, showVal: true, min: 86, max: 100, unit: "%", colors: DEPT_COLORS,
        series: [{ name: "测评合格率", data: evalPassRates }]
      })}
      <div style="font-size:11px;color:var(--ck-fg-2);margin:6px 0 4px;">四方电子协议签署进度（扇形图）</div>
      <div class="ck-donut-row" style="gap:12px;">
        <div class="ck-donut-wrap">${chart.pie({ items: agStatusCounts, size: 100, dark: true })}</div>
        <div class="ck-dept-list" style="gap:4px;">
          ${agStatusCounts.map(s => `
            <div class="ck-dept-item" style="cursor:default;padding:2px 4px;">
              <i style="background:${s.color}"></i><span>${s.label}</span>
              <b class="num">${s.value} 份</b>
            </div>`).join("")}
        </div>
      </div>` : `
      <div style="margin-bottom:8px;">
        ${bars([
          { label: "超时加班 / 欠薪", value: 2, display: "2 例", tone: "warn" },
          { label: "情绪波动 / 退岗", value: 2, display: "2 例", tone: "warn" },
          { label: "安全防护 / 雷同", value: 2, display: "2 例", tone: "" }
        ], 3)}
      </div>
      <div class="ck-risk-list">
        ${riskList.map(r => `
          <div class="ck-risk-item ${r.level === "high" ? "high" : ""}" data-open-risk="${r.id}">
            <div class="ck-risk-top">
              ${lvTag(r.level)}
              <b>${esc(mask(r.name))}</b>
              <span>${esc(r.cls)} · ${esc(r.company.replace(/有限公司|（河源）/g, ""))}</span>
              <em class="${r.status}">${statTxt(r.status)}</em>
            </div>
            <div class="ck-risk-hits">
              ${r.hits.length ? r.hits.map(h => `<span class="ck-hit-tag">${esc(h)}</span>`).join("") : `<span style="font-size:11px;color:#56D692;">AI 评估正常 · 得分 ${r.score || 94}</span>`}
            </div>
          </div>`).join("")}
      </div>`;

    // 右 2：重点合作企业 TOP 5
    const topCos = DOMAIN.COMPANIES.slice().sort((a, b) => b.interns - a.interns).slice(0, 5);
    const coBody = `
      <div class="ck-mini-grid g2" style="margin-bottom:10px;">
        <div class="ck-mini-tile"><div class="ck-mini-l">A 级优质合作企</div><div class="ck-mini-v"><b class="num ck-hi">92</b><small>家</small></div></div>
        <div class="ck-mini-tile"><div class="ck-mini-l">实习责任险覆盖</div><div class="ck-mini-v"><b class="num ck-ok">100</b><small>%</small></div></div>
      </div>
      ${bars(topCos.map(c => ({
        label: c.name.replace(/有限公司|（河源）/g, ""),
        value: c.interns,
        display: c.interns + " 人",
        tone: c.risk ? "warn" : ""
      })), undefined, true)}`;

    return `
      <div class="ck-grid-3">
        <div class="ck-col">
          ${panel("顶岗实习过程管控", internBody, { icon: "briefcase-4-line", extra: `<span class="ck-tagline">漏斗转化 · 打卡周记</span>`, flex: 1.04 })}
          ${panel("升学就业去向结构", bridgeBody, { icon: "pie-chart-2-line", extra: `<span class="ck-tagline">扇形去向分析</span>`, flex: 1.00 })}
        </div>
        <div class="ck-mid">${flowMapHtml}</div>
        <div class="ck-col">
          ${panel(STD ? "实习在线测评与四方协议" : "AI 周记风控实时队列", right1InternBody, { icon: STD ? "bar-chart-2-line" : "ai-generate", extra: STD ? `<span class="ck-tagline">柱形 + 扇形分析</span>` : `<span class="ck-tagline">待核 <b class="num ck-or">${m.openRisks.length}</b> · 高风险 <b class="num ck-or">${highRiskCnt}</b></span>`, flex: 1.32, top: true })}
          ${panel("重点合作企业接收规模 TOP 5", coBody, { icon: "building-line", extra: `<span class="ck-tagline">共 ${S.partnerCompanies} 家</span>`, flex: 0.86 })}
        </div>
      </div>`;
  }

  // =========================================================
  // 专题业务屏 3：校园安全与德育（标准版：校园服务与德育 · 替换宿舍归寝与随手拍）
  // =========================================================
  function renderSafetyScreen(m) {
    // 左 1：电子假条四步门禁联动 + 近 5 日假条柱形图
    const leaveBody = `
      <div class="ck-pipe" style="margin-bottom:6px;">
        <div class="ck-pipe-s"><b>01</b><span>学生提交</span></div>
        <div class="ck-pipe-s"><b>02</b><span>家长确认</span></div>
        <div class="ck-pipe-s"><b>03</b><span>班主任审</span></div>
        <div class="ck-pipe-s"><b>04</b><span>闸机核验</span></div>
      </div>
      <div class="ck-mini-grid g4" style="margin-bottom:4px;">
        <div class="ck-mini-tile" style="padding:5px 6px;"><div class="ck-mini-l">待审</div><div class="ck-mini-v"><b class="num" style="font-size:17px;">${m.leavePending}</b></div></div>
        <div class="ck-mini-tile" style="padding:5px 6px;"><div class="ck-mini-l">出校</div><div class="ck-mini-v"><b class="num ck-hi" style="font-size:17px;">${m.leaveOut}</b></div></div>
        <div class="ck-mini-tile" style="padding:5px 6px;"><div class="ck-mini-l">已销</div><div class="ck-mini-v"><b class="num ck-ok" style="font-size:17px;">${m.leaveBack}</b></div></div>
        <div class="ck-mini-tile ${m.leaveOver ? "warn" : ""}" style="padding:5px 6px;"><div class="ck-mini-l">逾期</div><div class="ck-mini-v"><b class="num" style="font-size:17px;">${m.leaveOver}</b></div></div>
      </div>
      ${chart.bar({
        labels: schoolDays(5),
        width: 344, height: 74, dark: true, showVal: true,
        series: [{ name: "假条核验量", data: [14, 18, 12, 16, 15], color: "#4EA8FF" }]
      })}`;

    // 左 2：完整版=宿舍归寝条形图；标准版=后勤报修工单类型分布扇形图
    const unret = m.openAlerts.filter(a => a.type === "未归寝").length;
    const R = DOMAIN.REPAIRS;
    const ontime = ((1 - R.filter(r => r.overtime).length / Math.max(1, R.length)) * 100).toFixed(1);
    const repGroups = [
      { label: "空调 / 电类照明", value: R.filter(r => /空调|电类/.test(r.cat)).length || 9, color: "#4EA8FF" },
      { label: "网络与办公 IT", value: R.filter(r => /网络|多媒体/.test(r.cat)).length || 8, color: "#3AD1C5" },
      { label: "水具 / 门窗桌椅", value: R.filter(r => /水具|门窗|桌椅/.test(r.cat)).length || 11, color: "#F0B94A" },
      { label: "其他公共设施", value: Math.max(4, R.length - R.filter(r => /空调|电类|网络|多媒体|水具|门窗|桌椅/.test(r.cat)).length), color: "#6E8BFF" }
    ];
    const dormRates = [
      { label: "1 栋男生宿舍", value: 99.7, display: "99.7%", tone: "ok" },
      { label: "2 栋男生宿舍", value: 99.5, display: "99.5%", tone: "ok" },
      { label: "3 栋女生宿舍", value: 99.8, display: "99.8%", tone: "ok" },
      { label: "5 栋（待核查）", value: 97.6, display: "97.6%", tone: unret ? "warn" : "ok" }
    ];
    const left2SecBody = STD ? `
      <div class="ck-donut-row" style="gap:12px;">
        <div class="ck-donut-wrap">${chart.pie({ items: repGroups, size: 108, dark: true })}</div>
        <div class="ck-dept-list" style="gap:5px;">
          ${repGroups.map(g => `
            <div class="ck-dept-item" style="cursor:default;padding:2px 4px;">
              <i style="background:${g.color}"></i><span>${g.label}</span>
              <b class="num">${g.value} 单</b>
            </div>`).join("")}
          <div style="display:flex;justify-content:space-between;font-size:11px;padding:4px 6px;border-radius:4px;background:rgba(20,58,110,.55);border:1px solid rgba(76,148,232,.26);">
            <span>工单总数 <b class="num">${R.length}</b></span>
            <span>按时率 <b class="num ck-ok">${ontime}%</b></span>
          </div>
        </div>
      </div>` : `
      <div class="ck-mini-grid g3" style="margin-bottom:8px;">
        <div class="ck-mini-tile"><div class="ck-mini-l">昨日归寝率</div><div class="ck-mini-v"><b class="num ck-ok">${S.dormReturnRate}</b><small>%</small></div></div>
        <div class="ck-mini-tile"><div class="ck-mini-l">住校人数</div><div class="ck-mini-v"><b class="num">${fmt(m.boarders)}</b><small>人</small></div></div>
        <div class="ck-mini-tile ${unret ? "warn" : ""}"><div class="ck-mini-l">未归待核</div><div class="ck-mini-v"><b class="num">${unret}</b><small>人</small></div></div>
      </div>
      ${bars(dormRates, 100)}`;

    // 左 3：完整版=安全隐患随手拍分类条形图；标准版=财务收费与办公 OA 运行条形图
    const hazAlerts = DOMAIN.ALERTS.filter(a => a.type === "安全隐患");
    const left3SecBody = STD ? `
      ${bars([
        { label: "智能制造收费率", value: 98.4, display: "98.4%", tone: "ok" },
        { label: "艺术教育收费率", value: 98.1, display: "98.1%", tone: "ok" },
        { label: "电子信息收费率", value: 97.9, display: "97.9%", tone: "" },
        { label: "商务管理收费率", value: 97.5, display: "97.5%", tone: "" },
        { label: "交通旅游收费率", value: 96.8, display: "96.8%", tone: "gold" }
      ], 100)}
      <div style="margin-top:8px;padding:5px 8px;border-radius:4px;background:rgba(16,48,92,.55);border:1px solid rgba(72,138,224,.24);font-size:11px;color:#A8C8EC;display:flex;justify-content:space-between;">
        <span>OA 公文按期办结 <b class="num ck-ok">98.2%</b></span>
        <span>会议室利用率 <b class="num ck-hi">78.4%</b></span>
      </div>` : `
      <div class="ck-mini-grid g3" style="margin-bottom:8px;">
        <div class="ck-mini-tile"><div class="ck-mini-l">本月随手拍</div><div class="ck-mini-v"><b class="num">24</b><small>件</small></div></div>
        <div class="ck-mini-tile"><div class="ck-mini-l">按时整改率</div><div class="ck-mini-v"><b class="num ck-ok">95.8</b><small>%</small></div></div>
        <div class="ck-mini-tile warn"><div class="ck-mini-l">整改中</div><div class="ck-mini-v"><b class="num">${hazAlerts.filter(a => a.status !== "closed").length}</b><small>件</small></div></div>
      </div>
      ${bars([
        { label: "消防通道排查", value: 100, display: "9/9 已改", tone: "ok" },
        { label: "用电线路安全", value: 92, display: "7/8 整改", tone: "warn" },
        { label: "校园设施维护", value: 100, display: "7/7 已改", tone: "ok" }
      ], 100)}`;

    // 中央上：3D 校园态势视图（标准版替换为校门假条/教学区/行政中台OA/食堂一卡通/后勤报修点位）
    const stdRepAl = m.openAlerts.find(a => a.type === "报修超时");
    const stdRepDetail = stdRepAl ? { ...stdRepAl, title: String(stdRepAl.title || "").replace(/实训中心\s*E\d+\s*工业机器人示教器故障/g, "崇德楼 305 多媒体投影设备故障") } : null;
    const secPins = STD ? [
      { key: "admin", left: 50, top: 21, icon: "database-2-line", label: "行政楼 · 数据中台与 OA 中心", alert: false, camId: "CAM01", detail: null },
      { key: "repair", left: 69, top: 26, icon: "tools-line", label: "后勤报修服务中心 · 按时率 " + ontime + "%", alert: !!stdRepAl, camId: "CAM04", detail: stdRepDetail },
      { key: "gate", left: 50, top: 76, icon: "door-open-line", label: "校南门闸机 · 今日 12,680 人次", alert: false, camId: "CAM01", detail: null },
      { key: "canteen", left: 77, top: 68, icon: "restaurant-line", label: "学生食堂 · 一卡通汇集正常", alert: false, camId: "CAM06", detail: null },
      { key: "teach", left: 40, top: 44, icon: "book-open-line", label: "教学楼群 · 到课率 " + m.classAtt + "%", alert: false, camId: "CAM03", detail: null }
    ] : [
      { key: "dorm", left: 69, top: 26, icon: "hotel-bed-line", label: "学生宿舍 5 栋 · 未归寝预警", alert: unret > 0, camId: "CAM04", detail: m.openAlerts.find(a => a.type === "未归寝") },
      { key: "fire", left: 19, top: 38, icon: "fire-line", label: "尚技楼 3F · 消防通道隐患整改中", alert: hazAlerts.some(a => a.status !== "closed"), camId: "CAM02", detail: hazAlerts[0] },
      { key: "gate", left: 50, top: 76, icon: "door-open-line", label: "校南门闸机 · 今日 12,680 人次", alert: false, camId: "CAM01", detail: null },
      { key: "canteen", left: 77, top: 68, icon: "restaurant-line", label: "学生食堂 · 明厨亮灶正常", alert: false, camId: "CAM06", detail: null },
      { key: "teach", left: 40, top: 44, icon: "shield-check-line", label: "教学楼群 · 安防巡检正常", alert: false, camId: "CAM03", detail: null }
    ];
    const selPin = st.selSecPin ? secPins.find(p => p.key === st.selSecPin) : null;

    // 中央下：4 路重点区域实景画面
    const keyCams = ["CAM01", "CAM04", "CAM02", "CAM06"].map(id => camView((SCR.cameras || []).find(c => c.id === id))).filter(Boolean);
    const cam4Body = `
      <div class="ck-cam-grid c4">
        ${keyCams.map(c => `
          <button class="ck-cam-tile ${c.alert ? "alert" : ""}" ${camCropAttr(c)} data-open-cam="${c.id}">
            <img src="${camImg(c)}" alt="${esc(c.name)}">
            <span class="ck-cam-live"><i></i>${c.alert ? "预警" : "LIVE"}</span>
            <span class="ck-cam-play">${icon("play-circle-line")}</span>
            <span class="ck-cam-cap">${esc(c.name)}</span>
          </button>`).join("")}
      </div>`;

    // 右 1：事件类型分布扇形图 + 实时动态流
    const feedItems = st.feed.filter(i => !i.dept || m.inDept(i)).slice(0, 6);
    const evSlices = STD ? [
      { label: "门禁假条", value: 42, color: "#4EA8FF" },
      { label: "数据中台 / OA", value: 28, color: "#3AD1C5" },
      { label: "后勤报修", value: 18, color: "#F0B94A" },
      { label: "财务与德育", value: 12, color: "#56D692" }
    ] : [
      { label: "门禁假条", value: 38, color: "#4EA8FF" },
      { label: "报修与巡检", value: 24, color: "#3AD1C5" },
      { label: "德育量化", value: 22, color: "#56D692" },
      { label: "安防与风险预警", value: 16, color: "#E8710A" }
    ];
    const feedBody = `
      <div class="ck-donut-row" style="gap:12px;margin-bottom:8px;padding:6px 8px;border-radius:5px;background:rgba(10,30,62,.52);border:1px solid rgba(64,128,210,.20);">
        <div class="ck-donut-wrap">${chart.pie({ items: evSlices, size: 88, dark: true })}</div>
        <div class="ck-dept-list" style="gap:3px;">
          ${evSlices.map(s => `
            <div class="ck-dept-item" style="cursor:default;padding:1px 4px;font-size:11px;">
              <i style="background:${s.color}"></i><span>${s.label}</span>
              <b class="num">${s.value}%</b>
            </div>`).join("")}
        </div>
      </div>
      <div style="font-size:11px;color:var(--ck-fg-2);margin-bottom:3px;display:flex;justify-content:space-between;">
        <span>跨端实时事件动态流</span><span>${isMasked() ? "已开启视察脱敏" : "实时同步"}</span>
      </div>
      <div class="ck-feed-list">
        ${feedItems.map(i => `
          <div class="ck-fi ${i.tone || ""}">
            <span class="ck-ft num">${hm(i.t)}</span>
            <span class="ck-ftag">${esc(i.tag)}</span>
            <span class="ellipsis" style="flex:1;color:#DCE8F8;">${esc(mask(i.text))}</span>
          </div>`).join("")}
      </div>`;

    // 右 2：文明班 12 维量化红旗榜（图形化条形排行）
    const civilRank = [
      { cls: "24数控1班", dept: "智能制造", score: 98.8 },
      { cls: "25幼保1班", dept: "艺术教育", score: 98.2 },
      { cls: "25电商1班", dept: "商务管理", score: 97.9 },
      { cls: "24机器人1班", dept: "智能制造", score: 97.4 },
      { cls: "25新能源1班", dept: "交通旅游", score: 96.9 }
    ];
    const rankBody = `
      <div class="ck-rank-list" style="gap:6px;">
        ${civilRank.map((r, i) => `
          <div class="ck-rank-bar-row">
            <span class="ck-rank-no ${i === 0 ? "r1" : i === 1 ? "r2" : i === 2 ? "r3" : ""}">${i + 1}</span>
            <span class="ck-rank-cls ellipsis">${r.cls}</span>
            <div class="track"><i class="${i === 0 ? "r1" : i === 1 ? "r2" : "r3"}" style="width:${((r.score - 90) / 10 * 100).toFixed(1)}%"></i></div>
            <span class="sc num">${r.score}</span>
          </div>`).join("")}
      </div>`;

    return `
      <div class="ck-grid-3">
        <div class="ck-col">
          ${panel("电子假条四步门禁联动", leaveBody, { icon: "door-open-line", extra: `<span class="ck-tagline">近 5 日核验柱形图</span>`, flex: 1.04 })}
          ${panel(STD ? "后勤报修工单类型分布" : "宿舍归寝考勤态势", left2SecBody, { icon: STD ? "pie-chart-2-line" : "hotel-bed-line", extra: `<span class="ck-tagline">${STD ? "工单扇形分析" : "智威人脸门禁"}</span>`, flex: 0.98 })}
          ${panel(STD ? "财务收费与办公 OA 运行" : "安全隐患随手拍闭环", left3SecBody, { icon: STD ? "funds-line" : "fire-line", extra: `<span class="ck-tagline">${STD ? "收缴条形对比" : "总务 · 学工联动"}</span>`, flex: 1.00 })}
        </div>
        <div class="ck-mid">
          <div class="ck-3d-stage">
            <div class="ck-3d-media">
              <img class="ck-3d-img" src="assets/campus-3d.jpg" style="filter:saturate(0.86) brightness(0.90);" alt="3D 校园态势图">
              <div class="ck-3d-vignette"></div>
            </div>
            <div class="ck-3d-hud-tl">
              <span class="ck-hud-pill">${icon("shield-check-line")}${STD ? `门禁 <b class="num">${S.gates}</b> 处 · 5 大系统全在线` : `监控 <b class="num">${S.cameras}</b> 路 · 门禁 <b class="num">${S.gates}</b> 处全在线`}</span>
              ${m.openAlerts.length ? `<span class="ck-hud-pill warn">${icon("alarm-warning-line")}待处置事项 <b class="num">${m.openAlerts.length}</b> 条</span>` : ""}
            </div>
            <div class="ck-pin-layer">
              ${secPins.map(p => `
                <button class="ck-bpin ${p.alert ? "has-alert" : ""} ${st.selSecPin === p.key ? "on" : ""}" data-sec-pin="${p.key}" style="left:${p.left}%;top:${p.top}%;">
                  <span class="ck-bpin-tag">${icon(p.icon)}<span>${esc(p.label)}</span>${p.alert ? `<i class="ck-bpin-alertdot"></i>` : ""}</span>
                  <span class="ck-bpin-stem"></span><span class="ck-bpin-dot"></span>
                </button>`).join("")}
            </div>
            ${selPin ? `
              <div class="ck-cruise-hud" style="right:16px;">
                <div>
                  <div class="ck-cruise-tag">${icon(selPin.icon)}${selPin.alert ? "重点事项定位" : "常态运行点位"}</div>
                  <div class="ck-cruise-title">${esc(selPin.label)}</div>
                  <div class="ck-cruise-cap">${selPin.detail ? esc(mask(selPin.detail.title)) + `（来源：${esc(selPin.detail.source)} · ${statTxt(selPin.detail.status)}）` : "当前区域门禁通行、数据同步与服务保障运行平稳。"}</div>
                </div>
                <div style="display:flex;gap:8px;flex:none;">
                  <button class="ck-btn-sm pri" data-open-cam="${selPin.camId}">${icon("vidicon-line")}查看实景</button>
                  <button class="ck-btn-sm" data-sec-pin="">收起</button>
                </div>
              </div>` : `<div class="ck-3d-tip">${icon("shield-user-line")}点击校园 3D 区域浮标，查看实时运行详情与关联实景画面</div>`}
          </div>
          <div style="flex:none;height:186px;display:flex;">
            ${panel("重点区域实景画面（4 路）", cam4Body, { icon: "vidicon-line", extra: `<span class="ck-tagline">${STD ? "南门闸机 · 生活服务 · 尚技教学 · 学生食堂" : "南门闸机 · 宿舍入口 · 实训中心 · 明厨亮灶"}</span>`, cls: "grow", top: true })}
          </div>
        </div>
        <div class="ck-col">
          ${panel(STD ? "实时运行动态与事件构成" : "实时预警与动态流", feedBody, { icon: STD ? "pie-chart-2-line" : "alarm-warning-line", extra: `<span class="ck-tagline">扇形构成 + 实时流</span>`, flex: 1.38, top: true })}
          ${panel("文明班 12 维量化红旗榜", rankBody, { icon: "medal-line", extra: `<span class="ck-tagline">第 ${S.week} 周条形红旗榜</span>`, flex: 0.90 })}
        </div>
      </div>`;
  }

  // =========================================================
  // 舞台内弹窗：来访迎宾配置 / 实景高清监控巡检 / AI 风险详情
  // =========================================================
  function openWelcomeModal(root) {
    const host = $("[data-modal-host]", root);
    let enabled = !!SCR.welcomeEnabled;
    let masked = !!SCR.privacyMask;
    host.innerHTML = `
      <div class="ck-modal-mask" data-modal-close>
        <div class="ck-modal-box" data-modal-stop>
          <div class="ck-modal-hd">
            <h3>${icon("flag-line")}来访迎宾模式与视察脱敏配置</h3>
            <button class="ck-bcard-close" style="position:static;" data-modal-close>${icon("close-line")}</button>
          </div>
          <div class="ck-modal-bd">
            <div class="ck-field">
              <label>来访单位 / 观摩团名称</label>
              <input class="ck-input" data-w-org value="${esc(SCR.welcomeOrg || "")}" placeholder="例如：河源技师学院考察团">
            </div>
            <div class="ck-field">
              <label>大屏顶部迎宾横幅欢迎词</label>
              <textarea class="ck-textarea" rows="2" data-w-text placeholder="输入欢迎横幅标语">${esc(SCR.welcomeText || "")}</textarea>
            </div>
            <div class="ck-toggle-row">
              <div><b>开启顶部迎宾横幅</b><span>在大屏顶部展开庄重迎宾横幅，适合接待来访领导与兄弟院校观摩</span></div>
              <button type="button" class="ck-chk-sw ${enabled ? "on" : ""}" data-w-sw="enabled"></button>
            </div>
            <div class="ck-toggle-row">
              <div><b>开启视察隐私二级脱敏</b><span>开启迎宾或脱敏后，大屏中所有学生姓名自动隐去为“X**”</span></div>
              <button type="button" class="ck-chk-sw ${masked || enabled ? "on" : ""}" data-w-sw="masked"></button>
            </div>
          </div>
          <div class="ck-modal-ft">
            <button class="ck-btn-sm" style="flex:0 0 auto;padding:0 16px;" data-modal-close>取消</button>
            <button class="ck-btn-sm acc" style="flex:0 0 auto;padding:0 18px;" data-w-save>${icon("checkbox-circle-line")}保存并立即生效</button>
          </div>
        </div>
      </div>`;

    const orgIn = $("[data-w-org]", host);
    const txtIn = $("[data-w-text]", host);
    orgIn.addEventListener("input", () => {
      const v = orgIn.value.trim();
      if (v) txtIn.value = `热烈欢迎 ${v} 莅临河源理工学校考察指导`;
    });
    $$("[data-w-sw]", host).forEach(sw => {
      sw.addEventListener("click", () => {
        if (sw.dataset.wSw === "enabled") {
          enabled = !enabled;
          masked = enabled;
        } else {
          masked = !masked;
        }
        $('[data-w-sw="enabled"]', host).classList.toggle("on", enabled);
        $('[data-w-sw="masked"]', host).classList.toggle("on", masked);
      });
    });
    $("[data-w-save]", host).addEventListener("click", () => {
      SCR.welcomeOrg = orgIn.value.trim() || "各位领导及兄弟院校同仁";
      SCR.welcomeText = txtIn.value.trim() || `热烈欢迎 ${SCR.welcomeOrg} 莅临河源理工学校考察指导`;
      SCR.welcomeEnabled = enabled;
      SCR.privacyMask = masked;
      STORE.log("展厅总控", enabled ? "开启大屏迎宾模式" : "更新大屏迎宾配置", SCR.welcomeOrg, "成功", masked ? "已启用二级脱敏" : "");
      STORE.emit("screen:update", { source: "cockpit" });
      host.innerHTML = "";
      renderAll(root);
      UI.toast(enabled ? "已开启来访迎宾模式与视察脱敏" : "迎宾配置已更新并同步后台", "ok");
    });
  }

  function openCameraModal(root, camId) {
    const cams = (SCR.cameras || []).map(camView);
    const cam = cams.find(c => c.id === camId) || cams[0];
    if (!cam) return;
    const host = $("[data-modal-host]", root);
    host.innerHTML = `
      <div class="ck-modal-mask" data-modal-close>
        <div class="ck-modal-box wide" data-modal-stop>
          <div class="ck-modal-hd">
            <h3>${icon("vidicon-line")}高清实景监控巡检 · ${esc(cam.name)}</h3>
            <button class="ck-bcard-close" style="position:static;" data-modal-close>${icon("close-line")}</button>
          </div>
          <div class="ck-modal-bd">
            <div class="ck-cam-hd-view">
              <img src="${camImg(cam)}" ${camCropAttr(cam)} alt="${esc(cam.name)}">
              <div class="ck-cam-hd-hud">
                <div class="ck-cam-hd-top">
                  <span class="ck-cam-live" style="position:static;font-size:12px;padding:3px 10px;"><i></i>${cam.alert ? "安全预警关联画面" : "LIVE · 1080P 实时回传"}</span>
                  <span class="ck-hud-pill num">${nowStr()} · ${esc(cam.id)}</span>
                </div>
                <div class="ck-cam-hd-bot">
                  <div>
                    <div style="font-size:18px;font-weight:600;color:#fff;">${esc(cam.name)}</div>
                    <div style="font-size:13px;color:#B8DAF8;margin-top:3px;">所属分区：${esc(cam.zone)} · 状态：${esc(cam.status)} · ${esc(cam.metric)}</div>
                  </div>
                  <span class="ck-hud-pill ${cam.alert ? "warn" : ""}">${icon(cam.alert ? "alarm-warning-line" : "checkbox-circle-line")}${cam.alert ? "已推送班主任核查" : "智能分析无异常"}</span>
                </div>
              </div>
            </div>
            <div class="ck-cam-switch-row">
              ${cams.map(c => `<button class="ck-cam-sw-btn ${c.id === cam.id ? "on" : ""}" data-open-cam="${c.id}">${esc(c.zone)}</button>`).join("")}
            </div>
          </div>
        </div>
      </div>`;
  }

  function openRiskModal(root, riskId) {
    const r = DOMAIN.RISKS.find(x => x.id === riskId);
    if (!r) return;
    const host = $("[data-modal-host]", root);
    host.innerHTML = `
      <div class="ck-modal-mask" data-modal-close>
        <div class="ck-modal-box" data-modal-stop>
          <div class="ck-modal-hd">
            <h3>${icon("ai-generate")}AI 实习周记风险核查详情</h3>
            <button class="ck-bcard-close" style="position:static;" data-modal-close>${icon("close-line")}</button>
          </div>
          <div class="ck-modal-bd">
            <div class="ck-mini-grid g3" style="margin-bottom:12px;">
              <div class="ck-mini-tile"><div class="ck-mini-l">学生</div><div class="ck-mini-v"><b style="font-size:16px;">${esc(mask(r.name))}</b></div><div class="ck-mini-f">${esc(r.cls)}</div></div>
              <div class="ck-mini-tile"><div class="ck-mini-l">实习企业</div><div class="ck-mini-v"><b style="font-size:14px;" class="ellipsis">${esc(r.company.replace(/有限公司/g, ""))}</b></div><div class="ck-mini-f">${esc(r.week)}</div></div>
              <div class="ck-mini-tile ${r.level === "high" ? "warn" : ""}"><div class="ck-mini-l">处置状态</div><div class="ck-mini-v"><b style="font-size:16px;">${statTxt(r.status)}</b></div><div class="ck-mini-f">${esc(r.owner || "待招就科派发")}</div></div>
            </div>
            <div style="padding:12px;border-radius:5px;background:rgba(10,30,62,.65);border:1px solid rgba(72,138,224,.26);margin-bottom:10px;line-height:1.65;font-size:13px;">
              <div style="font-size:11px;color:#8AB6E4;margin-bottom:4px;">周记原文摘录（${isMasked() ? "视察脱敏展示" : "语义命中项已标记"}）</div>
              ${esc(r.text)}
            </div>
            <div style="padding:10px 12px;border-radius:5px;background:rgba(232,113,10,.12);border:1px solid rgba(232,113,10,.38);font-size:12px;color:#FFD8AE;line-height:1.55;">
              <b>AI 处置建议：</b>${esc(r.suggestion)}
            </div>
          </div>
          <div class="ck-modal-ft">
            <button class="ck-btn-sm" style="flex:0 0 auto;padding:0 16px;" data-modal-close>关闭</button>
            <button class="ck-btn-sm pri" style="flex:0 0 auto;padding:0 16px;" data-go-risk>前往 PC 风险队列处置</button>
          </div>
        </div>
      </div>`;
    const goBtn = $("[data-go-risk]", host);
    if (goBtn) goBtn.addEventListener("click", () => { host.innerHTML = ""; if (window.PC) PC.go("intern/risk"); });
  }

  // =========================================================
  // 渲染控制、动画驱动与自动巡展
  // =========================================================
  function syncHeaderUI(root) {
    const titleEl = $("[data-main-title]", root);
    if (titleEl) titleEl.textContent = SCREEN_TITLES[st.screen] || SCREEN_TITLES.overview;

    $$("[data-main-tabs] [data-screen]", root).forEach(b => b.classList.toggle("on", b.dataset.screen === st.screen));
    const sw = $("[data-scheme-wrap]", root);
    if (sw) {
      sw.classList.toggle("hide", st.screen !== "overview");
      $$("[data-scheme]", sw).forEach(b => b.classList.toggle("on", b.dataset.scheme === st.scheme));
    }

    const sel = $("[data-dept-sel]", root);
    if (sel && sel.value !== st.dept) sel.value = st.dept;

    // 迎宾横幅与按钮
    const wBar = $("[data-welcome-bar]", root);
    if (wBar) {
      wBar.classList.toggle("hide", !SCR.welcomeEnabled);
      const o = $("[data-welcome-org]", wBar); if (o) o.textContent = SCR.welcomeOrg || "来访考察团";
      const t = $("[data-welcome-text]", wBar); if (t) t.textContent = SCR.welcomeText || `热烈欢迎各位领导莅临${S.name}考察指导`;
    }
    const wBtn = $(".ck-hd [data-welcome-btn]", root);
    if (wBtn) wBtn.classList.toggle("on", !!SCR.welcomeEnabled);

    // 自动巡展按钮
    const tBtn = $("[data-tour-btn]", root);
    const tCd = $("[data-tour-cd]", root);
    if (tBtn) {
      tBtn.classList.toggle("tour-on", st.tourOn);
      const ic = $("svg", tBtn);
      if (ic) ic.outerHTML = icon(st.tourOn ? "pause-circle-line" : "play-circle-line");
    }
    if (tCd) {
      tCd.classList.toggle("hide", !st.tourOn);
      tCd.textContent = st.tourLeft + "s";
    }
  }

  function updateTheaterChapterDOM(root, vid, idx) {
    const chaps = vid.chapters || [];
    const chap = chaps[idx] || chaps[0];
    if (!chap) return;
    const img = $("[data-vid-img]", root); if (img) img.src = chap.img;
    const ct = $("[data-vid-chap-t] span", root); if (ct) ct.textContent = `第 ${idx + 1}/${chaps.length} 章 · ${chap.title}`;
    const cap = $("[data-vid-cap]", root); if (cap) cap.textContent = chap.cap;
    $$("[data-vid-chap]", root).forEach(b => b.classList.toggle("on", +b.dataset.vidChap === idx));
  }

  function syncAudioControls(root) {
    if (!window.MEDIA) return;
    const ms = MEDIA.state;
    const vid = getActiveVideo();
    const bgmVal = (vid && vid.bgm) || ms.bgmStyle || "epic";
    const wave = $("[data-aud-wave]", root);
    if (wave) wave.classList.toggle("speaking", !!ms.speaking);
    const vb = $("[data-aud-voice]", root);
    if (vb) {
      vb.classList.toggle("on", !!ms.voiceOn);
      vb.innerHTML = `${icon(ms.voiceOn ? "mic-line" : "mic-off-line")}<span>播音</span>`;
    }
    const bb = $("[data-aud-bgm]", root);
    if (bb) bb.classList.toggle("on", !!(ms.bgmOn && bgmVal !== "none"));
    const ul = $("[data-aud-unlock]", root);
    if (ul) ul.classList.toggle("hide", !ms.autoplayBlocked);
  }

  function syncTheaterAudio(root, forceRestart) {
    if (!window.MEDIA) return;
    const active = App.current() === "cockpit" && st.screen === "overview" && st.scheme === "C" && st.vidPlaying;
    if (!active) {
      if (MEDIA.state.playing) MEDIA.stopAll();
      st.playingKey = "";
      return;
    }
    const vid = getActiveVideo();
    if (!vid) return;
    const chaps = vid.chapters || [];
    const cIdx = Math.max(0, Math.min(chaps.length - 1, st.vidChapIdx || 0));
    const chap = chaps[cIdx] || { t: "00:00", title: vid.title, cap: vid.summary || "" };
    const key = `${vid.id}:${cIdx}`;
    if (!forceRestart && st.playingKey === key && MEDIA.state.playing) return;
    st.playingKey = key;

    const totalSec = Math.max(1, parseSec(vid.duration));
    const chapStart = parseSec(chap.t);
    const nextStart = cIdx + 1 < chaps.length ? parseSec(chaps[cIdx + 1].t) : totalSec;
    const chapSpan = Math.max(1, nextStart - chapStart);

    MEDIA.playChapter({
      audio: chap.audio,
      text: chap.cap,
      bgm: vid.bgm || MEDIA.state.bgmStyle,
      onProgress(ratio) {
        if (App.current() !== "cockpit" || st.screen !== "overview" || st.scheme !== "C" || !st.vidPlaying) return;
        st.vidSec = Math.min(totalSec, chapStart + ratio * chapSpan);
        const fill = $("[data-vid-fill]", root);
        const tm = $("[data-vid-time]", root);
        if (fill) fill.style.width = ((st.vidSec / totalSec) * 100).toFixed(2) + "%";
        if (tm) tm.textContent = `${fmtSec(st.vidSec)} / ${vid.duration}`;
      },
      onEnd() {
        if (App.current() !== "cockpit" || st.screen !== "overview" || st.scheme !== "C" || !st.vidPlaying) return;
        if (cIdx + 1 < chaps.length) {
          st.vidChapIdx = cIdx + 1;
          st.vidSec = parseSec(chaps[st.vidChapIdx].t);
          updateTheaterChapterDOM(root, vid, st.vidChapIdx);
          syncTheaterAudio(root, true);
        } else {
          const vids = SCR.videos || [];
          const vi = vids.findIndex(v => v.id === vid.id);
          st.vidId = vids[(vi + 1) % vids.length].id;
          st.vidChapIdx = 0;
          st.vidSec = 0;
          st.playingKey = "";
          renderAll(root);
        }
      }
    });
  }

  function renderAll(root) {
    syncHeaderUI(root);
    const m = metrics();
    const body = $("[data-body]", root);
    if (!body) return;
    if (st.screen === "overview") {
      if (st.scheme === "A") body.innerHTML = renderSchemeA(m);
      else if (st.scheme === "B") body.innerHTML = renderSchemeB(m);
      else body.innerHTML = renderSchemeC();
    } else if (st.screen === "teach") {
      body.innerHTML = renderTeachScreen(m);
    } else if (st.screen === "intern") {
      body.innerHTML = renderInternScreen(m);
    } else if (st.screen === "safety") {
      body.innerHTML = renderSafetyScreen(m);
    }
    syncTheaterAudio(root);
  }

  // 宣传片 1s 轻量刷新（由 MEDIA 驱动时交由真实音轨推进，不抢拍打断播音）
  function tickVideo(root) {
    if (App.current() !== "cockpit" || st.screen !== "overview" || st.scheme !== "C" || !st.vidPlaying) return;
    if (window.MEDIA && MEDIA.state.playing) return;
    const vid = getActiveVideo();
    if (!vid) return;
    const total = parseSec(vid.duration);
    const prevIdx = getVideoChapter(vid, st.vidSec).idx;
    st.vidSec += 1;
    if (st.vidSec >= total) {
      const vids = SCR.videos || [];
      const vi = vids.findIndex(v => v.id === vid.id);
      st.vidId = vids[(vi + 1) % vids.length].id;
      st.vidChapIdx = 0;
      st.vidSec = 0;
      renderAll(root);
      return;
    }
    const { idx, chap } = getVideoChapter(vid, st.vidSec);
    const fill = $("[data-vid-fill]", root);
    const tm = $("[data-vid-time]", root);
    if (fill) fill.style.width = ((st.vidSec / Math.max(1, total)) * 100).toFixed(2) + "%";
    if (tm) tm.textContent = `${fmtSec(st.vidSec)} / ${vid.duration}`;
    if (idx !== prevIdx) {
      st.vidChapIdx = idx;
      updateTheaterChapterDOM(root, vid, idx);
    }
  }

  // 方案 B 全景巡航轻量切换
  function stepCruise(root, nextIdx) {
    if (App.current() !== "cockpit" || st.screen !== "overview" || st.scheme !== "B" || st.persp !== "cruise") return;
    st.cruiseIdx = nextIdx != null ? nextIdx : (st.cruiseIdx + 1) % CRUISE_STOPS.length;
    const stop = CRUISE_STOPS[st.cruiseIdx];
    const img = $("[data-cruise-img]", root);
    const hud = $("[data-cruise-hud]", root);
    if (img) img.style.transform = stop.transform;
    if (hud) {
      hud.innerHTML = `
        <div>
          <div class="ck-cruise-tag">${icon("compass-3-line")}全景自动漫游 · ${stop.tag}</div>
          <div class="ck-cruise-title">${stop.name}</div>
          <div class="ck-cruise-cap">${stop.cap}</div>
        </div>
        <div class="ck-cruise-dots">
          ${CRUISE_STOPS.map((_, i) => `<button class="ck-cruise-dot ${i === st.cruiseIdx ? "on" : ""}" data-cruise-i="${i}">${i + 1}</button>`).join("")}
        </div>`;
    }
  }

  function currentStopIdx() {
    const idx = TOUR_STOPS.findIndex(s => s.screen === st.screen && (!s.scheme || s.scheme === st.scheme));
    return idx >= 0 ? idx : 0;
  }
  function applyStop(root, idx) {
    const stop = TOUR_STOPS[(idx + TOUR_STOPS.length) % TOUR_STOPS.length];
    st.screen = stop.screen;
    if (stop.scheme) st.scheme = stop.scheme;
    if (stop.scheme === "C") st.vidPlaying = true;
    renderAll(root);
  }
  function stopTour(root, notify) {
    if (!st.tourOn) return;
    st.tourOn = false;
    SCR.autoTour = false;
    syncHeaderUI(root);
    if (notify) UI.toast("已暂停自动巡展", "info");
  }
  function startTour(root) {
    st.tourOn = true;
    SCR.autoTour = true;
    st.tourLeft = st.tourSec;
    syncHeaderUI(root);
    UI.toast(`已开启自动巡展：每 ${st.tourSec} 秒自动轮播 6 大展屏`, "ok");
  }

  function pushFeed(root, item) {
    st.feed.unshift({ t: nowStr(), ...item });
    st.feed = st.feed.slice(0, 36);
    const u = $("[data-upd]", root);
    if (u) u.textContent = nowStr();
    if (App.current() === "cockpit" && (st.screen === "safety" || st.screen === "overview" || st.screen === "intern")) {
      // 方案 C 播放宣传片时不打断动画
      if (!(st.screen === "overview" && st.scheme === "C")) renderAll(root);
    }
  }

  // ---------- 1920×1080 等比缩放 ----------
  function fit(root) {
    const stage = $(".ck-stage", root);
    if (!stage) return;
    const mCtrl = $(".ck-m-ctrl", root);
    const mH = (mCtrl && getComputedStyle(mCtrl).display !== "none") ? mCtrl.offsetHeight : 0;
    const w = root.clientWidth, h = Math.max(120, root.clientHeight - mH);
    if (!w || !h) return;
    const s = Math.min(w / 1920, h / 1080);
    stage.style.transform = `translate(${Math.max(0, (w - 1920 * s) / 2)}px, ${mH + Math.max(0, (h - 1080 * s) / 2)}px) scale(${s})`;
  }

  // ---------- 视图注册 ----------
  App.view("cockpit", {
    label: "领导驾驶舱",
    icon: "tv-2-line",
    group: "product",
    mount(el) {
      el.classList.add("ck-root");
      el.innerHTML = skeleton();
      seedFeed();
      renderAll(el);
      fit(el);
      if (window.ResizeObserver) new ResizeObserver(() => fit(el)).observe(el);
      window.addEventListener("resize", () => fit(el));

      // 主导航切换（手动点击自动暂停巡展）
      on(el, "click", "[data-screen]", (e, b) => {
        stopTour(el, true);
        st.screen = b.dataset.screen;
        st.theaterExpanded = false;
        $$(".ck-m-btn", el).forEach(x => x.classList.toggle("on", x.dataset.screen === st.screen));
        renderAll(el);
      });
      // 方案 A / B / C 切换
      on(el, "click", "[data-scheme]", (e, b) => {
        stopTour(el, true);
        st.screen = "overview";
        st.scheme = b.dataset.scheme;
        st.theaterExpanded = false;
        if (st.scheme === "C") st.vidPlaying = true;
        renderAll(el);
      });
      // 专业部下拉筛选
      on(el, "change", "[data-dept-sel]", (e, s) => {
        st.dept = s.value;
        renderAll(el);
      });
      on(el, "click", "[data-pick-dept]", (e, b) => {
        st.dept = st.dept === b.dataset.pickDept ? "all" : b.dataset.pickDept;
        renderAll(el);
      });
      // 去后台控屏 / 数据中台
      on(el, "click", "[data-go-cms]", () => {
        if (window.PC) PC.go("cms/media");
      });
      on(el, "click", "[data-go-hub]", () => {
        if (window.PC) PC.go("stat/hub");
      });
      // 来访迎宾弹窗
      on(el, "click", "[data-welcome-btn]", () => openWelcomeModal(el));
      // 自动巡展开关
      on(el, "click", "[data-tour-btn]", () => {
        if (st.tourOn) stopTour(el, true);
        else startTour(el);
      });
      // 全屏投屏
      on(el, "click", "[data-fs]", () => {
        if (document.fullscreenElement) document.exitFullscreen();
        else if (el.requestFullscreen) el.requestFullscreen().catch(() => UI.toast("当前浏览器环境不支持全屏", "warn"));
      });

      // 方案 A 楼宇浮标点击
      on(el, "click", "[data-bpin]", (e, b) => {
        const k = b.dataset.bpin;
        st.selectedBld = st.selectedBld === k ? null : k;
        renderAll(el);
      });
      on(el, "click", "[data-close-bcard]", () => { st.selectedBld = null; renderAll(el); });

      // 方案 B 视角切换 / 巡航点 / 实景切换 / 监控高清弹窗
      on(el, "click", "[data-persp]", (e, b) => { st.persp = b.dataset.persp; renderAll(el); });
      on(el, "click", "[data-cruise-i]", (e, b) => stepCruise(el, +b.dataset.cruiseI));
      on(el, "click", "[data-real-i]", (e, b) => { st.realIdx = +b.dataset.realI; renderAll(el); });
      on(el, "click", "[data-open-cam]", (e, b) => openCameraModal(el, b.dataset.openCam));

      // 方案 C 宣传片剧场交互
      on(el, "click", "[data-pick-vid]", (e, b) => {
        st.vidId = b.dataset.pickVid;
        st.vidChapIdx = 0;
        st.vidSec = 0;
        st.vidPlaying = true;
        st.playingKey = "";
        renderAll(el);
      });
      on(el, "click", "[data-vid-toggle]", () => {
        st.vidPlaying = !st.vidPlaying;
        if (st.vidPlaying) st.playingKey = "";
        renderAll(el);
      });
      on(el, "click", "[data-vid-chap]", (e, b) => {
        const vid = getActiveVideo();
        const ci = +b.dataset.vidChap;
        const ch = (vid.chapters || [])[ci];
        if (ch) { st.vidChapIdx = ci; st.vidSec = parseSec(ch.t); st.vidPlaying = true; st.playingKey = ""; renderAll(el); }
      });
      on(el, "click", "[data-vid-next]", () => {
        const vids = SCR.videos || [];
        const i = vids.findIndex(v => v.id === st.vidId);
        st.vidId = vids[(i + 1) % vids.length].id;
        st.vidChapIdx = 0;
        st.vidSec = 0;
        st.vidPlaying = true;
        st.playingKey = "";
        renderAll(el);
      });
      on(el, "click", "[data-vid-seek]", (e, bar) => {
        const rect = bar.getBoundingClientRect();
        const ratio = Math.max(0, Math.min(1, (e.clientX - rect.left) / Math.max(1, rect.width)));
        const vid = getActiveVideo();
        st.vidSec = Math.floor(parseSec(vid.duration) * ratio);
        st.vidChapIdx = getVideoChapter(vid, st.vidSec).idx;
        st.playingKey = "";
        renderAll(el);
      });
      on(el, "click", "[data-theater-fs]", () => {
        st.theaterExpanded = !st.theaterExpanded;
        renderAll(el);
      });
      // 方案 C 播音与背景配乐控制
      on(el, "click", "[data-aud-voice]", () => {
        if (!window.MEDIA) return;
        MEDIA.setVoiceOn(!MEDIA.state.voiceOn);
        syncAudioControls(el);
      });
      on(el, "click", "[data-aud-bgm]", () => {
        if (!window.MEDIA) return;
        const vid = getActiveVideo();
        if (!MEDIA.state.bgmOn && vid && vid.bgm === "none") {
          vid.bgm = "epic";
          const sel = $("[data-aud-bgm-style]", el); if (sel) sel.value = "epic";
          MEDIA.setBgmStyle("epic");
        }
        MEDIA.setBgmOn(!MEDIA.state.bgmOn);
        syncAudioControls(el);
      });
      on(el, "change", "[data-aud-bgm-style]", (e, s) => {
        if (!window.MEDIA) return;
        const vid = getActiveVideo();
        if (vid) vid.bgm = s.value;
        if (s.value !== "none" && !MEDIA.state.bgmOn) MEDIA.setBgmOn(true);
        MEDIA.setBgmStyle(s.value);
        syncAudioControls(el);
      });
      on(el, "click", "[data-aud-unlock]", () => {
        st.vidPlaying = true;
        syncTheaterAudio(el, true);
        syncAudioControls(el);
      });
      if (window.MEDIA) {
        MEDIA.onChange(() => {
          if (App.current() === "cockpit" && st.screen === "overview" && st.scheme === "C") syncAudioControls(el);
        });
      }

      // 专题屏交互
      on(el, "click", "[data-teach-dept]", (e, b) => { st.teachDept = b.dataset.teachDept; renderAll(el); });
      on(el, "click", "[data-lab-code]", (e, b) => { st.selLabCode = b.dataset.labCode; renderAll(el); });
      on(el, "click", "[data-region]", (e, b) => { st.selRegion = b.dataset.region; renderAll(el); });
      on(el, "click", "[data-open-risk]", (e, b) => openRiskModal(el, b.dataset.openRisk));
      on(el, "click", "[data-sec-pin]", (e, b) => { st.selSecPin = b.dataset.secPin || null; renderAll(el); });

      // 弹窗关闭
      on(el, "click", "[data-modal-close]", e => {
        if (e.target.closest("[data-modal-stop]") && !e.target.closest("button[data-modal-close]")) return;
        $("[data-modal-host]", el).innerHTML = "";
      });

      // 键盘快捷键：左右箭头切屏 / 空格播放暂停 / Esc 退出浮层
      document.addEventListener("keydown", e => {
        if (App.current() !== "cockpit") return;
        const tag = (e.target && e.target.tagName || "").toLowerCase();
        if (tag === "input" || tag === "textarea" || tag === "select") return;
        if (e.key === "ArrowRight") {
          e.preventDefault();
          stopTour(el, false);
          applyStop(el, currentStopIdx() + 1);
        } else if (e.key === "ArrowLeft") {
          e.preventDefault();
          stopTour(el, false);
          applyStop(el, currentStopIdx() - 1);
        } else if (e.key === " " && st.screen === "overview" && st.scheme === "C") {
          e.preventDefault();
          st.vidPlaying = !st.vidPlaying;
          if (st.vidPlaying) st.playingKey = "";
          renderAll(el);
        } else if (e.key === "Escape") {
          const host = $("[data-modal-host]", el);
          if (host && host.innerHTML) { host.innerHTML = ""; return; }
          if (st.theaterExpanded) { st.theaterExpanded = false; renderAll(el); return; }
          if (st.selectedBld) { st.selectedBld = null; renderAll(el); }
        }
      });

      // ---------- 跨端事件实时联动 ----------
      STORE.on("screen:update", p => {
        if (p && p.source === "cockpit") return;
        if (SCR.defaultScheme && st.screen === "overview") st.scheme = SCR.defaultScheme;
        if (SCR.activeVideoId && SCR.activeVideoId !== st.vidId) {
          st.vidId = SCR.activeVideoId;
          st.vidChapIdx = 0;
          st.vidSec = 0;
          st.playingKey = "";
        }
        if (SCR.tourSeconds && SCR.tourSeconds >= 5) st.tourSec = SCR.tourSeconds;
        if (typeof SCR.autoTour === "boolean" && SCR.autoTour !== st.tourOn) {
          st.tourOn = SCR.autoTour;
          st.tourLeft = st.tourSec;
        }
        pushFeed(el, { tag: "控屏", text: `后台更新大屏配置 · 默认方案 ${SCR.defaultScheme}${SCR.welcomeEnabled ? " · 已开启迎宾" : ""}` });
        renderAll(el);
      });
      STORE.on("cms:update", p => {
        const art = p && p.article;
        if (art && art.status === "已发布") {
          pushFeed(el, { tag: "融媒", text: `新发布《${art.title}》 · 已同步展厅大屏` });
        } else if (App.current() === "cockpit") {
          renderAll(el);
        }
      });
      STORE.on("alert:update", p => {
        const a = p && p.alert; if (!a) return;
        pushFeed(el, { tag: a.type || "预警", text: `${a.title} · ${statTxt(a.status)}`, tone: a.status === "closed" ? "" : "accent", dept: a.dept });
      });
      STORE.on("risk:update", p => {
        const r = p && p.risk; if (!r) return;
        pushFeed(el, { tag: "AI周记", text: `${r.name} · ${(r.company || "").replace(/有限公司/g, "")} · ${statTxt(r.status)}`, tone: r.status === "closed" ? "" : "warn", dept: r.dept });
      });
      STORE.on("leave:update", p => {
        const l = p && p.leave; if (!l) return;
        const s = l.gate === "back" ? "已返校销假" : l.gate === "out" ? "门禁核验出校" : l.gate === "overdue" ? "逾期未销假" : l.teacher === "approved" ? "班主任已批" : "状态更新";
        pushFeed(el, { tag: "假条", text: `${l.name} ${l.type || ""} · ${s}`, tone: l.gate === "overdue" ? "accent" : "", dept: l.dept });
      });
      STORE.on("hazard:add", p => {
        const h = (p && p.item) || {};
        pushFeed(el, { tag: "随手拍", text: `${h.place || h.location || ""} ${h.title || h.desc || "新隐患上报"}`.trim(), tone: "warn" });
      });
      STORE.on("repair:update", p => {
        const o = (p && p.order) || {};
        pushFeed(el, { tag: "报修", text: `${o.place || ""} ${o.desc || o.cat || ""} · ${o.status || "已更新"}`.trim(), tone: o.overtime ? "warn" : "" });
      });

      // ---------- 定时驱动（走秒时钟 / 宣传片 / 全景巡航 / 自动巡展 / 模拟动态） ----------
      st.clockTimer = setInterval(() => {
        if (App.current() !== "cockpit") return;
        const d = new Date(DATA.TODAY.getTime() + (Date.now() - st.start));
        const c = $("[data-clock]", el);
        if (c) c.textContent = `${DATA.pad(d.getHours())}:${DATA.pad(d.getMinutes())}:${DATA.pad(d.getSeconds())}`;
        tickVideo(el);
        if (st.tourOn && !document.hidden) {
          st.tourLeft -= 1;
          if (st.tourLeft <= 0) {
            st.tourLeft = st.tourSec;
            applyStop(el, currentStopIdx() + 1);
          } else {
            const cd = $("[data-tour-cd]", el);
            if (cd) cd.textContent = st.tourLeft + "s";
          }
        }
      }, 1000);

      st.cruiseTimer = setInterval(() => {
        if (!document.hidden) stepCruise(el);
      }, 5500);

      st.feedTimer = setInterval(() => {
        if (App.current() === "cockpit" && !document.hidden) pushFeed(el, rnd.pick(FEED_POOL)());
      }, 14000);
    },

    show(el, sub) {
      if (sub) {
        const s = String(sub).trim().toLowerCase();
        if (s === "a" || s === "b" || s === "c") {
          st.screen = "overview";
          st.scheme = s.toUpperCase();
          if (st.scheme === "C") { st.vidPlaying = true; st.playingKey = ""; }
        } else if (s === "video" || s === "theater") {
          st.screen = "overview";
          st.scheme = "C";
          st.vidPlaying = true;
          st.playingKey = "";
        } else if (s === "teach" || s === "lab") {
          st.screen = "teach";
        } else if (s === "intern") {
          st.screen = "intern";
        } else if (s === "safety" || s === "security") {
          st.screen = "safety";
        }
        renderAll(el);
      } else {
        syncTheaterAudio(el);
      }
      requestAnimationFrame(() => fit(el));
    }
  });
})();
