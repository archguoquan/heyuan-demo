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
    .oa-red-doc { position: relative; width: 100%; max-width: 660px; margin: 0 auto; background: #fff; border: 1px solid var(--line); padding: 26px 34px; box-shadow: var(--shadow-1); }
    .oa-red-top { display: flex; justify-content: space-between; font-size: 12px; color: #C62828; font-weight: 600; margin-bottom: 6px; }
    .oa-red-hd { text-align: center; border-bottom: 2.5px solid #C62828; padding-bottom: 12px; margin-bottom: 14px; }
    .oa-red-hd h2 { margin: 0; font-size: 22px; color: #C62828; letter-spacing: 5px; font-weight: 700; }
    .oa-red-meta { display: flex; justify-content: space-between; font-size: 12px; color: var(--fg-3); margin-top: 8px; }
    .oa-red-title { text-align: center; font-size: 16.5px; font-weight: 600; color: var(--fg); margin: 14px 0 10px; line-height: 1.5; }
    .oa-red-mainto { font-size: 13.5px; font-weight: 500; color: var(--fg); margin-bottom: 8px; }
    .oa-red-body { font-size: 13.5px; line-height: 1.9; color: var(--fg); white-space: pre-wrap; text-indent: 2em; }
    .oa-red-attach { margin-top: 12px; font-size: 12.5px; color: var(--fg-2); padding-top: 8px; border-top: 1px dashed var(--line-2); }
    .oa-red-ft { position: relative; margin-top: 24px; text-align: right; font-size: 13px; color: var(--fg-2); line-height: 1.85; padding-right: 12px; }
    .oa-red-seal { position: absolute; right: 2px; top: -24px; width: 92px; height: 92px; pointer-events: none; opacity: .82; }
    .oa-red-cc { margin-top: 16px; padding-top: 8px; border-top: 1px solid #C62828; border-bottom: 1px solid #C62828; padding-bottom: 8px; font-size: 12px; color: var(--fg-2); display: flex; flex-direction: column; gap: 4px; }
    .oa-sheet { width: 100%; border-collapse: collapse; font-size: 12.5px; background: #fff; border: 1.5px solid #C62828; }
    .oa-sheet caption { caption-side: top; text-align: center; font-size: 16px; font-weight: 700; color: #C62828; letter-spacing: 3px; padding: 6px 0 10px; }
    .oa-sheet th, .oa-sheet td { border: 1px solid #E2A3A3; padding: 8px 10px; vertical-align: top; line-height: 1.6; }
    .oa-sheet th { width: 96px; background: #FFF8F8; color: #A62121; font-weight: 600; text-align: center; }
    .oa-op-item { padding: 4px 0; border-bottom: 1px dashed var(--line-2); }
    .oa-op-item:last-child { border-bottom: 0; }
    .oa-op-meta { font-size: 11px; color: var(--fg-3); margin-top: 2px; text-align: right; }
    .oa-subtabs { display: flex; gap: 6px; border-bottom: 1px solid var(--line-2); margin: 12px 0; padding-bottom: 8px; }
    .oa-subtabs button { height: 30px; padding: 0 12px; border-radius: 4px; border: 1px solid var(--line); background: var(--surface); color: var(--fg-2); font-size: 12.5px; cursor: pointer; display: inline-flex; align-items: center; gap: 5px; }
    .oa-subtabs button.on { border-color: var(--brand); background: var(--brand); color: #fff; font-weight: 500; }
    .oa-fwd-list { display: flex; flex-direction: column; gap: 8px; }
    .oa-fwd-item { padding: 10px 12px; border-radius: 6px; border: 1px solid var(--brand-100); border-left: 3px solid var(--brand); background: var(--brand-50); font-size: 12.5px; }
    .oa-fwd-item b { color: var(--brand-deep); }
    .oa-rcv-tbl { width: 100%; border-collapse: collapse; font-size: 12.5px; }
    .oa-rcv-tbl th, .oa-rcv-tbl td { border-bottom: 1px solid var(--line-2); padding: 8px 8px; text-align: left; }
    .oa-rcv-tbl th { background: var(--surface-2); color: var(--fg-3); font-weight: 600; font-size: 12px; }
    .oa-qchips { display: flex; flex-wrap: wrap; gap: 6px; margin-bottom: 8px; }
    .oa-qchips button { height: 24px; padding: 0 9px; border-radius: 12px; border: 1px solid var(--line-2); background: var(--surface-2); color: var(--fg-2); font-size: 11.5px; cursor: pointer; }
    .oa-qchips button:hover { border-color: var(--brand); color: var(--brand); background: var(--brand-50); }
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
  const DOC_PENDING_STATES = ["待核稿", "会签中", "待签批", "待用印", "待拟办", "待批示"];
  const DOC_TYPES = ["通知", "通报", "决定", "请示", "报告", "函", "纪要"];
  const DOC_SECRETS = ["公开", "内部", "秘密"];
  const DOC_LEADERS = ["陈*民（校长）", "林*华（分管教学副校长）", "刘*明（党政办主任）"];
  const DOC_REVIEWERS = ["刘*明（党政办公室）", "吴*平（教务科）", "周*敏（学生科）", "谢*军（招生与就业指导科）", "李*梅（财务室）", "张*华（总务科）", "王*强（实训中心）", "陈*工（信息中心）"];
  const DEPT_HEAD_MAP = {
    "党政办公室": "刘*明", "教务科": "吴*平", "学生科": "周*敏", "招生与就业指导科": "谢*军",
    "总务科": "张*华", "财务室": "李*梅", "实训中心": "王*强", "信息中心": "陈*工",
    "智能制造专业部": "陈*国", "交通旅游专业部": "邓*勇", "商务管理专业部": "罗*芬",
    "电子信息专业部": "邱*林", "艺术教育专业部": "黄*芳"
  };

  function expandTargetsToDeliveries(targets = [], source = "主送", fromWho = "党政办公室", sentAt = nowStr()) {
    const out = [];
    const seen = new Set();
    targets.forEach(t => {
      if (!t) return;
      let who = t, dept = "校内教职工";
      if (DEPT_HEAD_MAP[t]) {
        who = DEPT_HEAD_MAP[t]; dept = t;
      } else if (t.includes("（") && t.includes("）")) {
        const m = t.match(/^([^（]+)（([^）]+)）/);
        if (m) { who = m[1].trim(); dept = m[2].trim(); }
      } else {
        const tch = (DATA.TEACHERS || []).find(x => x.name === t);
        if (tch) { who = tch.name; dept = tch.org; }
      }
      const k = who + "|" + dept;
      if (seen.has(k)) return;
      seen.add(k);
      out.push({ who, dept, type: source, from: fromWho, sentAt, signed: false, signedAt: "", reply: "" });
    });
    return out;
  }

  const OA_DOCS = [
    {
      id: "GW2026043", kind: "发文", docType: "通知", secret: "公开", docNo: "河理工教〔2026〕待编号",
      title: "关于开展 2026 年职业技能竞赛获奖师生表彰奖励与成果汇编的通知",
      dept: "教务科", author: "吴*平", level: "普通", status: "待核稿", date: todayStr,
      reviewer: "刘*明（党政办公室）",
      countersigners: [{ who: "李*梅（财务室）", signed: false, note: "", time: "" }],
      approver: "陈*民（校长）",
      currentHandler: "刘*明（党政办公室 · 核稿）",
      mainTo: ["智能制造专业部", "电子信息专业部", "交通旅游专业部", "商务管理专业部", "艺术教育专业部"],
      ccTo: ["财务室", "学生科"],
      attachments: "附件1：2026年市级及以上技能竞赛获奖汇总表.xlsx",
      sealed: false, sealedBy: "",
      body: "各专业部、教研组：\n2026 年度我校师生在省级、市级职业院校技能大赛中共斩获省级奖项 36 项、市级奖项 128 项。为表彰先进、树立典范，现开展获奖师生奖励核算与典型案例汇编工作。请各专业部于 12 月 15 日前核对获奖证书原件及指导教师分工表，经财务室复核后统一发放表彰奖励。",
      opinions: {
        review: [],
        countersign: [],
        approve: []
      },
      deliveries: [],
      forwards: [],
      logs: [{ time: `${todayStr} 10:15`, text: "吴*平（教务科）完成发文拟稿，提交党政办公室刘*明核稿" }]
    },
    {
      id: "GW2026042", kind: "发文", docType: "通知", secret: "公开", docNo: "河理工办〔2026〕待编号",
      title: "关于做好 2026 年冬季校园安全隐患大排查与实训室安全检查的通知",
      dept: "党政办公室", author: "刘*明", level: "加急", status: "待签批", date: todayStr,
      reviewer: "刘*明（党政办公室）",
      countersigners: [
        { who: "张*华（总务科）", signed: true, note: "总务科已就消防与宿舍用电检查标准会签同意。", time: `${todayStr} 10:12` },
        { who: "王*强（实训中心）", signed: true, note: "实训中心 133 间实训室同步纳入排查，会签同意。", time: `${todayStr} 10:40` }
      ],
      approver: "林*华（分管教学副校长）",
      currentHandler: "林*华（分管教学副校长 · 签批）",
      mainTo: ["总务科", "实训中心", "学生科", "智能制造专业部", "交通旅游专业部"],
      ccTo: ["信息中心", "教务科"],
      attachments: "附件1：冬季校园与实训室安全排查清单.docx",
      sealed: false, sealedBy: "",
      body: "各科室、各专业部：\n为切实做好冬季校园安全防范工作，现定于 12 月 8 日至 12 日开展全校安全隐患拉网式排查，重点覆盖数控/汽修实训中心用电用气、学生宿舍消防通道及食品安全台账。请各责任部门于 12 月 12 日 17:00 前通过智慧校园报修与 OA 流程反馈整改闭环情况。",
      opinions: {
        review: [{ who: "刘*明（党政办主任）", time: `${todayStr} 09:45`, text: "文字格式与政策依据核查无误，转总务科、实训中心会签。" }],
        countersign: [
          { who: "张*华（总务科）", time: `${todayStr} 10:12`, text: "会签同意，总务科负责教学区与宿舍区消防电路排查。" },
          { who: "王*强（实训中心）", time: `${todayStr} 10:40`, text: "会签同意，实训室特种设备同步开展专项检查。" }
        ],
        approve: []
      },
      deliveries: [],
      forwards: [],
      logs: [
        { time: `${todayStr} 10:40`, text: "总务科、实训中心会签全部通过，呈分管教学副校长林*华签批", tone: "ok" },
        { time: `${todayStr} 09:45`, text: "刘*明（党政办主任）核稿通过，转相关部门会签", tone: "ok" },
        { time: `${todayStr} 09:20`, text: "刘*明（党政办公室）拟稿并提交核稿" }
      ]
    },
    {
      id: "GW2026044", kind: "发文", docType: "通知", secret: "公开", docNo: "河理工招〔2026〕22号",
      title: "关于开展 2027 届顶岗实习冬季安全巡访与校企质量评价的通知",
      dept: "招生与就业指导科", author: "谢*军", level: "加急", status: "待用印", date: todayStr,
      reviewer: "刘*明（党政办公室）",
      countersigners: [{ who: "周*敏（学生科）", signed: true, note: "学生科配合做好未返校及异常预警联动，同意。", time: `${todayStr} 08:50` }],
      approver: "林*华（分管教学副校长）",
      currentHandler: "党政办文书岗（套红编号与用印送达）",
      mainTo: ["智能制造专业部", "电子信息专业部", "交通旅游专业部", "商务管理专业部", "艺术教育专业部"],
      ccTo: ["学生科", "教务科"],
      attachments: "附件1：合作企业冬季巡访记录表.pdf",
      sealed: false, sealedBy: "",
      body: "各专业部、全体实习指导教师：\n请于 12 月下旬完成对 126 家合作企业的实地或视频巡访，重点核查学生岗位安全防护、劳动时间、责任险保障及实习补贴发放情况，并督促学生按期完成小程序定位签到、周记及在线测评。",
      opinions: {
        review: [{ who: "刘*明（党政办主任）", time: `${fmtDate(daysAgo(1))} 16:30`, text: "核稿通过，内容规范，转学生科会签后呈校领导签发。" }],
        countersign: [{ who: "周*敏（学生科）", time: `${todayStr} 08:50`, text: "会签同意。" }],
        approve: [{ who: "林*华（分管教学副校长）", time: `${todayStr} 11:10`, text: "同意签发！请党政办套红编号、加盖学校公章后即刻送达各专业部落实。" }]
      },
      deliveries: [],
      forwards: [],
      logs: [
        { time: `${todayStr} 11:10`, text: "林*华（分管教学副校长）签批同意签发，转党政办文书岗套红用印送达", tone: "ok" },
        { time: `${todayStr} 08:50`, text: "周*敏（学生科）会签通过", tone: "ok" },
        { time: `${fmtDate(daysAgo(1))} 16:30`, text: "刘*明核稿通过", tone: "ok" },
        { time: `${fmtDate(daysAgo(1))} 15:00`, text: "谢*军（招生与就业指导科）拟稿提交" }
      ]
    },
    {
      id: "GW2026041", kind: "收文", docType: "通知", secret: "内部", docNo: "河教职〔2026〕118号",
      fromOrg: "河源市教育局职成科", inNo: "收文〔2026〕089号",
      title: "河源市教育局关于开展 2026 年度全市中职学校专业建设绩效评估的通知",
      dept: "教务科", author: "市教育局职成科", level: "特急", status: "待批示", date: fmtDate(daysAgo(1)),
      reviewer: "刘*明（党政办公室）",
      countersigners: [],
      approver: "陈*民（校长）",
      currentHandler: "陈*民（校长 · 批示分发）",
      mainTo: ["教务科", "招生与就业指导科"],
      ccTo: ["信息中心", "智能制造专业部"],
      attachments: "附件：2026年全市中职学校专业群建设绩效评价指标体系.pdf",
      sealed: false, sealedBy: "",
      body: "各中职学校：\n请对照《广东省中等职业学校高水平专业群建设验收指标》，依托校园数据中台整理 2026 年度在校生规模、双师型师资占比、实习就业质量及 1+X 证书获取等佐证材料，并于 12 月 20 日前报送市教育局职成科。",
      opinions: {
        review: [{ who: "刘*明（党政办主任 · 拟办）", time: `${fmtDate(daysAgo(1))} 15:05`, text: "拟办意见：建议呈陈*民校长批示，由教务科牵头、招就科与信息中心配合汇总材料，12月18日前呈审上报。" }],
        countersign: [],
        approve: []
      },
      deliveries: [],
      forwards: [],
      logs: [
        { time: `${fmtDate(daysAgo(1))} 15:05`, text: "刘*明（党政办）完成拟办，呈陈*民校长批示分发", tone: "ok" },
        { time: `${fmtDate(daysAgo(1))} 14:30`, text: "党政办公室收文登记（收文〔2026〕089号，来文单位：河源市教育局职成科）" }
      ]
    },
    {
      id: "GW2026040", kind: "发文", docType: "通知", secret: "公开", docNo: "河理工教〔2026〕29号",
      title: "关于 2026–2027 学年第一学期期末考试组织与成绩 Excel 录入安排的通知",
      dept: "教务科", author: "吴*平", level: "普通", status: "已送达", date: fmtDate(daysAgo(2)),
      reviewer: "刘*明（党政办公室）",
      countersigners: [{ who: "陈*工（信息中心）", signed: true, note: "成绩导入模板与小程序查询已就绪，会签同意。", time: `${fmtDate(daysAgo(3))} 17:00` }],
      approver: "林*华（分管教学副校长）",
      currentHandler: "全校签收与转发落实中",
      mainTo: ["智能制造专业部", "电子信息专业部", "交通旅游专业部", "商务管理专业部", "艺术教育专业部"],
      ccTo: ["学生科", "信息中心"],
      attachments: "附件1：期末考务排班与成绩Excel导入模板说明.docx",
      sealed: true, sealedBy: "党政办文书岗 · 盖章印发",
      body: "各专业部、教研组：\n本学期期末考试定于第 19 周进行，所有任课教师须于考后 3 个工作日内通过智慧校园「成绩管理」完成在线录入或标准 Excel 模板批量导入，经教研组长审核、教务科发布后同步推送学生与家长端。",
      opinions: {
        review: [{ who: "刘*明（党政办主任）", time: `${fmtDate(daysAgo(3))} 16:10`, text: "格式规范，核稿通过。" }],
        countersign: [{ who: "陈*工（信息中心）", time: `${fmtDate(daysAgo(3))} 17:00`, text: "会签同意。" }],
        approve: [{ who: "林*华（分管教学副校长）", time: `${fmtDate(daysAgo(2))} 09:40`, text: "同意签发，请各专业部转发全体任课教师和班主任严格执行。" }]
      },
      deliveries: [
        { who: "陈*国", dept: "智能制造专业部", type: "主送", from: "党政办公室", sentAt: `${fmtDate(daysAgo(2))} 10:05`, signed: true, signedAt: `${fmtDate(daysAgo(2))} 10:22`, reply: "已签收，并已转发本专业部全体班主任及任课教师落实。" },
        { who: "邱*林", dept: "电子信息专业部", type: "主送", from: "党政办公室", sentAt: `${fmtDate(daysAgo(2))} 10:05`, signed: true, signedAt: `${fmtDate(daysAgo(2))} 11:10`, reply: "已签收，安排教研组做好试卷命题。" },
        { who: "邓*勇", dept: "交通旅游专业部", type: "主送", from: "党政办公室", sentAt: `${fmtDate(daysAgo(2))} 10:05`, signed: true, signedAt: `${fmtDate(daysAgo(2))} 14:05`, reply: "已签收落实。" },
        { who: "罗*芬", dept: "商务管理专业部", type: "主送", from: "党政办公室", sentAt: `${fmtDate(daysAgo(2))} 10:05`, signed: false, signedAt: "", reply: "" },
        { who: "黄*芳", dept: "艺术教育专业部", type: "主送", from: "党政办公室", sentAt: `${fmtDate(daysAgo(2))} 10:05`, signed: true, signedAt: `${fmtDate(daysAgo(1))} 08:30`, reply: "已收悉。" },
        { who: "陈*华", dept: "智能制造专业部（24数控1班）", type: "转发", from: "陈*国", sentAt: `${fmtDate(daysAgo(2))} 10:25`, signed: false, signedAt: "", reply: "" },
        { who: "李*文", dept: "智能制造专业部", type: "转发", from: "陈*国", sentAt: `${fmtDate(daysAgo(2))} 10:25`, signed: true, signedAt: `${fmtDate(daysAgo(2))} 13:15`, reply: "收到，机械制图按期完成评卷导入。" }
      ],
      forwards: [
        { id: "FW01", from: "陈*国（智能制造专业部）", targets: ["陈*华（24数控1班班主任）", "李*文（智能制造专业部）"], note: "请本专业部班主任与任课教师认真学习并按第 19 周考务节点推进，成绩统一用系统模板导入。", deadline: "2026-12-18", time: `${fmtDate(daysAgo(2))} 10:25` }
      ],
      logs: [
        { time: `${fmtDate(daysAgo(2))} 10:25`, text: "陈*国（智能制造专业部）转发给 陈*华、李*文：请按第 19 周考务节点推进", tone: "ok" },
        { time: `${fmtDate(daysAgo(2))} 10:05`, text: "党政办文书岗套红编号（河理工教〔2026〕29号）、加盖公章并正式送达 5 个专业部", tone: "ok" },
        { time: `${fmtDate(daysAgo(2))} 09:40`, text: "林*华（分管教学副校长）签批同意签发", tone: "ok" },
        { time: `${fmtDate(daysAgo(3))} 15:10`, text: "吴*平（教务科）拟稿并提交核稿" }
      ]
    },
    {
      id: "GW2026039", kind: "收文", docType: "函", secret: "内部", docNo: "河政数〔2026〕64号",
      fromOrg: "河源市政务服务和数据管理局", inNo: "收文〔2026〕086号",
      title: "关于进一步落实教育行业网络安全等级保护二级测评与软件正版化核查的函",
      dept: "信息中心", author: "市政数局", level: "加急", status: "已送达", date: fmtDate(daysAgo(3)),
      reviewer: "刘*明（党政办公室）",
      countersigners: [],
      approver: "陈*民（校长）",
      currentHandler: "信息中心牵头承办中",
      mainTo: ["信息中心"],
      ccTo: ["党政办公室", "财务室"],
      attachments: "附件：等保二级复测与128台终端正版化核查表.pdf",
      sealed: false, sealedBy: "",
      body: "请各校对照等保 2.0 二级标准完成主机加固、数据加密与四层漏洞复测整改，同步核验办公终端正版软件授权清册（河源理工学校 128 台），并于月底前归档备查。",
      opinions: {
        review: [{ who: "刘*明（党政办主任 · 拟办）", time: `${fmtDate(daysAgo(3))} 09:50`, text: "建议转信息中心牵头落实，财务室与党政办协同核对资产清册。" }],
        countersign: [],
        approve: [{ who: "陈*民（校长 · 批示）", time: `${fmtDate(daysAgo(3))} 10:30`, text: "请陈*工牵头逐项对照整改，确保 128 台终端正版化与等保二级测评按期过关。" }]
      },
      deliveries: [
        { who: "陈*工", dept: "信息中心", type: "主送", from: "党政办公室", sentAt: `${fmtDate(daysAgo(3))} 10:40`, signed: true, signedAt: `${fmtDate(daysAgo(3))} 10:55`, reply: "已签收，正在系统等保台账逐项闭环整改。" },
        { who: "刘*明", dept: "党政办公室", type: "抄送", from: "党政办公室", sentAt: `${fmtDate(daysAgo(3))} 10:40`, signed: true, signedAt: `${fmtDate(daysAgo(3))} 11:20`, reply: "已配合核对办公电脑台账。" },
        { who: "李*梅", dept: "财务室", type: "抄送", from: "党政办公室", sentAt: `${fmtDate(daysAgo(3))} 10:40`, signed: false, signedAt: "", reply: "" }
      ],
      forwards: [],
      logs: [
        { time: `${fmtDate(daysAgo(3))} 10:40`, text: "已按校长批示分发至 信息中心（主办）、党政办公室、财务室 签收承办", tone: "ok" },
        { time: `${fmtDate(daysAgo(3))} 10:30`, text: "陈*民（校长）批示：请陈*工牵头逐项对照整改", tone: "ok" },
        { time: `${fmtDate(daysAgo(3))} 09:45`, text: "党政办收文登记并拟办（收文〔2026〕086号）" }
      ]
    },
    {
      id: "GW2026038", kind: "发文", docType: "通知", secret: "公开", docNo: "河理工财〔2026〕17号",
      title: "关于 2026 年底各部门年度预算执行与经费报销关账时间的通知",
      dept: "财务室", author: "李*梅", level: "普通", status: "已归档", date: fmtDate(daysAgo(5)),
      reviewer: "刘*明（党政办公室）",
      countersigners: [],
      approver: "陈*民（校长）",
      currentHandler: "已归档（电子文书档案库）",
      mainTo: ["党政办公室", "教务科", "学生科", "总务科", "智能制造专业部"],
      ccTo: ["信息中心"],
      attachments: "",
      sealed: true, sealedBy: "党政办文书岗 · 盖章印发",
      body: "各行政科室、专业部：\n2026 年度部门经费报销截止至 12 月 22 日，请各部门抓紧通过智慧校园「财务管理系统 → 部门预算与报销」提交审批单，复核付款后自动生成记账凭证入总账。",
      opinions: {
        review: [{ who: "刘*明（党政办主任）", time: `${fmtDate(daysAgo(6))} 14:20`, text: "核稿通过。" }],
        countersign: [],
        approve: [{ who: "陈*民（校长）", time: `${fmtDate(daysAgo(5))} 09:10`, text: "同意签发。" }]
      },
      deliveries: [
        { who: "刘*明", dept: "党政办公室", type: "主送", from: "党政办公室", sentAt: `${fmtDate(daysAgo(5))} 09:30`, signed: true, signedAt: `${fmtDate(daysAgo(5))} 10:00`, reply: "已签收。" },
        { who: "吴*平", dept: "教务科", type: "主送", from: "党政办公室", sentAt: `${fmtDate(daysAgo(5))} 09:30`, signed: true, signedAt: `${fmtDate(daysAgo(5))} 10:15`, reply: "已签收。" },
        { who: "周*敏", dept: "学生科", type: "主送", from: "党政办公室", sentAt: `${fmtDate(daysAgo(5))} 09:30`, signed: true, signedAt: `${fmtDate(daysAgo(5))} 11:00`, reply: "已签收。" },
        { who: "张*华", dept: "总务科", type: "主送", from: "党政办公室", sentAt: `${fmtDate(daysAgo(5))} 09:30`, signed: true, signedAt: `${fmtDate(daysAgo(5))} 11:30`, reply: "已签收。" }
      ],
      forwards: [],
      logs: [
        { time: `${fmtDate(daysAgo(4))} 16:00`, text: "全员签收完毕，党政办文书岗完成电子归档", tone: "ok" },
        { time: `${fmtDate(daysAgo(5))} 09:30`, text: "套红盖章并送达各行政科室及专业部", tone: "ok" },
        { time: `${fmtDate(daysAgo(5))} 09:10`, text: "陈*民（校长）签批同意签发", tone: "ok" }
      ]
    }
  ];

  function docReceiptStats(doc) {
    const list = doc.deliveries || [];
    const signed = list.filter(x => x.signed).length;
    return { total: list.length, signed, pending: list.length - signed, rate: list.length ? Math.round((signed / list.length) * 100) : 0 };
  }

  function docSignReceipt(doc, who, dept = "", reply = "已阅知并按要求落实。") {
    doc.deliveries = doc.deliveries || [];
    let item = doc.deliveries.find(x => x.who === who && !x.signed);
    if (!item) item = doc.deliveries.find(x => x.who === who);
    if (!item) {
      item = { who, dept: dept || "校内教职工", type: "阅知", from: "公文中心", sentAt: nowStr(), signed: true, signedAt: nowStr(), reply };
      doc.deliveries.unshift(item);
    } else {
      item.signed = true;
      item.signedAt = nowStr();
      item.reply = reply || "已签收。";
    }
    doc.logs.unshift({ time: nowStr(), text: `${who}${item.dept ? "（" + item.dept + "）" : ""} 已签收公文：${item.reply}`, tone: "ok" });
    STORE.log(who, "签收公文", `${doc.docNo} ${doc.title}`);
    STORE.emit("oa:update", { type: "doc", doc });
    return item;
  }

  function docForward(doc, { from, fromDept = "", targets = [], note = "", deadline = "" }) {
    if (!targets.length) return { ok: false, reason: "请至少选择 1 个转发对象" };
    doc.deliveries = doc.deliveries || [];
    doc.forwards = doc.forwards || [];
    const newItems = expandTargetsToDeliveries(targets, "转发", from, nowStr());
    let added = 0;
    newItems.forEach(it => {
      if (!doc.deliveries.some(ex => ex.who === it.who && ex.dept === it.dept)) {
        doc.deliveries.push(it);
        added++;
      }
    });
    const fw = { id: "FW" + String(doc.forwards.length + 1).padStart(2, "0"), from: fromDept ? `${from}（${fromDept}）` : from, targets: targets.slice(), note: note || "请阅知并按要求落实。", deadline: deadline || "", time: nowStr() };
    doc.forwards.unshift(fw);
    doc.logs.unshift({ time: nowStr(), text: `${fw.from} 转发给 ${targets.slice(0, 4).join("、")}${targets.length > 4 ? ` 等 ${targets.length} 个对象` : ""}：${fw.note}`, tone: "ok" });
    STORE.log(from, "转发公文", `${doc.docNo} → ${targets.join("、")}`);
    STORE.emit("oa:update", { type: "doc", doc });
    return { ok: true, added, forward: fw };
  }

  function docAdvance(doc, { action, actor = ME(), note = "", nextHandler = "", docNo = "", targets = [] }) {
    doc.opinions = doc.opinions || { review: [], countersign: [], approve: [] };
    doc.logs = doc.logs || [];
    if (action === "submit") {
      doc.status = doc.kind === "发文" ? "待核稿" : "待拟办";
      doc.currentHandler = doc.reviewer || "党政办公室 · 核稿";
      doc.logs.unshift({ time: nowStr(), text: `${actor} 修改完善并重新提交至 ${doc.currentHandler}`, tone: "ok" });
    } else if (action === "review_ok") {
      const msg = note || "核稿无误，符合公文规范。";
      doc.opinions.review.push({ who: actor, time: nowStr(), text: msg });
      const pendingCs = (doc.countersigners || []).filter(c => !c.signed);
      if (pendingCs.length) {
        doc.status = "会签中";
        doc.currentHandler = `${pendingCs.map(c => c.who).join("、")}（会签）`;
        doc.logs.unshift({ time: nowStr(), text: `${actor} 核稿通过（${msg}），转会签：${pendingCs.map(c => c.who).join("、")}`, tone: "ok" });
      } else {
        doc.status = "待签批";
        doc.currentHandler = `${doc.approver || "校领导"} · 签批`;
        doc.logs.unshift({ time: nowStr(), text: `${actor} 核稿通过（${msg}），呈 ${doc.approver || "校领导"} 签批`, tone: "ok" });
      }
    } else if (action === "countersign_ok") {
      const msg = note || "会签同意。";
      const targetCs = (doc.countersigners || []).find(c => !c.signed);
      if (targetCs) { targetCs.signed = true; targetCs.note = msg; targetCs.time = nowStr(); }
      doc.opinions.countersign.push({ who: targetCs ? targetCs.who : actor, time: nowStr(), text: msg });
      const remain = (doc.countersigners || []).filter(c => !c.signed);
      if (remain.length) {
        doc.currentHandler = `${remain.map(c => c.who).join("、")}（会签）`;
        doc.logs.unshift({ time: nowStr(), text: `${targetCs ? targetCs.who : actor} 会签通过：${msg}`, tone: "ok" });
      } else {
        doc.status = "待签批";
        doc.currentHandler = `${doc.approver || "校领导"} · 签批`;
        doc.logs.unshift({ time: nowStr(), text: `会签全部完成，呈 ${doc.approver || "校领导"} 签批`, tone: "ok" });
      }
    } else if (action === "approve_ok") {
      const msg = note || "同意签发，请党政办套红用印并送达落实。";
      doc.opinions.approve.push({ who: doc.approver || actor, time: nowStr(), text: msg });
      doc.status = "待用印";
      doc.currentHandler = "党政办文书岗（套红编号与用印送达）";
      doc.logs.unshift({ time: nowStr(), text: `${doc.approver || actor} 签批同意签发：${msg}`, tone: "ok" });
    } else if (action === "transfer_leader") {
      const next = nextHandler || "陈*民（校长）";
      const msg = note || `请 ${next} 进一步阅示。`;
      doc.opinions.approve.push({ who: `${doc.approver || actor}（转批）`, time: nowStr(), text: msg });
      doc.approver = next;
      doc.currentHandler = `${next} · ${doc.kind === "发文" ? "签批" : "批示"}`;
      doc.logs.unshift({ time: nowStr(), text: `${actor} 转批给 ${next}：${msg}`, tone: "ok" });
    } else if (action === "seal_send") {
      if (docNo) doc.docNo = docNo;
      doc.sealed = true;
      doc.sealedBy = `${actor} · 盖章印发`;
      doc.status = "已送达";
      doc.currentHandler = "全校送达签收与转发落实中";
      const mainList = expandTargetsToDeliveries(targets.length ? targets : (doc.mainTo || []), "主送", doc.dept, nowStr());
      const ccList = expandTargetsToDeliveries(doc.ccTo || [], "抄送", doc.dept, nowStr());
      doc.deliveries = doc.deliveries || [];
      [...mainList, ...ccList].forEach(it => {
        if (!doc.deliveries.some(ex => ex.who === it.who && ex.dept === it.dept)) doc.deliveries.push(it);
      });
      doc.logs.unshift({ time: nowStr(), text: `${actor} 套红编号（${doc.docNo}）、加盖电子公章并正式送达 ${doc.deliveries.length} 位接收人`, tone: "ok" });
    } else if (action === "propose_ok") {
      const msg = note || "拟办意见：建议呈校领导批示后分发相关科室承办。";
      doc.opinions.review.push({ who: `${actor}（拟办）`, time: nowStr(), text: msg });
      doc.status = "待批示";
      doc.currentHandler = `${doc.approver || "陈*民（校长）"} · 批示分发`;
      doc.logs.unshift({ time: nowStr(), text: `${actor} 完成拟办：${msg}，呈 ${doc.approver || "校领导"} 批示`, tone: "ok" });
    } else if (action === "instruct_send") {
      const msg = note || "请主办科室牵头、协办部门配合，按期抓好落实。";
      doc.opinions.approve.push({ who: `${doc.approver || actor}（批示）`, time: nowStr(), text: msg });
      doc.status = "已送达";
      doc.currentHandler = "承办部门签收办理中";
      const mainList = expandTargetsToDeliveries(targets.length ? targets : (doc.mainTo || [doc.dept]), "主送", "党政办公室", nowStr());
      const ccList = expandTargetsToDeliveries(doc.ccTo || [], "抄送", "党政办公室", nowStr());
      doc.deliveries = doc.deliveries || [];
      [...mainList, ...ccList].forEach(it => {
        if (!doc.deliveries.some(ex => ex.who === it.who && ex.dept === it.dept)) doc.deliveries.push(it);
      });
      doc.logs.unshift({ time: nowStr(), text: `${doc.approver || actor} 批示（${msg}），已分发至 ${doc.deliveries.length} 位承办人签收办理`, tone: "ok" });
    } else if (action === "return_draft") {
      const msg = note || "格式或内容需进一步补充完善，退回拟稿人修改。";
      doc.status = "已退回";
      doc.currentHandler = `${doc.author}（${doc.dept} · 修改重提）`;
      doc.logs.unshift({ time: nowStr(), text: `${actor} 退回修改：${msg}`, tone: "warn" });
    } else if (action === "archive") {
      doc.status = "已归档";
      doc.currentHandler = "已归档（电子文书档案库）";
      doc.logs.unshift({ time: nowStr(), text: `${actor} 完成公文办结归档入库`, tone: "ok" });
    } else if (action === "remind") {
      const pend = (doc.deliveries || []).filter(x => !x.signed);
      doc.logs.unshift({ time: nowStr(), text: `${actor} 向 ${pend.map(x => x.who).join("、")} 发送了未签收催办提醒（已推送小程序）`, tone: "warn" });
    }
    STORE.log(actor, `公文流转·${doc.status}`, `${doc.docNo} ${doc.title}`);
    STORE.emit("oa:update", { type: "doc", doc });
    return doc;
  }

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
    DOC_PENDING_STATES,
    docReceiptStats,
    docSignReceipt,
    docForward,
    docAdvance,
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
  // 三、OA 页面 1：公文管理（oa/doc — 发文/收文全生命周期流转：拟稿→核稿→会签→领导签批→套红用印→送达签收→转发→归档）
  // =========================================================
  const SEAL_SVG = `<svg class="oa-red-seal" viewBox="0 0 120 120" aria-hidden="true">
    <circle cx="60" cy="60" r="54" fill="none" stroke="#C62828" stroke-width="4"/>
    <circle cx="60" cy="60" r="47" fill="none" stroke="#C62828" stroke-width="1.2"/>
    <polygon points="60,36 65,52 82,52 68,61 73,77 60,67 47,77 52,61 38,52 55,52" fill="#C62828"/>
    <text x="60" y="25" text-anchor="middle" fill="#C62828" font-size="12" font-weight="700" letter-spacing="3">河源理工学校</text>
    <text x="60" y="99" text-anchor="middle" fill="#C62828" font-size="10.5" font-weight="600" letter-spacing="2">电子公章</text>
  </svg>`;

  PC.page("oa/doc", {
    render(el) {
      el.innerHTML = `
        ${PC.header({
          title: "公文管理",
          desc: "对照《党政机关公文处理工作条例》实现发文（拟稿→核稿→会签→领导签批→套红用印→送达签收→逐级转发→归档）与收文（登记→拟办→领导批示→分发承办→归档）全流程闭环",
          actions: `<button class="btn" data-import>${icon("file-excel-2-line")}Excel 导入</button><button class="btn" data-new-in>${icon("file-list-3-line")}收文登记</button><button class="btn primary" data-new-out>${icon("draft-line")}发文拟稿</button>`
        })}
        <div data-kpi></div>
        <div class="card" data-tabs></div>`;

      const ST_T = { "草稿": "", "已退回": "danger", "待核稿": "warn", "会签中": "brand", "待签批": "accent", "待用印": "brand", "待拟办": "warn", "待批示": "accent", "已送达": "ok", "已归档": "" };
      const LV_T = { "特急": "danger", "加急": "warn", "普通": "" };

      const renderKpi = () => {
        const pendApprove = OA_DOCS.filter(d => DOC_PENDING_STATES.includes(d.status)).length;
        const allDeliv = OA_DOCS.flatMap(d => d.deliveries || []);
        const signedCnt = allDeliv.filter(x => x.signed).length;
        const pendSign = allDeliv.length - signedCnt;
        const fwdTotal = OA_DOCS.reduce((s, d) => s + (d.forwards ? d.forwards.length : 0), 0);
        el.querySelector("[data-kpi]").innerHTML = kpis([
          { label: "在办与归档公文", value: OA_DOCS.length, unit: "份", icon: "file-text-line", foot: `发文 ${OA_DOCS.filter(d => d.kind === "发文").length} · 收文 ${OA_DOCS.filter(d => d.kind === "收文").length}` },
          { label: "待核稿 / 签批 / 用印", value: pendApprove, unit: "份", icon: "time-line", tone: pendApprove ? "warn" : "", foot: `待签批/批示 ${OA_DOCS.filter(d => d.status === "待签批" || d.status === "待批示").length} 份` },
          { label: "送达待签收人次", value: pendSign, unit: "人次", icon: "mail-line", tone: pendSign ? "accent" : "", foot: `总签收率 ${allDeliv.length ? Math.round((signedCnt / allDeliv.length) * 100) : 100}%（${signedCnt}/${allDeliv.length}）` },
          { label: "已送达 / 累计转发", value: `${OA_DOCS.filter(d => ["已送达", "已归档"].includes(d.status)).length}/${fwdTotal}`, unit: "份·次", icon: "share-forward-line", foot: `加急/特急 ${OA_DOCS.filter(d => d.level !== "普通").length} 份` }
        ], 4);
      };
      renderKpi();

      let tbls = [];
      const reloadAll = () => {
        tbls.forEach(x => x && x.reload());
        renderKpi();
        const tBtns = el.querySelectorAll("[data-tabs] .tabs .tab");
        if (tBtns[0]) { const b = tBtns[0].querySelector(".badge"); if (b) b.textContent = String(OA_DOCS.length); }
        if (tBtns[3]) {
          const pc = OA_DOCS.filter(d => DOC_PENDING_STATES.includes(d.status)).length;
          let b = tBtns[3].querySelector(".badge");
          if (pc) { if (!b) { b = document.createElement("span"); b.className = "badge"; tBtns[3].appendChild(b); } b.textContent = String(pc); }
          else if (b) b.remove();
        }
      };

      const targetOptions = () => [
        ...DEPTS_ALL.map(d => ({ value: d, label: `[部门/科室] ${d}（负责人 ${DEPT_HEAD_MAP[d] || "主任"}）` })),
        ...(DOMAIN.IM ? DOMAIN.IM.managers.map(m => ({ value: `${m.name}（${m.dept}）`, label: `[管理] ${m.name} · ${m.dept} · ${m.role}` })) : []),
        ...(DATA.TEACHERS || []).slice(0, 40).map(t => ({ value: `${t.name}（${t.org}）`, label: `[教师] ${t.name} · ${t.org} · ${t.post}` }))
      ];

      function docSteps(doc) {
        if (doc.kind === "收文") {
          const order = ["待拟办", "待批示", "已送达", "已归档"];
          const idx = doc.status === "已退回" ? 0 : Math.max(0, order.indexOf(doc.status));
          return [
            { label: "收文登记", meta: doc.fromOrg || doc.author, state: "done" },
            { label: "办公室拟办", meta: doc.reviewer ? doc.reviewer.split("（")[0] : "党政办", state: idx > 0 ? "done" : "cur" },
            { label: "校领导批示", meta: doc.approver ? doc.approver.split("（")[0] : "校领导", state: idx > 1 ? "done" : idx === 1 ? "cur" : "" },
            { label: "分发承办/转发", meta: doc.deliveries && doc.deliveries.length ? `${docReceiptStats(doc).signed}/${doc.deliveries.length} 签收` : "待分发", state: idx > 2 ? "done" : idx === 2 ? "cur" : "" },
            { label: "办结归档", meta: doc.status === "已归档" ? "已入库" : "", state: idx === 3 ? "done" : "" }
          ];
        }
        const hasCs = (doc.countersigners || []).length > 0;
        const map = { "草稿": 0, "已退回": 0, "待核稿": 1, "会签中": 2, "待签批": 3, "待用印": 4, "已送达": 5, "已归档": 6 };
        const idx = map[doc.status] != null ? map[doc.status] : 1;
        const list = [
          { label: "拟稿", meta: doc.author, state: idx === 0 && doc.status === "已退回" ? "err" : idx > 0 ? "done" : "cur" },
          { label: "核稿", meta: doc.reviewer ? doc.reviewer.split("（")[0] : "党政办", state: idx > 1 ? "done" : idx === 1 ? "cur" : "" }
        ];
        if (hasCs) {
          const doneCs = doc.countersigners.filter(c => c.signed).length;
          list.push({ label: "会签", meta: `${doneCs}/${doc.countersigners.length}`, state: idx > 2 ? "done" : idx === 2 ? "cur" : "" });
        }
        list.push(
          { label: "领导签批", meta: doc.approver ? doc.approver.split("（")[0] : "校领导", state: idx > 3 ? "done" : idx === 3 ? "cur" : "" },
          { label: "套红用印", meta: doc.sealed ? "已盖章" : "文书岗", state: idx > 4 ? "done" : idx === 4 ? "cur" : "" },
          { label: "送达签收", meta: doc.deliveries && doc.deliveries.length ? `${docReceiptStats(doc).signed}/${doc.deliveries.length}` : "待送达", state: idx > 5 ? "done" : idx === 5 ? "cur" : "" },
          { label: "归档", meta: doc.status === "已归档" ? "已入库" : "", state: idx === 6 ? "done" : "" }
        );
        return list;
      }

      function openForwardDrawer(doc, onDone) {
        const fs = [
          { key: "targets", label: "转发 / 转办接收对象（可搜索多选部门、班主任或教职工）", type: "select", multiple: true, required: true, full: true, placeholder: "搜索并多选转发给哪些部门、负责人或教师", options: targetOptions() },
          { key: "deadline", label: "建议办理时限", type: "date", value: fmtDate(daysAgo(-5)) },
          { key: "note", label: "转发批示 / 落实要求", type: "textarea", required: true, full: true, value: "请各位老师认真阅知，严格按文件时间节点抓好落实并及时在系统签收反馈。", placeholder: "填写转发说明或任务分工" }
        ];
        drawer({
          title: `公文转发 / 转办 · ${esc(doc.docNo)}`, width: 620,
          body: `<div class="cm-banner" style="margin-bottom:12px;">${icon("share-forward-line")}<span>转发后系统将自动向所选接收人新增「待签收」送达任务、记录本级转发链路，并同步推送至教职工微信小程序。</span></div>${form(fs)}`,
          footer: [{ text: "取消" }, {
            text: "确认转发并送达", type: "primary", onClick: d => {
              const v = readForm(d.body, fs); if (!v) return false;
              const res = docForward(doc, { from: ME(), fromDept: (PC.scope && PC.scope.dept) || PC.perm.current().role.split("·")[0].trim(), targets: v.targets, note: v.note, deadline: v.deadline });
              if (!res.ok) { toast(res.reason, "warn"); return false; }
              toast(`已转发给 ${v.targets.length} 个对象并新增 ${res.added} 条签收任务`, "ok");
              reloadAll();
              onDone && onDone();
            }
          }]
        });
      }

      function openSealSendDrawer(doc, onDone) {
        const prefix = doc.dept.includes("教务") ? "河理工教" : doc.dept.includes("学生") ? "河理工学" : doc.dept.includes("招") ? "河理工招" : doc.dept.includes("财") ? "河理工财" : "河理工办";
        const defaultNo = doc.docNo && !doc.docNo.includes("待编号") ? doc.docNo : `${prefix}〔2026〕${44 + OA_DOCS.length}号`;
        const fs = [
          { key: "docNo", label: "正式发文字号（套红编号）", required: true, value: defaultNo },
          { key: "sealType", label: "用印印章", type: "select", required: true, options: ["河源理工学校电子公章", "中共河源理工学校委员会章", "河源理工学校办公室章"], value: "河源理工学校电子公章" },
          { key: "targets", label: "正式送达接收部门 / 人员（主送范围）", type: "select", multiple: true, required: true, full: true, placeholder: "搜索并多选正式送达的科室、专业部或人员", options: targetOptions(), value: doc.mainTo || [] }
        ];
        drawer({
          title: `套红编号 · 用印并正式送达`, width: 620,
          body: `<div class="cm-banner" style="margin-bottom:12px;">${icon("shield-check-line")}<span>校领导（${esc(doc.approver)}）已签批同意签发。核定正式文号并加盖电子公章后，公文将立即送达所选接收人并开启签收追踪。</span></div>${form(fs)}`,
          footer: [{ text: "取消" }, {
            text: "套红盖章并送达", type: "primary", onClick: d => {
              const v = readForm(d.body, fs); if (!v) return false;
              docAdvance(doc, { action: "seal_send", actor: ME(), docNo: v.docNo, targets: v.targets });
              toast(`公文 ${v.docNo} 已套红用印并送达 ${doc.deliveries.length} 位接收人`, "ok");
              reloadAll();
              onDone && onDone();
            }
          }]
        });
      }

      function openDoc(doc, initTab = "red") {
        let subTab = initTab;
        const dr = drawer({
          title: `${doc.kind}全流程办理 · ${esc(doc.docNo)}`, width: 820,
          body: `<div data-doc-wrap></div>`,
          footer: null
        });

        const renderDrawer = () => {
          const hdH3 = dr.el && dr.el.querySelector(".drawer-hd h3");
          if (hdH3) hdH3.textContent = `${doc.kind}全流程办理 · ${doc.docNo}`;
          const st = docReceiptStats(doc);
          const isOut = doc.kind === "发文";
          const isSent = doc.status === "已送达";
          const isArch = doc.status === "已归档";
          const canEdit = doc.status === "草稿" || doc.status === "已退回";

          const redHtml = `
            <div class="oa-red-doc">
              <div class="oa-red-top">
                <span>密级：${esc(doc.secret || "公开")}</span>
                <span>紧急程度：${esc(doc.level)}</span>
              </div>
              <div class="oa-red-hd">
                <h2>${esc(isOut ? SCHOOL.name + "文件" : (doc.fromOrg || "上级机关") + "来文")}</h2>
                <div class="oa-red-meta">
                  <span>${isOut ? "发文字号" : "来文字号"}：${esc(doc.docNo)}</span>
                  <span>文种：${esc(doc.docType || "通知")}</span>
                  <span>${isOut ? "签发人" : "批示领导"}：${esc((doc.approver || "校领导").split("（")[0])}</span>
                </div>
              </div>
              <div class="oa-red-title">${esc(doc.title)}</div>
              <div class="oa-red-mainto">${esc((doc.mainTo || ["各科室、各专业部"]).join("、"))}：</div>
              <div class="oa-red-body">${esc(doc.body)}</div>
              ${doc.attachments ? `<div class="oa-red-attach">${icon("links-line")} <b>附件：</b>${esc(doc.attachments)}</div>` : ""}
              <div class="oa-red-ft">
                ${doc.sealed ? SEAL_SVG : ""}
                <div><b>${esc(isOut ? SCHOOL.name + "（" + doc.dept + "）" : (doc.fromOrg || doc.author))}</b></div>
                <div class="num">${esc(doc.date)}</div>
              </div>
              <div class="oa-red-cc">
                <div><b>主送：</b>${esc((doc.mainTo || []).join("、") || "校内各科室、专业部")}</div>
                <div><b>抄送：</b>${esc((doc.ccTo || []).join("、") || "无")}</div>
                <div><b>印发/办理：</b>${esc(doc.sealed ? doc.sealedBy : "尚未套红用印（当前阶段：" + doc.status + "）")}</div>
              </div>
            </div>`;

          const opList = (arr, emptyTxt) => (arr && arr.length)
            ? arr.map(o => `<div class="oa-op-item"><div>${esc(o.text)}</div><div class="oa-op-meta">${esc(o.who)} · <span class="num">${esc(o.time)}</span></div></div>`).join("")
            : `<span class="muted">${emptyTxt}</span>`;

          const sheetHtml = `
            <table class="oa-sheet">
              <caption>${esc(SCHOOL.name)}${isOut ? "发文稿纸（流转签批单）" : "收文批办单"}</caption>
              <tr>
                <th>${isOut ? "发文字号" : "来文字号"}</th><td class="num">${esc(doc.docNo)}</td>
                <th>文种 / 密级</th><td>${esc(doc.docType || "通知")} · ${esc(doc.secret || "公开")} · ${tag(doc.level, LV_T[doc.level])}</td>
              </tr>
              <tr>
                <th>公文标题</th><td colspan="3"><b>${esc(doc.title)}</b></td>
              </tr>
              <tr>
                <th>${isOut ? "拟稿部门" : "主办部门"}</th><td>${esc(doc.dept)}</td>
                <th>${isOut ? "拟稿人" : "来文单位"}</th><td>${esc(isOut ? doc.author : (doc.fromOrg || doc.author))}${doc.inNo ? `（${esc(doc.inNo)}）` : ""}</td>
              </tr>
              <tr>
                <th>主送范围</th><td colspan="3">${esc((doc.mainTo || []).join("、") || "—")}</td>
              </tr>
              <tr>
                <th>抄送范围</th><td colspan="3">${esc((doc.ccTo || []).join("、") || "无")}</td>
              </tr>
              <tr>
                <th>${isOut ? "核稿意见" : "拟办意见"}</th>
                <td colspan="3">${opList(doc.opinions && doc.opinions.review, isOut ? `待 ${esc(doc.reviewer || "党政办")} 核稿` : `待党政办拟办`)}</td>
              </tr>
              ${isOut ? `<tr>
                <th>部门会签</th>
                <td colspan="3">
                  ${(doc.countersigners || []).length
                    ? doc.countersigners.map(c => `<div class="oa-op-item">${tag(c.signed ? "已会签" : "待会签", c.signed ? "ok" : "warn")} <b>${esc(c.who)}</b>：${esc(c.note || "等待会签意见")} ${c.time ? `<span class="muted num">(${esc(c.time)})</span>` : ""}</div>`).join("")
                    : `<span class="muted">无需跨部门会签</span>`}
                </td>
              </tr>` : ""}
              <tr>
                <th>${isOut ? "领导签批" : "领导批示"}</th>
                <td colspan="3">${opList(doc.opinions && doc.opinions.approve, `待 ${esc(doc.approver || "校领导")} ${isOut ? "签发" : "批示"}`)}</td>
              </tr>
              <tr>
                <th>当前流转</th>
                <td colspan="3">${tag(doc.status, ST_T[doc.status] || "")} <span style="margin-left:6px;">${esc(doc.currentHandler || "")}</span></td>
              </tr>
            </table>
            <div class="card mt12"><div class="card-hd"><h3>完整流转审计日志</h3><span class="muted" style="font-size:12px;">共 ${(doc.logs || []).length} 条轨迹</span></div><div class="card-bd">${timeline(doc.logs || [])}</div></div>`;

          const delivHtml = `
            <div class="row between" style="margin-bottom:10px;flex-wrap:wrap;gap:8px;">
              <div class="row" style="gap:10px;">
                <b style="font-size:13.5px;">送达签收进度：${st.signed} / ${st.total} 人（${st.rate}%）</b>
                ${st.total ? `<div style="width:140px;">${UI.progress(st.rate, st.pending ? "brand" : "ok")}</div>` : tag("尚未正式送达", "warn")}
              </div>
              <div class="row" style="gap:6px;">
                ${(isSent || isArch) ? `<button type="button" class="btn sm primary" data-act-fwd>${icon("share-forward-line")}转发 / 转办</button>` : ""}
                ${isSent && st.pending ? `<button type="button" class="btn sm" data-act-remind>${icon("notification-3-line")}催办未签收（${st.pending}）</button>` : ""}
                ${isSent ? `<button type="button" class="btn sm" data-act-signme>${icon("checkbox-circle-line")}本人签收</button>` : ""}
              </div>
            </div>
            ${(doc.forwards && doc.forwards.length) ? `<div class="card" style="margin-bottom:12px;">
              <div class="card-hd"><h3>逐级转发与转办记录（${doc.forwards.length} 次）</h3><span class="muted" style="font-size:12px;">清晰追踪每一级谁转发给了谁</span></div>
              <div class="card-bd"><div class="oa-fwd-list">${doc.forwards.map(fw => `<div class="oa-fwd-item">
                <div class="row between"><b>${esc(fw.from)} → 转发给：${esc(fw.targets.join("、"))}</b><span class="muted num" style="font-size:11px;">${esc(fw.time)}</span></div>
                <div style="margin-top:4px;color:var(--fg-2);">转发批示：${esc(fw.note)}${fw.deadline ? ` · 建议时限：<span class="num">${esc(fw.deadline)}</span>` : ""}</div>
              </div>`).join("")}</div></div>
            </div>` : ""}
            <div class="card">
              <div class="card-hd"><h3>送达签收明细表</h3><span class="muted" style="font-size:12px;">支持按主送 / 抄送 / 转发来源核查</span></div>
              <div class="card-bd flush">
                ${(doc.deliveries && doc.deliveries.length) ? `<table class="oa-rcv-tbl">
                  <thead><tr><th>接收人</th><th>所属部门</th><th>送达类型</th><th>来源</th><th>送达时间</th><th>签收状态</th><th>办理/签收回复</th></tr></thead>
                  <tbody>${doc.deliveries.map(r => `<tr>
                    <td><b>${esc(r.who)}</b></td>
                    <td>${esc(r.dept)}</td>
                    <td>${tag(r.type, r.type === "主送" ? "brand" : r.type === "转发" ? "accent" : "")}</td>
                    <td class="muted">${esc(r.from)}</td>
                    <td class="num muted">${esc((r.sentAt || "").slice(5))}</td>
                    <td>${r.signed ? tag("已签收", "ok") : tag("待签收", "warn")}</td>
                    <td class="muted">${r.signed ? esc(r.reply || "已签收") + (r.signedAt ? ` <span class="num">(${esc(r.signedAt.slice(5))})</span>` : "") : "尚未签收"}</td>
                  </tr>`).join("")}</tbody>
                </table>` : `<div class="muted" style="text-align:center;padding:28px 12px;font-size:12.5px;">公文尚未进入正式送达分发环节（需先完成领导签批与套红用印 / 批示分发）</div>`}
              </div>
            </div>`;

          let actionBox = "";
          if (doc.status === "待核稿" || doc.status === "会签中" || doc.status === "待签批" || doc.status === "待拟办" || doc.status === "待批示") {
            const labelMap = { "待核稿": "核稿意见", "会签中": "部门会签意见", "待签批": "校领导签批意见", "待拟办": "党政办拟办意见", "待批示": "校领导批示意见" };
            const phrases = doc.status === "待核稿"
              ? ["核稿无误，符合学校公文规范，同意流转。", "文字表述已复核，建议呈校领导签发。"]
              : doc.status === "会签中"
                ? ["会签同意，本部门按分工协同落实。", "原则同意，请按既定时间节点推进。"]
                : doc.status === "待拟办"
                  ? ["拟办意见：建议呈陈*民校长批示，由主办科室牵头、相关专业部配合落实。", "建议转分管副校长阅示后分发相关科室承办。"]
                  : ["同意签发，请党政办套红用印并送达各部门落实。", "同意按拟办意见分发相关科室限期办理，请做好跟踪督办。"];
            const showTransfer = doc.status === "待签批" || doc.status === "待批示";
            actionBox = `<div class="card mt12">
              <div class="card-hd"><h3>${labelMap[doc.status]}</h3><span class="muted" style="font-size:12px;">当前待办：${esc(doc.currentHandler)}</span></div>
              <div class="card-bd">
                <div class="oa-qchips">${phrases.map(p => `<button type="button" data-qp="${esc(p)}">${esc(p.slice(0, 22))}…</button>`).join("")}</div>
                <textarea class="textarea" data-op-note style="width:100%;min-height:66px;" placeholder="请填写${labelMap[doc.status]}…">${esc(phrases[0])}</textarea>
                ${showTransfer ? `<div class="row mt8" style="gap:8px;justify-content:flex-end;">
                  <span class="muted" style="font-size:12px;">如需转批其他校领导：</span>
                  <select class="select" data-next-leader style="width:200px;">${DOC_LEADERS.map(l => `<option value="${esc(l)}" ${l === doc.approver ? "selected" : ""}>${esc(l)}</option>`).join("")}</select>
                  <button type="button" class="btn sm" data-act="transfer_leader">转批领导</button>
                </div>` : ""}
              </div>
            </div>`;
          }

          const ftBtns = [`<button type="button" class="btn" data-close-dr>关闭</button>`];
          if (canEdit) {
            ftBtns.push(`<button type="button" class="btn" data-act-edit>${icon("edit-line")}修改正文与流转</button>`);
            ftBtns.push(`<button type="button" class="btn primary" data-act="submit">${icon("send-plane-line")}重新提交流转</button>`);
          } else if (doc.status === "待核稿") {
            ftBtns.push(`<button type="button" class="btn danger" data-act="return_draft">退回拟稿人</button>`);
            ftBtns.push(`<button type="button" class="btn primary" data-act="review_ok">核稿通过</button>`);
          } else if (doc.status === "会签中") {
            ftBtns.push(`<button type="button" class="btn danger" data-act="return_draft">退回修改</button>`);
            ftBtns.push(`<button type="button" class="btn primary" data-act="countersign_ok">同意会签</button>`);
          } else if (doc.status === "待签批") {
            ftBtns.push(`<button type="button" class="btn danger" data-act="return_draft">退回修改</button>`);
            ftBtns.push(`<button type="button" class="btn primary" data-act="approve_ok">签批同意签发</button>`);
          } else if (doc.status === "待用印") {
            ftBtns.push(`<button type="button" class="btn primary" data-act-seal>${icon("shield-check-line")}套红用印并正式送达</button>`);
          } else if (doc.status === "待拟办") {
            ftBtns.push(`<button type="button" class="btn primary" data-act="propose_ok">提交领导批示</button>`);
          } else if (doc.status === "待批示") {
            ftBtns.push(`<button type="button" class="btn danger" data-act="return_draft">退回拟办</button>`);
            ftBtns.push(`<button type="button" class="btn primary" data-act="instruct_send">批示并分发承办</button>`);
          } else if (isSent) {
            ftBtns.push(`<button type="button" class="btn" data-act-fwd>${icon("share-forward-line")}转发 / 转办</button>`);
            ftBtns.push(`<button type="button" class="btn" data-act-signme>${icon("checkbox-circle-line")}本人签收</button>`);
            ftBtns.push(`<button type="button" class="btn primary" data-act="archive">办结归档</button>`);
          } else if (isArch) {
            ftBtns.push(`<button type="button" class="btn" data-act-fwd>${icon("share-forward-line")}查阅转发</button>`);
          }

          const wrap = dr.body.querySelector("[data-doc-wrap]");
          wrap.innerHTML = `
            ${steps(docSteps(doc))}
            <div class="oa-subtabs">
              <button type="button" class="${subTab === "red" ? "on" : ""}" data-st="red">${icon("article-line")}红头正文预览</button>
              <button type="button" class="${subTab === "sheet" ? "on" : ""}" data-st="sheet">${icon("file-list-3-line")}公文审批签批单</button>
              <button type="button" class="${subTab === "deliv" ? "on" : ""}" data-st="deliv">${icon("share-forward-line")}送达签收与转发链（${st.signed}/${st.total}）</button>
            </div>
            <div>${subTab === "red" ? redHtml : subTab === "sheet" ? sheetHtml : delivHtml}</div>
            ${actionBox}
            <div class="row" style="justify-content:flex-end;gap:8px;margin-top:16px;padding-top:12px;border-top:1px solid var(--line-2);">${ftBtns.join("")}</div>`;

          wrap.querySelectorAll("[data-st]").forEach(b => b.onclick = () => { subTab = b.dataset.st; renderDrawer(); });
          wrap.querySelectorAll("[data-qp]").forEach(b => b.onclick = () => { const ta = wrap.querySelector("[data-op-note]"); if (ta) ta.value = b.dataset.qp; });
          const closeBtn = wrap.querySelector("[data-close-dr]"); if (closeBtn) closeBtn.onclick = () => dr.close();
          const sealBtn = wrap.querySelector("[data-act-seal]"); if (sealBtn) sealBtn.onclick = () => openSealSendDrawer(doc, () => { subTab = "deliv"; renderDrawer(); });
          const editBtn = wrap.querySelector("[data-act-edit]"); if (editBtn) editBtn.onclick = () => { dr.close(); openNewOutDoc(doc); };
          wrap.querySelectorAll("[data-act-fwd]").forEach(b => b.onclick = () => openForwardDrawer(doc, () => { subTab = "deliv"; renderDrawer(); }));
          wrap.querySelectorAll("[data-act-remind]").forEach(b => b.onclick = () => {
            docAdvance(doc, { action: "remind", actor: ME() });
            toast("已向未签收人员推送小程序催办提醒", "ok");
            reloadAll(); renderDrawer();
          });
          wrap.querySelectorAll("[data-act-signme]").forEach(b => b.onclick = () => {
            modal({
              title: `公文签收 · ${doc.docNo}`, width: 460,
              body: `<div style="font-size:13px;margin-bottom:8px;"><b>${esc(doc.title)}</b></div><textarea class="textarea" data-sign-reply style="width:100%;min-height:76px;" placeholder="填写签收或办理落实意见…">已签收阅知，将严格按文件要求落实。</textarea>`,
              footer: [{ text: "取消" }, { text: "确认签收", type: "primary", onClick: m => {
                const reply = m.body.querySelector("[data-sign-reply]").value.trim() || "已签收。";
                docSignReceipt(doc, ME(), (PC.scope && PC.scope.dept) || PC.perm.current().role.split("·")[0].trim(), reply);
                toast("已签收并记录办理意见", "ok");
                reloadAll(); renderDrawer();
              } }]
            });
          });
          wrap.querySelectorAll("[data-act]").forEach(b => b.onclick = () => {
            const act = b.dataset.act;
            const note = wrap.querySelector("[data-op-note]")?.value.trim() || "";
            const nextLeader = wrap.querySelector("[data-next-leader]")?.value || "";
            if (act === "transfer_leader" && nextLeader === doc.approver) {
              toast("请选择与当前不同的其他校领导", "warn"); return;
            }
            docAdvance(doc, { action: act, actor: ME(), note, nextHandler: nextLeader });
            const msgMap = {
              submit: "公文已重新提交流转", review_ok: "核稿通过，已流转至下一节点", countersign_ok: "会签意见已签署",
              approve_ok: "签批通过，已转党政办文书岗套红用印送达", transfer_leader: `已转批给 ${nextLeader}`,
              propose_ok: "拟办意见已提交校领导批示", instruct_send: "批示完成并已正式分发承办",
              return_draft: "已退回拟稿人修改", archive: "公文已办结归档入库"
            };
            toast(msgMap[act] || "流转状态已更新", act === "return_draft" ? "warn" : "ok");
            if (act === "instruct_send") subTab = "deliv";
            reloadAll(); renderDrawer();
          });
        };
        renderDrawer();
      }

      const mkTable = (box, filterFn) => {
        const t = table(box, {
          rowKey: "id", pageSize: 10,
          dataFn: () => filterFn ? OA_DOCS.filter(filterFn) : OA_DOCS,
          filters: [
            { key: "q", placeholder: "文号 / 标题 / 拟稿人 / 部门", width: 220, match: (r, v) => (r.docNo + r.title + r.dept + r.author + (r.currentHandler || "")).includes(v) },
            { key: "status", label: "流转阶段", type: "select", options: Object.keys(ST_T), width: 105 },
            { key: "level", label: "紧急度", type: "select", options: ["特急", "加急", "普通"], width: 95 }
          ],
          columns: [
            { title: "类型", width: 64, render: r => tag(r.kind, r.kind === "发文" ? "brand" : "accent") },
            { title: "文号 / 文种", width: 158, render: r => `<span class="num">${esc(r.docNo)}</span><div class="muted" style="font-size:11px;">${esc(r.docType || "通知")} · ${esc(r.secret || "公开")}</div>` },
            { title: "公文标题", render: r => `<b>${esc(r.title)}</b><div class="muted" style="font-size:11.5px;margin-top:2px;">当前环节：${esc(r.currentHandler || r.status)}</div>` },
            { title: "拟稿 / 主办", width: 130, render: r => `${esc(r.author)}<div class="muted" style="font-size:11px;">${esc(r.dept)}</div>` },
            { title: "签收进度", width: 112, render: r => {
              const st = docReceiptStats(r);
              return st.total ? `<div class="num" style="font-size:11.5px;margin-bottom:2px;">${st.signed}/${st.total}（${st.rate}%）</div>${UI.progress(st.rate, st.pending ? "brand" : "ok")}` : `<span class="muted" style="font-size:11.5px;">未送达</span>`;
            } },
            { title: "紧急度", width: 68, render: r => tag(r.level, LV_T[r.level]) },
            { title: "状态", width: 80, render: r => tag(r.status, ST_T[r.status] || "") },
            {
              title: "操作", cls: "c-ops",
              render: r => ops([
                { op: "view", text: DOC_PENDING_STATES.includes(r.status) ? "办理/签批" : "查阅" },
                (r.status === "已送达" || r.status === "已归档") ? { op: "fwd", text: "转发" } : null,
                r.status === "已送达" ? { op: "deliv", text: "签收明细" } : null
              ])
            }
          ],
          onRowClick: r => openDoc(r, "red"),
          onOp(op, r) {
            if (op === "fwd") openForwardDrawer(r);
            else if (op === "deliv") openDoc(r, "deliv");
            else openDoc(r, DOC_PENDING_STATES.includes(r.status) ? "sheet" : "red");
          }
        });
        tbls.push(t);
      };

      const pendTotal = () => OA_DOCS.filter(d => DOC_PENDING_STATES.includes(d.status)).length;
      tabs(el.querySelector("[data-tabs]"), [
        { key: "all", label: "全部公文", badge: String(OA_DOCS.length), render: b => mkTable(b, null) },
        { key: "out", label: "发文管理", render: b => mkTable(b, d => d.kind === "发文") },
        { key: "in", label: "收文办理", render: b => mkTable(b, d => d.kind === "收文") },
        { key: "todo", label: "待办签批", badge: pendTotal() ? String(pendTotal()) : "", render: b => mkTable(b, d => DOC_PENDING_STATES.includes(d.status)) },
        {
          key: "receipts", label: "送达签收与转发台账",
          render(box) {
            const flatReceipts = () => OA_DOCS.flatMap(d => (d.deliveries || []).map((r, i) => ({
              uid: `${d.id}_${i}`, doc: d, docNo: d.docNo, title: d.title, kind: d.kind, ...r
            })));
            const rt = table(box, {
              rowKey: "uid", pageSize: 10, dataFn: flatReceipts,
              filters: [
                { key: "q", placeholder: "搜索公文标题、接收人或部门", width: 220, match: (r, v) => (r.title + r.who + r.dept + r.from + r.docNo).includes(v) },
                { key: "type", label: "送达类型", type: "select", options: ["主送", "抄送", "转发"], width: 100 },
                { key: "state", label: "签收状态", type: "select", options: ["已签收", "待签收"], width: 100, match: (r, v) => (r.signed ? "已签收" : "待签收") === v }
              ],
              columns: [
                { title: "公文文号 / 标题", render: r => `<b>${esc(r.title)}</b><div class="muted num" style="font-size:11px;">${esc(r.docNo)} · ${esc(r.kind)}</div>` },
                { title: "接收人 / 部门", width: 160, render: r => `<b>${esc(r.who)}</b><div class="muted" style="font-size:11px;">${esc(r.dept)}</div>` },
                { title: "送达方式", width: 82, render: r => tag(r.type, r.type === "主送" ? "brand" : r.type === "转发" ? "accent" : "") },
                { title: "发送/转发来源", width: 120, render: r => esc(r.from) },
                { title: "签收状态", width: 84, render: r => r.signed ? tag("已签收", "ok") : tag("待签收", "warn") },
                { title: "办理回复", width: 180, render: r => `<span class="muted ellipsis" style="max-width:170px;display:inline-block;">${esc(r.reply || (r.signed ? "已签收" : "未签收"))}</span>` },
                {
                  title: "操作", cls: "c-ops",
                  render: r => ops([
                    !r.signed ? { op: "sign", text: "签收" } : null,
                    { op: "fwd", text: "转发" },
                    { op: "open", text: "详情" }
                  ])
                }
              ],
              onOp(op, r) {
                if (op === "sign") { docSignReceipt(r.doc, r.who, r.dept, "已签收并落实。"); toast(`已完成 ${r.who} 的公文签收`, "ok"); reloadAll(); }
                else if (op === "fwd") openForwardDrawer(r.doc);
                else openDoc(r.doc, "deliv");
              }
            });
            tbls.push(rt);
          }
        }
      ]);

      function openNewOutDoc(editDoc = null) {
        const isEdit = !!editDoc;
        const fs = [
          { key: "docType", label: "公文文种", type: "select", required: true, options: DOC_TYPES, value: editDoc ? editDoc.docType : "通知" },
          { key: "secret", label: "秘密等级", type: "select", required: true, options: DOC_SECRETS, value: editDoc ? editDoc.secret : "公开" },
          { key: "level", label: "紧急程度", type: "select", required: true, options: ["普通", "加急", "特急"], value: editDoc ? editDoc.level : "普通" },
          { key: "dept", label: "拟稿主办部门", type: "select", required: true, options: DEPTS_ALL, value: editDoc ? editDoc.dept : ((PC.scope && PC.scope.dept) || "党政办公室") },
          { key: "reviewer", label: "指定核稿人", type: "select", required: true, options: DOC_REVIEWERS, value: editDoc ? editDoc.reviewer : DOC_REVIEWERS[0] },
          { key: "approver", label: "指定签批校领导", type: "select", required: true, options: DOC_LEADERS, value: editDoc ? editDoc.approver : DOC_LEADERS[1] },
          { key: "countersigners", label: "跨部门会签人（选填，可搜索多选）", type: "select", multiple: true, full: true, placeholder: "涉及跨科室/经费/实训事项时，可多选会签部门负责人", options: DOC_REVIEWERS, value: editDoc ? (editDoc.countersigners || []).map(c => c.who) : [] },
          { key: "mainTo", label: "主送范围（签发后送达签收对象，可搜索多选）", type: "select", multiple: true, required: true, full: true, placeholder: "搜索并多选主送科室、专业部或校内教职工", options: targetOptions(), value: editDoc ? (editDoc.mainTo || []) : ["智能制造专业部", "教务科"] },
          { key: "ccTo", label: "抄送范围（选填，可搜索多选）", type: "select", multiple: true, full: true, placeholder: "搜索并多选抄送部门或人员", options: targetOptions(), value: editDoc ? (editDoc.ccTo || []) : [] },
          { key: "title", label: "公文正式标题", required: true, full: true, value: editDoc ? editDoc.title : "", placeholder: "例如：关于开展 2026 年校企技能节活动安排的通知" },
          { key: "body", label: "公文正文内容", type: "textarea", required: true, full: true, value: editDoc ? editDoc.body : "", placeholder: "请输入公文正式正文…" },
          { key: "attachments", label: "附件说明（选填）", full: true, value: editDoc ? (editDoc.attachments || "") : "", placeholder: "如：附件1：活动方案与评分细则.pdf" }
        ];
        const saveOut = (d, asDraft) => {
          const v = readForm(d.body, fs); if (!v) return false;
          const csArr = (Array.isArray(v.countersigners) ? v.countersigners : []).map(w => ({ who: w, signed: false, note: "", time: "" }));
          const prefix = v.dept.includes("教务") ? "河理工教" : v.dept.includes("学生") ? "河理工学" : v.dept.includes("招") ? "河理工招" : v.dept.includes("财") ? "河理工财" : "河理工办";
          if (isEdit) {
            Object.assign(editDoc, {
              docType: v.docType, secret: v.secret, level: v.level, dept: v.dept,
              reviewer: v.reviewer, approver: v.approver, countersigners: csArr,
              mainTo: v.mainTo || [], ccTo: v.ccTo || [], title: v.title, body: v.body, attachments: v.attachments || "",
              status: asDraft ? "草稿" : "待核稿",
              currentHandler: asDraft ? `${ME()}（草稿）` : `${v.reviewer} · 核稿`
            });
            editDoc.logs.unshift({ time: nowStr(), text: `${ME()} 修改公文并${asDraft ? "保存草稿" : "重新提交核稿"}`, tone: "ok" });
            STORE.emit("oa:update", { type: "doc", doc: editDoc });
            toast(asDraft ? "草稿已更新" : "已重新提交核稿", "ok");
          } else {
            const doc = {
              id: STORE.seq("GW2026"), kind: "发文", docType: v.docType, secret: v.secret, level: v.level,
              docNo: `${prefix}〔2026〕待编号`, title: v.title, dept: v.dept, author: ME(),
              status: asDraft ? "草稿" : "待核稿", date: todayStr,
              reviewer: v.reviewer, countersigners: csArr, approver: v.approver,
              currentHandler: asDraft ? `${ME()}（草稿）` : `${v.reviewer} · 核稿`,
              mainTo: v.mainTo || [], ccTo: v.ccTo || [], attachments: v.attachments || "",
              sealed: false, sealedBy: "", body: v.body,
              opinions: { review: [], countersign: [], approve: [] }, deliveries: [], forwards: [],
              logs: [{ time: nowStr(), text: `${ME()}（${v.dept}）完成发文拟稿${asDraft ? "并暂存草稿" : `，提交 ${v.reviewer} 核稿`}` }]
            };
            OA_DOCS.unshift(doc);
            STORE.log(ME(), asDraft ? "暂存发文草稿" : "发文拟稿提交核稿", doc.title);
            STORE.emit("oa:update", { type: "doc", doc });
            toast(asDraft ? "已保存至草稿箱" : `发文已提交给 ${v.reviewer} 核稿`, "ok");
          }
          reloadAll();
        };
        drawer({
          title: isEdit ? `修改发文 · ${editDoc.id}` : "发文拟稿（全流程配置）", width: 700,
          body: `<div class="cm-banner" style="margin-bottom:12px;">${icon("draft-line")}<span>配置拟稿人、核稿人、会签人、签发校领导及送达范围，按「拟稿 → 核稿 → 会签 → 领导签批 → 套红用印 → 送达签收 → 转发」流转。</span></div>${form(fs)}`,
          footer: [
            { text: "取消" },
            { text: "存为草稿", onClick: d => saveOut(d, true) },
            { text: "提交核稿", type: "primary", onClick: d => saveOut(d, false) }
          ]
        });
      }

      function openNewInDoc() {
        const fs = [
          { key: "fromOrg", label: "来文机关 / 单位", required: true, placeholder: "例如：河源市教育局职成科" },
          { key: "docNo", label: "来文字号", required: true, placeholder: "例如：河教职〔2026〕125号" },
          { key: "inNo", label: "校内收文编号", required: true, value: `收文〔2026〕0${90 + OA_DOCS.length}号` },
          { key: "level", label: "紧急程度", type: "select", required: true, options: ["普通", "加急", "特急"], value: "加急" },
          { key: "dept", label: "建议主办科室", type: "select", required: true, options: DEPTS_ALL, value: "教务科" },
          { key: "approver", label: "拟呈批校领导", type: "select", required: true, options: DOC_LEADERS, value: DOC_LEADERS[0] },
          { key: "mainTo", label: "建议承办部门 / 人员（可搜索多选）", type: "select", multiple: true, required: true, full: true, options: targetOptions(), value: ["教务科"] },
          { key: "title", label: "来文标题", required: true, full: true, placeholder: "请输入来文完整标题" },
          { key: "body", label: "来文摘要 / 正文", type: "textarea", required: true, full: true, placeholder: "录入来文核心要求与报送节点…" }
        ];
        drawer({
          title: "上级来文 · 收文登记", width: 680,
          body: `<div class="cm-banner" style="margin-bottom:12px;">${icon("file-list-3-line")}<span>收文登记后进入「党政办拟办 → 校领导批示 → 分发承办签收 → 转发落实 → 归档」流程。</span></div>${form(fs)}`,
          footer: [{ text: "取消" }, {
            text: "登记并转拟办", type: "primary", onClick: d => {
              const v = readForm(d.body, fs); if (!v) return false;
              const doc = {
                id: STORE.seq("GW2026"), kind: "收文", docType: "通知", secret: "内部", level: v.level,
                docNo: v.docNo, fromOrg: v.fromOrg, inNo: v.inNo, title: v.title, dept: v.dept, author: v.fromOrg,
                status: "待拟办", date: todayStr, reviewer: "刘*明（党政办公室）", countersigners: [],
                approver: v.approver, currentHandler: "刘*明（党政办公室 · 拟办）",
                mainTo: v.mainTo || [v.dept], ccTo: [], attachments: "", sealed: false, sealedBy: "", body: v.body,
                opinions: { review: [], countersign: [], approve: [] }, deliveries: [], forwards: [],
                logs: [{ time: nowStr(), text: `${ME()} 完成收文登记（${v.inNo}，来文单位：${v.fromOrg}），转党政办拟办` }]
              };
              OA_DOCS.unshift(doc);
              STORE.log(ME(), "收文登记", `${doc.docNo} ${doc.title}`);
              STORE.emit("oa:update", { type: "doc", doc });
              toast("收文登记成功，已转党政办拟办", "ok");
              reloadAll();
            }
          }]
        });
      }

      UI.on(el, "click", "[data-new-out]", () => openNewOutDoc(null));
      UI.on(el, "click", "[data-new-in]", () => openNewInDoc());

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
            rows.forEach(r => OA_DOCS.unshift({ id: STORE.seq("GW2026"), kind: r.kind, docType: "通知", secret: "公开", docNo: r.docNo, title: r.title, dept: r.dept, author: ME(), level: ["特急", "加急", "普通"].includes(r.level) ? r.level : "普通", status: "已归档", currentHandler: "已归档（批量导入）", date: r.date || todayStr, mainTo: [r.dept], ccTo: [], sealed: r.kind === "发文", sealedBy: "历史导入", body: `由《${fileName}》批量导入归档。`, opinions: { review: [], countersign: [], approve: [] }, deliveries: [], forwards: [], logs: [{ time: nowStr(), text: `${ME()} 批量导入归档` }] }));
            STORE.log(ME(), "Excel 导入公文台账", `${rows.length} 份`);
            STORE.emit("oa:update", { type: "doc" });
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
