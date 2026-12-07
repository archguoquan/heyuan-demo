/* =========================================================
   PC 管理端外壳：OA 顶栏 + 三级菜单 + 多页签 + 面包屑 + 数据视角
   页面注册：PC.page("xg/leave", { title?, parent?, render(el, ctx) })
     ctx = { path, params, scope, go(path, params), refresh(), header(opts) }
   跳转：PC.go("stu/profile", { no: "2024010315" })
   ========================================================= */
(function () {
  "use strict";
  const { $, $$, icon, emblem, on, esc } = UI;

  const isStd = () => !!(window.App && App.isStandard && App.isStandard());
  const STD = isStd();

  // ---------- 菜单树：区分「标准版（对照需求书 7 项 · 不超纲）」与「完整版（含拓展规划）」 ----------
  const MENU_STD = [
    { key: "wb", domain: "一、工作台与数据汇集（第3项）", owner: "全员", title: "工作台", icon: "dashboard-3-line", children: [
      { path: "wb/home", title: "工作台首页" }, { path: "wb/alerts", title: "预警中心" }] },
    { key: "oa", domain: "一、工作台与数据汇集（第3项）", owner: "党政办×全员", title: "办公 OA", icon: "government-line", children: [
      { path: "oa/doc", title: "公文管理" }, { path: "oa/flow", title: "流程与审批中心" },
      { path: "oa/meeting", title: "会议与日程管理" }, { path: "oa/rooms", title: "会议室管理" }, { path: "oa/kb", title: "校内知识库" },
      { path: "oa/builder", title: "自定义模块中心" }] },
    { key: "stat", domain: "一、工作台与数据汇集（第3项）", owner: "信息中心×校级", title: "数据中台与分析", icon: "bar-chart-box-line", children: [
      { path: "stat/hub", title: "系统集成数据汇集" }, { path: "stat/xg", title: "学生专题分析" }, { path: "stat/intern", title: "实习专题分析" }, { path: "stat/svc", title: "报修服务专题" }] },

    { key: "stu", domain: "二、学生综合管理（第1项）", owner: "学生科×系部", title: "学生与班级", icon: "user-3-line", children: [
      { path: "stu/list", title: "学籍档案" }, { path: "stu/class", title: "班级管理" }, { path: "stu/change", title: "学籍异动" },
      { path: "stu/parent", title: "家长绑定" }] },
    { key: "xg", domain: "二、学生综合管理（第1项）", owner: "学生科×系部", title: "日常管理", icon: "medal-line", children: [
      { path: "xg/leave", title: "请假审批" }, { path: "xg/leave-stat", title: "请假统计" },
      { path: "xg/moral", title: "德育量化" }, { path: "xg/moral-stat", title: "德育统计" }, { path: "xg/reward", title: "奖惩处分" }] },
    { key: "edu", domain: "二、学生综合管理（第1项）", owner: "教务科×系部", title: "教学与师资", icon: "book-open-line", children: [
      { path: "edu/course", title: "课程管理" }, { path: "edu/timetable", title: "课表管理" }, { path: "edu/adjust", title: "调停课管理" }, { path: "edu/rooms", title: "上课地点管理" }, { path: "edu/score", title: "成绩管理" },
      { path: "edu/teacher", title: "教师管理" }, { path: "edu/eval", title: "教学评价" }] },

    { key: "intern", domain: "三、学生实习信息化（第2项）", owner: "招就科×系部", title: "实习就业", icon: "briefcase-4-line", children: [
      { path: "intern/batch", title: "实习批次" }, { path: "intern/company", title: "合作企业（校方代维）" }, { path: "intern/post", title: "岗位与简历录用" },
      { path: "intern/agreement", title: "三方协议与在岗" }, { path: "intern/process", title: "过程与考勤管理" }, { path: "intern/comm", title: "校企通讯与通知" },
      { path: "intern/exam", title: "实习在线测评" }, { path: "intern/eval", title: "实习考评" }, { path: "intern/destination", title: "就业跟踪" },
      { path: "intern/report", title: "毕业生质量报告" }] },

    { key: "fee", domain: "四、财务与集成服务（第3/4项）", owner: "财务科", title: "财务管理系统", icon: "wallet-3-line", children: [
      { path: "fee/items", title: "收费项目" }, { path: "fee/batch", title: "批次导入与按日统计" }, { path: "fee/detail", title: "缴费明细" },
      { path: "fee/recon", title: "对账催缴" }, { path: "fee/budget", title: "部门预算与报销审批" }, { path: "fee/ledger", title: "财务收支总账与报表" }] },
    { key: "svc", domain: "四、财务与集成服务（第3/4项）", owner: "总务科", title: "报修系统", icon: "tools-line", children: [
      { path: "svc/repair", title: "报修工单" }, { path: "svc/rule", title: "派单规则" }, { path: "svc/staff", title: "维修人员" }, { path: "svc/satisfaction", title: "满意度统计" }] },
    { key: "enroll", domain: "四、财务与集成服务（第3/4项）", owner: "招就科", title: "新生报名", icon: "graduation-cap-line", children: [
      { path: "enroll/plan", title: "招生计划" }, { path: "enroll/apply", title: "报名登记与审核" }, { path: "enroll/schools", title: "生源学校库" }, { path: "enroll/admit", title: "录取通知与报到" }] },

    { key: "cms", domain: "五、门户运维与等保（第5-7项）", owner: "党政办×信息中心", title: "智慧门户运维", icon: "article-line", children: [
      { path: "cms/articles", title: "新闻与公示发布" }, { path: "cms/nav", title: "栏目与导航维护" },
      { path: "cms/depts", title: "专业部与办事指南" }, { path: "cms/channels", title: "通道与站点配置" }, { path: "cms/ops", title: "安全与5年运维" }] },
    { key: "sys", domain: "五、门户运维与等保（第5-7项）", owner: "信息中心", title: "系统·等保与正版化", icon: "settings-3-line", children: [
      { path: "sys/org", title: "组织架构" }, { path: "sys/user", title: "用户管理" }, { path: "sys/role", title: "角色权限" }, { path: "sys/scope", title: "数据权限" },
      { path: "sys/term", title: "学年学期" }, { path: "sys/dict", title: "数据字典" }, { path: "sys/audit", title: "三员·等保与128台正版化" }] }
  ];

  const MENU_FULL = [
    { key: "wb", domain: "一、工作台与数据汇集", owner: "全员", title: "工作台", icon: "dashboard-3-line", children: [
      { path: "wb/home", title: "工作台首页" }, { path: "wb/alerts", title: "预警中心" }] },
    { key: "oa", domain: "一、工作台与数据汇集", owner: "党政办×全员", title: "办公 OA", icon: "government-line", children: [
      { path: "oa/doc", title: "公文管理" }, { path: "oa/flow", title: "流程与审批中心" },
      { path: "oa/meeting", title: "会议与日程管理" }, { path: "oa/rooms", title: "会议室管理" }, { path: "oa/kb", title: "校内知识库" },
      { path: "oa/builder", title: "自定义模块中心" }] },
    { key: "stat", domain: "一、工作台与数据汇集", owner: "校级统筹", title: "数据中台与分析", icon: "bar-chart-box-line", children: [
      { path: "stat/hub", title: "系统集成数据汇集" }, { path: "stat/xg", title: "学工专题" }, { path: "stat/intern", title: "实习专题" },
      { path: "stat/lab", title: "实训专题", ext: true }, { path: "stat/svc", title: "报修服务专题" }, { path: "stat/report", title: "职教数据上报", ext: true }] },

    { key: "stu", domain: "二、学生与学工德育", owner: "学生科×系部", title: "学生管理", icon: "user-3-line", children: [
      { path: "stu/list", title: "学籍档案" }, { path: "stu/class", title: "班级管理" }, { path: "stu/change", title: "学籍异动" },
      { path: "stu/parent", title: "家长绑定" }, { path: "stu/report", title: "学业报告单", ext: true }] },
    { key: "xg", domain: "二、学生与学工德育", owner: "学生科×系部", title: "学工德育", icon: "medal-line", children: [
      { title: "电子假条", children: [{ path: "xg/leave", title: "审批台账" }, { path: "xg/leave-stat", title: "假条统计" }, { path: "xg/leave-rule", title: "请假规则" }] },
      { title: "德育量化", children: [{ path: "xg/moral", title: "加分扣分" }, { path: "xg/moral-rule", title: "量化规则" }, { path: "xg/moral-stat", title: "学期统计" }] },
      { title: "文明班评比", children: [{ path: "xg/civil", title: "评比排名", ext: true }, { path: "xg/civil-cycle", title: "评比周期", ext: true }] },
      { path: "xg/reward", title: "奖惩处分" },
      { title: "心理健康", children: [{ path: "xg/psy-batch", title: "普测批次", ext: true }, { path: "xg/psy-focus", title: "关注名单", ext: true }, { path: "xg/psy-record", title: "干预记录", ext: true }] },
      { path: "xg/hazard", title: "安全隐患随手拍", ext: true }, { path: "xg/ht-eval", title: "班主任考核", ext: true }] },
    { key: "dorm", domain: "二、学生与学工德育", owner: "学生科×宿管", title: "宿舍管理", icon: "hotel-bed-line", ext: true, children: [
      { path: "dorm/rooms", title: "楼栋房间" }, { path: "dorm/beds", title: "床位调整" }, { path: "dorm/check", title: "查寝评分" },
      { path: "dorm/return", title: "归寝考勤" }, { path: "dorm/best", title: "优秀宿舍" }] },

    { key: "edu", domain: "三、教学教务与实训", owner: "教务科×系部", title: "教学教务", icon: "book-open-line", children: [
      { path: "edu/course", title: "课程管理" }, { path: "edu/timetable", title: "课表管理" }, { path: "edu/adjust", title: "调停课管理" }, { path: "edu/rooms", title: "上课地点管理" }, { path: "edu/score", title: "成绩管理" },
      { path: "edu/teacher", title: "教师管理" }, { path: "edu/eval", title: "教学评价" },
      { path: "edu/cert", title: "1+X 证书", ext: true }, { path: "edu/contest", title: "技能竞赛", ext: true }] },
    { key: "lab", domain: "三、教学教务与实训", owner: "实训中心×系部", title: "实训管理", icon: "settings-5-line", ext: true, children: [
      { path: "lab/rooms", title: "实训室档案" }, { path: "lab/booking", title: "预约排期" }, { path: "lab/access", title: "安全准入" },
      { path: "lab/device", title: "设备台账" }, { path: "lab/warehouse", title: "仓库管理", ext: true }, { path: "lab/stock", title: "耗材库存", ext: true }] },

    { key: "intern", domain: "四、校企与招生就业", owner: "招就科×系部", title: "实习就业", icon: "briefcase-4-line", children: [
      { path: "intern/batch", title: "实习批次" }, { path: "intern/company", title: "合作企业（校方代维）" }, { path: "intern/post", title: "岗位与简历录用" },
      { path: "intern/agreement", title: "三方协议与在岗" }, { path: "intern/process", title: "过程与考勤管理" }, { path: "intern/comm", title: "校企通讯与通知" },
      { path: "intern/exam", title: "实习在线测评" }, { path: "intern/risk", title: "AI 风险队列", ext: true },
      { path: "intern/eval", title: "实习考评" }, { path: "intern/destination", title: "就业去向" }, { path: "intern/report", title: "质量报告" }] },
    { key: "enroll", domain: "四、校企与招生就业", owner: "招就科", title: "新生报名", icon: "graduation-cap-line", children: [
      { path: "enroll/plan", title: "招生计划" }, { path: "enroll/apply", title: "报名登记与审核" }, { path: "enroll/schools", title: "生源学校库" }, { path: "enroll/admit", title: "录取通知与报到" }] },

    { key: "cms", domain: "五、门户融媒与后勤财务", owner: "党政办×各系", title: "门户与融媒", icon: "article-line", children: [
      { path: "cms/layout", title: "首页装修与皮肤", ext: true }, { path: "cms/nav", title: "栏目与导航树" }, { path: "cms/articles", title: "新闻与公示" },
      { path: "cms/review", title: "三审三校", ext: true }, { path: "cms/topics", title: "专题专栏建站", ext: true }, { path: "cms/media", title: "宣传片与大屏总控", ext: true },
      { path: "cms/depts", title: "专业部与办事指南" }, { path: "cms/channels", title: "快速通道与站点" }, { path: "cms/ops", title: "安全与5年运维" }, { path: "cms/vr-ai", title: "VR 与 AI 知识库", ext: true }] },
    { key: "svc", domain: "五、门户融媒与后勤财务", owner: "总务科", title: "后勤报修", icon: "tools-line", children: [
      { path: "svc/repair", title: "报修工单" }, { path: "svc/rule", title: "派单规则" }, { path: "svc/staff", title: "维修人员" }, { path: "svc/satisfaction", title: "满意度统计" }] },
    { key: "fee", domain: "五、门户融媒与后勤财务", owner: "财务科", title: "财务管理系统", icon: "wallet-3-line", children: [
      { path: "fee/items", title: "收费项目" }, { path: "fee/batch", title: "批次导入与按日统计" }, { path: "fee/detail", title: "缴费明细" },
      { path: "fee/recon", title: "对账催缴" }, { path: "fee/budget", title: "部门预算与报销" }, { path: "fee/ledger", title: "收支总账与报表" }] },

    { key: "sys", domain: "六、组织权限与安全底座", owner: "信息中心", title: "系统管理", icon: "settings-3-line", children: [
      { path: "sys/org", title: "组织架构" }, { path: "sys/user", title: "用户管理" }, { path: "sys/role", title: "角色权限" }, { path: "sys/scope", title: "数据权限" },
      { path: "sys/term", title: "学年学期" }, { path: "sys/dict", title: "数据字典" }, { path: "sys/flow", title: "流程配置" }, { path: "sys/msg", title: "消息模板" }, { path: "sys/audit", title: "三员·等保与正版化" }] }
  ];

  const MENU = STD ? MENU_STD : MENU_FULL;

  // ---------- 科室 × 系部管理视角（切岗即自动裁切菜单 + 切换数据范围） ----------
  const ALL_PERSONAS = [
    { key: "all", label: "校级综合视角（全模块）", user: DATA.PERSONS.officer.name, role: "校领导 / 全局演示", menus: null, scope: ["school", "", ""], home: "wb/home" },
    { key: "xg", label: STD ? "学生科（学籍 / 日常管理）" : "学生科（学工 / 宿舍 / 心理）", user: "周*敏", role: "学生科 · 管理员", menus: STD ? ["wb", "stu", "xg", "stat"] : ["wb", "stu", "xg", "dorm", "stat"], scope: ["school", "", ""], home: "xg/leave" },
    { key: "edu", label: "教务科（课程 / 课表 / 调停课 / 成绩 / 师资）", user: "吴*平", role: "教务科 · 管理员", menus: ["wb", "stu", "edu", "stat"], scope: ["school", "", ""], home: "edu/course" },
    { key: "zjc", label: "招生就业科（实习就业 / 新生报名）", user: "谢*军", role: "招就科 · 管理员", menus: ["wb", "stu", "intern", "enroll", "stat"], scope: ["school", "", ""], home: "intern/post" },
    ...(STD ? [] : [
      { key: "lab", label: "实训中心（排期 / 准入 / 设备 / 仓库〔拓展〕）", user: "王*强", role: "实训中心 · 管理员", menus: ["wb", "lab", "svc", "stat"], scope: ["school", "", ""], home: "lab/booking" }
    ]),
    { key: "zw", label: STD ? "总务科 / 后勤（报修工单调度）" : "总务科 / 后勤（报修 / 随手拍）", user: "张*华", role: "总务科 · 管理员", menus: STD ? ["wb", "svc", "stat"] : ["wb", "svc", "dorm", "stat"], scope: ["school", "", ""], home: "svc/repair" },
    { key: "office", label: STD ? "党政办（办公 OA / 门户运维）" : "党政办 / 宣传（OA / 门户 CMS 与控屏）", user: "刘*明", role: "党政办公室 · 宣传", menus: ["wb", "oa", "cms", "stat"], scope: ["school", "", ""], home: "oa/doc" },
    { key: "fin", label: "财务科（批次导入与按日统计）", user: "李*梅", role: "财务室 · 管理员", menus: ["wb", "oa", "fee", "stu"], scope: ["school", "", ""], home: "fee/batch" },
    { key: "it", label: "信息中心（数据中台 / 自定义模块 / 等保）", user: "陈*工", role: "信息中心 · 系统员", menus: ["wb", "oa", "sys", "cms", "stat"], scope: ["school", "", ""], home: "stat/hub" },
    { key: "dept_zz", label: "智能制造系 / 专业部主任", user: "陈*国", role: "智能制造专业部 · 主任", menus: STD ? ["wb", "oa", "stu", "xg", "edu", "intern", "cms"] : ["wb", "oa", "stu", "xg", "dorm", "edu", "lab", "intern", "cms"], scope: ["dept", "智能制造专业部", ""], home: "wb/home" },
    { key: "dept_jt", label: "交通旅游(汽修)系 / 专业部主任", user: "邓*勇", role: "交通旅游专业部 · 主任", menus: STD ? ["wb", "oa", "stu", "xg", "edu", "intern", "cms"] : ["wb", "oa", "stu", "xg", "dorm", "edu", "lab", "intern", "cms"], scope: ["dept", "交通旅游专业部", ""], home: "wb/home" },
    { key: "dept_sw", label: "商务(工商)管理系 / 专业部主任", user: "罗*芬", role: "商务管理专业部 · 主任", menus: STD ? ["wb", "oa", "stu", "xg", "edu", "intern", "cms"] : ["wb", "oa", "stu", "xg", "dorm", "edu", "lab", "intern", "cms"], scope: ["dept", "商务管理专业部", ""], home: "wb/home" },
    { key: "ht", label: "班主任 · 24数控1班", user: DATA.PERSONS.headTeacher.name, role: "24数控1班 · 班主任", menus: STD ? ["wb", "oa", "stu", "xg", "edu", "intern", "svc"] : ["wb", "oa", "stu", "xg", "dorm", "edu", "intern", "svc"], hidePaths: ["oa/builder", "edu/course", "edu/teacher", "edu/eval", "svc/rule", "svc/staff", "svc/satisfaction"], scope: ["class", "", "24数控1班"], home: "wb/home" },
    { key: "teacher", label: "普通任课教师 · 智能制造部", user: "陈*强", role: "普通任课教师 · 教学与办公", isTeacher: true, menus: STD ? ["wb", "oa", "edu", "intern", "svc", "fee"] : ["wb", "oa", "edu", "lab", "intern", "svc", "fee"], hidePaths: ["oa/builder", "edu/course", "edu/teacher", "intern/batch", "intern/company", "intern/post", "intern/agreement", "intern/process", "intern/exam", "intern/risk", "intern/eval", "intern/destination", "intern/report", "svc/rule", "svc/staff", "svc/satisfaction", "fee/items", "fee/batch", "fee/detail", "fee/recon", "fee/ledger", "lab/rooms", "lab/access", "lab/device", "lab/warehouse", "lab/stock"], scope: ["class", "", "24数控1班"], home: "edu/timetable" },
    ...(STD ? [] : [
      { key: "ent_coop", label: "企业协同账号（预算外选配 · 仅本企业）", user: "张经理", role: "精密智造 · 预算外协同", company: DATA.PERSONS.mentor.company, menus: ["intern"], scope: ["school", "", ""], home: "intern/post" }
    ])
  ];
  const PERSONAS = ALL_PERSONAS;
  const DEPT_MODE = window.__DEPT_MODE__ || "";
  const DEPT_HIDE_PATHS = {
    xg: ["stat/hub", "stat/intern", "stat/svc"],
    zjc: ["stat/hub", "stat/xg", "stat/svc", "stu/change", "stu/parent"]
  };
  const _qPersona = DEPT_MODE || new URLSearchParams(location.search).get("persona");
  let curPersona = PERSONAS.find(x => x.key === _qPersona) || PERSONAS[0];
  let showAllMenus = false;

  // 路径索引（含面包屑，支持动态自定义模块热重建）
  const INDEX = {};
  function rebuildIndex() {
    Object.keys(INDEX).forEach(k => delete INDEX[k]);
    (function walk(nodes, trail, top) {
      nodes.forEach(n => {
        const t = trail.concat(n.title);
        const tp = top || n;
        if (n.path) INDEX[n.path] = { ...n, trail: t, top: tp };
        if (n.children) walk(n.children, t, tp);
      });
    })(MENU, [], null);
  }
  rebuildIndex();

  const PAGES = {};
  const st = { tabs: [], active: null, collapsed: false, openGroup: "wb" };
  let root, sideEl, tabsEl, bodyEl, sideRaf = 0;

  // ---------- 数据视角与细粒度写入/导入权限引擎（PC.perm） ----------
  const scope = { level: "school", dept: "", cls: "", label: "全校" };
  function isScopeLocked() {
    return !!(curPersona && (curPersona.company || (curPersona.scope && curPersona.scope[0] !== "school")));
  }
  function setScope(level, dept, cls) {
    scope.level = level; scope.dept = dept || ""; scope.cls = cls || "";
    scope.label = curPersona && curPersona.company ? curPersona.company : (level === "school" ? "全校" : level === "dept" ? dept : cls);
    renderScope();
    STORE.emit("scope:change", { ...scope });
    // 当前页重渲染，其它页签标脏
    st.tabs.forEach(t => (t.stale = t.path !== st.active));
    renderPage(st.active, true);
  }
  function scopeFilter(rows, deptKey = "dept", clsKey = "cls") {
    if (scope.level === "dept") return rows.filter(r => r[deptKey] === scope.dept);
    if (scope.level === "class") return rows.filter(r => r[clsKey] === scope.cls);
    return rows;
  }
  // 按视角缩放全校口径数字（专业部≈1/5，班级≈1/118）
  function scopeNum(n, minVal = 0) {
    if (scope.level === "dept") return Math.max(minVal, Math.round(n / 5.2));
    if (scope.level === "class") return Math.max(minVal, Math.round(n / DATA.SCHOOL.classes));
    return n;
  }

  const perm = {
    current() {
      const company = (curPersona && curPersona.company) || "";
      return {
        level: company ? "company" : scope.level,
        dept: scope.dept,
        cls: scope.cls,
        company,
        label: company || scope.label,
        role: curPersona ? curPersona.role : "管理员",
        personaKey: curPersona ? curPersona.key : "all",
        locked: isScopeLocked()
      };
    },
    isAdminBuilder() {
      return !curPersona || ["all", "it", "office"].includes(curPersona.key);
    },
    isTeacher() {
      return !!(curPersona && curPersona.isTeacher);
    },
    isHeadTeacher() {
      return !!(curPersona && curPersona.key === "ht");
    },
    canEditTimetable() {
      return !curPersona || !curPersona.isTeacher;
    },
    canAuditScore() {
      return !curPersona || !["ht", "teacher"].includes(curPersona.key);
    },
    canApproveAdjust(row) {
      if (!curPersona) return true;
      const k = curPersona.key;
      if (k === "all" || k === "edu") return !row || row.status === "dept_pending" || row.status === "edu_pending";
      if (k.startsWith("dept_")) return !row || (row.status === "dept_pending" && (!scope.dept || row.dept === scope.dept));
      return false;
    },
    canFinalApproveAdjust() {
      return !curPersona || curPersona.key === "all" || curPersona.key === "edu";
    },
    canCreateGroup() {
      return !curPersona || curPersona.key !== "ent_coop";
    },
    canManageRooms() {
      return !curPersona || ["all", "office", "it", "zw"].includes(curPersona.key);
    },
    canManageClassrooms(room) {
      if (!curPersona) return true;
      const k = curPersona.key;
      if (["all", "edu", "zw", "it"].includes(k)) return true;
      if (k.startsWith("dept_")) return !room || room.dept === scope.dept;
      return false;
    },
    allowedClasses() {
      if (scope.level === "class") return DATA.CLASSES.filter(c => c.name === scope.cls);
      if (scope.level === "dept") return DATA.CLASSES.filter(c => c.dept === scope.dept);
      return DATA.CLASSES;
    },
    allowedDepts() {
      if (scope.level === "dept") return DATA.DEPTS.filter(d => d.name === scope.dept);
      if (scope.level === "class") {
        const c = DATA.CLASSES.find(x => x.name === scope.cls);
        return c ? DATA.DEPTS.filter(d => d.name === c.dept) : DATA.DEPTS;
      }
      return DATA.DEPTS;
    },
    allowedStudents() {
      return scopeFilter(DATA.STUDENTS);
    },
    allowClass(clsName) {
      if (!clsName) return "";
      const c = DATA.CLASSES.find(x => x.name === clsName);
      if (!c) return `班级「${clsName}」不存在`;
      if (scope.level === "class" && c.name !== scope.cls) {
        return `越权拦截：当前仅允许操作管理班级「${scope.cls}」，禁止跨班操作「${clsName}」`;
      }
      if (scope.level === "dept" && c.dept !== scope.dept) {
        return `越权拦截：班级「${clsName}」属于${c.dept}，不在当前专业部「${scope.dept}」权限内`;
      }
      return "";
    },
    allowGradClass(clsName) {
      if (!clsName) return "";
      const mapped = clsName.replace(/^23/, "24");
      const c = DATA.CLASSES.find(x => x.name === clsName || x.name === mapped);
      if (scope.level === "class") {
        const myGrad = scope.cls.replace(/^24/, "23");
        if (clsName !== scope.cls && clsName !== myGrad) {
          return `越权拦截：当前班主任仅允许导入本班（${scope.cls} / ${myGrad}）毕业生去向`;
        }
      }
      if (scope.level === "dept" && c && c.dept !== scope.dept) {
        return `越权拦截：班级「${clsName}」不属于本专业部「${scope.dept}」`;
      }
      return "";
    },
    allowDept(deptName) {
      if (!deptName) return "";
      if (scope.level === "class") {
        const c = DATA.CLASSES.find(x => x.name === scope.cls);
        const myDept = c ? c.dept : "";
        if (myDept && deptName !== myDept) {
          return `越权拦截：当前仅具备「${scope.cls}（${myDept}）」范围权限，禁止跨部门操作「${deptName}」`;
        }
      }
      if (scope.level === "dept" && deptName !== scope.dept) {
        return `越权拦截：当前仅允许操作本专业部「${scope.dept}」，禁止跨部操作「${deptName}」`;
      }
      return "";
    },
    allowStudent(stuOrNo) {
      const s = typeof stuOrNo === "string" ? DATA.STUDENTS.find(x => x.no === stuOrNo) : stuOrNo;
      if (!s) return `学号「${stuOrNo}」在学籍库中不存在`;
      if (scope.level === "class" && s.cls !== scope.cls) {
        return `越权拦截：学生「${s.name}（${s.cls}）」不在当前管理班级「${scope.cls}」内`;
      }
      if (scope.level === "dept" && s.dept !== scope.dept) {
        return `越权拦截：学生「${s.name}（${s.dept}）」不在当前专业部「${scope.dept}」内`;
      }
      return "";
    },
    allowCompany(compName) {
      const co = curPersona && curPersona.company;
      if (co && compName && compName !== co) {
        return `越权拦截：企业协同账号仅允许维护本企业「${co}」数据`;
      }
      return "";
    },
    bannerText(subject = "数据") {
      const p = this.current();
      if (p.level === "class") return `数据权限约束（${p.role}）：当前仅允许录入/导入管理班级「${p.cls}」的${subject}，跨班级行将在校验阶段自动拦截并记入安全审计日志。`;
      if (p.level === "dept") return `数据权限约束（${p.role}）：当前仅允许录入/导入本专业部「${p.dept}」范围内的${subject}，跨专业部数据将被自动拦截。`;
      if (p.level === "company") return `数据权限约束（${p.role}）：当前仅限定本企业「${p.company}」数据范围，禁止跨企业维护或批量导入。`;
      return "";
    }
  };

  // ---------- 渲染：外框 ----------
  function mount(el) {
    root = el;
    el.innerHTML = `
      <div class="pc">
        <header class="oa-bar">
          <button class="icon-btn oa-menu-btn" data-m-side title="展开菜单">${icon("menu-unfold-line")}</button>
          <div class="oa-brand">${emblem(28)}<div><b>${esc(DATA.SCHOOL.shortName)} ${DEPT_MODE === "xg" ? "学生科" : DEPT_MODE === "zjc" ? "招就科" : "OA"}</b><small>${DEPT_MODE ? "科室专属管理后台" : "协同办公平台"}</small></div></div>
          ${DEPT_MODE ? "" : `<nav class="oa-nav">${[["首页", "wb/home"], ["公文", "oa/doc"], ["流程中心", "oa/flow"], ["会议", "oa/meeting"], ["知识库", "oa/kb"], ["智慧校园", ""]].map(([lbl, p]) => `<button data-oa="${lbl}" data-oa-path="${p}" class="${lbl === "智慧校园" ? "on" : ""}">${lbl}</button>`).join("")}</nav>`}
          <div class="oa-right">
            ${DEPT_MODE ? "" : `<div class="oa-persona" title="切换科室 / 专业系部管理视角">${icon("shield-user-line")}<select data-persona>${PERSONAS.map(p => `<option value="${p.key}" ${p.key === curPersona.key ? "selected" : ""}>${esc(p.label)}</option>`).join("")}</select></div>`}
            <span class="input-search oa-search">${icon("search-line")}<input class="input" placeholder="搜索学生 / 功能"></span>
            <button class="icon-btn oa-ico" data-bell title="消息">${icon("notification-3-line")}<span class="badge">5</span></button>
            <div class="oa-user" data-oa-user><span class="avatar">${esc(curPersona.user[0])}</span><div><b>${esc(curPersona.user)}</b><small>${esc(curPersona.role)}</small></div></div>
          </div>
        </header>
        <div class="pc-main">
          <div class="pc-side-mask" data-m-mask></div>
          <aside class="pc-side"></aside>
          <div class="pc-content">
            <div class="pc-tabs"><div class="pc-tabs-list"></div><div class="pc-scope"></div></div>
            <div class="pc-body"></div>
          </div>
        </div>
      </div>`;
    sideEl = $(".pc-side", el); tabsEl = $(".pc-tabs-list", el); bodyEl = $(".pc-body", el);
    renderSide(); renderScope();
    on(el, "click", "[data-oa]", (e, b) => {
      const p = b.dataset.oaPath;
      if (p) open(p);
      else open("wb/home");
    });
    on(el, "click", "[data-bell]", () => go("wb/alerts"));
    on(el, "change", "[data-persona]", (e, s) => setPersona(s.value, true));
    on($(".oa-search", el), "keydown", "input", (e, i) => { if (e.key === "Enter" && i.value.trim()) { go("stu/list", { q: i.value.trim() }); } });
    if (curPersona && curPersona.scope) {
      scope.level = curPersona.scope[0]; scope.dept = curPersona.scope[1] || ""; scope.cls = curPersona.scope[2] || "";
      scope.label = curPersona.company || (scope.level === "school" ? "全校" : scope.level === "dept" ? scope.dept : scope.cls);
      renderScope();
    }
    const initHome = (curPersona && curPersona.home) || "wb/home";
    const initMeta = INDEX[initHome];
    if (initMeta && initMeta.top) st.openGroup = initMeta.top.key;
    open(initHome);
  }

  function setPersona(key, jump) {
    const p = PERSONAS.find(x => x.key === key) || PERSONAS[0];
    curPersona = p; showAllMenus = false;
    const sel = root && $("[data-persona]", root); if (sel) sel.value = p.key;
    const u = root && $("[data-oa-user]", root);
    if (u) u.innerHTML = `<span class="avatar">${esc(p.user[0])}</span><div><b>${esc(p.user)}</b><small>${esc(p.role)}</small></div>`;
    const homeMeta = p.home && INDEX[p.home];
    st.openGroup = (homeMeta && homeMeta.top && homeMeta.top.key) || (p.menus && p.menus[0]) || "wb";
    setScope(p.scope[0], p.scope[1], p.scope[2]);
    renderSide(true);
    if (jump && p.home) open(p.home);
    UI.toast(`已切换至「${p.label}」· 菜单与数据范围已按权限裁切`, "info");
  }

  function cancelSideAnim() {
    if (sideRaf) { cancelAnimationFrame(sideRaf); sideRaf = 0; }
  }

  function activeTopKey() {
    const act = st.active ? INDEX[st.active] || PAGES[st.active] : null;
    return act && act.top ? act.top.key : (act && act.parent && INDEX[act.parent] ? INDEX[act.parent].top.key : null);
  }

  // 计算在「其它栏目全部收起、目标栏目处于当前展开态」时的精确最终纵坐标（不依赖过渡结束即可预知精确落点）
  function computeFinalGroupLayout(scrollBox, groupEl) {
    const padTop = parseFloat(getComputedStyle(scrollBox).paddingTop) || 6;
    const padBot = parseFloat(getComputedStyle(scrollBox).paddingBottom) || 6;
    let y = padTop;
    let targetTop = y;
    let anchorTop = y;
    let targetH = 40;
    let prevDomH = 0;
    const kids = Array.from(scrollBox.children);
    for (let i = 0; i < kids.length; i++) {
      const ch = kids[i];
      if (ch.classList.contains("m1")) {
        const btn = ch.querySelector(".m1-btn");
        const inner = ch.querySelector(".m1-children-inner");
        const isOpen = ch.classList.contains("open");
        const h = (btn ? btn.offsetHeight : 40) + (isOpen && inner ? inner.scrollHeight : 0);
        if (ch === groupEl) {
          targetTop = y;
          anchorTop = Math.max(0, y - prevDomH);
          targetH = h;
        }
        y += h;
        prevDomH = 0;
      } else {
        const h = ch.offsetHeight;
        y += h;
        prevDomH = ch.classList.contains("side-dom") ? h : 0;
      }
    }
    return { top: targetTop, anchorTop, height: targetH, totalHeight: y + padBot };
  }

  // 手风琴展开/收起时逐帧锁定目标栏目位置，不跳动、不跑偏，并确保展开的子菜单完整可见
  function anchorGroupSmooth(groupEl, prevRelY, preferTop = false) {
    const scrollBox = sideEl && sideEl.querySelector(".side-scroll");
    if (!scrollBox || !groupEl || st.collapsed) return;
    cancelSideAnim();
    const layout = computeFinalGroupLayout(scrollBox, groupEl);
    const viewH = scrollBox.clientHeight || 600;
    const finalMax = Math.max(0, layout.totalHeight - viewH);
    const isOpen = groupEl.classList.contains("open");

    let targetScroll;
    if (isOpen) {
      const maxValid = Math.min(finalMax, Math.max(0, layout.anchorTop - 8));
      const minValid = Math.min(finalMax, Math.max(0, layout.top + layout.height - viewH + 12));
      if (minValid <= maxValid) {
        if (preferTop || prevRelY == null) {
          // 外部跳转（如点击页签/PC.go）时，若已完整在可视区内则不动，否则舒适居中靠上展示
          const curTop = scrollBox.scrollTop;
          if (curTop >= minValid && curTop <= maxValid) targetScroll = curTop;
          else targetScroll = Math.max(minValid, Math.min(maxValid, layout.anchorTop - Math.min(72, Math.round(viewH * 0.12))));
        } else {
          // 用户直接点击栏目：优先锁定在鼠标原位置，仅在展开项超出底部或上方收起导致偏移时平滑贴合可视区
          const ideal = Math.max(0, Math.min(finalMax, layout.top - prevRelY));
          targetScroll = Math.max(minValid, Math.min(maxValid, ideal));
        }
      } else {
        // 超长子菜单高度超过侧栏可视区时，优先把点击的栏目头部固定在顶部可见位置
        targetScroll = maxValid;
      }
    } else {
      const keep = prevRelY == null ? scrollBox.scrollTop : (layout.top - prevRelY);
      targetScroll = Math.max(0, Math.min(finalMax, keep));
    }

    const startRelY = prevRelY != null ? prevRelY : (groupEl.getBoundingClientRect().top - scrollBox.getBoundingClientRect().top);
    const targetRelY = layout.top - targetScroll;
    const startTime = performance.now();
    const duration = 260;

    const tick = now => {
      if (!scrollBox.isConnected || !groupEl.isConnected) { sideRaf = 0; return; }
      const t = Math.min(1, (now - startTime) / duration);
      const ease = 1 - Math.pow(1 - t, 3);
      const desiredRelY = startRelY + (targetRelY - startRelY) * ease;
      const curRelY = groupEl.getBoundingClientRect().top - scrollBox.getBoundingClientRect().top;
      const delta = curRelY - desiredRelY;
      if (Math.abs(delta) > 0.4) scrollBox.scrollTop += delta;
      if (t < 1) {
        sideRaf = requestAnimationFrame(tick);
      } else {
        // 动画收尾精确对齐，彻底消除 1px 误差
        scrollBox.scrollTop = targetScroll;
        sideRaf = 0;
      }
    };
    sideRaf = requestAnimationFrame(tick);
  }

  function syncSideState() {
    if (!sideEl || !sideEl.querySelector(".side-scroll")) return renderSide(true);
    const actTop = activeTopKey();
    sideEl.className = "pc-side" + (st.collapsed ? " collapsed" : "");
    $$(".m1", sideEl).forEach(g => {
      const k = g.dataset.m1;
      g.classList.toggle("open", !st.collapsed && st.openGroup === k);
      g.classList.toggle("has-act", actTop === k);
    });
    $$(".m-item[data-p]", sideEl).forEach(btn => {
      const p = btn.dataset.p;
      const isAct = st.active === p || (PAGES[st.active] && PAGES[st.active].parent === p);
      btn.classList.toggle("act", !!isAct);
      const slot = btn.querySelector(".m-badge-slot");
      if (slot) slot.innerHTML = badgeFor(p);
    });
    const colBtn = sideEl.querySelector("[data-collapse]");
    if (colBtn) colBtn.innerHTML = `${icon(st.collapsed ? "menu-unfold-line" : "menu-fold-line")}<span class="m-t">${st.collapsed ? "展开菜单" : "收起菜单"}</span>`;
  }

  function renderSide(rebuild = false) {
    if (!sideEl) return;
    if (!rebuild && sideEl.querySelector(".side-scroll")) {
      syncSideState();
      return;
    }
    const prevScroll = sideEl.querySelector(".side-scroll") ? sideEl.querySelector(".side-scroll").scrollTop : 0;
    const actTop = activeTopKey();
    sideEl.className = "pc-side" + (st.collapsed ? " collapsed" : "");
    const visibleMenus = (!curPersona.menus || (showAllMenus && !DEPT_MODE)) ? MENU : MENU.filter(m => curPersona.menus.includes(m.key));
    const hiddenSet = new Set();
    if (!showAllMenus && curPersona.hidePaths) curPersona.hidePaths.forEach(p => hiddenSet.add(p));
    if (DEPT_MODE && DEPT_HIDE_PATHS[DEPT_MODE]) DEPT_HIDE_PATHS[DEPT_MODE].forEach(p => hiddenSet.add(p));
    const hiddenPaths = hiddenSet.size ? hiddenSet : null;
    let lastDom = "";
    const bodyHtml = visibleMenus.map(m => {
      const children = (m.children || []).map(c => {
        if (c.children) {
          const subs = hiddenPaths ? c.children.filter(cc => !hiddenPaths.has(cc.path)) : c.children;
          return subs.length ? { ...c, children: subs } : null;
        }
        return (hiddenPaths && hiddenPaths.has(c.path)) ? null : c;
      }).filter(Boolean);
      if (!children.length) return "";
      const isOpen = !st.collapsed && st.openGroup === m.key;
      const domHd = m.domain !== lastDom ? `<div class="side-dom"><span>${esc(m.domain)}</span></div>` : "";
      lastDom = m.domain;
      return `${domHd}<div class="m1 ${isOpen ? "open" : ""} ${actTop === m.key ? "has-act" : ""}" data-m1="${m.key}">
        <button class="m1-btn" data-g="${m.key}" title="${esc(m.title)}（${esc(m.owner)}）">${icon(m.icon)}<span class="m-t">${esc(m.title)}</span>${m.ext ? `<span class="tag ext sm-ext">扩展</span>` : ""}${icon("arrow-down-s-line", "m-arrow")}</button>
        <div class="m1-children"><div class="m1-children-inner">${children.map(c => c.children
          ? `<div class="m2-group"><div class="m2-title">${esc(c.title)}</div>${c.children.map(cc => item(cc, 3)).join("")}</div>`
          : item(c, 2)).join("")}</div></div></div>`;
    }).join("");
    const toggleAll = (curPersona.menus && !DEPT_MODE) ? `<button class="side-all-btn" data-toggle-all>${icon(showAllMenus ? "filter-3-line" : "apps-2-line")}${showAllMenus ? "仅看本岗菜单" : "展开全部模块"}</button>` : "";
    sideEl.innerHTML = `<div class="side-scroll">${bodyHtml}${toggleAll}</div>
    <button class="side-collapse" data-collapse>${icon(st.collapsed ? "menu-unfold-line" : "menu-fold-line")}<span class="m-t">${st.collapsed ? "展开菜单" : "收起菜单"}</span></button>`;
    const scrollBox = sideEl.querySelector(".side-scroll");
    if (scrollBox) {
      scrollBox.scrollTop = prevScroll;
      scrollBox.addEventListener("wheel", cancelSideAnim, { passive: true });
      scrollBox.addEventListener("touchstart", cancelSideAnim, { passive: true });
    }
    function item(n, lv) {
      const isAct = st.active === n.path || (PAGES[st.active] && PAGES[st.active].parent === n.path);
      return `<button class="m-item lv${lv} ${isAct ? "act" : ""}" data-p="${n.path}"><span class="m-t">${esc(n.title)}</span>${n.custom ? `<span class="tag brand sm-ext">自定义</span>` : n.ext ? `<span class="tag ext sm-ext">扩展</span>` : ""}<span class="m-badge-slot">${badgeFor(n.path)}</span></button>`;
    }
  }
  function badgeFor(path) {
    if (path === "wb/alerts") { const n = DOMAIN.ALERTS.filter(a => a.status === "todo").length; return n ? `<span class="badge">${n}</span>` : ""; }
    if (path === "oa/doc" && DOMAIN.OA) { const n = DOMAIN.OA.DOCS.filter(d => ["待核稿", "会签中", "待签批", "待用印", "待拟办", "待批示"].includes(d.status)).length; return n ? `<span class="badge">${n}</span>` : ""; }
    if (path === "oa/flow" && DOMAIN.OA) { const n = DOMAIN.OA.FLOWS.filter(f => f.status === "待审批").length; return n ? `<span class="badge">${n}</span>` : ""; }
    if (path === "oa/rooms" && DOMAIN.OA) { const n = DOMAIN.OA.MEETINGS.filter(m => m.approval === "待审批").length; return n ? `<span class="badge">${n}</span>` : ""; }
    if (path === "xg/leave") { const n = DOMAIN.LEAVES.filter(l => l.parent === "confirmed" && (l.teacher === "pending" || l.office === "pending")).length; return n ? `<span class="badge">${n}</span>` : ""; }
    if (path === "intern/risk") { const n = DOMAIN.RISKS.filter(r => r.status === "todo" && r.level === "high").length; return n ? `<span class="badge">${n}</span>` : ""; }
    if (path === "intern/post") { const n = DOMAIN.JOBS.filter(j => j.status.startsWith("待")).length; return n ? `<span class="badge">${n}</span>` : ""; }
    if (path === "intern/agreement") { const n = DOMAIN.AGREEMENTS.filter(a => a.status === "待招就科备案").length; return n ? `<span class="badge">${n}</span>` : ""; }
    if (path === "cms/review") { const n = DOMAIN.PORTAL.articles.filter(a => a.status.startsWith("待")).length; return n ? `<span class="badge">${n}</span>` : ""; }
    return "";
  }
  function bindSide() {
    on(root, "click", ".pc-side [data-g]", (e, b) => {
      const k = b.dataset.g;
      const scrollBox = sideEl.querySelector(".side-scroll");
      const groupEl = b.closest(".m1");
      const prevRelY = (scrollBox && groupEl)
        ? (groupEl.getBoundingClientRect().top - scrollBox.getBoundingClientRect().top)
        : null;
      if (st.collapsed) {
        st.collapsed = false;
        st.openGroup = k;
        syncSideState();
        anchorGroupSmooth(groupEl, null, true);
      } else {
        st.openGroup = st.openGroup === k ? null : k;
        syncSideState();
        anchorGroupSmooth(groupEl, prevRelY, false);
      }
    });
    const closeMobSide = () => { sideEl && sideEl.classList.remove("m-open"); const mk = $("[data-m-mask]", root); mk && mk.classList.remove("m-open"); };
    on(root, "click", "[data-m-side]", () => {
      if (!sideEl) return;
      const on_ = sideEl.classList.toggle("m-open");
      const mk = $("[data-m-mask]", root); mk && mk.classList.toggle("m-open", on_);
    });
    on(root, "click", "[data-m-mask]", closeMobSide);
    on(root, "click", ".pc-side [data-p]", (e, b) => { closeMobSide(); open(b.dataset.p, undefined, false, true); });
    on(root, "click", ".pc-side [data-collapse]", () => {
      cancelSideAnim();
      st.collapsed = !st.collapsed;
      syncSideState();
    });
    on(root, "click", ".pc-side [data-toggle-all]", () => { showAllMenus = !showAllMenus; renderSide(true); });
    on(root, "click", ".pc-tabs-list [data-t]", (e, b) => { if (e.target.closest("[data-close]")) return; open(b.dataset.t, undefined, true); });
    on(root, "click", ".pc-tabs-list [data-close]", (e, b) => { e.stopPropagation(); closeTab(b.dataset.close); });
    on(root, "click", "[data-crumb]", (e, b) => open(b.dataset.crumb));
  }

  function renderTabs() {
    tabsEl.innerHTML = st.tabs.map(t => `<button class="pc-tab ${t.path === st.active ? "on" : ""}" data-t="${t.path}" data-key="${esc(t.key)}">${esc(t.title)}${t.path === "wb/home" ? "" : `<span class="tab-x" data-close="${esc(t.key)}">${icon("close-line")}</span>`}</button>`).join("");
    const on_ = tabsEl.querySelector(".on"); if (on_) on_.scrollIntoView({ block: "nearest", inline: "nearest" });
  }

  function renderScope() {
    const el = root && $(".pc-scope", root);
    if (!el) return;
    if (isScopeLocked()) {
      const lbl = (curPersona && curPersona.company) ? `仅本企业 · ${curPersona.company}` : (curPersona && curPersona.isTeacher ? `仅本人任教 · ${scope.cls}` : (scope.level === "class" ? `仅管理班级 · ${scope.cls}` : `仅本专业部 · ${scope.dept}`));
      el.innerHTML = `<span class="tag brand" title="当前角色数据权限已按最小权限原则自动锁定，不可越权扩大范围">${icon("lock-line")} 权限锁定：${esc(lbl)}</span>`;
      el.onchange = null;
      return;
    }
    el.innerHTML = `<span class="muted">${icon("eye-line")} 数据视角</span>
      <select class="select" data-sl><option value="school" ${scope.level === "school" ? "selected" : ""}>全校</option><option value="dept" ${scope.level === "dept" ? "selected" : ""}>专业部</option><option value="class" ${scope.level === "class" ? "selected" : ""}>班级</option></select>
      ${scope.level === "dept" ? `<select class="select" data-sd>${DATA.DEPTS.map(d => `<option ${d.name === scope.dept ? "selected" : ""}>${d.name}</option>`).join("")}</select>` : ""}
      ${scope.level === "class" ? `<select class="select" data-sc>${["24数控1班", "24汽修2班", "25幼保1班", "25电商2班", "24网络1班"].map(c => `<option ${c === scope.cls ? "selected" : ""}>${c}</option>`).join("")}</select>` : ""}`;
    el.onchange = e => {
      if (e.target.matches("[data-sl]")) { const v = e.target.value; setScope(v, v === "dept" ? DATA.DEPTS[0].name : "", v === "class" ? "24数控1班" : ""); UI.toast(`已切换数据视角：${scope.label}（列表与导入权限已按视角同步生效）`, "info"); }
      if (e.target.matches("[data-sd]")) setScope("dept", e.target.value);
      if (e.target.matches("[data-sc]")) setScope("class", "", e.target.value);
    };
  }

  // ---------- 页签 / 页面 ----------
  function tabKey(path, params) { return params && Object.keys(params).length && PAGES[path] && PAGES[path].multi ? path + "?" + new URLSearchParams(params).toString() : path; }
  function open(path, params, fromTab, fromSide) {
    let tab = fromTab ? st.tabs.find(t => t.path === path || t.key === path) : null;
    if (!tab) {
      const key = tabKey(path, params);
      tab = st.tabs.find(t => t.key === key);
      if (!tab) {
        const meta = INDEX[path] || PAGES[path] || {};
        tab = { key, path, params: params || {}, title: (PAGES[path] && PAGES[path].tabTitle ? PAGES[path].tabTitle(params || {}) : null) || (PAGES[path] && PAGES[path].title) || meta.title || path, el: document.createElement("div") };
        tab.el.className = "pc-page";
        bodyEl.appendChild(tab.el);
        st.tabs.push(tab);
        if (st.tabs.length > 10) closeTab(st.tabs.find(t => t.path !== "wb/home" && t !== tab).key);
        tab.stale = true;
      } else if (params) { tab.params = params; tab.stale = true; }
    }
    st.active = tab.key;
    const meta = INDEX[tab.path];
    const parentMeta = (!meta && PAGES[tab.path] && PAGES[tab.path].parent) ? INDEX[PAGES[tab.path].parent] : null;
    const targetTop = (meta && meta.top && meta.top.key) || (parentMeta && parentMeta.top && parentMeta.top.key) || null;
    const groupChanged = !!(targetTop && st.openGroup !== targetTop);
    if (targetTop) st.openGroup = targetTop;
    $$(".pc-page", bodyEl).forEach(p => p.classList.toggle("on", p === tab.el));
    if (tab.stale) renderPage(tab.key);
    syncOaBar(tab.path);
    renderTabs();
    syncSideState();
    if (!fromSide && targetTop && !st.collapsed) {
      const grpEl = sideEl && sideEl.querySelector(`.m1[data-m1="${targetTop}"]`);
      if (grpEl && (groupChanged || fromTab)) anchorGroupSmooth(grpEl, null, true);
    }
    bodyEl.scrollTop = 0;
    if (App.current() === "pc") history.replaceState(null, "", location.pathname + location.search + "#pc/" + tab.path);
  }
  function syncOaBar(path) {
    if (!root) return;
    const match = { "wb/home": "首页", "oa/doc": "公文", "oa/flow": "流程中心", "oa/meeting": "会议", "oa/kb": "知识库" }[path] || "智慧校园";
    $$(".oa-nav [data-oa]", root).forEach(b => b.classList.toggle("on", b.dataset.oa === match));
  }
  function syncCustomModules(mods) {
    const activeIds = new Set();
    MENU.forEach(g => {
      if (g.children) g.children = g.children.filter(c => !c.custom);
    });
    Object.keys(PAGES).forEach(k => { if (k.startsWith("custom/")) delete PAGES[k]; });
    (mods || []).forEach(mod => {
      if (!mod.enabled || !mod.targets || !mod.targets.pc) return;
      const path = "custom/" + mod.id;
      activeIds.add(path);
      const grp = MENU.find(g => g.key === (mod.group || "oa")) || MENU.find(g => g.key === "oa") || MENU[0];
      grp.children.push({ path, title: mod.name, custom: true, customId: mod.id });
      PAGES[path] = {
        title: mod.name,
        render(el, ctx) { DOMAIN.OA && DOMAIN.OA.renderCustomPage(mod.id, el, ctx); }
      };
    });
    rebuildIndex();
    if (root) {
      // 更新或关闭已打开的自定义模块页签
      st.tabs.slice().forEach(t => {
        if (t.path.startsWith("custom/")) {
          if (!activeIds.has(t.path)) closeTab(t.key);
          else {
            t.title = (INDEX[t.path] && INDEX[t.path].title) || t.title;
            t.stale = true;
            if (t.key === st.active) renderPage(t.key, true);
          }
        }
      });
      renderTabs();
      renderSide(true);
    }
  }
  function closeTab(key) {
    const i = st.tabs.findIndex(t => t.key === key);
    if (i < 0) return;
    const [t] = st.tabs.splice(i, 1);
    t.el.remove();
    if (st.active === key) { const n = st.tabs[Math.max(0, i - 1)]; open(n.key, undefined, true); }
    else renderTabs();
  }
  function renderPage(key, force) {
    const tab = st.tabs.find(t => t.key === key);
    if (!tab) return;
    tab.stale = false;
    const def = PAGES[tab.path];
    const meta = INDEX[tab.path] || {};
    const trail = meta.trail || (def && def.parent && INDEX[def.parent] ? INDEX[def.parent].trail.concat(def.title) : ["智慧校园", def ? def.title : tab.path]);
    const crumbs = ["智慧校园"].concat(trail).map((t, i, a) => {
      const isParent = def && def.parent && i === a.length - 2;
      return isParent ? `<a data-crumb="${def.parent}">${esc(t)}</a>` : `<span>${esc(t)}</span>`;
    }).join(`<i>/</i>`);
    tab.el.innerHTML = `<div class="crumbs">${crumbs}${!STD && (meta.ext || (meta.top && meta.top.ext)) ? UI.ext("超纲拓展 · 不在原需求7项内") : ""}</div><div class="page-root"></div>`;
    const pr = $(".page-root", tab.el);
    if (!def) { pr.innerHTML = `<div class="card">${UI.empty("该页面正在建设中", "hammer-line")}</div>`; return; }
    const ctx = {
      path: tab.path, params: tab.params || {}, scope: { ...scope },
      go, refresh: () => renderPage(key),
      setTitle(t) { tab.title = t; renderTabs(); }
    };
    try { def.render(pr, ctx); }
    catch (err) { console.error(err); pr.innerHTML = `<div class="card">${UI.empty("页面渲染出错：" + err.message, "error-warning-line")}</div>`; }
  }
  function go(path, params) { if (App.current() !== "pc") App.go("pc"); open(path, params); }

  // 页面头部（标题 + 描述 + 操作）
  function header({ title, desc, actions = "", tags = "" }) {
    return `<div class="page-hd"><div><h2>${esc(title)} ${tags}</h2>${desc ? `<p>${desc}</p>` : ""}</div><div class="row">${actions}</div></div>`;
  }

  const PC = {
    MENU, INDEX, PAGES, PERSONAS, scope, scopeFilter, scopeNum, perm, header, go, open, setScope, setPersona,
    syncCustomModules,
    persona: () => curPersona,
    page(path, def) { PAGES[path] = def; },
    refreshSide: () => root && renderSide(),
    refreshActive: () => st.active && renderPage(st.active)
  };
  window.PC = PC;

  App.view("pc", {
    label: "PC 管理端", icon: "computer-line", group: "product",
    mount(el) { mount(el); bindSide(); STORE.on("*", ev => { if (/^(leave|alert|risk|job|agreement|cms|screen|app|oa|custom):/.test(ev)) renderSide(); }); },
    show(el, sub) {
      if (!sub) return;
      if (sub.startsWith("@")) {
        const idx = sub.indexOf("/");
        const pKey = idx > 0 ? sub.slice(1, idx) : sub.slice(1);
        const rest = idx > 0 ? sub.slice(idx + 1) : "";
        const targetP = PERSONAS.find(x => x.key === pKey);
        if (targetP && (!curPersona || curPersona.key !== pKey)) setPersona(pKey, !rest);
        if (rest && (INDEX[rest] || PAGES[rest])) open(rest);
        else if (targetP && targetP.home) open(targetP.home);
        return;
      }
      if (INDEX[sub] || PAGES[sub]) open(sub);
    }
  });
})();
