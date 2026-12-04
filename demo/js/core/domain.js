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

  window.DOMAIN = { LEAVES, ALERTS, MORAL_RULES, MORAL_RECORDS, COMPANIES, RISKS, LABS, REPAIRS, REPAIR_CATS, NOTICES };
  // 便于跨端修改后广播
  window.DOMAIN.findLeave = id => LEAVES.find(l => l.id === id);
})();
