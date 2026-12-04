/* =========================================================
   共享业务种子数据（小程序 / PC / 驾驶舱共用，保证跨端一致）
   各模块可在自己的文件里扩展，但这里的记录是“主线人物”的唯一来源。
   ========================================================= */
(function () {
  "use strict";
  const { PERSONS: P, makeRng, genName, maskName, CLASSES, DEPTS, fmtDate, daysAgo } = DATA;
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

  // ---------- 门户与融媒 CMS 共享数据（PC cms/* 编辑 → 官网 portal.js & 小程序实时同步） ----------
  const S = DATA.SCHOOL;
  const PORTAL = {
    nav: [
      { key: "home", label: "首页", enabled: true }, { key: "about", label: "学校概况", enabled: true },
      { key: "news", label: "新闻动态", enabled: true }, { key: "notice", label: "通知公告", enabled: true },
      { key: "majors", label: "专业设置", enabled: true }, { key: "admission", label: "招生就业", enabled: true },
      { key: "guide", label: "办事指南", enabled: true }, { key: "open", label: "信息公开", enabled: true }
    ],
    slides: [
      { id: "BN01", tag: "招生", title: "2027 年招生咨询通道开放", sub: `${DEPTS.length} 个专业部 · ${S.majors} 个专业 · ${S.enrollItems} 个招生项目，含 3+4 中本贯通、三二分段`, art: 0, btns: [["admission", "招生入口", "primary"], ["vr", "VR 看校", ""]], enabled: true, order: 1 },
      { id: "BN02", tag: "技能", title: "市职业院校技能大赛获一等奖 6 项", sub: "工业机器人技术应用、新能源汽车检修、电子商务运营等赛项取得佳绩", art: 1, btns: [["news", "查看新闻", "primary"]], enabled: true, order: 2 },
      { id: "BN03", tag: "就业", title: "产教融合 · 工学结合", sub: `与 ${S.partnerCompanies} 家企业开展合作，2027 届 ${DATA.fmt(S.internsOnDuty)} 名学生在岗实习，就业率 ${S.employmentRate}%`, art: 2, btns: [["admission", "就业信息", "primary"]], enabled: true, order: 3 }
    ],
    articles: [
      { id: "ART01", cat: "新闻动态", title: "我校举行 2026 年秋季学期技能节开幕式", sum: "本届技能节设数控车削、工业机器人编程、中餐热菜、直播电商等 18 个赛项，全校 2,100 余名学生报名参赛。", body: "12 月 3 日上午，我校 2026 年秋季学期技能节在实训中心广场开幕。本次技能节紧扣 5 大专业部核心技能，设置 18 个竞赛项目，全面检验“岗课赛证”综合育人成效。", from: "党政办公室", author: "刘*明", date: "2026-12-03", status: "已发布", top: true, channels: ["门户官网", "微信小程序", "PC工作台"], logs: ["12-03 09:10 投稿 · 党政办公室", "12-03 10:00 一审通过 · 科室负责人", "12-03 11:20 二审通过 · 宣传干事", "12-03 14:00 三审签发上线 · 分管校领导"] },
      { id: "ART02", cat: "新闻动态", title: "市教育局专家组来校开展高水平中职学校建设中期检查", sum: "专家组实地考察实训中心与智慧校园驾驶舱，对学校产教融合与数字化建设给予肯定。", body: "市教育局专家组听取了学校高水平中职建设汇报，并深入智能制造实训基地、电子信息实训楼实地核验。", from: "党政办公室", author: "刘*明", date: "2026-12-01", status: "已发布", top: false, channels: ["门户官网"], logs: ["12-01 16:30 三审签发上线"] },
      { id: "ART03", cat: "系部动态", title: "智能制造专业部与河源高新区精密智造有限公司共建产业学院", sum: "双方围绕五轴数控与工业机器人开展现代学徒制培养，共建企业真实产线实训室。", body: "校企双方签署合作协议，共建现代学徒制订单班，实行校内导师与企业师傅双导师带教。", from: "智能制造专业部", author: "陈*国", date: "2026-11-28", status: "已发布", top: false, channels: ["门户官网", "微信小程序"], logs: ["11-28 15:00 三审签发上线"] },
      { id: "ART04", cat: "新闻动态", title: "我校学子在河源市职业院校技能大赛中获一等奖 6 项", sum: "涵盖工业机器人、新能源汽车检修、中餐烹饪、电子商务等重点赛项。", body: "经过激烈角逐，我校代表队斩获一等奖 6 项、二等奖 11 项，充分展示高水平中职教学成果。", from: "教务科", author: "吴*平", date: "2026-11-26", status: "已发布", top: false, channels: ["门户官网"], logs: ["11-26 17:10 三审签发上线"] },
      { id: "ART05", cat: "新闻动态", title: `2027 届顶岗实习双选会举行，${S.partnerCompanies} 家合作企业进校招聘`, sum: "提供对口实习岗位 2,400 余个，学生通过小程序 1+X 电子简历一键投递。", body: "本次双选会首次全面启用智慧校园线上双选与三方协议电子签章流程，实现岗位审核、投递与签约全闭环。", from: "招生与就业指导科", author: "谢*军", date: "2026-11-20", status: "已发布", top: false, channels: ["门户官网", "微信小程序"], logs: ["11-20 18:00 三审签发上线"] },
      { id: "ART06", cat: "新闻动态", title: "学校开展冬季消防安全疏散演练", sum: "全校 5,300 余名师生在 3 分 40 秒内完成有序疏散。", body: "总务科联合学生科组织全校消防应急疏散演练与灭火器实操培训，筑牢校园安全防线。", from: "总务科", author: "张*华", date: "2026-11-15", status: "已发布", top: false, channels: ["门户官网"], logs: ["11-15 16:00 三审签发上线"] },
      { id: "ART07", cat: "通知公告", title: "关于开展 2026 年冬季“助农电商直播”社会实践的通知", sum: "商务管理专业部牵头，面向全校招募直播电商志愿团队，助力河源“百千万工程”。", body: "拟于 12 月中旬依托崇德楼直播实训基地开展河源特色农产品专场直播，请各班于 12 月 8 日前报名。", from: "商务管理专业部", author: "罗*芬", date: "2026-12-04", status: "待二审(党政办)", top: false, channels: ["门户官网", "微信小程序", "PC工作台"], logs: ["12-04 11:20 投稿 · 商务管理专业部", "12-04 14:10 一审通过 · 商务管理专业部主任"] },
      { id: "ART08", cat: "系部动态", title: "交通旅游专业部新能源汽车三电实训室完成安全升级验收", sum: "新增 380V 高压断电保护联锁与在线安全准入考核终端。", body: "升级后学生在小程序通过高压安全准入考试方可刷卡入室实训，进一步提升实训教学安全系数。", from: "交通旅游专业部", author: "邓*勇", date: "2026-12-04", status: "待三审(校领导)", top: false, channels: ["门户官网", "微信小程序"], logs: ["12-04 09:05 投稿 · 交通旅游专业部", "12-04 10:15 一审通过 · 系部主任", "12-04 13:40 二审通过 · 党政办宣传干事"] },
      { id: "ART09", cat: "通知公告", title: "关于 2026 年秋季学期期末考试及实训周安排的通知", sum: "第 19 周为全校期末考核周，请各教学部门提前完成成绩录入准备。", body: "各任课教师须于考核结束后 3 日内通过智慧校园 PC 或小程序录入成绩，经系部初审、教务科终审后向学生及家长发布。", from: "教务科", author: "吴*平", date: "2026-12-04", status: "待一审(部门)", top: false, channels: ["门户官网", "微信小程序", "PC工作台"], logs: ["12-04 15:30 投稿 · 教务科"] }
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
      { id: "GD03", name: "学生科", icon: "user-star-line", place: "行政楼 1 楼", items: [["请假（超过 5 天）终审", "小程序电子假条", "1 个工作日"], ["学生证补办", "现场办理", "3 个工作日"], ["资助申请", "小程序申请", "按批次"]] },
      { id: "GD04", name: "招生与就业指导科", icon: "graduation-cap-line", place: "行政楼 1 楼", items: [["招生咨询", "电话 / 在线咨询", "当日"], ["企业入驻与岗位备案", "企业 Web 端提交", "2 个工作日"], ["三方协议线上签约备案", "多端电子签章", "3 个工作日"]] },
      { id: "GD05", name: "实训中心", icon: "settings-5-line", place: "实训中心 1 楼", items: [["实训室预约", "小程序 / PC 预约", "即时"], ["安全准入考试", "小程序在线考试", "即时"], ["实训设备报修", "扫码报修", "3 小时内响应"]] },
      { id: "GD06", name: "总务科", icon: "tools-line", place: "行政楼 1 楼", items: [["校园设施报修", "小程序扫码报修", "3 小时内响应"], ["安全隐患上报", "随手拍", "当日处置"], ["场地借用", "OA 申请", "2 个工作日"]] },
      { id: "GD07", name: "财务室", icon: "wallet-3-line", place: "行政楼 2 楼", items: [["缴费查询与电子票据", "小程序查询", "即时"], ["报销业务", "财务系统", "5 个工作日"], ["退费申请", "现场办理", "10 个工作日"]] },
      { id: "GD08", name: "培训科", icon: "presentation-line", place: "实训楼 4 楼", items: [["社会培训报名", "线上 / 现场", "按班次"], ["职业技能等级认定", "线上报名", "按批次"], ["培训证明开具", "现场办理", "2 个工作日"]] },
      { id: "GD09", name: "团委", icon: "flag-line", place: "崇德楼 1 楼", items: [["志愿服务时长认定", "小程序申报", "5 个工作日"], ["社团成立与年审", "现场提交", "按学期"], ["团员组织关系转接", "线上办理", "5 个工作日"]] }
    ],
    vrSpots: [
      { id: "VR01", name: "校南门广场", x: 180, building: "校门及主干道", hotspots: "迎宾屏、人脸识别闸机通道", enabled: true },
      { id: "VR02", name: "行政楼 · 图书馆", x: 660, building: "行政综合楼", hotspots: "一站式师生服务中心、阅览大厅", enabled: true },
      { id: "VR03", name: "实训中心", x: 1180, building: "尚技楼 / 实训楼", hotspots: "五轴数控实训室、工业机器人、新能源汽车三电实训室", enabled: true },
      { id: "VR04", name: "教学区", x: 1700, building: "崇德楼 / 明德楼", hotspots: "智慧教室、直播电商实训基地、心理咨询室", enabled: true },
      { id: "VR05", name: "学生宿舍区", x: 2140, building: "1–6 栋宿舍", hotspots: "宿舍人脸门禁、洗衣房、生活服务区", enabled: true }
    ],
    aiQa: [
      { id: "QA01", k: "majors", q: "学校开设哪些专业？", keywords: "专业,学什么,开设", answer: `学校设 ${DEPTS.length} 个专业部、${S.majors} 个专业，共 ${S.enrollItems} 个招生项目：智能制造、电子信息、交通旅游、商务管理、艺术教育五大专业部，可在官网“专业设置”栏目查看各专业培养层次。`, hits: 428, enabled: true },
      { id: "QA02", k: "fee", q: "学费和资助政策是怎样的？", keywords: "学费,费用,收费,资助,助学金,多少钱", answer: "全日制中职学生按国家和广东省中职免学费政策执行，三二分段、3+4 中本贯通在中职阶段同样适用。住宿费、教材费按物价部门核定标准收取；符合条件可申请国家助学金及校级奖学金。", hits: 392, enabled: true },
      { id: "QA03", k: "dorm", q: "住宿条件怎么样？", keywords: "住宿,宿舍,住校,寝室", answer: `学校有学生宿舍 ${S.dormBuildings} 栋、${S.dormRooms} 间，住校生约 ${DATA.fmt(S.boarders)} 人。实行宿管员 24 小时值班、门禁考勤与归寝提醒，家长可在小程序实时查看孩子进出与归寝记录。`, hits: 285, enabled: true },
      { id: "QA04", k: "path", q: "3+4 和三二分段有什么区别？", keywords: "3+4,三二,分段,贯通,升学,本科,大专,高职", answer: "3+4 中本贯通为“中职 3 年 + 本科 4 年”，开设数控技术应用、电子技术应用；三二分段为“中职 3 年 + 高职 2 年”，覆盖 10 个重点专业，均通过中考志愿择优录取。", hits: 314, enabled: true },
      { id: "QA05", k: "flow", q: "录取流程是什么？", keywords: "录取,流程,报名,怎么报,分数,志愿,报到", answer: `1. 中考志愿填报或自主招生登记；2. 按成绩与志愿择优录取；3. 官网或招生小程序查询结果并领取电子录取通知书；4. 按期报到分班。2026 年自主招生登记 ${DATA.fmt(S.enroll2026)} 人，覆盖 ${S.feederSchools} 所初中。`, hits: 261, enabled: true }
    ]
  };

  window.DOMAIN = { LEAVES, ALERTS, MORAL_RULES, MORAL_RECORDS, COMPANIES, RISKS, LABS, REPAIRS, REPAIR_CATS, NOTICES, JOBS, APPLICATIONS, AGREEMENTS, REASSIGN_REQS, INTERN_SCORES, PORTAL };
  window.DOMAIN.findLeave = id => LEAVES.find(l => l.id === id);
})();
