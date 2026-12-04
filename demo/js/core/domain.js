/* =========================================================
   共享业务种子数据（小程序 / PC / 驾驶舱共用，保证跨端一致）
   各模块可在自己的文件里扩展，但这里的记录是“主线人物”的唯一来源。
   ========================================================= */
(function () {
  "use strict";
  const { PERSONS: P, makeRng, genName, maskName, CLASSES, STUDENTS, DEPTS, fmtDate, daysAgo, pad } = DATA;
  const rng = makeRng(4242);
  const dt = (n, h, m) => fmtDate(daysAgo(n, h, m), true);

  // ---------- 电子假条 ----------
  // parent: pending|confirmed|rejected ; teacher: pending|approved|rejected ; office: none|pending|approved ; gate: none|out|back|overdue
  const LEAVES = [
    { id: "QJ2026120401", no: P.student.no, name: P.student.name, cls: P.student.cls, dept: P.student.dept, type: "事假", reason: "家中有事，父亲到校接回", start: "2026-12-04 14:00", end: "2026-12-05 20:00", days: 1.5, parent: "confirmed", parentAt: dt(0, 10, 12), teacher: "approved", teacherAt: dt(0, 10, 40), office: "none", gate: "out", gateAt: dt(0, 14, 10), createdAt: dt(0, 9, 58) },
    { id: "QJ2026120402", no: "2024010322", name: "陈*豪", cls: P.student.cls, dept: P.student.dept, type: "周末留宿", reason: "周末参加数控技能竞赛集训", start: "2026-12-05 18:00", end: "2026-12-07 18:00", days: 2, parent: "confirmed", parentAt: dt(0, 11, 5), teacher: "pending", office: "none", gate: "none", createdAt: dt(0, 10, 50) },
    { id: "QJ2026120403", no: "2024010307", name: "刘*涵", cls: P.student.cls, dept: P.student.dept, type: "病假", reason: "发烧 38.5℃，需到市人民医院就诊", start: "2026-12-04 08:00", end: "2026-12-04 17:00", days: 0.5, parent: "confirmed", parentAt: dt(0, 7, 31), teacher: "approved", teacherAt: dt(0, 7, 40), office: "none", gate: "back", gateAt: dt(0, 15, 22), createdAt: dt(0, 7, 25) },
    { id: "QJ2026120404", no: "2025020118", name: "黄*婷", cls: "25幼保1班", dept: "艺术教育专业部", type: "事假", reason: "参加姐姐婚礼", start: "2026-12-05 12:00", end: "2026-12-09 20:00", days: 4, parent: "confirmed", parentAt: dt(0, 9, 2), teacher: "approved", teacherAt: dt(0, 9, 30), office: "pending", gate: "none", createdAt: dt(0, 8, 46) },
    { id: "QJ2026120405", no: "2025030226", name: "钟*乐", cls: "25新能源1班", dept: "交通旅游专业部", type: "事假", reason: "回家取冬季衣物", start: "2026-12-04 17:30", end: "2026-12-04 21:30", days: 0.5, parent: "pending", teacher: "pending", office: "none", gate: "none", createdAt: dt(0, 15, 48) }
  ];
  const LTYPES = ["事假", "病假", "公假", "周末留宿"];
  const LREASON = { "事假": ["家中有事需回家", "陪同家人就医", "办理身份证", "亲属婚礼"], "病假": ["感冒发烧就医", "肠胃不适就医", "牙科复诊"], "公假": ["市技能竞赛集训", "参加团市委志愿服务", "省赛选拔"], "周末留宿": ["竞赛集训留校", "家远周末留校", "参加社团活动"] };
  for (let i = 0; i < 40; i++) {
    const c = rng.pick(CLASSES); const type = rng.weighted([["事假", 45], ["病假", 30], ["公假", 10], ["周末留宿", 15]]);
    const d = rng.int(1, 20); const days = type === "周末留宿" ? 2 : rng.pick([0.5, 0.5, 1, 1, 2, 3]);
    const done = d > 1;
    LEAVES.push({
      id: "QJ202611" + String(30 - Math.min(29, d)).padStart(2, "0") + String(i).padStart(2, "0"), no: "20" + c.name.slice(0, 2) + String(rng.int(10000, 99999)),
      name: maskName(genName(rng)), cls: c.name, dept: c.dept, type, reason: rng.pick(LREASON[type]),
      start: fmtDate(daysAgo(d, 8)) + " 08:00", end: fmtDate(daysAgo(d - Math.ceil(days), 18)) + " 18:00", days,
      parent: done ? rng.weighted([["confirmed", 96], ["rejected", 4]]) : "confirmed", parentAt: dt(d + 1, 9, rng.int(0, 59)),
      teacher: done ? rng.weighted([["approved", 94], ["rejected", 6]]) : "pending", teacherAt: dt(d + 1, 10, rng.int(0, 59)),
      office: days > 3 ? "approved" : "none", gate: done ? rng.weighted([["back", 92], ["overdue", 3], ["none", 5]]) : "none", createdAt: dt(d + 1, 8, rng.int(0, 59))
    });
  }

  // ---------- 预警中心 ----------
  // level: high|mid|low ; status: todo|doing|closed
  const ALERTS = [
    { id: "YJ20261204001", level: "high", type: "未归寝", title: "5栋403 陈*明 22:30 无假条未归寝", target: P.alertStudent.name, targetNo: P.alertStudent.no, cls: P.alertStudent.cls, dept: P.alertStudent.dept, source: "智威宿舍门禁", time: dt(1, 22, 30), status: "todo", owner: "" },
    { id: "YJ20261204002", level: "high", type: "实习风险", title: "实习周记命中“欠薪 / 超时加班”风险", target: "张*峰", targetNo: "2024030105", cls: "24汽修1班", dept: "交通旅游专业部", source: "AI 周记初审", time: dt(0, 16, 4), status: "todo", owner: "" },
    { id: "YJ20261204003", level: "high", type: "心理关注", title: "心理普测量表得分超阈值（重点关注）", target: "吴*琪", targetNo: "2025040216", cls: "25电商2班", dept: "商务管理专业部", source: "心理普测", time: dt(0, 11, 20), status: "doing", owner: "心理中心 · 何*" },
    { id: "YJ20261204004", level: "mid", type: "报修超时", title: "实训中心 E204 工业机器人示教器故障，临近 3 小时时限", target: "E204 工业机器人实训室", source: "报修系统", time: dt(0, 15, 40), status: "todo", owner: "" },
    { id: "YJ20261204005", level: "mid", type: "考勤异常", title: "25幼保1班 本周累计迟到 6 人次", target: "25幼保1班", cls: "25幼保1班", dept: "艺术教育专业部", source: "智威闸机考勤", time: dt(0, 8, 16), status: "doing", owner: "班主任 · 罗*" },
    { id: "YJ20261204006", level: "mid", type: "安全隐患", title: "随手拍：尚技楼 3 楼消防通道堆放纸箱", target: "尚技楼 3F", source: "安全隐患随手拍", time: dt(0, 10, 2), status: "doing", owner: "总务科 · 张师傅" },
    { id: "YJ20261204007", level: "mid", type: "实习风险", title: "实习周记与上周内容高度雷同（92%）", target: "李*文", targetNo: "2024020311", cls: "24网络1班", dept: "电子信息专业部", source: "AI 周记初审", time: dt(0, 9, 12), status: "todo", owner: "" },
    { id: "YJ20261204008", level: "low", type: "假条逾期", title: "假条 QJ20261127 已到期 2 小时未销假", target: "邱*东", cls: "25物流1班", dept: "商务管理专业部", source: "电子假条", time: dt(1, 20, 0), status: "closed", owner: "班主任 · 温*", closedAt: dt(1, 20, 40), result: "学生已返校，因交通延误，补登销假" }
  ];

  // ---------- 德育量化规则（可配置） ----------
  const MORAL_RULES = [
    { id: "R01", cat: "纪律", name: "迟到", points: -1, unit: "次", scope: "个人+班级", enabled: true },
    { id: "R02", cat: "纪律", name: "旷课", points: -3, unit: "节", scope: "个人+班级", enabled: true },
    { id: "R03", cat: "纪律", name: "无假条夜不归宿", points: -10, unit: "次", scope: "个人+班级", enabled: true },
    { id: "R04", cat: "纪律", name: "课堂使用手机", points: -2, unit: "次", scope: "个人", enabled: true },
    { id: "R05", cat: "宿舍", name: "内务不整洁", points: -1, unit: "次", scope: "个人+宿舍", enabled: true },
    { id: "R06", cat: "宿舍", name: "使用违规电器", points: -5, unit: "次", scope: "个人+宿舍+班级", enabled: true },
    { id: "R07", cat: "宿舍", name: "熄灯后喧哗", points: -2, unit: "次", scope: "个人+宿舍", enabled: true },
    { id: "R08", cat: "仪容", name: "未按规定穿校服 / 实训服", points: -1, unit: "次", scope: "个人+班级", enabled: true },
    { id: "R09", cat: "安全", name: "实训违规操作", points: -5, unit: "次", scope: "个人+班级", enabled: true },
    { id: "R10", cat: "奖励", name: "好人好事", points: 2, unit: "次", scope: "个人+班级", enabled: true },
    { id: "R11", cat: "奖励", name: "市级技能竞赛获奖", points: 10, unit: "项", scope: "个人+班级", enabled: true },
    { id: "R12", cat: "奖励", name: "志愿服务", points: 1, unit: "小时", scope: "个人", enabled: true },
    { id: "R13", cat: "奖励", name: "取得 1+X 证书", points: 5, unit: "项", scope: "个人", enabled: true },
    { id: "R14", cat: "卫生", name: "教室卫生不合格", points: -2, unit: "次", scope: "班级", enabled: true }
  ];
  const MORAL_RECORDS = [];
  for (let i = 0; i < 60; i++) {
    const c = rng.pick(CLASSES); const r = rng.weighted(MORAL_RULES.map(x => [x, x.points < 0 ? 8 : 3]));
    MORAL_RECORDS.push({ id: "DY" + (202612000 + i), no: "20" + c.name.slice(0, 2) + String(rng.int(10000, 99999)), name: maskName(genName(rng)), cls: c.name, dept: c.dept, ruleId: r.id, cat: r.cat, item: r.name, points: r.points, by: rng.pick(["值周教师", "宿管员", "班主任", "学生科"]), time: dt(rng.int(0, 13), rng.int(7, 22), rng.int(0, 59)), evidence: rng.chance(0.6) });
  }
  MORAL_RECORDS.sort((a, b) => b.time.localeCompare(a.time));

  // ---------- 实习企业 & AI 风险 ----------
  const COMPANIES = [
    ["河源高新区精密智造有限公司", "智能制造", "河源高新区", 46], ["龙记汽车销售服务（河源）有限公司", "汽车服务", "源城区", 38], ["广东中兴新支点电子有限公司", "电子信息", "河源高新区", 52],
    ["河源市华达集团有限公司", "电子制造", "河源高新区", 64], ["河源富马硬质合金有限公司", "机械制造", "东源县", 22], ["河源巴伐利亚庄园酒店", "酒店旅游", "东源县", 31],
    ["河源万绿湖旅游有限公司", "酒店旅游", "东源县", 18], ["京东物流河源分拣中心", "现代物流", "源城区", 40], ["河源市客天下美食城", "餐饮服务", "源城区", 24],
    ["深圳比亚迪汽车工业有限公司", "新能源汽车", "深圳坪山", 86], ["东莞立讯精密工业有限公司", "电子制造", "东莞", 120], ["惠州TCL王牌电器有限公司", "电子制造", "惠州", 74],
    ["河源市第一幼儿园", "学前教育", "源城区", 16], ["河源市人民医院康养中心", "健康养老", "源城区", 12], ["广州唯品会电子商务有限公司", "电子商务", "广州", 28]
  ].map(([name, ind, area, n], i) => ({ id: "QY" + String(i + 1).padStart(3, "0"), name, industry: ind, area, interns: n, rating: ["A", "A", "B", "A", "B"][i % 5], agreement: n, risk: i === 1 ? 1 : i === 10 ? 2 : 0, contact: maskName(genName(rng)), phone: DATA.maskPhone(rng) }));
  const RISKS = [
    { id: "FX001", level: "high", no: "2024030105", name: "张*峰", cls: "24汽修1班", dept: "交通旅游专业部", company: "龙记汽车销售服务（河源）有限公司", week: "第 14 周", hits: ["连续加班到凌晨", "工资还没发"], text: "这周店里做活动，连续加班到凌晨一点多，周六周日也没休息。上个月的工资还没发，师傅说要等月底一起结，有点撑不住了。", suggestion: "核实加班时长与薪资发放情况，联系企业人事；必要时启动实习单位约谈。", status: "todo", owner: "", time: dt(0, 16, 4) },
    { id: "FX002", level: "high", no: "2024020119", name: "赖*欣", cls: "24电子1班", dept: "电子信息专业部", company: "东莞立讯精密工业有限公司", week: "第 14 周", hits: ["不想干了", "每天都很难受"], text: "流水线一站就是十二个小时，每天都很难受，不想干了，也不知道跟谁说。", suggestion: "指导老师 24 小时内电话家访，关注情绪状态；评估是否需要心理中心介入。", status: "todo", owner: "", time: dt(0, 14, 36) },
    { id: "FX003", level: "high", no: "2024020127", name: "古*杰", cls: "24电子1班", dept: "电子信息专业部", company: "东莞立讯精密工业有限公司", week: "第 13 周", hits: ["没有发防护手套"], text: "这周调到焊接岗位，车间没有发防护手套，手被烫了一下，已经好了。", suggestion: "要求企业整改劳动防护，核实岗位与协议约定是否一致。", status: "doing", owner: "指导老师 · 邓*", time: dt(2, 19, 10) },
    { id: "FX004", level: "mid", no: "2024020311", name: "李*文", cls: "24网络1班", dept: "电子信息专业部", company: "广东中兴新支点电子有限公司", week: "第 14 周", hits: ["与第 13 周内容雷同 92%"], text: "本周继续学习服务器装机与系统部署，师傅讲解了 RAID 配置，完成了 3 台服务器的上架。", suggestion: "提醒学生如实记录，指导老师抽查打卡记录。", status: "todo", owner: "", time: dt(0, 9, 12) },
    { id: "FX005", level: "mid", no: "2024050208", name: "罗*宁", cls: "24酒店1班", dept: "交通旅游专业部", company: "河源巴伐利亚庄园酒店", week: "第 14 周", hits: ["连续三晚夜班"], text: "这周排了连续三晚夜班，白天睡不好，不过同事都很照顾。", suggestion: "与酒店确认排班是否符合实习规定（不安排夜班）。", status: "todo", owner: "", time: dt(1, 21, 30) },
    { id: "FX006", level: "low", no: P.student.no, name: P.student.name, cls: P.student.cls, dept: P.student.dept, company: P.mentor.company, week: "第 14 周", hits: [], text: "本周在数控车间跟岗学习五轴加工中心操作，企业师傅指导完成了 3 组零件质检，安全规范执行良好。", suggestion: "AI 评分 94 · 优秀，无需处置。", status: "closed", owner: "系统自动", time: dt(1, 20, 2), score: 94 }
  ];

  // ---------- 实训室（部分） ----------
  const LABS = [
    ["G303", "新能源汽车实训室", "交通旅游专业部", "尚技楼", 40], ["G103", "汽车维修实训室", "交通旅游专业部", "尚技楼", 36], ["E204", "工业机器人实训室", "智能制造专业部", "实训中心", 24],
    ["E101", "数控车削实训室", "智能制造专业部", "实训中心", 30], ["E102", "五轴加工中心实训室", "智能制造专业部", "实训中心", 16], ["T301", "物联网综合实训室", "电子信息专业部", "实训楼", 40],
    ["T305", "无人机装调实训室", "电子信息专业部", "实训楼", 32], ["F302", "电子装配实训室", "电子信息专业部", "实训楼", 48], ["C201", "中餐烹饪实训室", "交通旅游专业部", "崇德楼", 30],
    ["C105", "直播电商实训室", "商务管理专业部", "崇德楼", 36], ["A402", "幼儿保育实训室", "艺术教育专业部", "明德楼", 40], ["A306", "服装工艺实训室", "艺术教育专业部", "明德楼", 32]
  ].map(([code, name, dept, bld, seats], i) => ({ id: "LAB" + code, code, name, dept, building: bld, seats, util: 55 + ((i * 37) % 40), admin: maskName(genName(rng)), risk: ["高", "高", "高", "高", "高", "中", "中", "中", "高", "低", "中", "中"][i] }));

  // ---------- 报修工单（近期） ----------
  const REPAIR_CATS = ["空调维护", "网络及教师办公IT设备", "实训中心设备维护", "电类", "水具类", "桌椅类", "门窗类", "多媒体设备", "宿舍设施", "消防设施", "其他"];
  const REPAIRS = [];
  const PLACES = ["尚技楼 G303", "实训中心 E204", "崇德楼 305", "学生宿舍 5栋 402", "学生宿舍 3栋 208", "明德楼 A402", "行政楼 201", "图书馆 2F", "实训楼 T301", "二楼食堂"];
  for (let i = 0; i < 36; i++) {
    const st = i < 4 ? "待派单" : i < 12 ? "维修中" : i < 15 ? "待评价" : "已完成";
    REPAIRS.push({ id: "BX" + (2026120400 - i * 3), place: rng.pick(PLACES), cat: rng.pick(REPAIR_CATS), desc: rng.pick(["空调不制冷", "网口无信号", "示教器无法开机", "灯管闪烁", "水龙头漏水", "椅子腿松动", "投影仪无信号", "门锁损坏", "床板断裂"]), reporter: maskName(genName(rng)), worker: st === "待派单" ? "" : maskName(genName(rng)), status: st, time: dt(Math.floor(i / 6), rng.int(8, 20), rng.int(0, 59)), overtime: i === 2 || i === 6, score: st === "已完成" ? rng.weighted([[5, 80], [4, 15], [3, 5]]) : null });
  }

  // ---------- 通知公告 ----------
  const NOTICES = [
    { id: "N01", title: "关于 2026 年元旦放假及安全教育的通知", from: "学生科", time: "2026-12-04 09:00", top: true },
    { id: "N02", title: "第 15 周实训室预约开放，请各班按时段预约", from: "实训中心", time: "2026-12-03 16:20" },
    { id: "N03", title: "2026 年秋季学期心理健康普测安排", from: "心理健康教育中心", time: "2026-12-02 10:00" },
    { id: "N04", title: "关于开展“安全隐患随手拍”专项活动的通知", from: "总务科", time: "2026-12-01 08:30" },
    { id: "N05", title: "2027 届顶岗实习双选会企业名单公示", from: "招生与就业指导科", time: "2026-11-29 15:00" }
  ];

  // ---------- 校企闭环共享数据：岗位 / 投递 / 三方协议 / 退岗重派 / 成绩回写 ----------
  const JOBS = [
    { id: "GW202601", company: P.mentor.company, title: "五轴数控加工技术员（顶岗）", dept: "智能制造专业部", major: "数控技术应用", count: 8, applied: 5, hired: 2, pay: "3,400–4,200 元/月", place: "河源高新区兴业大道 88 号", desc: "参与五轴加工中心零件装夹、程序校验与首件质检；8 小时白班，包食宿并购买实习责任险。", status: "已上架", deptCheck: "已通过（智能制造专业部）", officeCheck: "已备案上架", createdAt: "2026-11-26" },
    { id: "GW202602", company: P.mentor.company, title: "工业机器人调试助理", dept: "智能制造专业部", major: "工业机器人技术应用", count: 6, applied: 3, hired: 1, pay: "3,600–4,500 元/月", place: "河源高新区 2 号厂房", desc: "协助产线工程师完成工业机器人示教编程与日常巡检，转正优先留用。", status: "已上架", deptCheck: "已通过（智能制造专业部）", officeCheck: "已备案上架", createdAt: "2026-11-28" },
    { id: "GW202603", company: "广东中兴新支点电子有限公司", title: "网络运维与装调实习生", dept: "电子信息专业部", major: "计算机网络技术", count: 10, applied: 6, hired: 3, pay: "3,200–4,000 元/月", place: "河源高新区电子产业园", desc: "负责机房巡检、服务器上架与基础网络配置，提供带薪岗前培训。", status: "已上架", deptCheck: "已通过（电子信息专业部）", officeCheck: "已备案上架", createdAt: "2026-11-25" },
    { id: "GW202604", company: "深圳比亚迪汽车工业有限公司", title: "新能源汽车三电检测技术员", dept: "交通旅游专业部", major: "新能源汽车运用与维修", count: 20, applied: 14, hired: 8, pay: "4,500–5,500 元/月", place: "深圳坪山基地", desc: "负责电池包下线检测与高压安全核验，须持有低压电工或 1+X 新能源证书。", status: "已上架", deptCheck: "已通过（交通旅游专业部）", officeCheck: "已备案上架", createdAt: "2026-11-22" },
    { id: "GW202605", company: P.mentor.company, title: "CNC 编程工艺助理（2027春招）", dept: "智能制造专业部", major: "数控技术应用", count: 4, applied: 0, hired: 0, pay: "3,500 元/月", place: "河源高新区 2 号厂房", desc: "协助工艺师编写 CAM 刀路与零件三维仿真，提供食宿。", status: "待系部初审", deptCheck: "待审", officeCheck: "待审", createdAt: "2026-12-04" },
    { id: "GW202606", company: "京东物流河源分拣中心", title: "智慧仓储运营专员", dept: "商务管理专业部", major: "物流服务与管理", count: 12, applied: 0, hired: 0, pay: "3,300 元/月", place: "河源源城区物流园", desc: "负责 WMS 仓配调度与分拣异常处理，白班双休。", status: "待招就科终审", deptCheck: "已通过（商务管理专业部）", officeCheck: "待审", createdAt: "2026-12-03" }
  ];

  const APPLICATIONS = [
    { id: "TD20261201", jobId: "GW202601", jobTitle: "五轴数控加工技术员（顶岗）", company: P.mentor.company, no: "2024010322", name: "陈*豪", cls: "24数控1班", dept: "智能制造专业部", certs: "数控车铣加工（中级）· 校技能节二等奖", moral: 94, gpa: 86.5, status: "已投递", appliedAt: "2026-12-04 10:20", note: "熟悉法兰克系统，已通过实训安全准入。" },
    { id: "TD20261202", jobId: "GW202602", jobTitle: "工业机器人调试助理", company: P.mentor.company, no: "2024010412", name: "曾*杰", cls: "24机器人1班", dept: "智能制造专业部", certs: "工业机器人操作与运维（初级）", moral: 92, gpa: 84.0, status: "面试邀请", interviewTime: "2026-12-06 14:30 · 企业微信视频面", appliedAt: "2026-12-03 15:10", note: "期望在河源高新区就业。" },
    { id: "TD20261203", jobId: "GW202601", jobTitle: "五轴数控加工技术员（顶岗）", company: P.mentor.company, no: "2024010307", name: "刘*涵", cls: "24数控1班", dept: "智能制造专业部", certs: "数控车铣加工（中级）", moral: 95, gpa: 88.2, status: "已录用", offerNote: "月薪 3,800 元 + 食宿，报到日 2026-12-15", appliedAt: "2026-12-01 09:40", note: "专业对口，实训表现优秀。" },
    { id: "TD20261204", jobId: "GW202604", jobTitle: "新能源汽车三电检测技术员", company: "深圳比亚迪汽车工业有限公司", no: "2024030205", name: "钟*强", cls: "24新能源1班", dept: "交通旅游专业部", certs: "新能源汽车检测与维修（中级）", moral: 90, gpa: 82.5, status: "学生已确认", offerNote: "已转生成三方协议", appliedAt: "2026-11-28 16:05", note: "" }
  ];

  // 四方签章闭环：学生确认 → 家长监护人签字 → 企业盖章 + 上传责任险 → 招就科备案生效
  const AGREEMENTS = [
    { id: "XY20261201", no: P.student.no, name: P.student.name, cls: P.student.cls, dept: P.student.dept, company: P.mentor.company, jobTitle: "五轴数控加工技术员（顶岗）", mentor: P.mentor.name, start: "2026-09-01", end: "2027-06-30", studentSigned: true, parentSigned: false, companySigned: false, schoolFiled: false, insurance: "", status: "待家长确认", createdAt: "2026-12-04 09:30" },
    { id: "XY20261202", no: "2024010307", name: "刘*涵", cls: "24数控1班", dept: "智能制造专业部", company: P.mentor.company, jobTitle: "五轴数控加工技术员（顶岗）", mentor: P.mentor.name, start: "2026-12-15", end: "2027-06-30", studentSigned: true, parentSigned: true, companySigned: false, schoolFiled: false, insurance: "", status: "待企业盖章", createdAt: "2026-12-03 16:20" },
    { id: "XY20261203", no: "2024010331", name: "吴*文", cls: "24数控1班", dept: "智能制造专业部", company: P.mentor.company, jobTitle: "数控车削操作员", mentor: P.mentor.name, start: "2026-09-01", end: "2027-06-30", studentSigned: true, parentSigned: true, companySigned: true, schoolFiled: false, insurance: "人保实习责任险_2026_0331.pdf", status: "待招就科备案", createdAt: "2026-12-02 11:00" },
    { id: "XY20261198", no: "2024010406", name: "黄*斌", cls: "24机器人1班", dept: "智能制造专业部", company: P.mentor.company, jobTitle: "工业机器人调试助理", mentor: P.mentor.name, start: "2026-09-01", end: "2027-06-30", studentSigned: true, parentSigned: true, companySigned: true, schoolFiled: true, insurance: "人保实习责任险_2026_0406.pdf", status: "已生效", createdAt: "2026-09-05 14:15" },
    { id: "XY20261195", no: "2024030105", name: "张*峰", cls: "24汽修1班", dept: "交通旅游专业部", company: "龙记汽车销售服务（河源）有限公司", jobTitle: "机电维修实习生", mentor: "振组长", start: "2026-09-01", end: "2027-06-30", studentSigned: true, parentSigned: true, companySigned: true, schoolFiled: true, insurance: "平安实习责任险_2026_0105.pdf", status: "已生效", createdAt: "2026-09-03 10:00" }
  ];

  const REASSIGN_REQS = [
    { id: "TG20261201", no: "2024030105", name: "张*峰", cls: "24汽修1班", dept: "交通旅游专业部", company: "龙记汽车销售服务（河源）有限公司", reason: "AI 周记风控核实存在超时加班与薪资延迟，拟解除原协议并转派新岗位", from: "招就科风控联动", status: "待处理", time: "2026-12-04 16:15" }
  ];

  const INTERN_SCORES = []; // 实习考评一键回写教务成绩库

  // ---------- 上课地点 / 教室场地共享目录（按「公用教学场地」与「班级固定课室」分治管理） ----------
  // usageMode: "shared"(公用教学场地：全校/专业部共用) | "homeroom"(班级固定课室：1对1绑定行政班)
  const CLASSROOM_FACILITIES = ["智慧黑板", "投影仪", "空调", "扩音设备", "录播终端", "学生电脑", "实验操作台", "千兆网络"];
  const SHARED_ROOMS = [
    { id: "GY01", code: "CD-101", name: "崇德楼 阶梯教室 101", building: "崇德楼", floor: "1F", type: "阶梯教室", usageMode: "shared", openScope: "全校共用", dept: "全校公共", boundClass: "", allowBorrow: true, maxParallel: 1, capacity: 160, facilities: ["智慧黑板", "投影仪", "空调", "扩音设备", "录播终端"], manager: "教务科 · 吴*平", status: "可用", note: "支持合班公开课与思政大课" },
    { id: "GY02", code: "CD-305", name: "崇德楼 305 智慧录播室", building: "崇德楼", floor: "3F", type: "智慧教室", usageMode: "shared", openScope: "全校共用", dept: "全校公共", boundClass: "", allowBorrow: true, maxParallel: 1, capacity: 54, facilities: ["智慧黑板", "投影仪", "空调", "扩音设备", "录播终端"], manager: "教务科 · 钟*", status: "可用", note: "配备交互一体机与常态化公开课录播" },
    { id: "GY03", code: "CD-502", name: "崇德楼 502 公用教室", building: "崇德楼", floor: "5F", type: "多媒体教室", usageMode: "shared", openScope: "全校共用", dept: "全校公共", boundClass: "", allowBorrow: true, maxParallel: 1, capacity: 52, facilities: ["投影仪", "空调"], manager: "总务科 · 张师傅", status: "维护中", note: "投影灯泡更换与幕布检修中，暂不安排排课" },
    { id: "GY04", code: "CD-C105", name: "崇德楼 C105", building: "崇德楼", floor: "1F", type: "专业技能教室", usageMode: "shared", openScope: "商务管理专业部", dept: "商务管理专业部", boundClass: "", allowBorrow: true, maxParallel: 1, capacity: 45, facilities: ["智慧黑板", "空调", "学生电脑", "千兆网络"], manager: "罗*芬", status: "可用", note: "电商运营与直播模拟专用场地" },
    { id: "GY05", code: "CD-C201", name: "崇德楼 C201", building: "崇德楼", floor: "2F", type: "专业技能教室", usageMode: "shared", openScope: "交通旅游专业部", dept: "交通旅游专业部", boundClass: "", allowBorrow: true, maxParallel: 1, capacity: 40, facilities: ["投影仪", "空调", "实验操作台"], manager: "邓*勇", status: "可用", note: "烹饪与食品工艺专业技能场地" },
    { id: "GY06", code: "MD-A306", name: "明德楼 A306", building: "明德楼", floor: "3F", type: "专业技能教室", usageMode: "shared", openScope: "艺术教育专业部", dept: "艺术教育专业部", boundClass: "", allowBorrow: true, maxParallel: 1, capacity: 40, facilities: ["智慧黑板", "空调", "实验操作台"], manager: "艺术教育专业部", status: "可用", note: "服装制图与工艺技能场地" },
    { id: "GY07", code: "MD-A402", name: "明德楼 A402", building: "明德楼", floor: "4F", type: "专业技能教室", usageMode: "shared", openScope: "艺术教育专业部", dept: "艺术教育专业部", boundClass: "", allowBorrow: true, maxParallel: 1, capacity: 48, facilities: ["智慧黑板", "投影仪", "空调", "扩音设备"], manager: "艺术教育专业部", status: "可用", note: "幼儿保育与音乐视唱专用教室" },
    { id: "GY08", code: "SJ-E101", name: "数控实训室 E101", building: "尚技楼", floor: "1F", type: "专业技能教室", usageMode: "shared", openScope: "智能制造专业部", dept: "智能制造专业部", boundClass: "", allowBorrow: true, maxParallel: 1, capacity: 45, facilities: ["投影仪", "扩音设备", "实验操作台"], manager: "钟*明", status: "可用", note: "数控车削编程与加工工位 45 个" },
    { id: "GY09", code: "SJ-E204", name: "尚技楼 E204", building: "尚技楼", floor: "2F", type: "专业技能教室", usageMode: "shared", openScope: "智能制造专业部", dept: "智能制造专业部", boundClass: "", allowBorrow: true, maxParallel: 1, capacity: 36, facilities: ["智慧黑板", "空调", "实验操作台", "学生电脑"], manager: "罗*辉", status: "可用", note: "工业机器人与机电一体化技能场地" },
    { id: "GY10", code: "SJ-G103", name: "尚技楼 G103", building: "尚技楼", floor: "1F", type: "专业技能教室", usageMode: "shared", openScope: "交通旅游专业部", dept: "交通旅游专业部", boundClass: "", allowBorrow: true, maxParallel: 1, capacity: 42, facilities: ["投影仪", "扩音设备", "实验操作台"], manager: "邓*勇", status: "可用", note: "汽车发动机与底盘检修教学区" },
    { id: "GY11", code: "SJ-G303", name: "尚技楼 G303", building: "尚技楼", floor: "3F", type: "专业技能教室", usageMode: "shared", openScope: "交通旅游专业部", dept: "交通旅游专业部", boundClass: "", allowBorrow: true, maxParallel: 1, capacity: 44, facilities: ["智慧黑板", "空调", "实验操作台"], manager: "邓*勇", status: "可用", note: "新能源汽车三电教学工坊" },
    { id: "GY12", code: "XX-T301", name: "信息楼 T301 机房", building: "信息楼", floor: "3F", type: "专业机房", usageMode: "shared", openScope: "电子信息专业部", dept: "电子信息专业部", boundClass: "", allowBorrow: true, maxParallel: 1, capacity: 56, facilities: ["智慧黑板", "空调", "学生电脑", "千兆网络"], manager: "温*", status: "可用", note: "配备 56 台教学机与网络实验机柜" },
    { id: "GY13", code: "XX-T305", name: "信息楼 T305 机房", building: "信息楼", floor: "3F", type: "专业机房", usageMode: "shared", openScope: "电子信息专业部", dept: "电子信息专业部", boundClass: "", allowBorrow: true, maxParallel: 1, capacity: 52, facilities: ["智慧黑板", "空调", "学生电脑", "千兆网络"], manager: "温*", status: "可用", note: "物联网与单片机仿真教学机房" },
    { id: "GY14", code: "XX-402", name: "信息楼 402 CAD 机房", building: "信息楼", floor: "4F", type: "专业机房", usageMode: "shared", openScope: "智能制造专业部", dept: "智能制造专业部", boundClass: "", allowBorrow: true, maxParallel: 1, capacity: 54, facilities: ["投影仪", "空调", "学生电脑", "千兆网络"], manager: "罗*辉", status: "可用", note: "预装 CAD/CAM 与数控仿真软件" },
    { id: "GY15", code: "TY-01", name: "标准田径运动场", building: "运动场馆", floor: "室外", type: "体育场馆", usageMode: "shared", openScope: "全校共用", dept: "全校公共", boundClass: "", allowBorrow: true, maxParallel: 4, capacity: 200, facilities: ["扩音设备"], manager: "曾*强", status: "可用", note: "400 米标准塑胶跑道，可同时容纳 4 个班体育课" },
    { id: "GY16", code: "TY-02", name: "室内篮球馆", building: "运动场馆", floor: "1F", type: "体育场馆", usageMode: "shared", openScope: "全校共用", dept: "全校公共", boundClass: "", allowBorrow: true, maxParallel: 2, capacity: 120, facilities: ["扩音设备"], manager: "曾*强", status: "可用", note: "雨天体育课及室内拓展场馆，最多并行 2 班" }
  ];

  // 自动生成全校 120 间「班级固定课室」（与 DATA.CLASSES 1 对 1 绑定 + 预留 4 间空闲未分配课室）
  const HOMEROOMS = (() => {
    const out = [];
    const cdUsed = new Set(["101", "305", "502"]);
    const mdUsed = new Set([]);
    let cdFloor = 2, cdNo = 1, mdFloor = 1, mdNo = 1;
    const nextRoomNo = bld => {
      if (bld === "崇德楼") {
        while (true) {
          const code = `${cdFloor}${String(cdNo).padStart(2, "0")}`;
          cdNo++;
          if (cdNo > 20) { cdNo = 1; cdFloor++; }
          if (!cdUsed.has(code)) { cdUsed.add(code); return { floor: `${code[0]}F`, num: code }; }
        }
      }
      while (true) {
        const code = `${mdFloor}${String(mdNo).padStart(2, "0")}`;
        mdNo++;
        if (mdNo > 18) { mdNo = 1; mdFloor++; }
        if (!mdUsed.has(code)) { mdUsed.add(code); return { floor: `${code[0]}F`, num: code }; }
      }
    };
    const pinnedRoom = { "24数控1班": ["崇德楼", "204"], "25数控1班": ["崇德楼", "205"], "25电商1班": ["明德楼", "203"], "24汽修1班": ["崇德楼", "301"], "25幼保1班": ["明德楼", "302"] };
    Object.values(pinnedRoom).forEach(([b, n]) => (b === "崇德楼" ? cdUsed : mdUsed).add(n));
    CLASSES.forEach((c, idx) => {
      const pin = pinnedRoom[c.name];
      const bld = pin ? pin[0] : (["商务管理专业部", "艺术教育专业部"].includes(c.dept) ? "明德楼" : "崇德楼");
      const slot = pin ? { floor: `${pin[1][0]}F`, num: pin[1] } : nextRoomNo(bld);
      const name = `${bld} ${slot.num}`;
      const code = `${bld === "崇德楼" ? "CD" : "MD"}-${slot.num}`;
      c.homeroom = name;
      out.push({
        id: "KS" + String(idx + 1).padStart(3, "0"),
        code, name, building: bld, floor: slot.floor, type: "班级固定课室",
        usageMode: "homeroom", openScope: `${c.name}专属`, dept: c.dept,
        boundClass: c.name, allowBorrow: pin ? true : (idx % 7 !== 3), maxParallel: 1,
        capacity: Math.max(48, (c.size || 45) + 4),
        facilities: ["智慧黑板", "投影仪", "空调", "扩音设备"],
        manager: c.headTeacher || "班主任", status: "可用",
        note: `${c.name}（${c.dept}）固定行政班课室`
      });
    });
    // 预留 4 间空闲未分配固定课室（用于新建班级或学年换绑演示）
    [["崇德楼", "5F", "516"], ["崇德楼", "5F", "517"], ["明德楼", "5F", "515"], ["明德楼", "5F", "516"]].forEach(([bld, fl, num], k) => {
      out.push({
        id: "KS" + String(CLASSES.length + k + 1).padStart(3, "0"),
        code: `${bld === "崇德楼" ? "CD" : "MD"}-${num}`, name: `${bld} ${num}`,
        building: bld, floor: fl, type: "班级固定课室",
        usageMode: "homeroom", openScope: "空闲待分配", dept: "全校公共",
        boundClass: "", allowBorrow: true, maxParallel: 1, capacity: 52,
        facilities: ["智慧黑板", "投影仪", "空调"], manager: "教务科 · 钟*",
        status: "可用", note: "机动备用班级课室（可供新建班级绑定或临时借用）"
      });
    });
    return out;
  })();

  const CLASSROOMS = [...SHARED_ROOMS, ...HOMEROOMS];

  // 上课地点与班级双向绑定 + 前端智能收敛选单 API
  const ROOMS = {
    all: () => CLASSROOMS,
    shared: () => CLASSROOMS.filter(r => r.usageMode === "shared"),
    homerooms: () => CLASSROOMS.filter(r => r.usageMode === "homeroom"),
    ofClass(clsName) {
      if (!clsName) return null;
      return CLASSROOMS.find(r => r.usageMode === "homeroom" && r.boundClass === clsName) || null;
    },
    bindClass(roomIdOrName, clsName, actor = "教务科", meta = {}) {
      const target = CLASSROOMS.find(r => r.id === roomIdOrName || r.name === roomIdOrName);
      if (!target) return { ok: false, msg: "未找到目标课室" };
      if (target.usageMode !== "homeroom") return { ok: false, msg: "公用教学场地不可绑定为单一班级固定课室" };
      if (target.boundClass && target.boundClass !== clsName) {
        return { ok: false, msg: `「${target.name}」已绑定给「${target.boundClass}」，请先解绑或选择空闲课室` };
      }
      // 解绑该班级旧固定课室（保证 1 对 1 唯一绑定）
      CLASSROOMS.forEach(r => {
        if (r.usageMode === "homeroom" && r.boundClass === clsName && r.id !== target.id) {
          r.boundClass = ""; r.openScope = "空闲待分配";
        }
      });
      const cObj = CLASSES.find(c => c.name === clsName);
      target.boundClass = clsName;
      target.openScope = `${clsName}专属`;
      if (cObj) {
        target.dept = cObj.dept;
        target.manager = cObj.headTeacher || target.manager;
        cObj.homeroom = target.name;
      } else {
        if (meta.dept) target.dept = meta.dept;
        if (meta.headTeacher) target.manager = meta.headTeacher;
      }
      if (window.STORE) {
        STORE.log(actor, "绑定班级固定课室", `${clsName} ↔ ${target.name}`);
        STORE.emit("room:update", { room: target, cls: clsName, action: "bind" });
      }
      return { ok: true, room: target };
    },
    unbindClass(roomIdOrName, actor = "教务科") {
      const target = CLASSROOMS.find(r => r.id === roomIdOrName || r.name === roomIdOrName);
      if (!target || target.usageMode !== "homeroom") return;
      const oldCls = target.boundClass;
      target.boundClass = "";
      target.openScope = "空闲待分配";
      if (oldCls) {
        const cObj = CLASSES.find(c => c.name === oldCls);
        if (cObj && cObj.homeroom === target.name) cObj.homeroom = "";
      }
      if (window.STORE) {
        STORE.log(actor, "解绑班级固定课室", `${oldCls || ""} ✕ ${target.name}`);
        STORE.emit("room:update", { room: target, cls: oldCls, action: "unbind" });
      }
    },
    // 前端收敛选单：永远只展示「1 间本班课室 + 公用场地（~15间）」，仅当主动勾选或搜索关键词时才按需展开他班可借用课室
    optionsForClass(clsName, opts = {}) {
      const { courseName = "", includeOtherHomerooms = false, query = "", extraRoom = "" } = opts;
      const cObj = CLASSES.find(c => c.name === clsName);
      const hr = this.ofClass(clsName);
      const cDept = (cObj && cObj.dept) || (hr && hr.dept) || "";
      const isPractical = /实训|加工|维修|维护|机房|CAD|物联网|单片机|网络|直播|电商|烹饪|手工|制图|保育|视唱|体育/.test(courseName);
      const out = [];
      const seen = new Set();
      let hrWarn = "";

      if (hr) {
        if (hr.status === "可用") {
          seen.add(hr.name);
          out.push({ value: hr.name, group: "homeroom", label: `【本班课室】${hr.name}（${clsName} · ${hr.capacity}座）` });
        } else {
          hrWarn = `本班固定课室「${hr.name}」当前【${hr.status}】，已自动推荐可用公用场地或空闲课室`;
        }
      }

      // 公用场地：按「本专业部公用 → 全校公用 → 其他专业部公用」排序
      const sharedAvail = CLASSROOMS.filter(r => r.usageMode === "shared" && r.status === "可用").slice().sort((a, b) => {
        const score = r => {
          if (cDept && r.openScope === cDept) return 0;
          if (r.openScope === "全校共用") return 1;
          return 2;
        };
        return score(a) - score(b);
      });
      const sharedOpts = sharedAvail.map(r => {
        const scopeTag = (cDept && r.openScope === cDept) ? "本专业部公用" : r.openScope === "全校共用" ? "全校公用" : `${r.openScope.replace("专业部", "")}公用`;
        const parTxt = r.maxParallel > 1 ? ` · 可并${r.maxParallel}班` : "";
        return { value: r.name, group: "shared", label: `【${scopeTag}】${r.name} · ${r.type} · ${r.capacity}座${parTxt}` };
      });
      sharedOpts.forEach(o => { if (!seen.has(o.value)) { seen.add(o.value); out.push(o); } });

      // 按需展开他班空闲可借用课室（勾选开关或输入检索词时）
      const kw = String(query || "").trim().toLowerCase();
      if (includeOtherHomerooms || kw) {
        const others = CLASSROOMS.filter(r =>
          r.usageMode === "homeroom" && r.status === "可用" && r.allowBorrow && (!hr || r.id !== hr.id) &&
          (!kw || (r.name + r.code + r.building + r.floor + r.boundClass + r.dept).toLowerCase().includes(kw))
        ).slice(0, kw ? 20 : 30);
        others.forEach(r => {
          if (!seen.has(r.name)) {
            seen.add(r.name);
            out.push({ value: r.name, group: "borrow", label: `【借用空闲课室】${r.name}（${r.boundClass ? `${r.boundClass}课室` : "机动空室"} · ${r.capacity}座）` });
          }
        });
      }

      if (extraRoom && extraRoom !== "—" && !seen.has(extraRoom)) {
        const hit = CLASSROOMS.find(r => r.name === extraRoom);
        if (!hit || hit.status === "可用") {
          out.unshift({ value: extraRoom, group: "extra", label: hit ? `${hit.name} · ${hit.type}` : `${extraRoom}（当前排课地点）` });
        }
      }

      // 默认推荐项：技能/机房/体育课优先推荐本专业部/体育公用场地，文化理论课优先推荐本班固定课室
      let defaultRoom = out[0] ? out[0].value : "";
      if (isPractical) {
        const matchShared = sharedAvail.find(r => (/体育/.test(courseName) ? r.type === "体育场馆" : (cDept && r.openScope === cDept)));
        if (matchShared) defaultRoom = matchShared.name;
      } else if (hr && hr.status === "可用") {
        defaultRoom = hr.name;
      }
      return { options: out, defaultRoom, homeroom: hr, hrWarn, hiddenHomeroomCount: CLASSROOMS.filter(r => r.usageMode === "homeroom" && (!hr || r.id !== hr.id)).length };
    }
  };

  // ---------- 调停课管理共享数据（小程序 t-adjust ↔ PC edu/adjust ↔ 课表管理双向实时同步） ----------
  // type: "对调"(两节互换) | "调至空节"(移至空节) | "代课"(subMode: "same"同科代授 | "cross"跨科替课，不动其他节次) | "停课"
  // status: dept_pending(待专业部审核) | edu_pending(待教务科审核) | approved(已通过) | rejected(已驳回) | cancelled(已撤回)
  const ADJ_DAYS = ["周一", "周二", "周三", "周四", "周五"];
  const ADJ_BLOCKS = ["第 1-2 节", "第 3-4 节", "第 5-6 节", "第 7-8 节", "晚自习"];
  const ADJUSTS = [
    {
      id: "TK2026120401", type: "对调", subMode: "", cls: P.student.cls, dept: P.student.dept,
      course: "艺术", teacher: "黄*婷", applicant: "黄*婷",
      week: 14, day: 1, block: 0, from: "第 14 周 周二 第 1-2 节 · 艺术（黄*婷）",
      toWeek: 14, toDay: 3, toBlock: 0, toRoom: "崇德楼 204",
      swapCourse: "英语", swapTeacher: "谢*雅", swapRoom: "崇德楼 204", peerConfirmed: true,
      subTeacher: "", subCourse: "",
      to: "双向对调 ⇄ 第 14 周 周四 第 1-2 节 · 英语（谢*雅 · 崇德楼 204）",
      reason: "周二上午参加全市中职艺术教研观摩，已与英语谢*雅老师协商一致，将周二 1-2 节艺术与周四 1-2 节英语两边互换对调。",
      makeupPlan: "", source: "微信小程序", status: "edu_pending",
      deptReviewer: "陈*国（智能制造专业部）", deptAt: dt(0, 10, 15),
      eduReviewer: "", eduAt: "", rejectReason: "", time: dt(0, 9, 24),
      logs: [
        { time: dt(0, 9, 24), text: `黄*婷 通过微信小程序提交对调申请：${P.student.cls} 周二 1-2 节「艺术」⇄ 周四 1-2 节「英语（谢*雅）」` },
        { time: dt(0, 9, 45), text: "对方授课教师 谢*雅 已线上确认同意互换节次", tone: "ok" },
        { time: dt(0, 10, 15), text: "智能制造专业部主任 陈*国 初审通过：双向时间与课室无冲突，转教务科终审", tone: "ok" }
      ]
    },
    {
      id: "TK2026120402", type: "代课", subMode: "cross", cls: P.student.cls, dept: P.student.dept,
      course: "英语", teacher: "谢*雅", applicant: "谢*雅",
      week: 14, day: 3, block: 0, from: "第 14 周 周四 第 1-2 节 · 英语（谢*雅）",
      toWeek: 14, toDay: 3, toBlock: 0, toRoom: "崇德楼 204",
      swapCourse: "", swapTeacher: "", swapRoom: "", peerConfirmed: true,
      subTeacher: "黄*婷", subCourse: "艺术",
      to: "跨科替课：由 黄*婷 替上「艺术」 · 崇德楼 204（周二原艺术课照常上，不做对调）",
      reason: "周四上午赴市教育局参加英语命题会无空授课，请艺术老师黄*婷周四 1-2 节跨科替上艺术课（周二 1-2 节原艺术课正常照上，无需调课）。",
      makeupPlan: "", source: "微信小程序", status: "dept_pending",
      deptReviewer: "", deptAt: "", eduReviewer: "", eduAt: "", rejectReason: "", time: dt(0, 13, 42),
      logs: [
        { time: dt(0, 13, 42), text: "谢*雅 通过微信小程序提交跨科替课申请：周四 1-2 节英语由 黄*婷 替上「艺术」（不动其他节次）" }
      ]
    },
    {
      id: "TK2026120403", type: "代课", subMode: "same", cls: P.student.cls, dept: P.student.dept,
      course: "CAD/CAM 应用", teacher: "陈*强", applicant: "陈*强",
      week: 14, day: 4, block: 1, from: "第 14 周 周五 第 3-4 节 · CAD/CAM 应用（陈*强）",
      toWeek: 14, toDay: 4, toBlock: 1, toRoom: "信息楼 402 CAD 机房",
      swapCourse: "", swapTeacher: "", swapRoom: "", peerConfirmed: true,
      subTeacher: "罗*辉", subCourse: "CAD/CAM 应用",
      to: "同科代授：由 罗*辉 代授「CAD/CAM 应用」 · 信息楼 402 CAD 机房",
      reason: "外出陪同学生参加市级职业院校技能抽测，已提前与同课程罗*辉老师完成教案交接。",
      makeupPlan: "", source: "微信小程序", status: "dept_pending",
      deptReviewer: "", deptAt: "", eduReviewer: "", eduAt: "", rejectReason: "", time: dt(0, 11, 26),
      logs: [
        { time: dt(0, 11, 26), text: "陈*强 通过微信小程序提交同科代课申请，拟由罗*辉代授 CAD/CAM 应用" }
      ]
    },
    {
      id: "TK2026120404", type: "调至空节", subMode: "", cls: P.student.cls, dept: P.student.dept,
      course: "数控车削编程与加工", teacher: P.headTeacher.name, applicant: P.headTeacher.name,
      week: 14, day: 2, block: 0, from: "第 14 周 周三 第 1-2 节 · 数控车削编程与加工",
      toWeek: 14, toDay: 4, toBlock: 3, toRoom: "数控实训室 E101",
      swapCourse: "", swapTeacher: "", swapRoom: "", peerConfirmed: false,
      subTeacher: "", subCourse: "",
      to: "移至空节 → 第 14 周 周五 第 7-8 节 · 数控实训室 E101",
      reason: "参加河源市技能竞赛数控赛项裁判协调会，核实周五第 7-8 节本班及 E101 实训室均空闲，单向调至该空节。",
      makeupPlan: "", source: "微信小程序", status: "edu_pending",
      deptReviewer: "陈*国（智能制造专业部）", deptAt: dt(0, 14, 20),
      eduReviewer: "", eduAt: "", rejectReason: "", time: dt(0, 13, 55),
      logs: [
        { time: dt(0, 13, 55), text: `${P.headTeacher.name} 提交调至空节申请（${P.student.cls} · 数控车削编程与加工 → 周五 7-8 节空节）` },
        { time: dt(0, 14, 20), text: "智能制造专业部初审通过：目标空节及 E101 无占用，转教务科终审", tone: "ok" }
      ]
    },
    {
      id: "TK2026120405", type: "停课", subMode: "", cls: P.student.cls, dept: P.student.dept,
      course: "语文", teacher: "黄*婷", applicant: "黄*婷",
      week: 14, day: 3, block: 2, from: "第 14 周 周四 第 5-6 节 · 语文（黄*婷）",
      toWeek: 15, toDay: 2, toBlock: 3, toRoom: "崇德楼 204",
      swapCourse: "", swapTeacher: "", swapRoom: "", peerConfirmed: false,
      subTeacher: "", subCourse: "",
      to: "停课（拟第 15 周周三 第 7-8 节在崇德楼 204 补课）",
      reason: "赴广州参加省中职公共基础课新课标专题教研培训。",
      makeupPlan: "第 15 周周三 第 7-8 节在崇德楼 204 补课 2 课时", source: "PC 课表", status: "dept_pending",
      deptReviewer: "", deptAt: "", eduReviewer: "", eduAt: "", rejectReason: "", time: dt(0, 11, 8),
      logs: [
        { time: dt(0, 11, 8), text: "黄*婷 通过 PC 课表提交停课申请，附补课计划" }
      ]
    },
    {
      id: "TK2026120301", type: "对调", subMode: "", cls: "25数控1班", dept: "智能制造专业部",
      course: "数控车削编程与加工", teacher: P.headTeacher.name, applicant: P.headTeacher.name,
      week: 14, day: 1, block: 0, from: "第 14 周 周二 第 1-2 节 · 数控车削编程与加工",
      toWeek: 14, toDay: 2, toBlock: 1, toRoom: "数控实训室 E101",
      swapCourse: "数学", swapTeacher: "邓*", swapRoom: "崇德楼 205", peerConfirmed: true,
      subTeacher: "", subCourse: "",
      to: "双向对调 ⇄ 第 14 周 周三 第 3-4 节 · 数学（邓*）",
      reason: "参加河源市技能竞赛裁判培训，与数学邓*老师商定两边对调节次。",
      makeupPlan: "", source: "微信小程序", status: "approved",
      deptReviewer: "陈*国（智能制造专业部）", deptAt: dt(2, 11, 20),
      eduReviewer: "教务科 · 吴*平", eduAt: dt(2, 15, 10), rejectReason: "", time: dt(2, 9, 40),
      logs: [
        { time: dt(2, 9, 40), text: `${P.headTeacher.name} 通过微信小程序提交对调申请` },
        { time: dt(2, 11, 20), text: "智能制造专业部初审通过", tone: "ok" },
        { time: dt(2, 15, 10), text: "教务科终审通过，两节课程已双向互换并通知师生", tone: "ok" }
      ]
    },
    {
      id: "TK2026120202", type: "代课", subMode: "same", cls: "25电商1班", dept: "商务管理专业部",
      course: "直播营销实务", teacher: "罗*芬", applicant: "罗*芬",
      week: 14, day: 0, block: 2, from: "第 14 周 周一 第 5-6 节 · 直播营销实务",
      toWeek: 14, toDay: 0, toBlock: 2, toRoom: "崇德楼 C105",
      swapCourse: "", swapTeacher: "", swapRoom: "", peerConfirmed: true,
      subTeacher: "谢*雅", subCourse: "直播营销实务",
      to: "同科代授：由 谢*雅 代授 · 崇德楼 C105",
      reason: "赴合作企业回访顶岗实习学生，委托同专业部教师代课。",
      makeupPlan: "", source: "PC 课表", status: "approved",
      deptReviewer: "罗*芬（商务管理专业部）", deptAt: dt(3, 14, 10),
      eduReviewer: "教务科 · 吴*平", eduAt: dt(3, 16, 5), rejectReason: "", time: dt(3, 10, 30),
      logs: [
        { time: dt(3, 10, 30), text: "罗*芬 提交代课申请（25电商1班 · 直播营销实务）" },
        { time: dt(3, 14, 10), text: "商务管理专业部初审通过", tone: "ok" },
        { time: dt(3, 16, 5), text: "教务科终审通过，已同步课表并推送班主任", tone: "ok" }
      ]
    },
    {
      id: "TK2026120103", type: "停课", subMode: "", cls: "25幼保1班", dept: "艺术教育专业部",
      course: "乐理与视唱", teacher: "曾*强", applicant: "曾*强",
      week: 13, day: 4, block: 2, from: "第 13 周 周五 第 5-6 节 · 乐理与视唱",
      toWeek: 14, toDay: 1, toBlock: 3, toRoom: "明德楼 A402",
      swapCourse: "", swapTeacher: "", swapRoom: "", peerConfirmed: false,
      subTeacher: "", subCourse: "",
      to: "停课（未附补课方案，已驳回）",
      reason: "个人事务临时请假。",
      makeupPlan: "", source: "微信小程序", status: "rejected",
      deptReviewer: "艺术教育专业部", deptAt: dt(4, 10, 45),
      eduReviewer: "教务科 · 吴*平", eduAt: dt(4, 14, 18), rejectReason: "停课须提前明确补课时间或安排同教研组代课 / 跨科替课，请补充后重新提交。", time: dt(4, 9, 12),
      logs: [
        { time: dt(4, 9, 12), text: "曾*强 通过微信小程序提交停课申请" },
        { time: dt(4, 10, 45), text: "艺术教育专业部初审意见：建议改为跨科替课或补充补课时间" },
        { time: dt(4, 14, 18), text: "教务科驳回：停课须提前明确补课时间或安排代课/替课教师", tone: "danger" }
      ]
    }
  ];
  const adjRng = makeRng(612);
  const adjReasons = ["教师外出参加省赛裁判培训", "教师病假", "教学设备检修调整", "学校统一教研活动", "校企回访学生实习"];
  const adjCourses = {
    "智能制造专业部": ["机械制图", "数控铣削编程与加工", "电工电子技术"],
    "电子信息专业部": ["电子电路基础", "单片机应用技术", "网络设备配置与管理"],
    "交通旅游专业部": ["新能源汽车动力电池", "汽车底盘构造与维修", "中式烹调技艺"],
    "商务管理专业部": ["电子商务基础", "网店运营", "基础会计"],
    "艺术教育专业部": ["幼儿卫生保健", "美术基础", "服装结构制图"]
  };
  for (let i = 0; i < 6; i++) {
    const c = adjRng.pick(CLASSES);
    const tp = adjRng.pick(["对调", "调至空节", "代课", "停课"]);
    const subMode = tp === "代课" ? (i % 2 === 0 ? "cross" : "same") : "";
    const wk = 14 - Math.floor((i + 2) / 3);
    const di = adjRng.int(0, 4), bi = adjRng.int(0, 3);
    const toDi = (di + 1) % 5, toBi = (bi + 1) % 4;
    const tName = maskName(genName(adjRng));
    const subT = tp === "代课" ? maskName(genName(adjRng)) : "";
    const swapT = tp === "对调" ? maskName(genName(adjRng)) : "";
    const course = adjRng.pick(adjCourses[c.dept] || ["语文", "数学"]);
    const swapCourse = tp === "对调" ? adjRng.pick(["语文", "数学", "英语", "思想政治"]) : "";
    const subCourse = tp === "代课" ? (subMode === "cross" ? adjRng.pick(["艺术", "历史", "体育与健康"]) : course) : "";
    const st = i === 0 ? "dept_pending" : "approved";
    const tStr = dt(i + 2, 10, adjRng.int(10, 55));
    const deptShared = SHARED_ROOMS.filter(r => r.status === "可用" && (r.openScope === c.dept || r.openScope === "全校共用"));
    const pickRoom = /加工|维修|配置|技艺|制图/.test(course) && deptShared.length ? adjRng.pick(deptShared).name : (c.homeroom || "崇德楼 305 智慧录播室");
    const toStr = tp === "停课"
      ? `停课（第 ${wk + 1} 周补课）`
      : tp === "对调"
        ? `双向对调 ⇄ 第 ${wk} 周 ${ADJ_DAYS[toDi]} ${ADJ_BLOCKS[toBi]} · ${swapCourse}（${swapT}）`
        : tp === "代课"
          ? (subMode === "cross" ? `跨科替课：由 ${subT} 替上「${subCourse}」 · ${pickRoom}` : `同科代授：由 ${subT} 代授 · ${pickRoom}`)
          : `移至空节 → 第 ${wk} 周 ${ADJ_DAYS[toDi]} ${ADJ_BLOCKS[toBi]} · ${pickRoom}`;
    ADJUSTS.push({
      id: "TK202611" + String(28 - i).padStart(2, "0") + "0" + (i + 1),
      type: tp, subMode, cls: c.name, dept: c.dept, course, teacher: tName, applicant: tName,
      week: wk, day: di, block: bi, from: `第 ${wk} 周 ${ADJ_DAYS[di]} ${ADJ_BLOCKS[bi]} · ${course}`,
      toWeek: wk, toDay: tp === "代课" ? di : toDi, toBlock: tp === "代课" ? bi : toBi, toRoom: pickRoom,
      swapCourse, swapTeacher: swapT, swapRoom: c.homeroom || pickRoom, peerConfirmed: tp === "对调" || tp === "代课",
      subTeacher: subT, subCourse,
      to: toStr,
      reason: adjRng.pick(adjReasons), makeupPlan: tp === "停课" ? `第 ${wk + 1} 周晚自习前补足 2 课时` : "",
      source: i % 2 === 0 ? "微信小程序" : "教务登记", status: st,
      deptReviewer: st === "approved" ? `${c.dept}主任` : "", deptAt: st === "approved" ? tStr : "",
      eduReviewer: st === "approved" ? "教务科 · 吴*平" : "", eduAt: st === "approved" ? tStr : "",
      rejectReason: "", time: tStr,
      logs: st === "approved"
        ? [{ time: tStr, text: `${tName} 提交${tp}申请（${c.name} · ${course}）` }, { time: tStr, text: "专业部与教务科审核通过，已同步更新课表", tone: "ok" }]
        : [{ time: tStr, text: `${tName} 提交${tp}申请（${c.name} · ${course}），待专业部审核` }]
    });
  }

  // ---------- 招生全周期共享引擎（定时开放窗口 ↔ 预报名 ↔ 录取查询 ↔ 在线注册报到 ↔ 学籍档案建档） ----------
  const ENROLL = (() => {
    const YEAR = 2026;
    const config = {
      year: YEAR,
      batchName: `${YEAR}年秋季招生批次`,
      reportDate: `${YEAR} 年 8 月 30 日至 31 日`,
      hotline: "0762-3692345 / 3692678",
      windows: {
        apply: { key: "apply", title: "招生计划与在线预报名", period: "每年 5–6 月定时开启", start: `${YEAR}-05-01`, end: `${YEAR}-06-30`, enabled: true, desc: "定期发布当年在招专业计划并开放线上预报名通道，支持第一/第二志愿与服从调剂登记。" },
        query: { key: "query", title: "录取结果在线查询", period: "每年 7–8 月定时开启", start: `${YEAR}-07-15`, end: `${YEAR}-08-25`, enabled: true, desc: "凭姓名、报名号或中考准考证号查询是否被本校录取，实时预览电子录取通知书。" },
        register: { key: "register", title: "录取新生在线注册报到", period: "每年 8 月下旬定时开启", start: `${YEAR}-08-18`, end: `${YEAR}-08-31`, enabled: true, desc: "已录取新生完善学籍采集、确认住宿与代收费并生成报到码，后台一键分班转入学籍档案。" }
      }
    };

    const pr = makeRng(6060);
    const items = [];
    DATA.DEPTS.forEach(d => d.items.forEach(it => {
      items.push({
        id: "ZS" + String(items.length + 1).padStart(2, "0"),
        dept: d.name, deptShort: d.short, name: it.name, level: it.level,
        plan: it.plan, count: it.count,
        admitted: Math.min(it.plan, Math.round(it.count * (0.78 + pr.next() * 0.12))),
        years: it.level === "全日制" ? 3 : it.level === "三二分段" ? "3+2" : "3+4",
        partner: it.level === "三二分段" ? pr.pick(["河源职业技术学院", "广东科学技术职业学院", "广州番禺职业技术学院"]) : it.level === "3+4中本贯通" ? "韶关学院" : "",
        status: "招生中", fee: it.level === "全日制" ? "免学费" : "免学费（中职段）"
      });
    }));

    const COUNTIES = [
      ["源城区", 72, "上城 新江 东埔 高埔岗 源西 源南 埔前 宝源 越王 明珠"],
      ["东源县", 68, "仙塘 蓝口 黄村 曾田 柳城 义合 船塘 顺天 康禾 灯塔 骆湖 上莞 涧头 新港 半江 双江 锡场"],
      ["龙川县", 84, "老隆 佗城 鹤市 黄布 通衢 登云 丰稔 赤光 车田 贝岭 细坳 上坪 岩镇 新田 四都 黎咀 义都 麻布岗 紫市 田心 龙母 回龙"],
      ["紫金县", 70, "紫城 龙窝 九和 上义 蓝塘 凤安 义容 古竹 临江 柏埔 黄塘 敬梓 水墩 南岭 苏区 瓦溪 好义 中坝"],
      ["和平县", 52, "阳明 彭寨 东水 林寨 热水 礼士 合水 公白 古寨 上陵 优胜 贝墩 青州 大坝 长塘 下车 浰源"],
      ["连平县", 46, "元善 内莞 陂头 溪山 隆街 田源 油溪 忠信 高莞 大湖 三角 绣缎"],
      ["江东新区", 21, "城东 临江 古竹 江东 东江 桂山"],
      ["市直", 32, ""]
    ];
    const SUF = ["中学", "初级中学", "第二中学", "实验学校", "镇中心学校", "第一中学", "第三中学", "九年一贯制学校", "明德学校", "育才学校", "培英学校"];
    const schools = [];
    const sr = makeRng(6161);
    COUNTIES.forEach(([cty, n, towns]) => {
      const seen = new Set();
      const T = towns.split(" ").filter(Boolean);
      const MS = ["实验", "外国语", "东华", "正德", "宏达", "博文", "龙岭", "育才", "启明", "星源", "田家炳", "卓越", "中英文", "广州大学附属", "华南师大附属", "明珠"];
      for (let i = 0; i < n; i++) {
        let name;
        if (cty === "市直") name = i < 16 ? `河源市第${["一", "二", "三", "四", "五", "六", "七", "八", "九", "十", "十一", "十二", "十三", "十四", "十五", "十六"][i]}中学` : `河源市${MS[i - 16]}学校`;
        else { do { name = (cty === "源城区" ? "河源市" : cty.replace(/县|区|新区/, "")) + sr.pick(T) + sr.pick(SUF); } while (seen.has(name)); }
        seen.add(name);
        const grads = sr.int(80, cty === "市直" || cty === "源城区" ? 620 : 380);
        const ap = Math.round(grads * (0.03 + sr.next() * 0.09));
        schools.push({
          id: "SY" + String(schools.length + 1).padStart(3, "0"), name, county: cty,
          type: sr.chance(0.86) ? "公办" : "民办",
          kind: name.includes("九年") || name.includes("实验学校") ? "九年一贯制" : name.includes("镇中心") ? "完全小学附设初中" : "初级中学",
          grads, applied: ap, admitted: Math.round(ap * (0.72 + sr.next() * 0.2)),
          contact: maskName(genName(sr)), phone: DATA.maskPhone(sr), base: sr.chance(0.18),
          hist: Array.from({ length: 7 }, () => Math.max(0, Math.round(ap * (0.6 + sr.next() * 0.7)))),
          visit: sr.chance(0.6) ? fmtDate(new Date(YEAR, sr.int(2, 10), sr.int(1, 28))) : ""
        });
      }
    });

    const ar = makeRng(6262);
    const apps = [];
    const findItem = (name, level) => items.find(x => x.name === name && (!level || x.level === level)) || items[0];

    // 4 位典型演示新生（覆盖「已录取待注册 / 已在线注册待建档 / 已注册入籍建档 / 审核中」4 种完整状态）
    const stuCls26Rob = CLASSES.find(c => c.grade === "2026级" && c.major === "工业机器人技术应用") || CLASSES.find(c => c.grade === "2026级") || CLASSES[0];
    const preArchivedNo = "2026010101";
    if (!STUDENTS.some(s => s.no === preArchivedNo)) {
      STUDENTS.unshift({
        no: preArchivedNo, fullName: "王嘉诚", name: "王*诚", gender: "男",
        dept: stuCls26Rob.dept, deptShort: stuCls26Rob.deptShort, cls: stuCls26Rob.name, major: stuCls26Rob.major, grade: "2026级",
        dorm: "2栋306", moral: 100, parentBound: true, card: "正常", status: "在校",
        phone: "139****6612", origin: "源城区", psych: "正常",
        enrollAppId: "BM20260003", noticeNo: "HYLG20260003", regNo: "BD20260003"
      });
    }

    const demoPins = [
      {
        id: "BM20260001", examNo: "2026010821", fullName: "张明宇", name: "张*宇", gender: "男",
        idno: "4416022011****3618", idTail: "3618", school: "河源市第二中学", county: "源城区", score: 586,
        item: findItem("数控技术应用", "3+4中本贯通"), alt: findItem("数控技术应用", "全日制"), obey: true,
        channel: "招生小程序", time: `${YEAR}-05-18 10:22`,
        docs: { "户口簿": true, "初中毕业证明": true, "近期免冠照片": true, "中考成绩单": true }, missing: [],
        parent: "张*军", phone: "138****3618", status: "已录取", reason: "",
        notice: "已查看", noticeNo: "HYLG20260001", sentAt: `${YEAR}-08-05 09:00`,
        regStatus: "已录取待注册", regInfo: null, studentNo: "", assignedCls: "", assignedDorm: ""
      },
      {
        id: "BM20260002", examNo: "2026010952", fullName: "李思琪", name: "李*琪", gender: "女",
        idno: "4416252011****204X", idTail: "204X", school: "东源县仙塘中学", county: "东源县", score: 542,
        item: findItem("电子商务", "全日制"), alt: findItem("直播电商服务", "全日制"), obey: true,
        channel: "招生小程序", time: `${YEAR}-05-24 15:10`,
        docs: { "户口簿": true, "初中毕业证明": true, "近期免冠照片": true, "中考成绩单": true }, missing: [],
        parent: "李*梅", phone: "137****2041", status: "已录取", reason: "",
        notice: "已在线注册", noticeNo: "HYLG20260002", sentAt: `${YEAR}-08-05 09:00`,
        regStatus: "已注册待建档",
        regInfo: {
          regNo: "BD20260002", regTime: `${YEAR}-08-21 14:18`,
          guardian: "李丽梅", guardianPhone: "137****2041", hukou: "东源县",
          address: "河源市东源县仙塘镇蝴蝶岭大道****", needDorm: true, uniformSize: "M",
          feeTotal: 1456, feeDetail: "学费免缴 · 住宿费600元 · 教材费386元 · 校服320元 · 医保150元", feeConfirmed: true
        },
        studentNo: "", assignedCls: "", assignedDorm: ""
      },
      {
        id: "BM20260003", examNo: "2026011066", fullName: "王嘉诚", name: "王*诚", gender: "男",
        idno: "4416022011****7715", idTail: "7715", school: "河源市第一中学", county: "源城区", score: 568,
        item: findItem("工业机器人技术应用", "三二分段"), alt: findItem("工业机器人技术应用", "全日制"), obey: true,
        channel: "招生小程序", time: `${YEAR}-05-12 09:35`,
        docs: { "户口簿": true, "初中毕业证明": true, "近期免冠照片": true, "中考成绩单": true }, missing: [],
        parent: "王*强", phone: "139****6612", status: "已录取", reason: "",
        notice: "已报到入籍", noticeNo: "HYLG20260003", sentAt: `${YEAR}-08-05 09:00`,
        regStatus: "已入籍建档",
        regInfo: {
          regNo: "BD20260003", regTime: `${YEAR}-08-19 10:05`,
          guardian: "王志强", guardianPhone: "139****6612", hukou: "源城区",
          address: "河源市源城区文明路****", needDorm: true, uniformSize: "L",
          feeTotal: 1456, feeDetail: "学费免缴 · 住宿费600元 · 教材费386元 · 校服320元 · 医保150元", feeConfirmed: true
        },
        studentNo: preArchivedNo, assignedCls: stuCls26Rob.name, assignedDorm: "2栋306"
      },
      {
        id: "BM20260004", examNo: "2026011288", fullName: "赵浩然", name: "赵*然", gender: "男",
        idno: "4416222011****4519", idTail: "4519", school: "龙川县老隆中学", county: "龙川县", score: 495,
        item: findItem("汽车运用与维修", "全日制"), alt: findItem("新能源汽车运用与维修", "全日制"), obey: true,
        channel: "招生小程序", time: `${YEAR}-06-15 16:40`,
        docs: { "户口簿": true, "初中毕业证明": true, "近期免冠照片": true, "中考成绩单": true }, missing: [],
        parent: "赵*华", phone: "136****4519", status: "待审核", reason: "",
        notice: "", noticeNo: "", sentAt: "",
        regStatus: "待审核", regInfo: null, studentNo: "", assignedCls: "", assignedDorm: ""
      }
    ];
    demoPins.forEach(p => { p.dept = p.item.dept; apps.push(p); });

    for (let i = 0; i < 164; i++) {
      const it = ar.pick(items); const sc = ar.pick(schools); const full = genName(ar);
      const mo = ar.int(5, 6), dd = ar.int(1, 28);
      const status = i < 20 ? "待审核" : ar.weighted([["已录取", 72], ["已通过", 16], ["已退回", 6]]);
      const tail = String(ar.int(1000, 9999));
      const examNo = `2026${String(200001 + i * 11).slice(-6)}`;
      let notice = "", regStatus = status === "待审核" ? "待审核" : status === "已退回" ? "已退回" : "待发通知书";
      let regInfo = null, studentNo = "", assignedCls = "", assignedDorm = "";
      if (status === "已录取") {
        notice = ar.weighted([["已报到入籍", 45], ["已在线注册", 25], ["已查看", 18], ["已发送", 12]]);
        if (notice === "已报到入籍") {
          regStatus = "已入籍建档";
          const c26 = CLASSES.find(c => c.grade === "2026级" && c.major === it.name) || CLASSES.find(c => c.grade === "2026级" && c.dept === it.dept) || CLASSES[0];
          const stuMatch = STUDENTS.find(s => s.cls === c26.name);
          studentNo = stuMatch ? stuMatch.no : `2026${String(i + 200).padStart(6, "0")}`;
          assignedCls = c26.name;
          assignedDorm = ar.chance(0.75) ? `${ar.int(1, 6)}栋${ar.int(1, 5)}${String(ar.int(1, 18)).padStart(2, "0")}` : "走读";
          regInfo = { regNo: `BD${YEAR}${String(i + 10).padStart(4, "0")}`, regTime: `${YEAR}-08-${pad(ar.int(19, 29))} ${pad(ar.int(9, 17))}:${pad(ar.int(10, 55))}`, guardian: maskName(genName(ar)), guardianPhone: DATA.maskPhone(ar), hukou: sc.county, address: `河源市${sc.county}****`, needDorm: assignedDorm !== "走读", uniformSize: ar.pick(["S", "M", "L", "XL"]), feeTotal: assignedDorm !== "走读" ? 1456 : 856, feeConfirmed: true };
        } else if (notice === "已在线注册") {
          regStatus = "已注册待建档";
          const needDorm = ar.chance(0.78);
          regInfo = { regNo: `BD${YEAR}${String(i + 10).padStart(4, "0")}`, regTime: `${YEAR}-08-${pad(ar.int(20, 29))} ${pad(ar.int(9, 18))}:${pad(ar.int(10, 55))}`, guardian: maskName(genName(ar)), guardianPhone: DATA.maskPhone(ar), hukou: sc.county, address: `河源市${sc.county}****`, needDorm, uniformSize: ar.pick(["S", "M", "L", "XL"]), feeTotal: needDorm ? 1456 : 856, feeConfirmed: true };
        } else {
          regStatus = "已录取待注册";
        }
      } else if (status === "已通过") {
        notice = "未生成";
      }
      const docs = { "户口簿": true, "初中毕业证明": ar.chance(0.9), "近期免冠照片": true, "中考成绩单": ar.chance(0.93) };
      apps.push({
        id: `BM${YEAR}${String(10100 + i * 7).slice(1)}`, examNo, fullName: full, name: maskName(full),
        gender: ar.chance(0.56) ? "男" : "女", idno: `4416${pad(ar.int(2, 25))}2011****${tail}`, idTail: tail,
        school: sc.name, county: sc.county, score: ar.int(360, 690), item: it, dept: it.dept,
        alt: ar.pick(items.filter(x => x.dept === it.dept)), obey: ar.chance(0.8),
        channel: ar.weighted([["招生小程序", 62], ["现场报名", 23], ["初中学校推荐", 15]]),
        time: `${YEAR}-${pad(mo)}-${pad(dd)} ${pad(ar.int(8, 21))}:${pad(ar.int(0, 59))}`,
        docs, missing: Object.keys(docs).filter(k => !docs[k]),
        parent: maskName(genName(ar)), phone: DATA.maskPhone(ar),
        status, reason: status === "已退回" ? ar.pick(["初中毕业证明未上传", "身份证号与户口簿不一致", "报名专业已满额，未勾选服从调剂"]) : "",
        notice, noticeNo: status === "已录取" ? `HYLG${YEAR}${String(i + 10).padStart(4, "0")}` : "",
        sentAt: status === "已录取" ? `${YEAR}-08-05 09:00` : "",
        regStatus, regInfo, studentNo, assignedCls, assignedDorm
      });
    }

    const nowTs = () => {
      const d = new Date();
      return `${fmtDate(DATA.TODAY)} ${pad(d.getHours())}:${pad(d.getMinutes())}`;
    };

    return {
      config, items, apps, schools, counties: COUNTIES, demoPins,
      isOpen(stageKey) {
        const w = config.windows[stageKey];
        if (!w) return { open: false, statusText: "未配置", window: null };
        return { open: !!w.enabled, statusText: w.enabled ? `开放中（${w.start.slice(5)} 至 ${w.end.slice(5)}）` : `已关闭（${w.period}）`, window: w };
      },
      setWindow(stageKey, patch = {}, actor = P.officer.name) {
        const w = config.windows[stageKey];
        if (!w) return null;
        Object.assign(w, patch);
        if (window.STORE) {
          STORE.log(actor, "配置招生通道窗口", `${w.title}：${w.enabled ? "开启" : "关闭"}（${w.start} ~ ${w.end}）`);
          STORE.emit("enroll:config", { stageKey, window: w, config });
        }
        return w;
      },
      submitApply(payload = {}, actor = "招生小程序") {
        if (!config.windows.apply.enabled && actor === "招生小程序") {
          return { ok: false, msg: `当前「${config.windows.apply.title}」通道未开放（开放时间：${config.windows.apply.start} 至 ${config.windows.apply.end}）` };
        }
        const matchIt = items.find(x => x.id === payload.itemId || x.name === payload.major) || items[0];
        const altIt = items.find(x => x.id === payload.altId || x.name === payload.altMajor) || items.find(x => x.dept === matchIt.dept && x !== matchIt) || matchIt;
        const rawName = (payload.fullName || payload.name || "新报名学生").trim();
        const idNum = `BM${YEAR}${String(8000 + apps.length * 3).slice(-4)}`;
        const examNo = (payload.examNo || "").trim() || `2026${String(310000 + apps.length * 7).slice(-6)}`;
        const phoneMasked = String(payload.phone || "138****0000").replace(/^(\d{3})\d{4}(\d{4})$/, "$1****$2");
        const rec = {
          id: idNum, examNo, fullName: rawName, name: rawName.includes("*") ? rawName : maskName(rawName),
          gender: payload.gender || "男",
          idno: `4416022011****${String(1000 + (apps.length * 17) % 8999)}`,
          idTail: String(1000 + (apps.length * 17) % 8999),
          school: payload.school || "河源市第二中学", county: payload.county || "源城区",
          score: +payload.score || 520, item: matchIt, dept: matchIt.dept, alt: altIt,
          obey: payload.obey !== false, channel: payload.channel || "招生小程序",
          time: payload.time || nowTs(),
          docs: { "户口簿": true, "初中毕业证明": true, "近期免冠照片": true, "中考成绩单": true }, missing: [],
          parent: payload.parent ? (payload.parent.includes("*") ? payload.parent : maskName(payload.parent)) : (rawName[0] + "*家长"),
          phone: phoneMasked, status: "待审核", reason: "", notice: "", noticeNo: "", sentAt: "",
          regStatus: "待审核", regInfo: null, studentNo: "", assignedCls: "", assignedDorm: ""
        };
        apps.unshift(rec);
        matchIt.count++;
        if (window.STORE) {
          STORE.log(actor, "提交新生预报名", `${rec.id} ${rec.name} · ${matchIt.name}`);
          STORE.emit("enroll:update", { record: rec, action: "apply" });
          STORE.emit("enroll:synced", { record: rec });
        }
        return { ok: true, record: rec };
      },
      queryAdmission(keyword) {
        const kw = String(keyword || "").trim();
        if (!kw) return { ok: false, msg: "请输入姓名、准考证号、报名号或通知书编号" };
        if (!config.windows.query.enabled) {
          return { ok: false, closed: true, msg: `当前「${config.windows.query.title}」通道暂未开放（${config.windows.query.start} 至 ${config.windows.query.end}）` };
        }
        const low = kw.toLowerCase();
        const matches = apps.filter(a =>
          (a.fullName && a.fullName === kw) ||
          (a.name && a.name === kw) ||
          (a.id && a.id.toLowerCase() === low) ||
          (a.examNo && a.examNo.toLowerCase() === low) ||
          (a.noticeNo && a.noticeNo.toLowerCase() === low) ||
          (a.idTail && kw.length >= 4 && a.idTail.toLowerCase() === low) ||
          (a.fullName && a.fullName.includes(kw))
        );
        const hit = matches.find(a => a.status === "已录取") || matches[0] || null;
        return { ok: true, found: !!hit, record: hit };
      },
      sendNotice(list, actor = P.officer.name) {
        const arr = Array.isArray(list) ? list : [list];
        let cnt = 0;
        arr.forEach(a => {
          if (!a) return;
          a.status = "已录取";
          if (!a.noticeNo) a.noticeNo = `HYLG${YEAR}${String(apps.indexOf(a) + 101).padStart(4, "0")}`;
          if (!a.notice || a.notice === "未生成") a.notice = "已发送";
          if (!a.regStatus || a.regStatus === "待发通知书" || a.regStatus === "待审核") a.regStatus = "已录取待注册";
          a.sentAt = nowTs();
          cnt++;
        });
        if (cnt && window.STORE) {
          STORE.log(actor, "发放电子录取通知书", `${cnt} 份`);
          STORE.emit("enroll:update", { action: "sendNotice", count: cnt });
        }
        return cnt;
      },
      submitRegister(appId, regData = {}, actor = "招生小程序") {
        if (!config.windows.register.enabled && actor === "招生小程序") {
          return { ok: false, msg: `当前「${config.windows.register.title}」通道暂未开放（${config.windows.register.start} 至 ${config.windows.register.end}）` };
        }
        const a = apps.find(x => x.id === appId || x.noticeNo === appId || x.examNo === appId);
        if (!a) return { ok: false, msg: "未找到对应的录取记录" };
        if (a.status !== "已录取") return { ok: false, msg: "仅已正式录取的新生可办理在线注册报到" };
        const needDorm = regData.needDorm !== false;
        const feeTotal = needDorm ? 1456 : 856;
        const regNo = (a.regInfo && a.regInfo.regNo) || `BD${YEAR}${String(1000 + apps.indexOf(a) * 3 + 5).slice(-4)}`;
        a.regInfo = {
          regNo,
          regTime: nowTs(),
          guardian: (regData.guardian || a.parent || "").trim(),
          guardianPhone: String(regData.guardianPhone || a.phone || "").replace(/^(\d{3})\d{4}(\d{4})$/, "$1****$2"),
          hukou: regData.hukou || a.county || "源城区",
          address: (regData.address || `河源市${a.county || "源城区"}****`).trim(),
          needDorm,
          uniformSize: regData.uniformSize || "L",
          medicalNote: (regData.medicalNote || "无特殊病史").trim(),
          feeTotal,
          feeDetail: needDorm ? "学费免缴 · 住宿费600元 · 教材费386元 · 校服320元 · 医保150元" : "学费免缴 · 走读免住宿费 · 教材费386元 · 校服320元 · 医保150元",
          feeConfirmed: true
        };
        a.notice = "已在线注册";
        a.regStatus = "已注册待建档";
        if (window.STORE) {
          STORE.log(actor, "新生在线注册报到", `${a.name}（${a.noticeNo} · ${regNo}）`);
          STORE.emit("enroll:update", { record: a, action: "register" });
        }
        return { ok: true, record: a };
      },
      archiveToStudent(appId, { clsName = "", dorm = "", actor = P.officer.name } = {}) {
        const a = apps.find(x => x.id === appId);
        if (!a) return { ok: false, msg: "未找到录取记录" };
        if (a.status !== "已录取") return { ok: false, msg: "仅已录取新生可建档入籍" };
        if (a.studentNo && STUDENTS.some(s => s.no === a.studentNo)) {
          return { ok: true, existed: true, studentNo: a.studentNo, record: a };
        }
        const cObj = (clsName && CLASSES.find(c => c.name === clsName))
          || CLASSES.find(c => c.grade === "2026级" && c.major === a.item.name)
          || CLASSES.find(c => c.grade === "2026级" && c.dept === a.dept)
          || CLASSES.find(c => c.dept === a.dept)
          || CLASSES[0];
        const deptIdx = Math.max(1, DATA.DEPTS.findIndex(d => d.name === cObj.dept) + 1);
        let stuNo = `2026${String(deptIdx).padStart(2, "0")}${String(9100 + STUDENTS.length).slice(-4)}`;
        while (STUDENTS.some(s => s.no === stuNo)) stuNo = String(+stuNo + 1);
        const needDorm = a.regInfo ? a.regInfo.needDorm : true;
        const finalDorm = dorm || (needDorm ? `${(STUDENTS.length % 6) + 1}栋${2 + (STUDENTS.length % 4)}${String(1 + (STUDENTS.length % 18)).padStart(2, "0")}` : "走读");
        const stuRec = {
          no: stuNo,
          fullName: a.fullName || a.name,
          name: a.name,
          gender: a.gender || "男",
          dept: cObj.dept,
          deptShort: cObj.deptShort,
          cls: cObj.name,
          major: cObj.major,
          grade: cObj.grade || "2026级",
          dorm: finalDorm,
          moral: 100,
          parentBound: true,
          card: "正常",
          status: "在校",
          phone: (a.regInfo && a.regInfo.guardianPhone) || a.phone,
          origin: (a.regInfo && a.regInfo.hukou) || a.county || "源城区",
          psych: "正常",
          enrollAppId: a.id,
          noticeNo: a.noticeNo || "",
          regNo: (a.regInfo && a.regInfo.regNo) || "",
          parentName: (a.regInfo && a.regInfo.guardian) || a.parent || "",
          address: (a.regInfo && a.regInfo.address) || ""
        };
        STUDENTS.unshift(stuRec);
        cObj.size = (cObj.size || 45) + 1;
        DATA.SCHOOL.students = (DATA.SCHOOL.students || 5312) + 1;
        a.studentNo = stuNo;
        a.assignedCls = cObj.name;
        a.assignedDorm = finalDorm;
        a.notice = "已报到入籍";
        a.regStatus = "已入籍建档";
        a.archivedAt = nowTs();
        if (window.STORE) {
          STORE.log(actor, "新生报到建档入籍", `${a.name}（${a.noticeNo}）→ 学号 ${stuNo} / ${cObj.name}`);
          STORE.emit("enroll:update", { record: a, student: stuRec, action: "archive" });
          STORE.emit("stu:update", { student: stuRec, from: "enroll" });
        }
        return { ok: true, student: stuRec, studentNo: stuNo, record: a };
      }
    };
  })();

  // ---------- 门户与融媒 CMS 共享数据（对齐 www.hylgxx.net 实测结构，PC cms/* 编辑 → 官网 & 小程序 & 大屏实时同步） ----------
  const S = DATA.SCHOOL;
  const PORTAL = {
    siteConfig: {
      name: S.name,
      shortName: S.shortName,
      english: S.english,
      badge: S.nationalTitle,
      subTitle: S.title,
      motto: "精益求精",
      schoolSpirit: "崇德尚技",
      teachStyle: "厚生乐教",
      studyStyle: "善学笃行",
      philosophy: "品质成就人生，技能改变命运",
      goal: "人品佳、就好业、上大学",
      address: "河源市东环路大学城河源理工学校",
      telEnroll: "0762-3692345 / 3692678（招生咨询及实习反馈）",
      telTrain: "0762-3692301（社会培训与技能认定）",
      icp: "粤ICP备16061726号",
      police: "粤公网安备 44160202000310号",
      domain: "www.hylgxx.net",
      theme: "default", // default | enroll | festive
      showAi: true,
      showVr: true,
      showFloatNotice: false,
      floatNotice: "2027 年秋季招生简章与专业计划已更新，欢迎在线咨询或扫码登记"
    },
    // 首页楼层编排（后台可拖拽/上下移动排序与逐项开关）
    floors: [
      { id: "hero", name: "首屏焦点轮播图", desc: "实景校门与重点宣传大图轮播（支持多套皮肤）", enabled: true, order: 1 },
      { id: "quick", name: "快捷直达条", desc: "招生报名 / VR 看校 / 招生小程序 / 办事指南 / 统一认证 / 校园宣传片", enabled: true, order: 2 },
      { id: "news", name: "新闻动态与公示通知", desc: "左栏图文新闻轮播 + 右栏公示通知（免学费/助学金/实习名单等）", enabled: true, order: 3 },
      { id: "about", name: "走进校园 · 39 年办学", desc: "建校历程、1366 育人文化、实景风貌与办学规模", enabled: true, order: 4 },
      { id: "admission", name: "招生专栏与 5 大专业部", desc: "6 大招生直达入口 + 5 大专业部 26 个专业与培养层次", enabled: true, order: 5 },
      { id: "topics", name: "专题专栏", desc: "虚拟仿真基地验收、国家示范校、教学诊改、省成果奖、名班主任工作室等", enabled: true, order: 6 },
      { id: "eduParty", name: "教学教研 · 党群建设 · 校园文化", desc: "三栏融合展示教研成果、党建团建与校园影音记录", enabled: true, order: 7 },
      { id: "vr", name: "VR 全景看校与校园宣传片", desc: "720° 校园漫游与校方高清宣传片在线点播", enabled: true, order: 8 },
      { id: "channels", name: "快速通道与 9 大科室办事指南", desc: "原 9 大系统 SSO 统一收口 + 各科室办事清单", enabled: true, order: 9 }
    ],
    // 对齐 hylgxx.net 7 大一级栏目 + 17 个二级子栏目
    nav: [
      { key: "home", label: "首页", type: "home", owner: "党政办公室", enabled: true, children: [] },
      { key: "about", label: "学校概况", type: "single", owner: "党政办公室", enabled: true, children: [
        { key: "about-intro", label: "学校简介", enabled: true }, { key: "about-leader", label: "现任领导", enabled: true },
        { key: "about-honor", label: "成果荣誉", enabled: true }, { key: "about-history", label: "发展历程", enabled: true },
        { key: "about-org", label: "组织架构", enabled: true }, { key: "about-fac", label: "设施设备", enabled: true },
        { key: "about-contact", label: "联系方式", enabled: true }
      ] },
      { key: "news", label: "新闻动态", type: "list", owner: "党政办公室", enabled: true, children: [
        { key: "news-campus", label: "校园要闻", enabled: true }, { key: "news-notice", label: "公示通知", enabled: true },
        { key: "news-dept", label: "专业部动态", enabled: true }
      ] },
      { key: "party", label: "党群建设", type: "list", owner: "党政办公室 / 团委", enabled: true, children: [
        { key: "party-work", label: "党务动态", enabled: true }, { key: "party-youth", label: "团委工作", enabled: true }
      ] },
      { key: "admission", label: "招生就业", type: "list", owner: "招生与就业指导科", enabled: true, children: [
        { key: "adm-guide", label: "招生简章", enabled: true }, { key: "adm-major", label: "专业介绍", enabled: true },
        { key: "adm-qa", label: "招生咨询", enabled: true }, { key: "adm-grad", label: "毕业生风采", enabled: true }
      ] },
      { key: "edu", label: "教学教研", type: "list", owner: "教务科", enabled: true, children: [
        { key: "edu-news", label: "教研动态", enabled: true }, { key: "edu-result", label: "教学教研成果", enabled: true },
        { key: "edu-proj", label: "课题申报", enabled: true }, { key: "edu-dl", label: "资料下载", enabled: true }
      ] },
      { key: "culture", label: "校园文化", type: "gallery", owner: "学生科 / 团委", enabled: true, children: [
        { key: "cul-photo", label: "校园掠影", enabled: true }, { key: "cul-role", label: "师生典型", enabled: true },
        { key: "cul-video", label: "影音记录", enabled: true }
      ] }
    ],
    slides: [
      { id: "BN01", tag: "国家级示范中职学校", title: "精益求精 · 品质成就人生，技能改变命运", sub: `河源理工学校坐落于东环路大学城，占地 ${S.areaMu} 亩，设 5 大专业部 26 个专业，打造粤东北职教标杆`, art: "gate", img: "assets/campus-gate.jpg", btns: [["about", "走进校园", "primary"], ["vr", "VR 720°看校", ""], ["video", "观看宣传片", ""]], enabled: true, order: 1 },
      { id: "BN02", tag: "2027 招生专栏", title: "3+4 中本贯通 · 三二分段 · 技能成才立交桥", sub: `${DEPTS.length} 个专业部 · ${S.majors} 个专业 · ${S.enrollItems} 个招生项目，畅通“人品佳、就好业、上大学”成长路径`, art: "3d", img: "assets/campus-3d.jpg", btns: [["admission", "招生简章", "primary"], ["ai", "AI 招生咨询", ""]], enabled: true, order: 2 },
      { id: "BN03", tag: "产教融合", title: "对接河源高新区 · 133 间智慧实训室赋能高技能培养", sub: `与 ${S.partnerCompanies} 家企业深度合作，2027 届 ${DATA.fmt(S.internsOnDuty)} 名学生在岗顶岗实习，毕业生就业率 ${S.employmentRate}%`, art: "lab", img: "assets/campus-lab.jpg", btns: [["topics", "虚拟仿真专栏", "primary"]], enabled: true, order: 3 }
    ],
    // 专题专栏（完整承接 hylgxx.net 现有 5 大专题 + 新增百千万工程）
    topics: [
      { id: "TP01", title: "虚拟仿真实训基地验收专栏", tag: "国家级项目", owner: "实训中心", desc: "集中展示智能制造、工业机器人、新能源汽车三电等虚拟仿真教学资源建设、运行成效与验收佐证材料。", cover: "assets/campus-lab.jpg", articles: 18, enabled: true, home: true, updated: "2026-11-28" },
      { id: "TP02", title: "国家中等职业教育改革发展示范学校建设", tag: "示范校", owner: "党政办公室", desc: "记录学校国家级示范中职建设历程、重点专业群改革方案、特色项目成果与验收评估报告。", cover: "assets/campus-gate.jpg", articles: 42, enabled: true, home: true, updated: "2026-11-15" },
      { id: "TP03", title: "教学诊断与改进专栏", tag: "质量保证", owner: "教务科", desc: "推进“五纵五横一平台”内部质量保证体系建设，实时发布教学诊改报告、专业剖析与课程诊改案例。", cover: "assets/campus-3d.jpg", articles: 29, enabled: true, home: true, updated: "2026-11-20" },
      { id: "TP04", title: "广东省教育教学成果奖申报专栏", tag: "成果奖", owner: "教务科", desc: "展示“岗课赛证”综合育人模式创新、校企双元教材与省级教育教学成果奖申报材料公示。", cover: "assets/campus-lab.jpg", articles: 15, enabled: true, home: true, updated: "2026-11-10" },
      { id: "TP05", title: "河源市骆渊名班主任工作室", tag: "德育标杆", owner: "学生科", desc: "聚焦中职班主任专业成长、德育量化育人实践、家校协同与心理健康教育典型案例分享。", cover: "assets/campus-gate.jpg", articles: 34, enabled: true, home: true, updated: "2026-11-25" },
      { id: "TP06", title: "“百千万工程”职教助农专栏", tag: "服务地方", owner: "商务管理专业部", desc: "发挥直播电商与烹饪食品专业优势，组织学生团队开展河源特色农产品助农直播与乡村技能培训。", cover: "assets/campus-3d.jpg", articles: 12, enabled: true, home: true, updated: "2026-12-02" }
    ],
    // 快速通道（完整承接 hylgxx.net 现有 9 大入口，升级为 SSO 收口可控）
    channels: [
      { id: "CH01", name: "校园系统集成平台", icon: "dashboard-3-line", desc: "统一身份认证进入智慧校园全业务后台", target: "pc:wb/home", sso: true, audience: "校内", enabled: true, order: 1 },
      { id: "CH02", name: "新 OA 办公系统", icon: "government-line", desc: "公文签批、审批流程、会议日程与自定义业务模块", target: "pc:oa/doc", sso: true, audience: "校内", enabled: true, order: 2 },
      { id: "CH03", name: "教务管理系统", icon: "book-open-line", desc: "课表查询、成绩审核、1+X 证书与教学评价", target: "pc:edu/timetable", sso: true, audience: "校内", enabled: true, order: 3 },
      { id: "CH04", name: "招生报名系统", icon: "graduation-cap-line", desc: "自主招生在线登记、录取查询与电子通知书", target: "mp:enroll", sso: false, audience: "公众", enabled: true, order: 4 },
      { id: "CH05", name: "心理健康测评系统", icon: "heart-pulse-line", desc: "学生匿名心理普测与心理中心预约咨询", target: "pc:xg/psy-batch", sso: true, audience: "校内", enabled: true, order: 5 },
      { id: "CH06", name: "校企协同后台（统一权限）", icon: "building-line", desc: "日常由招就科在统一后台代维护；企业协同账号属预算外按需开通权限", target: "pc:intern/company", sso: true, audience: "师生/协同", enabled: true, order: 6 },
      { id: "CH07", name: "数字图书资源", icon: "book-2-line", desc: "馆藏检索、职教电子教材与技能题库", target: "toast:数字图书资源已对接校内统一认证", sso: true, audience: "校内", enabled: true, order: 7 },
      { id: "CH08", name: "家长委员会专栏", icon: "parent-line", desc: "家校协同育人、假条确认与协议监护人签字", target: "mp:parent", sso: false, audience: "公众", enabled: true, order: 8 },
      { id: "CH09", name: "河源理工学术委员会", icon: "award-line", desc: "专业群建设论证、课题评审与教科研动态", target: "pc:edu/contest", sso: true, audience: "校内", enabled: true, order: 9 }
    ],
    friendLinks: [
      { name: "河源市人民政府", url: "https://www.heyuan.gov.cn/" },
      { name: "中华人民共和国教育部", url: "http://www.moe.gov.cn/" },
      { name: "广东省教育厅", url: "https://edu.gd.gov.cn/" },
      { name: "河源市教育局", url: "https://www.heyuan.gov.cn/bmjy/hysjyj/" },
      { name: "河源市民商事务调解中心", url: "#" }
    ],
    articles: [
      { id: "ART01", cat: "新闻动态", title: "互学互鉴 共谋发展——河源技师学院到我校开展工作交流", sum: "双方围绕高水平中职学校建设、产教融合实训基地运营及智慧校园数字化转型开展深入交流与实地观摩。", body: "10 月 29 日上午，兄弟院校领导一行莅临我校参观智慧校园展厅大屏、智能制造实训中心与直播电商基地，并就高水平专业群建设、数字化治理经验进行座谈交流。", from: "党政办公室", author: "刘*明", date: "2026-12-03", img: "assets/campus-gate.jpg", status: "已发布", top: true, channels: ["门户官网", "微信小程序", "PC工作台", "展厅大屏"], logs: ["12-03 09:10 投稿 · 党政办公室", "12-03 10:00 一审通过", "12-03 11:20 二审通过", "12-03 14:00 三审签发上线"] },
      { id: "ART02", cat: "新闻动态", title: "我校举行 2026 年秋季学期技能节暨产教融合成果展", sum: "本届技能节设数控车削、工业机器人编程、新能源汽车检修、直播电商等 18 个赛项，2,100 余名学生参赛。", body: "技能节紧扣 5 大专业部核心技能，邀请河源高新区 30 余家合作企业工程师担任裁判，现场检验“岗课赛证”综合育人成效。", from: "教务科", author: "吴*平", date: "2026-12-01", img: "assets/campus-lab.jpg", status: "已发布", top: false, channels: ["门户官网", "微信小程序"], logs: ["12-01 16:30 三审签发上线"] },
      { id: "ART03", cat: "校园文化", title: "歌以咏志，报以载道——我校举行校歌试唱快闪暨《河源理工学校报》发刊仪式", sum: "围绕“唱响校歌·精益求精”与“文明校园·校报启航”主题，展示“崇德尚技”育人风采。", body: "全校师生齐聚中心广场唱响校歌，首期《河源理工学校报》同步上线学校官网与小程序。", from: "团委", author: "邱*莹", date: "2026-11-28", img: "assets/campus-gate.jpg", status: "已发布", top: false, channels: ["门户官网", "微信小程序"], logs: ["11-28 15:00 三审签发上线"] },
      { id: "ART04", cat: "新闻动态", title: "智能制造专业部与河源高新区精密智造有限公司共建产业学院", sum: "双方围绕五轴数控与工业机器人开展现代学徒制培养，共建企业真实产线实训室。", body: "校企双方签署合作协议，共建现代学徒制订单班，实行校内导师与企业师傅双导师带教。", from: "智能制造专业部", author: "陈*国", date: "2026-11-26", img: "assets/campus-lab.jpg", status: "已发布", top: false, channels: ["门户官网", "微信小程序"], logs: ["11-26 17:10 三审签发上线"] },
      { id: "ART05", cat: "公示通知", title: "河源理工学校 2026–2027 学年秋季学期免学费学生名单公示", sum: "根据国家和广东省中职免学费政策，现将本学期拟享受免学费政策学生名单予以公示，公示期 5 个工作日。", body: "经班级初审、学生科复核，全校符合免学费资助条件学生名单已汇总核验，如有异议请向学生科反映。", from: "学生科", author: "周*敏", date: "2026-11-30", status: "已发布", top: true, expireAt: "2026-12-15", channels: ["门户官网", "微信小程序", "PC工作台"], logs: ["11-30 10:00 三审签发上线"] },
      { id: "ART06", cat: "公示通知", title: "河源理工学校 2026–2027 学年秋季学期国家助学金受助名单公示", sum: "按照公平、公正、公开原则，现将本学期国家助学金初审名单面向全校师生及家长公示。", body: "公示期间如有异议，可通过官网办事指南或电话联系学生科核实。", from: "学生科", author: "周*敏", date: "2026-11-30", status: "已发布", top: false, expireAt: "2026-12-15", channels: ["门户官网", "微信小程序"], logs: ["11-30 11:00 三审签发上线"] },
      { id: "ART07", cat: "公示通知", title: "河源理工学校 2026–2027 学年第一学期顶岗实习合作单位名单公示", sum: `本学期经专业部对口初审与招就科实地考察，确定 ${S.partnerCompanies} 家合规企业纳入实习合作单位名单。`, body: "全部合作企业均已完成营业执照、安全生产资质核验并投保实习责任险，接受学生与家长监督。", from: "招生与就业指导科", author: "谢*军", date: "2026-11-25", status: "已发布", top: false, channels: ["门户官网", "微信小程序"], logs: ["11-25 16:00 三审签发上线"] },
      { id: "ART08", cat: "教学教研", title: "河源理工学校 2026 级各专业人才培养方案公示及诊改研讨", sum: "围绕 5 大专业部 26 个在招专业，全面落实新修订专业教学标准与“岗课赛证”融合课程体系。", body: "各专业教研室结合河源本地产业升级与高职贯通要求，完成 26 个专业人才培养方案修订与专家论证。", from: "教务科", author: "吴*平", date: "2026-11-22", status: "已发布", top: false, channels: ["门户官网"], logs: ["11-22 15:00 三审签发上线"] },
      { id: "ART09", cat: "教学教研", title: "我校举办电子商务专业群高水平建设项目人才培养专题论证会", sum: "邀请行业专家与合作企业代表对直播电商实训课程与“百千万工程”实践模块提出优化建议。", body: "论证会围绕真项目进课堂、校企双导师授课及 1+X 考证融通形成阶段性建设方案。", from: "商务管理专业部", author: "罗*芬", date: "2026-11-18", status: "已发布", top: false, channels: ["门户官网"], logs: ["11-18 14:20 三审签发上线"] },
      { id: "ART10", cat: "党群建设", title: "党建引领高质量发展——学校党委召开高水平中职建设推进专题会", sum: "坚持党建与教育教学深度融合，发挥党员示范岗在技能大赛指导、顶岗实习护航中的先锋作用。", body: "会议强调要把清廉校园建设与教学诊改、安全闭环管理统筹推进，打造省内一流中职示范校。", from: "党政办公室", author: "刘*明", date: "2026-11-27", status: "已发布", top: false, channels: ["门户官网"], logs: ["11-27 17:00 三审签发上线"] },
      { id: "ART11", cat: "党群建设", title: "校团委开展“青春志愿行·技能进社区”家电维修与义诊志愿服务", sum: "电子信息部与艺术教育部 60 余名青年志愿者走进东江社区开展便民维修与康养服务。", body: "同学们用专业技能服务周边居民，累计服务群众 300 余人次，志愿时长实时记入德育成长档案。", from: "团委", author: "邱*莹", date: "2026-11-21", status: "已发布", top: false, channels: ["门户官网", "微信小程序"], logs: ["11-21 16:40 三审签发上线"] },
      { id: "ART12", cat: "公示通知", title: "关于开展 2026 年冬季“助农电商直播”社会实践的通知", sum: "商务管理专业部牵头，面向全校招募直播电商志愿团队，助力河源“百千万工程”。", body: "拟于 12 月中旬依托崇德楼直播实训基地开展河源特色农产品专场直播，请各班于 12 月 8 日前报名。", from: "商务管理专业部", author: "罗*芬", date: "2026-12-04", status: "待二审(党政办)", top: false, channels: ["门户官网", "微信小程序", "PC工作台"], logs: ["12-04 11:20 投稿 · 商务管理专业部", "12-04 14:10 一审通过 · 商务管理专业部主任"] },
      { id: "ART13", cat: "专业部动态", title: "交通旅游专业部新能源汽车三电实训室完成安全升级验收", sum: "新增 380V 高压断电保护联锁与在线安全准入考核终端。", body: "升级后学生在小程序通过高压安全准入考试方可刷卡入室实训，进一步提升实训教学安全系数。", from: "交通旅游专业部", author: "邓*勇", date: "2026-12-04", status: "待三审(校领导)", top: false, channels: ["门户官网", "微信小程序", "展厅大屏"], logs: ["12-04 09:05 投稿 · 交通旅游专业部", "12-04 10:15 一审通过 · 系部主任", "12-04 13:40 二审通过 · 党政办宣传干事"] },
      { id: "ART14", cat: "公示通知", title: "关于 2026 年秋季学期期末考试及实训周安排的通知", sum: "第 19 周为全校期末考核周，请各教学部门提前完成成绩录入准备。", body: "各任课教师须于考核结束后 3 日内通过智慧校园 PC 或小程序录入成绩，经系部初审、教务科终审后向学生及家长发布。", from: "教务科", author: "吴*平", date: "2026-12-04", status: "待一审(部门)", top: false, channels: ["门户官网", "微信小程序", "PC工作台"], logs: ["12-04 15:30 投稿 · 教务科"] }
    ],
    deptIntros: {
      "智能制造专业部": { alias: "智能制造系", intro: "聚焦河源高新区先进装备与智能制造产业，建有五轴加工中心、工业机器人等 32 间专业实训室，开设数控技术应用 3+4 中本贯通班。", highlight: "省高水平专业群 · 3+4 中本贯通" },
      "电子信息专业部": { alias: "电子信息系", intro: "围绕新一代电子信息、物联网与低空经济，拥有无人机装调、物联网综合、网络运维实训基地，与中兴新支点、华达等企业深度合作。", highlight: "3+4 中本贯通 · 无人机特色" },
      "交通旅游专业部": { alias: "交通旅游 / 汽修系", intro: "覆盖新能源汽车运用与维修、汽车车身修复、高星级饭店运营与中餐烹饪，建有比亚迪合作新能源实训中心与星级烹饪工坊。", highlight: "新能源汽车产教融合基地" },
      "商务管理专业部": { alias: "商务 / 工商管理系", intro: "服务现代商贸与“百千万工程”助农电商，建有直播电商实训中心与京东物流校企合作实训仓，推行“真商品、真直播、真运营”教学。", highlight: "电商直播实训基地 · 现代物流" },
      "艺术教育专业部": { alias: "艺术教育系", intro: "深耕幼儿保育、艺术设计、建筑装饰与智慧健康养老服务，多项三二分段对接省内高职名校，毕业生升学与就业双向畅通。", highlight: "5 个三二分段专业 · 康养新赛道" }
    },
    guides: [
      { id: "GD01", name: "党政办公室", icon: "government-line", place: "行政楼 2 楼", items: [["公文收发与用印申请", "OA 线上办理", "1 个工作日"], ["门户投稿与三审三校", "PC 门户与融媒", "1 个工作日"], ["信息公开申请", "线上提交", "15 个工作日"]] },
      { id: "GD02", name: "教务科", icon: "book-open-line", place: "行政楼 3 楼", items: [["成绩证明 / 在读证明", "小程序申请", "2 个工作日"], ["补考与重修报名", "小程序申请", "按通知时间"], ["1+X 证书报名", "小程序申请", "按批次"]] },
      { id: "GD03", name: "学生科", icon: "user-star-line", place: "行政楼 1 楼", items: [["请假（超过 5 天）终审", "小程序电子假条", "1 个工作日"], ["学生证补办", "现场办理", "3 个工作日"], ["资助与免学费核验", "小程序申请", "按批次"]] },
      { id: "GD04", name: "招生与就业指导科", icon: "graduation-cap-line", place: "行政楼 1 楼", items: [["招生咨询", "0762-3692345 / 在线咨询", "当日"], ["企业入驻与岗位备案", "企业 Web 端提交", "2 个工作日"], ["三方协议线上签约备案", "多端电子签章", "3 个工作日"]] },
      { id: "GD05", name: "实训中心", icon: "settings-5-line", place: "实训中心 1 楼", items: [["实训室预约", "小程序 / PC 预约", "即时"], ["安全准入考试", "小程序在线考试", "即时"], ["实训设备报修", "扫码报修", "3 小时内响应"]] },
      { id: "GD06", name: "总务科", icon: "tools-line", place: "行政楼 1 楼", items: [["校园设施报修", "小程序扫码报修", "3 小时内响应"], ["安全隐患上报", "随手拍", "当日处置"], ["场地借用", "OA 申请", "2 个工作日"]] },
      { id: "GD07", name: "财务室", icon: "wallet-3-line", place: "行政楼 2 楼", items: [["缴费查询与电子票据", "小程序查询", "即时"], ["报销业务", "财务系统", "5 个工作日"], ["退费申请", "现场办理", "10 个工作日"]] },
      { id: "GD08", name: "培训科", icon: "presentation-line", place: "实训楼 4 楼", items: [["社会培训报名", "0762-3692301 / 线上", "按班次"], ["职业技能等级认定", "线上报名", "按批次"], ["培训证明开具", "现场办理", "2 个工作日"]] },
      { id: "GD09", name: "团委", icon: "flag-line", place: "崇德楼 1 楼", items: [["志愿服务时长认定", "小程序申报", "5 个工作日"], ["社团成立与年审", "现场提交", "按学期"], ["团员组织关系转接", "线上办理", "5 个工作日"]] }
    ],
    vrSpots: [
      { id: "VR01", name: "校南门广场", x: 180, building: "校门及中轴草坪", hotspots: "校名石碑、人脸识别闸机通道、迎宾屏", enabled: true },
      { id: "VR02", name: "行政楼 · 图书馆", x: 660, building: "行政综合楼", hotspots: "一站式师生服务中心、数字阅览大厅", enabled: true },
      { id: "VR03", name: "实训中心", x: 1180, building: "尚技楼 / 实训楼", hotspots: "五轴数控实训室、工业机器人、新能源汽车三电实训室", enabled: true },
      { id: "VR04", name: "教学区", x: 1700, building: "崇德楼 / 明德楼", hotspots: "智慧教室、直播电商实训基地、心理咨询室", enabled: true },
      { id: "VR05", name: "学生宿舍区", x: 2140, building: "1–6 栋宿舍", hotspots: "宿舍人脸门禁、洗衣房、生活服务区", enabled: true }
    ],
    aiQa: [
      { id: "QA01", k: "majors", q: "学校开设哪些专业？", keywords: "专业,学什么,开设", answer: `学校设 ${DEPTS.length} 个专业部、${S.majors} 个专业，共 ${S.enrollItems} 个招生项目：智能制造、电子信息、交通旅游、商务管理、艺术教育五大专业部，可在官网“专业设置”栏目查看各专业培养层次。`, hits: 428, enabled: true },
      { id: "QA02", k: "fee", q: "学费和资助政策是怎样的？", keywords: "学费,费用,收费,资助,助学金,多少钱", answer: "全日制中职学生按国家和广东省中职免学费政策执行，三二分段、3+4 中本贯通在中职阶段同样适用。住宿费、教材费按物价部门核定标准收取；符合条件可申请国家助学金及校级奖学金。", hits: 392, enabled: true },
      { id: "QA03", k: "dorm", q: "住宿条件怎么样？", keywords: "住宿,宿舍,住校,寝室", answer: `学校有学生宿舍 ${S.dormBuildings} 栋、${S.dormRooms} 间，住校生约 ${DATA.fmt(S.boarders)} 人。实行宿管员 24 小时值班、门禁考勤与归寝提醒，家长可在小程序实时查看孩子进出与归寝记录。`, hits: 285, enabled: true },
      { id: "QA04", k: "path", q: "3+4 和三二分段有什么区别？", keywords: "3+4,三二,分段,贯通,升学,本科,大专,高职", answer: "3+4 中本贯通为“中职 3 年 + 本科 4 年”，开设数控技术应用、电子技术应用；三二分段为“中职 3 年 + 高职 2 年”，覆盖 10 个重点专业，均通过中考志愿择优录取。", hits: 314, enabled: true },
      { id: "QA05", k: "flow", q: "录取流程和咨询电话是什么？", keywords: "录取,流程,报名,怎么报,分数,志愿,报到,电话,地址", answer: `1. 中考志愿填报或自主招生登记；2. 择优录取并领取电子录取通知书；3. 按期报到分班。招生咨询与实习反馈电话：0762-3692345 / 3692678，校址：河源市东环路大学城。`, hits: 261, enabled: true }
    ]
  };

  // ---------- 展厅多大屏与宣传片总控共享数据（PC cms/media 与 领导驾驶舱/官网影音 实时联动） ----------
  const SCREEN = {
    defaultScheme: "A", // A: 3D航拍生态总览 | B: 3D实景+监控物联 | C: 迎宾宣传剧场
    welcomeEnabled: false,
    welcomeOrg: "兄弟院校及上级领导考察团",
    welcomeText: "热烈欢迎 各位领导与兄弟院校同仁莅临河源理工学校考察指导",
    autoTour: false,
    tourSeconds: 20,
    privacyMask: false,
    activeVideoId: "VID01",
    videos: [
      {
        id: "VID01", title: "精益求精 · 河源理工学校高水平中职建设宣传片", duration: "01:02", tag: "校形象片", cover: "assets/campus-gate.jpg", isDefault: true,
        voice: "男播音（新闻专题）", bgm: "epic",
        summary: "全景呈现学校 39 年办学积淀、东江教育城 600 亩现代化校园风貌与“品质成就人生，技能改变命运”育人成果。",
        chapters: [
          { t: "00:00", title: "校门启幕 · 三十九载职教初心", img: "assets/campus-gate.jpg", audio: "assets/audio/vid01_0.mp3", cap: "河源理工学校创办于 1987 年，坐落于东环路大学城，占地 600 亩，是国家中等职业教育改革发展示范学校。" },
          { t: "00:15", title: "智慧鸟瞰 · 五大专业部协同布局", img: "assets/campus-3d.jpg", audio: "assets/audio/vid01_1.mp3", cap: "20.3 万㎡现代化建筑群，133 间高标准实训室与 12 个校内实训基地有序衔接，服务河源先进制造业高质量发展。" },
          { t: "00:31", title: "产教融合 · 真实产线进校园", img: "assets/campus-lab.jpg", audio: "assets/audio/vid01_2.mp3", cap: "与 126 家企业共建产业学院与订单班，五轴数控、工业机器人、新能源汽车三电实训，全面对接河源高新区岗位标准。" },
          { t: "00:47", title: "技能成才 · 人品佳、就好业、上大学", img: "assets/campus-gate.jpg", audio: "assets/audio/vid01_3.mp3", cap: "秉承精益求精校训，3+4 中本贯通与三二分段畅通升学路，毕业生去向落实率达 96.4%，实现人品佳、就好业、上大学。" }
        ]
      },
      {
        id: "VID02", title: "产教融合 · 河源高新区现代学徒制纪实", duration: "00:35", tag: "产教融合", cover: "assets/campus-lab.jpg", isDefault: false,
        voice: "男播音（新闻专题）", bgm: "tech",
        summary: "记录智能制造、电子信息与新能源专业学生在企业真实车间跟岗实训与双导师带教日常。",
        chapters: [
          { t: "00:00", title: "双导师带教 · 车间里的第一课", img: "assets/campus-lab.jpg", audio: "assets/audio/vid02_0.mp3", cap: "企业工程师与校内指导教师联合授课，实现实训安全准入、过程打卡与 AI 风险护航全闭环。" },
          { t: "00:17", title: "高新区联动 · 1,842 名学子在岗成长", img: "assets/campus-3d.jpg", audio: "assets/audio/vid02_1.mp3", cap: "覆盖精密智造、比亚迪新能源、中兴新支点等 126 家合作企业，专业对口率达 84.2%。" }
        ]
      },
      {
        id: "VID03", title: "技能大赛高光集锦 · 匠心筑梦", duration: "00:30", tag: "竞赛成果", cover: "assets/campus-lab.jpg", isDefault: false,
        voice: "男播音（新闻专题）", bgm: "epic",
        summary: "回顾我校代表队在广东省及河源市职业院校技能大赛中斩获 36 项省级奖、128 项市级奖的拼搏瞬间。",
        chapters: [
          { t: "00:00", title: "赛场砺剑 · 精益求精", img: "assets/campus-lab.jpg", audio: "assets/audio/vid03_0.mp3", cap: "以赛促教、以赛促学，1+X 职业技能等级证书持证率达 78.6%。" },
          { t: "00:15", title: "荣耀时刻 · 领奖台上的河源理工人", img: "assets/campus-gate.jpg", audio: "assets/audio/vid03_1.mp3", cap: "累计荣获省级以上技能大赛奖项 36 项、市级奖项 128 项，在全市持续保持领先。" }
        ]
      },
      {
        id: "VID04", title: "“百千万工程”助农电商直播专题片", duration: "00:34", tag: "服务地方", cover: "assets/campus-3d.jpg", isDefault: false,
        voice: "女播音（温暖人文）", bgm: "warm",
        summary: "商务管理专业部师生依托崇德楼直播实训基地，开展河源米粉、紫金蝉茶等特色农产品助农直播。",
        chapters: [
          { t: "00:00", title: "真商品 · 真直播 · 服务河源乡村振兴", img: "assets/campus-3d.jpg", audio: "assets/audio/vid04_0.mp3", cap: "商务管理专业部师生把课堂搬到助农一线，年累计开展助农直播超 120 场，服务河源乡村振兴。" },
          { t: "00:18", title: "产训一体 · 校政企协同赋能", img: "assets/campus-gate.jpg", audio: "assets/audio/vid04_1.mp3", cap: "打造可复制、可推广的职业教育服务“百千万工程”特色样板。" }
        ]
      }
    ],
    cameras: [
      { id: "CAM01", name: "校南门广场 · 人脸闸机", zone: "南门闸机", img: "assets/campus-gate.jpg", status: "在线", metric: "今日通行 12,680 人次", alert: false },
      { id: "CAM02", name: "尚技楼 · 智能制造实训基地", zone: "实训中心", img: "assets/campus-lab.jpg", status: "在线", metric: "在训 1,420 人 · 准入核验正常", alert: false },
      { id: "CAM03", name: "崇德楼 · 教学主干道", zone: "教学区", img: "assets/campus-3d.jpg", status: "在线", metric: "今日到课率 97.6%", alert: false },
      { id: "CAM04", name: "学生宿舍 1–6 栋入口", zone: "学生宿舍区", img: "assets/campus-3d.jpg", status: "预警", metric: "昨日归寝 99.2% · 1 人待核", alert: true },
      { id: "CAM05", name: "标准田径运动场", zone: "运动场", img: "assets/campus-3d.jpg", status: "在线", metric: "体育课 4 个班在场", alert: false },
      { id: "CAM06", name: "学生食堂 · 明厨亮灶", zone: "学生食堂", img: "assets/campus-gate.jpg", status: "在线", metric: "今日就餐 8,960 人次 · 卫检正常", alert: false }
    ]
  };

  // ---------- 校企通讯录、内聊与群组共享数据（PC intern/comm 与 小程序通讯录/校企通讯实时互通） ----------
  const IM_MANAGERS = [
    { id: "MGR01", name: "陈*民", dept: "校长室", role: "校长", phone: "139****1001", ext: "0762-3692101", kind: "manager" },
    { id: "MGR02", name: "林*华", dept: "副校长室", role: "分管教学副校长", phone: "139****1002", ext: "0762-3692102", kind: "manager" },
    { id: "MGR03", name: "刘*明", dept: "党政办公室", role: "主任", phone: "138****2103", ext: "0762-3692108", kind: "manager" },
    { id: "MGR04", name: "吴*平", dept: "教务科", role: "科长", phone: "138****2105", ext: "0762-3692115", kind: "manager" },
    { id: "MGR05", name: P.officer.name, dept: "学生科", role: "科长", phone: "137****2108", ext: "0762-3692120", kind: "manager" },
    { id: "MGR06", name: "谢*军", dept: "招生与就业指导科", role: "科长", phone: "139****2112", ext: "0762-3692345", kind: "manager" },
    { id: "MGR07", name: "叶*", dept: "招生与就业指导科", role: "实习指导专干", phone: "136****2116", ext: "0762-3692678", kind: "manager" },
    { id: "MGR08", name: "王*强", dept: "实训中心", role: "主任", phone: "138****2121", ext: "0762-3692136", kind: "manager" },
    { id: "MGR09", name: "张*华", dept: "总务科", role: "科长", phone: "137****2125", ext: "0762-3692140", kind: "manager" },
    { id: "MGR10", name: "李*梅", dept: "财务室", role: "主任", phone: "135****2129", ext: "0762-3692150", kind: "manager" },
    { id: "MGR11", name: "陈*工", dept: "信息中心", role: "主任", phone: "139****2133", ext: "0762-3692160", kind: "manager" },
    { id: "MGR12", name: "何*", dept: "心理健康教育中心", role: "负责人", phone: "136****2138", ext: "0762-3692172", kind: "manager" },
    { id: "MGR13", name: "陈*国", dept: "智能制造专业部", role: "专业部主任", phone: "138****3101", ext: "0762-3692201", kind: "manager" },
    { id: "MGR14", name: "邓*勇", dept: "交通旅游专业部", role: "专业部主任", phone: "137****3102", ext: "0762-3692202", kind: "manager" },
    { id: "MGR15", name: "罗*芬", dept: "商务管理专业部", role: "专业部主任", phone: "139****3103", ext: "0762-3692203", kind: "manager" }
  ];

  const IM_CORE_TEACHERS = [
    { id: P.headTeacher.no, no: P.headTeacher.no, name: P.headTeacher.name, dept: P.headTeacher.dept, role: "班主任 · 数控车削编程", course: "数控车削编程", title: "高级讲师", phone: P.headTeacher.phone, kind: "teacher", isHead: true },
    { id: "T2020041", no: "T2020041", name: "陈*强", dept: "智能制造专业部", role: "任课教师 · 数控加工工艺", course: "数控加工工艺", title: "讲师", phone: "138****5509", kind: "teacher" },
    { id: "T2017016", no: "T2017016", name: "李*文", dept: "智能制造专业部", role: "任课教师 · 机械制图 / 公差配合", course: "机械制图 / 公差配合", title: "高级讲师", phone: "138****4129", kind: "teacher" },
    { id: "T2018032", no: "T2018032", name: "黄*婷", dept: "公共基础课部", role: "任课教师 · 语文", course: "语文", title: "讲师", phone: "137****6603", kind: "teacher" },
    { id: "T2016044", no: "T2016044", name: "邓*", dept: "公共基础课部", role: "任课教师 · 数学", course: "数学", title: "高级讲师", phone: "139****2084", kind: "teacher" },
    { id: "T2019051", no: "T2019051", name: "谢*雅", dept: "公共基础课部", role: "任课教师 · 英语", course: "英语", title: "讲师", phone: "135****9317", kind: "teacher" },
    { id: "T2015019", no: "T2015019", name: "罗*辉", dept: "智能制造专业部", role: "任课教师 · CAD/CAM 应用", course: "CAD/CAM 应用", title: "高级实习指导教师", phone: "138****7452", kind: "teacher" },
    { id: "T2014027", no: "T2014027", name: "钟*明", dept: "实训中心", role: "任课教师 · 数控铣削实训", course: "数控铣削实训", title: "高级实习指导教师", phone: "136****5198", kind: "teacher" },
    { id: "T2018065", no: "T2018065", name: "王*健", dept: "智能制造专业部", role: "任课教师 · 五轴加工技术", course: "五轴加工技术", title: "工程师", phone: "139****3816", kind: "teacher" },
    { id: "T2016078", no: "T2016078", name: "曾*强", dept: "公共基础课部", role: "任课教师 · 体育与健康", course: "体育与健康", title: "讲师", phone: "137****8540", kind: "teacher" },
    { id: "T2017083", no: "T2017083", name: "何*平", dept: "公共基础课部", role: "任课教师 · 思想政治", course: "思想政治", title: "讲师", phone: "138****1162", kind: "teacher" },
    { id: "T2019092", no: "T2019092", name: "温*", dept: "电子信息专业部", role: "任课教师 · 电工电子基础", course: "电工电子基础", title: "讲师", phone: "135****6471", kind: "teacher" }
  ];

  const IM_MENTORS = [
    { id: "ENT_WANG", name: P.mentor.name, dept: P.mentor.company, role: "企业带教导师 · 精密加工车间", phone: P.mentor.phone, kind: "mentor" },
    { id: "ENT_LI", name: "李师傅", dept: "比亚迪河源新能源基地", role: "企业带教导师 · 三电产线", phone: "136****6812", kind: "mentor" },
    { id: "ENT_ZHENG", name: "郑经理", dept: "中兴通讯河源基地", role: "校企对接负责人 · 硬件测试", phone: "138****4490", kind: "mentor" },
    { id: "ENT_LIU", name: "刘工", dept: "河源卓翼科技精密制造有限公司", role: "企业带教导师 · SMT 产线", phone: "139****5317", kind: "mentor" },
    { id: "ENT_ZHOU", name: "周主管", dept: "景旺电子河源制造中心", role: "企业带教导师 · 品质工程", phone: "137****8145", kind: "mentor" },
    { id: "ENT_CHEN", name: "陈经理", dept: "河源万绿湖希尔顿欢朋酒店", role: "校企导师 · 房务与餐饮部", phone: "135****9204", kind: "mentor" }
  ];

  const IM_CLASS_CACHE = {};
  function imClassStudents(clsName) {
    if (IM_CLASS_CACHE[clsName]) return IM_CLASS_CACHE[clsName];
    const clsObj = CLASSES.find(c => c.name === clsName) || { name: clsName, dept: "智能制造专业部", size: 42 };
    let seed = 7919;
    for (let i = 0; i < clsName.length; i++) seed = (seed * 31 + clsName.charCodeAt(i)) >>> 0;
    const r = makeRng(seed);
    const list = [];
    const seen = new Set();
    const pushStu = s => {
      if (!s || seen.has(s.no)) return;
      seen.add(s.no);
      list.push({
        id: s.no, no: s.no, name: s.name, cls: clsName, dept: s.dept || clsObj.dept,
        dorm: s.dorm || "走读", phone: s.phone || DATA.maskPhone(r),
        parentPhone: s.parentPhone || (s.no === P.student.no ? P.parent.phone : DATA.maskPhone(r)),
        status: s.status || "在校", role: `${clsName} 学生`, kind: "student"
      });
    };
    if (clsName === P.student.cls) {
      pushStu({ no: P.student.no, name: P.student.name, dept: P.student.dept, dorm: P.student.dorm, phone: P.student.phone, parentPhone: P.parent.phone, status: "在岗实习" });
      pushStu({ no: "2024010322", name: "陈*豪", dept: P.student.dept, dorm: "5栋402", phone: "136****8912", parentPhone: "139****4201", status: "在岗实习" });
      pushStu({ no: "2024010307", name: "刘*涵", dept: P.student.dept, dorm: "5栋404", phone: "137****5534", parentPhone: "138****7610", status: "在校" });
    }
    DATA.STUDENTS.filter(s => s.cls === clsName).forEach(pushStu);
    const target = Math.min(clsObj.size || 36, 18);
    let idx = 1;
    while (list.length < target && idx < 80) {
      const no = `20${clsName.slice(0, 2)}${String((seed % 89) + 10).padStart(2, "0")}${String(idx * 3 + 1).padStart(4, "0")}`;
      idx++;
      if (seen.has(no)) continue;
      pushStu({
        no, name: maskName(genName(r)), dept: clsObj.dept,
        dorm: r.chance(0.75) ? `${r.int(1, 6)}栋${r.int(2, 5)}${String(r.int(1, 16)).padStart(2, "0")}` : "走读",
        phone: DATA.maskPhone(r), parentPhone: DATA.maskPhone(r),
        status: clsName.startsWith("24") ? (r.chance(0.8) ? "在岗实习" : "在校") : "在校"
      });
    }
    IM_CLASS_CACHE[clsName] = list;
    return list;
  }

  function imAllTeachers() {
    const out = [];
    const seen = new Set();
    IM_CORE_TEACHERS.forEach(t => { seen.add(t.name + "|" + t.dept); out.push(t); });
    DATA.TEACHERS.forEach(t => {
      const k = t.name + "|" + t.org;
      if (seen.has(k)) return;
      seen.add(k);
      out.push({ id: t.no, no: t.no, name: t.name, dept: t.org, role: `${t.post} · ${t.title}`, title: t.title, phone: t.phone, kind: "teacher" });
    });
    return out;
  }

  const IM_THREADS = [
    {
      id: "IM01", type: "group", title: "24数控1班 · 校企实习指导群", kind: "校企实习群", creator: P.headTeacher.name,
      memberCount: 48, members: ["陈*华（班主任）", "王主管（企业导师）", "谢*军（招就科）", "林*宇（学生）", "陈*豪（学生）", "刘*涵（学生）", "等 48 人"],
      unread: 2, lastTime: "今天 10:12",
      msgs: [
        { who: "指导老师 · 陈*华", time: "昨天 17:30", mine: false, text: "各位同学请注意，第 14 周实习周记请于周五 20:00 前提交，同时完成中期在线测评。" },
        { who: "企业导师 · 王主管", time: "今天 09:05", mine: false, text: "收到，本周车间排班已调整完毕，林*宇等同学五轴实训操作很规范，安全考勤全员达标。" },
        { who: "学生 · 林*宇", time: "今天 10:12", mine: false, text: "收到老师和师傅！我上午已完成对刀实操，今晚提交第 14 周实习周记。" }
      ]
    },
    {
      id: "IM02", type: "group", title: "智能制造专业部 · 教学与实习联动群", kind: "教研工作群", creator: "陈*国",
      memberCount: 18, members: ["陈*国（专业部主任）", "陈*华（班主任）", "陈*强（任课教师）", "李*文（机械制图）", "罗*辉（CAD/CAM）", "钟*明（实训中心）", "谢*军（招就科）"],
      unread: 1, lastTime: "今天 10:30",
      msgs: [
        { who: "招就科 · 谢*军", time: "昨天 14:00", mine: false, text: "请各班指导老师与企业对接人核对 11 月实习考勤表及补贴发放回执。" },
        { who: "智能制造专业部 · 陈*国", time: "今天 10:30", mine: false, text: "我部 3 个实习班级均已完成核对，周四下午教研会同步总结。" }
      ]
    },
    {
      id: "IM03", type: "group", title: "24数控1班 · 班级师生交流群", kind: "班级群", creator: P.headTeacher.name,
      memberCount: 54, members: ["陈*华（班主任）", "李*文（机械制图）", "黄*婷（语文）", "邓*（数学）", "谢*雅（英语）", "林*宇（学生）", "等 54 人"],
      unread: 0, lastTime: "今天 08:50",
      msgs: [
        { who: "班主任 · 陈*华", time: "今天 08:50", mine: false, text: "请同学们核对本学期期末考核与技能实训排班表，有疑问直接在群里或私聊任课老师。" }
      ]
    },
    {
      id: "IM04", type: "dm", title: P.headTeacher.name, kind: "私聊", peerId: P.headTeacher.no, peerName: P.headTeacher.name,
      peerRole: "24数控1班 班主任", peerDept: P.headTeacher.dept, peerPhone: P.headTeacher.phone,
      memberCount: 2, members: [P.headTeacher.name, P.student.name], unread: 0, lastTime: "今天 11:20",
      msgs: [
        { who: "班主任 · 陈*华", time: "今天 11:20", mine: false, text: "近期工作强度与宿舍作息都正常吗？有需要随时校内私聊或直接电话联系我。" }
      ]
    },
    {
      id: "IM05", type: "dm", title: P.student.name, kind: "私聊", peerId: P.student.no, peerName: P.student.name,
      peerRole: "24数控1班 学生", peerDept: P.student.dept, peerPhone: P.student.phone,
      memberCount: 2, members: [P.student.name, P.headTeacher.name], unread: 0, lastTime: "今天 12:15",
      msgs: [
        { who: "指导老师 · 陈*华", time: "今天 08:55", mine: true, text: "林*宇同学，本周五轴实训进度和住宿情况怎么样？" },
        { who: "学生 · 林*宇", time: "今天 12:15", mine: false, text: "老师放心，王主管教得很细心，每天 8 小时白班作息规律。" }
      ]
    },
    {
      id: "IM06", type: "dm", title: P.mentor.name, kind: "私聊", peerId: "ENT_WANG", peerName: P.mentor.name,
      peerRole: "企业带教导师", peerDept: P.mentor.company, peerPhone: P.mentor.phone,
      memberCount: 2, members: [P.mentor.name, P.headTeacher.name], unread: 1, lastTime: "昨天 16:40",
      msgs: [
        { who: "企业导师 · 王主管", time: "昨天 16:40", mine: false, text: "陈老师好，下周二企业安排特种设备安全复训，烦请学校端协助提醒同学准时参加。" }
      ]
    }
  ];

  let imGroupSeq = 7;
  const IM = {
    threads: IM_THREADS,
    managers: IM_MANAGERS,
    mentors: IM_MENTORS,
    allTeachers: imAllTeachers,
    classStudents: imClassStudents,
    studentDirectory(stuNo) {
      const stu = DATA.STUDENTS.find(s => s.no === stuNo) || { no: P.student.no, name: P.student.name, cls: P.student.cls, dept: P.student.dept, phone: P.student.phone };
      const clsName = stu.cls || P.student.cls;
      const headTeacher = IM_CORE_TEACHERS[0];
      const subjectTeachers = IM_CORE_TEACHERS.slice(1);
      const classmates = imClassStudents(clsName).filter(s => s.no !== stu.no);
      const mentors = IM_MENTORS.slice(0, 2);
      return { me: stu, clsName, headTeacher, subjectTeachers, classmates, mentors, canCreateGroup: false };
    },
    staffDirectory(opts = {}) {
      const { personaKey = "all", level = "school", dept = "", cls = "", company = "", isTeacher = false, isHeadTeacher = false } = opts;
      const managers = IM_MANAGERS;
      const teachers = imAllTeachers();
      let rawClasses = [];
      let scopeLabel = "全校教职工、管理人员及全校班级学生";
      if (company) {
        scopeLabel = `本企业带教实习生及对应学校指导老师（${company}）`;
        rawClasses = ["24数控1班", "24数控2班", "24机电1班", "24模具1班"].map(name => {
          const c = CLASSES.find(x => x.name === name) || { name, dept: "智能制造专业部", major: "数控技术应用", grade: "2024级", headTeacher: "陈*华", size: 42 };
          return { ...c, courseRole: "企业带教来源班级" };
        });
      } else if (isTeacher || isHeadTeacher || level === "class" || personaKey === "ht" || personaKey === "teacher") {
        const myCls = cls || P.headTeacher.cls;
        const taught = [
          { name: myCls, courseRole: isHeadTeacher || personaKey === "ht" ? "班主任 · 授课：数控车削编程" : "授课班级 · 数控加工工艺" },
          { name: "24数控2班", courseRole: "授课班级 · 数控车削编程" },
          { name: "25数控1班", courseRole: "授课班级 · 数控车削编程" }
        ];
        scopeLabel = isHeadTeacher || personaKey === "ht"
          ? `全校教师、管理人员 + 所管理/授课的 ${taught.length} 个班级及学生`
          : `全校教师、管理人员 + 所授课的 ${taught.length} 个班级及学生`;
        rawClasses = taught.map(item => {
          const c = CLASSES.find(x => x.name === item.name) || { name: item.name, dept: "智能制造专业部", major: "数控技术应用", grade: "20" + item.name.slice(0, 2) + "级", headTeacher: P.headTeacher.name, size: 44 };
          return { ...c, courseRole: item.courseRole };
        });
      } else if (level === "dept" && dept) {
        scopeLabel = `全校教师、管理人员 + ${dept}全部班级及学生`;
        rawClasses = CLASSES.filter(c => c.dept === dept).map(c => ({ ...c, courseRole: `${dept.replace("专业部", "")} · 班主任 ${c.headTeacher}` }));
      } else {
        const pin = ["24数控1班", "24数控2班", "25数控1班", "24汽修2班"];
        const pinned = pin.map(n => CLASSES.find(c => c.name === n)).filter(Boolean);
        const rest = CLASSES.filter(c => !pin.includes(c.name));
        rawClasses = pinned.concat(rest).map(c => ({ ...c, courseRole: `${c.deptShort} · 班主任 ${c.headTeacher}` }));
      }
      const classes = rawClasses.map(c => ({ ...c, students: imClassStudents(c.name) }));
      return { scopeLabel, managers, teachers, classes, mentors: IM_MENTORS, canCreateGroup: !company };
    },
    openOrCreateDm(contact, actor = "当前用户") {
      if (!contact) return IM_THREADS[0];
      const hit = IM_THREADS.find(t => t.type === "dm" && ((contact.id && t.peerId === contact.id) || t.peerName === contact.name));
      if (hit) { hit.unread = 0; return hit; }
      const th = {
        id: "DM" + String(++imGroupSeq).padStart(2, "0"),
        type: "dm", title: contact.name, kind: "私聊",
        peerId: contact.id || contact.no || contact.name,
        peerName: contact.name,
        peerRole: contact.role || contact.kind || "校内联系人",
        peerDept: contact.dept || contact.org || contact.cls || "",
        peerPhone: contact.phone || "138****0000",
        memberCount: 2, members: [contact.name, actor], unread: 0, lastTime: "刚刚",
        msgs: [
          { who: "系统提示", time: "刚刚", system: true, text: `已建立与 ${contact.name}（${contact.role || contact.dept || "联系人"}）的校内即时会话，也可通过上方「手机联系」快速致电。` }
        ]
      };
      IM_THREADS.unshift(th);
      if (window.STORE) STORE.emit("im:group", { thread: th, actor });
      return th;
    },
    createGroup({ title, kind = "班级群", creator = P.headTeacher.name, members = [], memberCount = 0, desc = "" }) {
      const cleanMembers = [...new Set([`${creator}（群主）`, ...members.filter(Boolean)])];
      const count = Math.max(memberCount || 0, cleanMembers.length);
      const th = {
        id: "GRP" + String(++imGroupSeq).padStart(2, "0"),
        type: "group", title: title.trim(), kind, creator,
        memberCount: count, members: cleanMembers, unread: 0, lastTime: "刚刚",
        msgs: [
          { who: "系统通知", time: "刚刚", system: true, text: `${creator} 创建了「${title.trim()}」（${kind}，共 ${count} 人）${desc ? " · 群公告：" + desc : ""}` }
        ]
      };
      IM_THREADS.unshift(th);
      if (window.STORE) {
        STORE.log(creator, "创建校企通讯群组", `${th.title}（${kind} · ${count} 人）`);
        STORE.emit("im:group", { thread: th, actor: creator });
      }
      return th;
    },
    addMembers(threadId, newMembers = [], actor = P.headTeacher.name) {
      const th = IM_THREADS.find(t => t.id === threadId && t.type === "group");
      if (!th || !newMembers.length) return th;
      const added = [];
      newMembers.forEach(m => {
        if (m && !th.members.includes(m)) { th.members.push(m); added.push(m); }
      });
      if (added.length) {
        th.memberCount += added.length;
        th.lastTime = "刚刚";
        th.msgs.push({ who: "系统通知", time: "刚刚", system: true, text: `${actor} 邀请了 ${added.slice(0, 4).join("、")}${added.length > 4 ? ` 等 ${added.length} 人` : ""} 加入群组` });
        if (window.STORE) {
          STORE.log(actor, "群组添加成员", `${th.title} +${added.length} 人`);
          STORE.emit("im:group", { thread: th, actor });
        }
      }
      return th;
    },
    sendMessage(threadId, { who = "当前用户", text = "", mine = true, fromRole = "pc" }) {
      const th = IM_THREADS.find(t => t.id === threadId);
      const clean = (text || "").trim();
      if (!th || !clean) return null;
      const msg = { who, time: "刚刚", mine, fromRole, text: clean };
      th.msgs.push(msg);
      th.lastTime = "刚刚";
      if (window.STORE) {
        STORE.log(who, "发送校企即时消息", `${th.title}：${clean.slice(0, 28)}`);
        STORE.emit("im:msg", { threadId: th.id, thread: th, msg });
      }
      return msg;
    }
  };

  window.DOMAIN = { LEAVES, ALERTS, MORAL_RULES, MORAL_RECORDS, COMPANIES, RISKS, LABS, REPAIRS, REPAIR_CATS, NOTICES, JOBS, APPLICATIONS, AGREEMENTS, REASSIGN_REQS, INTERN_SCORES, CLASSROOMS, CLASSROOM_FACILITIES, ROOMS, ADJUSTS, ENROLL, PORTAL, SCREEN, IM };
  window.DOMAIN.findLeave = id => LEAVES.find(l => l.id === id);
})();
