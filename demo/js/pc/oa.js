/* =========================================================
   PC · 办公 OA 与自定义模块引擎（标准版 & 完整版双版同步）
   路由：
     oa/doc      公文管理（收文办理 / 发文拟稿 / 领导签批 / 红头预览）
     oa/flow     流程与审批中心（教职工请假 / 出差 / 用印 / 采购 / 自定义审批）
     oa/meeting  会议与日程管理（会议通知与纪要 / 会议室预约冲突校验）
     oa/kb       校内知识库与制度文档
     oa/builder  自定义模块中心（低代码可视化建表 + 动态热加载至 PC / 小程序 / 门户）
     custom/<id> 运行时动态注册的自定义模块业务页面（含自动 Excel 导入模板）
   ========================================================= */
(function () {
  "use strict";
  const { $, $$, icon, esc, tag, kpis, card, table, ops, drawer, modal, confirm, desc, timeline, steps, form, readForm, toast, tabs } = UI;
  const { SCHOOL, DEPTS, PERSONS, fmt, fmtDate, daysAgo, pad } = DATA;
  const ME = () => (PC.persona && PC.persona().user) || PERSONS.officer.name;
  const nowStr = () => `${fmtDate(DATA.TODAY)} ${pad(new Date().getHours())}:${pad(new Date().getMinutes())}`;
  const todayStr = fmtDate(DATA.TODAY);
  const DEPTS_ALL = ["党政办公室", "教务科", "学生科", "招生与就业指导科", "总务科", "财务室", "实训中心", "信息中心"].concat(DEPTS.map(d => d.name));

  UI.style("oa", `
    .oa-red-doc { width: 100%; max-width: 620px; margin: 0 auto; background: #fff; border: 1px solid var(--line); padding: 28px 34px; box-shadow: var(--shadow-1); }
    .oa-red-hd { text-align: center; border-bottom: 2px solid #C62828; padding-bottom: 12px; margin-bottom: 16px; }
    .oa-red-hd h2 { margin: 0; font-size: 22px; color: #C62828; letter-spacing: 4px; font-weight: 700; }
    .oa-red-meta { display: flex; justify-content: space-between; font-size: 12px; color: var(--fg-3); margin-top: 8px; }
    .oa-red-title { text-align: center; font-size: 16px; font-weight: 600; color: var(--fg); margin: 14px 0 12px; }
    .oa-red-body { font-size: 13.5px; line-height: 1.9; color: var(--fg); white-space: pre-wrap; text-indent: 2em; }
    .oa-red-ft { margin-top: 22px; text-align: right; font-size: 13px; color: var(--fg-2); line-height: 1.8; }
    .oa-room-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(260px, 1fr)); gap: 12px; }
    .oa-room { border: 1px solid var(--line); border-radius: var(--r-pc); padding: 14px; background: #fff; display: flex; flex-direction: column; gap: 8px; }
    .oa-room-hd { display: flex; align-items: center; justify-content: space-between; gap: 8px; }
    .oa-room-hd b { font-size: 14px; color: var(--fg); }
    .oa-room-slots { display: flex; flex-direction: column; gap: 5px; margin-top: 4px; }
    .oa-slot { font-size: 12px; padding: 6px 8px; border-radius: 3px; background: var(--brand-50); border-left: 3px solid var(--brand); color: var(--fg-2); }
    .oa-slot.free { background: var(--surface-2); border-left-color: var(--ok); color: var(--fg-3); }
    .oa-slot.warn { background: var(--accent-50); border-left-color: var(--accent); color: var(--accent-600); }
    .oa-slot.lock { background: var(--muted-50); border-left-color: var(--fg-4); color: var(--fg-3); }
    .oa-mtx-bar { display: flex; align-items: center; justify-content: space-between; flex-wrap: wrap; gap: 10px; margin-bottom: 12px; }
    .oa-mtx-dates { display: inline-flex; align-items: center; gap: 6px; flex-wrap: wrap; }
    .oa-mtx-lg { display: inline-flex; align-items: center; gap: 12px; font-size: 12px; color: var(--fg-3); }
    .oa-mtx-lg i { display: inline-block; width: 10px; height: 10px; border-radius: 2px; margin-right: 4px; vertical-align: -1px; }
    .oa-mtx { width: 100%; border-collapse: collapse; table-layout: fixed; font-size: 12.5px; }
    .oa-mtx th, .oa-mtx td { border: 1px solid var(--line-2); padding: 8px; vertical-align: top; }
    .oa-mtx th { background: var(--surface-2); font-weight: 600; color: var(--fg-2); text-align: center; }
    .oa-mtx th:first-child { text-align: left; width: 220px; }
    .oa-mtx-rm b { display: block; font-size: 13px; color: var(--fg); }
    .oa-mtx-rm small { display: block; font-size: 11.5px; color: var(--fg-3); margin-top: 2px; }
    .oa-mtx-free { width: 100%; min-height: 54px; border: 1px dashed #BBD4EE; border-radius: 4px; background: #F7FBFF; color: var(--brand); font-size: 12px; display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 2px; cursor: pointer; }
    .oa-mtx-free:hover { background: var(--brand-50); border-color: var(--brand); }
    .oa-mtx-busy { width: 100%; min-height: 54px; padding: 6px 8px; border-radius: 4px; border: 1px solid var(--brand-200); border-left: 3px solid var(--brand); background: var(--brand-50); text-align: left; cursor: pointer; }
    .oa-mtx-busy b { display: block; font-size: 12px; color: var(--brand-deep); line-height: 1.35; }
    .oa-mtx-busy small { display: block; font-size: 11px; color: var(--fg-2); margin-top: 2px; }
    .oa-mtx-busy.pend { border-color: #F7D6B8; border-left-color: var(--accent); background: var(--accent-50); }
    .oa-mtx-busy.pend b { color: var(--accent-600); }
    .oa-mtx-lock { min-height: 54px; padding: 6px 8px; border-radius: 4px; background: var(--muted-50); color: var(--fg-3); font-size: 11.5px; display: flex; align-items: center; justify-content: center; text-align: center; }
    .oa-kb-split { display: grid; grid-template-columns: 220px minmax(0, 1fr); gap: 14px; align-items: start; }
    @media (max-width: 960px) { .oa-kb-split { grid-template-columns: 1fr; } }
    .cm-banner { display: flex; align-items: center; gap: 12px; padding: 12px 16px; border-radius: var(--r-pc); background: var(--brand-50); border: 1px solid var(--brand-100); margin-bottom: 12px; font-size: 13px; color: var(--fg); }
    .cm-banner > .ico { font-size: 20px; color: var(--brand); flex: none; }
    .cm-sw-row { display: inline-flex; align-items: center; gap: 6px; font-size: 12px; color: var(--fg-2); margin-right: 10px; }
    .cm-icons { display: grid; grid-template-columns: repeat(8, 1fr); gap: 6px; }
    .cm-ic-btn { height: 34px; border: 1px solid var(--line); border-radius: 4px; background: #fff; display: grid; place-items: center; cursor: pointer; color: var(--fg-2); font-size: 17px; }
    .cm-ic-btn.on { border-color: var(--brand); background: var(--brand-50); color: var(--brand); box-shadow: 0 0 0 1px var(--brand); }
    .cm-f-list { display: flex; flex-direction: column; gap: 8px; }
    .cm-f-row { display: grid; grid-template-columns: 1.2fr 105px 1.2fr 56px 56px 76px; gap: 6px; align-items: center; padding: 8px; border: 1px solid var(--line-2); border-radius: 4px; background: var(--surface-2); }
    .cm-f-row input, .cm-f-row select { height: 30px; font-size: 12px; }
    .cm-f-hd { display: grid; grid-template-columns: 1.2fr 105px 1.2fr 56px 56px 76px; gap: 6px; font-size: 12px; color: var(--fg-3); padding: 0 8px 4px; }
    .cm-targets { display: grid; grid-template-columns: repeat(3, 1fr); gap: 10px; }
    .cm-target { border: 1px solid var(--line); border-radius: var(--r-pc); padding: 10px 12px; background: #fff; cursor: pointer; display: flex; align-items: flex-start; gap: 8px; }
    .cm-target.on { border-color: var(--brand); background: var(--brand-50); }
    .cm-target b { display: block; font-size: 13px; color: var(--fg); }
    .cm-target small { font-size: 11px; color: var(--fg-3); line-height: 1.4; display: block; margin-top: 2px; }
    .cm-presets { display: flex; align-items: center; gap: 8px; flex-wrap: wrap; padding: 8px 12px; background: var(--surface-2); border-radius: var(--r-pc); margin-bottom: 12px; font-size: 12px; color: var(--fg-2); }
  `);

  // =========================================================
  // 一、办公 OA 共享数据（挂 DOMAIN.OA，PC 与小程序实时互通）
  // =========================================================
  const OA_DOCS = [
    {
      id: "GW2026042", kind: "发文", docNo: "河理工办〔2026〕42号", title: "关于做好 2026 年冬季校园安全隐患大排查与实训室安全检查的通知",
      dept: "党政办公室", author: "刘*明", level: "加急", status: "待签批", date: todayStr,
      body: "各科室、各专业部：\n为切实做好冬季校园安全防范工作，现定于 12 月 8 日至 12 日开展全校安全隐患拉网式排查，重点覆盖数控/汽修实训中心用电用气、学生宿舍消防通道及食品安全台账。请各责任部门于 12 月 12 日 17:00 前通过智慧校园报修与 OA 流程反馈整改闭环情况。",
      logs: [{ time: `${todayStr} 09:20`, text: "刘*明（党政办公室）拟稿并提交核稿" }, { time: `${todayStr} 11:05`, text: "党政办主任核稿通过，呈校领导签批", tone: "ok" }]
    },
    {
      id: "GW2026041", kind: "收文", docNo: "河教职〔2026〕118号", title: "河源市教育局关于开展 2026 年度全市中职学校专业建设绩效评估的通知",
      dept: "教务科", author: "市教育局职成科", level: "特急", status: "待签批", date: fmtDate(daysAgo(1)),
      body: "各中职学校：\n请对照《广东省中等职业学校高水平专业群建设验收指标》，依托校园数据中台整理 2026 年度在校生规模、双师型师资占比、实习就业质量及 1+X 证书获取等佐证材料，并于 12 月 20 日前报送市教育局职成科。",
      logs: [{ time: `${fmtDate(daysAgo(1))} 14:30`, text: "党政办公室收文登记，拟办意见：转教务科、招就科会办" }]
    },
    {
      id: "GW2026040", kind: "发文", docNo: "河理工教〔2026〕29号", title: "关于 2026–2027 学年第一学期期末考试组织与成绩 Excel 录入安排的通知",
      dept: "教务科", author: "吴*平", level: "普通", status: "已签发", date: fmtDate(daysAgo(2)),
      body: "各专业部、教研组：\n本学期期末考试定于第 19 周进行，所有任课教师须于考后 3 个工作日内通过智慧校园「成绩管理」完成在线录入或标准 Excel 模板批量导入，经教研组长审核、教务科发布后同步推送学生与家长端。",
      logs: [{ time: `${fmtDate(daysAgo(3))} 15:10`, text: "吴*平（教务科）拟稿" }, { time: `${fmtDate(daysAgo(2))} 10:00`, text: "分管教学副校长签发，已下发各专业部", tone: "ok" }]
    },
    {
      id: "GW2026039", kind: "收文", docNo: "河政数〔2026〕64号", title: "关于进一步落实教育行业网络安全等级保护二级测评与软件正版化核查的函",
      dept: "信息中心", author: "市政数局", level: "加急", status: "办理中", date: fmtDate(daysAgo(3)),
      body: "请各校对照等保 2.0 二级标准完成主机加固、数据加密与四层漏洞复测整改，同步核验办公终端正版软件授权清册（河源理工学校 128 台），并于月底前归档备查。",
      logs: [{ time: `${fmtDate(daysAgo(3))} 09:45`, text: "党政办收文，校领导批示：请信息中心牵头落实并在等保台账跟踪" }]
    },
    {
      id: "GW2026038", kind: "发文", docNo: "河理工财〔2026〕17号", title: "关于 2026 年底各部门年度预算执行与经费报销关账时间的通知",
      dept: "财务室", author: "李*梅", level: "普通", status: "已归档", date: fmtDate(daysAgo(5)),
      body: "各行政科室、专业部：\n2026 年度部门经费报销截止至 12 月 22 日，请各部门抓紧通过智慧校园「财务管理系统 → 部门预算与报销」提交审批单，复核付款后自动生成记账凭证入总账。",
      logs: [{ time: `${fmtDate(daysAgo(5))} 16:00`, text: "财务室发文并归档", tone: "ok" }]
    },
    {
      id: "GW2026037", kind: "发文", docNo: "河理工招〔2026〕21号", title: "关于开展 2027 届顶岗实习单位冬季安全巡访与校企质量评价的通知",
      dept: "招生与就业指导科", author: "谢*军", level: "普通", status: "已签发", date: fmtDate(daysAgo(6)),
      body: "各专业部实习指导教师：\n请于 12 月下旬完成对 126 家合作企业的实地或视频巡访，督促学生按期完成小程序定位签到、实习周记及在线安全测评。",
      logs: [{ time: `${fmtDate(daysAgo(6))} 11:20`, text: "校领导签发，已推送招就科与 5 大专业部", tone: "ok" }]
    }
  ];

  const OA_FLOWS = [
    { id: "LC202612041", type: "学校用印申请", title: "2026 届校企合作实训基地共建协议盖章（精密智造）", applicant: "谢*军", dept: "招生与就业指导科", date: todayStr, urgent: "加急", status: "待审批", node: "党政办复核", detail: "与河源高新区精密智造有限公司续签 3 年校外实习基地协议，需加盖河源理工学校公章（一式四份）。", logs: [{ time: `${todayStr} 09:15`, text: "谢*军发起用印申请" }, { time: `${todayStr} 10:02`, text: "招就科负责人审核通过", tone: "ok" }] },
    { id: "LC202612042", type: "因公出差", title: "赴广州参加省中职双师型教师技能培训会", applicant: "陈*国", dept: "智能制造专业部", date: todayStr, urgent: "普通", status: "待审批", node: "分管校领导审批", detail: "时间：12 月 9 日–11 日（共 3 天），同行 2 人，预计差旅费 2,400 元，从专业建设专项预算列支。", logs: [{ time: `${todayStr} 08:40`, text: "陈*国发起因公出差申请" }, { time: `${todayStr} 09:30`, text: "教务科确认课务已调妥", tone: "ok" }] },
    { id: "LC202612043", type: "教职工请假", title: "事假 1 天（12 月 6 日 · 课务已由同教研组代课）", applicant: "周*琳", dept: "商务管理专业部", date: todayStr, urgent: "普通", status: "待审批", node: "专业部主任审批", detail: "家中事务请事假 1 天，周六班会已协调罗老师代为组织。", logs: [{ time: `${todayStr} 11:10`, text: "周*琳提交教职工请假申请" }] },
    { id: "LC202612038", type: "物资采购申请", title: "信息中心等保二级整改网络安全审计配件补充", applicant: "陈*工", dept: "信息中心", date: fmtDate(daysAgo(1)), urgent: "加急", status: "已通过", node: "已完成", detail: "采购千兆光模块及备份存储硬盘共 6,800 元，已关联财务部门预算。", logs: [{ time: `${fmtDate(daysAgo(1))} 10:00`, text: "陈*工发起采购申请" }, { time: `${fmtDate(daysAgo(1))} 15:20`, text: "总务科与分管校领导审批通过", tone: "ok" }] },
    { id: "LC202612035", type: "公务用车", title: "赴东源县、龙川县 4 所生源初中开展招生回访", applicant: "谢*军", dept: "招生与就业指导科", date: fmtDate(daysAgo(2)), urgent: "普通", status: "已通过", node: "已完成", detail: "用车时间 12 月 3 日 08:00–17:30，随行 4 人，总务科已派粤 P·18625 商务车。", logs: [{ time: `${fmtDate(daysAgo(2))} 08:50`, text: "总务科审核通过并派车", tone: "ok" }] },
    { id: "LC202612031", type: "学校用印申请", title: "学生技能竞赛市级获奖证明盖章", applicant: "吴*平", dept: "教务科", date: fmtDate(daysAgo(3)), urgent: "普通", status: "已驳回", node: "已退回", detail: "24 数控 1 班等 6 名学生获奖证明。", logs: [{ time: `${fmtDate(daysAgo(3))} 14:15`, text: "党政办退回：请附市教育局红头获奖通报复印件", tone: "danger" }] }
  ];

  const ROOM_SLOTS = ["09:00-10:30", "10:30-12:00", "14:30-16:30", "16:30-18:00"];
  const ROOM_EQUIPS = ["LED 大屏", "双投影幕布", "高清激光投影", "视频会议", "无线投屏", "桌面鹅颈麦", "无线麦", "舞台音响", "录播系统", "智慧平板", "电子白板", "涉密保密终端"];
  const ROOM_BUILDINGS = ["行政楼", "行政综合楼", "崇德楼", "尚技楼", "明德楼"];
  const ROOM_TYPES = ["大会议室", "中型会议室", "小型研讨室", "报告厅", "专用会议室", "校企宣讲室"];

  const OA_ROOMS = [
    { id: "RM01", name: "行政楼大会议室 401", building: "行政楼", floor: "4F", type: "大会议室", cap: 60, equips: ["LED 大屏", "视频会议", "无线投屏", "桌面鹅颈麦"], equip: "LED 大屏 / 视频会议 / 无线投屏 / 桌面鹅颈麦", manager: "刘*明", managerDept: "党政办公室", phone: "0762-3692108", needApproval: false, status: "可用", note: "日常行政例会与中层干部会议优先使用" },
    { id: "RM02", name: "一楼学术报告厅", building: "行政综合楼", floor: "1F", type: "报告厅", cap: 280, equips: ["舞台音响", "双投影幕布", "录播系统", "无线麦"], equip: "舞台音响 / 双投影幕布 / 录播系统 / 无线麦", manager: "刘*明", managerDept: "党政办公室", phone: "0762-3692108", needApproval: true, status: "可用", note: "全校大会、学术讲座及双选宣讲会使用，须党政办审批" },
    { id: "RM03", name: "党委会议室 302", building: "行政楼", floor: "3F", type: "专用会议室", cap: 24, equips: ["智慧平板", "涉密保密终端", "视频会议"], equip: "智慧平板 / 涉密保密终端 / 视频会议", manager: "刘*明", managerDept: "党政办公室", phone: "0762-3692108", needApproval: true, status: "可用", note: "党委会、校长办公会专用，须提前提交审批" },
    { id: "RM04", name: "教务研讨室 205", building: "崇德楼", floor: "2F", type: "小型研讨室", cap: 18, equips: ["电子白板", "视频会议", "无线投屏"], equip: "电子白板 / 视频会议 / 无线投屏", manager: "吴*平", managerDept: "教务科", phone: "0762-3692115", needApproval: false, status: "可用", note: "教研组集体备课、精品课程评审免审即约" },
    { id: "RM05", name: "实训中心会议室 E301", building: "尚技楼", floor: "3F", type: "校企宣讲室", cap: 36, equips: ["LED 大屏", "无线麦", "无线投屏"], equip: "LED 大屏 / 无线麦 / 无线投屏", manager: "王*强", managerDept: "实训中心", phone: "0762-3692136", needApproval: false, status: "可用", note: "校企合作洽谈、企业宣讲与实训评审使用" },
    { id: "RM06", name: "崇德楼阶梯会议室 108", building: "崇德楼", floor: "1F", type: "中型会议室", cap: 120, equips: ["高清激光投影", "无线麦", "录播系统"], equip: "高清激光投影 / 无线麦 / 录播系统", manager: "张*华", managerDept: "总务科", phone: "0762-3692140", needApproval: true, status: "维护中", note: "投影灯泡更换及音响检修，预计 12-06 恢复开放" }
  ];

  const OA_MEETINGS = [
    { id: "HY20261204", title: "智慧校园平台 7 项建设验收与数据中台联调推进会", room: "行政楼大会议室 401", date: todayStr, slot: "14:30-16:30", host: "校领导", applicant: "陈*工", dept: "信息中心", attendees: 22, confirmed: 19, myConfirmed: false, approval: "已通过", status: "即将开始", source: "PC 端", minutes: "1. 核对需求书 7 项功能交付进度；2. 确认报修、新生报名与办公 OA 数据汇集接口上线窗口；3. 安排 128 台办公电脑软件正版化批量激活核验。" },
    { id: "HY20261205", title: "2026 年冬季校园安全工作暨班主任例会", room: "一楼学术报告厅", date: fmtDate(daysAgo(-1)), slot: "09:00-10:30", host: "周*敏", applicant: "周*敏", dept: "学生科", attendees: 118, confirmed: 106, myConfirmed: false, approval: "已通过", status: "待召开", source: "PC 端", minutes: "" },
    { id: "HY20261206", title: "校企合作订单班人才培养方案评审会", room: "实训中心会议室 E301", date: fmtDate(daysAgo(-2)), slot: "14:30-16:30", host: "谢*军", applicant: "谢*军", dept: "招生与就业指导科", attendees: 16, confirmed: 14, myConfirmed: true, approval: "已通过", status: "待召开", source: "PC 端", minutes: "" },
    { id: "HY20261207", title: "2027 届顶岗实习重点合作企业进校宣讲会", room: "一楼学术报告厅", date: todayStr, slot: "16:30-18:00", host: "谢*军", applicant: "谢*军", dept: "招生与就业指导科", attendees: 220, confirmed: 1, myConfirmed: false, approval: "待审批", status: "待审批", source: "PC 端", minutes: "" },
    { id: "HY20261208", title: "智能制造高水平专业群建设中期预审会", room: "党委会议室 302", date: fmtDate(daysAgo(-1)), slot: "14:30-16:30", host: "陈*国", applicant: "陈*国", dept: "智能制造专业部", attendees: 18, confirmed: 1, myConfirmed: false, approval: "待审批", status: "待审批", source: "小程序", minutes: "" },
    { id: "HY20261202", title: "2026 年度财务预算执行分析会", room: "党委会议室 302", date: fmtDate(daysAgo(2)), slot: "10:30-12:00", host: "李*梅", applicant: "李*梅", dept: "财务室", attendees: 14, confirmed: 14, myConfirmed: true, approval: "已通过", status: "已结束", source: "PC 端", minutes: "各部门加快年度项目报销结算，确保财政专项预算执行率达到 95% 以上，所有支出自动入总账备查。" }
  ];

  function checkRoomBooking(roomName, date, slot, excludeId = "") {
    const rm = OA_ROOMS.find(r => r.name === roomName);
    if (!rm) return { ok: false, reason: `未找到会议室「${roomName}」` };
    if (rm.status !== "可用") {
      return { ok: false, reason: `「${rm.name}」当前处于「${rm.status}」状态${rm.note ? "（" + rm.note + "）" : ""}，暂不可预约` };
    }
    const conflict = OA_MEETINGS.find(m => m.id !== excludeId && m.room === roomName && m.date === date && m.slot === slot && !["已结束", "已驳回", "已取消"].includes(m.status) && !["已驳回", "已取消"].includes(m.approval));
    if (conflict) {
      return { ok: false, reason: `预约冲突：${roomName} 在 ${date} ${slot} 已被「${conflict.title}」（${conflict.dept}）占用` };
    }
    return { ok: true, room: rm };
  }

  function createRoomBooking(data, source = "PC 端") {
    const chk = checkRoomBooking(data.room, data.date, data.slot);
    if (!chk.ok) return { ok: false, reason: chk.reason };
    const needApp = !!chk.room.needApproval;
    const pickedN = Array.isArray(data.participants) ? data.participants.length : 0;
    const rec = {
      id: STORE.seq("HY2026"),
      title: data.title,
      room: data.room,
      date: data.date,
      slot: data.slot,
      host: data.host || data.applicant || ME(),
      applicant: data.applicant || ME(),
      dept: data.dept || "党政办公室",
      attendees: Math.max(+data.attendees || 0, pickedN) || 15,
      confirmed: 1,
      myConfirmed: true,
      approval: needApp ? "待审批" : "已通过",
      status: needApp ? "待审批" : "待召开",
      source,
      minutes: ""
    };
    OA_MEETINGS.unshift(rec);
    STORE.log(rec.applicant, needApp ? "提交会议室预约审批" : "预约会议室并发起会议", `${rec.room} ${rec.date} ${rec.slot} · ${rec.title}`);
    STORE.emit("oa:update", { type: "meeting", meeting: rec });
    return { ok: true, record: rec, needApproval: needApp };
  }

  const OA_KB = [
    { id: "KB01", cat: "党建与校务制度", title: "河源理工学校公文处理与印章使用管理办法（2026修订）", dept: "党政办公室", date: "2026-09-10", views: 412, ext: "PDF", body: "第一章 总则：为规范学校公文拟制、审核、签发、归档及印章管理，全校发文统一通过 OA 公文管理模块流转，严禁白纸盖章与越级用印。涉及对外合作协议、财务大额合同须经分管校领导及党政办双审。" },
    { id: "KB02", cat: "教务教学规范", title: "教学成绩录入、审核与补考管理工作规范", dept: "教务科", date: "2026-09-18", views: 536, ext: "DOCX", body: "任课教师须在期末考试结束后 3 个工作日内完成平时成绩（30%）与考试成绩（70%）录入或标准 Excel 导入，经教研组长复核、教务科发布后生效；总评低于 60 分自动转入次学期初补考名单。" },
    { id: "KB03", cat: "学生管理细则", title: "河源理工学校学生德育量化考核实施细则", dept: "学生科", date: "2026-09-01", views: 628, ext: "PDF", body: "每生每学期德育基础分 100 分，围绕文明礼仪、课堂纪律、宿舍卫生、技能竞赛与志愿服务实施加扣分记录，并按周期统计汇总至学生一人一档。" },
    { id: "KB04", cat: "财务报销指南", title: "差旅费、实训耗材及专项经费报销单据粘贴与审批指引", dept: "财务室", date: "2026-10-08", views: 389, ext: "PDF", body: "所有部门报销均须先通过智慧校园「部门预算与报销」线上发起审批，附合规电子发票（PDF/OFD）及验收单，财务复核付款后自动生成电子记账凭证。" },
    { id: "KB05", cat: "实习安全手册", title: "教育部等八部门《职业学校学生实习管理规定》校本执行清单", dept: "招生与就业指导科", date: "2026-10-15", views: 471, ext: "PDF", body: "严守实习“1个严禁、27个不得”底线，严格落实三方协议签章、实习责任保险全覆盖、小程序定位签到、周记批阅与岗前安全在线测评。" },
    { id: "KB06", cat: "常用表格模板", title: "校外合作企业准入考察表 & 教职工调停课申请表合集", dept: "党政办公室", date: "2026-11-20", views: 294, ext: "ZIP", body: "包含常用行政申请表与校企合作协议标准范本；高频审批事项均已支持通过「自定义模块中心」配置为线上表单并热加载到 PC 与小程序前端。" }
  ];

  // =========================================================
  // 二、自定义模块引擎（持久化 + 动态热加载至 PC / 小程序 / 门户）
  // =========================================================
  const CM_STORAGE_KEY = "hy_custom_modules_v1";
  const ICON_CHOICES = [
    "car-line", "calendar-event-line", "clipboard-line", "file-list-3-line",
    "award-line", "building-2-line", "briefcase-4-line", "shield-check-line",
    "tools-line", "wallet-3-line", "book-2-line", "team-line",
    "graduation-cap-line", "medal-line", "edit-box-line", "apps-2-line"
  ];
  const GROUP_CHOICES = [
    { value: "oa", label: "办公 OA" },
    { value: "stu", label: "学生与班级" },
    { value: "xg", label: "日常管理" },
    { value: "edu", label: "教学与师资" },
    { value: "intern", label: "实习就业" },
    { value: "svc", label: "报修系统" },
    { value: "fee", label: "财务管理系统" }
  ];
  const FIELD_TYPES = [
    { value: "text", label: "单行文本" },
    { value: "textarea", label: "多行文本" },
    { value: "number", label: "数字" },
    { value: "date", label: "日期" },
    { value: "select", label: "下拉选择" },
    { value: "radio", label: "单选" }
  ];

  function defaultCustomModules() {
    return [
      {
        id: "CM01",
        name: "公务用车申请",
        icon: "car-line",
        group: "oa",
        kind: "flow", // flow = 审批流 + 台账; list = 纯数据台账
        desc: "由党政办与总务科通过自定义模块配置，支持教职工在线申请公务用车、审批派车与 Excel 批量导出/导入台账。",
        enabled: true,
        targets: { pc: true, mp: true, portal: false },
        createdAt: "2026-11-15",
        updatedAt: todayStr,
        fields: [
          { key: "applicant", label: "用车人", type: "text", required: true, showInTable: true, options: "" },
          { key: "dept", label: "申请部门", type: "select", required: true, showInTable: true, options: "党政办公室,教务科,学生科,招生与就业指导科,总务科,智能制造专业部,电子信息专业部" },
          { key: "useDate", label: "用车日期", type: "date", required: true, showInTable: true, options: "" },
          { key: "dest", label: "目的地与事由", type: "text", required: true, showInTable: true, options: "" },
          { key: "people", label: "乘车人数", type: "number", required: true, showInTable: true, options: "" },
          { key: "carType", label: "车辆类型", type: "radio", required: false, showInTable: true, options: "5座轿车,7座商务车,19座中巴" }
        ],
        records: [
          { id: "CM01-001", applicant: "谢*军", dept: "招生与就业指导科", useDate: fmtDate(daysAgo(-1)), dest: "赴河源高新区精密智造巡访实习生", people: "4", carType: "7座商务车", status: "待审批", createdAt: `${todayStr} 09:30`, source: "小程序" },
          { id: "CM01-002", applicant: "吴*平", dept: "教务科", useDate: fmtDate(daysAgo(-2)), dest: "赴市教育局报送专业评估材料", people: "2", carType: "5座轿车", status: "已通过", createdAt: `${fmtDate(daysAgo(1))} 14:20`, source: "PC 端" },
          { id: "CM01-003", applicant: "陈*国", dept: "智能制造专业部", useDate: fmtDate(daysAgo(2)), dest: "技能竞赛学生赛前拉练接送", people: "12", carType: "19座中巴", status: "已通过", createdAt: `${fmtDate(daysAgo(3))} 10:15`, source: "PC 端" }
        ]
      },
      {
        id: "CM02",
        name: "值班与加班登记",
        icon: "calendar-event-line",
        group: "oa",
        kind: "list",
        desc: "学校行政值班、节假日护校与实训加班登记台账，已同步加载至 PC 侧栏、教职工小程序及门户快速通道。",
        enabled: true,
        targets: { pc: true, mp: true, portal: true },
        createdAt: "2026-11-22",
        updatedAt: todayStr,
        fields: [
          { key: "staff", label: "值班人员", type: "text", required: true, showInTable: true, options: "" },
          { key: "dept", label: "所属部门", type: "select", required: true, showInTable: true, options: "党政办公室,学生科,总务科,教务科,信息中心,智能制造专业部,交通旅游专业部" },
          { key: "dutyDate", label: "值班日期", type: "date", required: true, showInTable: true, options: "" },
          { key: "shift", label: "班次类型", type: "select", required: true, showInTable: true, options: "白班值守,晚自习值班,周末护校,实训保障加班" },
          { key: "remark", label: "值班地点与事项", type: "textarea", required: true, showInTable: true, options: "" }
        ],
        records: [
          { id: "CM02-001", staff: "刘*明", dept: "党政办公室", dutyDate: todayStr, shift: "白班值守", remark: "行政楼总值班室，接待市职教调研来访", status: "已登记", createdAt: `${todayStr} 08:15`, source: "PC 端" },
          { id: "CM02-002", staff: "周*敏", dept: "学生科", dutyDate: todayStr, shift: "晚自习值班", remark: "1-6 栋宿舍与教学楼晚自习巡查", status: "已登记", createdAt: `${todayStr} 10:40`, source: "小程序" },
          { id: "CM02-003", staff: "陈*工", dept: "信息中心", dutyDate: fmtDate(daysAgo(1)), shift: "实训保障加班", remark: "核心机房等保二级漏洞复测与策略加固", status: "已登记", createdAt: `${fmtDate(daysAgo(1))} 18:10`, source: "PC 端" }
        ]
      }
    ];
  }

  const PRESET_TEMPLATES = [
    {
      label: "校外人员入校报备",
      name: "校外人员入校报备",
      icon: "shield-check-line",
      group: "oa",
      kind: "flow",
      desc: "校外企业人员、家长代表或施工运维人员入校前线上报备，经受访部门审核后同步校门门禁放行。",
      fields: [
        { key: "visitor", label: "来访人姓名", type: "text", required: true, showInTable: true, options: "" },
        { key: "unit", label: "来访单位", type: "text", required: true, showInTable: true, options: "" },
        { key: "phone", label: "联系电话", type: "text", required: true, showInTable: true, options: "" },
        { key: "visitDate", label: "入校日期", type: "date", required: true, showInTable: true, options: "" },
        { key: "hostDept", label: "对接科室", type: "select", required: true, showInTable: true, options: "党政办公室,招生与就业指导科,教务科,总务科,信息中心" },
        { key: "reason", label: "来访事由", type: "textarea", required: true, showInTable: true, options: "" }
      ]
    },
    {
      label: "教科研项目申报",
      name: "教科研项目申报",
      icon: "award-line",
      group: "edu",
      kind: "flow",
      desc: "校级、市级职业教育教学改革课题与精品课程立项在线申报、评审与结题台账。",
      fields: [
        { key: "projName", label: "课题名称", type: "text", required: true, showInTable: true, options: "" },
        { key: "leader", label: "主持人", type: "text", required: true, showInTable: true, options: "" },
        { key: "dept", label: "申报专业部", type: "select", required: true, showInTable: true, options: "智能制造专业部,电子信息专业部,交通旅游专业部,商务管理专业部,艺术教育专业部" },
        { key: "level", label: "课题级别", type: "radio", required: true, showInTable: true, options: "校级,市级,省级" },
        { key: "budget", label: "申请经费(元)", type: "number", required: true, showInTable: true, options: "" },
        { key: "planDate", label: "预计结题日期", type: "date", required: true, showInTable: true, options: "" }
      ]
    },
    {
      label: "资产与设备借用",
      name: "资产与设备借用",
      icon: "tools-line",
      group: "svc",
      kind: "flow",
      desc: "学校摄像机、便携投影、移动音响及实训仪器临时借用登记与归还核销。",
      fields: [
        { key: "borrower", label: "借用人", type: "text", required: true, showInTable: true, options: "" },
        { key: "dept", label: "所属部门", type: "select", required: true, showInTable: true, options: "党政办公室,教务科,学生科,信息中心,智能制造专业部,艺术教育专业部" },
        { key: "item", label: "设备名称", type: "text", required: true, showInTable: true, options: "" },
        { key: "qty", label: "借用数量", type: "number", required: true, showInTable: true, options: "" },
        { key: "returnDate", label: "预计归还日期", type: "date", required: true, showInTable: true, options: "" },
        { key: "purpose", label: "使用用途", type: "textarea", required: false, showInTable: true, options: "" }
      ]
    }
  ];

  function loadCustomModules() {
    try {
      const raw = localStorage.getItem(CM_STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed) && parsed.length) return parsed;
      }
    } catch (_) {}
    return defaultCustomModules();
  }
  function saveCustomModules() {
    try { localStorage.setItem(CM_STORAGE_KEY, JSON.stringify(CUSTOM_MODULES)); } catch (_) {}
  }

  const CUSTOM_MODULES = loadCustomModules();

  function syncFrontends(reason) {
    saveCustomModules();
    if (window.PC && PC.syncCustomModules) PC.syncCustomModules(CUSTOM_MODULES);
    STORE.emit("custom:modules", { modules: CUSTOM_MODULES, reason });
  }

  function addCustomRecord(modId, data, source = "PC 端") {
    const mod = CUSTOM_MODULES.find(m => m.id === modId);
    if (!mod) return null;
    const rec = {
      id: `${mod.id}-${String((mod.records || []).length + 1).padStart(3, "0")}`,
      ...data,
      status: mod.kind === "flow" ? "待审批" : "已登记",
      createdAt: nowStr(),
      source
    };
    mod.records = mod.records || [];
    mod.records.unshift(rec);
    saveCustomModules();
    STORE.emit("custom:record", { modId, mod, record: rec, source });
    return rec;
  }

  // 动态渲染任意自定义模块的完整业务页面（CRUD + 筛选 + 审批 + 自动 Excel 导入模板）
  function renderCustomPage(modId, el, ctx) {
    const mod = CUSTOM_MODULES.find(m => m.id === modId);
    if (!mod) {
      el.innerHTML = `<div class="card">${UI.empty("该自定义模块已下线或删除", "apps-2-line")}</div>`;
      return;
    }
    const isFlow = mod.kind === "flow";
    const visFields = (mod.fields || []).filter(f => f.showInTable !== false);
    const frontTags = [
      mod.targets.pc ? tag("已加载 · PC 侧栏", "ok") : "",
      mod.targets.mp ? tag("已加载 · 小程序", "brand") : "",
      mod.targets.portal ? tag("已加载 · 门户通道", "accent") : ""
    ].filter(Boolean).join(" ");

    el.innerHTML = `
      ${PC.header({
        title: mod.name,
        tags: `${tag("自定义模块 · 动态加载", "brand")} ${frontTags}`,
        desc: esc(mod.desc || "通过「办公 OA → 自定义模块中心」动态配置并实时加载到前端运行"),
        actions: `<button class="btn" data-cfg>${icon("settings-3-line")}调整字段与发布</button><button class="btn" data-import>${icon("file-excel-2-line")}Excel 导入</button><button class="btn primary" data-add>${icon("add-line")}${isFlow ? "发起申请" : "新增记录"}</button>`
      })}
      <div data-kpi></div>
      <div class="card" data-tbl></div>`;

    const deptField = (mod.fields || []).find(f => /dept|部门|专业部/i.test(f.key + f.label));
    const records = () => {
      const raw = (mod.records || []);
      if (!deptField || PC.scope.level === "school") return raw;
      const myDept = (PC.perm.allowedDepts()[0] || {}).name;
      return myDept ? raw.filter(r => !r[deptField.key] || r[deptField.key] === myDept) : raw;
    };
    const renderKpi = () => {
      const L = records();
      const loadedEnds = [mod.targets.pc && "PC", mod.targets.mp && "小程序", mod.targets.portal && "门户"].filter(Boolean);
      el.querySelector("[data-kpi]").innerHTML = kpis(isFlow ? [
        { label: "累计申请单", value: L.length, unit: "条", icon: mod.icon || "apps-2-line", foot: `模块编码 ${mod.id}` },
        { label: "待审批", value: L.filter(r => r.status === "待审批").length, unit: "条", icon: "time-line", tone: L.some(r => r.status === "待审批") ? "warn" : "" },
        { label: "已通过", value: L.filter(r => r.status === "已通过").length, unit: "条", icon: "checkbox-circle-line" },
        { label: "已加载前端", value: loadedEnds.length, unit: "端", icon: "computer-line", foot: loadedEnds.join(" / ") || "未发布" }
      ] : [
        { label: "台账总记录", value: L.length, unit: "条", icon: mod.icon || "apps-2-line", foot: `模块编码 ${mod.id}` },
        { label: "配置字段数", value: (mod.fields || []).length, unit: "项", icon: "file-list-3-line", foot: "支持动态增减列" },
        { label: "今日新增", value: L.filter(r => (r.createdAt || "").startsWith(todayStr)).length, unit: "条", icon: "add-line" },
        { label: "已加载前端", value: loadedEnds.length, unit: "端", icon: "computer-line", foot: loadedEnds.join(" / ") || "未发布" }
      ], 4);
    };
    renderKpi();

    const ST_TONE = { "待审批": "accent", "已通过": "ok", "已驳回": "danger", "已登记": "brand" };
    const cols = [
      { title: "编号", width: 100, render: r => `<span class="num">${esc(r.id)}</span>` },
      ...visFields.slice(0, 5).map(f => ({
        title: f.label,
        render: r => f.type === "number" || f.type === "date"
          ? `<span class="num">${esc(r[f.key] || "—")}</span>`
          : `<span class="ellipsis" style="max-width:200px;display:inline-block;">${esc(r[f.key] || "—")}</span>`
      })),
      { title: "来源", width: 76, render: r => `<span class="muted">${esc(r.source || "PC 端")}</span>` },
      { title: "状态", width: 82, render: r => tag(r.status || "已登记", ST_TONE[r.status] || "") },
      {
        title: "操作", cls: "c-ops",
        render: r => ops([
          isFlow && r.status === "待审批" ? { op: "pass", text: "同意" } : null,
          isFlow && r.status === "待审批" ? { op: "reject", text: "驳回", danger: true } : null,
          { op: "view", text: "详情" },
          { op: "del", text: "删除", danger: true }
        ])
      }
    ];

    const t = table(el.querySelector("[data-tbl]"), {
      rowKey: "id", pageSize: 10, dataFn: records,
      filters: [
        { key: "q", placeholder: "搜索任意字段内容", width: 200, match: (r, v) => JSON.stringify(r).includes(v) },
        ...(isFlow ? [{ key: "status", label: "状态", type: "select", options: ["待审批", "已通过", "已驳回"], width: 100 }] : []),
        { key: "source", label: "来源端", type: "select", options: ["PC 端", "小程序", "Excel 导入"], width: 105 }
      ],
      columns: cols,
      onRowClick: r => openRec(r),
      onOp(op, r) {
        if (op === "pass") {
          r.status = "已通过"; saveCustomModules();
          STORE.log(ME(), `审批通过·${mod.name}`, r.id);
          STORE.emit("custom:record", { modId: mod.id, mod, record: r });
          toast("已审批通过", "ok"); t.reload(); renderKpi();
        } else if (op === "reject") {
          r.status = "已驳回"; saveCustomModules();
          STORE.log(ME(), `审批驳回·${mod.name}`, r.id);
          STORE.emit("custom:record", { modId: mod.id, mod, record: r });
          toast("已驳回", "warn"); t.reload(); renderKpi();
        } else if (op === "del") {
          confirm(`确认删除记录 ${esc(r.id)}？`, () => {
            const idx = mod.records.indexOf(r); if (idx >= 0) mod.records.splice(idx, 1);
            saveCustomModules(); t.reload(); renderKpi(); toast("已删除", "ok");
          }, { danger: true });
        } else openRec(r);
      }
    });

    function openRec(r) {
      const pairs = [["记录编号", esc(r.id)], ["状态", tag(r.status || "已登记", ST_TONE[r.status] || "")], ["来源端", esc(r.source || "PC 端")], ["提交时间", esc(r.createdAt || todayStr)]]
        .concat((mod.fields || []).map(f => [f.label, esc(r[f.key] || "—"), f.type === "textarea"]));
      drawer({
        title: `${mod.name} · ${r.id}`, width: 620,
        body: desc(pairs, 2),
        footer: isFlow && r.status === "待审批"
          ? [{ text: "关闭" }, { text: "驳回", type: "danger", onClick: () => { r.status = "已驳回"; saveCustomModules(); t.reload(); renderKpi(); toast("已驳回", "warn"); } }, { text: "审批通过", type: "primary", onClick: () => { r.status = "已通过"; saveCustomModules(); t.reload(); renderKpi(); toast("已审批通过", "ok"); } }]
          : [{ text: "关闭" }]
      });
    }

    function toFormFields() {
      const myDept = PC.scope.level !== "school" ? (PC.perm.allowedDepts()[0] || {}).name : "";
      return (mod.fields || []).map(f => {
        const opts = (f.options || "").split(/[,，\n]/).map(s => s.trim()).filter(Boolean);
        const isDeptF = deptField && f.key === deptField.key && myDept;
        return {
          key: f.key, label: f.label, required: !!f.required, full: f.type === "textarea",
          type: f.type === "text" ? "input" : f.type,
          options: (f.type === "select" || f.type === "radio") ? (isDeptF ? [myDept] : (opts.length ? opts : ["选项一", "选项二"])) : undefined,
          value: isDeptF ? myDept : (f.type === "date" ? todayStr : (f.type === "radio" && opts[0] ? opts[0] : ""))
        };
      });
    }

    UI.on(el, "click", "[data-add]", () => {
      const fs = toFormFields();
      drawer({
        title: `${isFlow ? "发起申请" : "新增记录"} · ${mod.name}`, width: 640, body: form(fs),
        footer: [{ text: "取消" }, {
          text: "提交保存", type: "primary", onClick: d => {
            const v = readForm(d.body, fs); if (!v) return false;
            if (deptField && PC.scope.level !== "school" && v[deptField.key]) {
              const de = PC.perm.allowDept(v[deptField.key]);
              if (de) { toast(de, "danger"); return false; }
            }
            const rec = addCustomRecord(mod.id, v, "PC 端");
            STORE.log(ME(), `录入·${mod.name}`, rec.id);
            toast("已保存并写入台账", "ok"); t.reload(); renderKpi();
          }
        }]
      });
    });

    UI.on(el, "click", "[data-import]", () => {
      const myDept = PC.scope.level !== "school" ? (PC.perm.allowedDepts()[0] || {}).name : "";
      const exCols = (mod.fields || []).map(f => {
        const isDeptF = deptField && f.key === deptField.key && myDept;
        return {
          key: f.key, label: f.label, required: !!f.required, width: f.type === "textarea" ? 180 : 120,
          note: isDeptF ? `权限限定：仅限「${myDept}」` : (f.options ? `可选：${f.options}` : (f.type === "date" ? "YYYY-MM-DD" : f.type === "number" ? "数字" : "文本")),
          example: isDeptF ? myDept : ((mod.records && mod.records[0] && mod.records[0][f.key]) || (f.type === "date" ? todayStr : f.type === "number" ? "1" : (f.options ? f.options.split(/[,，]/)[0] : `示例${f.label}`)))
        };
      });
      const sampleRow = {};
      exCols.forEach(c => (sampleRow[c.key] = c.example));
      const outRow = { ...sampleRow, [exCols[0].key]: (sampleRow[exCols[0].key] || "示例") + "（第2条）" };
      if (deptField && myDept) outRow[deptField.key] = (DEPTS.find(d => d.name !== myDept) || { name: "其他部门" }).name;
      UI.excelImport({
        title: `Excel 批量导入 · ${mod.name}`,
        fileName: `${mod.name}_导入模板`,
        scopeSubject: mod.name,
        desc: `模板字段由自定义模块「${mod.name}」的字段 schema 自动派生，支持直接下载填写后批量导入。`,
        columns: exCols,
        templateSamples: [sampleRow],
        demoFileName: `${mod.name}_演示导入.xlsx`,
        demoRows: () => [sampleRow, outRow],
        validate(r) {
          if (deptField && PC.scope.level !== "school" && r[deptField.key]) {
            const de = PC.perm.allowDept(r[deptField.key]);
            if (de) return de;
          }
          return null;
        },
        onTemplateDownload: fn => STORE.log(ME(), `下载自定义模块模板·${mod.name}`, fn),
        onCommit(validRows, { fileName }) {
          validRows.forEach(r => addCustomRecord(mod.id, r, "Excel 导入"));
          STORE.log(ME(), `Excel 导入·${mod.name}`, `${validRows.length} 条（${fileName}）`);
          t.reload(); renderKpi();
          return `已批量导入 ${validRows.length} 条「${mod.name}」数据`;
        }
      });
    });

    UI.on(el, "click", "[data-cfg]", () => PC.go("oa/builder", { edit: mod.id }));

    const offRec = STORE.on("custom:record", p => {
      if (!el.isConnected) { offRec(); return; }
      if (p && p.modId === mod.id) { t.reload(); renderKpi(); }
    });
  }

  // 挂到 DOMAIN，供小程序与门户直接读取与动态渲染
  DOMAIN.OA = {
    DOCS: OA_DOCS,
    FLOWS: OA_FLOWS,
    ROOMS: OA_ROOMS,
    MEETINGS: OA_MEETINGS,
    KB: OA_KB,
    ROOM_SLOTS,
    ROOM_EQUIPS,
    checkRoomBooking,
    createRoomBooking,
    renderCustomPage,
    addCustomRecord,
    syncFrontends
  };
  DOMAIN.CUSTOM_MODULES = CUSTOM_MODULES;

  // =========================================================
  // 三、OA 页面 1：公文管理（oa/doc）
  // =========================================================
  PC.page("oa/doc", {
    render(el) {
      el.innerHTML = `
        ${PC.header({
          title: "公文管理",
          desc: "学校收文登记、发文拟稿、红头套打预览与领导在线签批流转，审批进度同步推送至教职工小程序「OA 办公」",
          actions: `<button class="btn" data-import>${icon("file-excel-2-line")}Excel 导入</button><button class="btn primary" data-new>${icon("draft-line")}发文拟稿 / 收文登记</button>`
        })}
        <div data-kpi></div>
        <div class="card" data-tabs></div>`;

      const renderKpi = () => {
        el.querySelector("[data-kpi]").innerHTML = kpis([
          { label: "在办与归档公文", value: OA_DOCS.length, unit: "份", icon: "file-text-line", foot: `发文 ${OA_DOCS.filter(d => d.kind === "发文").length} · 收文 ${OA_DOCS.filter(d => d.kind === "收文").length}` },
          { label: "待领导签批", value: OA_DOCS.filter(d => d.status === "待签批").length, unit: "份", icon: "time-line", tone: OA_DOCS.some(d => d.status === "待签批") ? "warn" : "" },
          { label: "加急 / 特急件", value: OA_DOCS.filter(d => d.level !== "普通").length, unit: "份", icon: "alarm-warning-line", tone: "danger" },
          { label: "已签发 / 归档", value: OA_DOCS.filter(d => ["已签发", "已归档"].includes(d.status)).length, unit: "份", icon: "checkbox-circle-line" }
        ], 4);
      };
      renderKpi();

      const ST_T = { "待签批": "accent", "办理中": "brand", "已签发": "ok", "已归档": "" };
      const LV_T = { "特急": "danger", "加急": "warn", "普通": "" };
      let tbls = [];
      const reloadAll = () => { tbls.forEach(x => x && x.reload()); renderKpi(); };

      function openDoc(doc) {
        const canSign = doc.status === "待签批" || doc.status === "办理中";
        drawer({
          title: `${doc.kind}办理 · ${esc(doc.docNo)}`, width: 760,
          body: `
            <div class="oa-red-doc">
              <div class="oa-red-hd">
                <h2>${esc(SCHOOL.name)}文件</h2>
                <div class="oa-red-meta"><span>文号：${esc(doc.docNo)}</span><span>紧急程度：${esc(doc.level)}</span><span>日期：${esc(doc.date)}</span></div>
              </div>
              <div class="oa-red-title">${esc(doc.title)}</div>
              <div class="oa-red-body">${esc(doc.body)}</div>
              <div class="oa-red-ft">${esc(doc.dept)}<br>${esc(doc.date)}</div>
            </div>
            <div class="card mt12"><div class="card-hd"><h3>签批流转记录</h3>${tag(doc.status, ST_T[doc.status])}</div><div class="card-bd">${timeline(doc.logs)}</div></div>
            ${canSign ? `<div class="card mt12"><div class="card-hd"><h3>领导签批意见</h3></div><div class="card-bd"><textarea class="textarea" data-op-note style="width:100%;min-height:68px;" placeholder="如：同意签发，请各部门严格按时间节点落实。">同意签发，请各相关科室及专业部按期落实。</textarea></div></div>` : ""}`,
          footer: canSign ? [
            { text: "关闭" },
            { text: "退回修改", type: "danger", onClick: d => { const note = d.body.querySelector("[data-op-note]")?.value.trim() || "退回修改"; doc.status = "办理中"; doc.logs.unshift({ time: nowStr(), text: `${ME()} 退回：${note}`, tone: "warn" }); STORE.log(ME(), "退回公文", doc.docNo); STORE.emit("oa:update", { type: "doc", doc }); toast("已退回拟稿科室修改", "warn"); reloadAll(); } },
            { text: "签批并签发", type: "primary", onClick: d => { const note = d.body.querySelector("[data-op-note]")?.value.trim() || "同意签发"; doc.status = "已签发"; doc.logs.unshift({ time: nowStr(), text: `${ME()} 签批通过：${note}`, tone: "ok" }); STORE.log(ME(), "签发公文", `${doc.docNo} ${doc.title}`); STORE.emit("oa:update", { type: "doc", doc }); toast(`公文 ${doc.docNo} 已签发并推送全校`, "ok"); reloadAll(); } }
          ] : [{ text: "关闭" }, doc.status === "已签发" ? { text: "归档入库", onClick: () => { doc.status = "已归档"; doc.logs.unshift({ time: nowStr(), text: `${ME()} 完成电子归档` }); STORE.log(ME(), "公文归档", doc.docNo); toast("已归档至学校文书档案库", "ok"); reloadAll(); } } : null].filter(Boolean)
        });
      }

      const mkTable = (box, kindFilter) => {
        const t = table(box, {
          rowKey: "id", pageSize: 10,
          dataFn: () => kindFilter ? OA_DOCS.filter(d => d.kind === kindFilter) : OA_DOCS,
          filters: [
            { key: "q", placeholder: "文号 / 标题 / 部门", width: 200, match: (r, v) => (r.docNo + r.title + r.dept).includes(v) },
            { key: "status", label: "状态", type: "select", options: Object.keys(ST_T), width: 100 },
            { key: "level", label: "紧急度", type: "select", options: ["特急", "加急", "普通"], width: 95 }
          ],
          columns: [
            { title: "类型", width: 64, render: r => tag(r.kind, r.kind === "发文" ? "brand" : "accent") },
            { title: "发/收文字号", width: 155, render: r => `<span class="num">${esc(r.docNo)}</span>` },
            { title: "公文标题", render: r => `<b>${esc(r.title)}</b>` },
            { title: "主办部门", width: 120, render: r => esc(r.dept) },
            { title: "紧急度", width: 72, render: r => tag(r.level, LV_T[r.level]) },
            { title: "日期", width: 96, render: r => `<span class="num">${r.date}</span>` },
            { title: "状态", width: 82, render: r => tag(r.status, ST_T[r.status]) },
            { title: "操作", cls: "c-ops", render: r => ops([{ op: "view", text: r.status === "待签批" ? "签批" : "查阅" }]) }
          ],
          onRowClick: openDoc, onOp: (op, r) => openDoc(r)
        });
        tbls.push(t);
      };

      tabs(el.querySelector("[data-tabs]"), [
        { key: "all", label: "全部公文", badge: String(OA_DOCS.length), render: b => mkTable(b, "") },
        { key: "out", label: "发文管理", render: b => mkTable(b, "发文") },
        { key: "in", label: "收文办理", render: b => mkTable(b, "收文") }
      ]);

      UI.on(el, "click", "[data-new]", () => {
        const fs = [
          { key: "kind", label: "公文类型", type: "radio", options: ["发文", "收文"], value: "发文" },
          { key: "level", label: "紧急程度", type: "select", options: ["普通", "加急", "特急"], value: "普通" },
          { key: "docNo", label: "发/收文字号", required: true, value: `河理工办〔2026〕${43 + OA_DOCS.length}号` },
          { key: "dept", label: "主办科室", type: "select", required: true, options: DEPTS_ALL, value: "党政办公室" },
          { key: "recipients", label: "主送 / 抄送部门与人员", type: "select", multiple: true, joinSep: "、", full: true, placeholder: "搜索并多选科室或校内教职工", options: DEPTS_ALL.map(d => ({ value: d, label: `[部门] ${d}` })).concat((DATA.TEACHERS || []).slice(0, 40).map(t => ({ value: t.name, label: `${t.name} · ${t.org} · ${t.post}` }))) },
          { key: "title", label: "公文标题", required: true, full: true, placeholder: "请输入公文正式标题" },
          { key: "body", label: "正文内容", type: "textarea", required: true, full: true, placeholder: "请输入正文内容" }
        ];
        drawer({
          title: "发文拟稿 / 收文登记", width: 680, body: form(fs),
          footer: [{ text: "取消" }, {
            text: "提交签批", type: "primary", onClick: d => {
              const v = readForm(d.body, fs); if (!v) return false;
              const doc = { id: STORE.seq("GW2026"), ...v, author: ME(), status: "待签批", date: todayStr, logs: [{ time: nowStr(), text: `${ME()} 创建${v.kind}并提交校领导签批` }] };
              OA_DOCS.unshift(doc);
              STORE.log(ME(), `新建${v.kind}`, `${doc.docNo} ${doc.title}`);
              STORE.emit("oa:update", { type: "doc", doc });
              toast("公文已提交领导签批队列", "ok"); reloadAll();
            }
          }]
        });
      });

      UI.on(el, "click", "[data-import]", () => {
        UI.excelImport({
          title: "Excel 批量导入历史公文台账",
          fileName: "OA公文台账导入模板",
          desc: "支持导入年度收发文登记簿，自动归类至收文/发文台账备查。",
          columns: [
            { key: "kind", label: "公文类型", required: true, width: 80, note: "发文 / 收文", example: "发文" },
            { key: "docNo", label: "文号", required: true, width: 150, note: "如 河理工办〔2026〕45号", example: "河理工办〔2026〕45号" },
            { key: "title", label: "公文标题", required: true, width: 220, note: "完整标题", example: "关于开展校园信息化安全演练的通知" },
            { key: "dept", label: "主办部门", required: true, width: 120, note: "科室或专业部", example: "信息中心" },
            { key: "level", label: "紧急程度", width: 80, note: "普通 / 加急 / 特急", example: "普通" },
            { key: "date", label: "成文日期", width: 100, note: "YYYY-MM-DD", example: todayStr }
          ],
          templateSamples: [{ kind: "发文", docNo: "河理工办〔2026〕45号", title: "关于开展校园信息化安全演练的通知", dept: "信息中心", level: "加急", date: todayStr }],
          demoFileName: "2026年12月公文登记台账.xlsx",
          demoRows: () => [
            { kind: "发文", docNo: "河理工办〔2026〕45号", title: "关于开展校园信息化安全演练的通知", dept: "信息中心", level: "加急", date: todayStr },
            { kind: "收文", docNo: "河教办〔2026〕88号", title: "关于报送 2026 年度教育信息化发展报告的通知", dept: "党政办公室", level: "普通", date: todayStr }
          ],
          validate: r => (r.kind && !["发文", "收文"].includes(r.kind)) ? "公文类型须为发文或收文" : null,
          onCommit(rows, { fileName }) {
            rows.forEach(r => OA_DOCS.unshift({ id: STORE.seq("GW2026"), kind: r.kind, docNo: r.docNo, title: r.title, dept: r.dept, author: ME(), level: ["特急", "加急", "普通"].includes(r.level) ? r.level : "普通", status: "已归档", date: r.date || todayStr, body: `由《${fileName}》批量导入归档。`, logs: [{ time: nowStr(), text: `${ME()} 批量导入归档` }] }));
            STORE.log(ME(), "Excel 导入公文台账", `${rows.length} 份`);
            reloadAll();
          }
        });
      });

      const offOa = STORE.on("oa:update", () => { if (!el.isConnected) { offOa(); return; } reloadAll(); });
    }
  });

  // =========================================================
  // 四、OA 页面 2：流程与审批中心（oa/flow）
  // =========================================================
  PC.page("oa/flow", {
    render(el) {
      el.innerHTML = `
        ${PC.header({
          title: "流程与审批中心",
          desc: "集中办理教职工请假、因公出差、学校用印、公务用车、物资采购及所有自定义审批流程，并与小程序实时同步",
          actions: `<button class="btn" data-go-builder>${icon("apps-2-line")}配置自定义流程</button><button class="btn primary" data-new>${icon("add-line")}发起审批流程</button>`
        })}
        <div data-kpi></div>
        <div class="card" data-tbl></div>`;

      const renderKpi = () => {
        el.querySelector("[data-kpi]").innerHTML = kpis([
          { label: "待我审批", value: OA_FLOWS.filter(x => x.status === "待审批").length, unit: "件", icon: "time-line", tone: OA_FLOWS.some(x => x.status === "待审批") ? "warn" : "" },
          { label: "累计流转流程", value: OA_FLOWS.length, unit: "件", icon: "flow-chart", foot: "含自定义表单审批" },
          { label: "已办结通过", value: OA_FLOWS.filter(x => x.status === "已通过").length, unit: "件", icon: "checkbox-circle-line" },
          { label: "已发布自定义审批", value: CUSTOM_MODULES.filter(m => m.enabled && m.kind === "flow").length, unit: "个", icon: "apps-2-line", foot: "动态热加载生效" }
        ], 4);
      };
      renderKpi();

      const FST = { "待审批": "accent", "已通过": "ok", "已驳回": "danger" };
      const t = table(el.querySelector("[data-tbl]"), {
        rowKey: "id", pageSize: 10, dataFn: () => OA_FLOWS,
        filters: [
          { key: "q", placeholder: "流程单号 / 事项 / 申请人", width: 210, match: (r, v) => (r.id + r.title + r.applicant + r.dept).includes(v) },
          { key: "type", label: "流程类型", type: "select", options: ["学校用印申请", "因公出差", "教职工请假", "物资采购申请", "公务用车"], width: 130 },
          { key: "status", label: "状态", type: "select", options: ["待审批", "已通过", "已驳回"], width: 100 }
        ],
        columns: [
          { title: "单号", width: 112, render: r => `<span class="num">${r.id}</span>` },
          { title: "流程类型", width: 112, render: r => tag(r.type, "brand") },
          { title: "申请事项", render: r => `<b>${esc(r.title)}</b>` },
          { title: "申请人 / 部门", width: 170, render: r => `${esc(r.applicant)} <span class="muted">${esc(r.dept)}</span>` },
          { title: "当前节点", width: 115, render: r => `<span class="muted">${esc(r.node)}</span>` },
          { title: "状态", width: 80, render: r => tag(r.status, FST[r.status]) },
          { title: "操作", cls: "c-ops", render: r => ops([r.status === "待审批" ? { op: "ok", text: "同意" } : null, r.status === "待审批" ? { op: "no", text: "驳回", danger: true } : null, { op: "view", text: "详情" }]) }
        ],
        onRowClick: r => openFlow(r),
        onOp(op, r) {
          if (op === "ok") { approveFlow(r, true); }
          else if (op === "no") { approveFlow(r, false); }
          else openFlow(r);
        }
      });

      function approveFlow(r, pass, comment) {
        r.status = pass ? "已通过" : "已驳回";
        r.node = pass ? "已完成" : "已退回";
        r.logs.unshift({ time: nowStr(), text: `${ME()} ${pass ? "审批通过" : "驳回"}${comment ? "：" + comment : ""}`, tone: pass ? "ok" : "danger" });
        STORE.log(ME(), `OA流程${pass ? "通过" : "驳回"}`, `${r.id} ${r.title}`);
        STORE.emit("oa:update", { type: "flow", flow: r });
        toast(pass ? `已同意「${r.title}」` : `已驳回「${r.title}」`, pass ? "ok" : "warn");
        t.reload(); renderKpi();
      }

      function openFlow(r) {
        const idx = r.status === "待审批" ? 1 : 2;
        drawer({
          title: `流程详情 · ${r.id}`, width: 640,
          body: `${steps([{ label: "提交申请", meta: r.applicant, state: "done" }, { label: r.node, state: idx === 1 ? "cur" : r.status === "已驳回" ? "err" : "done" }, { label: "归档通知", state: r.status === "已通过" ? "done" : "" }])}
            <div class="mt16">${desc([["流程类型", tag(r.type, "brand")], ["审批状态", tag(r.status, FST[r.status])], ["申请人", esc(r.applicant)], ["所属部门", esc(r.dept)], ["申请日期", r.date], ["紧急程度", esc(r.urgent)], ["事项说明", esc(r.detail), true]], 2)}</div>
            <div class="card mt12"><div class="card-hd"><h3>审批轨迹</h3></div><div class="card-bd">${timeline(r.logs)}</div></div>`,
          footer: r.status === "待审批"
            ? [{ text: "关闭" }, { text: "驳回", type: "danger", onClick: () => approveFlow(r, false, "材料需补充") }, { text: "同意通过", type: "primary", onClick: () => approveFlow(r, true, "同意按规定办理") }]
            : [{ text: "关闭" }]
        });
      }

      UI.on(el, "click", "[data-go-builder]", () => PC.go("oa/builder"));
      UI.on(el, "click", "[data-new]", () => {
        const fs = [
          { key: "type", label: "流程类型", type: "select", required: true, options: ["学校用印申请", "因公出差", "教职工请假", "物资采购申请", "公务用车"] },
          { key: "urgent", label: "紧急程度", type: "radio", options: ["普通", "加急"], value: "普通" },
          { key: "dept", label: "申请部门", type: "select", required: true, options: DEPTS_ALL, value: "党政办公室" },
          { key: "approvers", label: "审批人 / 抄送教师", type: "select", multiple: true, joinSep: "、", placeholder: "搜索并多选审批/抄送教职工", options: (DATA.TEACHERS || []).slice(0, 40).map(t => ({ value: t.name, label: `${t.name} · ${t.org} · ${t.post}` })) },
          { key: "title", label: "申请标题", required: true, full: true, placeholder: "简述审批事项" },
          { key: "detail", label: "详细说明", type: "textarea", required: true, full: true, placeholder: "填写时间、金额、事由等" }
        ];
        drawer({
          title: "发起 OA 审批流程", width: 600, body: form(fs),
          footer: [{ text: "取消" }, {
            text: "提交审批", type: "primary", onClick: d => {
              const v = readForm(d.body, fs); if (!v) return false;
              const rec = { id: STORE.seq("LC2026"), ...v, applicant: ME(), date: todayStr, status: "待审批", node: "部门负责人审批", logs: [{ time: nowStr(), text: `${ME()} 发起${v.type}` }] };
              OA_FLOWS.unshift(rec);
              STORE.log(ME(), "发起OA流程", `${rec.id} ${rec.title}`);
              STORE.emit("oa:update", { type: "flow", flow: rec });
              toast("审批申请已提交并推送审批人", "ok"); t.reload(); renderKpi();
            }
          }]
        });
      });

      const offOa = STORE.on("oa:update", () => { if (!el.isConnected) { offOa(); return; } t.reload(); renderKpi(); });
    }
  });

  // ---------- 共享会议室预约抽屉（供 oa/meeting 与 oa/rooms 共用） ----------
  function openBookRoomDrawer(preset = {}, onDone) {
    const availRooms = OA_ROOMS.filter(r => r.status === "可用");
    if (!availRooms.length) { toast("当前暂无可用会议室，请先在会议室管理中启用", "warn"); return; }
    const tOpts = (DATA.TEACHERS || []).slice(0, 45).map(t => ({ value: t.name, label: `${t.name} · ${t.org} · ${t.post}` }));
    const rOpts = OA_ROOMS.map(r => ({
      value: r.name,
      label: `${r.name}（${r.cap}人 · ${r.status}${r.needApproval ? " · 需审批" : " · 免审即约"}）`
    }));
    const defaultRoom = preset.room || availRooms[0].name;
    const fs = [
      { key: "title", label: "会议主题", required: true, full: true, placeholder: "请输入会议或活动主题" },
      { key: "room", label: "预约会议室", type: "select", required: true, options: rOpts, value: defaultRoom },
      { key: "dept", label: "申请部门", type: "select", required: true, options: DEPTS_ALL, value: (PC.scope && PC.scope.dept) || "党政办公室" },
      { key: "date", label: "使用日期", type: "date", required: true, value: preset.date || todayStr },
      { key: "slot", label: "预约时段", type: "select", required: true, options: ROOM_SLOTS, value: preset.slot || ROOM_SLOTS[0] },
      { key: "host", label: "主持人", type: "select", required: true, options: tOpts, value: tOpts[0] ? tOpts[0].value : ME() },
      { key: "attendees", label: "预计参会人数", type: "number", required: true, value: 20 },
      { key: "participants", label: "参会教师 / 通知对象", type: "select", multiple: true, full: true, placeholder: "搜索姓名或部门，可多选参会教职工", options: tOpts }
    ];
    drawer({
      title: "预约会议室 / 发起会议通知", width: 640,
      body: `<div class="cm-banner" style="margin-bottom:12px;">${icon("shield-check-line")}<span>系统自动校验会议室状态（维护/停用自动拦截）及同日期时段冲突；标注「需审批」的大型或专用会议室提交后将推送党政办审核。</span></div>${form(fs)}`,
      footer: [{ text: "取消" }, {
        text: "提交预约", type: "primary", onClick: d => {
          const v = readForm(d.body, fs); if (!v) return false;
          const res = createRoomBooking({ ...v, applicant: ME() }, "PC 端");
          if (!res.ok) { toast(res.reason, "danger"); return false; }
          toast(res.needApproval ? `预约申请已提交，待党政办审批（${v.room}）` : `预约成功（${v.room} ${v.date} ${v.slot}），已同步推送参会通知`, "ok");
          onDone && onDone(res.record);
        }
      }]
    });
  }

  // =========================================================
  // 五、OA 页面 3：会议与日程管理（oa/meeting）
  // =========================================================
  PC.page("oa/meeting", {
    render(el) {
      el.innerHTML = `
        ${PC.header({
          title: "会议与日程管理",
          desc: "支持校内会议通知下发、参会回执统计、会议室预约冲突自动检测及会议纪要归档",
          actions: `<button class="btn" data-go-rooms>${icon("building-2-line")}会议室管理</button><button class="btn primary" data-new>${icon("calendar-event-line")}预约会议室 / 发起会议</button>`
        })}
        <div data-kpi></div>
        <div class="card" data-tabs></div>`;

      const renderKpi = () => {
        const activeRooms = OA_ROOMS.filter(r => r.status === "可用").length;
        const pend = OA_MEETINGS.filter(m => m.approval === "待审批").length;
        el.querySelector("[data-kpi]").innerHTML = kpis([
          { label: "近期会议", value: OA_MEETINGS.filter(m => m.approval !== "已驳回" && m.status !== "已取消").length, unit: "场", icon: "calendar-event-line", foot: `待召开 ${OA_MEETINGS.filter(m => m.status === "待召开" || m.status === "即将开始").length} 场 · 待审批 ${pend} 场` },
          { label: "校内可用会议室", value: `${activeRooms}/${OA_ROOMS.length}`, unit: "间", icon: "building-2-line", foot: `维护/停用 ${OA_ROOMS.length - activeRooms} 间` },
          { label: "平均参会回执率", value: "91.8", unit: "%", icon: "checkbox-circle-line" },
          { label: "已归档会议纪要", value: OA_MEETINGS.filter(m => m.minutes).length, unit: "份", icon: "file-text-line" }
        ], 4);
      };
      renderKpi();

      let mt = null, roomBox = null;
      const RM_TONE = { "可用": "ok", "维护中": "warn", "已停用": "danger" };
      const renderRooms = () => {
        if (!roomBox) return;
        roomBox.innerHTML = `<div class="oa-room-grid">${OA_ROOMS.map(rm => {
          const booked = OA_MEETINGS.filter(m => m.room === rm.name && !["已结束", "已驳回", "已取消"].includes(m.status));
          return `<div class="oa-room">
            <div class="oa-room-hd">
              <b>${esc(rm.name)}</b>
              <div class="row" style="gap:4px;">${tag(rm.status, RM_TONE[rm.status] || "")}${tag(`容纳 ${rm.cap} 人`, "brand")}</div>
            </div>
            <div class="muted" style="font-size:12px;">${esc(rm.building)} ${esc(rm.floor)} · ${esc(rm.type)} · ${rm.needApproval ? "需审批" : "免审即约"}</div>
            <div class="muted" style="font-size:12px;">${esc(rm.equip)}</div>
            <div class="oa-room-slots">
              ${rm.status !== "可用"
                ? `<div class="oa-slot lock">当前${esc(rm.status)}：${esc(rm.note || "暂不可预约")}</div>`
                : booked.length
                  ? booked.map(b => `<div class="oa-slot ${b.approval === "待审批" ? "warn" : ""}"><b>${esc(b.date)} ${esc(b.slot)}</b> ${b.approval === "待审批" ? "（待审批）" : ""}<br>${esc(b.title)}（${esc(b.dept)}）</div>`).join("")
                  : `<div class="oa-slot free">近期时段空闲，可直接预约</div>`}
            </div>
            <div class="row between" style="margin-top:auto;padding-top:6px;border-top:1px dashed var(--line-2);">
              <span class="muted" style="font-size:11.5px;">管理员：${esc(rm.manager)}</span>
              <button type="button" class="btn sm ${rm.status === "可用" ? "primary" : ""}" data-quick-book="${esc(rm.name)}" ${rm.status !== "可用" ? "disabled" : ""}>${rm.status === "可用" ? "立即预约" : rm.status}</button>
            </div>
          </div>`;
        }).join("")}</div>`;
      };

      const MST = { "即将开始": "accent", "待召开": "brand", "待审批": "warn", "已结束": "ok", "已驳回": "danger", "已取消": "" };
      tabs(el.querySelector("[data-tabs]"), [
        {
          key: "list", label: "会议通知与纪要",
          render(box) {
            mt = table(box, {
              rowKey: "id", pageSize: 10, dataFn: () => OA_MEETINGS,
              columns: [
                { title: "会议主题", render: r => `<b>${esc(r.title)}</b>` },
                { title: "会议室", width: 155, render: r => esc(r.room) },
                { title: "会议时间", width: 160, render: r => `<span class="num">${r.date} ${r.slot}</span>` },
                { title: "牵头部门 / 主持", width: 155, render: r => `${esc(r.dept)} · ${esc(r.host)}` },
                { title: "回执", width: 84, render: r => `<span class="num">${r.confirmed}/${r.attendees}</span>` },
                { title: "状态", width: 82, render: r => tag(r.status, MST[r.status] || "") },
                { title: "操作", cls: "c-ops", render: () => ops([{ op: "view", text: "纪要与回执" }]) }
              ],
              onRowClick: r => openMeeting(r),
              onOp: (op, r) => openMeeting(r)
            });
          }
        },
        { key: "rooms", label: "会议室预约看板", badge: String(OA_ROOMS.length), render(box) { roomBox = box; renderRooms(); } }
      ]);

      function openMeeting(m) {
        drawer({
          title: `会议详情 · ${m.id}`, width: 640,
          body: `${desc([["会议主题", `<b>${esc(m.title)}</b>`, true], ["会议室", esc(m.room)], ["会议时间", `${m.date} ${m.slot}`], ["牵头部门", esc(m.dept)], ["主持人", esc(m.host)], ["审批状态", tag(m.approval || "已通过", MST[m.approval || "已通过"] || "ok")], ["回执进度", `${m.confirmed} / ${m.attendees} 人已确认`], ["会议状态", tag(m.status, MST[m.status] || "")]], 2)}
            <div class="card mt12"><div class="card-hd"><h3>会议纪要与议定事项</h3></div><div class="card-bd"><textarea class="textarea" data-min style="width:100%;min-height:110px;" placeholder="记录会议纪要与任务分工...">${esc(m.minutes || "")}</textarea></div></div>`,
          footer: [
            { text: "关闭" },
            { text: "保存会议纪要", type: "primary", onClick: d => { m.minutes = d.body.querySelector("[data-min]").value.trim(); STORE.log(ME(), "更新会议纪要", m.title); STORE.emit("oa:update", { type: "meeting", meeting: m }); toast("会议纪要已保存并归档", "ok"); mt && mt.reload(); renderKpi(); } }
          ]
        });
      }

      UI.on(el, "click", "[data-go-rooms]", () => PC.go("oa/rooms"));
      UI.on(el, "click", "[data-new]", () => openBookRoomDrawer({}, () => { mt && mt.reload(); renderRooms(); renderKpi(); }));
      UI.on(el, "click", "[data-quick-book]", (e, b) => openBookRoomDrawer({ room: b.dataset.quickBook }, () => { mt && mt.reload(); renderRooms(); renderKpi(); }));

      const offOa = STORE.on("oa:update", () => { if (!el.isConnected) { offOa(); return; } mt && mt.reload(); renderRooms(); renderKpi(); });
    }
  });

  // =========================================================
  // 五（续）、OA 页面 3B：会议室管理（oa/rooms）
  // =========================================================
  PC.page("oa/rooms", {
    render(el) {
      const canManage = PC.perm.canManageRooms();
      const RM_TONE = { "可用": "ok", "维护中": "warn", "已停用": "danger" };
      const AP_TONE = { "待审批": "warn", "已通过": "ok", "已驳回": "danger", "已取消": "" };
      let schedDate = todayStr;
      let rt = null, bt = null, schedBox = null;

      el.innerHTML = `
        ${PC.header({
          title: "会议室管理",
          desc: "统一维护校内会议室与报告厅档案、设施配置、启停维护状态，支持可视化时段占用矩阵、冲突拦截与预约审批",
          actions: `<button class="btn" data-go-meet>${icon("calendar-event-line")}会议与日程</button><button class="btn ${canManage ? "" : "primary"}" data-book>${icon("calendar-check-line")}预约会议室</button>${canManage ? `<button class="btn primary" data-add-room>${icon("add-line")}新增会议室</button>` : ""}`
        })}
        ${canManage ? "" : `<div class="cm-banner">${icon("shield-user-line")}<span>当前角色（${esc(PC.perm.current().role)}）可实时查看校内会议室设施、时段占用并在线提交预约；会议室档案增改、维护停用及大型场馆预约审批由党政办 / 校级管理员统一管理。</span></div>`}
        <div data-kpi></div>
        <div class="card" data-tabs></div>`;

      const renderKpi = () => {
        const totalCap = OA_ROOMS.reduce((s, r) => s + (+r.cap || 0), 0);
        const avail = OA_ROOMS.filter(r => r.status === "可用").length;
        const pend = OA_MEETINGS.filter(m => m.approval === "待审批").length;
        const activeBook = OA_MEETINGS.filter(m => !["已结束", "已驳回", "已取消"].includes(m.status)).length;
        el.querySelector("[data-kpi]").innerHTML = kpis([
          { label: "校内会议室总数", value: OA_ROOMS.length, unit: "间", icon: "building-2-line", foot: `合计容纳 ${fmt(totalCap)} 人` },
          { label: "当前开放可用", value: avail, unit: "间", icon: "checkbox-circle-line", foot: `维护/停用 ${OA_ROOMS.length - avail} 间` },
          { label: "待审批预约", value: pend, unit: "条", icon: "time-line", tone: pend ? "warn" : "", foot: "报告厅与专用室需审批" },
          { label: "有效预约场次", value: activeBook, unit: "场", icon: "calendar-check-line", foot: "系统自动检测时段冲突" }
        ], 4);
      };
      renderKpi();

      const refreshAll = () => {
        renderKpi();
        rt && rt.reload();
        bt && bt.reload();
        renderSchedule();
        const tBtns = el.querySelectorAll("[data-tabs] .tabs .tab");
        if (tBtns[0]) { const b = tBtns[0].querySelector(".badge"); if (b) b.textContent = String(OA_ROOMS.length); }
        if (tBtns[2]) {
          const pc = pendCnt();
          let b = tBtns[2].querySelector(".badge");
          if (pc) {
            if (!b) { b = document.createElement("span"); b.className = "badge"; tBtns[2].appendChild(b); }
            b.textContent = String(pc);
          } else if (b) b.remove();
        }
      };

      const guardRoomAdmin = () => {
        if (!canManage) { toast("权限受限：仅党政办、总务科及校级管理员可维护会议室档案或审批预约", "warn"); return false; }
        return true;
      };

      const openRoomDrawer = (room = null) => {
        if (!guardRoomAdmin()) return;
        const isEdit = !!room;
        const tOpts = (DATA.TEACHERS || []).slice(0, 45).map(t => ({ value: t.name, label: `${t.name} · ${t.org}` }));
        const mgrOpts = [{ value: "刘*明", label: "刘*明 · 党政办公室" }, { value: "吴*平", label: "吴*平 · 教务科" }, { value: "王*强", label: "王*强 · 实训中心" }, { value: "张*华", label: "张*华 · 总务科" }, ...tOpts];
        const fs = [
          { key: "name", label: "会议室名称", required: true, full: true, value: room ? room.name : "", placeholder: "例如：明德楼三楼多功能会议室 305" },
          { key: "building", label: "所在楼栋", type: "select", required: true, options: ROOM_BUILDINGS, value: room ? room.building : ROOM_BUILDINGS[0] },
          { key: "floor", label: "楼层 / 房号", required: true, value: room ? room.floor : "3F", placeholder: "如：3F" },
          { key: "type", label: "会议室类型", type: "select", required: true, options: ROOM_TYPES, value: room ? room.type : ROOM_TYPES[1] },
          { key: "cap", label: "容纳人数", type: "number", required: true, value: room ? room.cap : 40 },
          { key: "manager", label: "责任管理员", type: "select", required: true, options: mgrOpts, value: room ? room.manager : "刘*明" },
          { key: "managerDept", label: "归口管理科室", type: "select", required: true, options: DEPTS_ALL, value: room ? room.managerDept : "党政办公室" },
          { key: "phone", label: "管理员联系电话", value: room ? room.phone : "0762-3692108", placeholder: "办公分机或脱敏手机号" },
          { key: "status", label: "当前状态", type: "radio", required: true, options: ["可用", "维护中", "已停用"], value: room ? room.status : "可用" },
          { key: "needApproval", label: "预约审批规则", type: "radio", required: true, options: ["免审即约", "需党政办审批"], value: room && room.needApproval ? "需党政办审批" : "免审即约" },
          { key: "equips", label: "配备设施（可搜索多选）", type: "select", multiple: true, required: true, full: true, placeholder: "搜索并多选大屏、音响、视频会议、录播等设施", options: ROOM_EQUIPS, value: room ? (room.equips || []) : ["LED 大屏", "无线投屏"] },
          { key: "note", label: "使用说明 / 维护备注", type: "textarea", full: true, value: room ? (room.note || "") : "", placeholder: "如：设备使用须知或维护预计恢复时间" }
        ];
        drawer({
          title: isEdit ? `编辑会议室 · ${room.id}` : "新增校内会议室",
          width: 640, body: form(fs),
          footer: [{ text: "取消" }, {
            text: isEdit ? "保存修改" : "确认新增", type: "primary", onClick: d => {
              const v = readForm(d.body, fs); if (!v) return false;
              const dup = OA_ROOMS.find(r => r.name === v.name && (!isEdit || r.id !== room.id));
              if (dup) { toast(`会议室名称「${v.name}」已存在`, "danger"); return false; }
              const eqArr = Array.isArray(v.equips) ? v.equips : [];
              const oldName = room ? room.name : "";
              const payload = {
                name: v.name, building: v.building, floor: v.floor, type: v.type,
                cap: Math.max(4, +v.cap || 20), equips: eqArr, equip: eqArr.join(" / "),
                manager: v.manager, managerDept: v.managerDept, phone: v.phone || "0762-3692108",
                needApproval: v.needApproval === "需党政办审批", status: v.status, note: v.note || ""
              };
              if (isEdit) {
                Object.assign(room, payload);
                if (oldName && oldName !== payload.name) {
                  OA_MEETINGS.forEach(m => { if (m.room === oldName) m.room = payload.name; });
                }
                STORE.log(ME(), "编辑会议室档案", `${room.id} ${room.name}（${room.status}）`);
                toast(`已更新会议室「${room.name}」`, "ok");
              } else {
                const nr = { id: "RM" + String(OA_ROOMS.length + 1).padStart(2, "0"), ...payload };
                OA_ROOMS.push(nr);
                STORE.log(ME(), "新增会议室档案", `${nr.id} ${nr.name}（容纳 ${nr.cap} 人）`);
                toast(`已新增会议室「${nr.name}」并同步至会议预约系统`, "ok");
              }
              STORE.emit("oa:update", { type: "room" });
              refreshAll();
            }
          }]
        });
      };

      const toggleRoomStatus = rm => {
        if (!guardRoomAdmin()) return;
        const fs = [
          { key: "status", label: "变更会议室状态", type: "radio", required: true, full: true, options: ["可用", "维护中", "已停用"], value: rm.status === "可用" ? "维护中" : "可用" },
          { key: "note", label: "维护原因 / 恢复说明", type: "textarea", full: true, value: rm.note || "", placeholder: "如：投影检修暂停预约，预计 12-08 恢复开放" }
        ];
        modal({
          title: `会议室状态维护 · ${rm.name}`,
          width: 480, body: form(fs),
          footer: [{ text: "取消" }, {
            text: "确认变更", type: "primary", onClick: d => {
              const v = readForm(d.body, fs); if (!v) return false;
              rm.status = v.status;
              rm.note = v.note || "";
              STORE.log(ME(), "变更会议室状态", `${rm.name} → ${rm.status}`);
              STORE.emit("oa:update", { type: "room", room: rm });
              toast(`已将「${rm.name}」设为「${rm.status}」`, rm.status === "可用" ? "ok" : "warn");
              refreshAll();
            }
          }]
        });
      };

      const approveBooking = (m, pass) => {
        if (!guardRoomAdmin()) return;
        m.approval = pass ? "已通过" : "已驳回";
        m.status = pass ? "待召开" : "已驳回";
        STORE.log(ME(), pass ? "审批通过会议室预约" : "驳回会议室预约", `${m.id} ${m.room} ${m.date} ${m.slot}`);
        STORE.emit("oa:update", { type: "meeting", meeting: m });
        toast(pass ? `已同意「${m.room}」预约申请` : `已驳回「${m.room}」预约申请`, pass ? "ok" : "warn");
        refreshAll();
      };

      const openBookingDetail = m => {
        const isPend = m.approval === "待审批";
        drawer({
          title: `预约详情 · ${m.id}`, width: 580,
          body: desc([
            ["预约单号", `<span class="num">${esc(m.id)}</span>`],
            ["审批状态", tag(m.approval || "已通过", AP_TONE[m.approval || "已通过"] || "ok")],
            ["会议主题", `<b>${esc(m.title)}</b>`, true],
            ["预约会议室", esc(m.room)],
            ["使用时段", `<span class="num">${esc(m.date)} ${esc(m.slot)}</span>`],
            ["申请部门", esc(m.dept)],
            ["申请人 / 主持", `${esc(m.applicant || m.host)} · ${esc(m.host)}`],
            ["预计人数", `${m.attendees} 人`],
            ["提交来源", esc(m.source || "PC 端")]
          ], 2),
          footer: isPend && canManage
            ? [{ text: "关闭" }, { text: "驳回预约", type: "danger", onClick: () => approveBooking(m, false) }, { text: "审批通过", type: "primary", onClick: () => approveBooking(m, true) }]
            : [{ text: "关闭" }]
        });
      };

      function renderSchedule() {
        if (!schedBox) return;
        const quickDates = [
          [todayStr, `今天 (${todayStr.slice(5)})`],
          [fmtDate(daysAgo(-1)), `明天 (${fmtDate(daysAgo(-1)).slice(5)})`],
          [fmtDate(daysAgo(-2)), `后天 (${fmtDate(daysAgo(-2)).slice(5)})`]
        ];
        schedBox.innerHTML = `
          <div class="oa-mtx-bar">
            <div class="oa-mtx-dates">
              ${quickDates.map(([d, l]) => `<button type="button" class="btn sm ${schedDate === d ? "primary" : ""}" data-sdate="${d}">${l}</button>`).join("")}
              <input type="date" class="input" data-sdate-in value="${esc(schedDate)}" style="width:146px;height:30px;">
            </div>
            <div class="oa-mtx-lg">
              <span><i style="background:#E8F2FC;border:1px solid var(--brand);"></i>已占用</span>
              <span><i style="background:#FFF3E0;border:1px solid var(--accent);"></i>待审批</span>
              <span><i style="background:#F7FBFF;border:1px dashed var(--brand);"></i>空闲可约（点击即约）</span>
              <span><i style="background:var(--muted-50);border:1px solid var(--line);"></i>维护 / 停用</span>
            </div>
          </div>
          <div style="overflow-x:auto;">
            <table class="oa-mtx">
              <thead>
                <tr>
                  <th>会议室（状态 / 容量）</th>
                  ${ROOM_SLOTS.map(sl => `<th class="num">${sl}</th>`).join("")}
                </tr>
              </thead>
              <tbody>
                ${OA_ROOMS.map(rm => `<tr>
                  <td class="oa-mtx-rm">
                    <b>${esc(rm.name)}</b>
                    <small>${esc(rm.building)} ${esc(rm.floor)} · 容纳 ${rm.cap} 人 · ${tag(rm.status, RM_TONE[rm.status] || "")}</small>
                  </td>
                  ${ROOM_SLOTS.map(sl => {
                    if (rm.status !== "可用") {
                      return `<td><div class="oa-mtx-lock">${esc(rm.status)}<br>${esc((rm.note || "暂不可预约").slice(0, 18))}</div></td>`;
                    }
                    const hit = OA_MEETINGS.find(m => m.room === rm.name && m.date === schedDate && m.slot === sl && !["已驳回", "已取消"].includes(m.approval) && m.status !== "已取消");
                    if (hit) {
                      const pend = hit.approval === "待审批";
                      return `<td><button type="button" class="oa-mtx-busy ${pend ? "pend" : ""}" data-view-bk="${esc(hit.id)}">
                        <b class="ellipsis">${pend ? "[待审] " : ""}${esc(hit.title)}</b>
                        <small>${esc(hit.dept)} · ${hit.attendees}人</small>
                      </button></td>`;
                    }
                    return `<td><button type="button" class="oa-mtx-free" data-slot-book="${esc(rm.name)}" data-slot="${esc(sl)}"><span>空闲</span><small>+ 点击预约</small></button></td>`;
                  }).join("")}
                </tr>`).join("")}
              </tbody>
            </table>
          </div>`;
      }

      const pendCnt = () => OA_MEETINGS.filter(m => m.approval === "待审批").length;
      tabs(el.querySelector("[data-tabs]"), [
        {
          key: "archive", label: "会议室档案管理", badge: String(OA_ROOMS.length),
          render(box) {
            rt = table(box, {
              rowKey: "id", pageSize: 10, dataFn: () => OA_ROOMS,
              filters: [
                { key: "q", placeholder: "搜索会议室名称、设备或管理员", width: 220, match: (r, v) => (r.name + r.equip + r.manager + r.building).includes(v) },
                { key: "building", label: "楼栋", type: "select", options: ROOM_BUILDINGS, width: 110 },
                { key: "status", label: "状态", type: "select", options: ["可用", "维护中", "已停用"], width: 100 }
              ],
              columns: [
                { title: "编号", width: 72, render: r => `<span class="num">${esc(r.id)}</span>` },
                { title: "会议室名称 / 位置", render: r => `<b>${esc(r.name)}</b><div class="muted" style="font-size:11.5px;margin-top:2px;">${esc(r.building)} ${esc(r.floor)} · ${esc(r.type)}</div>` },
                { title: "容纳人数", width: 90, align: "right", render: r => `<b class="num">${r.cap}</b> 人` },
                { title: "配备设施", render: r => `<div style="display:flex;flex-wrap:wrap;gap:4px;">${(r.equips || r.equip.split(" / ")).slice(0, 4).map(e => tag(e, "")).join("")}</div>` },
                { title: "管理员 / 科室", width: 145, render: r => `${esc(r.manager)}<div class="muted" style="font-size:11px;">${esc(r.managerDept)}</div>` },
                { title: "审批规则", width: 92, render: r => r.needApproval ? tag("需审批", "accent") : tag("免审即约", "brand") },
                { title: "状态", width: 82, render: r => tag(r.status, RM_TONE[r.status] || "") },
                {
                  title: "操作", cls: "c-ops",
                  render: r => ops([
                    r.status === "可用" ? { op: "book", text: "预约" } : null,
                    canManage ? { op: "edit", text: "编辑" } : null,
                    canManage ? { op: "toggle", text: r.status === "可用" ? "维护/停用" : "恢复启用" } : null,
                    canManage ? { op: "del", text: "删除", danger: true } : null
                  ])
                }
              ],
              onOp(op, r) {
                if (op === "book") openBookRoomDrawer({ room: r.name }, refreshAll);
                else if (op === "edit") openRoomDrawer(r);
                else if (op === "toggle") toggleRoomStatus(r);
                else if (op === "del") {
                  if (!guardRoomAdmin()) return;
                  const used = OA_MEETINGS.some(m => m.room === r.name && !["已结束", "已驳回", "已取消"].includes(m.status));
                  if (used) { toast(`无法删除：「${r.name}」尚有待召开或待审批的预约场次，请先调整或改为停用`, "danger"); return; }
                  confirm(`确认删除会议室「${esc(r.name)}」？`, () => {
                    const i = OA_ROOMS.indexOf(r); if (i >= 0) OA_ROOMS.splice(i, 1);
                    STORE.log(ME(), "删除会议室档案", `${r.id} ${r.name}`);
                    STORE.emit("oa:update", { type: "room" });
                    toast("已删除会议室档案", "ok");
                    refreshAll();
                  }, { danger: true });
                }
              }
            });
          }
        },
        {
          key: "schedule", label: "可视化占用排期表",
          render(box) { schedBox = box; renderSchedule(); }
        },
        {
          key: "approvals", label: "预约审批与记录", badge: pendCnt() ? String(pendCnt()) : "",
          render(box) {
            bt = table(box, {
              rowKey: "id", pageSize: 10, dataFn: () => OA_MEETINGS,
              filters: [
                { key: "q", placeholder: "搜索会议主题、会议室或部门", width: 220, match: (r, v) => (r.title + r.room + r.dept + (r.applicant || "")).includes(v) },
                { key: "approval", label: "审批状态", type: "select", options: ["待审批", "已通过", "已驳回", "已取消"], width: 105 },
                { key: "room", label: "会议室", type: "select", options: OA_ROOMS.map(r => r.name), width: 160 }
              ],
              columns: [
                { title: "单号", width: 108, render: r => `<span class="num">${esc(r.id)}</span>` },
                { title: "预约会议室", width: 155, render: r => `<b>${esc(r.room)}</b>` },
                { title: "会议主题", render: r => esc(r.title) },
                { title: "使用时间", width: 156, render: r => `<span class="num">${esc(r.date)} ${esc(r.slot)}</span>` },
                { title: "申请部门 / 人", width: 145, render: r => `${esc(r.dept)}<div class="muted" style="font-size:11px;">${esc(r.applicant || r.host)} · ${r.attendees}人</div>` },
                { title: "审批状态", width: 86, render: r => tag(r.approval || "已通过", AP_TONE[r.approval || "已通过"] || "ok") },
                {
                  title: "操作", cls: "c-ops",
                  render: r => ops([
                    canManage && r.approval === "待审批" ? { op: "ok", text: "同意" } : null,
                    canManage && r.approval === "待审批" ? { op: "no", text: "驳回", danger: true } : null,
                    !["已结束", "已驳回", "已取消"].includes(r.status) ? { op: "cancel", text: "取消预约", danger: true } : null,
                    { op: "view", text: "详情" }
                  ])
                }
              ],
              onRowClick: r => openBookingDetail(r),
              onOp(op, r) {
                if (op === "ok") approveBooking(r, true);
                else if (op === "no") approveBooking(r, false);
                else if (op === "cancel") {
                  confirm(`确认取消「${esc(r.room)}」（${r.date} ${r.slot}）的预约？取消后时段立即释放。`, () => {
                    r.approval = "已取消"; r.status = "已取消";
                    STORE.log(ME(), "取消会议室预约", `${r.id} ${r.room}`);
                    STORE.emit("oa:update", { type: "meeting", meeting: r });
                    toast("预约已取消，会议室时段已释放", "ok");
                    refreshAll();
                  }, { danger: true });
                } else openBookingDetail(r);
              }
            });
          }
        }
      ]);

      UI.on(el, "click", "[data-go-meet]", () => PC.go("oa/meeting"));
      UI.on(el, "click", "[data-book]", () => openBookRoomDrawer({}, refreshAll));
      UI.on(el, "click", "[data-add-room]", () => openRoomDrawer(null));
      UI.on(el, "click", "[data-sdate]", (e, b) => { schedDate = b.dataset.sdate; renderSchedule(); });
      UI.on(el, "change", "[data-sdate-in]", (e, inp) => { if (inp.value) { schedDate = inp.value; renderSchedule(); } });
      UI.on(el, "click", "[data-slot-book]", (e, b) => openBookRoomDrawer({ room: b.dataset.slotBook, date: schedDate, slot: b.dataset.slot }, refreshAll));
      UI.on(el, "click", "[data-view-bk]", (e, b) => {
        const hit = OA_MEETINGS.find(m => m.id === b.dataset.viewBk);
        if (hit) openBookingDetail(hit);
      });

      const offOa = STORE.on("oa:update", () => { if (!el.isConnected) { offOa(); return; } refreshAll(); });
    }
  });

  // =========================================================
  // 六、OA 页面 4：校内知识库与制度文档（oa/kb）
  // =========================================================
  PC.page("oa/kb", {
    render(el) {
      const CATS = ["全部文档", "党建与校务制度", "教务教学规范", "学生管理细则", "财务报销指南", "实习安全手册", "常用表格模板"];
      let curCat = "全部文档";
      el.innerHTML = `
        ${PC.header({
          title: "校内知识库与制度文档",
          desc: "集中沉淀学校规章制度、办事流程规范、安全管理手册及常用行政表格，全校教职工随时检索查阅",
          actions: `<button class="btn primary" data-new>${icon("add-line")}上传制度文档</button>`
        })}
        <div class="oa-kb-split">
          <div class="card"><div class="card-hd"><h3>知识分类</h3></div><div class="tree" data-tree></div></div>
          <div class="card" data-tbl></div>
        </div>`;

      const renderTree = () => {
        el.querySelector("[data-tree]").innerHTML = CATS.map(c => {
          const n = c === "全部文档" ? OA_KB.length : OA_KB.filter(x => x.cat === c).length;
          return `<div class="tn ${c === curCat ? "on" : ""}" data-c="${esc(c)}">${icon("book-2-line")}<span>${esc(c)}</span><span class="cnt">${n}</span></div>`;
        }).join("");
      };
      renderTree();

      const t = table(el.querySelector("[data-tbl]"), {
        rowKey: "id", pageSize: 10,
        dataFn: () => curCat === "全部文档" ? OA_KB : OA_KB.filter(x => x.cat === curCat),
        filters: [{ key: "q", placeholder: "搜索制度名称 / 部门 / 内容", width: 240, match: (r, v) => (r.title + r.dept + r.body).includes(v) }],
        columns: [
          { title: "文档标题", render: r => `<b>${esc(r.title)}</b>` },
          { title: "分类", width: 120, render: r => tag(r.cat, "brand") },
          { title: "发布科室", width: 115, render: r => esc(r.dept) },
          { title: "格式", width: 64, render: r => `<span class="num muted">${r.ext}</span>` },
          { title: "阅读", width: 70, align: "right", render: r => `<span class="num">${r.views}</span>` },
          { title: "更新日期", width: 96, render: r => `<span class="num">${r.date}</span>` },
          { title: "操作", cls: "c-ops", render: () => ops([{ op: "read", text: "阅读" }]) }
        ],
        onRowClick: r => readDoc(r),
        onOp: (op, r) => readDoc(r)
      });

      function readDoc(r) {
        r.views++;
        drawer({
          title: esc(r.title), width: 660,
          body: `${desc([["所属分类", tag(r.cat, "brand")], ["责任科室", esc(r.dept)], ["文档格式", r.ext], ["更新日期", r.date], ["累计阅读", `${r.views} 次`]], 2)}
            <div class="card mt12"><div class="card-hd"><h3>正文摘要与条款说明</h3></div><div class="card-bd" style="line-height:1.9;font-size:13.5px;white-space:pre-wrap;">${esc(r.body)}</div></div>`,
          footer: [{ text: "关闭" }, { text: "下载原件", type: "primary", onClick: () => { STORE.log(ME(), "下载知识库文档", r.title); toast(`已下载《${r.title}.${r.ext.toLowerCase()}》`, "ok"); return false; } }]
        });
        t.reload();
      }

      UI.on(el, "click", "[data-c]", (e, b) => { curCat = b.dataset.c; renderTree(); t.reload(); });
      UI.on(el, "click", "[data-new]", () => {
        const fs = [
          { key: "title", label: "文档标题", required: true, full: true },
          { key: "cat", label: "所属分类", type: "select", required: true, options: CATS.slice(1) },
          { key: "dept", label: "发布科室", type: "select", required: true, options: DEPTS_ALL, value: "党政办公室" },
          { key: "ext", label: "文件格式", type: "select", options: ["PDF", "DOCX", "XLSX", "ZIP"], value: "PDF" },
          { key: "body", label: "正文内容 / 摘要", type: "textarea", required: true, full: true }
        ];
        drawer({
          title: "上传校内制度文档", width: 600, body: form(fs),
          footer: [{ text: "取消" }, {
            text: "发布入库", type: "primary", onClick: d => {
              const v = readForm(d.body, fs); if (!v) return false;
              OA_KB.unshift({ id: STORE.seq("KB"), ...v, date: todayStr, views: 1 });
              STORE.log(ME(), "上传知识库文档", v.title);
              toast("制度文档已发布至知识库", "ok"); renderTree(); t.reload();
            }
          }]
        });
      });
    }
  });

  // =========================================================
  // 七、OA 页面 5：自定义模块中心（oa/builder · 动态热加载至全端前端）
  // =========================================================
  PC.page("oa/builder", {
    render(el, ctx) {
      el.innerHTML = `
        ${PC.header({
          title: "自定义模块中心",
          desc: "零代码可视化配置校内自定义表单与业务模块，支持一键动态热加载到 PC 侧边栏菜单、微信小程序前端与门户快速通道（免发版即时生效）",
          actions: `<button class="btn" data-reset-cm>${icon("refresh-line")}恢复默认示例</button><button class="btn primary" data-new-cm>${icon("add-line")}新建自定义模块</button>`
        })}
        <div class="cm-banner">
          ${icon("apps-2-line")}
          <div><b>前端运行时动态加载引擎已启用：</b>新建或修改模块后，系统自动将模块 Schema 注入 <b>PC 侧边栏路由（动态生成列表 + 表单 + 自动 Excel 导入模板）</b>、<b>微信小程序教职工端「OA 办公」</b>及<b>门户快速通道</b>，无需重新发布代码，所配即所得。</div>
        </div>
        <div data-kpi></div>
        <div class="card" data-tbl></div>`;

      const renderKpi = () => {
        const L = CUSTOM_MODULES;
        const totRec = L.reduce((s, m) => s + (m.records ? m.records.length : 0), 0);
        el.querySelector("[data-kpi]").innerHTML = kpis([
          { label: "自定义模块总数", value: L.length, unit: "个", icon: "apps-2-line", foot: `累计业务记录 ${totRec} 条` },
          { label: "已加载 · PC 前端", value: L.filter(m => m.enabled && m.targets.pc).length, unit: "个", icon: "computer-line", foot: "动态挂载左侧菜单与路由" },
          { label: "已加载 · 小程序端", value: L.filter(m => m.enabled && m.targets.mp).length, unit: "个", icon: "smartphone-line", foot: "教职工 OA 端实时可填报" },
          { label: "已加载 · 门户通道", value: L.filter(m => m.enabled && m.targets.portal).length, unit: "个", icon: "global-line", foot: "官网快速通道热注入" }
        ], 4);
      };
      renderKpi();

      const groupLabel = g => (GROUP_CHOICES.find(x => x.value === g) || { label: "办公 OA" }).label;
      const t = table(el.querySelector("[data-tbl]"), {
        rowKey: "id", pageSize: 10, dataFn: () => CUSTOM_MODULES, pager: false,
        toolbarLeft: `<b>已配置的自定义业务模块</b><span class="muted" style="font-size:12px;margin-left:8px;">切换右侧端开关即可实时控制是否加载到对应前端</span>`,
        columns: [
          { title: "模块名称", render: r => `<div class="row" style="gap:8px;">${icon(r.icon || "apps-2-line")}<div><b>${esc(r.name)}</b><div class="muted num" style="font-size:11px;">${r.id} · 路由 #pc/custom/${r.id}</div></div></div>` },
          { title: "类型", width: 88, render: r => tag(r.kind === "flow" ? "审批流程" : "数据台账", r.kind === "flow" ? "accent" : "brand") },
          { title: "挂载分组", width: 100, render: r => esc(groupLabel(r.group)) },
          { title: "字段 / 数据", width: 95, render: r => `<span class="num">${(r.fields || []).length} 字段 / ${(r.records || []).length} 条</span>` },
          {
            title: "前端动态加载开关（实时生效）", width: 315,
            render: r => `<div style="white-space:nowrap;">
              <span class="cm-sw-row"><button class="switch ${r.enabled && r.targets.pc ? "on" : ""}" data-tg="pc" data-id="${r.id}"></button>PC 侧栏</span>
              <span class="cm-sw-row"><button class="switch ${r.enabled && r.targets.mp ? "on" : ""}" data-tg="mp" data-id="${r.id}"></button>小程序</span>
              <span class="cm-sw-row" style="margin-right:0;"><button class="switch ${r.enabled && r.targets.portal ? "on" : ""}" data-tg="portal" data-id="${r.id}"></button>门户</span>
            </div>`
          },
          {
            title: "操作", cls: "c-ops",
            render: r => ops([
              r.enabled && r.targets.pc ? { op: "open", text: "打开页面" } : null,
              { op: "edit", text: "设计字段" },
              { op: "del", text: "删除", danger: true }
            ])
          }
        ],
        onOp(op, r) {
          if (op === "open") PC.open("custom/" + r.id);
          else if (op === "edit") { if (guardAdmin()) openDesigner(r); }
          else if (op === "del") {
            if (!guardAdmin()) return;
            confirm(`确定删除自定义模块「${esc(r.name)}」？将立即从 PC 侧边栏、小程序和门户卸载。`, () => {
              const idx = CUSTOM_MODULES.indexOf(r); if (idx >= 0) CUSTOM_MODULES.splice(idx, 1);
              syncFrontends("delete");
              STORE.log(ME(), "删除自定义模块", `${r.id} ${r.name}`);
              toast(`已删除「${r.name}」并从所有前端卸载`, "warn");
              t.reload(); renderKpi();
            }, { danger: true });
          }
        }
      });

      function guardAdmin() {
        if (PC.perm.isAdminBuilder()) return true;
        toast("权限受限：仅校领导、党政办公室与信息中心管理员可配置或发布全局自定义模块", "warn");
        return false;
      }
      UI.on(el, "click", "[data-tg]", (e, b) => {
        e.stopPropagation();
        if (!guardAdmin()) return;
        const mod = CUSTOM_MODULES.find(m => m.id === b.dataset.id);
        if (!mod) return;
        const k = b.dataset.tg;
        mod.enabled = true;
        mod.targets[k] = !mod.targets[k];
        syncFrontends("toggle");
        const endName = { pc: "PC 侧边栏菜单", mp: "微信小程序教职工端", portal: "智慧门户快速通道" }[k];
        STORE.log(ME(), mod.targets[k] ? "热加载自定义模块" : "卸载自定义模块", `${mod.name} → ${endName}`);
        toast(`「${mod.name}」已${mod.targets[k] ? "实时加载到" : "卸载自"}${endName}`, mod.targets[k] ? "ok" : "info");
        t.reload(); renderKpi();
      });

      function openDesigner(existing) {
        const isEdit = !!existing;
        const draft = existing ? JSON.parse(JSON.stringify(existing)) : {
          id: "CM" + pad(CUSTOM_MODULES.length + 1 + Math.floor(Math.random() * 70)),
          name: "",
          icon: "clipboard-line",
          group: "oa",
          kind: "flow",
          desc: "",
          enabled: true,
          targets: { pc: true, mp: true, portal: false },
          fields: [
            { key: "f1", label: "申请人", type: "text", required: true, showInTable: true, options: "" },
            { key: "f2", label: "所属部门", type: "select", required: true, showInTable: true, options: "党政办公室,教务科,学生科,总务科,信息中心" },
            { key: "f3", label: "申请日期", type: "date", required: true, showInTable: true, options: "" },
            { key: "f4", label: "事项说明", type: "textarea", required: true, showInTable: true, options: "" }
          ],
          records: []
        };

        const d = drawer({
          title: isEdit ? `可视化设计自定义模块 · ${esc(draft.name)}` : "新建自定义模块（保存即热加载到前端）",
          width: 820,
          body: box => renderForm(box),
          footer: [
            { text: "取消" },
            {
              text: "保存并热加载到前端", type: "primary", icon: "check-line",
              onClick: dd => {
                syncDraftFromDom(dd.body);
                if (!draft.name.trim()) { toast("请填写模块名称", "warn"); return false; }
                const validFields = draft.fields.filter(f => f.label && f.label.trim());
                if (!validFields.length) { toast("请至少配置 1 个业务字段", "warn"); return false; }
                draft.fields = validFields.map((f, i) => ({ ...f, key: f.key || ("f" + (i + 1)), label: f.label.trim() }));
                draft.updatedAt = todayStr;
                if (isEdit) {
                  Object.assign(existing, draft);
                } else {
                  draft.createdAt = todayStr;
                  CUSTOM_MODULES.push(draft);
                }
                syncFrontends(isEdit ? "edit" : "create");
                STORE.log(ME(), isEdit ? "更新自定义模块" : "新建并热加载自定义模块", `${draft.id} ${draft.name}（PC:${draft.targets.pc ? "是" : "否"} 小程序:${draft.targets.mp ? "是" : "否"} 门户:${draft.targets.portal ? "是" : "否"}）`);
                t.reload(); renderKpi();
                toast(`「${draft.name}」已热加载到所选前端！${draft.targets.pc ? "正在打开该模块页面…" : ""}`, "ok");
                if (draft.targets.pc) setTimeout(() => PC.open("custom/" + draft.id), 120);
              }
            }
          ]
        });

        function syncDraftFromDom(box) {
          const g = sel => box.querySelector(sel);
          draft.name = (g("[data-cm-name]")?.value || "").trim();
          draft.group = g("[data-cm-group]")?.value || "oa";
          draft.kind = g("[data-cm-kind]")?.value || "flow";
          draft.desc = (g("[data-cm-desc]")?.value || "").trim();
          box.querySelectorAll(".cm-f-row").forEach((row, idx) => {
            const f = draft.fields[idx]; if (!f) return;
            f.label = row.querySelector("[data-fl]").value.trim();
            f.type = row.querySelector("[data-ft]").value;
            f.options = row.querySelector("[data-fo]").value.trim();
            f.required = row.querySelector("[data-fr]").checked;
            f.showInTable = row.querySelector("[data-fs]").checked;
          });
        }

        function renderForm(box) {
          box.innerHTML = `
            ${!isEdit ? `<div class="cm-presets"><span>一键套用常见校园模板：</span>${PRESET_TEMPLATES.map((p, i) => `<button type="button" class="btn sm" data-preset="${i}">${icon(p.icon)}${esc(p.label)}</button>`).join("")}</div>` : ""}
            <div class="grid g2" style="gap:12px;">
              <div class="fi"><label class="req">模块名称</label><input class="input" data-cm-name value="${esc(draft.name)}" placeholder="如：校外人员入校报备"></div>
              <div class="fi"><label>所属 PC 菜单分组</label><select class="select" data-cm-group>${GROUP_CHOICES.map(g => `<option value="${g.value}" ${draft.group === g.value ? "selected" : ""}>${esc(g.label)}</option>`).join("")}</select></div>
              <div class="fi"><label>业务运行模式</label><select class="select" data-cm-kind><option value="flow" ${draft.kind === "flow" ? "selected" : ""}>审批流程 + 台账（含待审批/同意/驳回）</option><option value="list" ${draft.kind === "list" ? "selected" : ""}>纯数据录入台账（增删改查 + Excel 导入）</option></select></div>
              <div class="fi"><label>模块说明</label><input class="input" data-cm-desc value="${esc(draft.desc)}" placeholder="简述该模块用途"></div>
            </div>
            <div class="fi mt12"><label>模块图标</label><div class="cm-icons">${ICON_CHOICES.map(ic => `<button type="button" class="cm-ic-btn ${draft.icon === ic ? "on" : ""}" data-ic="${ic}">${icon(ic)}</button>`).join("")}</div></div>
            <div class="fi mt12">
              <label>前端动态加载位置（勾选即实时挂载，免代码发布）</label>
              <div class="cm-targets">
                <label class="cm-target ${draft.targets.pc ? "on" : ""}" data-tgt="pc"><input type="checkbox" ${draft.targets.pc ? "checked" : ""}><div><b>PC 管理端侧边栏</b><small>实时注册动态路由、菜单项与自动 Excel 导入模板</small></div></label>
                <label class="cm-target ${draft.targets.mp ? "on" : ""}" data-tgt="mp"><input type="checkbox" ${draft.targets.mp ? "checked" : ""}><div><b>微信小程序前端</b><small>实时加载到教职工端「OA 办公」与首页应用，支持手机填报</small></div></label>
                <label class="cm-target ${draft.targets.portal ? "on" : ""}" data-tgt="portal"><input type="checkbox" ${draft.targets.portal ? "checked" : ""}><div><b>智慧门户官网通道</b><small>同步挂载到门户「快速通道」供师生一键进入</small></div></label>
              </div>
            </div>
            <div class="mt12">
              <div class="row between mb8"><b style="font-size:13px;">业务表单与列表字段配置（共 ${draft.fields.length} 项）</b><button type="button" class="btn sm" data-add-f>${icon("add-line")}添加字段</button></div>
              <div class="cm-f-hd"><span>字段名称</span><span>控件类型</span><span>下拉/单选选项（逗号隔开）</span><span>必填</span><span>列显</span><span>操作</span></div>
              <div class="cm-f-list">
                ${draft.fields.map((f, i) => `<div class="cm-f-row">
                  <input class="input" data-fl value="${esc(f.label)}" placeholder="字段名">
                  <select class="select" data-ft>${FIELD_TYPES.map(ft => `<option value="${ft.value}" ${f.type === ft.value ? "selected" : ""}>${ft.label}</option>`).join("")}</select>
                  <input class="input" data-fo value="${esc(f.options || "")}" placeholder="${f.type === "select" || f.type === "radio" ? "选项1,选项2,选项3" : "无需填写"}" ${f.type === "select" || f.type === "radio" ? "" : "disabled"}>
                  <label style="text-align:center;"><input type="checkbox" data-fr ${f.required ? "checked" : ""}></label>
                  <label style="text-align:center;"><input type="checkbox" data-fs ${f.showInTable !== false ? "checked" : ""}></label>
                  <div class="row" style="gap:2px;">
                    <button type="button" class="icon-btn" data-up="${i}" title="上移" ${i === 0 ? "disabled" : ""}>${icon("arrow-up-line")}</button>
                    <button type="button" class="icon-btn" data-dn="${i}" title="下移" ${i === draft.fields.length - 1 ? "disabled" : ""}>${icon("arrow-down-line")}</button>
                    <button type="button" class="icon-btn" data-rm="${i}" title="删除">${icon("delete-bin-line")}</button>
                  </div>
                </div>`).join("")}
              </div>
            </div>`;

          box.querySelectorAll("[data-preset]").forEach(btn => btn.onclick = () => {
            const p = PRESET_TEMPLATES[+btn.dataset.preset];
            Object.assign(draft, { name: p.name, icon: p.icon, group: p.group, kind: p.kind, desc: p.desc, fields: JSON.parse(JSON.stringify(p.fields)) });
            renderForm(box);
          });
          box.querySelectorAll("[data-ic]").forEach(btn => btn.onclick = () => { syncDraftFromDom(box); draft.icon = btn.dataset.ic; renderForm(box); });
          box.querySelectorAll("[data-tgt]").forEach(lb => {
            const cb = lb.querySelector("input");
            cb.onchange = () => { syncDraftFromDom(box); draft.targets[lb.dataset.tgt] = cb.checked; lb.classList.toggle("on", cb.checked); };
          });
          box.querySelectorAll("[data-ft]").forEach((sel, idx) => sel.onchange = () => { syncDraftFromDom(box); draft.fields[idx].type = sel.value; renderForm(box); });
          box.querySelector("[data-add-f]").onclick = () => {
            syncDraftFromDom(box);
            draft.fields.push({ key: "f" + (Date.now() % 10000), label: "新字段" + (draft.fields.length + 1), type: "text", required: false, showInTable: true, options: "" });
            renderForm(box);
          };
          box.querySelectorAll("[data-up]").forEach(b => b.onclick = () => { syncDraftFromDom(box); const i = +b.dataset.up; [draft.fields[i - 1], draft.fields[i]] = [draft.fields[i], draft.fields[i - 1]]; renderForm(box); });
          box.querySelectorAll("[data-dn]").forEach(b => b.onclick = () => { syncDraftFromDom(box); const i = +b.dataset.dn; [draft.fields[i], draft.fields[i + 1]] = [draft.fields[i + 1], draft.fields[i]]; renderForm(box); });
          box.querySelectorAll("[data-rm]").forEach(b => b.onclick = () => { syncDraftFromDom(box); draft.fields.splice(+b.dataset.rm, 1); renderForm(box); });
        }
      }

      UI.on(el, "click", "[data-new-cm]", () => { if (guardAdmin()) openDesigner(null); });
      UI.on(el, "click", "[data-reset-cm]", () => {
        if (!guardAdmin()) return;
        confirm("将恢复为系统预置的 2 个示例自定义模块（公务用车申请、值班与加班登记），确定继续？", () => {
          CUSTOM_MODULES.length = 0;
          defaultCustomModules().forEach(m => CUSTOM_MODULES.push(m));
          syncFrontends("reset");
          t.reload(); renderKpi();
          toast("已恢复默认自定义模块并同步到所有前端", "ok");
        });
      });

      if (ctx.params && ctx.params.edit) {
        const target = CUSTOM_MODULES.find(m => m.id === ctx.params.edit);
        if (target) setTimeout(() => openDesigner(target), 60);
      }
    }
  });

  // 初始化时立即把所有已启用的自定义模块热加载进 PC 侧边栏菜单与路由表
  if (window.PC && PC.syncCustomModules) PC.syncCustomModules(CUSTOM_MODULES);
})();
