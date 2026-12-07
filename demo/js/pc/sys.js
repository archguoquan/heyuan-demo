/* =========================================================
   PC · 系统管理（主线 C：9 个页面全部做到可配置、可联动）
   页面：sys/org | sys/user | sys/role | sys/scope | sys/term
         sys/dict | sys/flow | sys/msg | sys/audit
   ========================================================= */
(function () {
  "use strict";
  const { $, $$, icon, esc, tag, kpis, card, table, ops, drawer, modal, confirm, desc, timeline, form, readForm, tabs, toast, progress, style } = UI;
  const { SCHOOL, DEPTS, OFFICES, TEACHERS, STUDENTS, CLASSES, PERSONS, makeRng, genName, maskName, maskPhone, fmt, fmtDate, daysAgo } = DATA;
  const ME = PERSONS.officer.name;
  const ADMIN = PERSONS.admin.name;
  const rng = makeRng(202609);

  style("sys", `
    .sys-split { display: grid; grid-template-columns: 260px minmax(0, 1fr); gap: 12px; align-items: start; }
    .sys-list { padding: 6px; display: flex; flex-direction: column; gap: 2px; }
    .sys-li { border: 0; background: none; width: 100%; text-align: left; padding: 9px 12px; border-radius: var(--r-pc); display: flex; align-items: center; gap: 8px; color: var(--fg); font-size: 13px; }
    .sys-li:hover { background: var(--surface-2); }
    .sys-li.on { background: var(--brand-50); color: var(--brand); font-weight: 600; }
    .sys-li .cnt { margin-left: auto; font-size: 12px; color: var(--fg-3); font-family: var(--font-num); }
    .sys-cal { display: grid; grid-template-columns: repeat(5, minmax(0, 1fr)); gap: 8px; }
    .sys-wk { border: 1px solid var(--line-2); border-radius: var(--r-pc); padding: 10px 12px; background: var(--surface); cursor: pointer; transition: border-color .15s; }
    .sys-wk:hover { border-color: var(--brand-400); }
    .sys-wk.cur { border-color: var(--brand); background: var(--brand-50); }
    .sys-wk .wn { display: flex; justify-content: space-between; align-items: center; font-weight: 600; font-size: 13px; }
    .sys-wk .wd { font-size: 12px; color: var(--fg-3); margin-top: 2px; font-family: var(--font-num); }
    .sys-wk .wm { font-size: 12px; color: var(--fg-2); margin-top: 6px; min-height: 18px; }
    .sys-triad { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 12px; }
    .sys-tcard { border: 1px solid var(--line); border-radius: var(--r-pc); padding: 16px; background: var(--surface); }
    .sys-tcard .tc-hd { display: flex; align-items: center; gap: 10px; padding-bottom: 12px; border-bottom: 1px solid var(--line-2); }
    .sys-tcard .tc-ico { width: 38px; height: 38px; border-radius: var(--r-pc); background: var(--brand-50); color: var(--brand); display: grid; place-items: center; font-size: 20px; flex: none; }
    .sys-tcard ul { margin: 10px 0 0; padding-left: 18px; font-size: 13px; color: var(--fg-2); }
    .sys-tcard ul li { margin-bottom: 4px; }
    .sys-tcard .tc-ban { margin-top: 10px; padding: 8px 10px; background: var(--danger-50); border: 1px solid #F1CCC8; border-radius: var(--r-pc); font-size: 12px; color: var(--danger); }
    .sys-var { display: inline-flex; align-items: center; height: 24px; padding: 0 8px; border: 1px solid var(--brand-200); background: var(--brand-50); color: var(--brand); border-radius: 3px; font-size: 12px; font-family: monospace; cursor: pointer; }
    .sys-var:hover { background: var(--brand-100); }
    .sys-wx { border: 1px solid var(--line); border-radius: 8px; background: var(--surface-2); padding: 14px; }
    .sys-wx-card { background: #fff; border: 1px solid var(--line-2); border-radius: 6px; padding: 14px; max-width: 340px; margin: 0 auto; box-shadow: var(--shadow-1); }
    .sys-wx-card .wx-hd { font-size: 12px; color: var(--fg-3); display: flex; justify-content: space-between; margin-bottom: 8px; }
    .sys-wx-card .wx-t { font-size: 14px; font-weight: 600; margin-bottom: 8px; }
    .sys-wx-card .wx-bd { font-size: 13px; color: var(--fg-2); line-height: 1.7; white-space: pre-wrap; }
    .sys-wx-card .wx-ft { margin-top: 10px; padding-top: 8px; border-top: 1px solid var(--line-2); display: flex; justify-content: space-between; font-size: 12px; color: var(--brand); }
    .sys-flow-sim .fn.hit { border-color: var(--ok); background: var(--ok-50); }
    .sys-flow-sim .fn.skip { opacity: .45; }
    .sys-pol-grid { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 12px; }
    .sys-pol-row { display: flex; align-items: center; justify-content: space-between; padding: 10px 12px; border: 1px solid var(--line-2); border-radius: var(--r-pc); background: var(--surface); gap: 12px; }
    .sys-pol-row b { font-size: 13px; display: block; }
    .sys-pol-row small { font-size: 12px; color: var(--fg-3); }
    @media (max-width: 1180px) { .sys-triad, .sys-pol-grid { grid-template-columns: 1fr; } .sys-cal { grid-template-columns: repeat(4, minmax(0, 1fr)); } }
  `);

  // =========================================================
  // 0. 预置审计日志（补齐历史留痕，保持运行时新增记录在最前）
  // =========================================================
  const SEED_AUDIT = [
    ["财务管理员(李*梅)", "导出对账单", "2026年12月教材代收批次", "成功", "商户号与银行卡号已掩码"],
    ["班主任(陈*华)", "审批电子假条", "QJ2026120401 林*宇 事假 1.5 天", "成功", "家长手机号 137****0412 已脱敏"],
    ["接口网关", "拉取智威考勤增量", "智威门禁考勤接口（26 条）", "成功", "国密 TLS 双向验签通过"],
    ["未知IP(183.62.*.*)", "账号口令登录", "账号 admin 连续 5 次口令错误", "已拦截", "触发 15 分钟登录锁定并告警"],
    ["学生科(周*敏)", "查看心理关注档案", "吴*琪（25电商2班）评估量表", "成功", "二次授权验证通过 · 留痕"],
    ["安全保密员(张*安)", "调整角色权限", "班主任角色新增「德育量化录入」", "成功", "三员权限隔离校验通过"],
    ["系统管理员", "同步 OA 组织架构", "增量同步 10 个行政科室 / 5 个专业部", "成功", "无冲突，更新 2 条岗位信息"],
    ["招就科(周*敏)", "派发 AI 实习风险", "FX001 张*峰（欠薪/超时风险）", "成功", "学生身份证号 SM4 密文存储"],
    ["班主任(黄*强)", "登记预警跟进", "YJ20261204001 5栋403 未归寝", "成功", "已推送家长微信与短信"],
    ["实训中心(王*强)", "更新实训准入规则", "开启「未通过安全准入禁止预约」", "成功", "全校 133 间实训室生效"],
    ["安全审计员(林*明)", "导出月度审计报告", "2026年11月全量操作审计日志", "成功", "审计只读权限核验通过"],
    ["总务科(张师傅)", "工单完工核销", "BX2026120394 尚技楼 G303 空调", "成功", "现场扫码留痕"],
    ["教务科(吴*平)", "审核发布成绩", "2026-1 期中 24数控1班 12 门课程", "成功", "成绩锁定防篡改"],
    ["系统管理员", "重置用户密码", "企业导师 王主管 账号密码重置", "成功", "首次登录强制改密"],
    ["接口网关", "推送智威门禁放行", "QJ2026120401 校南门人脸闸机", "成功", "放行时段 14:00-次日 20:00"],
    ["学生科(周*敏)", "修改文明班评比权重", "第 14 周评比周期参数更新", "成功", "实时重算 118 个班级排名"],
    ["安全保密员(张*安)", "核查 SM4 加密字段", "学生/教职工敏感信息加密巡检", "成功", "身份证、手机号 100% 密文"],
    ["班主任(陈*华)", "录入德育量化记录", "24数控1班 林*宇 技能竞赛获奖 +10", "成功", "同步计入个人与班级得分"],
    ["系统管理员", "配置数据权限", "智能制造专业部主任 → 本专业部范围", "成功", "跨部数据访问已隔离"],
    ["学生科(周*敏)", "导出职教状态数据", "2026 秋季中职状态数据上报包", "成功", "符合部颁字段校验规范"]
  ];
  SEED_AUDIT.forEach((r, i) => {
    const d = daysAgo(Math.floor(i / 4), 16 - (i % 8), (i * 13) % 60);
    STORE.audit.push({
      id: "AU" + (100020 - i),
      time: fmtDate(d, true) + ":" + String((i * 17) % 60).padStart(2, "0"),
      actor: r[0], action: r[1], target: r[2], result: r[3], masked: r[4],
      ip: r[3] === "已拦截" ? "183.62.41.19" : "10.12.8." + (18 + i * 3)
    });
  });

  // =========================================================
  // 共享配置状态（供 sys/* 各页协同）
  // =========================================================
  let lastOaSync = "2026-12-04 08:00:12";
  const ORG_EXTRA = {}; // 新增部门挂在此处

  // 角色数据
  const ROLES = [
    { id: "R_LEADER", name: "校领导", code: "school_leader", builtin: true, count: 6, desc: "查看全校驾驶舱、专题统计与重要审批", scope: "school", scopeVal: "", mask: false, mp: ["教师基础办公", "领导驾驶舱"] },
    { id: "R_XG", name: "学生科管理员", code: "xg_admin", builtin: true, count: 8, desc: (window.App && App.isStandard && App.isStandard()) ? "负责学籍管理、电子假条超期复审、德育量化、奖惩与安全预警" : "负责学工德育、电子假条超期复审、宿舍、心理与安全预警", scope: "school", scopeVal: "", mask: true, mp: ["教师基础办公", "班主任工作台"] },
    { id: "R_EDU", name: "教务科管理员", code: "edu_admin", builtin: true, count: 7, desc: (window.App && App.isStandard && App.isStandard()) ? "负责课程管理、课表编排、调停课、成绩审核、教师管理与教学评价" : "负责课表导入、成绩审核、教学评价、1+X 证书与竞赛", scope: "school", scopeVal: "", mask: true, mp: ["教师基础办公"] },
    { id: "R_INTERN", name: "招就科管理员", code: "intern_admin", builtin: true, count: 6, desc: (window.App && App.isStandard && App.isStandard()) ? "负责顶岗实习批次、合作企业库、协议备案、实习考评、就业跟踪与新生报名" : "负责顶岗实习批次、企业库、AI 风险督办、就业与招生", scope: "school", scopeVal: "", mask: true, mp: ["教师基础办公"] },
    ...((window.App && App.isStandard && App.isStandard()) ? [] : [
      { id: "R_LAB", name: "实训中心管理员", code: "lab_admin", builtin: true, count: 12, desc: "负责 133 间实训室预约排期、安全准入题库、设备与耗材", scope: "school", scopeVal: "", mask: true, mp: ["教师基础办公", "实训管理"] }
    ]),
    { id: "R_OFFICE", name: "党政办宣传管理员", code: "office_cms", builtin: true, count: 4, desc: "负责门户官网栏目、焦点图、新闻通知发布与信息公开", scope: "school", scopeVal: "", mask: true, mp: ["教师基础办公"] },
    { id: "R_DEPT", name: "专业部主任", code: "dept_director", builtin: false, count: 15, desc: (window.App && App.isStandard && App.isStandard()) ? "管辖本专业部学生、班级、二级审批（请假/岗位/成绩）与门户投稿" : "管辖本专业部学生、班级、二级审批（请假/岗位/成绩）、本系实训室与门户投稿", scope: "dept", scopeVal: "智能制造专业部", mask: true, mp: ["教师基础办公", "班主任工作台"] },
    { id: "R_HT", name: "班主任", code: "head_teacher", builtin: false, count: SCHOOL.headTeachers, desc: "管辖所带班级学籍、假条审批、德育、本班课表录入/调整、本班成绩查看、实习跟进、OA 办公与本班教室/宿舍报修", scope: "class", scopeVal: "24数控1班", mask: true, mp: ["教师基础办公", "班主任工作台"] },
    { id: "R_TEACHER", name: "任课教师", code: "teacher", builtin: false, count: 196, desc: (window.App && App.isStandard && App.isStandard()) ? "办公 OA（公文阅办/流程申请/会议/知识库/自定义填报）、本人课表与调代课申请、任教课程成绩录入、本人评教查看、教室报修提报与经费报销申请" : "办公 OA（公文阅办/流程申请/会议/知识库/自定义填报）、本人课表与调代课申请、任教课程成绩录入、本人评教查看、教室报修提报与经费报销申请（完整版含实训室预约）", scope: "self", scopeVal: "", mask: true, mp: ["教师基础办公"] },
    { id: "R_SVC", name: "总务后勤管理员", code: "svc_admin", builtin: false, count: 14, desc: (window.App && App.isStandard && App.isStandard()) ? "负责全校报修工单派单、超时督办、维修人员与满意度统计" : "负责全校报修工单派单、超时督办、维修人员与随手拍整改", scope: "school", scopeVal: "", mask: true, mp: ["教师基础办公", "后勤维修调度"] },
    { id: "R_FEE", name: "财务管理员", code: "fee_admin", builtin: false, count: 4, desc: "负责代收代缴项目、月度批次导入、按日统计、催缴与 T+1 对账", scope: "school", scopeVal: "", mask: true, mp: ["教师基础办公", "财务代收代缴"] },
    { id: "R_ENROLL_EXT", name: "招生专项专员（非科室）", code: "enroll_ext", builtin: false, count: 4, desc: "面向招生办外聘临聘人员、驻县片区招生联络员及跨部借调招生人员；独立手机号/账号登录、不占 OA 行政科室编制、支持按负责县区/本人招录生源隔离与有效期自动停用", scope: "area", scopeVal: "龙川县片区", mask: true, mp: ["新生报名跟进"] },
    ...((window.App && App.isStandard && App.isStandard()) ? [] : [
      { id: "R_ENT_COOP", name: "企业协同维护员（预算外选配）", code: "enterprise_coop", builtin: false, count: 0, outOfBudget: true, desc: "【不在本期预算范围内】企业通常不设专人维护学校系统，日常企业库、岗位与协议均由招就科/系部在统一 PC 后台代维护；后续若个别合作企业确需专人维护，仅需在统一后台为其开通此角色并限定单企业数据范围，无需另建独立企业端", scope: "company", scopeVal: DATA.PERSONS.mentor.company, mask: true, mp: [] }
    ])
  ];

  // 默认功能权限映射（roleId -> Set("path:act")）
  const ROLE_PERMS = {};
  const ACTS = ["查看", "新增", "编辑", "审核", "导出"];
  function allLeafPaths(menuKeys) {
    const out = [];
    const walk = ns => ns.forEach(n => { if (n.path) out.push(n.path); if (n.children) walk(n.children); });
    PC.MENU.forEach(m => { if (!menuKeys || menuKeys.includes(m.key)) walk(m.children); });
    return out;
  }
  function initRolePerms() {
    const map = {
      R_LEADER: { keys: ["wb", "stu", "xg", "dorm", "edu", "intern", "lab", "svc", "stat"], acts: ["查看", "审核", "导出"] },
      R_XG: { keys: ["wb", "stu", "xg", "dorm", "stat"], acts: ACTS },
      R_EDU: { keys: ["wb", "stu", "edu", "stat"], acts: ACTS },
      R_INTERN: { keys: ["wb", "stu", "intern", "enroll", "stat"], acts: ACTS },
      R_LAB: { keys: ["wb", "lab", "svc", "stat"], acts: ACTS },
      R_OFFICE: { keys: ["wb", "cms", "stat"], acts: ACTS },
      R_DEPT: { keys: ["wb", "stu", "xg", "dorm", "edu", "intern", "lab", "cms", "stat"], acts: ["查看", "新增", "审核", "导出"] },
      R_HT: { keys: ["wb", "oa", "stu", "xg", "dorm", "edu", "intern", "svc"], acts: ["查看", "新增", "审核"], drop: ["oa/builder", "edu/course", "edu/teacher", "edu/eval", "svc/rule", "svc/staff", "svc/satisfaction"] },
      R_TEACHER: { keys: ["wb", "oa", "edu", "lab", "svc", "fee"], acts: ["查看", "新增"], drop: ["oa/builder", "edu/course", "edu/teacher", "svc/rule", "svc/staff", "svc/satisfaction", "fee/items", "fee/batch", "fee/detail", "fee/recon", "fee/ledger", "lab/rooms", "lab/access", "lab/device", "lab/warehouse", "lab/stock"] },
      R_SVC: { keys: ["wb", "svc", "dorm", "lab"], acts: ACTS },
      R_FEE: { keys: ["wb", "fee", "stu"], acts: ["查看", "新增", "编辑", "导出"] },
      R_ENROLL_EXT: { keys: ["wb", "enroll"], acts: ["查看", "新增", "编辑"] },
      R_ENT_COOP: { keys: ["intern"], acts: ["查看", "新增", "编辑"] }
    };
    ROLES.forEach(r => {
      const cfg = map[r.id] || { keys: ["wb"], acts: ["查看"] };
      const drop = new Set(cfg.drop || []);
      const s = new Set();
      allLeafPaths(cfg.keys).filter(p => !drop.has(p)).forEach(p => cfg.acts.forEach(a => s.add(p + ":" + a)));
      ROLE_PERMS[r.id] = s;
    });
  }
  initRolePerms();

  // =========================================================
  // 1. sys/org 组织架构
  // =========================================================
  const ORG_LEADERS = {
    "党政办公室": "刘*明", "教务科": "吴*平", "学生科": "周*敏", "招生与就业指导科": "谢*军",
    "实训中心": "王*强", "总务科": "张*华", "财务室": "李*梅", "培训科": "郑*红", "团委": "邱*莹", "心理健康教育中心": "何*梅",
    "智能制造专业部": "陈*国", "电子信息专业部": "黄*涛", "交通旅游专业部": "邓*勇", "商务管理专业部": "罗*芬", "艺术教育专业部": "曾*丽"
  };
  const STAFF = TEACHERS.map((t, i) => ({
    ...t,
    id: t.no,
    role: i === 0 ? "学生科管理员" : t.post === "班主任" ? "班主任" : t.post === "行政" ? "教务科管理员" : t.post === "后勤" ? "总务后勤管理员" : "任课教师",
    dual: t.title.includes("实习") || i % 3 === 0,
    enabled: i !== 19
  }));
  // 把核心人物放前面
  [
    { id: PERSONS.officer.no, no: PERSONS.officer.no, fullName: PERSONS.officer.fullName, name: PERSONS.officer.name, gender: "女", org: "学生科", title: "高级讲师", post: "行政", phone: "138****9091", oa: true, role: "学生科管理员", dual: true, enabled: true },
    { id: PERSONS.headTeacher.no, no: PERSONS.headTeacher.no, fullName: PERSONS.headTeacher.fullName, name: PERSONS.headTeacher.name, gender: "男", org: "智能制造专业部", title: "高级实习指导教师", post: "班主任", phone: PERSONS.headTeacher.phone, oa: true, role: "班主任", dual: true, enabled: true },
    { id: "T2017014", no: "T2017014", fullName: "李雪梅", name: "李*梅", gender: "女", org: "财务室", title: "中级会计师", post: "行政", phone: "137****1402", oa: true, role: "财务管理员", dual: false, enabled: true },
    { id: "T2020063", no: "T2020063", fullName: "王志强", name: "王*强", gender: "男", org: "实训中心", title: "高级工程师", post: "行政", phone: "139****6308", oa: true, role: "实训中心管理员", dual: true, enabled: true }
  ].reverse().forEach(x => { if (!STAFF.some(s => s.no === x.no)) STAFF.unshift(x); });

  // 非 OA 科室编制的专项工作组 & 外聘/借调/专项人员台账（如招生办非科室人员）
  const SPECIAL_GROUPS = [
    { name: "招生办专项组（非科室）", code: "SP-ENROLL-01", leader: "谢*军（招就科兼管）", desc: "归口管理招生办外聘临聘专员、驻县片区招生联络员及跨专业部借调兼职招生员；独立于 OA 行政科室编制，OA 同步不覆盖。" },
    { name: "后勤外包运维组（非科室）", code: "SP-SVC-02", leader: "张*华（总务科兼管）", desc: "归口管理外聘宿管、驻校安保及弱电外包运维专员，按合同有效期自动停权。" }
  ];
  const USER_EXTERNAL = [
    { id: "EXT202601", no: "EXT202601", acct: "139****6611", fullName: "廖志明", name: "廖*明", group: "招生办专项组（非科室）", source: "外聘临聘", role: "招生专项专员（非科室）", area: "源城区 / 江东新区", expire: "2027-09-30", oa: false, enabled: true, lastLogin: "2026-12-04 15:20" },
    { id: "EXT202602", no: "EXT202602", acct: "138****4218", fullName: "骆建伟", name: "骆*伟", group: "招生办专项组（非科室）", source: "驻县片区招生员", role: "招生专项专员（非科室）", area: "龙川县片区", expire: "2027-08-31", oa: false, enabled: true, lastLogin: "2026-12-04 11:45" },
    { id: "EXT202603", no: "EXT202603", acct: "137****8932", fullName: "邹丽芳", name: "邹*芳", group: "招生办专项组（非科室）", source: "驻县片区招生员", role: "招生专项专员（非科室）", area: "紫金县片区", expire: "2027-08-31", oa: false, enabled: true, lastLogin: "2026-12-03 18:10" },
    { id: "EXT202604", no: "EXT202604", acct: "136****5509", fullName: "彭俊辉", name: "彭*辉", group: "招生办专项组（非科室）", source: "跨部借调兼职", role: "招生专项专员（非科室）", area: "智能制造对口生源", expire: "2027-07-15", oa: true, enabled: true, lastLogin: "2026-12-04 09:30" },
    { id: "EXT202605", no: "EXT202605", acct: "135****7741", fullName: "赖国强", name: "赖*强", group: "后勤外包运维组（非科室）", source: "外包驻校人员", role: "总务后勤管理员", area: "实训楼 / 宿舍区运维", expire: "2027-06-30", oa: false, enabled: true, lastLogin: "2026-12-04 08:15" }
  ];
  const EXT_SOURCE_TONE = { "外聘临聘": "accent", "驻县片区招生员": "brand", "跨部借调兼职": "ok", "外包驻校人员": "warn" };

  PC.page("sys/org", {
    render(el) {
      let selOrg = "ALL";
      const allOrgs = () => [...OFFICES, ...DEPTS.map(d => d.name), ...Object.keys(ORG_EXTRA)];
      const isSpecial = name => SPECIAL_GROUPS.some(g => g.name === name);
      const cntOf = name => name === "ALL" ? SCHOOL.teachers : isSpecial(name) ? USER_EXTERNAL.filter(u => u.group === name).length : STAFF.filter(s => s.org === name).length;

      el.innerHTML = `
        ${PC.header({
          title: "组织架构",
          desc: `对接学校 OA 组织树维护行政科室与专业部，并单设「专项工作组（非科室）」管理招生办外聘/借调等非编制人员 · 上次同步：<span class="num" data-sync-t>${lastOaSync}</span>`,
          actions: `<button class="btn" data-sync>${icon("refresh-line")}同步 OA 组织树</button><button class="btn" data-add-org>${icon("organization-chart")}新增部门 / 专项组</button><button class="btn primary" data-add-staff>${icon("user-add-line")}新增教职工</button>`
        })}
        ${kpis([
          { label: "教职工总数", value: fmt(SCHOOL.teachers), unit: "人", icon: "team-line", foot: "含专任教师 / 行政 / 实训 / 后勤" },
          { label: "科室 / 专业部 / 专项组", value: `${OFFICES.length} / ${DEPTS.length} / ${SPECIAL_GROUPS.length}`, icon: "government-line", foot: `专项组非科室 ${USER_EXTERNAL.length} 人（OA同步不覆盖）` },
          { label: "在岗班主任", value: SCHOOL.headTeachers, unit: "人", icon: "user-star-line", foot: "已绑定班级数据权限" },
          { label: "OA 单点映射率", value: "100", unit: "%", icon: "link-m", foot: "非科室人员支持独立手机登录" }
        ], 4)}
        <div class="sys-split">
          <div class="card"><div class="card-hd"><h3>组织树（OA 编制 + 专项组）</h3></div><div class="tree" data-tree></div></div>
          <div class="col" style="gap:12px;">
            <div class="card" data-org-info></div>
            <div class="card" data-tbl></div>
          </div>
        </div>`;

      function renderTree() {
        const node = (key, label, ic, lv, cnt) => `<div class="tn ${selOrg === key ? "on" : ""}" data-org="${esc(key)}" style="padding-left:${12 + lv * 16}px;">${icon(ic)}<span class="ellipsis">${esc(label)}</span><span class="cnt">${cnt}</span></div>`;
        const h = [
          node("ALL", SCHOOL.name, "government-line", 0, SCHOOL.teachers),
          `<div class="tn muted" style="padding-left:24px;font-size:12px;cursor:default;">行政科室（${OFFICES.length}）</div>`,
          ...OFFICES.map(o => node(o, o, "building-2-line", 1, cntOf(o))),
          `<div class="tn muted" style="padding-left:24px;font-size:12px;cursor:default;margin-top:4px;">专业部（${DEPTS.length}）</div>`,
          ...DEPTS.map(d => node(d.name, d.short + "部", "graduation-cap-line", 1, `${cntOf(d.name)}师 · ${CLASSES.filter(c => c.dept === d.name).length}班`)),
          ...Object.keys(ORG_EXTRA).map(o => node(o, o, "building-2-line", 1, cntOf(o))),
          `<div class="tn muted" style="padding-left:24px;font-size:12px;cursor:default;margin-top:6px;">专项工作组（非科室 · ${SPECIAL_GROUPS.length}）</div>`,
          ...SPECIAL_GROUPS.map(g => node(g.name, g.name, "flag-line", 1, `${cntOf(g.name)}人`))
        ];
        el.querySelector("[data-tree]").innerHTML = h.join("");
      }

      function renderOrgInfo() {
        const box = el.querySelector("[data-org-info]");
        if (selOrg === "ALL") {
          box.innerHTML = `<div class="card-bd">${desc([["单位名称", SCHOOL.name], ["学校标识码", "4144012601"], ["举办者类型", "地方教育部门"], ["办学定位", SCHOOL.title], ["OA 对接方式", tag("定时增量同步 + SSO 单点", "ok")], ["非科室人员机制", tag(`专项工作组独立维护（${USER_EXTERNAL.length}人）`, "accent")]], 3)}</div>`;
        } else if (isSpecial(selOrg)) {
          const g = SPECIAL_GROUPS.find(x => x.name === selOrg);
          box.innerHTML = `<div class="card-bd">
            <div class="row between wrap" style="gap:10px;margin-bottom:10px;">
              <div class="row" style="gap:8px;"><b>${esc(g.name)}</b> ${tag("非 OA 科室编制 · 同步不覆盖", "accent")}</div>
              <button class="btn sm primary" data-go-ext>${icon("user-add-line")}前往「用户管理 · 外聘/专项人员」维护账号</button>
            </div>
            ${desc([["专项组编码", `<span class="num">${esc(g.code)}</span>`], ["归口管理人", esc(g.leader)], ["组内人员", `<span class="num">${cntOf(g.name)}</span> 人`], ["登录与控权", "独立手机号/账号登录，支持有效期自动停用"], ["职责与边界", esc(g.desc), true]])}
          </div>`;
        } else {
          const isDept = DEPTS.some(d => d.name === selOrg);
          const deptObj = DEPTS.find(d => d.name === selOrg);
          box.innerHTML = `<div class="card-bd">${desc([
            ["部门名称", `<b>${esc(selOrg)}</b> ${tag(isDept ? "教学专业部" : "行政科室", "brand")}`],
            ["部门负责人", esc(ORG_LEADERS[selOrg] || "待指定")],
            ["样本人员数", `<span class="num">${cntOf(selOrg)}</span> 人`],
            isDept ? ["下设专业", `${deptObj.majors.length} 个专业 · ${CLASSES.filter(c => c.dept === selOrg).length} 个班`] : ["OA 部门编码", `OA-DEPT-${String(allOrgs().indexOf(selOrg) + 1).padStart(2, "0")}`]
          ])}</div>`;
        }
      }

      const tbl = table(el.querySelector("[data-tbl]"), {
        rowKey: "no", pageSize: 10, selectable: true,
        dataFn: () => selOrg === "ALL" ? STAFF : isSpecial(selOrg) ? USER_EXTERNAL.filter(u => u.group === selOrg) : STAFF.filter(s => s.org === selOrg),
        totalOverride: n => selOrg === "ALL" ? SCHOOL.teachers : n,
        filters: [
          { key: "q", placeholder: "搜索工号 / 账号 / 姓名 / 手机", match: (r, v) => (r.no + r.name + (r.fullName || "") + (r.phone || r.acct || "") + (r.area || "")).includes(v) },
          { key: "post", label: "岗位", type: "select", options: ["专任教师", "班主任", "行政", "后勤"], width: 110, match: (r, v) => (r.post || r.source) === v },
          { key: "title", label: "职称", type: "select", options: ["高级讲师", "讲师", "助理讲师", "高级实习指导教师", "实习指导教师", "工程师"], width: 140 }
        ],
        batchActions: [{ text: "批量调整部门", icon: "swap-line", onClick: (rows, api) => {
          if (rows.some(r => r.group)) { toast("专项工作组非科室人员请在「用户管理 → 外聘/专项人员」调整归属组", "warn"); return; }
          const fs = [{ key: "org", label: "目标部门", type: "select", required: true, options: allOrgs(), full: true }];
          modal({ title: `批量调整部门（已选 ${rows.length} 人）`, body: form(fs), footer: [{ text: "取消" }, { text: "确认调动", type: "primary", onClick: m => {
            const v = readForm(m.body, fs); if (!v) return false;
            rows.forEach(r => (r.org = v.org));
            STORE.log(ADMIN, "批量调整部门", `${rows.length} 人调入 ${v.org}`);
            toast(`已将 ${rows.length} 名教职工调入「${v.org}」`, "ok");
            api.clearSelection(); renderTree(); tbl.reload();
          } }] });
        } }],
        columns: [
          { title: "工号 / 账号", width: 112, render: r => `<span class="num" style="white-space:nowrap;">${esc(r.group ? r.acct : r.no)}</span>` },
          { title: "姓名", width: 72, render: r => `<b style="white-space:nowrap;">${esc(r.name)}</b>` },
          { title: "所属部门 / 专项组", render: r => esc(r.group || r.org) },
          { title: "岗位 / 身份来源", width: 116, render: r => r.group ? tag(r.source, EXT_SOURCE_TONE[r.source] || "accent") : tag(r.post, r.post === "班主任" ? "brand" : "") },
          { title: "职称 / 负责片区", render: r => esc(r.group ? r.area : r.title) },
          { title: "双师 / 有效期", width: 100, render: r => r.group ? `<span class="num muted" style="white-space:nowrap;">${esc(r.expire)}</span>` : r.dual ? tag("双师", "ok") : `<span class="muted">—</span>` },
          { title: "认证方式", width: 88, render: r => r.oa ? tag("OA 单点", "ok") : tag("独立账号", "accent") },
          { title: "操作", cls: "c-ops", render: r => r.group ? ops([{ op: "view", text: "详情" }, { op: "goExt", text: "管权限" }]) : ops([{ op: "view", text: "详情" }, { op: "move", text: "调动" }]) }
        ],
        onRowClick: r => openStaff(r),
        onOp: (op, r) => op === "view" ? openStaff(r) : op === "goExt" ? PC.go("sys/user", { tab: "ext" }) : moveStaff(r)
      });

      function openStaff(r) {
        if (r.group) {
          drawer({
            title: `非科室 / 专项人员档案 · ${r.name}`, width: 560,
            body: `${desc([["人员编号", r.id], ["登录账号 / 手机", r.acct], ["姓名", r.name], ["归属专项组", tag(r.group, "accent")], ["身份来源", tag(r.source, EXT_SOURCE_TONE[r.source] || "brand")], ["授权角色", tag(r.role, "brand")], ["负责片区 / 范围", esc(r.area)], ["账号有效期", `<span class="num">${r.expire}</span>（到期自动停用）`], ["OA 编制", r.oa ? "跨部借调（保留原 OA 编制）" : "非 OA 科室编制（独立登录）"], ["最近登录", r.lastLogin]])}`,
            footer: [{ text: "关闭" }, { text: "前往用户管理维护", type: "primary", onClick: () => PC.go("sys/user", { tab: "ext" }) }]
          });
          return;
        }
        drawer({
          title: `教职工档案 · ${r.name}`, width: 560,
          body: `${desc([["工号", r.no], ["姓名", r.name], ["性别", r.gender], ["手机号", r.phone], ["所属部门", r.org], ["岗位类别", r.post], ["职称", r.title], ["双师型教师", r.dual ? "是" : "否"], ["系统角色", tag(r.role, "brand")], ["OA 单点状态", tag("统一身份已映射", "ok")]])}
            <div class="card mt12"><div class="card-hd"><h3>变更记录</h3></div><div class="card-bd">${timeline([
              { time: lastOaSync.slice(0, 16), text: "OA 组织架构增量核验一致", tone: "ok" },
              { time: "2026-09-01 08:30", text: `确认本学期岗位：${esc(r.org)} · ${esc(r.post)}` }
            ])}</div></div>`,
          footer: [{ text: "关闭" }, { text: "调动部门", onClick: () => moveStaff(r) }]
        });
      }
      function moveStaff(r) {
        const fs = [{ key: "org", label: "新所属部门", type: "select", required: true, options: allOrgs(), value: r.org, full: true }, { key: "post", label: "岗位", type: "select", options: ["专任教师", "班主任", "行政", "后勤"], value: r.post, full: true }];
        modal({ title: `部门调动 · ${r.name}`, body: form(fs), footer: [{ text: "取消" }, { text: "确认", type: "primary", onClick: m => {
          const v = readForm(m.body, fs); if (!v) return false;
          const old = r.org; r.org = v.org; r.post = v.post;
          STORE.log(ADMIN, "教职工部门调动", `${r.name}(${r.no}) ${old} → ${v.org}`);
          toast(`已将 ${r.name} 调至「${v.org}」`, "ok"); renderTree(); renderOrgInfo(); tbl.reload();
        } }] });
      }

      UI.on(el, "click", "[data-org]", (e, n) => { selOrg = n.dataset.org; renderTree(); renderOrgInfo(); tbl.reload(); });
      UI.on(el, "click", "[data-go-ext]", () => PC.go("sys/user", { tab: "ext" }));
      UI.on(el, "click", "[data-sync]", () => {
        modal({
          title: "同步学校 OA 组织架构", width: 560,
          body: `<p style="margin:0 0 12px;color:var(--fg-2);">已连接校内 OA 组织服务，检测到以下增量变更：</p>
            ${desc([["新增部门", "0 个"], ["教职工增量", "新增 1 人（电子信息专业部 · 新入职）"], ["岗位变动", "2 人（班主任调整）"], ["非科室专项组", tag(`独立保留（${SPECIAL_GROUPS.length} 组不覆盖）`, "ok")], ["工号冲突", tag("0 条", "ok")]])}
            <p class="muted mt12" style="font-size:12px;">确认同步后将更新系统组织树与单点映射表，专项工作组及外聘/借调账号不受覆盖影响，并写入安全审计日志。</p>`,
          footer: [{ text: "取消" }, { text: "执行同步", type: "primary", onClick: () => {
            const d = new Date(); lastOaSync = `${fmtDate(DATA.TODAY)} ${DATA.pad(d.getHours())}:${DATA.pad(d.getMinutes())}:${DATA.pad(d.getSeconds())}`;
            el.querySelector("[data-sync-t]").textContent = lastOaSync;
            STORE.log(ADMIN, "同步 OA 组织架构", "10 行政科室 + 5 专业部（增量 3 条，专项组保留）", "成功");
            toast("OA 组织架构同步完成，非科室专项组已保留", "ok"); renderOrgInfo();
          } }]
        });
      });
      UI.on(el, "click", "[data-add-org]", () => {
        const fs = [
          { key: "kind", label: "组织类型", type: "select", required: true, options: ["专项工作组（非科室，OA同步不覆盖）", "行政科室 / 教学部门"], value: "专项工作组（非科室，OA同步不覆盖）", full: true },
          { key: "name", label: "部门 / 专项组名称", required: true, placeholder: "例：校企合作专项组（非科室）", full: true },
          { key: "leader", label: "归口负责人", placeholder: "脱敏姓名" },
          { key: "code", label: "编码", placeholder: "SP-WORK-03" }
        ];
        modal({ title: "新增部门 / 专项工作组", body: form(fs), footer: [{ text: "取消" }, { text: "保存", type: "primary", onClick: m => {
          const v = readForm(m.body, fs); if (!v) return false;
          if (v.kind.startsWith("专项工作组")) {
            SPECIAL_GROUPS.push({ name: v.name, code: v.code || "SP-WORK-0" + (SPECIAL_GROUPS.length + 1), leader: v.leader || "待指定", desc: "非 OA 科室编制的校内专项工作组，独立维护人员与有效期。" });
            STORE.log(ADMIN, "新增专项工作组", v.name); toast(`已新增非科室专项工作组「${v.name}」`, "ok");
          } else {
            ORG_EXTRA[v.name] = true; ORG_LEADERS[v.name] = v.leader || "待指定";
            STORE.log(ADMIN, "新增部门", v.name); toast(`已新增部门「${v.name}」`, "ok");
          }
          renderTree();
        } }] });
      });
      UI.on(el, "click", "[data-add-staff]", () => {
        const fs = [
          { key: "no", label: "工号", required: true, value: "T2026" + String(STAFF.length + 1).padStart(3, "0") },
          { key: "fullName", label: "姓名", required: true },
          { key: "org", label: "所属部门", type: "select", required: true, options: allOrgs() },
          { key: "post", label: "岗位", type: "select", required: true, options: ["专任教师", "班主任", "行政", "后勤"] },
          { key: "title", label: "职称", type: "select", options: ["助理讲师", "讲师", "高级讲师", "实习指导教师", "工程师"] },
          { key: "phone", label: "手机号", required: true, placeholder: "13800001234" }
        ];
        drawer({ title: "新增教职工", width: 560, body: form(fs), footer: [{ text: "取消" }, { text: "保存", type: "primary", onClick: d => {
          const v = readForm(d.body, fs); if (!v) return false;
          const maskedPhone = v.phone.length >= 7 ? v.phone.slice(0, 3) + "****" + v.phone.slice(-4) : v.phone;
          STAFF.unshift({ id: v.no, no: v.no, fullName: v.fullName, name: maskName(v.fullName), gender: "男", org: v.org, post: v.post, title: v.title, phone: maskedPhone, oa: true, role: v.post === "班主任" ? "班主任" : "任课教师", dual: false, enabled: true });
          STORE.log(ADMIN, "新增教职工", `${maskName(v.fullName)}(${v.no}) · ${v.org}`, "成功", "手机号已 SM4 加密");
          toast("教职工建档成功，已开通 OA 单点", "ok"); renderTree(); tbl.reload();
        } }] });
      });

      renderTree(); renderOrgInfo();
    }
  });

  // =========================================================
  // 2. sys/user 用户管理
  // =========================================================
  const USER_PARENTS = STUDENTS.slice(0, 60).map((s, i) => ({
    id: "P" + s.no, acct: maskPhone(rng), name: s.name + "家长", rel: i % 2 === 0 ? "父亲" : "母亲",
    bind: `${s.name}（${s.cls}）`, dept: s.dept, cls: s.cls, unionId: true, enabled: true, lastLogin: fmtDate(daysAgo(i % 7, 19, (i * 11) % 60), true)
  }));
  const USER_MENTORS = DOMAIN.COMPANIES.flatMap((c, ci) => [0, 1].map(j => ({
    id: `M${ci}_${j}`, acct: ci === 0 && j === 0 ? PERSONS.mentor.phone : maskPhone(rng),
    name: ci === 0 && j === 0 ? PERSONS.mentor.name : maskName(genName(rng)),
    company: c.name, dept: c.industry, interns: Math.max(2, Math.round(c.interns / 2)), unionId: true, enabled: true, lastLogin: fmtDate(daysAgo((ci + j) % 5, 17, 20), true)
  })));
  const USER_STUDENTS = STUDENTS.map((s, i) => ({ ...s, id: s.no, acct: s.no, enabled: s.status !== "休学", unionId: i % 15 !== 0, lastLogin: fmtDate(daysAgo(i % 5, 12, (i * 7) % 60), true) }));

  PC.page("sys/user", {
    render(el, ctx) {
      el.innerHTML = `
        ${PC.header({
          title: "用户管理",
          desc: "统一管理教职工、外聘/专项人员（含招生办非科室人员）、学生、家长与企业导师五类账号，支持有效期管控、启用停用、角色授权与密码重置",
          actions: `<button class="btn" data-import>${icon("file-excel-2-line")}Excel 导入</button><button class="btn" data-sso>${icon("key-2-line")}统一认证状态</button><button class="btn primary" data-add>${icon("user-add-line")}新增账号</button>`
        })}
        ${kpis([
          { label: "教职工账号", value: fmt(SCHOOL.teachers), icon: "user-star-line", foot: "OA 单点映射 100%" },
          { label: "外聘 / 专项人员", value: fmt(USER_EXTERNAL.length), unit: "人", icon: "flag-line", foot: "含招生办非科室 · 有效期控权" },
          { label: "在校生 / 家长", value: fmt(SCHOOL.students), icon: "user-3-line", foot: "家长已绑定 4,568（86.0%）" },
          { label: "企业导师账号", value: "248", icon: "briefcase-4-line", foot: `覆盖 ${SCHOOL.partnerCompanies} 家合作企业` }
        ], 4)}
        <div class="card" data-tabs></div>`;

      function renderUserTab(container, kind) {
        const isStaff = kind === "staff", isExt = kind === "ext", isStu = kind === "student", isPar = kind === "parent";
        if (isExt) {
          container.innerHTML = `<div style="margin:12px 16px 0;padding:10px 14px;border-radius:8px;background:var(--brand-50,#eff6ff);border:1px solid var(--brand-200,#bfdbfe);font-size:12.5px;color:var(--fg-2);display:flex;align-items:center;gap:8px;">
            ${icon("shield-user-line")}
            <span><b>非科室 / 专项人员管理入口：</b>面向<b>招生办外聘临聘人员、驻县片区招生联络员、跨专业部借调招生人员</b>及外包运维专员——不占 OA 行政科室编制、支持独立手机号登录、按负责片区隔离权限并可设定到期自动停用。</span>
          </div><div data-ext-tbl></div>`;
        }
        const tblTarget = isExt ? container.querySelector("[data-ext-tbl]") : container;
        const dataFn = () => isStaff ? STAFF : isExt ? USER_EXTERNAL : isStu ? PC.scopeFilter(USER_STUDENTS) : isPar ? PC.scopeFilter(USER_PARENTS) : USER_MENTORS;
        const totalOv = isStaff ? () => SCHOOL.teachers : isExt ? n => n : isStu ? n => PC.scope.level === "school" ? SCHOOL.students : n : isPar ? n => PC.scope.level === "school" ? 4568 : n : () => 248;
        const cols = isStaff ? [
          { title: "工号", render: r => `<span class="num">${esc(r.no)}</span>` },
          { title: "姓名", render: r => `<b>${esc(r.name)}</b>` },
          { title: "所属部门", render: r => esc(r.org) },
          { title: "已授权角色", render: r => tag(r.role, "brand") },
          { title: "手机号", render: r => `<span class="num muted">${esc(r.phone)}</span>` },
          { title: "状态", width: 76, render: r => `<button class="switch ${r.enabled ? "on" : ""}" data-sw="${r.id}"></button>` },
          { title: "操作", cls: "c-ops", render: () => ops([{ op: "role", text: "配角色" }, { op: "reset", text: "重置密码" }]) }
        ] : isExt ? [
          { title: "登录账号 / 手机", width: 118, render: r => `<span class="num" style="white-space:nowrap;">${esc(r.acct)}</span>` },
          { title: "姓名", width: 72, render: r => `<b style="white-space:nowrap;">${esc(r.name)}</b>` },
          { title: "归属专项组", render: r => `<span style="white-space:nowrap;">${esc(r.group)}</span>` },
          { title: "身份来源", width: 112, render: r => tag(r.source, EXT_SOURCE_TONE[r.source] || "accent") },
          { title: "授权角色", width: 158, render: r => tag(r.role, "brand") },
          { title: "负责片区 / 范围", render: r => esc(r.area) },
          { title: "有效期", width: 98, render: r => `<span class="num" style="white-space:nowrap;">${esc(r.expire)}</span>` },
          { title: "状态", width: 64, render: r => `<button class="switch ${r.enabled ? "on" : ""}" data-sw="${r.id}"></button>` },
          { title: "操作", cls: "c-ops", render: () => ops([{ op: "role", text: "配权限" }, { op: "renew", text: "续期" }, { op: "reset", text: "重置密码" }]) }
        ] : isStu ? [
          { title: "学号", render: r => `<span class="num">${esc(r.no)}</span>` },
          { title: "姓名", render: r => `<b>${esc(r.name)}</b>` },
          { title: "班级", render: r => `${esc(r.cls)} <span class="muted">${esc(r.deptShort)}</span>` },
          { title: "微信 UnionID", render: r => r.unionId ? tag("已绑定", "ok") : tag("未绑定", "warn") },
          { title: "最近登录", render: r => `<span class="num muted">${r.lastLogin.slice(5)}</span>` },
          { title: "状态", width: 76, render: r => `<button class="switch ${r.enabled ? "on" : ""}" data-sw="${r.id}"></button>` },
          { title: "操作", cls: "c-ops", render: () => ops([{ op: "profile", text: "一人一档" }, { op: "reset", text: "重置密码" }]) }
        ] : isPar ? [
          { title: "家长姓名", render: r => `<b>${esc(r.name)}</b>` },
          { title: "关系", width: 70, render: r => esc(r.rel) },
          { title: "绑定子女", render: r => esc(r.bind) },
          { title: "绑定手机", render: r => `<span class="num muted">${esc(r.acct)}</span>` },
          { title: "最近登录", render: r => `<span class="num muted">${r.lastLogin.slice(5)}</span>` },
          { title: "状态", width: 76, render: r => `<button class="switch ${r.enabled ? "on" : ""}" data-sw="${r.id}"></button>` },
          { title: "操作", cls: "c-ops", render: () => ops([{ op: "unbind", text: "解绑", danger: true }]) }
        ] : [
          { title: "导师姓名", render: r => `<b>${esc(r.name)}</b>` },
          { title: "所属企业", render: r => esc(r.company) },
          { title: "行业", render: r => tag(r.dept) },
          { title: "带教学生", align: "right", render: r => `<span class="num">${r.interns}</span> 人` },
          { title: "手机账号", render: r => `<span class="num muted">${esc(r.acct)}</span>` },
          { title: "状态", width: 76, render: r => `<button class="switch ${r.enabled ? "on" : ""}" data-sw="${r.id}"></button>` },
          { title: "操作", cls: "c-ops", render: () => ops([{ op: "reset", text: "重置密码" }]) }
        ];

        const t = table(tblTarget, {
          rowKey: "id", pageSize: 10, selectable: true, dataFn, totalOverride: totalOv,
          filters: [
            { key: "q", placeholder: isExt ? "搜索手机 / 姓名 / 片区" : "搜索账号 / 姓名 / 部门", match: (r, v) => JSON.stringify(r).includes(v) },
            ...(isStaff ? [{ key: "role", label: "角色", type: "select", options: ROLES.map(x => x.name), width: 140 }] : []),
            ...(isExt ? [
              { key: "group", label: "专项组", type: "select", options: SPECIAL_GROUPS.map(g => g.name), width: 190 },
              { key: "source", label: "身份来源", type: "select", options: Object.keys(EXT_SOURCE_TONE), width: 135 }
            ] : []),
            ...(isStu ? [{ key: "dept", label: "专业部", type: "select", options: DEPTS.map(d => d.name), width: 150 }] : [])
          ],
          batchActions: [
            { text: "批量停用", icon: "forbid-line", onClick: (rows, api) => { rows.forEach(r => (r.enabled = false)); STORE.log(ADMIN, "批量停用账号", `${kind} ${rows.length} 个`); toast(`已停用 ${rows.length} 个账号`, "warn"); api.clearSelection(); } },
            { text: "批量启用", icon: "checkbox-circle-line", onClick: (rows, api) => { rows.forEach(r => (r.enabled = true)); STORE.log(ADMIN, "批量启用账号", `${kind} ${rows.length} 个`); toast(`已启用 ${rows.length} 个账号`, "ok"); api.clearSelection(); } }
          ],
          columns: cols,
          onOp(op, r) {
            if (op === "profile") { PC.go("stu/profile", { no: r.no }); return; }
            if (op === "reset") {
              confirm(`确定重置账号 <b>${esc(r.name)}</b>（${esc(r.group ? r.acct : (r.no || r.acct))}）的登录密码吗？重置后下次登录须强制修改。`, () => {
                STORE.log(ADMIN, "重置用户密码", `${r.name}(${r.no || r.acct})`, "成功", "新口令已短信下发（脱敏）");
                toast(`已重置 ${r.name} 的密码并记入审计日志`, "ok");
              }, { title: "重置密码确认", okText: "确认重置" });
            } else if (op === "renew") {
              const fs = [{ key: "expire", label: "新有效期截止日期", type: "date", required: true, value: r.expire || "2027-09-30", full: true }];
              modal({ title: `延长账号有效期 · ${r.name}`, body: form(fs), footer: [{ text: "取消" }, { text: "确认续期", type: "primary", onClick: m => {
                const v = readForm(m.body, fs); if (!v) return false;
                r.expire = v.expire;
                STORE.log("安全保密员(张*安)", "调整专项账号有效期", `${r.name}(${r.id}) → ${v.expire}`);
                toast(`已将 ${r.name} 账号有效期延至 ${v.expire}`, "ok"); t.reload();
              } }] });
            } else if (op === "role") {
              const fs = isExt ? [
                { key: "group", label: "归属专项组", type: "select", required: true, options: SPECIAL_GROUPS.map(g => g.name), value: r.group, full: true },
                { key: "role", label: "授权角色", type: "select", multiple: true, joinSep: "、", required: true, options: ROLES.map(x => x.name), value: r.role, full: true },
                { key: "area", label: "负责片区 / 数据范围", required: true, value: r.area, full: true },
                { key: "expire", label: "账号有效期", type: "date", required: true, value: r.expire, full: true }
              ] : [
                { key: "role", label: "授权角色（支持兼岗多选）", type: "select", multiple: true, joinSep: "、", required: true, options: ROLES.map(x => x.name), value: r.role, full: true },
                { key: "posts", label: "小程序岗位叠加", type: "radio", options: ["无额外岗位", "班主任工作台", "财务代收代缴", "后勤维修调度", "新生报名跟进"], value: r.post === "班主任" ? "班主任工作台" : "无额外岗位", full: true }
              ];
              drawer({ title: `配置权限 · ${r.name}`, width: 520, body: form(fs), footer: [{ text: "取消" }, { text: "保存授权", type: "primary", onClick: d => {
                const v = readForm(d.body, fs); if (!v) return false;
                if (isExt) { r.group = v.group; r.role = v.role; r.area = v.area; r.expire = v.expire; }
                else r.role = v.role;
                STORE.log("安全保密员(张*安)", "变更用户角色", `${r.name}(${r.no || r.id}) → ${v.role}${isExt ? " / " + v.area : " / " + v.posts}`);
                toast(`已更新 ${r.name} 的角色与数据范围权限`, "ok"); t.reload();
              } }] });
            } else if (op === "unbind") {
              confirm(`确定解除 <b>${esc(r.name)}</b> 与 ${esc(r.bind)} 的微信绑定关系吗？`, () => {
                const idx = USER_PARENTS.indexOf(r); if (idx >= 0) USER_PARENTS.splice(idx, 1);
                STORE.log(ADMIN, "解除家长绑定", `${r.name} - ${r.bind}`);
                toast("已解除绑定关系", "warn"); t.reload();
              }, { danger: true, okText: "解除绑定" });
            }
          }
        });
        UI.on(container, "click", "[data-sw]", (e, b) => {
          const r = dataFn().find(x => x.id === b.dataset.sw); if (!r) return;
          r.enabled = !r.enabled;
          STORE.log(ADMIN, r.enabled ? "启用账号" : "停用账号", `${r.name}(${r.id})`);
          toast(`账号 ${r.name} 已${r.enabled ? "启用" : "停用"}`, r.enabled ? "ok" : "warn"); t.reload();
        });
      }

      tabs(el.querySelector("[data-tabs]"), [
        { key: "staff", label: "教职工", render: b => renderUserTab(b, "staff") },
        { key: "ext", label: "外聘 / 专项人员（非科室）", badge: String(USER_EXTERNAL.length), render: b => renderUserTab(b, "ext") },
        { key: "student", label: "学生", render: b => renderUserTab(b, "student") },
        { key: "parent", label: "家长", render: b => renderUserTab(b, "parent") },
        { key: "mentor", label: "企业导师", render: b => renderUserTab(b, "mentor") }
      ], ctx && ctx.params && ctx.params.tab);

      UI.on(el, "click", "[data-import]", () => {
        const cols = [
          { key: "kind", label: "账号类型", required: true, width: 105, note: "教职工 / 外聘专项人员 / 企业导师", example: "外聘专项人员" },
          { key: "acct", label: "工号或手机号", required: true, width: 120, note: "教职工填工号，外聘/导师填11位手机号", example: "13929306688", aliases: ["工号", "账号", "手机号"] },
          { key: "name", label: "姓名", required: true, width: 85, note: "真实姓名（入库脱敏）", example: "叶志辉" },
          { key: "org", label: "所属部门 / 专项组 / 企业", required: true, width: 185, note: "科室/专业部、招生办专项组（非科室）或企业全称", example: "招生办专项组（非科室）", aliases: ["所属部门", "所属企业", "专项组"] },
          { key: "role", label: "授权角色", width: 140, note: "如 任课教师 / 招生专项专员（非科室）", example: "招生专项专员（非科室）" },
          { key: "area", label: "负责片区 / 来源", width: 120, note: "外聘专项人员选填，如 和平县片区", example: "和平县片区" },
          { key: "phone", label: "联系电话", width: 115, note: "11位手机号", example: "13929306688" }
        ];
        UI.excelImport({
          title: "Excel 批量导入系统账号",
          fileName: "用户账号批量导入模板",
          desc: "支持批量开通教职工、外聘/专项人员（如招生办非科室人员）与企业导师账号并初始化角色权限，同步写入统一身份认证中心与安全审计日志。",
          columns: cols,
          templateSamples: [
            { kind: "教职工", acct: "T2026601", name: "钟文涛", org: "智能制造专业部", role: "任课教师", area: "", phone: "13829309901" },
            { kind: "外聘专项人员", acct: "13929306688", name: "叶志辉", org: "招生办专项组（非科室）", role: "招生专项专员（非科室）", area: "和平县片区", phone: "13929306688" },
            { kind: "企业导师", acct: "13829309902", name: "何志强", org: "河源高新区精密智造有限公司", role: "企业带教导师", area: "", phone: "13829309902" }
          ],
          demoFileName: "2026秋_教职工与招生专项账号导入表.xlsx",
          demoRows: () => [
            { kind: "教职工", acct: "T20266" + DATA.pad(STAFF.length + 1), name: "钟文涛", org: "智能制造专业部", role: "任课教师", area: "", phone: "13829309901" },
            { kind: "外聘专项人员", acct: "13929306688", name: "叶志辉", org: "招生办专项组（非科室）", role: "招生专项专员（非科室）", area: "和平县片区", phone: "13929306688" },
            { kind: "企业导师", acct: "13829309902", name: "何志强", org: "河源高新区精密智造有限公司", role: "企业带教导师", area: "", phone: "13829309902" },
            { kind: "未知类型", acct: "BAD001", name: "校验行", org: "测试部", role: "任课教师", area: "", phone: "12345" }
          ],
          validate(r, { seen }) {
            const errs = [];
            if (r.kind && !["教职工", "外聘专项人员", "企业导师"].includes(r.kind)) errs.push("账号类型须为教职工、外聘专项人员或企业导师");
            if (r.acct) {
              if (seen.has(r.acct)) errs.push("表内账号重复");
              else seen.add(r.acct);
            }
            if (r.org && r.kind !== "外聘专项人员" && PC.scope.level !== "school") { const de = PC.perm.allowDept(r.org); if (de) errs.push(de); }
            if (r.phone && !/^1\d{10}$/.test(r.phone)) errs.push("联系电话须为11位手机号");
            return errs;
          },
          onTemplateDownload: fn => STORE.log(ADMIN, "下载用户账号导入模板", fn),
          onCommit(validRows, { fileName, badCount }) {
            validRows.forEach(r => {
              const ph = r.phone ? r.phone.replace(/^(\d{3})\d{4}(\d{4})$/, "$1****$2") : "138****0000";
              if (r.kind === "企业导师") {
                USER_MENTORS.unshift({ id: STORE.seq("M"), acct: r.acct, name: maskName(r.name), company: r.org, dept: "校企合作", interns: 0, unionId: false, enabled: true, lastLogin: "2026-12-04 16:30" });
              } else if (r.kind === "外聘专项人员") {
                const eid = "EXT2026" + DATA.pad(USER_EXTERNAL.length + 1);
                USER_EXTERNAL.unshift({ id: eid, no: eid, acct: ph, fullName: r.name, name: maskName(r.name), group: r.org || "招生办专项组（非科室）", source: "驻县片区招生员", role: r.role || "招生专项专员（非科室）", area: r.area || "河源市辖区", expire: "2027-09-30", oa: false, enabled: true, lastLogin: "2026-12-04 16:30" });
              } else {
                STAFF.unshift({ id: r.acct, no: r.acct, fullName: r.name, name: maskName(r.name), gender: "男", org: r.org, post: "专任教师", title: "讲师", phone: ph, oa: true, role: r.role || "任课教师", dual: false, enabled: true });
              }
            });
            STORE.log(ADMIN, "Excel 批量导入系统账号", `${validRows.length} 个（${fileName}）`, "成功", "手机号已脱敏");
            PC.refreshActive();
            return `已导入 ${validRows.length} 个系统账号${badCount ? `，跳过 ${badCount} 条异常` : ""}`;
          }
        });
      });
      UI.on(el, "click", "[data-sso]", () => {
        modal({ title: "统一身份认证（SSO）运行状态", width: 560, body: desc([
          ["认证协议", "OAuth 2.0 / OIDC + 微信 UnionID + 手机短信独立认证"],
          ["已接入应用", "OA 办公、智慧校园 PC/小程序、财务系统、门户网站"],
          ["非科室账号策略", "不占 OA 编制，支持独立手机登录与到期自动停权"],
          ["今日单点签发", `<span class="num">1,284</span> 次`],
          ["加密算法", "国密 SM4（敏感字段）+ TLS 1.3"],
          ["运行状态", tag("正常", "ok")]
        ]) });
      });
      UI.on(el, "click", "[data-add]", () => {
        const fs = [
          { key: "kind", label: "账号类型", type: "select", required: true, options: ["外聘 / 专项人员（非科室）", "教职工", "企业导师"], value: "外聘 / 专项人员（非科室）", full: true },
          { key: "name", label: "姓名", required: true, placeholder: "例：吴建明" },
          { key: "acct", label: "手机号 / 工号", required: true, placeholder: "外聘/专项填11位手机号" },
          { key: "org", label: "归属专项组 / 部门 / 企业", required: true, value: "招生办专项组（非科室）", placeholder: "如：招生办专项组（非科室）", full: true },
          { key: "source", label: "身份来源（专项人员）", type: "select", options: Object.keys(EXT_SOURCE_TONE), value: "外聘临聘" },
          { key: "role", label: "授权角色", type: "select", options: ROLES.map(x => x.name), value: "招生专项专员（非科室）" },
          { key: "area", label: "负责片区 / 数据范围", placeholder: "例：东源县片区", value: "东源县片区" },
          { key: "expire", label: "账号有效期", type: "date", value: "2027-09-30" }
        ];
        drawer({ title: "新增系统账号（支持招生办非科室人员）", width: 560, body: form(fs), footer: [{ text: "取消" }, { text: "创建账号", type: "primary", onClick: d => {
          const v = readForm(d.body, fs); if (!v) return false;
          const ph = v.acct.length >= 7 ? v.acct.slice(0, 3) + "****" + v.acct.slice(-4) : v.acct;
          if (v.kind.startsWith("外聘")) {
            const eid = "EXT2026" + DATA.pad(USER_EXTERNAL.length + 1);
            USER_EXTERNAL.unshift({ id: eid, no: eid, acct: ph, fullName: v.name, name: maskName(v.name), group: v.org, source: v.source || "外聘临聘", role: v.role || "招生专项专员（非科室）", area: v.area || "河源市辖区", expire: v.expire || "2027-09-30", oa: v.source === "跨部借调兼职", enabled: true, lastLogin: "2026-12-04 16:30" });
            const rObj = ROLES.find(x => x.name === (v.role || "招生专项专员（非科室）")); if (rObj) rObj.count++;
          } else if (v.kind === "企业导师") {
            USER_MENTORS.unshift({ id: STORE.seq("M"), acct: ph, name: maskName(v.name), company: v.org, dept: "校企合作", interns: 0, unionId: false, enabled: true, lastLogin: "2026-12-04 16:30" });
          } else {
            STAFF.unshift({ id: v.acct, no: v.acct, fullName: v.name, name: maskName(v.name), gender: "男", org: v.org, post: "专任教师", title: "讲师", phone: "138****0000", oa: true, role: v.role || "任课教师", dual: false, enabled: true });
          }
          STORE.log(ADMIN, "新增用户账号", `${v.kind} ${maskName(v.name)}(${ph}) · ${v.org}`);
          toast(`已创建${v.kind}账号「${maskName(v.name)}」`, "ok");
          PC.go("sys/user", { tab: v.kind.startsWith("外聘") ? "ext" : v.kind === "企业导师" ? "mentor" : "staff" });
        } }] });
      });
    }
  });

  // =========================================================
  // 3. sys/role 角色权限（动态读取 PC.MENU 生成两级功能权限树）
  // =========================================================
  PC.page("sys/role", {
    render(el) {
      let curId = ROLES[1].id;
      el.innerHTML = `
        ${PC.header({
          title: "角色权限",
          desc: "按岗位配置 PC 菜单级、按钮级操作权限与微信小程序功能权限，变更实时生效",
          actions: `<button class="btn primary" data-add-role>${icon("add-line")}新建角色</button>`
        })}
        <div class="sys-split">
          <div class="card"><div class="card-hd"><h3>角色列表（${ROLES.length}）</h3></div><div class="sys-list" data-roles></div></div>
          <div class="col" style="gap:12px;" data-right></div>
        </div>`;

      function renderRoles() {
        el.querySelector("[data-roles]").innerHTML = ROLES.map(r => `<button class="sys-li ${r.id === curId ? "on" : ""}" data-rid="${r.id}">${icon("shield-user-line")}<span class="ellipsis">${esc(r.name)}</span><span class="cnt">${r.count}人</span></button>`).join("");
      }

      function renderRight() {
        const r = ROLES.find(x => x.id === curId);
        const set = ROLE_PERMS[r.id] || (ROLE_PERMS[r.id] = new Set());
        const leavesOf = m => { const out = []; const w = ns => ns.forEach(n => { if (n.path) out.push(n); if (n.children) w(n.children); }); w(m.children); return out; };

        const treeHtml = PC.MENU.map(m => {
          const leaves = leavesOf(m);
          const allChecked = leaves.every(l => set.has(l.path + ":查看"));
          return `<div class="pg" data-mg="${m.key}">
            <div class="pg-hd">
              <label class="chk"><input type="checkbox" data-m-all="${m.key}" ${allChecked ? "checked" : ""}>${icon(m.icon)} ${esc(m.title)}</label>
              ${m.ext ? UI.ext() : ""}
              <span class="muted" style="margin-left:auto;font-weight:400;font-size:12px;">${leaves.filter(l => set.has(l.path + ":查看")).length} / ${leaves.length} 页已授权</span>
            </div>
            <div class="pg-bd">${leaves.map(l => `
              <div class="pg-row">
                <span class="pr-name"><label class="chk"><input type="checkbox" data-p-all="${l.path}" ${set.has(l.path + ":查看") ? "checked" : ""}>${esc(l.title)}</label></span>
                <div class="row wrap" style="gap:14px;">${ACTS.map(a => `<label class="chk muted"><input type="checkbox" data-pa="${l.path}:${a}" ${set.has(l.path + ":" + a) ? "checked" : ""}>${a}</label>`).join("")}</div>
              </div>`).join("")}
            </div>
          </div>`;
        }).join("");

        const mpOpts = ["教师基础办公", "班主任工作台", "财务代收代缴", "后勤维修调度", "实训管理", "新生报名跟进", "领导驾驶舱"];
        const right = el.querySelector("[data-right]");
        right.innerHTML = `
          ${r.outOfBudget ? `<div class="budget-note">${icon("error-warning-line")}<span><b>预算边界记录：</b>「企业协同维护员」账号按需在统一后台赋权开放，<b>不在本期预算范围内</b>；日常合作企业、岗位、协议数据由学校招就科与各专业部在统一 PC 管理端直接维护，不另设独立企业 Web 端。</span></div>` : ""}
          <div class="card"><div class="card-hd"><h3>${esc(r.name)} ${r.outOfBudget ? tag("不在预算内", "accent") : r.builtin ? tag("内置角色", "brand") : tag("自定义")}</h3><div class="row">
            <button class="btn sm" data-scope>配置数据权限</button>
            <button class="btn sm" data-all-on>全选</button>
            <button class="btn sm" data-all-off>清空</button>
            <button class="btn sm primary" data-save>${icon("check-line")}保存权限</button>
          </div></div>
          <div class="card-bd">${desc([["角色编码", `<code>${esc(r.code)}</code>`], ["关联人数", `<span class="num">${r.count}</span> 人`], ["职责说明", esc(r.desc), true]])}
            <div class="mt12"><div style="font-size:13px;font-weight:600;margin-bottom:8px;">微信小程序可见工作台</div>
            <div class="row wrap" style="gap:16px;">${mpOpts.map(m => `<label class="chk"><input type="checkbox" data-mp="${m}" ${(r.mp || []).includes(m) ? "checked" : ""}>${m}</label>`).join("")}</div></div>
          </div></div>
          <div class="card"><div class="card-hd"><h3>PC 功能权限树（菜单级 + 按钮级）</h3><span class="muted" style="font-size:12px;">共授权 <b class="num" data-cnt>${set.size}</b> 项原子权限</span></div>
          <div class="card-bd"><div class="perm-tree">${treeHtml}</div></div></div>`;

        const updCnt = () => { const c = right.querySelector("[data-cnt]"); if (c) c.textContent = set.size; };
        UI.on(right, "change", "[data-pa]", (e, cb) => {
          const k = cb.dataset.pa;
          cb.checked ? set.add(k) : set.delete(k);
          if (cb.checked) set.add(k.split(":")[0] + ":查看");
          updCnt();
        });
        UI.on(right, "change", "[data-p-all]", (e, cb) => {
          const p = cb.dataset.pAll;
          ACTS.forEach(a => cb.checked ? set.add(p + ":" + a) : set.delete(p + ":" + a));
          renderRight();
        });
        UI.on(right, "change", "[data-m-all]", (e, cb) => {
          const m = PC.MENU.find(x => x.key === cb.dataset.mAll);
          leavesOf(m).forEach(l => ACTS.forEach(a => cb.checked ? set.add(l.path + ":" + a) : set.delete(l.path + ":" + a)));
          renderRight();
        });
        UI.on(right, "change", "[data-mp]", (e, cb) => {
          r.mp = $$("[data-mp]:checked", right).map(x => x.dataset.mp);
        });
        UI.on(right, "click", "[data-all-on]", () => { allLeafPaths().forEach(p => ACTS.forEach(a => set.add(p + ":" + a))); renderRight(); });
        UI.on(right, "click", "[data-all-off]", () => { set.clear(); renderRight(); });
        UI.on(right, "click", "[data-scope]", () => PC.go("sys/scope"));
        UI.on(right, "click", "[data-save]", () => {
          STORE.log("安全保密员(张*安)", "保存角色权限", `${r.name}（${set.size} 项 PC 权限，${(r.mp || []).length} 项小程序权限）`);
          toast(`角色「${r.name}」权限已保存，${r.count} 名关联用户实时生效`, "ok");
        });
      }

      UI.on(el, "click", "[data-rid]", (e, b) => { curId = b.dataset.rid; renderRoles(); renderRight(); });
      UI.on(el, "click", "[data-add-role]", () => {
        const fs = [
          { key: "name", label: "角色名称", required: true, placeholder: "例：心理健康专干" },
          { key: "code", label: "角色编码", required: true, placeholder: "例：psy_specialist" },
          { key: "desc", label: "职责说明", type: "textarea", full: true }
        ];
        modal({ title: "新建角色", body: form(fs), footer: [{ text: "取消" }, { text: "创建", type: "primary", onClick: m => {
          const v = readForm(m.body, fs); if (!v) return false;
          const id = STORE.seq("R_");
          ROLES.push({ id, name: v.name, code: v.code, builtin: false, count: 0, desc: v.desc || "自定义管理岗位角色", scope: "dept", scopeVal: "智能制造专业部", mask: true, mp: ["教师基础办公"] });
          ROLE_PERMS[id] = new Set(["wb/home:查看", "wb/alerts:查看"]);
          curId = id;
          STORE.log("安全保密员(张*安)", "新建角色", `${v.name}(${v.code})`);
          toast(`角色「${v.name}」已创建，请在右侧勾选权限`, "ok"); renderRoles(); renderRight();
        } }] });
      });

      renderRoles(); renderRight();
    }
  });

  // =========================================================
  // 4. sys/scope 数据权限（联动顶栏 PC.setScope 实时预览过滤效果）
  // =========================================================
  const SCOPE_LABELS = { school: "全校数据", dept: "所属专业部", class: "所带班级", area: "负责招生片区 / 专项组", company: "单合作企业", self: "仅本人相关" };
  PC.page("sys/scope", {
    render(el) {
      function renderLiveBar() {
        const s = PC.scope;
        const stuN = PC.scopeFilter(STUDENTS).length;
        const lvN = PC.scopeFilter(DOMAIN.LEAVES).length;
        const alN = PC.scopeFilter(DOMAIN.ALERTS).length;
        el.querySelector("[data-live]").innerHTML = `
          <div class="row between wrap" style="gap:12px;">
            <div class="row wrap" style="gap:10px;">
              ${icon("eye-line")} <b>当前生效数据视角：</b> ${tag(s.label, s.level === "school" ? "brand" : "accent")}
              <span class="muted" style="font-size:13px;">可见学生样本 <b class="num">${stuN}</b> / ${STUDENTS.length} · 假条 <b class="num">${lvN}</b> / ${DOMAIN.LEAVES.length} · 预警 <b class="num">${alN}</b> / ${DOMAIN.ALERTS.length}</span>
            </div>
            <div class="row">
              <button class="btn sm" data-jump="stu/list">去学籍档案看过滤效果</button>
              <button class="btn sm" data-jump="xg/moral">去德育量化看过滤效果</button>
              ${s.level !== "school" ? `<button class="btn sm" data-reset-scope>恢复全校视角</button>` : ""}
            </div>
          </div>`;
      }

      el.innerHTML = `
        ${PC.header({
          title: "数据权限",
          desc: "为同一角色配置数据隔离范围（全校 / 专业部 / 班级 / 招生片区 / 本人）与敏感字段脱敏规则，支持即时切换视角验证",
          actions: `<button class="btn primary" data-save-all>${icon("check-line")}保存全部规则</button>`
        })}
        <div class="card"><div class="card-bd" data-live></div></div>
        <div class="card" data-tbl></div>`;

      const tbl = table(el.querySelector("[data-tbl]"), {
        rowKey: "id", data: ROLES, pager: false,
        toolbarLeft: "<b>角色数据范围与脱敏策略矩阵</b>",
        toolbar: `<span class="muted" style="font-size:12px;">修改范围后可点击「切换视角预览」验证各列表过滤效果</span>`,
        columns: [
          { title: "角色名称", render: r => `<b>${esc(r.name)}</b><div class="muted" style="font-size:12px;">${r.count} 人</div>` },
          { title: "数据范围", width: 185, render: r => `<select class="select" data-sc-lv="${r.id}" data-single-only="1" style="width:168px;">${Object.entries(SCOPE_LABELS).map(([k, v]) => `<option value="${k}" ${r.scope === k ? "selected" : ""}>${v}</option>`).join("")}</select>` },
          { title: "示范绑定范围", width: 185, render: r => r.scope === "dept"
            ? `<select class="select" data-sc-val="${r.id}" data-single-only="1" style="width:165px;">${DEPTS.map(d => `<option ${d.name === r.scopeVal ? "selected" : ""}>${d.name}</option>`).join("")}</select>`
            : r.scope === "class"
              ? `<select class="select" data-sc-val="${r.id}" data-single-only="1" style="width:165px;">${["24数控1班", "24汽修2班", "25幼保1班", "25电商2班", "24网络1班"].map(c => `<option ${c === r.scopeVal ? "selected" : ""}>${c}</option>`).join("")}</select>`
              : r.scope === "area"
                ? `<select class="select" data-sc-val="${r.id}" data-single-only="1" style="width:165px;">${["源城区 / 江东新区", "龙川县片区", "紫金县片区", "和平县 / 连平县片区", "东源县片区"].map(a => `<option ${a === r.scopeVal ? "selected" : ""}>${a}</option>`).join("")}</select>`
                : `<span class="muted">${r.scope === "school" ? "全校 5 部 118 班" : r.scope === "company" ? esc(r.scopeVal || "单合作企业") : "仅本人经办记录"}</span>` },
          { title: "敏感字段默认脱敏", width: 140, render: r => `<button class="switch ${r.mask ? "on" : ""}" data-mask="${r.id}"></button> <span class="muted" style="font-size:12px;margin-left:4px;">${r.mask ? "脱敏" : "明文"}</span>` },
          { title: "操作", cls: "c-ops", render: () => ops([{ op: "preview", text: "切换视角预览" }]) }
        ],
        onOp(op, r) {
          if (op === "preview") {
            const lv = (r.scope === "self" || r.scope === "area" || r.scope === "company") ? "class" : r.scope;
            const dept = lv === "dept" ? (r.scopeVal || DEPTS[0].name) : "";
            const cls = lv === "class" ? (r.scope === "class" ? (r.scopeVal || "24数控1班") : "24数控1班") : "";
            PC.setScope(lv, dept, cls);
            toast(`已切换至「${r.name}」数据视角（${r.scope === "area" ? (r.scopeVal || "负责片区") : PC.scope.label}），可点击上方按钮查看列表过滤效果`, "ok");
            renderLiveBar();
          }
        }
      });

      UI.on(el, "change", "[data-sc-lv]", (e, s) => {
        const r = ROLES.find(x => x.id === s.dataset.scLv);
        r.scope = s.value;
        r.scopeVal = r.scope === "dept" ? DEPTS[0].name : r.scope === "class" ? "24数控1班" : r.scope === "area" ? "龙川县片区" : "";
        tbl.reload();
      });
      UI.on(el, "change", "[data-sc-val]", (e, s) => {
        const r = ROLES.find(x => x.id === s.dataset.scVal); r.scopeVal = s.value;
      });
      UI.on(el, "click", "[data-mask]", (e, b) => {
        const r = ROLES.find(x => x.id === b.dataset.mask); r.mask = !r.mask; tbl.reload();
      });
      UI.on(el, "click", "[data-jump]", (e, b) => PC.go(b.dataset.jump));
      UI.on(el, "click", "[data-reset-scope]", () => { PC.setScope("school"); renderLiveBar(); toast("已恢复全校数据视角", "info"); });
      UI.on(el, "click", "[data-save-all]", () => {
        STORE.log("安全保密员(张*安)", "保存数据权限矩阵", `${ROLES.length} 个角色的数据隔离与脱敏策略`);
        toast("数据权限策略已保存并下发至网关", "ok");
      });
      renderLiveBar();
    }
  });

  // =========================================================
  // 5. sys/term 学年学期（含 20 周校历交互）
  // =========================================================
  const TERMS = [
    { id: "T26_2", name: "2026–2027 学年第二学期", start: "2027-02-22", end: "2027-07-09", weeks: 20, status: "待开启" },
    { id: "T26_1", name: SCHOOL.term, start: "2026-09-01", end: "2027-01-17", weeks: 20, status: "当前学期" },
    { id: "T25_2", name: "2025–2026 学年第二学期", start: "2026-02-23", end: "2026-07-10", weeks: 20, status: "已归档" },
    { id: "T25_1", name: "2025–2026 学年第一学期", start: "2025-09-01", end: "2026-01-18", weeks: 20, status: "已归档" }
  ];
  const WEEKS = Array.from({ length: 20 }, (_, i) => {
    const w = i + 1;
    const d0 = new Date(2026, 7, 31 + i * 7);
    const d1 = new Date(2026, 7, 31 + i * 7 + 6);
    const notes = { 1: "新生报到 · 开学典礼", 2: "实训安全准入考试", 5: "国庆放假", 8: "秋季心理健康普测", 10: "期中教学检查", 12: "校级技能竞赛周", 14: "当前教学周 · 实习双选", 18: "元旦放假", 19: "期末考试周", 20: "成绩归档 · 寒假开始" };
    return { w, range: `${DATA.pad(d0.getMonth() + 1)}/${DATA.pad(d0.getDate())}–${DATA.pad(d1.getMonth() + 1)}/${DATA.pad(d1.getDate())}`, note: notes[w] || "" };
  });

  PC.page("sys/term", {
    render(el) {
      el.innerHTML = `
        ${PC.header({
          title: "学年学期",
          desc: "维护学年学期与教学周历，作为课表、考勤、德育周期、成绩及状态数据上报的时间基准",
          actions: `<button class="btn primary" data-add>${icon("add-line")}新增学年学期</button>`
        })}
        ${kpis([
          { label: "当前学期", value: "2026–27 (一)", icon: "calendar-line", foot: "2026-09-01 至 2027-01-17" },
          { label: "当前教学周", value: `第 ${SCHOOL.week} 周`, icon: "calendar-event-line", foot: "共 20 个教学周，剩余 6 周" },
          { label: "文明班已评比", value: "13", unit: "周", icon: "medal-line", foot: "第 14 周正在汇总" },
          { label: "历年归档学期", value: TERMS.filter(t => t.status === "已归档").length, unit: "个", icon: "archive-line", foot: "只读归档，随时回溯" }
        ])}
        <div class="card" data-tbl></div>
        <div class="card"><div class="card-hd"><h3>${esc(SCHOOL.term)} · 教学周历（点击周次可标注事项）</h3><span class="muted" style="font-size:12px;">当前为第 ${SCHOOL.week} 周</span></div><div class="card-bd"><div class="sys-cal" data-cal></div></div></div>`;

      const tbl = table(el.querySelector("[data-tbl]"), {
        rowKey: "id", data: TERMS, pager: false,
        columns: [
          { title: "学年学期", render: r => `<b>${esc(r.name)}</b>` },
          { title: "开始日期", render: r => `<span class="num">${r.start}</span>` },
          { title: "结束日期", render: r => `<span class="num">${r.end}</span>` },
          { title: "教学周数", align: "right", render: r => `<span class="num">${r.weeks}</span> 周` },
          { title: "状态", render: r => tag(r.status, r.status === "当前学期" ? "brand" : r.status === "已归档" ? "" : "warn") },
          { title: "操作", cls: "c-ops", render: r => ops([r.status !== "当前学期" ? { op: "set", text: "设为当前" } : null, { op: "edit", text: "编辑" }]) }
        ],
        onOp(op, r) {
          if (op === "set") {
            confirm(`确定将 <b>${esc(r.name)}</b> 设为当前活动学期吗？所有默认查询将切换至此学期。`, () => {
              TERMS.forEach(t => { if (t.status === "当前学期") t.status = "已归档"; });
              r.status = "当前学期";
              STORE.log(ADMIN, "切换当前学期", r.name);
              toast(`当前学期已切换为「${r.name}」`, "ok"); tbl.reload();
            });
          } else {
            const fs = [{ key: "name", label: "学期名称", required: true, full: true }, { key: "start", label: "开始日期", type: "date", required: true }, { key: "end", label: "结束日期", type: "date", required: true }, { key: "weeks", label: "周数", type: "number", required: true }];
            modal({ title: "编辑学年学期", body: form(fs, r), footer: [{ text: "取消" }, { text: "保存", type: "primary", onClick: m => { const v = readForm(m.body, fs); if (!v) return false; Object.assign(r, v, { weeks: +v.weeks }); STORE.log(ADMIN, "编辑学年学期", r.name); toast("已保存", "ok"); tbl.reload(); } }] });
          }
        }
      });

      function renderCal() {
        el.querySelector("[data-cal]").innerHTML = WEEKS.map(w => `
          <div class="sys-wk ${w.w === SCHOOL.week ? "cur" : ""}" data-wk="${w.w}">
            <div class="wn"><span>第 ${w.w} 周</span>${w.w === SCHOOL.week ? tag("本周", "brand") : ""}</div>
            <div class="wd">${w.range}</div>
            <div class="wm">${w.note ? esc(w.note) : `<span class="muted">点击添加事项</span>`}</div>
          </div>`).join("");
      }
      UI.on(el, "click", "[data-wk]", (e, box) => {
        const w = WEEKS.find(x => x.w === +box.dataset.wk);
        const fs = [{ key: "note", label: `第 ${w.w} 周（${w.range}）重点事项`, placeholder: "例：校运动会 / 技能抽测", full: true, value: w.note }];
        modal({ title: `编辑周历 · 第 ${w.w} 周`, body: form(fs), footer: [{ text: "取消" }, { text: "保存", type: "primary", onClick: m => {
          const v = readForm(m.body, fs); if (!v) return false;
          w.note = v.note; STORE.log(ADMIN, "编辑校历事项", `第 ${w.w} 周：${w.note || "清空"}`); toast(`已更新第 ${w.w} 周事项`, "ok"); renderCal();
        } }] });
      });
      UI.on(el, "click", "[data-add]", () => {
        const fs = [{ key: "name", label: "学期名称", required: true, placeholder: "2027–2028 学年第一学期", full: true }, { key: "start", label: "开始日期", type: "date", required: true, value: "2027-09-01" }, { key: "end", label: "结束日期", type: "date", required: true, value: "2028-01-16" }, { key: "weeks", label: "教学周数", type: "number", required: true, value: 20 }];
        modal({ title: "新增学年学期", body: form(fs), footer: [{ text: "取消" }, { text: "保存", type: "primary", onClick: m => {
          const v = readForm(m.body, fs); if (!v) return false;
          TERMS.unshift({ id: STORE.seq("T"), ...v, weeks: +v.weeks, status: "待开启" });
          STORE.log(ADMIN, "新增学年学期", v.name); toast("已新增学年学期", "ok"); tbl.reload();
        } }] });
      });
      renderCal();
    }
  });

  // =========================================================
  // 6. sys/dict 数据字典（直接联动 DOMAIN.MORAL_RULES 与 REPAIR_CATS）
  // =========================================================
  const DICTS = [
    { key: "moral", name: "德育量化项目", code: "moral_rule", linked: "学工德育 · 量化规则",
      get: () => DOMAIN.MORAL_RULES.map(r => ({ id: r.id, code: r.id, label: r.name, extra: `${r.cat} · ${r.points > 0 ? "+" : ""}${r.points} 分/${r.unit}`, enabled: r.enabled, raw: r })) },
    { key: "repair", name: "报修设备大类", code: "repair_category", linked: "后勤服务 · 报修工单",
      get: () => DOMAIN.REPAIR_CATS.map((c, i) => ({ id: "RC" + (i + 1), code: "RC" + String(i + 1).padStart(2, "0"), label: c, extra: i < 3 ? "优先响应（2h）" : "常规响应（4h）", enabled: true })) },
    { key: "leave", name: "请假类型", code: "leave_type", linked: "学工德育 · 电子假条",
      items: [
        { id: "L1", code: "personal", label: "事假", extra: "家长确认 + 班主任审批", enabled: true },
        { id: "L2", code: "sick", label: "病假", extra: "超 1 天需就医凭证", enabled: true },
        { id: "L3", code: "official", label: "公假", extra: "免家长确认 · 需活动通知", enabled: true },
        { id: "L4", code: "stay", label: "周末留宿", extra: "同步宿管名单", enabled: true },
        { id: "L5", code: "intern", label: "离校实习", extra: "联动三方协议", enabled: true }
      ] },
    { key: "change", name: "学籍异动类型", code: "stu_change_type", linked: "学生管理 · 学籍异动",
      items: [
        { id: "C1", code: "transfer_major", label: "转专业", extra: "需教务科审核", enabled: true },
        { id: "C2", code: "suspend", label: "休学", extra: "需家长确认与校领导批准", enabled: true },
        { id: "C3", code: "resume", label: "复学", extra: "恢复在籍与一卡通", enabled: true },
        { id: "C4", code: "drop", label: "退学", extra: "同步省中职学籍平台", enabled: true },
        { id: "C5", code: "repeat", label: "留级", extra: "重新编班", enabled: true }
      ] },
    { key: "level", name: "培养层次", code: "edu_level", linked: "招生 / 专业设置",
      items: [
        { id: "E1", code: "3+4", label: "3+4 中本贯通", extra: "2 个招生项目", enabled: true },
        { id: "E2", code: "3+2", label: "三二分段", extra: "10 个招生项目", enabled: true },
        { id: "E3", code: "full", label: "全日制中职", extra: "23 个招生项目", enabled: true }
      ] },
    { key: "alert", name: "预警等级", code: "alert_level", linked: "工作台 · 预警中心",
      items: [
        { id: "A1", code: "high", label: "高危预警", extra: "2 小时内响应 · 微信+短信", enabled: true },
        { id: "A2", code: "mid", label: "中危预警", extra: "当日内响应 · 微信提醒", enabled: true },
        { id: "A3", code: "low", label: "低级提示", extra: "3 日内处理 · 站内待办", enabled: true }
      ] },
    { key: "cert", name: "1+X 证书类别", code: "cert_category", linked: "教学教务 · 1+X 证书",
      items: [
        { id: "X1", code: "cnc", label: "数控车铣加工（中级）", extra: "智能制造专业部", enabled: true },
        { id: "X2", code: "robot", label: "工业机器人操作与运维", extra: "智能制造专业部", enabled: true },
        { id: "X3", code: "ev", label: "新能源汽车检测与维修", extra: "交通旅游专业部", enabled: true },
        { id: "X4", code: "uav", label: "无人机驾驶职业技能", extra: "电子信息专业部", enabled: true },
        { id: "X5", code: "care", label: "幼儿照护（中级）", extra: "艺术教育专业部", enabled: true }
      ] }
  ];

  PC.page("sys/dict", {
    render(el) {
      let curKey = "moral";
      el.innerHTML = `
        ${PC.header({
          title: "数据字典",
          desc: "集中维护全校通用代码与业务枚举，兼容全国中职状态数据标准字典，修改即时生效",
          actions: `<button class="btn primary" data-add>${icon("add-line")}新增字典项</button>`
        })}
        <div class="sys-split">
          <div class="card"><div class="card-hd"><h3>字典分类（${DICTS.length}）</h3></div><div class="sys-list" data-cats></div></div>
          <div class="card" data-tbl></div>
        </div>`;

      const curDict = () => DICTS.find(d => d.key === curKey);
      const rowsOf = () => { const d = curDict(); return d.get ? d.get() : d.items; };

      function renderCats() {
        el.querySelector("[data-cats]").innerHTML = DICTS.map(d => {
          const n = d.get ? d.get().length : d.items.length;
          return `<button class="sys-li ${d.key === curKey ? "on" : ""}" data-dk="${d.key}">${icon("book-2-line")}<span class="ellipsis">${esc(d.name)}</span><span class="cnt">${n}</span></button>`;
        }).join("");
      }

      let tbl;
      function mountTable() {
        const d = curDict();
        tbl = table(el.querySelector("[data-tbl]"), {
          rowKey: "id", dataFn: rowsOf, pager: false,
          toolbarLeft: `<b>${esc(d.name)}</b> <code class="muted" style="margin-left:6px;">${d.code}</code> ${tag("关联：" + d.linked, "brand")}`,
          toolbar: "",
          columns: [
            { title: "编码", width: 110, render: r => `<code>${esc(r.code)}</code>` },
            { title: "字典名称", render: r => `<b>${esc(r.label)}</b>` },
            { title: "属性 / 说明", render: r => `<span class="muted">${esc(r.extra)}</span>` },
            { title: "状态", width: 80, render: r => `<button class="switch ${r.enabled ? "on" : ""}" data-sw="${r.id}"></button>` },
            { title: "操作", cls: "c-ops", render: () => ops([{ op: "edit", text: "编辑" }]) }
          ],
          onOp(op, r) {
            if (curKey === "moral") {
              const raw = r.raw;
              const fs = [{ key: "name", label: "项目名称", required: true }, { key: "cat", label: "分类", type: "select", options: ["纪律", "宿舍", "仪容", "安全", "卫生", "奖励"] }, { key: "points", label: "分值", type: "number", required: true }, { key: "unit", label: "单位", required: true }];
              modal({ title: "编辑德育字典项", body: form(fs, raw), footer: [{ text: "取消" }, { text: "保存", type: "primary", onClick: m => {
                const v = readForm(m.body, fs); if (!v) return false;
                Object.assign(raw, v, { points: +v.points });
                STORE.log(ADMIN, "编辑数据字典", `德育项目 ${raw.name}(${raw.points}分)`);
                toast("已同步更新德育量化规则", "ok"); tbl.reload();
              } }] });
            } else if (curKey === "repair") {
              toast("报修类别沿用校方 11 大类标准，可点右上角新增扩展类", "info");
            } else {
              const fs = [{ key: "label", label: "名称", required: true }, { key: "extra", label: "属性说明", full: true }];
              modal({ title: "编辑字典项", body: form(fs, r), footer: [{ text: "取消" }, { text: "保存", type: "primary", onClick: m => {
                const v = readForm(m.body, fs); if (!v) return false;
                Object.assign(r, v); STORE.log(ADMIN, "编辑数据字典", `${d.name} · ${r.label}`); toast("字典项已更新", "ok"); tbl.reload();
              } }] });
            }
          }
        });
        UI.on(el.querySelector("[data-tbl]"), "click", "[data-sw]", (e, b) => {
          const r = rowsOf().find(x => x.id === b.dataset.sw); if (!r) return;
          if (curKey === "moral") { r.raw.enabled = !r.raw.enabled; STORE.log(ADMIN, "启停字典项", r.raw.name); }
          else if (d.items) { r.enabled = !r.enabled; STORE.log(ADMIN, "启停字典项", r.label); }
          toast("状态已更新", "ok"); tbl.reload();
        });
      }

      UI.on(el, "click", "[data-dk]", (e, b) => { curKey = b.dataset.dk; renderCats(); mountTable(); });
      UI.on(el, "click", "[data-add]", () => {
        const d = curDict();
        if (curKey === "moral") {
          const fs = [{ key: "name", label: "项目名称", required: true, placeholder: "例：实训室卫生优秀" }, { key: "cat", label: "分类", type: "select", options: ["纪律", "宿舍", "仪容", "安全", "卫生", "奖励"], value: "奖励" }, { key: "points", label: "分值", type: "number", required: true, value: 2 }, { key: "unit", label: "单位", required: true, value: "次" }];
          modal({ title: "新增德育字典项", body: form(fs), footer: [{ text: "取消" }, { text: "保存", type: "primary", onClick: m => {
            const v = readForm(m.body, fs); if (!v) return false;
            DOMAIN.MORAL_RULES.push({ id: "R" + String(DOMAIN.MORAL_RULES.length + 1).padStart(2, "0"), cat: v.cat, name: v.name, points: +v.points, unit: v.unit, scope: "个人+班级", enabled: true });
            STORE.log(ADMIN, "新增字典项", `德育 · ${v.name}`); toast("已新增并同步至德育量化规则", "ok"); renderCats(); tbl.reload();
          } }] });
        } else if (curKey === "repair") {
          const fs = [{ key: "label", label: "设备大类名称", required: true, placeholder: "例：智慧黑板与录播设备", full: true }];
          modal({ title: "新增报修设备大类", body: form(fs), footer: [{ text: "取消" }, { text: "保存", type: "primary", onClick: m => {
            const v = readForm(m.body, fs); if (!v) return false;
            DOMAIN.REPAIR_CATS.push(v.label);
            STORE.log(ADMIN, "新增字典项", `报修类别 · ${v.label}`); toast("已新增并同步至报修表单", "ok"); renderCats(); tbl.reload();
          } }] });
        } else {
          const fs = [{ key: "code", label: "编码", required: true }, { key: "label", label: "名称", required: true }, { key: "extra", label: "属性说明", full: true }];
          modal({ title: `新增 · ${d.name}`, body: form(fs), footer: [{ text: "取消" }, { text: "保存", type: "primary", onClick: m => {
            const v = readForm(m.body, fs); if (!v) return false;
            d.items.push({ id: STORE.seq("D"), ...v, enabled: true });
            STORE.log(ADMIN, "新增字典项", `${d.name} · ${v.label}`); toast("已新增字典项", "ok"); renderCats(); tbl.reload();
          } }] });
        }
      });

      renderCats(); mountTable();
    }
  });

  // =========================================================
  // 7. sys/flow 流程配置（可视化节点编辑器 + 路径仿真）
  // =========================================================
  const FLOWS = [
    {
      id: "F_LEAVE", name: "电子假条审批流（含系部二级审）", module: "学工德育", ver: "v2.5", enabled: true, simLabel: "模拟请假天数", simUnit: "天", simDef: 4,
      nodes: [
        { id: "n1", kind: "start", title: "学生申请", role: "在校学生（小程序）", cond: "", sla: "即时", timeout: "无", notify: "推送家长微信", reject: false },
        { id: "n2", kind: "normal", title: "家长微信确认", role: "绑定家长（防冒签）", cond: "", sla: "2 小时", timeout: "自动短信提醒家长", notify: "微信订阅消息 + 短信", reject: true },
        { id: "n3", kind: "normal", title: "班主任审批", role: "所在班级班主任（≤3天终审）", cond: "", sla: "4 小时", timeout: "提醒班主任并抄送专业部", notify: "小程序待办 + OA 消息", reject: true },
        { id: "n4", kind: "cond", title: "专业部学工复审", role: "所属系部学工副主任", cond: "请假天数 > 3 天", threshold: 3, sla: "8 小时", timeout: "升级学生科督办", notify: "OA 待办", reject: true },
        { id: "n4b", kind: "cond", title: "学生科终审", role: "学生科管理员", cond: "请假天数 > 5 天", threshold: 5, sla: "12 小时", timeout: "升级分管校领导", notify: "OA 待办", reject: true },
        { id: "n5", kind: "end", title: "门禁放行与销假", role: "智威门禁接口自动核验", cond: "", sla: "逾期 1 小时预警", timeout: "触发未返校预警", notify: "微信推送班主任与家长", reject: false }
      ]
    },
    {
      id: "F_JOB", name: "校企岗位两级审核流", module: "实习就业", ver: "v1.4", enabled: true, simLabel: "模拟招聘人数", simUnit: "人", simDef: 8,
      nodes: [
        { id: "j1", kind: "start", title: "企业发布岗位", role: "企业 HR（企业 Web 端）", cond: "", sla: "即时", timeout: "无", notify: "推送对口专业部", reject: false },
        { id: "j2", kind: "normal", title: "对口专业部初审", role: "对应系部主任 / 专业带头人", cond: "", sla: "24 小时", timeout: "提醒系部主任", notify: "OA 待办", reject: true },
        { id: "j3", kind: "cond", title: "招就科终审上架", role: "招生与就业指导科", cond: "招聘人数 > 0 人", threshold: 0, sla: "24 小时", timeout: "自动督办", notify: "OA 待办", reject: true },
        { id: "j4", kind: "end", title: "学生端岗位大厅上架", role: "学生可投递 1+X 电子简历", cond: "", sla: "实时同步", timeout: "无", notify: "推送对口专业学生", reject: false }
      ]
    },
    {
      id: "F_CMS", name: "门户内容三审三校发布流", module: "门户与融媒", ver: "v1.2", enabled: true, simLabel: "稿件影响级别（1一般/2全校）", simUnit: "级", simDef: 2,
      nodes: [
        { id: "m1", kind: "start", title: "科室 / 系部投稿", role: "各职能科室或 5 大专业部", cond: "", sla: "自动敏感词预检", timeout: "拦截错敏词", notify: "推送部门负责人", reject: false },
        { id: "m2", kind: "normal", title: "一审 · 部门初审", role: "投稿科室 / 专业部负责人", cond: "", sla: "12 小时", timeout: "提醒负责人", notify: "OA 待办", reject: true },
        { id: "m3", kind: "normal", title: "二审 · 党政办复审", role: "党政办宣传干事", cond: "", sla: "12 小时", timeout: "提醒党政办", notify: "OA 待办", reject: true },
        { id: "m4", kind: "cond", title: "三审 · 校领导签发", role: "分管校领导终审", cond: "级别 > 1 级", threshold: 1, sla: "24 小时", timeout: "提醒办公室", notify: "OA 签批", reject: true },
        { id: "m5", kind: "end", title: "多端同步上线", role: "官网 + 小程序 + PC 公告", cond: "", sla: "留痕可撤稿", timeout: "防篡改监测", notify: "回执投稿人", reject: false }
      ]
    },
    {
      id: "F_REPAIR", name: "校园报修派单流", module: "后勤服务", ver: "v1.8", enabled: true, simLabel: "模拟维修耗时", simUnit: "小时", simDef: 4,
      nodes: [
        { id: "r1", kind: "start", title: "师生扫码报修", role: "学生 / 教职工", cond: "", sla: "即时", timeout: "无", notify: "工单回执", reject: false },
        { id: "r2", kind: "normal", title: "规则自动派单", role: "按区域 × 11 类设备匹配工种", cond: "", sla: "5 分钟", timeout: "转总务科人工指派", notify: "微信推送维修工", reject: false },
        { id: "r3", kind: "normal", title: "维修工接单完工", role: "对应工种维修员", cond: "", sla: "3 小时", timeout: "临近超时自动标红", notify: "小程序提醒", reject: true },
        { id: "r4", kind: "cond", title: "总务科超时督办", role: "总务科管理员", cond: "超时 > 3 小时", threshold: 3, sla: "1 小时", timeout: "计入绩效考核", notify: "短信 + OA 催办", reject: false },
        { id: "r5", kind: "end", title: "扫码评价归档", role: "报修人（五星评价）", cond: "", sla: "48 小时自动好评", timeout: "自动结单", notify: "微信通知", reject: false }
      ]
    },
    {
      id: "F_RISK", name: "实习 AI 风险处置流", module: "实习就业", ver: "v1.3", enabled: true, simLabel: "AI 风险分值（0-100）", simUnit: "分", simDef: 85,
      nodes: [
        { id: "i1", kind: "start", title: "学生提交周记", role: "顶岗实习学生", cond: "", sla: "每周一次", timeout: "催交提醒", notify: "小程序提醒", reject: false },
        { id: "i2", kind: "normal", title: "AI 初审分级", role: "国产大模型风控引擎", cond: "", sla: "实时（< 5 秒）", timeout: "人工兜底", notify: "记录风险摘要", reject: false },
        { id: "i3", kind: "cond", title: "高危人工干预", role: "实习指导教师 + 招就科", cond: "风险分 > 70 分", threshold: 70, sla: "24 小时", timeout: "升级分管校领导", notify: "微信 + 短信 + 预警中心", reject: false },
        { id: "i4", kind: "end", title: "电访核实结案", role: "指导教师留痕归档", cond: "", sla: "72 小时", timeout: "持续追踪", notify: "同步企业评估", reject: false }
      ]
    },
    {
      id: "F_PSY", name: "心理危机干预流", module: "学工德育", ver: "v1.2", enabled: true, simLabel: "量表评估分值", simUnit: "分", simDef: 72,
      nodes: [
        { id: "p1", kind: "start", title: "心理普测筛查", role: "全体在校生", cond: "", sla: "批次周期内", timeout: "班主任催测", notify: "小程序通知", reject: false },
        { id: "p2", kind: "normal", title: "心理中心复核", role: "心理健康专干", cond: "", sla: "48 小时", timeout: "自动提醒", notify: "站内密级待办", reject: false },
        { id: "p3", kind: "cond", title: "重点关注建档", role: "心理老师 + 班主任", cond: "量表分 > 65 分", threshold: 65, sla: "24 小时约谈", timeout: "上报学生科", notify: "脱敏密级通知", reject: false },
        { id: "p4", kind: "end", title: "干预跟踪结案", role: "心理中心评估解除", cond: "", sla: "按月回访", timeout: "继续跟踪", notify: "保密归档", reject: false }
      ]
    },
    {
      id: "F_CHG", name: "学籍异动审批流", module: "学生管理", ver: "v1.5", enabled: true, simLabel: "异动级别（1一般/2重大）", simUnit: "级", simDef: 2,
      nodes: [
        { id: "c1", kind: "start", title: "异动申请发起", role: "班主任 / 学生家长", cond: "", sla: "即时", timeout: "无", notify: "附件核验", reject: false },
        { id: "c2", kind: "normal", title: "专业部审核", role: "专业部主任", cond: "", sla: "2 工作日", timeout: "OA 催办", notify: "OA 待办", reject: true },
        { id: "c3", kind: "normal", title: "教务 / 学生科会签", role: "教务科 + 学生科", cond: "", sla: "3 工作日", timeout: "提醒科长", notify: "OA 会签", reject: true },
        { id: "c4", kind: "cond", title: "校领导审批", role: "分管副校长", cond: "休学/退学（级别 > 1）", threshold: 1, sla: "3 工作日", timeout: "提醒办公室", notify: "OA 签批", reject: true },
        { id: "c5", kind: "end", title: "学籍更新与上报", role: "同步省中职学籍平台", cond: "", sla: "5 工作日内", timeout: "导出报备清单", notify: "短信告知家长", reject: false }
      ]
    }
  ];

  PC.page("sys/flow", {
    render(el) {
      let curFid = FLOWS[0].id;
      let curNid = FLOWS[0].nodes[3].id;
      let simHit = null;

      el.innerHTML = `
        ${PC.header({
          title: "流程配置",
          desc: "可视化配置核心业务审批节点、条件分支阈值、处理时限与超时升级策略，修改后即时应用于新发起单据",
          actions: `<button class="btn" data-sim>${icon("play-circle-line")}流程路径仿真</button>`
        })}
        <div class="sys-split">
          <div class="card"><div class="card-hd"><h3>业务流程（${FLOWS.length}）</h3></div><div class="sys-list" data-flist></div></div>
          <div class="col" style="gap:12px;" data-fright></div>
        </div>`;

      const curF = () => FLOWS.find(f => f.id === curFid);
      const curN = () => curF().nodes.find(n => n.id === curNid) || curF().nodes[0];

      function renderLeft() {
        el.querySelector("[data-flist]").innerHTML = FLOWS.map(f => `
          <button class="sys-li ${f.id === curFid ? "on" : ""}" data-fid="${f.id}">
            ${icon("flow-chart")}<span class="ellipsis">${esc(f.name)}</span>
            <span class="cnt">${f.nodes.length}节点</span>
          </button>`).join("");
      }

      function renderRight() {
        const f = curF(), n = curN();
        const flowHtml = f.nodes.map((nd, i) => {
          const arrow = i === 0 ? "" : nd.cond
            ? `<div class="farrow cond-label"><span class="fl">${esc(nd.cond)}</span></div>`
            : `<div class="farrow"></div>`;
          const simCls = simHit ? (simHit.has(nd.id) ? "hit" : "skip") : "";
          return `${arrow}<div class="fn ${nd.kind} ${nd.id === n.id ? "on" : ""} ${simCls}" data-nid="${nd.id}">
            <div class="fn-t">${esc(nd.title)}</div>
            <div class="fn-s">${esc(nd.role)}</div>
          </div>`;
        }).join("");

        const fields = [
          { key: "title", label: "节点名称", required: true, value: n.title },
          { key: "role", label: "办理角色 / 执行体", required: true, value: n.role },
          { key: "sla", label: "办理时限", required: true, value: n.sla },
          { key: "timeout", label: "超时动作", value: n.timeout },
          { key: "notify", label: "通知通道", value: n.notify },
          ...(n.kind === "cond" ? [
            { key: "threshold", label: `条件触发阈值（${f.simUnit}）`, type: "number", required: true, value: n.threshold },
            { key: "cond", label: "分支条件文案", required: true, value: n.cond }
          ] : []),
          { key: "reject", label: "允许驳回 / 转办", type: "radio", options: ["允许", "不允许"], value: n.reject ? "允许" : "不允许", full: true }
        ];

        const right = el.querySelector("[data-fright]");
        right.innerHTML = `
          <div class="card">
            <div class="card-hd">
              <h3>${esc(f.name)} ${tag(f.module, "brand")} ${tag(f.ver)}</h3>
              <div class="row">
                ${simHit ? `<span class="tag ok">已高亮仿真路径</span><button class="btn text" data-clr-sim>清除高亮</button>` : `<span class="muted" style="font-size:12px;">点击任意节点编辑属性</span>`}
              </div>
            </div>
            <div class="card-bd"><div class="flow ${simHit ? "sys-flow-sim" : ""}">${flowHtml}</div></div>
          </div>
          <div class="card">
            <div class="card-hd"><h3>节点属性配置 · ${esc(n.title)} ${n.kind === "cond" ? tag("条件分支节点", "accent") : ""}</h3><button class="btn sm primary" data-save-node>${icon("check-line")}保存节点配置</button></div>
            <div class="card-bd" data-nform>${form(fields)}</div>
          </div>`;

        UI.on(right, "click", "[data-nid]", (e, elN) => { curNid = elN.dataset.nid; renderRight(); });
        UI.on(right, "click", "[data-clr-sim]", () => { simHit = null; renderRight(); });
        UI.on(right, "click", "[data-save-node]", () => {
          const v = readForm(right.querySelector("[data-nform]"), fields); if (!v) return;
          n.title = v.title; n.role = v.role; n.sla = v.sla; n.timeout = v.timeout; n.notify = v.notify; n.reject = v.reject === "允许";
          if (n.kind === "cond") {
            n.threshold = +v.threshold;
            n.cond = v.cond.includes(String(n.threshold)) ? v.cond : v.cond.replace(/\d+/, String(n.threshold));
          }
          STORE.log(ADMIN, "修改流程配置", `${f.name} · 节点「${n.title}」(${n.cond || n.sla})`);
          toast(`节点「${n.title}」配置已保存，新发起单据即时生效`, "ok");
          renderRight();
        });
      }

      UI.on(el, "click", "[data-fid]", (e, b) => { curFid = b.dataset.fid; const f = curF(); curNid = (f.nodes.find(x => x.kind === "cond") || f.nodes[1]).id; simHit = null; renderLeft(); renderRight(); });
      UI.on(el, "click", "[data-sim]", () => {
        const f = curF();
        const fs = [{ key: "val", label: `${f.simLabel}（${f.simUnit}）`, type: "number", required: true, value: f.simDef, full: true }];
        modal({ title: `流程路径仿真 · ${f.name}`, body: form(fs), footer: [{ text: "取消" }, { text: "运行仿真", type: "primary", onClick: m => {
          const v = readForm(m.body, fs); if (!v) return false;
          const num = +v.val;
          simHit = new Set();
          f.nodes.forEach(nd => {
            if (nd.kind !== "cond") simHit.add(nd.id);
            else if (num > nd.threshold) simHit.add(nd.id);
          });
          const condNode = f.nodes.find(x => x.kind === "cond");
          const triggered = condNode && simHit.has(condNode.id);
          toast(`仿真结果：${num}${f.simUnit} → ${triggered ? `命中条件分支「${condNode.title}」` : `未触发条件分支，跳过「${condNode ? condNode.title : ""}」`}`, triggered ? "warn" : "ok");
          renderRight();
        } }] });
      });

      renderLeft(); renderRight();
    }
  });

  // =========================================================
  // 8. sys/msg 消息模板（含变量插入与微信卡片实时预览）
  // =========================================================
  const MSG_TPLS = [
    { id: "MSG01", name: "电子假条家长确认通知", scene: "学工德育", ch: ["微信订阅消息", "短信"], title: "子女离校请假待您确认", body: "尊敬的{{parentName}}：您的孩子{{studentName}}（{{className}}）提交了{{leaveType}}申请（共{{days}}天），请核实并在小程序内确认。", enabled: true, sent: 3216 },
    { id: "MSG02", name: "电子假条审批结果通知", scene: "学工德育", ch: ["微信订阅消息"], title: "请假审批已通过，门禁权限已同步", body: "{{studentName}}同学：您的{{leaveType}}已获{{approver}}批准，校南门智威人脸闸机将在{{time}}开放放行，请按时返校销假。", enabled: true, sent: 3180 },
    { id: "MSG03", name: "宿舍未归寝高危预警", scene: "校园安全", ch: ["微信订阅消息", "短信", "OA待办"], title: "学生未归寝预警（请立即核实）", body: "{{className}} {{studentName}}（{{dorm}}）于 {{time}} 无有效假条未归寝，请班主任立即联系学生与家长确认安全。", enabled: true, sent: 142 },
    { id: "MSG04", name: "实习周记 AI 高危风险提醒", scene: "实习就业", ch: ["微信订阅消息", "OA待办"], title: "顶岗实习周记命中高危风险", body: "{{studentName}}（{{company}}）第{{week}}周实习周记触发 AI 风险预警：{{reason}}。请指导教师 24 小时内电访核实。", enabled: true, sent: 68 },
    { id: "MSG05", name: "实训室安全准入提醒", scene: "实训管理", ch: ["微信订阅消息"], title: "实训室预约前须完成安全准入考试", body: "{{studentName}}同学：您预约的{{labName}}属于高风险实训室，请先在小程序完成安全准入在线考试（≥85分合格）。", enabled: true, sent: 954 },
    { id: "MSG06", name: "报修工单派单与超时督办", scene: "后勤服务", ch: ["微信订阅消息", "短信"], title: "校园报修新工单派发", body: "报修单 {{orderId}}（{{place}} · {{category}}）已派发至您名下，请在 3 小时内响应完工并请报修人扫码评价。", enabled: true, sent: 1840 },
    { id: "MSG07", name: "心理健康普测开始通知", scene: "学工德育", ch: ["微信订阅消息"], title: "2026 秋季心理健康普测开启", body: "{{studentName}}同学：学校心理健康普测已开放，请于 {{deadline}} 前在小程序完成匿名量表测评。", enabled: true, sent: 5312 },
    { id: "MSG08", name: "安全隐患随手拍受理反馈", scene: "校园安全", ch: ["微信订阅消息"], title: "您上报的安全隐患已受理", body: "感谢反馈！您上报的「{{place}}」安全隐患已派发给{{owner}}整改，整改进度将在消息中心同步。", enabled: true, sent: 215 },
    { id: "MSG09", name: "月度代收代缴缴费提醒〔扩展〕", scene: "收费管理", ch: ["微信订阅消息"], title: "学校财务待缴账单提醒", body: "{{parentName}}：{{studentName}}有 1 笔「{{feeItem}}」（¥{{amount}}）待缴，请点击进入学校自有商户通道缴费并领取电子票据。", enabled: true, sent: 5312 }
  ];
  const SAMPLE_VARS = { "{{parentName}}": "林*宇家长", "{{studentName}}": "林*宇", "{{className}}": "24数控1班", "{{leaveType}}": "事假", "{{days}}": "1.5", "{{approver}}": "陈*华", "{{time}}": "12-04 14:00", "{{dorm}}": "5栋402", "{{company}}": "精密智造有限公司", "{{week}}": "14", "{{reason}}": "超时加班与薪资延迟", "{{labName}}": "E204 工业机器人实训室", "{{orderId}}": "BX2026120401", "{{place}}": "尚技楼 G303", "{{category}}": "空调维护", "{{deadline}}": "12-10 22:00", "{{owner}}": "总务科 · 张师傅", "{{feeItem}}": "2026教材资料代收", "{{amount}}": "320.00" };
  const renderTplBody = txt => txt.replace(/\{\{[a-zA-Z]+\}\}/g, m => SAMPLE_VARS[m] || m);

  PC.page("sys/msg", {
    render(el) {
      el.innerHTML = `
        ${PC.header({
          title: "消息模板",
          desc: "统一配置微信订阅消息、短信与 OA 待办模板，支持动态变量替换与推送测试",
          actions: `<button class="btn primary" data-add>${icon("add-line")}新建模板</button>`
        })}
        ${kpis([
          { label: "消息模板", value: MSG_TPLS.length, unit: "套", icon: "mail-line", foot: `已启用 ${MSG_TPLS.filter(x => x.enabled).length} 套` },
          { label: "本学期触达", value: "20,239", unit: "人次", icon: "send-plane-line", foot: "微信订阅消息为主通道" },
          { label: "送达成功率", value: "99.4", unit: "%", icon: "checkbox-circle-line", foot: "微信失败自动补发短信" },
          { label: "短信兜底通道", value: "已启用", icon: "shield-check-line", foot: "仅高危预警与家长确认触发" }
        ])}
        <div class="card" data-tbl></div>`;

      const tbl = table(el.querySelector("[data-tbl]"), {
        rowKey: "id", data: MSG_TPLS, pager: false,
        filters: [
          { key: "q", placeholder: "搜索模板名称 / 正文", match: (r, v) => (r.name + r.title + r.body).includes(v) },
          { key: "scene", label: "场景", type: "select", options: [...new Set(MSG_TPLS.map(x => x.scene))], width: 120 }
        ],
        columns: [
          { title: "编号", width: 84, render: r => `<code>${r.id}</code>` },
          { title: "模板名称", render: r => `<b>${esc(r.name)}</b>` },
          { title: "业务场景", width: 100, render: r => tag(r.scene, "brand") },
          { title: "推送通道", render: r => r.ch.map(c => tag(c)).join(" ") },
          { title: "累计发送", align: "right", render: r => `<span class="num">${fmt(r.sent)}</span>` },
          { title: "启用", width: 74, render: r => `<button class="switch ${r.enabled ? "on" : ""}" data-sw="${r.id}"></button>` },
          { title: "操作", cls: "c-ops", render: () => ops([{ op: "edit", text: "编辑 / 预览" }, { op: "test", text: "发测试" }]) }
        ],
        onRowClick: r => editTpl(r),
        onOp: (op, r) => op === "edit" ? editTpl(r) : sendTest(r)
      });

      function sendTest(r) {
        r.sent += 1;
        STORE.log(ADMIN, "发送消息模板测试", `${r.id} ${r.name} → ${PERSONS.officer.name}`);
        toast(`已向 ${PERSONS.officer.name} 微信发送测试消息「${r.title}」`, "ok");
        tbl.reload();
      }
      function editTpl(r) {
        const isNew = !r;
        const cur = r || { id: "MSG" + String(MSG_TPLS.length + 1).padStart(2, "0"), name: "", scene: "学工德育", ch: ["微信订阅消息"], title: "", body: "", enabled: true, sent: 0 };
        const fs = [
          { key: "name", label: "模板名称", required: true },
          { key: "scene", label: "业务场景", type: "select", required: true, options: ["学工德育", "校园安全", "实习就业", "实训管理", "后勤服务", "收费管理"] },
          { key: "title", label: "通知标题", required: true, full: true },
          { key: "body", label: "消息正文（支持变量占位）", type: "textarea", required: true, full: true }
        ];
        const vars = ["{{studentName}}", "{{className}}", "{{parentName}}", "{{time}}", "{{days}}", "{{reason}}", "{{place}}"];
        const d = drawer({
          title: isNew ? "新建消息模板" : `编辑消息模板 · ${cur.id}`, width: 760,
          body: `${form(fs, cur)}
            <div class="mt12"><div class="muted" style="font-size:12px;margin-bottom:6px;">点击插入常用变量：</div><div class="row wrap" style="gap:6px;">${vars.map(v => `<span class="sys-var" data-ins="${v}">${v}</span>`).join("")}</div></div>
            <div class="sys-wx mt16">
              <div class="muted" style="font-size:12px;margin-bottom:8px;">微信订阅消息实时效果预览（已代入示例变量）</div>
              <div class="sys-wx-card">
                <div class="wx-hd"><span>${esc(SCHOOL.shortName)}智慧校园</span><span>刚刚</span></div>
                <div class="wx-t" data-pv-t>${esc(cur.title || "通知标题")}</div>
                <div class="wx-bd" data-pv-b>${esc(renderTplBody(cur.body || "请输入正文..."))}</div>
                <div class="wx-ft"><span>查看详情</span>${icon("arrow-right-s-line")}</div>
              </div>
            </div>`,
          footer: [
            { text: "取消" },
            ...(!isNew ? [{ text: "发送测试", onClick: () => { sendTest(cur); return false; } }] : []),
            { text: "保存模板", type: "primary", onClick: dd => {
              const v = readForm(dd.body, fs); if (!v) return false;
              Object.assign(cur, v);
              if (isNew) MSG_TPLS.unshift(cur);
              STORE.log(ADMIN, isNew ? "新建消息模板" : "编辑消息模板", `${cur.id} ${cur.name}`);
              toast(`模板「${cur.name}」已保存`, "ok"); tbl.reload();
            } }
          ]
        });
        const ta = d.body.querySelector("textarea[name=body]");
        const ti = d.body.querySelector("input[name=title]");
        const syncPv = () => {
          d.body.querySelector("[data-pv-t]").textContent = ti.value || "通知标题";
          d.body.querySelector("[data-pv-b]").textContent = renderTplBody(ta.value || "");
        };
        ta.addEventListener("input", syncPv); ti.addEventListener("input", syncPv);
        UI.on(d.body, "click", "[data-ins]", (e, sp) => { ta.value += sp.dataset.ins; syncPv(); });
      }

      UI.on(el, "click", "[data-sw]", (e, b) => {
        const r = MSG_TPLS.find(x => x.id === b.dataset.sw); r.enabled = !r.enabled;
        STORE.log(ADMIN, r.enabled ? "启用消息模板" : "停用消息模板", r.name);
        toast(`模板「${r.name}」已${r.enabled ? "启用" : "停用"}`, "ok"); tbl.reload();
      });
      UI.on(el, "click", "[data-add]", () => editTpl(null));
    }
  });

  // =========================================================
  // 9. sys/audit 三员与审计（等保二级应用层安全基线）
  // =========================================================
  const POLICY = {
    minLen: 8, complexity: "大小写字母 + 数字 + 特殊字符", expireDays: 90,
    maxFail: 5, lockMin: 15, sessionMin: 30,
    sm4: true, maskDefault: true, confirmKeyOp: true, logKeepDays: 180
  };

  PC.page("sys/audit", {
    render(el) {
      el.innerHTML = `
        ${PC.header({
          title: "三员与审计",
          desc: "落实等保二级应用安全基线：三员权限互斥分立、敏感字段 SM4 加密脱敏与全量操作留痕（留存 ≥ 180 天）",
          actions: `<button class="btn" data-doc>${icon("shield-check-line")}等保分工边界</button><button class="btn primary" data-check>${icon("checkbox-multiple-line")}三员互斥自检</button>`
        })}
        ${kpis([
          { label: "应用安全合规基线", value: "等保二级", icon: "shield-check-line", foot: "源码级内置身份鉴别与审计" },
          { label: "三员独立在岗", value: "3 / 3", icon: "shield-user-line", foot: "系统 / 保密 / 审计严格互斥" },
          { label: "操作审计留存", value: `≥ ${POLICY.logKeepDays}`, unit: "天", icon: "file-shield-2-line", foot: `当前会话已实时记录 ${STORE.audit.length} 条` },
          { label: "本月异常登录拦截", value: "14", unit: "次", icon: "lock-line", tone: "warn", foot: `连续 ${POLICY.maxFail} 次失败锁定 ${POLICY.lockMin} 分钟` }
        ])}
        <div class="card" data-tabs></div>`;

      tabs(el.querySelector("[data-tabs]"), [
        {
          key: "triad", label: "三员分立管理",
          render(box) {
            box.innerHTML = `<div class="card-bd">
              <div class="sys-triad">
                <div class="sys-tcard">
                  <div class="tc-hd"><div class="tc-ico">${icon("settings-3-line")}</div><div><b>系统管理员</b><div class="muted" style="font-size:12px;">账号：sys_admin · 绑定：陈*工</div></div>${tag("在岗", "ok")}</div>
                  <ul><li>维护组织架构、OA 同步与基础数据字典</li><li>创建、启停用户账号与重置初始口令</li><li>配置学年学期、审批流程与消息模板</li></ul>
                  <div class="tc-ban">${icon("forbid-line")} 权限互斥：不可授权角色权限、不可查看或删改审计日志</div>
                </div>
                <div class="sys-tcard">
                  <div class="tc-hd"><div class="tc-ico">${icon("shield-keyhole-line")}</div><div><b>安全保密员</b><div class="muted" style="font-size:12px;">账号：sec_officer · 绑定：张*安</div></div>${tag("在岗", "ok")}</div>
                  <ul><li>分配角色功能权限与数据隔离范围</li><li>配置口令策略、失败锁定与会话超时</li><li>管理 SM4 加密字段、脱敏与密级查看授权</li></ul>
                  <div class="tc-ban">${icon("forbid-line")} 权限互斥：不可直接增删业务数据、不可删除审计日志</div>
                </div>
                <div class="sys-tcard">
                  <div class="tc-hd"><div class="tc-ico">${icon("file-shield-2-line")}</div><div><b>安全审计员</b><div class="muted" style="font-size:12px;">账号：sec_auditor · 绑定：林*明</div></div>${tag("在岗", "ok")}</div>
                  <ul><li>独立查阅全量操作日志、接口验签与登录日志</li><li>核查系统管理员与安全保密员的越权行为</li><li>按月导出合规审计报告，监督日志留存周期</li></ul>
                  <div class="tc-ban">${icon("forbid-line")} 权限互斥：只读审计权，不可修改任何系统配置与业务数据</div>
                </div>
              </div>
              <div class="mt16">${desc([
                ["三员账号互斥检查", tag("通过（3 个独立自然人，无兼任）", "ok")],
                ["审计日志防篡改", "仅追加写入（Append-Only），数据库与应用层均不提供删除接口"],
                ["软件层与外部边界", "应用层内置三员分立、SM4 加密、口令防爆破与审计留痕；第三方等保测评费及 WAF / 堡垒机等硬件安全套件按总包分工另计", true]
              ])}</div>
            </div>`;
          }
        },
        {
          key: "logs", label: "操作审计日志", badge: String(STORE.audit.length),
          render(box) {
            const t = table(box, {
              rowKey: "id", pageSize: 12,
              dataFn: () => STORE.audit,
              filters: [
                { key: "q", placeholder: "搜索操作人 / 动作 / 对象", match: (r, v) => (r.actor + r.action + r.target + r.masked).includes(v) },
                { key: "result", label: "结果", type: "select", options: ["成功", "已拦截"], width: 110 }
              ],
              toolbarLeft: `<span class="muted" style="font-size:12px;">所有页面写操作（审批、派发、修改规则、重置密码等）均实时写入此日志</span>`,
              toolbar: `<button class="btn sm" data-exp>${icon("download-2-line")}导出审计报告</button>`,
              columns: [
                { title: "日志编号", width: 96, render: r => `<span class="num muted">${r.id}</span>` },
                { title: "操作时间", width: 152, render: r => `<span class="num">${r.time}</span>` },
                { title: "操作人", render: r => `<b>${esc(r.actor)}</b>` },
                { title: "动作", render: r => tag(r.action, r.result === "已拦截" ? "danger" : "brand") },
                { title: "目标对象", render: r => `<div class="ellipsis" style="max-width:260px;" title="${esc(r.target)}">${esc(r.target)}</div>` },
                { title: "脱敏与合规校验", render: r => `<span class="muted">${esc(r.masked || "常规留痕")}</span>` },
                { title: "来源 IP", width: 110, render: r => `<span class="num muted">${r.ip}</span>` },
                { title: "结果", width: 76, render: r => tag(r.result, r.result === "成功" ? "ok" : "danger") }
              ],
              onRowClick: r => drawer({
                title: `审计日志详情 · ${r.id}`, width: 560,
                body: desc([
                  ["日志编号", r.id], ["记录时间", r.time], ["操作人", r.actor], ["来源 IP", r.ip],
                  ["动作类型", r.action], ["执行结果", tag(r.result, r.result === "成功" ? "ok" : "danger")],
                  ["目标对象", esc(r.target), true], ["脱敏与加密核验", esc(r.masked || "敏感字段已自动脱敏"), true],
                  ["防篡改校验摘要", `<code>SM3:${r.id}F8A2E9C4B10D76</code>`, true]
                ]),
                footer: [{ text: "关闭" }]
              })
            });
            UI.on(box, "click", "[data-exp]", () => {
              STORE.log("安全审计员(林*明)", "导出审计报告", `共 ${STORE.audit.length} 条记录`, "成功", "仅安全审计员可导出");
              toast("已导出《系统安全操作审计报告.pdf》", "ok"); t.reload();
            });
          }
        },
        {
          key: "policy", label: "安全策略配置",
          render(box) {
            const fs = [
              { key: "minLen", label: "口令最小长度（位）", type: "number", required: true, value: POLICY.minLen },
              { key: "complexity", label: "口令复杂度要求", type: "select", options: ["大小写字母 + 数字 + 特殊字符", "字母 + 数字"], value: POLICY.complexity },
              { key: "expireDays", label: "口令定期更换周期（天）", type: "number", required: true, value: POLICY.expireDays },
              { key: "maxFail", label: "连续登录失败锁定阈值（次）", type: "number", required: true, value: POLICY.maxFail },
              { key: "lockMin", label: "账号锁定时长（分钟）", type: "number", required: true, value: POLICY.lockMin },
              { key: "sessionMin", label: "无操作会话超时（分钟）", type: "number", required: true, value: POLICY.sessionMin },
              { key: "logKeepDays", label: "审计日志最短留存（天）", type: "number", required: true, value: POLICY.logKeepDays, hint: "等保二级要求不少于 180 天" }
            ];
            box.innerHTML = `<div class="card-bd">
              <div data-pf>${form(fs)}</div>
              <div class="sys-pol-grid mt16">
                <div class="sys-pol-row"><div><b>敏感字段 SM4 国密加密存储</b><small>覆盖身份证号、手机号、家长联系信息、心理测评结果</small></div><button class="switch ${POLICY.sm4 ? "on" : ""}" data-ps="sm4"></button></div>
                <div class="sys-pol-row"><div><b>列表与导出默认脱敏展示</b><small>非授权角色默认掩码展示，明文查看须二次确认并留痕</small></div><button class="switch ${POLICY.maskDefault ? "on" : ""}" data-ps="maskDefault"></button></div>
                <div class="sys-pol-row"><div><b>高危管理操作二次确认</b><small>密码重置、批量停用、学籍异动与规则变更须弹窗确认</small></div><button class="switch ${POLICY.confirmKeyOp ? "on" : ""}" data-ps="confirmKeyOp"></button></div>
                <div class="sys-pol-row"><div><b>防 SQL 注入 / XSS / CSRF 拦截</b><small>参数化查询、输入输出转义与同源令牌校验已全局启用</small></div>${tag("强制开启", "ok")}</div>
              </div>
              <div class="row mt16" style="justify-content:flex-end;"><button class="btn primary" data-save-pol>${icon("check-line")}保存安全策略</button></div>
            </div>`;
            UI.on(box, "click", "[data-ps]", (e, b) => { POLICY[b.dataset.ps] = !POLICY[b.dataset.ps]; b.classList.toggle("on", POLICY[b.dataset.ps]); });
            UI.on(box, "click", "[data-save-pol]", () => {
              const v = readForm(box.querySelector("[data-pf]"), fs); if (!v) return;
              if (+v.logKeepDays < 180) { toast("等保二级要求审计日志留存不得少于 180 天", "warn"); return; }
              Object.assign(POLICY, { minLen: +v.minLen, complexity: v.complexity, expireDays: +v.expireDays, maxFail: +v.maxFail, lockMin: +v.lockMin, sessionMin: +v.sessionMin, logKeepDays: +v.logKeepDays });
              STORE.log("安全保密员(张*安)", "更新安全策略", `口令≥${POLICY.minLen}位 / 失败${POLICY.maxFail}次锁${POLICY.lockMin}分 / 会话${POLICY.sessionMin}分 / 留存${POLICY.logKeepDays}天`);
              toast("安全策略已生效，并已写入操作审计日志", "ok");
              PC.refreshActive();
            });
          }
        },
        {
          key: "djbh", label: "等保二级测评整改",
          render(box) {
            const ITEMS = [
              { id: "DJ01", phase: "防护体系建设", name: "智慧校园平台网络安全防护体系建设（边界隔离、WAF、访问控制）", owner: "信息中心 / 实施团队", status: "已完成", note: "完成安全域划分与边界策略上线" },
              { id: "DJ02", phase: "主机安全加固", name: "应用与数据库服务器 Linux 主机基线加固与最小权限配置", owner: "信息中心 / 实施团队", status: "已完成", note: "禁用 root 远程登录，SSH 密钥认证" },
              { id: "DJ03", phase: "数据安全保护", name: "师生敏感信息 SM4 加密存储、传输 TLS1.3 及定时异地备份", owner: "安全保密员", status: "已完成", note: "每日增量 + 每周全量加密容灾备份" },
              { id: "DJ04", phase: "监测与应急响应", name: "安全监测告警、日志审计留存 ≥180 天与应急响应预案演练", owner: "安全审计员 / 信息中心", status: "已完成", note: "已接入集中日志平台并通过演练" },
              { id: "DJ05", phase: "定级备案", name: "网络安全等级保护二级定级报告专家评审与公安机关备案", owner: "信息中心", status: "已完成", note: "定级 S2A2G2，备案证明已归档" },
              { id: "DJ06", phase: "安全管理制度", name: "完善网络安全管理制度、机房运维规范与三员分立岗位职责", owner: "党政办 / 信息中心", status: "已完成", note: "制度汇编 12 项已发文执行" },
              { id: "DJ07", phase: "初测漏洞整改", name: "系统、数据库、中间件、应用四层安全漏洞初测发现与闭环整改", owner: "实施团队 / 厂商", status: "已整改待复测", note: "初测 4 项中低危（中间件版本/数据库口令/CSP 头/会话超时）全部修复" },
              { id: "DJ08", phase: "等保二级复测", name: "第三方测评机构等保二级复测与正式测评报告出具", owner: "第三方等保测评机构", status: "待复测", note: "预约本月完成复测并出具合格报告" }
            ];
            const dt = table(box, {
              rowKey: "id", pageSize: 10, data: ITEMS, pager: false,
              toolbarLeft: `<span class="muted" style="font-size:12px;">对照需求书第 7 项全条款：防护体系、主机加固、数据保护、监测应急、定级备案、制度完善、四层漏洞整改与初复测</span>`,
              toolbar: `<button class="btn sm" data-dj-exp>${icon("download-2-line")}导出等保合规材料包</button>`,
              columns: [
                { title: "编号", width: 68, render: r => `<span class="num">${r.id}</span>` },
                { title: "建设条款", width: 120, render: r => tag(r.phase, "brand") },
                { title: "建设与整改内容", render: r => `<b>${esc(r.name)}</b>` },
                { title: "责任方", width: 145, render: r => esc(r.owner) },
                { title: "状态", width: 108, render: r => tag(r.status, r.status === "已完成" || r.status === "复测通过" ? "ok" : r.status === "已整改待复测" ? "accent" : "warn") },
                { title: "进展说明", render: r => `<span class="muted">${esc(r.note)}</span>` },
                { title: "操作", cls: "c-ops", render: r => r.status !== "已完成" && r.status !== "复测通过" ? ops([{ op: "ok", text: "标记通过" }]) : `<span class="muted">—</span>` }
              ],
              onOp: (op, r) => {
                r.status = "复测通过";
                STORE.log("安全保密员(张*安)", "确认等保二级复测项通过", `${r.id} ${r.phase}`);
                toast(`${r.id} ${r.phase} 已标记复测通过`, "ok");
                dt.reload();
              }
            });
            UI.on(box, "click", "[data-dj-exp]", () => {
              STORE.log("信息中心(陈*工)", "导出等保二级合规材料包", "定级备案 + 四层漏洞整改 + 制度汇编");
              toast("已导出《河源理工学校等保二级建设与整改材料包.zip》", "ok");
            });
          }
        },
        {
          key: "license", label: "128台软件正版化",
          render(box) {
            const LIC = [
              { id: "ZB01", dept: "党政办公室 / 行政科室", pcs: 26, suite: "WPS 政企正版办公套件 + 正版操作系统", active: 26, expire: "2029-12-31", status: "已激活" },
              { id: "ZB02", dept: "教务科 / 学生科 / 招就科", pcs: 24, suite: "WPS 政企正版办公套件 + 正版操作系统", active: 24, expire: "2029-12-31", status: "已激活" },
              { id: "ZB03", dept: "财务室 / 总务科 / 信息中心", pcs: 18, suite: "WPS 政企正版办公套件 + 正版操作系统", active: 18, expire: "2029-12-31", status: "已激活" },
              { id: "ZB04", dept: "智能制造 & 电子信息专业部办公室", pcs: 28, suite: "WPS 政企正版办公套件 + 正版操作系统", active: 28, expire: "2029-12-31", status: "已激活" },
              { id: "ZB05", dept: "交通旅游 / 商务管理 / 艺术教育专业部", pcs: 32, suite: "WPS 政企正版办公套件 + 正版操作系统", active: 32, expire: "2029-12-31", status: "已激活" }
            ];
            table(box, {
              rowKey: "id", pageSize: 10, data: LIC, pager: false,
              toolbarLeft: `<span class="muted" style="font-size:12px;">对照需求书第 5 项：全校 <b>128 台</b>办公电脑办公软件正版化授权台账（激活率 100%）</span>`,
              toolbar: `<button class="btn sm" data-lic-chk>${icon("shield-check-line")}核验 128 台激活</button><button class="btn sm primary" data-lic-exp>${icon("download-2-line")}导出正版化验收清册</button>`,
              columns: [
                { title: "批次", width: 70, render: r => `<span class="num">${r.id}</span>` },
                { title: "使用科室 / 专业部", render: r => `<b>${esc(r.dept)}</b>` },
                { title: "正版化软件内容", render: r => esc(r.suite) },
                { title: "分配台数", align: "right", render: r => `<span class="num">${r.pcs} 台</span>` },
                { title: "已激活", align: "right", render: r => `<span class="num" style="color:var(--ok)">${r.active} 台</span>` },
                { title: "授权有效期", render: r => `<span class="num muted">${r.expire}</span>` },
                { title: "核验状态", render: r => tag(r.status, "ok") }
              ]
            });
            UI.on(box, "click", "[data-lic-chk]", () => {
              STORE.log("信息中心(陈*工)", "核验 128 台办公软件正版激活", "128 / 128 台全部合规激活");
              toast("已在线核验全部 128 台办公电脑授权，100% 正版激活无异常", "ok");
            });
            UI.on(box, "click", "[data-lic-exp]", () => {
              STORE.log("信息中心(陈*工)", "导出软件正版化验收清册", "128 台办公电脑授权清单");
              toast("已导出《128台办公电脑软件正版化验收清册.xlsx》", "ok");
            });
          }
        }
      ]);

      UI.on(el, "click", "[data-doc]", () => App.go("security"));
      UI.on(el, "click", "[data-check]", () => {
        STORE.log("安全审计员(林*明)", "执行三员互斥自检", "检查 3 角色权限边界与账号唯一性", "成功");
        modal({
          title: "三员权限互斥合规自检报告", width: 560,
          body: `${desc([
            ["账号自然人独立性", tag("通过（无兼任）", "ok")],
            ["系统员 / 保密员权限交集", tag("0 项冲突", "ok")],
            ["审计日志写 / 删接口检查", tag("通过（仅追加）", "ok")],
            ["SM4 敏感字段密文抽检", tag("100% 达标", "ok")],
            ["口令锁定与会话超时", tag(`通过（${POLICY.maxFail}次/${POLICY.lockMin}分 · ${POLICY.sessionMin}分）`, "ok")]
          ])}`,
          footer: [{ text: "关闭", type: "primary" }]
        });
      });
    }
  });
})();
