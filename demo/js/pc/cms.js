/* =========================================================
   PC · 门户与融媒 CMS：
     cms/articles（新闻与通知）/ cms/review（三审三校）/
     cms/banners（焦点图与栏目）/ cms/depts（专业部展示页）/
     cms/guides（办事指南）/ cms/vr-ai（VR 与 AI 知识库）
   - 共享数据：DOMAIN.PORTAL、DOMAIN.NOTICES、DATA.DEPTS
   - 写操作：改数据 → STORE.log → STORE.emit("cms:update") → 官网与小程序实时同步
   ========================================================= */
(function () {
  "use strict";
  const { $, $$, icon, esc, tag, kpis, card, table, ops, drawer, modal, confirm, desc, timeline, steps, form, readForm, toast, tabs, empty, on } = UI;
  const { SCHOOL, DEPTS, OFFICES, CLASSES, TODAY, fmtDate, fmt, pad } = DATA;
  const P = DOMAIN.PORTAL;

  UI.style("cms", `
    .cms-ch-group { display: flex; flex-wrap: wrap; gap: 14px; padding: 8px 12px; border: 1px solid var(--line); border-radius: var(--r-pc); background: var(--surface-2); }
    .cms-scan-bar { display: flex; align-items: center; justify-content: space-between; gap: 12px; padding: 10px 14px; border-radius: var(--r-pc); border: 1px solid var(--line-2); background: var(--surface-2); font-size: 13px; }
    .cms-scan-bar.ok { border-color: #CDE6D7; background: var(--ok-50); color: var(--ok); }
    .cms-scan-bar.warn { border-color: #F0E0B4; background: var(--warn-50); color: var(--warn); }
    .cms-scan-bar.danger { border-color: #F1CCC8; background: var(--danger-50); color: var(--danger); }
    .cms-scan-list { margin: 8px 0 0; padding: 0; list-style: none; display: flex; flex-direction: column; gap: 6px; font-size: 12px; color: var(--fg-2); }
    .cms-scan-list li { display: flex; align-items: center; gap: 8px; padding: 6px 10px; background: var(--surface); border: 1px solid var(--line-2); border-radius: var(--r-pc); }
    .cms-art-box { border: 1px solid var(--line-2); border-radius: var(--r-pc); padding: 18px 20px; background: var(--surface); }
    .cms-art-box h3 { margin: 0 0 8px; font-size: 18px; color: var(--brand-deep); line-height: 1.45; }
    .cms-art-meta { display: flex; flex-wrap: wrap; gap: 14px; font-size: 12px; color: var(--fg-3); padding-bottom: 12px; margin-bottom: 14px; border-bottom: 1px dashed var(--line); }
    .cms-art-sum { padding: 10px 12px; background: var(--surface-2); border-left: 3px solid var(--brand-400); color: var(--fg-2); font-size: 13px; margin-bottom: 14px; line-height: 1.7; }
    .cms-art-body { font-size: 14px; line-height: 1.9; color: var(--fg); white-space: pre-wrap; }
    .cms-slide-thumb { width: 108px; height: 56px; border-radius: 3px; background: var(--brand-deep); overflow: hidden; display: flex; align-items: center; justify-content: center; flex: none; border: 1px solid var(--line-2); }
    .cms-slide-thumb svg { width: 100%; height: 100%; }
    .cms-mv { width: 26px; height: 26px; font-size: 14px; border: 1px solid var(--line-2); background: var(--surface); }
    .cms-mv[disabled] { opacity: .35; cursor: not-allowed; }
    .cms-dept-list { display: flex; flex-direction: column; gap: 12px; }
    .cms-dept-card { display: grid; grid-template-columns: minmax(0, 1.1fr) minmax(0, 1.3fr); border: 1px solid var(--line-2); border-radius: var(--r-pc); background: var(--surface); box-shadow: var(--shadow-1); overflow: hidden; }
    .cms-dept-left { padding: 16px 18px; border-right: 1px solid var(--line-2); display: flex; flex-direction: column; gap: 10px; }
    .cms-dept-right { padding: 14px 18px; background: var(--surface-2); display: flex; flex-direction: column; gap: 10px; }
    .cms-dept-intro { font-size: 13px; color: var(--fg-2); line-height: 1.75; margin: 0; }
    .cms-sync-note { display: flex; align-items: center; gap: 6px; padding: 6px 10px; border-radius: var(--r-pc); background: var(--brand-50); border: 1px solid var(--brand-100); color: var(--brand); font-size: 12px; }
    .cms-major-tags { display: flex; flex-wrap: wrap; gap: 6px; }
    .cms-major-pill { display: inline-flex; align-items: center; gap: 6px; padding: 4px 8px; background: var(--surface); border: 1px solid var(--line-2); border-radius: var(--r-pc); font-size: 12px; }
    .cms-major-pill small { color: var(--fg-3); font-family: var(--font-num); }
    .cms-drawer-split { display: grid; grid-template-columns: minmax(0, 1fr) minmax(0, 1fr); gap: 16px; align-items: start; }
    .cms-guide-hd { display: flex; align-items: center; justify-content: space-between; gap: 12px; padding: 14px 16px; border-bottom: 1px solid var(--line-2); background: var(--surface-2); }
    .cms-guide-ico { width: 40px; height: 40px; border-radius: var(--r-pc); background: var(--brand-50); color: var(--brand); display: grid; place-items: center; font-size: 20px; flex: none; }
    .cms-miss-grid { display: flex; flex-wrap: wrap; gap: 8px; }
    .cms-miss-item { display: inline-flex; align-items: center; gap: 8px; padding: 6px 10px; border: 1px solid #F7D6B8; background: var(--accent-50); border-radius: var(--r-pc); font-size: 12px; color: var(--fg); }
    .cms-miss-item b { color: var(--accent-600); font-family: var(--font-num); }
    .cms-qa-test { display: flex; gap: 8px; align-items: center; flex-wrap: wrap; padding: 12px 16px; border-bottom: 1px solid var(--line-2); background: var(--surface-2); }
    .cms-qa-res { padding: 10px 14px; border-bottom: 1px solid var(--line-2); background: var(--brand-50); font-size: 13px; color: var(--fg); line-height: 1.7; }
    .cms-flow-grid { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 10px; }
    .cms-flow-node { padding: 10px 12px; border: 1px solid var(--line-2); border-radius: var(--r-pc); background: var(--surface-2); font-size: 12px; }
    .cms-flow-node .t { font-weight: 600; color: var(--fg); font-size: 13px; display: flex; align-items: center; justify-content: space-between; margin-bottom: 4px; }
    .cms-flow-node .s { color: var(--fg-3); }
    .cms-kw-list { display: flex; flex-wrap: wrap; gap: 4px; }
  `);

  // ---------- 基础工具与状态字典 ----------
  let tick = 0;
  const actorName = () => (PC.persona && PC.persona().user) || DATA.PERSONS.officer.name;
  const actorRole = () => (PC.persona && PC.persona().role) || "党政办公室 · 宣传";
  const nowStr = () => {
    const d = new Date(TODAY.getTime() + (tick++) * 60000);
    return fmtDate(d, true);
  };
  const nowShort = () => nowStr().slice(5);
  const todayStr = () => fmtDate(TODAY);

  const CATS = ["新闻动态", "通知公告", "系部动态"];
  const CHANNELS = ["门户官网", "微信小程序", "PC工作台"];
  const SOURCES = [...OFFICES, ...DEPTS.map(d => d.name)];
  const DEPT_NAMES = DEPTS.map(d => d.name);

  const ST_TAG = {
    "已发布": "ok",
    "待一审(部门)": "warn",
    "待二审(党政办)": "brand",
    "待三审(校领导)": "accent",
    "已退回": "danger",
    "已撤稿": ""
  };
  const CAT_TAG = {
    "新闻动态": "brand",
    "通知公告": "accent",
    "系部动态": "ok"
  };

  // ---------- 种子数据补齐（同源同步 DOMAIN.NOTICES，补充各系部样稿） ----------
  (function seedPortalData() {
    if (P._cmsSeeded) return;
    P._cmsSeeded = true;
    const noticeBodies = {
      N01: "根据国务院办公厅及市教育局关于 2026 年元旦放假安排，现将我校放假时间及离校安全教育要求通知如下：各班主任须于放假前组织安全主题班会，落实防溺水、交通与消防安全提醒，并通过小程序电子假条做好留校学生登记。",
      N02: "第 15 周全校 133 间实训室预约通道已开启。请各任课教师及实训指导教师通过智慧校园 PC 端或小程序完成排期申请，首次进入高危实训室的学生须先通过在线安全准入考核。",
      N03: "2026 年秋季学期全校心理健康普测将于本周分专业部陆续开展，采用匿名量表方式在小程序端作答。测评结果实行分级保密管理，仅授权心理中心专职教师查阅。",
      N04: "为及时消除校园教学区、实训区与宿舍区安全隐患，总务科联合学生科开展“安全隐患随手拍”专项行动。全校师生发现设施损坏或安全隐患，均可在小程序拍照定位直报总务科调度整改。",
      N05: "经各专业部专业对口初审及招生与就业指导科资质复核，现公示 2027 届顶岗实习双选会首批入库合作企业名单。学生可在小程序岗位大厅查看岗位详情并一键投递 1+X 电子简历。"
    };
    const noticeAuthors = { "学生科": "周*敏", "实训中心": "王*强", "心理健康教育中心": "何*芳", "总务科": "张*华", "招生与就业指导科": "谢*军" };
    DOMAIN.NOTICES.forEach((n, idx) => {
      if (P.articles.some(a => a.noticeId === n.id || a.title === n.title)) return;
      const d = n.time.slice(0, 10);
      P.articles.push({
        id: "ART" + String(10 + idx),
        noticeId: n.id,
        cat: "通知公告",
        title: n.title,
        sum: (noticeBodies[n.id] || n.title).slice(0, 56) + "……",
        body: noticeBodies[n.id] || n.title,
        from: n.from,
        author: noticeAuthors[n.from] || "刘*明",
        date: d,
        status: "已发布",
        top: !!n.top,
        channels: ["门户官网", "微信小程序", "PC工作台"],
        logs: [
          `${d.slice(5)} 08:30 投稿 · ${n.from}`,
          `${d.slice(5)} 09:00 一审通过 · 科室负责人`,
          `${d.slice(5)} 09:20 二审通过 · 党政办宣传干事`,
          `${n.time.slice(5)} 三审签发上线 · 分管校领导`
        ]
      });
    });
    const extras = [
      {
        id: "ART15", cat: "系部动态", title: "电子信息专业部开展无人机操控与低空应用校企公开课",
        sum: "邀请河源高新区无人机研发工程师进课堂，演示多旋翼装调与航线巡检任务。",
        body: "11 月 25 日，电子信息专业部在实训楼 T305 无人机装调实训室举办校企公开课。企业工程师结合行业真实巡检案例，指导学生完成飞控参数整定与安全起降实操，进一步强化“岗课赛证”融通。",
        from: "电子信息专业部", author: "林*辉", date: "2026-11-25", status: "已发布", top: false,
        channels: ["门户官网", "微信小程序"],
        logs: ["11-25 10:15 投稿 · 电子信息专业部", "11-25 14:30 三审签发上线 · 分管校领导"]
      },
      {
        id: "ART16", cat: "系部动态", title: "艺术教育专业部举行幼儿保育与康养服务专业作品展",
        sum: "集中展示 2025 级学生手工教具、环境创设与智慧养老照护实训成果。",
        body: "展览在明德楼大厅举行，共展出幼儿玩教具设计、建筑装饰模型及服装工艺作品 120 余件，吸引了多家合作幼儿园与康养机构负责人到场观摩交流。",
        from: "艺术教育专业部", author: "黄*丽", date: "2026-11-22", status: "已发布", top: false,
        channels: ["门户官网"],
        logs: ["11-22 11:00 投稿 · 艺术教育专业部", "11-22 16:40 三审签发上线 · 分管校领导"]
      },
      {
        id: "ART17", cat: "系部动态", title: "智能制造专业部数控车削周赛成绩通报（初稿）",
        sum: "拟通报 2025 级数控技术应用专业校内技能周赛获奖名单。",
        body: "本周智能制造专业部在 E101 数控车削实训室组织阶段技能考核，42 名参赛学生顺利完成零件加工与精度检测。",
        from: "智能制造专业部", author: "陈*国", date: "2026-12-02", status: "已退回", top: false,
        rejectReason: "获奖学生名单请做姓名脱敏或仅保留班级与名次，并补充指导教师核对签字。",
        channels: ["门户官网"],
        logs: [
          "12-02 15:10 投稿 · 智能制造专业部",
          "12-02 16:20 一审通过 · 智能制造专业部主任",
          "12-02 17:05 二审退回 · 党政办宣传干事：获奖学生名单请做姓名脱敏或仅保留班级与名次，并补充指导教师核对签字。"
        ]
      }
    ];
    extras.forEach(a => {
      if (!P.articles.some(x => x.id === a.id)) P.articles.push(a);
    });
  })();

  // 高频未命中词（待补充至 AI 知识库）
  const MISSED_QUERIES = [
    { id: "MQ01", term: "新生军训时间与着装要求", count: 42, keywords: "军训,新生军训,着装,迷彩服", draft: "新生入学教育及军训一般安排在开学第一周进行，时长 5–7 天，军训服装由学校统一规范配发；如因身体原因无法参训，可凭二级甲等以上医院证明向学生科申请见习。" },
    { id: "MQ02", term: "校车接送与公交路线", count: 36, keywords: "校车,公交,交通,怎么去,坐车,路线", draft: "学校位于河源市源城区，市内多条公交线路直达校南门站；周末及节假日各县区学生可在小程序查看正规客运专线班次与发车时间。" },
    { id: "MQ03", term: "入学后能否申请转专业", count: 29, keywords: "转专业,换专业,调专业", draft: "全日制中职新生在第一学期期中可按《学籍管理规定》向教务科提交转专业申请，经转出、转入专业部考核同意且目标专业有学位余额后办理；3+4 中本贯通与三二分段原则上不得跨类别转专业。" },
    { id: "MQ04", term: "高职高考（3+证书）升学率", count: 24, keywords: "高职高考,3+证书,升学率,考大学,大专", draft: "学校高度重视学生多元发展，全日制中职毕业生可参加广东省春季高考（“3+专业技能课程证书”考试）升读全日制本专科院校，学校设立高职高考辅导班并配备骨干师资。" },
    { id: "MQ05", term: "食堂就餐与一卡通充值", count: 19, keywords: "食堂,吃饭,一卡通,饭卡,充值", draft: "校内设有学生食堂，菜品明码标价、营养均衡；学生可通过“河源理工智慧校园”小程序在线为一卡通充值、挂失及查询消费明细。" }
  ];

  // ---------- 敏感词与规范表述扫描引擎 ----------
  const SENSITIVE_RULES = [
    { word: "包就业", level: "danger", advice: "涉及招生违规承诺，建议改为“推荐对口实习就业”" },
    { word: "100%录取", level: "danger", advice: "涉及绝对化招生宣传，建议改为“按中考成绩择优录取”" },
    { word: "保过", level: "danger", advice: "涉及违规培训承诺，建议改为“规范化考前辅导”" },
    { word: "国家级第一", level: "warn", advice: "涉及极限用语，建议核对官方批文并客观表述" },
    { word: "全校最差", level: "warn", advice: "涉及不当贬损表述，建议改为客观情况说明" },
    { word: "绝对第一", level: "warn", advice: "涉及绝对化表述，建议改为客观事实说明" },
    { word: "彻底取代", level: "warn", advice: "建议改为“平稳升级迁移”" },
    { word: "内部机密", level: "danger", advice: "公开门户稿件禁止含内部涉密内容，请删改" },
    { word: "身份证号", level: "danger", advice: "公开发布稿件须严格隐去个人身份证号等敏感隐私信息" }
  ];
  function scanSensitive(text) {
    const clean = String(text || "");
    const hits = [];
    SENSITIVE_RULES.forEach(r => {
      if (clean.includes(r.word)) hits.push(r);
    });
    // 简单检测疑似 18 位身份证号或 11 位完整手机号
    if (/\b\d{17}[\dXx]\b/.test(clean)) hits.push({ word: "疑似完整身份证号", level: "danger", advice: "门户公开发布前请进行隐私脱敏" });
    if (/\b1[3-9]\d{9}\b/.test(clean)) hits.push({ word: "疑似未脱敏个人手机号", level: "warn", advice: "建议改为办公座机或脱敏显示（如 138****6215）" });
    return { pass: hits.length === 0, hasDanger: hits.some(h => h.level === "danger"), hits, charCount: clean.replace(/\s+/g, "").length };
  }

  // ---------- 跨页实时刷新注册 ----------
  const liveHooks = {};
  function registerHook(key, el, fn) {
    liveHooks[key] = () => { if (el.isConnected) fn(); };
  }
  function emitCms(type, payload) {
    STORE.emit("cms:update", { type, ...payload });
  }
  STORE.on("cms:update", () => {
    Object.values(liveHooks).forEach(fn => { try { fn(); } catch (e) { console.error(e); } });
  });

  // ---------- 共享业务动作：与 DOMAIN.NOTICES 联动 ----------
  function syncNoticeOnPublish(art) {
    const needSync = art.cat === "通知公告" || (art.channels || []).includes("微信小程序") || (art.channels || []).includes("PC工作台");
    if (!needSync) return false;
    const exists = DOMAIN.NOTICES.find(n => (art.noticeId && n.id === art.noticeId) || n.title === art.title);
    if (exists) {
      exists.title = art.title;
      exists.from = art.from;
      exists.top = !!art.top;
      return true;
    }
    const nid = STORE.seq("N");
    art.noticeId = nid;
    DOMAIN.NOTICES.unshift({
      id: nid,
      title: art.title,
      from: art.from,
      time: nowStr(),
      top: !!art.top
    });
    return true;
  }
  function removeNoticeOnWithdraw(art) {
    const idx = DOMAIN.NOTICES.findIndex(n => (art.noticeId && n.id === art.noticeId) || n.title === art.title);
    if (idx >= 0) DOMAIN.NOTICES.splice(idx, 1);
  }

  // 数据视角过滤：专业部视角按投稿专业部过滤，全校视角全部可见
  function filterArticlesByScope(list) {
    if (PC.scope.level === "dept") return PC.scopeFilter(list, "from");
    if (PC.scope.level === "class") {
      const clsObj = CLASSES.find(c => c.name === PC.scope.cls);
      const dept = clsObj ? clsObj.dept : "";
      return dept ? list.filter(a => a.from === dept) : [];
    }
    return list;
  }

  // 解析单条流转日志文本为 { time, text, tone }
  function parseLogs(logs) {
    return (logs || []).map(l => {
      const m = String(l).match(/^(\d{2}-\d{2}\s+\d{2}:\d{2})\s+(.*)$/);
      const time = m ? "2026-" + m[1] : "";
      const text = m ? m[2] : String(l);
      const tone = text.includes("签发上线") ? "ok" : text.includes("退回") || text.includes("撤稿") ? "danger" : text.includes("通过") ? "ok" : "";
      return { time, text: esc(text), tone };
    });
  }

  // 渲染文章预览弹窗
  function openArticlePreview(art) {
    modal({
      title: `门户文章预览 · ${art.id}`,
      width: 720,
      body: `
        <div class="cms-art-box">
          <div class="row wrap" style="gap:6px;margin-bottom:10px;">
            ${tag(art.cat, CAT_TAG[art.cat] || "brand")}
            ${tag(art.status, ST_TAG[art.status] || "")}
            ${art.top ? tag("置顶", "accent") : ""}
            ${(art.channels || []).map(c => tag(c)).join("")}
          </div>
          <h3>${esc(art.title)}</h3>
          <div class="cms-art-meta">
            <span>${icon("building-2-line")} 来源：${esc(art.from)}</span>
            <span>${icon("user-line")} 投稿人：${esc(art.author || "—")}</span>
            <span>${icon("calendar-line")} 日期：${esc(art.date)}</span>
          </div>
          ${art.sum ? `<div class="cms-art-sum"><b>导语：</b>${esc(art.sum)}</div>` : ""}
          <div class="cms-art-body">${esc(art.body || art.sum || "")}</div>
        </div>`,
      footer: [
        ...(art.status === "已发布" ? [{ text: "在官网查看", icon: "global-line", onClick: () => App.go("portal", art.cat === "通知公告" ? "notice" : "news") }] : []),
        { text: "关闭", type: "primary" }
      ]
    });
  }

  // 渲染新增 / 编辑稿件抽屉
  function openArticleDrawer(art, onSaved) {
    const isEdit = !!art;
    const defaultFrom = isEdit ? art.from : (PC.scope.level === "dept" && PC.scope.dept ? PC.scope.dept : "党政办公室");
    const initChannels = isEdit ? (art.channels || ["门户官网"]) : ["门户官网", "微信小程序"];
    const fields = [
      { key: "title", label: "稿件标题", required: true, full: true, placeholder: "请输入新闻、通知或系部动态标题（简明规范）" },
      { key: "cat", label: "发布栏目", type: "select", required: true, options: CATS },
      { key: "from", label: "投稿部门 / 专业部", type: "select", required: true, options: SOURCES },
      { key: "author", label: "投稿人", required: true, placeholder: "投稿教职工姓名" },
      { key: "top", label: "官网置顶", type: "radio", options: ["否", "是"] },
      { key: "sum", label: "导语 / 摘要", full: true, placeholder: "用于官网头条摘要展示；留空则自动截取正文前 60 字" },
      { key: "body", label: "正文内容", type: "textarea", required: true, full: true, placeholder: "请输入正文内容（提交前请执行敏感词预检）" }
    ];
    const initVals = isEdit
      ? { title: art.title, cat: art.cat, from: art.from, author: art.author || actorName(), top: art.top ? "是" : "否", sum: art.sum || "", body: art.body || "" }
      : { cat: "新闻动态", from: defaultFrom, author: actorName(), top: "否" };

    let lastScan = null;
    const submitText = isEdit
      ? (art.status === "已退回" || art.status === "已撤稿" ? "保存并重新提交一审" : "保存修改")
      : "提交进入一审";

    const d = drawer({
      title: isEdit ? `编辑稿件 · ${art.id}` : "新增门户投稿",
      width: 760,
      body(body) {
        body.innerHTML = `
          ${isEdit && art.status === "已退回" && art.rejectReason ? `<div class="cms-scan-bar danger" style="margin-bottom:14px;"><span>${icon("error-warning-line")} <b>退回修改原因：</b>${esc(art.rejectReason)}</span></div>` : ""}
          ${form(fields, initVals)}
          <div class="fi full mt12">
            <label style="font-size:13px;color:var(--fg-2);margin-bottom:6px;display:block;"><span style="color:var(--danger);margin-right:2px;">*</span>一稿多发渠道</label>
            <div class="cms-ch-group">
              ${CHANNELS.map(c => `<label class="chk"><input type="checkbox" name="cms_ch" value="${esc(c)}" ${initChannels.includes(c) ? "checked" : ""}>${icon(c === "门户官网" ? "global-line" : c === "微信小程序" ? "wechat-line" : "computer-line")} ${esc(c)}</label>`).join("")}
            </div>
            <div class="hint" style="font-size:12px;color:var(--fg-3);margin-top:4px;">勾选“微信小程序”或“PC工作台”后，三审签发上线时自动同步至多端公告栏。</div>
          </div>
          <div class="mt16">
            <div class="cms-scan-bar" data-scan-box>
              <span>${icon("file-shield-2-line")} 敏感词与规范用语预检（投稿合规前置校核）</span>
              <button type="button" class="btn sm" data-do-scan>${icon("shield-check-line")}自动敏感词检测</button>
            </div>
            <div data-scan-detail></div>
          </div>`;
        const ta = $("textarea[name='body']", body);
        if (ta) ta.style.minHeight = "130px";

        const runScan = () => {
          const title = ($("[name='title']", body)?.value || "").trim();
          const sum = ($("[name='sum']", body)?.value || "").trim();
          const txt = ($("[name='body']", body)?.value || "").trim();
          const res = scanSensitive(title + "\n" + sum + "\n" + txt);
          lastScan = res;
          const box = $("[data-scan-box]", body);
          const det = $("[data-scan-detail]", body);
          if (res.pass) {
            box.className = "cms-scan-bar ok";
            box.innerHTML = `<span>${icon("checkbox-circle-line")} <b>敏感词预检通过</b>：已检测 ${res.charCount} 字，未发现错敏词及不规范表述</span><button type="button" class="btn sm" data-do-scan>${icon("refresh-line")}重新检测</button>`;
            det.innerHTML = "";
          } else {
            box.className = "cms-scan-bar " + (res.hasDanger ? "danger" : "warn");
            box.innerHTML = `<span>${icon("error-warning-line")} <b>检测到 ${res.hits.length} 处风险提示</b>，请核对修改后再提交</span><button type="button" class="btn sm" data-do-scan>${icon("refresh-line")}重新检测</button>`;
            det.innerHTML = `<ul class="cms-scan-list">${res.hits.map(h => `<li>${tag(h.level === "danger" ? "禁发词" : "建议修改", h.level === "danger" ? "danger" : "warn")}<b>${esc(h.word)}</b><span class="grow">${esc(h.advice)}</span></li>`).join("")}</ul>`;
          }
          return res;
        };
        body._runScan = runScan;
        on(body, "click", "[data-do-scan]", () => {
          const r = runScan();
          toast(r.pass ? "敏感词自动检测通过" : `检测到 ${r.hits.length} 处待规范表述，请查看提示`, r.pass ? "ok" : "warn");
        });
      },
      footer: [
        { text: "取消" },
        {
          text: submitText,
          type: "primary",
          onClick(ctx) {
            const v = readForm(ctx.body, fields);
            if (!v) return false;
            const channels = $$('input[name="cms_ch"]:checked', ctx.body).map(c => c.value);
            if (!channels.length) { toast("请至少勾选一个发布渠道", "warn"); return false; }
            const scan = ctx.body._runScan ? ctx.body._runScan() : scanSensitive(v.title + v.sum + v.body);
            if (scan.hasDanger) { toast("存在涉敏或隐私风险词，请按提示修改后再提交", "danger"); return false; }

            const sum = v.sum || (v.body.length > 60 ? v.body.slice(0, 60) + "……" : v.body);
            if (isEdit) {
              art.title = v.title;
              art.cat = v.cat;
              art.from = v.from;
              art.author = v.author;
              art.top = v.top === "是";
              art.sum = sum;
              art.body = v.body;
              art.channels = channels;
              if (art.status === "已退回" || art.status === "已撤稿") {
                art.status = "待一审(部门)";
                art.date = todayStr();
                art.logs = (art.logs || []).concat(`${nowShort()} 修改重提 · ${v.from}（${v.author}），敏感词预检通过`);
                STORE.log(actorName(), "重新提交门户稿件", `${art.id} ${art.title}`);
                toast("已保存并重新提交进入部门一审", "ok");
              } else {
                art.logs = (art.logs || []).concat(`${nowShort()} 编辑更新 · ${actorName()}`);
                if (art.status === "已发布") {
                  if (art.cat === "通知公告" || channels.includes("微信小程序") || channels.includes("PC工作台")) syncNoticeOnPublish(art);
                  else removeNoticeOnWithdraw(art);
                }
                STORE.log(actorName(), "编辑门户稿件", `${art.id} ${art.title}`);
                toast(art.status === "已发布" ? "修改已保存并同步门户官网" : "稿件修改已保存", "ok");
              }
              emitCms("article:update", { article: art });
            } else {
              const id = "ART" + String(P.articles.length + 1).padStart(2, "0");
              const item = {
                id,
                cat: v.cat,
                title: v.title,
                sum,
                body: v.body,
                from: v.from,
                author: v.author,
                date: todayStr(),
                status: "待一审(部门)",
                top: v.top === "是",
                channels,
                logs: [`${nowShort()} 投稿 · ${v.from}（${v.author}），敏感词预检通过`]
              };
              P.articles.unshift(item);
              STORE.log(actorName(), "新增门户投稿", `${item.id} ${item.title}（${channels.join("/")}）`);
              emitCms("article:add", { article: item });
              toast("投稿成功，已提交至部门一审队列", "ok");
            }
            onSaved && onSaved();
          }
        }
      ]
    });
    return d;
  }

  // =========================================================
  // 1. 新闻与通知（cms/articles）
  // =========================================================
  PC.page("cms/articles", {
    render(el, ctx) {
      const scoped = () => filterArticlesByScope(P.articles);
      el.innerHTML = `
        ${PC.header({
          title: "新闻与通知",
          desc: `全校各职能科室与 5 大专业部统一投稿入口，经三审三校后一稿多发至官网、小程序及 PC 工作台 · 当前视角：${ctx.scope.label}`,
          actions: `
            <button class="btn" data-go-portal>${icon("global-line")}预览门户官网</button>
            <button class="btn" data-go-review>${icon("shield-check-line")}三审三校台</button>
            <button class="btn primary" data-add-art>${icon("add-line")}新增投稿</button>`
        })}
        <div data-kpi></div>
        <div class="card" data-tbl></div>`;

      const renderKpi = () => {
        const list = scoped();
        const pub = list.filter(a => a.status === "已发布");
        const pend = list.filter(a => a.status.startsWith("待"));
        const deptsCount = new Set(list.map(a => a.from)).size;
        const multiCount = pub.filter(a => (a.channels || []).length > 1).length;
        $("[data-kpi]", el).innerHTML = kpis([
          { label: "已发布稿件", value: pub.length, unit: "篇", icon: "checkbox-circle-line", foot: `新闻 ${pub.filter(a => a.cat === "新闻动态").length} · 通知 ${pub.filter(a => a.cat === "通知公告").length} · 系部 ${pub.filter(a => a.cat === "系部动态").length}` },
          { label: "待审稿件", value: pend.length, unit: "篇", icon: "timer-line", tone: pend.length ? "warn" : "", foot: `一审 ${pend.filter(a => a.status === "待一审(部门)").length} · 二审 ${pend.filter(a => a.status === "待二审(党政办)").length} · 三审 ${pend.filter(a => a.status === "待三审(校领导)").length}` },
          { label: "本月投稿部门", value: deptsCount, unit: "个", icon: "community-line", foot: "覆盖职能科室与 5 大专业部" },
          { label: "一稿多发触达", value: multiCount, unit: "篇", icon: "share-forward-line", foot: "同步官网 · 小程序 · PC 工作台" }
        ], 4);
      };

      const tblApi = table($("[data-tbl]", el), {
        rowKey: "id",
        selectable: true,
        pageSize: 10,
        dataFn: scoped,
        filters: [
          { key: "q", placeholder: "搜索标题 / 摘要 / 投稿人", match: (r, v) => (r.title + (r.sum || "") + (r.author || "") + r.from).includes(v), width: 210 },
          { key: "cat", label: "栏目", type: "select", options: CATS, width: 120 },
          { key: "status", label: "状态", type: "select", options: ["已发布", "待一审(部门)", "待二审(党政办)", "待三审(校领导)", "已退回", "已撤稿"], width: 140 },
          { key: "from", label: "投稿部门", type: "select", options: SOURCES, width: 155 }
        ],
        batchActions: [
          {
            text: "批量撤稿下线",
            icon: "arrow-go-back-line",
            onClick: (rows, api) => {
              const pubRows = rows.filter(r => r.status === "已发布");
              if (!pubRows.length) return toast("所选稿件中没有已发布文章", "warn");
              confirm(`确定将选中的 <b>${pubRows.length}</b> 篇已发布稿件撤稿下线吗？下线后将实时从官网门户撤除。`, () => {
                pubRows.forEach(r => {
                  r.status = "已撤稿";
                  r.logs = (r.logs || []).concat(`${nowShort()} 批量撤稿下线 · ${actorName()}`);
                  removeNoticeOnWithdraw(r);
                });
                STORE.log(actorName(), "批量撤稿下线", `${pubRows.length} 篇稿件`);
                emitCms("article:withdraw", { count: pubRows.length });
                toast(`已撤稿下线 ${pubRows.length} 篇稿件，官网已实时同步`, "ok");
                api.clearSelection();
              }, { danger: true, okText: "确认撤稿" });
            }
          }
        ],
        columns: [
          {
            title: "标题",
            render: r => `<div style="max-width:320px;">
              <div class="ellipsis" title="${esc(r.title)}">${r.top ? tag("置顶", "accent") + " " : ""}<b>${esc(r.title)}</b></div>
              <div class="ellipsis muted" style="font-size:12px;margin-top:2px;">${esc(r.sum || "")}</div>
            </div>`
          },
          { title: "栏目", width: 92, render: r => tag(r.cat, CAT_TAG[r.cat] || "brand") },
          { title: "投稿部门 / 投稿人", width: 155, render: r => `<div>${esc(r.from)}</div><div class="muted" style="font-size:12px;">${esc(r.author || "—")}</div>` },
          {
            title: "分发渠道",
            width: 192,
            render: r => `<div class="row" style="gap:4px;">${(r.channels || ["门户官网"]).map(c => tag(c === "门户官网" ? "官网" : c === "微信小程序" ? "小程序" : "工作台", c === "门户官网" ? "brand" : "")).join("")}</div>`
          },
          { title: "状态", width: 120, render: r => tag(r.status, ST_TAG[r.status] || "") },
          { title: "日期", width: 98, render: r => `<span class="num muted">${esc(r.date)}</span>` },
          {
            title: "操作",
            cls: "c-ops",
            render: r => ops([
              { op: "preview", text: "预览" },
              { op: "edit", text: "编辑" },
              r.status === "已发布" && { op: "withdraw", text: "撤稿下线", danger: true },
              r.status.startsWith("待") && { op: "review", text: "去审核" },
              (r.status === "已撤稿" || r.status === "已退回") && { op: "resubmit", text: "重提一审" }
            ])
          }
        ],
        onRowClick: r => openArticlePreview(r),
        onOp(op, r) {
          if (op === "preview") return openArticlePreview(r);
          if (op === "edit") return openArticleDrawer(r, () => { tblApi.reload(); renderKpi(); });
          if (op === "review") return PC.go("cms/review", { id: r.id });
          if (op === "withdraw") {
            return confirm(`确定将《<b>${esc(r.title)}</b>》撤稿下线吗？<br><span class="muted" style="font-size:12px;">撤稿后该文章将立即从门户官网与多端公告栏下架，并保留审计记录。</span>`, () => {
              r.status = "已撤稿";
              r.logs = (r.logs || []).concat(`${nowShort()} 撤稿下线 · ${actorName()}`);
              removeNoticeOnWithdraw(r);
              STORE.log(actorName(), "撤稿下线", `${r.id} ${r.title}`);
              emitCms("article:withdraw", { article: r });
              toast("已撤稿下线，门户官网已实时移除该稿件", "ok");
            }, { danger: true, okText: "确认撤稿" });
          }
          if (op === "resubmit") {
            r.status = "待一审(部门)";
            r.date = todayStr();
            r.logs = (r.logs || []).concat(`${nowShort()} 重新提交一审 · ${actorName()}`);
            STORE.log(actorName(), "重提门户稿件", `${r.id} ${r.title}`);
            emitCms("article:resubmit", { article: r });
            toast("已重新提交至部门一审队列", "ok");
          }
        }
      });

      renderKpi();
      registerHook("cms/articles", el, () => { tblApi.reload(); renderKpi(); });
      on(el, "click", "[data-go-portal]", () => App.go("portal"));
      on(el, "click", "[data-go-review]", () => PC.go("cms/review"));
      on(el, "click", "[data-add-art]", () => openArticleDrawer(null, () => { tblApi.reload(); renderKpi(); }));
    }
  });

  // =========================================================
  // 2. 三审三校（cms/review）
  // =========================================================
  function reviewStepsOf(art) {
    const st = art.status;
    if (st === "待一审(部门)") {
      return [
        { label: "投稿与敏感词预检", meta: "预检通过", state: "done" },
        { label: "一审 · 部门负责人", meta: "待审核", state: "cur" },
        { label: "二审 · 党政办宣传", meta: "待流转" },
        { label: "三审 · 分管校领导", meta: "签发上线" }
      ];
    }
    if (st === "待二审(党政办)") {
      return [
        { label: "投稿与敏感词预检", meta: "预检通过", state: "done" },
        { label: "一审 · 部门负责人", meta: "已通过", state: "done" },
        { label: "二审 · 党政办宣传", meta: "待审核", state: "cur" },
        { label: "三审 · 分管校领导", meta: "签发上线" }
      ];
    }
    if (st === "待三审(校领导)") {
      return [
        { label: "投稿与敏感词预检", meta: "预检通过", state: "done" },
        { label: "一审 · 部门负责人", meta: "已通过", state: "done" },
        { label: "二审 · 党政办宣传", meta: "已通过", state: "done" },
        { label: "三审 · 分管校领导", meta: "待终审签发", state: "cur" }
      ];
    }
    if (st === "已发布") {
      return [
        { label: "投稿与敏感词预检", meta: "通过", state: "done" },
        { label: "一审 · 部门负责人", meta: "通过", state: "done" },
        { label: "二审 · 党政办宣传", meta: "通过", state: "done" },
        { label: "三审 · 分管校领导", meta: "已签发上线", state: "done" }
      ];
    }
    return [
      { label: "投稿与敏感词预检", meta: "已提交", state: "done" },
      { label: "三审流转", meta: st, state: "err" },
      { label: "修改重提", meta: "待投稿人修订" },
      { label: "签发上线", meta: "未上线" }
    ];
  }

  function openReviewDrawer(art, onDone) {
    const isPending = art.status.startsWith("待");
    const isFinal = art.status === "待三审(校领导)";
    const passLabel = art.status === "待一审(部门)"
      ? "一审通过 · 提交党政办二审"
      : art.status === "待二审(党政办)"
        ? "二审通过 · 提交校领导三审"
        : "三审终审签发上线";

    const scan = scanSensitive(art.title + "\n" + (art.sum || "") + "\n" + (art.body || ""));
    const checks = [
      ["政治与政策表述校核", "未发现不规范政治表述"],
      ["错别字与敏感词扫描", scan.pass ? `扫描 ${scan.charCount} 字，全部通过` : `发现 ${scan.hits.length} 处提示`],
      ["招生与宣传用语合规", "未发现极限承诺与违规表述"],
      ["师生隐私信息脱敏", "未发现完整身份证号或敏感隐私泄露"]
    ];

    const footer = isPending
      ? [
          { text: "关闭" },
          {
            text: "退回修改",
            type: "danger",
            onClick(ctx) {
              const reasonEl = $("[name='opinion']", ctx.body);
              const reason = (reasonEl ? reasonEl.value : "").trim();
              const errEl = $("[data-op-err]", ctx.body);
              if (!reason) {
                if (errEl) errEl.textContent = "退回修改必须填写退回原因";
                if (reasonEl) reasonEl.focus();
                return false;
              }
              const stage = art.status.replace("待", "");
              art.status = "已退回";
              art.rejectReason = reason;
              art.logs = (art.logs || []).concat(`${nowShort()} ${stage}退回 · ${actorName()}：${reason}`);
              STORE.log(actorName(), `门户稿件${stage}退回`, `${art.id} ${art.title}`);
              emitCms("article:reject", { article: art });
              toast("已退回投稿部门修改", "warn");
              onDone && onDone();
            }
          },
          {
            text: passLabel,
            type: "primary",
            onClick(ctx) {
              const opinion = ($("[name='opinion']", ctx.body)?.value || "").trim();
              const note = opinion ? `（意见：${opinion}）` : "";
              if (art.status === "待一审(部门)") {
                art.status = "待二审(党政办)";
                art.logs = (art.logs || []).concat(`${nowShort()} 一审通过 · ${actorName()}${note}`);
                STORE.log(actorName(), "门户稿件一审通过", `${art.id} ${art.title}`);
                emitCms("article:review1", { article: art });
                toast("一审通过，已流转至党政办二审", "ok");
              } else if (art.status === "待二审(党政办)") {
                art.status = "待三审(校领导)";
                art.logs = (art.logs || []).concat(`${nowShort()} 二审通过 · ${actorName()}${note}`);
                STORE.log(actorName(), "门户稿件二审通过", `${art.id} ${art.title}`);
                emitCms("article:review2", { article: art });
                toast("二审通过，已呈报分管校领导三审签发", "ok");
              } else if (isFinal) {
                art.status = "已发布";
                art.date = todayStr();
                art.logs = (art.logs || []).concat(`${nowShort()} 三审签发上线 · ${actorName()}${note}`);
                const synced = syncNoticeOnPublish(art);
                STORE.log(actorName(), "门户稿件三审签发上线", `${art.id} ${art.title}（${(art.channels || []).join("/")}）`);
                emitCms("article:publish", { article: art, syncedNotice: synced });
                toast(synced ? "三审签发上线成功！官网及小程序/PC 通知栏已同步" : "三审签发上线成功！官网门户已实时更新", "ok");
              }
              onDone && onDone();
            }
          }
        ]
      : [
          ...(art.status === "已发布" ? [{ text: "去官网查看", icon: "global-line", onClick: () => App.go("portal", art.cat === "通知公告" ? "notice" : "news") }] : []),
          { text: "关闭", type: "primary" }
        ];

    drawer({
      title: `三审三校审核 · ${art.id}`,
      width: 760,
      body: `
        <div class="row wrap" style="gap:8px;margin-bottom:14px;">
          ${tag(art.cat, CAT_TAG[art.cat] || "brand")}
          ${tag(art.status, ST_TAG[art.status] || "")}
          ${art.top ? tag("置顶", "accent") : ""}
          ${(art.channels || []).map(c => tag(c)).join("")}
        </div>
        ${steps(reviewStepsOf(art))}
        <div class="mt16">${desc([
          ["稿件编号", `<span class="num">${esc(art.id)}</span>`],
          ["投稿部门", esc(art.from)],
          ["投稿人", esc(art.author || "—")],
          ["投稿日期", `<span class="num">${esc(art.date)}</span>`],
          ["发布渠道", (art.channels || ["门户官网"]).map(c => tag(c, c === "门户官网" ? "brand" : "")).join(" "), true]
        ])}</div>

        <div class="card mt12">
          <div class="card-hd"><h3>稿件全文</h3><span class="muted" style="font-size:12px;">共 ${scan.charCount} 字</span></div>
          <div class="card-bd">
            <h4 style="margin:0 0 8px;font-size:16px;color:var(--brand-deep);">${esc(art.title)}</h4>
            ${art.sum ? `<div class="cms-art-sum"><b>摘要：</b>${esc(art.sum)}</div>` : ""}
            <div class="cms-art-body">${esc(art.body || art.sum || "")}</div>
          </div>
        </div>

        <div class="card mt12">
          <div class="card-hd"><h3>敏感词与合规自动扫描</h3>${tag(scan.pass ? "全部通过" : `风险 ${scan.hits.length} 项`, scan.pass ? "ok" : "warn")}</div>
          <div class="card-bd">
            <div class="grid g2" style="gap:8px;">
              ${checks.map(([k, v]) => `<div class="row between" style="padding:7px 10px;border:1px solid var(--line-2);border-radius:var(--r-pc);font-size:12px;"><span>${icon("shield-check-line")} ${esc(k)}</span><span style="color:var(--ok);font-weight:500;">${esc(v)}</span></div>`).join("")}
            </div>
          </div>
        </div>

        <div class="card mt12">
          <div class="card-hd"><h3>历史流转记录</h3></div>
          <div class="card-bd">${timeline(parseLogs(art.logs))}</div>
        </div>

        ${isPending ? `<div class="card mt12">
          <div class="card-hd"><h3>审核意见</h3><span class="muted" style="font-size:12px;">审核人：${esc(actorName())}（${esc(actorRole())}）</span></div>
          <div class="card-bd">
            <textarea class="textarea" name="opinion" placeholder="填写审核意见（通过时选填；退回修改时必填原因）"></textarea>
            <div data-op-err style="font-size:12px;color:var(--danger);margin-top:4px;"></div>
            ${isFinal ? `<div class="cms-sync-note mt8">${icon("information-line")} 终审签发后将立即发布至门户官网${art.cat === "通知公告" || (art.channels || []).includes("微信小程序") ? "，并自动同步至微信小程序及 PC 工作台通知公告栏" : ""}。</div>` : ""}
          </div>
        </div>` : ""}`,
      footer
    });
  }

  PC.page("cms/review", {
    render(el, ctx) {
      const scoped = () => filterArticlesByScope(P.articles);
      let mode = "pending"; // pending | all

      el.innerHTML = `
        ${PC.header({
          title: "三审三校",
          desc: "严格落实“部门初审 → 党政办复审 → 分管校领导终审”三级发布制度，终审签发后一稿多发实时上线",
          actions: `<button class="btn" data-go-portal>${icon("global-line")}预览门户官网</button><button class="btn" data-go-art>${icon("article-line")}返回稿件库</button>`
        })}
        <div class="card">
          <div class="card-hd"><h3>三审三校标准流程</h3><span class="muted" style="font-size:12px;">全程留痕 · 自动敏感词预检 · 同步审计日志</span></div>
          <div class="card-bd" data-flow></div>
        </div>
        <div data-kpi></div>
        <div class="card">
          <div class="tabs" data-mode-tabs>
            <button class="tab on" data-mode="pending">待审队列 <span class="badge" data-pend-badge>0</span></button>
            <button class="tab" data-mode="all">全部流转记录</button>
          </div>
          <div data-tbl></div>
        </div>`;

      const renderTop = () => {
        const list = scoped();
        const s1 = list.filter(a => a.status === "待一审(部门)").length;
        const s2 = list.filter(a => a.status === "待二审(党政办)").length;
        const s3 = list.filter(a => a.status === "待三审(校领导)").length;
        const pub = list.filter(a => a.status === "已发布").length;
        const pendTot = s1 + s2 + s3;
        $("[data-pend-badge]", el).textContent = pendTot;
        $("[data-flow]", el).innerHTML = `
          ${steps([
            { label: "投稿与敏感词预检", meta: "科室 / 专业部投稿", state: "done" },
            { label: "一审 · 部门负责人", meta: `待审 ${s1} 篇`, state: s1 ? "cur" : "done" },
            { label: "二审 · 党政办宣传", meta: `待审 ${s2} 篇`, state: s2 ? "cur" : "" },
            { label: "三审 · 分管校领导", meta: `待签发 ${s3} 篇`, state: s3 ? "cur" : "" }
          ])}`;
        $("[data-kpi]", el).innerHTML = kpis([
          { label: "待一审（部门）", value: s1, unit: "篇", icon: "draft-line", tone: s1 ? "warn" : "", foot: "科室 / 专业部负责人核实事实" },
          { label: "待二审（党政办）", value: s2, unit: "篇", icon: "file-shield-2-line", tone: s2 ? "warn" : "", foot: "宣传干事核对格式与表述" },
          { label: "待三审（校领导）", value: s3, unit: "篇", icon: "shield-check-line", tone: s3 ? "warn" : "", foot: "分管校领导终审签发上线" },
          { label: "累计签发上线", value: pub, unit: "篇", icon: "checkbox-circle-line", foot: "敏感词预检通过率 100%" }
        ], 4);
      };

      const dataSource = () => {
        const list = scoped();
        return mode === "pending" ? list.filter(a => a.status.startsWith("待")) : list;
      };

      const tblApi = table($("[data-tbl]", el), {
        rowKey: "id",
        pageSize: 10,
        dataFn: dataSource,
        filters: [
          { key: "q", placeholder: "搜索稿件标题 / 投稿部门", match: (r, v) => (r.title + r.from + (r.author || "")).includes(v), width: 200 },
          { key: "status", label: "当前节点", type: "select", options: ["待一审(部门)", "待二审(党政办)", "待三审(校领导)", "已发布", "已退回", "已撤稿"], width: 145 },
          { key: "cat", label: "栏目", type: "select", options: CATS, width: 120 }
        ],
        columns: [
          { title: "编号", width: 82, render: r => `<span class="num muted">${esc(r.id)}</span>` },
          { title: "稿件标题", render: r => `<div class="ellipsis" style="max-width:320px;" title="${esc(r.title)}">${r.top ? tag("置顶", "accent") + " " : ""}<b>${esc(r.title)}</b></div>` },
          { title: "栏目", width: 92, render: r => tag(r.cat, CAT_TAG[r.cat] || "brand") },
          { title: "投稿部门", width: 135, render: r => esc(r.from) },
          { title: "分发渠道", width: 192, render: r => `<div class="row" style="gap:4px;">${(r.channels || []).map(c => tag(c === "门户官网" ? "官网" : c === "微信小程序" ? "小程序" : "工作台", c === "门户官网" ? "brand" : "")).join("")}</div>` },
          { title: "当前审核节点", width: 125, render: r => tag(r.status, ST_TAG[r.status] || "") },
          { title: "敏感词扫描", width: 96, render: () => tag("全部通过", "ok") },
          { title: "投稿日期", width: 98, render: r => `<span class="num muted">${esc(r.date)}</span>` },
          {
            title: "操作",
            cls: "c-ops",
            render: r => ops([
              { op: "audit", text: r.status === "待三审(校领导)" ? "终审签发" : r.status.startsWith("待") ? "审核" : "查看记录" }
            ])
          }
        ],
        onRowClick: r => openReviewDrawer(r, () => { tblApi.reload(); renderTop(); }),
        onOp: (op, r) => openReviewDrawer(r, () => { tblApi.reload(); renderTop(); })
      });

      renderTop();
      registerHook("cms/review", el, () => { tblApi.reload(); renderTop(); });

      on(el, "click", "[data-mode]", (e, b) => {
        mode = b.dataset.mode;
        $$("[data-mode]", el).forEach(x => x.classList.toggle("on", x === b));
        tblApi.reload();
      });
      on(el, "click", "[data-go-portal]", () => App.go("portal"));
      on(el, "click", "[data-go-art]", () => PC.go("cms/articles"));

      // 支持从文章页直接带 id 打开审核抽屉
      if (ctx.params && ctx.params.id) {
        const target = P.articles.find(a => a.id === ctx.params.id);
        delete ctx.params.id;
        if (target) setTimeout(() => openReviewDrawer(target, () => { tblApi.reload(); renderTop(); }), 60);
      }
    }
  });

  // =========================================================
  // 3. 焦点图与栏目（cms/banners）
  // =========================================================
  const ART_NAMES = ["校园建筑", "智能实训", "产教融合"];
  const BTN_TARGETS = [
    { value: "admission", label: "招生就业" },
    { value: "news", label: "新闻动态" },
    { value: "notice", label: "通知公告" },
    { value: "majors", label: "专业设置" },
    { value: "guide", label: "办事指南" },
    { value: "vr", label: "VR 看校" },
    { value: "about", label: "学校概况" }
  ];
  const NAV_DESCS = {
    home: "官网首屏焦点图与快捷入口（固定启用）",
    about: "学校简介、办学规模与核心口径统计",
    news: "校园新闻与 5 大专业部动态",
    notice: "校级通知公告与多端同步通告",
    majors: "5 大专业部简介与 26 个专业培养层次",
    admission: "2027 招生通道、就业质量与招生小程序",
    guide: "9 大职能科室线上线下办事指南",
    open: "学校章程、年度质量报告与信息公开"
  };

  function miniHeroSvg(kind) {
    const k = Number(kind) || 0;
    const st = 'fill="none" stroke="rgba(255,255,255,.65)" stroke-width="2"';
    const f = 'fill="rgba(255,255,255,.15)" stroke="rgba(255,255,255,.45)" stroke-width="1.2"';
    if (k === 0) return `<svg viewBox="0 0 120 64"><rect x="14" y="26" width="24" height="30" ${f}/><rect x="44" y="14" width="32" height="42" ${f}/><rect x="82" y="30" width="24" height="26" ${f}/><path d="M44 14L60 6L76 14" ${st}/><rect x="59" y="2" width="8" height="4" fill="#E8710A"/></svg>`;
    if (k === 1) return `<svg viewBox="0 0 120 64"><rect x="20" y="46" width="26" height="10" ${f}/><path d="M33 46V34L52 20L70 28" ${st} stroke-width="4"/><circle cx="88" cy="28" r="14" ${f}/><path d="M74 50h30" stroke="#E8710A" stroke-width="2.5"/></svg>`;
    return `<svg viewBox="0 0 120 64"><path d="M12 56V32l16-10v10l16-10v34" ${f}/><rect x="52" y="16" width="8" height="40" ${f}/><rect x="68" y="26" width="38" height="30" ${f}/><path d="M60 22h14" stroke="#E8710A" stroke-width="2.5"/></svg>`;
  }

  function openSlideDrawer(slide, onSaved) {
    const isEdit = !!slide;
    const b0 = slide && slide.btns && slide.btns[0] ? slide.btns[0] : ["admission", "招生入口", "primary"];
    const b1 = slide && slide.btns && slide.btns[1] ? slide.btns[1] : ["", "", ""];
    const fields = [
      { key: "tag", label: "角标标签", required: true, placeholder: "例：招生 / 技能 / 就业 / 专题" },
      { key: "art", label: "视觉插画风格", type: "select", required: true, options: ART_NAMES.map((n, i) => ({ value: String(i), label: n })) },
      { key: "title", label: "焦点图主标题", required: true, full: true, placeholder: "展示在官网首屏醒目位置" },
      { key: "sub", label: "副标题说明", type: "textarea", required: true, full: true, placeholder: "简要介绍活动或栏目信息" },
      { key: "btn1Text", label: "主按钮文字", required: true, placeholder: "例：查看详情 / 招生入口" },
      { key: "btn1Target", label: "主按钮跳转", type: "select", required: true, options: BTN_TARGETS },
      { key: "btn2Text", label: "次按钮文字（选填）", placeholder: "留空则不显示第二个按钮" },
      { key: "btn2Target", label: "次按钮跳转", type: "select", placeholder: "不设置", options: BTN_TARGETS },
      { key: "enabled", label: "启用状态", type: "radio", options: ["启用", "停用"] }
    ];
    const init = isEdit
      ? { tag: slide.tag, art: String(slide.art ?? 0), title: slide.title, sub: slide.sub, btn1Text: b0[1] || "查看详情", btn1Target: b0[0] || "news", btn2Text: b1[1] || "", btn2Target: b1[0] || "", enabled: slide.enabled !== false ? "启用" : "停用" }
      : { tag: "专题", art: "0", btn1Text: "查看详情", btn1Target: "news", enabled: "启用" };

    drawer({
      title: isEdit ? `编辑焦点图 · ${slide.id}` : "新增首页焦点图",
      width: 560,
      body: form(fields, init),
      footer: [
        { text: "取消" },
        {
          text: "保存并同步官网",
          type: "primary",
          onClick(ctx) {
            const v = readForm(ctx.body, fields);
            if (!v) return false;
            const btns = [[v.btn1Target, v.btn1Text, "primary"]];
            if (v.btn2Text && v.btn2Target) btns.push([v.btn2Target, v.btn2Text, ""]);
            const en = v.enabled === "启用";
            if (isEdit) {
              if (!en && P.slides.filter(s => s.enabled !== false && s !== slide).length === 0) {
                toast("官网首屏至少需保留 1 张启用的焦点图", "warn");
                return false;
              }
              Object.assign(slide, { tag: v.tag, art: +v.art, title: v.title, sub: v.sub, btns, enabled: en });
              STORE.log(actorName(), "编辑官网焦点图", `${slide.id} ${slide.title}`);
            } else {
              const id = "BN" + String(P.slides.length + 1).padStart(2, "0");
              P.slides.push({ id, tag: v.tag, art: +v.art, title: v.title, sub: v.sub, btns, enabled: en, order: P.slides.length + 1 });
              STORE.log(actorName(), "新增官网焦点图", `${id} ${v.title}`);
            }
            emitCms("banner:update", {});
            toast("焦点图配置已保存，门户官网轮播已实时更新", "ok");
            onSaved && onSaved();
          }
        }
      ]
    });
  }

  PC.page("cms/banners", {
    render(el) {
      el.innerHTML = `
        ${PC.header({
          title: "焦点图与栏目",
          desc: "管理学校官网首屏轮播焦点图与顶部一级导航栏目，调整启停、文案及排序后官网实时生效",
          actions: `<button class="btn" data-go-portal>${icon("global-line")}预览门户官网</button>`
        })}
        <div class="card" data-tabs></div>`;

      let reloadSlides = null;
      let reloadNav = null;

      tabs($("[data-tabs]", el), [
        {
          key: "slides",
          label: "首页焦点图",
          badge: P.slides.filter(s => s.enabled !== false).length,
          render(box) {
            box.innerHTML = `<div data-s-tbl></div>`;
            const sortSlides = () => P.slides.slice().sort((a, b) => (a.order || 0) - (b.order || 0));
            const reindex = () => { P.slides.forEach((s, i) => (s.order = i + 1)); };

            const api = table($("[data-s-tbl]", box), {
              rowKey: "id",
              pager: false,
              dataFn: sortSlides,
              toolbarLeft: `<span class="muted" style="font-size:13px;">官网轮播按顺序展示已启用的焦点图（共 ${P.slides.length} 张，已启用 <b class="num" data-en-cnt>${P.slides.filter(s => s.enabled !== false).length}</b> 张）</span>`,
              toolbar: `<button class="btn primary sm" data-add-slide>${icon("add-line")}新增焦点图</button>`,
              columns: [
                { title: "顺序", width: 64, align: "center", render: r => `<span class="num">${r.order}</span>` },
                { title: "预览", width: 126, render: r => `<div class="cms-slide-thumb">${miniHeroSvg(r.art)}</div>` },
                {
                  title: "标题与副标题",
                  render: r => `<div>${tag(r.tag, "accent")} <b style="font-size:14px;">${esc(r.title)}</b></div>
                    <div class="muted" style="font-size:12px;margin-top:4px;line-height:1.5;">${esc(r.sub)}</div>`
                },
                { title: "插画风格", width: 96, render: r => esc(ART_NAMES[r.art || 0] || "校园建筑") },
                { title: "启用", width: 74, align: "center", render: r => `<button class="switch ${r.enabled !== false ? "on" : ""}" data-op="toggle" title="切换启用状态"></button>` },
                {
                  title: "排序",
                  width: 84,
                  align: "center",
                  render: r => {
                    const idx = P.slides.indexOf(r);
                    return `<div class="row" style="justify-content:center;gap:4px;">
                      <button class="icon-btn cms-mv" data-op="up" ${idx <= 0 ? "disabled" : ""} title="上移">${icon("arrow-up-line")}</button>
                      <button class="icon-btn cms-mv" data-op="down" ${idx >= P.slides.length - 1 ? "disabled" : ""} title="下移">${icon("arrow-down-line")}</button>
                    </div>`;
                  }
                },
                {
                  title: "操作",
                  cls: "c-ops",
                  render: () => ops([{ op: "edit", text: "编辑" }, { op: "del", text: "删除", danger: true }])
                }
              ],
              onOp(op, r) {
                const idx = P.slides.indexOf(r);
                if (op === "toggle") {
                  if (r.enabled !== false && P.slides.filter(s => s.enabled !== false).length <= 1) {
                    return toast("官网首屏至少需保留 1 张启用的焦点图", "warn");
                  }
                  r.enabled = r.enabled === false;
                  STORE.log(actorName(), r.enabled ? "启用官网焦点图" : "停用官网焦点图", `${r.id} ${r.title}`);
                  emitCms("banner:toggle", { slide: r });
                  toast(r.enabled ? "已启用焦点图，官网轮播已同步" : "已停用焦点图，官网轮播已移除", "ok");
                } else if (op === "up" && idx > 0) {
                  [P.slides[idx - 1], P.slides[idx]] = [P.slides[idx], P.slides[idx - 1]];
                  reindex();
                  STORE.log(actorName(), "调整焦点图排序", `${r.id} 上移至第 ${r.order} 位`);
                  emitCms("banner:sort", {});
                  toast("轮播顺序已更新并同步官网", "ok");
                } else if (op === "down" && idx >= 0 && idx < P.slides.length - 1) {
                  [P.slides[idx + 1], P.slides[idx]] = [P.slides[idx], P.slides[idx + 1]];
                  reindex();
                  STORE.log(actorName(), "调整焦点图排序", `${r.id} 下移至第 ${r.order} 位`);
                  emitCms("banner:sort", {});
                  toast("轮播顺序已更新并同步官网", "ok");
                } else if (op === "edit") {
                  openSlideDrawer(r, () => api.reload());
                } else if (op === "del") {
                  if (P.slides.length <= 1) return toast("至少保留 1 张焦点图", "warn");
                  confirm(`确定删除焦点图《<b>${esc(r.title)}</b>》吗？`, () => {
                    P.slides.splice(idx, 1);
                    if (!P.slides.some(s => s.enabled !== false)) P.slides[0].enabled = true;
                    reindex();
                    STORE.log(actorName(), "删除官网焦点图", `${r.id} ${r.title}`);
                    emitCms("banner:delete", {});
                    toast("焦点图已删除，官网已实时同步", "ok");
                  }, { danger: true, okText: "确认删除" });
                }
              }
            });
            reloadSlides = () => {
              api.reload();
              const cnt = $("[data-en-cnt]", box);
              if (cnt) cnt.textContent = P.slides.filter(s => s.enabled !== false).length;
            };
            on(box, "click", "[data-add-slide]", () => openSlideDrawer(null, () => reloadSlides()));
          }
        },
        {
          key: "nav",
          label: "导航栏目管理",
          badge: P.nav.filter(n => n.enabled !== false).length,
          render(box) {
            box.innerHTML = `<div data-n-tbl></div>`;
            const api = table($("[data-n-tbl]", box), {
              rowKey: "key",
              pager: false,
              dataFn: () => P.nav,
              toolbarLeft: `<span class="muted" style="font-size:13px;">停用栏目或修改名称后，门户官网顶部导航栏立即生效（首页固定启用）</span>`,
              toolbar: `<button class="btn sm" data-reset-nav>${icon("refresh-line")}恢复默认显示</button>`,
              columns: [
                { title: "顺序", width: 64, align: "center", render: r => `<span class="num">${P.nav.indexOf(r) + 1}</span>` },
                { title: "栏目名称", width: 150, render: r => `<b>${esc(r.label)}</b>` },
                { title: "锚点标识", width: 110, render: r => `<code style="font-size:12px;color:var(--fg-3);">${esc(r.key)}</code>` },
                { title: "对应官网板块", render: r => `<span class="muted">${esc(NAV_DESCS[r.key] || "官网栏目")}</span>` },
                {
                  title: "显示状态",
                  width: 90,
                  align: "center",
                  render: r => r.key === "home"
                    ? tag("固定启用", "brand")
                    : `<button class="switch ${r.enabled !== false ? "on" : ""}" data-op="toggle" title="切换官网显示"></button>`
                },
                {
                  title: "排序",
                  width: 84,
                  align: "center",
                  render: r => {
                    const idx = P.nav.indexOf(r);
                    return `<div class="row" style="justify-content:center;gap:4px;">
                      <button class="icon-btn cms-mv" data-op="up" ${idx <= 1 || r.key === "home" ? "disabled" : ""} title="上移">${icon("arrow-up-line")}</button>
                      <button class="icon-btn cms-mv" data-op="down" ${r.key === "home" || idx >= P.nav.length - 1 ? "disabled" : ""} title="下移">${icon("arrow-down-line")}</button>
                    </div>`;
                  }
                },
                { title: "操作", cls: "c-ops", render: () => ops([{ op: "rename", text: "改名称" }]) }
              ],
              onOp(op, r) {
                const idx = P.nav.indexOf(r);
                if (op === "toggle") {
                  r.enabled = r.enabled === false;
                  STORE.log(actorName(), r.enabled ? "启用官网导航栏目" : "停用官网导航栏目", r.label);
                  emitCms("nav:toggle", { nav: r });
                  toast(r.enabled ? `已在官网导航显示「${r.label}」` : `已在官网导航隐藏「${r.label}」`, "ok");
                } else if (op === "up" && idx > 1) {
                  [P.nav[idx - 1], P.nav[idx]] = [P.nav[idx], P.nav[idx - 1]];
                  STORE.log(actorName(), "调整官网导航顺序", r.label);
                  emitCms("nav:sort", {});
                  toast("导航栏目顺序已同步至官网", "ok");
                } else if (op === "down" && idx > 0 && idx < P.nav.length - 1) {
                  [P.nav[idx + 1], P.nav[idx]] = [P.nav[idx], P.nav[idx + 1]];
                  STORE.log(actorName(), "调整官网导航顺序", r.label);
                  emitCms("nav:sort", {});
                  toast("导航栏目顺序已同步至官网", "ok");
                } else if (op === "rename") {
                  const fields = [{ key: "label", label: "栏目显示名称", required: true, full: true, placeholder: "建议 2–6 个汉字" }];
                  modal({
                    title: `修改导航栏目名称 · ${r.key}`,
                    body: form(fields, { label: r.label }),
                    footer: [
                      { text: "取消" },
                      {
                        text: "保存并同步",
                        type: "primary",
                        onClick(ctx) {
                          const v = readForm(ctx.body, fields);
                          if (!v) return false;
                          const old = r.label;
                          r.label = v.label;
                          STORE.log(actorName(), "修改官网导航名称", `${old} → ${r.label}`);
                          emitCms("nav:rename", { nav: r });
                          toast(`栏目名称已改为「${r.label}」，官网已实时生效`, "ok");
                        }
                      }
                    ]
                  });
                }
              }
            });
            reloadNav = () => api.reload();
            on(box, "click", "[data-reset-nav]", () => {
              P.nav.forEach(n => (n.enabled = true));
              STORE.log(actorName(), "重置官网导航栏目", "全部启用");
              emitCms("nav:reset", {});
              toast("已恢复全部官网导航栏目显示", "ok");
            });
          }
        }
      ]);

      registerHook("cms/banners", el, () => {
        if (reloadSlides) reloadSlides();
        if (reloadNav) reloadNav();
        const b0 = $(".tabs .tab[data-k='slides'] .badge", el);
        const b1 = $(".tabs .tab[data-k='nav'] .badge", el);
        if (b0) b0.textContent = P.slides.filter(s => s.enabled !== false).length;
        if (b1) b1.textContent = P.nav.filter(n => n.enabled !== false).length;
      });
      on(el, "click", "[data-go-portal]", () => App.go("portal"));
    }
  });

  // =========================================================
  // 4. 专业部展示页（cms/depts）
  // =========================================================
  const LEVEL_TAG = { "全日制": "", "三二分段": "brand", "3+4中本贯通": "accent" };

  function openDeptIntroDrawer(dept, onSaved) {
    const info = P.deptIntros[dept.name] || (P.deptIntros[dept.name] = { alias: dept.short + "系", intro: "", highlight: "" });
    const fields = [
      { key: "deptName", label: "专业部标准名称", type: "readonly", full: true, value: `<b>${esc(dept.name)}</b> <span class="muted" style="margin-left:8px;">（组织主数据）</span>` },
      { key: "alias", label: "系部对外别名", required: true, full: true, placeholder: "例：智能制造系 / 交通旅游 / 汽修系" },
      { key: "highlight", label: "特色标签", required: true, full: true, placeholder: "多个标签可用 · 分隔，如：省高水平专业群 · 3+4 中本贯通" },
      { key: "intro", label: "专业部宣传简介", type: "textarea", required: true, full: true, placeholder: "展示在门户官网“专业设置”对应专业部卡片顶部" }
    ];
    const totalPlan = dept.items.reduce((s, i) => s + i.plan, 0);

    drawer({
      title: `维护专业部展示页 · ${dept.name}`,
      width: 960,
      body(body) {
        body.innerHTML = `
          <div class="cms-drawer-split">
            <div class="card">
              <div class="card-hd"><h3>门户宣传内容（可编辑）</h3>${tag("同步官网", "brand")}</div>
              <div class="card-bd">${form(fields, info)}</div>
            </div>
            <div class="card">
              <div class="card-hd"><h3>专业与招生计划（只读引用）</h3><span class="num muted" style="font-size:12px;">${dept.majors.length} 专业 · ${dept.items.length} 项目 · 计划 ${fmt(totalPlan)} 人</span></div>
              <div class="card-bd">
                <div class="cms-sync-note" style="margin-bottom:12px;">${icon("database-2-line")} 专业与计划同源引用教务/招生主库，无需重复录入</div>
                <table class="tbl">
                  <thead><tr><th>专业名称</th><th>培养层次</th><th style="text-align:right;">招生计划</th></tr></thead>
                  <tbody>${dept.items.map(it => `<tr><td>${esc(it.name)}</td><td>${tag(it.level === "3+4中本贯通" ? "3+4 中本贯通" : it.level, LEVEL_TAG[it.level] || "")}</td><td class="c-num">${fmt(it.plan)} 人</td></tr>`).join("")}</tbody>
                </table>
              </div>
            </div>
          </div>`;
        const ta = $("textarea[name='intro']", body);
        if (ta) ta.style.minHeight = "140px";
      },
      footer: [
        { text: "取消" },
        {
          text: "保存并同步官网",
          type: "primary",
          onClick(ctx) {
            const v = readForm(ctx.body, fields);
            if (!v) return false;
            info.alias = v.alias;
            info.highlight = v.highlight;
            info.intro = v.intro;
            STORE.log(actorName(), "更新专业部官网展示页", `${dept.name}（${info.alias}）`);
            emitCms("dept:update", { dept: dept.name });
            toast(`${dept.name}简介已保存，官网「专业设置」已实时同步`, "ok");
            onSaved && onSaved();
          }
        }
      ]
    });
  }

  PC.page("cms/depts", {
    render(el, ctx) {
      const visibleDepts = () => {
        if (PC.scope.level === "dept") return DEPTS.filter(d => d.name === PC.scope.dept);
        if (PC.scope.level === "class") {
          const c = CLASSES.find(x => x.name === PC.scope.cls);
          return c ? DEPTS.filter(d => d.name === c.dept) : DEPTS;
        }
        return DEPTS;
      };

      el.innerHTML = `
        ${PC.header({
          title: "专业部展示页",
          desc: "各专业部自主维护官网系部别名、特色标签与宣传简介；专业目录与招生计划直接引用教务/招生主库，确保口径一致",
          actions: `<button class="btn" data-go-plan>${icon("graduation-cap-line")}查看招生计划主库</button><button class="btn primary" data-go-portal>${icon("global-line")}预览官网专业设置</button>`
        })}
        <div data-kpi></div>
        <div class="cms-dept-list" data-list></div>`;

      const renderAll = () => {
        const list = visibleDepts();
        const totalMajors = list.reduce((s, d) => s + d.majors.length, 0);
        const totalItems = list.reduce((s, d) => s + d.items.length, 0);
        const totalPlan = list.reduce((s, d) => s + d.items.reduce((a, b) => a + b.plan, 0), 0);

        $("[data-kpi]", el).innerHTML = kpis([
          { label: "专业部数量", value: list.length, unit: "个", icon: "school-line", foot: ctx.scope.level === "school" ? `全校 ${SCHOOL.depts} 大专业部` : `当前视角：${ctx.scope.label}` },
          { label: "同源在招专业", value: totalMajors, unit: "个", icon: "book-open-line", foot: "只读引用教务主库" },
          { label: "招生项目数", value: totalItems, unit: "项", icon: "graduation-cap-line", foot: "含 3+4 中本贯通、三二分段" },
          { label: "年度计划招生", value: fmt(totalPlan), unit: "人", icon: "user-3-line", foot: "同源引用招生计划" }
        ], 4);

        $("[data-list]", el).innerHTML = list.map(d => {
          const info = P.deptIntros[d.name] || { alias: d.short + "系", intro: "", highlight: "" };
          const planSum = d.items.reduce((s, i) => s + i.plan, 0);
          return `
            <div class="cms-dept-card">
              <div class="cms-dept-left">
                <div class="row between">
                  <div class="row" style="gap:8px;">
                    <b style="font-size:16px;color:var(--brand-deep);">${esc(d.name)}</b>
                    ${tag(info.alias || d.short + "系", "brand")}
                  </div>
                  <button class="btn sm" data-edit-dept="${esc(d.name)}">${icon("edit-line")}编辑宣传简介</button>
                </div>
                <div class="row wrap" style="gap:6px;">
                  ${(info.highlight || "").split(/[·、,，]/).map(s => s.trim()).filter(Boolean).map(t => tag(t, "accent")).join("")}
                </div>
                <p class="cms-dept-intro">${esc(info.intro)}</p>
                <div class="muted" style="font-size:12px;margin-top:auto;">${icon("global-line")} 修改后即时更新官网「专业设置」对应专业部介绍</div>
              </div>
              <div class="cms-dept-right">
                <div class="row between">
                  <div class="cms-sync-note">${icon("links-line")} 专业与计划同源引用教务/招生主库，无需重复录入</div>
                  <span class="num muted" style="font-size:12px;white-space:nowrap;">${d.majors.length} 专业 / 计划 ${fmt(planSum)} 人</span>
                </div>
                <div class="cms-major-tags">
                  ${d.items.map(it => `<span class="cms-major-pill">
                    <span>${esc(it.name)}</span>
                    ${tag(it.level === "3+4中本贯通" ? "3+4" : it.level === "三二分段" ? "三二" : "全日制", LEVEL_TAG[it.level] || "")}
                    <small>${it.plan}人</small>
                  </span>`).join("")}
                </div>
              </div>
            </div>`;
        }).join("");
      };

      renderAll();
      registerHook("cms/depts", el, renderAll);
      on(el, "click", "[data-edit-dept]", (e, b) => {
        const dept = DEPTS.find(d => d.name === b.dataset.editDept);
        if (dept) openDeptIntroDrawer(dept, renderAll);
      });
      on(el, "click", "[data-go-plan]", () => PC.go("enroll/plan"));
      on(el, "click", "[data-go-portal]", () => App.go("portal", "majors"));
    }
  });

  // =========================================================
  // 5. 办事指南（cms/guides）
  // =========================================================
  function openGuideItemModal(guide, itemIdx, onSaved) {
    const isEdit = itemIdx != null && itemIdx >= 0;
    const row = isEdit ? guide.items[itemIdx] : ["", "小程序申请", "1 个工作日"];
    const fields = [
      { key: "title", label: "办事事项名称", required: true, full: true, placeholder: "例：成绩证明 / 在读证明" },
      { key: "way", label: "办理方式", required: true, placeholder: "例：小程序申请 / OA 线上办理 / 现场办理" },
      { key: "sla", label: "办结时限", required: true, placeholder: "例：即时 / 1 个工作日 / 3 小时内响应" }
    ];
    modal({
      title: isEdit ? `编辑办事事项 · ${guide.name}` : `新增办事事项 · ${guide.name}`,
      body: form(fields, { title: row[0], way: row[1], sla: row[2] }),
      footer: [
        { text: "取消" },
        {
          text: "保存并同步官网",
          type: "primary",
          onClick(ctx) {
            const v = readForm(ctx.body, fields);
            if (!v) return false;
            const next = [v.title, v.way, v.sla];
            if (isEdit) {
              guide.items[itemIdx] = next;
              STORE.log(actorName(), "编辑办事指南事项", `${guide.name} · ${v.title}`);
            } else {
              guide.items.push(next);
              STORE.log(actorName(), "新增办事指南事项", `${guide.name} · ${v.title}`);
            }
            emitCms("guide:update", { guide });
            toast("办事事项已保存，官网「办事指南」已实时同步", "ok");
            onSaved && onSaved();
          }
        }
      ]
    });
  }

  function openGuidePlaceModal(guide, onSaved) {
    const fields = [
      { key: "name", label: "科室名称", type: "readonly", full: true, value: `<b>${esc(guide.name)}</b>` },
      { key: "place", label: "对外办公地点", required: true, full: true, placeholder: "例：行政楼 2 楼 205 室" }
    ];
    modal({
      title: `编辑办公地点 · ${guide.name}`,
      body: form(fields, { place: guide.place }),
      footer: [
        { text: "取消" },
        {
          text: "保存并同步官网",
          type: "primary",
          onClick(ctx) {
            const v = readForm(ctx.body, fields);
            if (!v) return false;
            guide.place = v.place;
            STORE.log(actorName(), "更新科室办公地点", `${guide.name} → ${v.place}`);
            emitCms("guide:place", { guide });
            toast("办公地点已更新，官网「办事指南」已实时同步", "ok");
            onSaved && onSaved();
          }
        }
      ]
    });
  }

  PC.page("cms/guides", {
    render(el) {
      let curId = P.guides[0] ? P.guides[0].id : "";

      el.innerHTML = `
        ${PC.header({
          title: "办事指南",
          desc: "各职能科室维护对外办公地点、办事事项、办理方式及承诺办结时限，保存后实时同步学校官网「办事指南」",
          actions: `<button class="btn primary" data-go-portal>${icon("global-line")}预览官网办事指南</button>`
        })}
        <div data-kpi></div>
        <div class="split">
          <div class="card">
            <div class="card-hd"><h3>职能科室</h3><span class="num muted" style="font-size:12px;">${P.guides.length} 个</span></div>
            <div class="tree" data-tree></div>
          </div>
          <div class="card" data-detail></div>
        </div>`;

      const renderAll = () => {
        const allItems = P.guides.flatMap(g => g.items);
        const onlineRe = /线上|小程序|OA|扫码|电子|在线|企业 Web|PC/;
        const onlineItems = allItems.filter(it => onlineRe.test(it[1]));
        const instantItems = allItems.filter(it => /即时|当日|小时/.test(it[2]));

        $("[data-kpi]", el).innerHTML = kpis([
          { label: "服务科室", value: P.guides.length, unit: "个", icon: "government-line", foot: "覆盖全校公共事务窗口" },
          { label: "办事事项总数", value: allItems.length, unit: "项", icon: "file-list-3-line", foot: "官网弹窗实时展示" },
          { label: "线上可办事项", value: onlineItems.length, unit: "项", icon: "smartphone-line", foot: `网办率 ${DATA.pct(onlineItems.length, allItems.length)}%` },
          { label: "当日/即时办结", value: instantItems.length, unit: "项", icon: "time-line", foot: "含即时预约与 3 小时报修" }
        ], 4);

        const cur = P.guides.find(g => g.id === curId) || P.guides[0];
        if (!cur) return;
        curId = cur.id;

        $("[data-tree]", el).innerHTML = P.guides.map(g => `
          <div class="tn ${g.id === curId ? "on" : ""}" data-gid="${esc(g.id)}">
            ${icon(g.icon || "government-line")}
            <span class="ellipsis">${esc(g.name)}</span>
            <span class="cnt">${g.items.length}</span>
          </div>`).join("");

        $("[data-detail]", el).innerHTML = `
          <div class="cms-guide-hd">
            <div class="row" style="gap:12px;">
              <div class="cms-guide-ico">${icon(cur.icon || "government-line")}</div>
              <div>
                <div style="font-size:16px;font-weight:600;color:var(--brand-deep);">${esc(cur.name)}</div>
                <div class="muted" style="font-size:12px;margin-top:2px;">${icon("map-pin-2-line")} 办公地点：<b>${esc(cur.place)}</b>　·　办公时间：工作日 8:30–12:00，14:30–17:30</div>
              </div>
            </div>
            <div class="row">
              <button class="btn sm" data-edit-place>${icon("edit-line")}编辑办公地点</button>
              <button class="btn primary sm" data-add-item>${icon("add-line")}新增办事事项</button>
            </div>
          </div>
          <div class="tbl-wrap">
            <table class="tbl">
              <thead><tr><th style="width:60px;text-align:center;">序号</th><th>办事事项</th><th style="width:180px;">办理方式</th><th style="width:140px;">办结时限</th><th style="width:150px;">操作</th></tr></thead>
              <tbody>
                ${cur.items.length ? cur.items.map((it, i) => `
                  <tr>
                    <td style="text-align:center;" class="num muted">${i + 1}</td>
                    <td><b>${esc(it[0])}</b></td>
                    <td>${tag(it[1], onlineRe.test(it[1]) ? "brand" : "")}</td>
                    <td><span class="num">${esc(it[2])}</span></td>
                    <td class="c-ops">
                      <button class="btn text" data-edit-item="${i}">编辑</button>
                      <button class="btn text danger" data-del-item="${i}">删除</button>
                    </td>
                  </tr>`).join("") : `<tr><td colspan="5">${empty("该科室暂无办事事项，点击右上角新增", "file-list-3-line")}</td></tr>`}
              </tbody>
            </table>
          </div>`;
      };

      renderAll();
      registerHook("cms/guides", el, renderAll);

      on(el, "click", "[data-gid]", (e, b) => { curId = b.dataset.gid; renderAll(); });
      on(el, "click", "[data-edit-place]", () => {
        const cur = P.guides.find(g => g.id === curId);
        if (cur) openGuidePlaceModal(cur, renderAll);
      });
      on(el, "click", "[data-add-item]", () => {
        const cur = P.guides.find(g => g.id === curId);
        if (cur) openGuideItemModal(cur, -1, renderAll);
      });
      on(el, "click", "[data-edit-item]", (e, b) => {
        const cur = P.guides.find(g => g.id === curId);
        if (cur) openGuideItemModal(cur, +b.dataset.editItem, renderAll);
      });
      on(el, "click", "[data-del-item]", (e, b) => {
        const cur = P.guides.find(g => g.id === curId);
        const idx = +b.dataset.delItem;
        if (!cur || !cur.items[idx]) return;
        const name = cur.items[idx][0];
        confirm(`确定删除「${esc(cur.name)}」的办事事项《<b>${esc(name)}</b>》吗？`, () => {
          cur.items.splice(idx, 1);
          STORE.log(actorName(), "删除办事指南事项", `${cur.name} · ${name}`);
          emitCms("guide:delete", { guide: cur });
          toast("事项已删除，官网「办事指南」已实时同步", "ok");
        }, { danger: true, okText: "确认删除" });
      });
      on(el, "click", "[data-go-portal]", () => App.go("portal", "guide"));
    }
  });

  // =========================================================
  // 6. VR 与 AI 知识库（cms/vr-ai）
  // =========================================================
  function matchQaItem(text) {
    const q = String(text || "").trim().toLowerCase();
    if (!q) return null;
    const enabled = P.aiQa.filter(x => x.enabled !== false);
    return enabled.find(item => {
      const kws = String(item.keywords || "").split(/[,，、;\s]+/).map(s => s.trim().toLowerCase()).filter(Boolean);
      return kws.some(w => q.includes(w)) || item.q.toLowerCase().includes(q);
    }) || null;
  }

  function openQaDrawer(item, prefill, onSaved) {
    const isEdit = !!item;
    const fields = [
      { key: "q", label: "标准问题", required: true, full: true, placeholder: "例：新生军训怎么安排？" },
      { key: "keywords", label: "触发关键词（逗号分隔）", required: true, full: true, placeholder: "例：军训,新生军训,着装,迷彩服", hint: "考生在官网 AI 浮窗提问命中任一关键词即可返回下方标准答复" },
      { key: "answer", label: "标准答复内容", type: "textarea", required: true, full: true, placeholder: "依据学校公开招生简章与制度规范填写标准答复" },
      { key: "enabled", label: "启用状态", type: "radio", options: ["启用", "停用"] }
    ];
    const init = isEdit
      ? { q: item.q, keywords: item.keywords, answer: item.answer, enabled: item.enabled !== false ? "启用" : "停用" }
      : { q: (prefill && prefill.term) || "", keywords: (prefill && prefill.keywords) || "", answer: (prefill && prefill.draft) || "", enabled: "启用" };

    drawer({
      title: isEdit ? `编辑 AI 问答 · ${item.id}` : (prefill ? "未命中词转入 QA 知识库" : "新增 AI 招生问答对"),
      width: 560,
      body(body) {
        body.innerHTML = form(fields, init);
        const ta = $("textarea[name='answer']", body);
        if (ta) ta.style.minHeight = "130px";
      },
      footer: [
        { text: "取消" },
        {
          text: "保存并同步 AI 浮窗",
          type: "primary",
          onClick(ctx) {
            const v = readForm(ctx.body, fields);
            if (!v) return false;
            const en = v.enabled === "启用";
            if (isEdit) {
              Object.assign(item, { q: v.q, keywords: v.keywords, answer: v.answer, enabled: en });
              STORE.log(actorName(), "编辑 AI 招生问答", `${item.id} ${item.q}`);
            } else {
              const id = "QA" + String(P.aiQa.length + 1).padStart(2, "0");
              const k = "qa_" + Date.now().toString(36);
              P.aiQa.unshift({ id, k, q: v.q, keywords: v.keywords, answer: v.answer, hits: prefill ? prefill.count : 0, enabled: en });
              if (prefill) {
                const mi = MISSED_QUERIES.findIndex(m => m.id === prefill.id);
                if (mi >= 0) MISSED_QUERIES.splice(mi, 1);
              }
              STORE.log(actorName(), "新增 AI 招生问答", `${id} ${v.q}`);
            }
            emitCms("ai:update", {});
            toast("AI 知识库已更新，官网招生咨询浮窗已即时生效", "ok");
            onSaved && onSaved();
          }
        }
      ]
    });
  }

  function openVrSpotDrawer(spot, onSaved) {
    const isEdit = !!spot;
    const fields = [
      { key: "name", label: "场景名称", required: true, placeholder: "例：实训中心 / 校南门广场" },
      { key: "building", label: "对应建筑楼栋", required: true, placeholder: "例：尚技楼 / 实训楼" },
      { key: "x", label: "全景水平坐标（0–2250）", type: "number", required: true, hint: "对应 2400px 环视全景图定位点（校门约180，教学区约660，实训约1180，宿舍约1700，运动场约2140）" },
      { key: "enabled", label: "启用状态", type: "radio", options: ["启用", "停用"] },
      { key: "hotspots", label: "场景热点标注", type: "textarea", required: true, full: true, placeholder: "用顿号分隔该场景内的核心看点，例：五轴数控实训室、工业机器人、新能源汽车三电实训室" }
    ];
    const init = isEdit
      ? { name: spot.name, building: spot.building, x: String(spot.x), hotspots: spot.hotspots, enabled: spot.enabled !== false ? "启用" : "停用" }
      : { x: "1180", enabled: "启用" };

    drawer({
      title: isEdit ? `编辑 VR 全景场景 · ${spot.id}` : "新增 VR 全景场景",
      width: 560,
      body: form(fields, init),
      footer: [
        { text: "取消" },
        {
          text: "保存并同步 VR 看校",
          type: "primary",
          onClick(ctx) {
            const v = readForm(ctx.body, fields);
            if (!v) return false;
            const x = Math.max(60, Math.min(2300, Number(v.x) || 200));
            const en = v.enabled === "启用";
            if (isEdit) {
              if (!en && P.vrSpots.filter(s => s.enabled !== false && s !== spot).length === 0) {
                toast("至少需保留 1 个启用的 VR 全景场景", "warn");
                return false;
              }
              Object.assign(spot, { name: v.name, building: v.building, x, hotspots: v.hotspots, enabled: en });
              STORE.log(actorName(), "编辑 VR 全景场景", `${spot.id} ${spot.name}`);
            } else {
              const id = "VR" + String(P.vrSpots.length + 1).padStart(2, "0");
              P.vrSpots.push({ id, name: v.name, building: v.building, x, hotspots: v.hotspots, enabled: en });
              STORE.log(actorName(), "新增 VR 全景场景", `${id} ${v.name}`);
            }
            emitCms("vr:update", {});
            toast("VR 场景已保存，官网全景看校已实时同步", "ok");
            onSaved && onSaved();
          }
        }
      ]
    });
  }

  PC.page("cms/vr-ai", {
    render(el) {
      el.innerHTML = `
        ${PC.header({
          title: "VR 与 AI 知识库",
          desc: "维护官网 AI 招生问答知识库与 720° VR 校园全景场景，保存后官网咨询浮窗与全景弹窗实时生效",
          actions: `
            <button class="btn" data-go-vr>${icon("landscape-line")}预览 VR 看校</button>
            <button class="btn primary" data-go-ai>${icon("robot-2-line")}测试官网 AI 浮窗</button>`
        })}
        <div data-kpi></div>
        <div class="card" data-tabs></div>`;

      const renderKpi = () => {
        const qaOn = P.aiQa.filter(q => q.enabled !== false).length;
        const totHits = P.aiQa.reduce((s, q) => s + (q.hits || 0), 0);
        const vrOn = P.vrSpots.filter(s => s.enabled !== false).length;
        $("[data-kpi]", el).innerHTML = kpis([
          { label: "AI 启用问答对", value: qaOn, unit: `/ ${P.aiQa.length} 条`, icon: "robot-2-line", foot: "实时驱动官网招生咨询浮窗" },
          { label: "AI 累计命中次数", value: fmt(totHits), unit: "次", icon: "chat-3-line", foot: "自动应答命中率 94.2%" },
          { label: "高频未命中待补充", value: MISSED_QUERIES.length, unit: "类", icon: "lightbulb-line", tone: MISSED_QUERIES.length ? "warn" : "", foot: "支持一键转入 QA 知识库" },
          { label: "VR 全景启用场景", value: vrOn, unit: `/ ${P.vrSpots.length} 处`, icon: "landscape-line", foot: "720° 校园与实训基地导览" }
        ], 4);
      };

      let reloadQa = null;
      let reloadVr = null;

      tabs($("[data-tabs]", el), [
        {
          key: "ai",
          label: "AI 招生问答知识库",
          badge: P.aiQa.length,
          render(box) {
            box.innerHTML = `
              <div style="padding:14px 16px;border-bottom:1px solid var(--line-2);" data-miss-wrap></div>
              <div class="cms-qa-test">
                <span style="font-size:13px;color:var(--fg-2);font-weight:500;">${icon("sparkling-line")} 在线命中测试</span>
                <span class="input-search"><input class="input" data-qa-q placeholder="输入考生提问测试命中，如：学费、住宿、3+4" style="width:320px;padding-left:10px;"></span>
                <button class="btn sm" data-qa-run>测试匹配</button>
                <span class="grow"></span>
                <button class="btn primary sm" data-add-qa>${icon("add-line")}新增 QA 问答对</button>
              </div>
              <div class="cms-qa-res hide" data-qa-res></div>
              <div data-qa-tbl></div>`;

            const renderMissed = () => {
              const wrap = $("[data-miss-wrap]", box);
              if (!MISSED_QUERIES.length) {
                wrap.innerHTML = `<div class="row" style="font-size:13px;color:var(--ok);">${icon("checkbox-circle-line")} 近期高频未命中词已全部补充至知识库</div>`;
                return;
              }
              wrap.innerHTML = `
                <div class="row between" style="margin-bottom:8px;">
                  <span style="font-size:13px;font-weight:600;color:var(--fg);">${icon("lightbulb-line")} 高频未命中词待补充（近 14 日考生提问统计）</span>
                  <span class="muted" style="font-size:12px;">点击“转入 QA”快速补齐官网 AI 知识库</span>
                </div>
                <div class="cms-miss-grid">
                  ${MISSED_QUERIES.map(m => `<span class="cms-miss-item"><span>${esc(m.term)}</span><b>${m.count}次</b><button class="btn text" style="font-size:12px;" data-adopt="${esc(m.id)}">转入 QA</button></span>`).join("")}
                </div>`;
            };

            const api = table($("[data-qa-tbl]", box), {
              rowKey: "id",
              pageSize: 10,
              dataFn: () => P.aiQa,
              filters: [
                { key: "q", placeholder: "搜索问题 / 关键词 / 答复", match: (r, v) => (r.q + r.keywords + r.answer).includes(v), width: 220 },
                { key: "enabled", label: "状态", type: "select", options: [{ value: "on", label: "已启用" }, { value: "off", label: "已停用" }], match: (r, v) => v === "on" ? r.enabled !== false : r.enabled === false, width: 110 }
              ],
              columns: [
                { title: "编号", width: 74, render: r => `<span class="num muted">${esc(r.id)}</span>` },
                { title: "标准问题", width: 200, render: r => `<b>${esc(r.q)}</b>` },
                {
                  title: "触发关键词",
                  width: 210,
                  render: r => `<div class="cms-kw-list">${String(r.keywords || "").split(/[,，、\s]+/).filter(Boolean).slice(0, 6).map(k => tag(k, "brand")).join("")}</div>`
                },
                { title: "标准答复", render: r => `<div style="max-width:340px;font-size:12px;color:var(--fg-2);line-height:1.55;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden;" title="${esc(r.answer)}">${esc(r.answer)}</div>` },
                { title: "累计命中", width: 88, align: "right", cls: "c-num", render: r => fmt(r.hits || 0) },
                { title: "启用", width: 70, align: "center", render: r => `<button class="switch ${r.enabled !== false ? "on" : ""}" data-op="toggle" title="切换启停"></button>` },
                { title: "操作", cls: "c-ops", render: () => ops([{ op: "edit", text: "编辑" }, { op: "del", text: "删除", danger: true }]) }
              ],
              onRowClick: r => openQaDrawer(r, null, () => reloadQa()),
              onOp(op, r) {
                if (op === "toggle") {
                  r.enabled = r.enabled === false;
                  STORE.log(actorName(), r.enabled ? "启用 AI 招生问答" : "停用 AI 招生问答", `${r.id} ${r.q}`);
                  emitCms("ai:toggle", { qa: r });
                  toast(r.enabled ? "已启用该问答对，官网 AI 浮窗已同步" : "已停用该问答对，官网 AI 浮窗不再返回", "ok");
                } else if (op === "edit") {
                  openQaDrawer(r, null, () => reloadQa());
                } else if (op === "del") {
                  confirm(`确定删除问答对《<b>${esc(r.q)}</b>》吗？`, () => {
                    const idx = P.aiQa.indexOf(r);
                    if (idx >= 0) P.aiQa.splice(idx, 1);
                    STORE.log(actorName(), "删除 AI 招生问答", `${r.id} ${r.q}`);
                    emitCms("ai:delete", {});
                    toast("已删除问答对，官网 AI 浮窗已实时同步", "ok");
                  }, { danger: true, okText: "确认删除" });
                }
              }
            });

            reloadQa = () => { renderMissed(); api.reload(); };
            renderMissed();

            on(box, "click", "[data-add-qa]", () => openQaDrawer(null, null, () => reloadQa()));
            on(box, "click", "[data-adopt]", (e, b) => {
              const m = MISSED_QUERIES.find(x => x.id === b.dataset.adopt);
              if (m) openQaDrawer(null, m, () => reloadQa());
            });
            const doTest = () => {
              const inp = $("[data-qa-q]", box);
              const resEl = $("[data-qa-res]", box);
              const text = (inp ? inp.value : "").trim();
              if (!text) return toast("请输入测试问题", "warn");
              const hit = matchQaItem(text);
              resEl.classList.remove("hide");
              if (hit) {
                resEl.innerHTML = `<div class="row between" style="margin-bottom:4px;"><span>${tag("命中 " + hit.id, "ok")} <b>${esc(hit.q)}</b></span><button class="btn text" data-close-res>收起</button></div><div>${esc(hit.answer)}</div>`;
              } else {
                resEl.innerHTML = `<div class="row between"><span>${tag("未命中", "warn")} 知识库暂无匹配条目，建议点击右侧“新增 QA 问答对”补充。</span><button class="btn text" data-close-res>收起</button></div>`;
              }
            };
            on(box, "click", "[data-qa-run]", doTest);
            on(box, "keydown", "[data-qa-q]", e => { if (e.key === "Enter") { e.preventDefault(); doTest(); } });
            on(box, "click", "[data-close-res]", () => $("[data-qa-res]", box).classList.add("hide"));
          }
        },
        {
          key: "vr",
          label: "VR 全景场景管理",
          badge: P.vrSpots.filter(s => s.enabled !== false).length,
          render(box) {
            box.innerHTML = `<div data-vr-tbl></div>`;
            const api = table($("[data-vr-tbl]", box), {
              rowKey: "id",
              pager: false,
              dataFn: () => P.vrSpots,
              toolbarLeft: `<span class="muted" style="font-size:13px;">维护官网 VR 看校场景列表与热点标注，修改后官网全景弹窗即时生效</span>`,
              toolbar: `<button class="btn primary sm" data-add-vr>${icon("add-line")}新增全景场景</button>`,
              columns: [
                { title: "编号", width: 74, render: r => `<span class="num muted">${esc(r.id)}</span>` },
                { title: "场景名称", width: 150, render: r => `<b>${icon("map-pin-2-line")} ${esc(r.name)}</b>` },
                { title: "建筑楼栋", width: 150, render: r => esc(r.building) },
                { title: "热点标注", render: r => `<span class="sub">${esc(r.hotspots)}</span>` },
                { title: "全景坐标", width: 92, align: "right", cls: "c-num", render: r => `${r.x} px` },
                { title: "启用", width: 70, align: "center", render: r => `<button class="switch ${r.enabled !== false ? "on" : ""}" data-op="toggle" title="切换场景启用"></button>` },
                {
                  title: "排序",
                  width: 84,
                  align: "center",
                  render: r => {
                    const idx = P.vrSpots.indexOf(r);
                    return `<div class="row" style="justify-content:center;gap:4px;">
                      <button class="icon-btn cms-mv" data-op="up" ${idx <= 0 ? "disabled" : ""} title="上移">${icon("arrow-up-line")}</button>
                      <button class="icon-btn cms-mv" data-op="down" ${idx >= P.vrSpots.length - 1 ? "disabled" : ""} title="下移">${icon("arrow-down-line")}</button>
                    </div>`;
                  }
                },
                { title: "操作", cls: "c-ops", render: () => ops([{ op: "edit", text: "编辑" }, { op: "del", text: "删除", danger: true }]) }
              ],
              onRowClick: r => openVrSpotDrawer(r, () => reloadVr()),
              onOp(op, r) {
                const idx = P.vrSpots.indexOf(r);
                if (op === "toggle") {
                  if (r.enabled !== false && P.vrSpots.filter(s => s.enabled !== false).length <= 1) {
                    return toast("至少需保留 1 个启用的 VR 全景场景", "warn");
                  }
                  r.enabled = r.enabled === false;
                  STORE.log(actorName(), r.enabled ? "启用 VR 全景场景" : "停用 VR 全景场景", `${r.id} ${r.name}`);
                  emitCms("vr:toggle", { spot: r });
                  toast(r.enabled ? "已启用场景，官网 VR 看校已同步" : "已停用场景，官网 VR 看校已隐藏", "ok");
                } else if (op === "up" && idx > 0) {
                  [P.vrSpots[idx - 1], P.vrSpots[idx]] = [P.vrSpots[idx], P.vrSpots[idx - 1]];
                  STORE.log(actorName(), "调整 VR 场景顺序", r.name);
                  emitCms("vr:sort", {});
                  toast("场景顺序已同步至官网 VR 弹窗", "ok");
                } else if (op === "down" && idx >= 0 && idx < P.vrSpots.length - 1) {
                  [P.vrSpots[idx + 1], P.vrSpots[idx]] = [P.vrSpots[idx], P.vrSpots[idx + 1]];
                  STORE.log(actorName(), "调整 VR 场景顺序", r.name);
                  emitCms("vr:sort", {});
                  toast("场景顺序已同步至官网 VR 弹窗", "ok");
                } else if (op === "edit") {
                  openVrSpotDrawer(r, () => reloadVr());
                } else if (op === "del") {
                  if (P.vrSpots.length <= 1) return toast("至少保留 1 个 VR 场景", "warn");
                  confirm(`确定删除 VR 场景《<b>${esc(r.name)}</b>》吗？`, () => {
                    P.vrSpots.splice(idx, 1);
                    if (!P.vrSpots.some(s => s.enabled !== false)) P.vrSpots[0].enabled = true;
                    STORE.log(actorName(), "删除 VR 全景场景", `${r.id} ${r.name}`);
                    emitCms("vr:delete", {});
                    toast("VR 场景已删除，官网已实时同步", "ok");
                  }, { danger: true, okText: "确认删除" });
                }
              }
            });
            reloadVr = () => api.reload();
            on(box, "click", "[data-add-vr]", () => openVrSpotDrawer(null, () => reloadVr()));
          }
        }
      ]);

      renderKpi();
      registerHook("cms/vr-ai", el, () => {
        renderKpi();
        if (reloadQa) reloadQa();
        if (reloadVr) reloadVr();
        const b0 = $(".tabs .tab[data-k='ai'] .badge", el);
        const b1 = $(".tabs .tab[data-k='vr'] .badge", el);
        if (b0) b0.textContent = P.aiQa.length;
        if (b1) b1.textContent = P.vrSpots.filter(s => s.enabled !== false).length;
      });
      on(el, "click", "[data-go-vr]", () => App.go("portal", "vr"));
      on(el, "click", "[data-go-ai]", () => App.go("portal", "ai"));
    }
  });
})();
