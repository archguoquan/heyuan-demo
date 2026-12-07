/* =========================================================
   方案说明（docs）：总体架构 / 建设范围 / 功能清单 / 数据迁移 / 安全合规 / 三方对标（内部）
   版式：浅色文档风格（css/docs.css），标题 + 段落 + 表格
   ========================================================= */
(function () {
  "use strict";
  const { $, $$, esc, icon, on, tag, ext } = UI;
  const S = DATA.SCHOOL, L = S.legacy, fmt = DATA.fmt;
  const isStd = () => !!(window.App && App.isStandard && App.isStandard());

  const DOCS = [
    { key: "arch", label: "总体架构", icon: "node-tree" },
    { key: "scope", label: "建设范围", icon: "list-check" },
    { key: "features", label: "功能清单", icon: "file-list-3-line" },
    { key: "migrate", label: "数据迁移", icon: "database-2-line" },
    { key: "security", label: "安全合规", icon: "shield-keyhole-line" },
    { key: "compare", label: "三方对标", icon: "scales-3-line", internal: true }
  ];

  // ---------- 通用 ----------
  function targetHash(t) {
    if (!t) return "";
    const [kind, ...rest] = t.split(":");
    const arg = rest.join(":");
    return kind + (arg ? "/" + arg : "");
  }
  function entryUrl(hash) {
    const base = location.href.split("#")[0];
    return base + "#" + hash;
  }
  function copyText(text, label) {
    const ok = () => UI.toast(`已复制${label ? "「" + label + "」" : ""}入口地址`, "ok");
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(ok).catch(() => fallbackCopy(text, ok));
    } else {
      fallbackCopy(text, ok);
    }
  }
  function fallbackCopy(text, onOk) {
    const ta = document.createElement("textarea");
    ta.value = text;
    ta.style.cssText = "position:fixed;opacity:0;pointer-events:none;";
    document.body.appendChild(ta);
    ta.select();
    try { document.execCommand("copy"); onOk(); } catch (e) { UI.toast("请手动复制地址栏链接", "warn"); }
    ta.remove();
  }
  function goTarget(t) {
    if (!t) return;
    const [kind, ...rest] = t.split(":"); const arg = rest.join(":");
    if (kind === "pc") { App.go("pc", arg || undefined); }
    else if (kind === "mp") App.go("mp", arg || undefined);
    else App.go(kind, arg || undefined);
  }
  function locLabel(t) {
    const [kind, ...rest] = t.split(":"); const arg = rest.join(":");
    if (kind === "pc") { const m = window.PC && PC.INDEX[arg]; return "PC · " + (m ? m.trail.slice(-2).join(" / ") : arg); }
    if (kind === "mp") return "小程序" + (arg ? " · " + ({ student: "学生端", teacher: "教师端", parent: "家长端", mentor: "企业导师端", worker: "维修工端", enroll: "新生报名" }[arg.split("/")[0]] || arg) : "");
    return ({ cockpit: "领导驾驶舱", portal: "门户网站", arch: "总体架构", scope: "建设范围", features: "功能清单", migrate: "数据迁移", security: "安全合规" }[kind] || kind)
      + (arg ? " · " + ({
        vr: "VR 全景", ai: "AI 招生问答", mobile: "手机预览",
        news: "新闻公示", about: "学校概况", majors: "专业介绍", admission: "招生入口", guide: "办事指南", channels: "快速通道",
        teach: "教学与课程", intern: "实习与就业", safety: "校园服务与德育"
      }[arg] || arg) : "");
  }
  const goBtn = t => `<button class="dc-go" data-go="${esc(t)}">${icon(t.startsWith("mp") ? "smartphone-line" : t.startsWith("pc") ? "computer-line" : t.startsWith("ent") ? "building-line" : t.startsWith("cockpit") ? "tv-2-line" : t.startsWith("portal") ? "global-line" : "file-text-line")}${esc(locLabel(t))}</button>`;
  const table = (cols, rows, cls = "") => `<table class="dc-table ${cls}"><thead><tr>${cols.map(c => `<th${c.w ? ` style="width:${c.w}px"` : ""}>${esc(c.t || c)}</th>`).join("")}</tr></thead><tbody>${rows.map(r => `<tr>${r.map(c => `<td>${c}</td>`).join("")}</tr>`).join("")}</tbody></table>`;
  const sec = (no, title, body, desc = "") => `<section class="dc-sec"><h2><span class="dc-no">${no}</span>${esc(title)}</h2>${desc ? `<p class="dc-desc">${desc}</p>` : ""}${body}</section>`;
  const note = (html, type = "") => `<div class="dc-note ${type}">${icon(type === "warn" ? "error-warning-line" : "information-line")}<div>${html}</div></div>`;

  function layout(key, title, lead, body) {
    const docs = DOCS.filter(d => !d.internal || App.internal);
    return `<div class="dc">
      <aside class="dc-side"><div class="dc-side-t">方案说明</div>${docs.map(d => `<button data-v="${d.key}" class="${d.key === key ? "on" : ""}">${icon(d.icon)}${esc(d.label)}${d.internal ? `<span class="tag accent">内部</span>` : ""}</button>`).join("")}
        <div class="dc-side-meta">${esc(S.name)}<br>智慧校园建设方案 · v1.0<br>2026 年 12 月</div></aside>
      <article class="dc-paper">
        <div class="dc-crumb">方案说明 / ${esc(title)}</div>
        <h1>${esc(title)}</h1>
        <p class="dc-lead">${lead}</p>
        ${body}
      </article></div>`;
  }
  function bind(el) {
    on(el, "click", ".dc-side [data-v]", (e, b) => App.go(b.dataset.v));
    on(el, "click", "[data-go]", (e, b) => {
      if (b.tagName === "A") {
        if (e.metaKey || e.ctrlKey || e.shiftKey) return;
        e.preventDefault();
      }
      goTarget(b.dataset.go);
    });
    on(el, "click", "[data-copy-url]", (e, b) => copyText(entryUrl(b.dataset.copyUrl), b.dataset.copyLabel || ""));
  }

  // =========================================================
  // 总体架构
  // =========================================================
  const NODES_BASE = {
    mp: { t: "微信小程序", layer: "触达层", d: "面向学生、教职工、家长、企业导师、维修工的统一小程序，并在未登录页提供免登录「新生报名」登记入口。标准版严格对照需求书聚焦核心模块，完整版含拓展服务。", caps: ["学生：请假、课表成绩、德育日常、一卡通、校园报修、实习定位打卡/周记/在线测评/校企通讯", "教职工：课表成绩、教学评价、校园报修、班主任假条审批与德育录入", "家长/新生：假条确认、三方协议签字、缴费查询，以及免登录新生报名登记", "企业导师与维修工：实习考勤/周记/考评/校企通讯；维修工扫码接单与完工"], go: "mp" },
    pc: { t: "统一 PC 管理端", layer: "触达层", d: "作为 OA 的一个应用接入，按「职能科室 × 专业系部」矩阵分工作台。原独立企业 Web 端已取消，全部企业资质/岗位/简历/协议维护整合至统一 PC 后台，由招就科/系部日常代维护；后续若企业确需专人维护，仅在统一后台按单企业数据范围配权限（记录为不在本期预算范围内）。", caps: ["标准版严格对齐需求书 7 项（含报修系统、新生报名与学校财务全流程）", "财务批次导入支持筛选置顶 + 按日/周/月统计汇总，预算报销自动生成凭证入总账", "支持切换「企业协同账号（预算外选配）」体验单企业权限隔离"], go: "pc:wb/home" },
    portal: { t: "门户网站", layer: "触达层", d: "学校官网升级改版，PC 与手机浏览器自适应。标准版聚焦页面设计优化、性能与安全防护测评整改及 5 年日常运维；完整版拓展可视化装修、VR 看校、带声宣传片与 AI 问答。", caps: ["新闻通知与公示发布、专业简介、招生入口与办事指南", "门户安全防护与漏洞修复、性能监测与 5 年日常技术运维", "统一身份认证入口与等保二级防护"], go: "portal" },
    cockpit: { t: "领导驾驶舱", layer: "一舱", d: "基于校园数据中台汇聚 5 大既有系统与核心业务数据。标准版提供纯数据可视分析总览与教学/实习子专题；完整版拓展 3D 航拍、6 路实景监控与带播音配乐迎宾剧场。", caps: ["数据中台 5 大既有系统汇集监控与质量态势", "学生综合管理、教学运行与实习就业专题可视分析", "完整版支持 3D 航拍总览、监控物联与宣传片播音剧场"], go: "cockpit" },
    biz: { t: "标准业务应用", layer: "业务应用层", d: "严格对照《智慧校园系统平台建设函附件》7 项需求建设的业务应用，共用统一底座的人员、组织、权限、流程与审计能力。", caps: ["学生综合管理（8 模块全齐）、学生实习信息化管理平台", "系统集成数据汇集 + 报修系统 + 新生报名系统", "财务管理系统（收费/预算报销/收支总账）、门户 5 年运维、等保二级与 128 台正版化"], go: "features" },
    ext: { t: "拓展规划模块", layer: "业务应用层", d: "超出需求书 7 项的拓展规划与预算外选配项，可作为二期或增项单独评估。", caps: ["企业外部协同账号开权（预算外选配）", "实训室管理与耗材仓库、心理健康与深度宿舍管理", "1+X 证书与技能竞赛、3D/监控/播音展厅大屏、VR 与 AI 客服"], go: "scope" },
    sso: { t: "统一身份认证", layer: "数据底座", d: "以 OA 账号体系为主账号，提供 OAuth2 / CAS 单点登录；小程序端通过 UnionID 绑定。", caps: ["PC 端从 OA 免密进入", "账号生命周期随 OA 组织架构同步", "登录失败锁定、口令策略"], go: "security" },
    mdm: { t: "主数据中心", layer: "数据底座", d: "统一维护学生、教职工、组织、班级、企业、专业等主数据，作为各业务模块的唯一来源。", caps: [`在校生 ${fmt(S.students)} 人、教职工 ${S.teachers} 人`, `${S.classes} 个班级、${S.majors} 个专业`, `${S.partnerCompanies} 家合作企业`], go: "pc:sys/org" },
    etl: { t: "数据汇聚与治理", layer: "数据底座", d: "对接既有系统的接口与只读视图，完成清洗、映射与增量同步，支撑驾驶舱与统计分析。", caps: ["报修/OA/一卡通/新生报名/门户 5 大子系统汇集", "7 域 32 表主数据目录治理", "运行同步日志与质量对账"], go: "pc:stat/hub" },
    flow: { t: "流程与消息", layer: "数据底座", d: "可配置的审批流程引擎与消息模板，支持微信订阅消息、短信与 OA 待办推送。", caps: ["电子假条、经费报销、报修派单多级流转", "消息模板与发送记录", "OA 待办回推"], go: "pc:wb/home" },
    ai: { t: "AI 能力（拓展）", layer: "数据底座", d: "拓展完整版接入国产大模型，结合校本知识库提供文本审核与问答能力。", caps: ["实习周记初审（雷同、风险关键词）", "AI 招生问答", "AI 校园助手（校规、办事指引）"], go: "scope" },
    audit: { t: "安全与审计", layer: "数据底座", d: "三员分立、敏感字段加密、全量操作审计，满足等保二级应用层要求与 128 台软件正版化核验。", caps: ["SM4 敏感字段加密与界面脱敏", "等保二级 8 项条款测评整改跟踪", "128 台办公电脑软件正版化激活台账"], go: "pc:sys/audit" },
    report: { t: "专题可视分析", layer: "数据底座", d: "基于数据中台生成学生、实习、报修、财务等多维度专题报表与可视分析。", caps: ["学生综合与德育统计分析", "毕业生就业质量年度报告", "财务按日统计与收支月报"], go: "pc:stat/xg" },
    oa: { t: "办公 OA 与自定义模块", layer: "既有系统", d: "集成优化学校办公 OA，提供公文管理、流程审批、会议日程、知识库与低代码自定义模块中心，新建模块支持动态热加载至 PC 侧栏、小程序前端与门户通道。", caps: ["公文签批 / 行政审批 / 会议预约 / 制度知识库", "可视化自定义模块设计器（免发版热加载前端）", "SSO 单点登录与组织架构同步"], go: "pc:oa/builder" },
    card: { t: "智威一卡通", layer: "既有系统", d: "闸机、门禁、消费系统。通过接口与只读视图获取通行与消费数据，向门禁下发假条放行名单。", caps: ["到校率与考勤比对", "电子假条门禁核验", "消费流水汇总"], go: "arch" },
    fin: { t: "原财务历史账套", layer: "既有系统", d: "对接原财务历史科目与往期收缴台账，由新财务管理系统承接收费按日统计、部门预算报销与收支总账全流程。", caps: ["历史收费台账迁移对账", "新财务管理系统全流程接管", "统一凭证总账与月报导出"], go: "pc:fee/batch" },
    repair: { t: "报修系统", layer: "既有系统", d: "原易行平台报修模块。历史工单迁移后由新系统报修模块全面优化接管。", caps: [`历史工单 ${fmt(L.repairOrders)} 单迁移`, "师生小程序报修 + 总务派单 + 维修工完工"], go: "pc:svc/repair" },
    enroll: { t: "新生报名系统", layer: "既有系统", d: "原易行平台新生报名模块。历年招生数据迁移后由新系统新生报名模块全面优化接管。", caps: [`${L.enrollYears} 年招生数据与 ${fmt(L.blacklist)} 条黑名单迁移`, "招生计划 + 在线报名审核 + 生源学校 + 电子录取通知"], go: "pc:enroll/apply" },
    oldsite: { t: "原门户网站", layer: "既有系统", d: "学校原官网。栏目与文章迁移至新门户，并配套 5 年性能优化、安全防护与日常技术运维。", caps: ["栏目、文章、附件迁移", "安全漏洞修复与 5 年日常运维"], go: "pc:cms/ops" }
  };
  const NODES_STD_OVERRIDE = {
    mp: { d: "面向学生、教职工、家长、企业导师、维修工的统一微信小程序，并在未登录页提供免登录「新生报名」登记入口，严格对照需求书 7 项聚焦核心移动服务。" },
    pc: { d: "作为 OA 的一个应用接入，按「职能科室 × 专业系部」矩阵分工作台，覆盖学生综合管理、实习就业、办公 OA、数据中台、财务、报修、新生报名、门户运维及等保正版化管理。", caps: ["严格对照需求书 7 项建设（含学生综合管理 8 模块、实习全流程与财务管理）", "企业资质、岗位、简历录用与三方协议统一整合至 PC 后台由招就科及系部代维护", "支持按科室与专业部切换数据视角，落实全校/专业部/班级三级权限隔离"] },
    portal: { d: "学校官网升级改版，PC 与手机浏览器自适应，聚焦页面设计优化、性能与安全防护测评整改及 5 年日常技术运维。" },
    cockpit: { d: "基于校园数据中台汇聚 5 大既有系统与核心业务数据，面向校领导提供全校综合总览、教学与课程、实习与就业、校园服务与德育四大可视分析专题。", caps: ["数据中台 5 大既有系统汇集监控与运行态势", "学生综合管理、教学课程运行与实习就业专题可视分析", "后勤报修时效、德育量化分布与高频预警联动下钻"] }
  };
  function getNode(k) {
    const base = NODES_BASE[k];
    if (!base) return null;
    return isStd() && NODES_STD_OVERRIDE[k] ? { ...base, ...NODES_STD_OVERRIDE[k] } : base;
  }
  const node = (k, sub, cls = "", label) => {
    const n = getNode(k);
    return `<button class="dc-node ${cls}" data-node="${k}"><b>${esc(label || (n ? n.t : k))}</b>${sub ? `<span>${esc(sub)}</span>` : ""}</button>`;
  };
  const chip = (t, cls = "") => `<span class="dc-chip ${cls}" data-node="${cls.includes("ext") ? "ext" : "biz"}">${esc(t)}</span>`;

  function archBody() {
    const std = isStd();
    const extChips = std
      ? ""
      : ["企业协同账号开权(预算外)", "实训与耗材", "心理与深度宿舍", "3D/监控/宣传片剧场", "VR与AI客服"].map(t => chip(t, "ext")).join("");
    const baseNodes = std
      ? `${node("sso", "SSO", "", "身份认证")}${node("mdm", "人员组织", "", "主数据")}${node("etl", "汇聚清洗", "", "数据治理")}${node("flow", "审批消息", "", "流程引擎")}${node("audit", "三员等保", "", "安全审计")}${node("report", "专题分析", "", "可视分析")}`
      : `${node("sso", "SSO", "", "身份认证")}${node("mdm", "人员组织", "", "主数据")}${node("etl", "汇聚清洗", "", "数据治理")}${node("flow", "审批消息", "", "流程引擎")}${node("ai", "拓展大模型", "", "AI 能力")}${node("audit", "三员等保", "", "安全审计")}${node("report", "专题分析", "", "可视分析")}`;
    const diagram = `<div class="dc-arch">
      <div class="dc-arch-diagram">
        <div class="dc-layer"><div class="dc-layer-l"><b>三端一舱</b><span>触达层</span></div><div class="dc-layer-c dc-g4">
          ${node("mp", std ? "学生/师/家/导师/维修" : "学生/师/家/导师")}${node("pc", std ? "OA·统一后台管理" : "OA·统一后台含企业代维")}${node("portal", std ? "官网升级与5年运维" : "官网升级运维")}${node("cockpit", std ? "数据可视分析" : "可视分析/展厅", "accent")}</div></div>
        <div class="dc-pipe">统一 API 网关 · 单点登录票据 · HTTPS 传输</div>
        <div class="dc-layer"><div class="dc-layer-l"><b>业务应用</b><span>对照需求 7 项</span></div><div class="dc-layer-c dc-chips">
          ${["学生与班级", "日常管理", "课程/课表/成绩/教师/评价", "实习就业(含IM与测评)", "数据中台汇集", "报修系统", "新生报名系统", "财务全流程管理", "门户升级与5年运维", "等保二级与128台正版化"].map(t => chip(t)).join("")}
          ${extChips}</div></div>
        <div class="dc-layer base"><div class="dc-layer-l"><b>一底座</b><span>数据与能力</span></div><div class="dc-layer-c ${std ? "dc-g6" : "dc-g7"}">
          ${baseNodes}</div></div>
        <div class="dc-pipe">标准适配层 · SSO / REST 接口 / 只读视图 / 数据迁移接管</div>
        <div class="dc-layer legacy"><div class="dc-layer-l"><b>既有系统</b><span>集成与接管</span></div><div class="dc-layer-c dc-g6">
          ${node("oa", "SSO", "", "OA 系统")}${node("card", "接口 · 视图", "", "智威一卡通")}${node("fin", "账套迁移")}${node("repair", "优化接管")}${node("enroll", "优化接管")}${node("oldsite", "升级运维", "", "原门户")}</div></div>
      </div>
      <div class="dc-arch-info" data-info></div></div>`;
    const integ = table([{ t: "既有系统", w: 120 }, { t: "对接方式", w: 160 }, "数据内容", { t: "方向", w: 110 }, { t: "频率", w: 150 }, "说明"], [
      ["<b>OA 办公系统</b>", tag("SSO", "brand") + " " + tag("REST"), "组织架构、人员、待办", "双向", "组织架构每日 02:00；待办实时", "PC 管理端作为 OA 应用接入，教职工免密进入；不重复建设公文流程"],
      ["<b>智威一卡通</b>", tag("REST") + " " + tag("只读视图"), "闸机通行、门禁、消费流水、卡状态", "汇入；下发放行名单", "通行数据 5 分钟增量", "用于到校率、考勤比对和电子假条门禁核验"],
      ["<b>报修系统</b>", tag("迁移接管") + " " + tag("优化升级"), `历史工单 ${fmt(L.repairOrders)} 单及报修类别`, "迁移后接管", "切换前全量 + 增量", "按需求第 3 项由新系统报修模块接管，含师生报修、总务派单、维修工完工闭环"],
      ["<b>新生报名系统</b>", tag("迁移接管") + " " + tag("优化升级"), `${L.enrollYears} 年招生项目、报名记录、${fmt(L.blacklist)} 条黑名单`, "迁移后接管", "切换前全量 + 实时运行", "按需求第 3 项由新系统新生报名模块接管，含招生计划、在线报名审核、生源库与录取建档"],
      ["<b>原门户网站</b>", tag("内容迁移") + " " + tag("5 年运维"), "栏目、文章、附件与站点安全防护", "升级接管", "一次性迁移 + 5 年运维", "按需求第 6 项升级新门户，提供性能优化、安全漏洞修复与 5 年日常运维"],
      ["<b>财务管理系统</b>", tag("全流程建设") + " " + tag("账套对接"), "收费项目、批次按日统计、部门预算报销、收支总账", "新建 + 历史导入", "实时记账 + 每日对账", "按需求第 4 项建设学校财务全流程管理系统，并与原历史收费台账平滑对账"]
    ]);
    return sec("01", "分层架构", diagram, "整体采用“一底座、三端、一舱”：一套数据底座，小程序、PC 管理端、门户网站三个触达端，加上面向校领导的驾驶舱。点击图中节点查看说明。")
      + sec("02", "既有系统对接与优化接管方式", integ, "坚持保留已有投资与平滑替代并重：OA 与智威一卡通通过单点登录和接口视图深度集成；原易行平台的报修系统、新生报名系统与旧门户完成历史数据迁移后由新系统全面优化接管；财务按需求书第 4 项建设学校全流程管理系统。")
      + sec("03", "部署与交付", `<ul class="dc-ul">
          <li>部署在学校机房或学校指定的政务云，数据存储于学校可控的服务器。</li>
          <li>交付完整源代码与部署文档，学校可自行或委托第三方二次开发。</li>
          <li>前后端分离，接口遵循 REST 规范；对接既有系统时优先使用只读视图，降低对原系统的影响。</li>
          <li>浏览器兼容 Chrome / Edge 最新两个版本，PC 端适配 1366 与 1920 宽度。</li></ul>`);
  }
  function renderInfo(el, k) {
    const n = getNode(k); if (!n) return;
    $$(".dc-node, .dc-chip", el).forEach(x => x.classList.toggle("on", x.dataset.node === k));
    $("[data-info]", el).innerHTML = `<div class="dc-info-layer">${esc(n.layer)}</div><h3>${esc(n.t)}</h3><p>${esc(n.d)}</p>
      <div class="dc-info-t">主要能力</div><ul>${n.caps.map(c => `<li>${esc(c)}</li>`).join("")}</ul>
      ${n.go && n.go !== "arch" ? `<div class="dc-info-t">${isStd() ? "系统入口" : "Demo 位置"}</div>${goBtn(n.go)}` : ""}`;
  }

  // =========================================================
  // 数据迁移
  // =========================================================
  function migrateBody() {
    const tiles = [[fmt(L.repairOrders), "报修工单", "单"], [fmt(L.dirtyRepairOwners), "待回填归属", "条"], [L.enrollYears, "招生数据", "年"], [fmt(L.blacklist), "招生黑名单", "条"], [`${fmt(L.accounts)} / ${fmt(L.staffAccounts)}`, "历史累计账号", "学生 / 教职工"], [fmt(L.skus), "耗材 SKU", "个"]];
    const st = (t, type) => tag(t, type);
    const rows = [
      ["<b>报修工单</b>", "易行 · 报修模块", `${fmt(L.repairOrders)} 单`, `其中 ${fmt(L.dirtyRepairOwners)} 条工单的归属人为管理员账号，按报修地点与报修人回填归属部门；报修类别映射为 11 类；现场照片转存至学校对象存储`, "报修系统 · 报修工单", st("脚本就绪", "ok")],
      ["<b>招生项目与报名</b>", "易行 · 新生报名", `${L.enrollYears} 个年度`, `历年招生项目映射到当前 ${S.majors} 个专业 × 培养层次；报名记录中的身份证号、手机号 SM4 加密存储；生源初中库 ${S.feederSchools} 所去重`, "新生报名 · 报名登记与审核", st("脚本就绪", "ok")],
      ["<b>招生黑名单</b>", "易行 · 新生报名", `${fmt(L.blacklist)} 条`, "身份证号校验位校验、重复记录合并、加密存储；仅招生管理员可查询", "新生报名 · 报名登记与审核", st("脚本就绪", "ok")],
      ["<b>账号主数据</b>", "易行 · 账号体系", `${fmt(L.accounts)} / ${fmt(L.staffAccounts)}`, `与学籍系统在校生 ${fmt(S.students)} 人、OA 教职工 ${S.teachers} 人逐条对账；毕业、离职、测试账号归档不迁移；原平台三套部门树合并为 OA 组织架构`, "系统管理 · 用户管理", st("待校方确认", "warn")],
      ["<b>耗材台账</b>", "易行 · 耗材仓库", `${fmt(L.skus)} SKU / ${fmt(L.stockOrders)} 张出入库单`, `${S.warehouses} 个库房的 SKU 与库存余额以只读历史台账归档导入，便于校方备查`, isStd() ? "历史只读归档" : "实训管理 · 耗材仓库（扩展）", st("待确认", "")],
      ["<b>一卡通流水副本</b>", "易行 · 汇聚副本", `约 ${(L.cardFlows / 10000).toFixed(0)} 万条`, "源头数据在智威一卡通系统，副本不迁移；改为直连智威只读视图按需查询", "—", st("无需迁移", "brand")]
    ];
    const timeline = UI.steps([
      { label: "字段映射", meta: "2026-12 · 样本导出与映射表确认", state: "cur" },
      { label: "试迁移", meta: "2027-01 · 脚本试跑与差异比对" },
      { label: "全量迁移", meta: "2027-02 · 寒假窗口，新旧并行" },
      { label: "切换上线", meta: "2027-03 · 新学期起以新系统为准" },
      { label: "只读核对", meta: "2027-04 · 原平台只读，问题追溯" },
      { label: "原平台停用", meta: `${L.expire} · 合同到期` }
    ]);
    return note(`原平台（${esc(L.vendor)}）合同于 <b>${L.expire}</b> 到期。迁移需在到期前完成并留出不少于一个月的只读核对期。下表中的历史账号数为原平台累计注册数，不代表当前在校规模。`)
      + sec("01", "迁移台账", `<div class="dc-tiles">${tiles.map(t => `<div><b class="num">${t[0]}</b><span>${t[1]}</span><em>${t[2]}</em></div>`).join("")}</div>`
        + table([{ t: "迁移对象", w: 120 }, { t: "来源", w: 120 }, { t: "体量", w: 150 }, "清洗动作", { t: "目标模块", w: 170 }, { t: "状态", w: 96 }], rows))
      + sec("02", "迁移时间线", `<div class="dc-steps">${timeline}</div>`)
      + sec("03", "校验与回退", table([{ t: "环节", w: 140 }, "做法"], [
        ["条数核对", "按表、按年度比对源与目标的记录数，差异逐条输出清单"],
        ["抽样核对", "每类数据随机抽取 200 条，由业务科室人工核对关键字段"],
        ["归属回填复核", `${fmt(L.dirtyRepairOwners)} 条回填结果按楼栋汇总后交总务科确认，无法判定的归入“待确认”分组`],
        ["并行期", "寒假全量迁移后新旧系统并行，新学期第一周以新系统为准，原平台仅查询"],
        ["回退", "原平台在到期前保持只读可用；新系统上线前保留全量备份，可按批次回滚"]
      ]));
  }

  // =========================================================
  // 安全合规
  // =========================================================
  function securityBody() {
    const three = table([{ t: "角色", w: 120 }, "职责", "互斥约束"], [
      ["<b>系统管理员</b>", "组织架构、账号创建、角色分配、业务参数配置", "不能查看和删除审计日志，不能修改安全策略"],
      ["<b>安全保密员</b>", "授权管理、敏感字段加密策略、口令与登录锁定策略", "不能操作业务数据，不能删除日志"],
      ["<b>安全审计员</b>", "查阅全量操作日志、异常行为告警、导出审计报告", "只读权限，独立于另外两类角色；不能兼任"]
    ]);
    const measures = table([{ t: "类别", w: 110 }, { t: "措施", w: 200 }, "软件实现"], [
      ["身份鉴别", "口令策略", "长度不少于 8 位，至少包含大写字母、小写字母、数字、特殊字符中的 3 类；90 天提示更换；不得与最近 5 次重复"],
      ["身份鉴别", "登录失败锁定", "连续 5 次失败锁定账号 15 分钟并记录审计；管理端支持 OA 扫码或短信二次验证"],
      ["身份鉴别", "会话管理", "30 分钟无操作自动退出；同一账号异地登录提醒"],
      ["访问控制", "三员分立 + 角色权限", "功能权限到菜单与按钮；数据权限分全校、专业部、班级三级"],
      ["数据安全", "SM4 敏感字段加密", "身份证号、手机号、家庭住址、心理测评结果加密存储；界面默认脱敏，查看明文需授权并留痕"],
      ["传输安全", "HTTPS", "全站 TLS 1.2 及以上；接口调用签名校验"],
      ["安全审计", "审计日志", "记录登录、查询敏感数据、增删改、导出等操作；留存不少于 180 天；审计员只读，日志写入后不可修改"],
      ["应用安全", "防 SQL 注入", "数据库访问统一使用参数化查询，禁止拼接 SQL"],
      ["应用安全", "防 XSS", "输出统一转义，富文本白名单过滤，启用内容安全策略（CSP）"],
      ["应用安全", "防 CSRF", "写操作校验请求令牌，Cookie 设置 SameSite；文件上传类型白名单与大小限制"]
    ]);
    const boundary = `<div class="dc-two">
      <div class="dc-box"><h4>${icon("checkbox-circle-line")}软件范围内</h4><ul class="dc-ul">
        <li>上表所列应用层安全功能的开发与配置</li><li>配合测评所需的系统说明、数据流向、权限矩阵等材料</li><li>测评发现的应用层问题整改</li></ul></div>
      <div class="dc-box muted"><h4>${icon("forbid-line")}不在软件范围内</h4><ul class="dc-ul">
        <li>第三方等级保护测评及其费用</li><li>WAF、堡垒机、防火墙、日志审计设备等硬件或安全服务</li><li>机房物理环境、网络边界与主机加固</li></ul>
        <p class="dc-small">以上由总包方或学校按项目分工负责。</p></div></div>`;
    return sec("01", "三员分立", three, "参照等保二级要求，系统管理、安全保密、安全审计三类权限分属不同账号，互相制约。")
      + sec("02", "应用层安全措施", measures)
      + sec("03", "范围边界", boundary)
      + `<div class="dc-cta"><div><b>三员管理与审计日志</b><span>在 PC 管理端查看三员账号配置与操作审计记录</span></div><button class="btn primary" data-audit>${icon("file-shield-2-line")}查看审计日志</button></div>`;
  }

  // =========================================================
  // 建设范围（严格对照《建设函附件》7 项 + 双版本/预算边界记录）
  // =========================================================
  const STD_ITEMS = [
    ["1", "学生综合管理子系统", "学生管理、成绩管理、日常管理（请假/德育量化/奖惩）、课程管理、课表管理、班级管理、教师管理、教学评价（8 大模块全齐）", ["pc:stu/list", "pc:edu/course", "pc:edu/teacher", "pc:edu/timetable", "pc:edu/score", "pc:xg/leave"]],
    ["2", "学生实习信息化管理平台", "移动小程序 + PC 统一后台：通知公告、即时通讯（含师生与企业导师）、签到定位、日志管理、在线测评、月度考勤管理、实习考评、校企互动、就业跟踪、毕业生质量报告", ["pc:intern/post", "pc:intern/agreement", "pc:intern/process", "pc:intern/comm", "pc:intern/exam", "pc:intern/report"]],
    ["3", "校园系统集成数据汇集", "数据中台 7 大主数据域 + 运行汇集同步监控；集成优化办公 OA（公文/审批/会议/知识库 + 动态热加载自定义模块）、报修系统、新生报名系统、一卡通、门户网站 5 大子系统及专题可视分析", ["pc:stat/hub", "pc:oa/doc", "pc:oa/builder", "pc:svc/repair", "pc:enroll/apply", "cockpit"]],
    ["4", "财务管理系统", "学校财务全流程管理：收费项目、批次导入（筛选置顶 + 按日/周/月统计）、缴费明细、对账催缴、部门预算与经费报销审批、收支总账与财务报表", ["pc:fee/batch", "pc:fee/budget", "pc:fee/ledger", "pc:fee/recon"]],
    ["5", "软件正版化建设", "全校 128 台办公电脑办公软件正版化授权分发、在线激活核验与资产验收清册导出", ["pc:sys/audit"]],
    ["6", "智慧门户网站升级与运维（5年）", "门户页面设计优化、性能优化、安全防护测评与漏洞修复、安全防护软件更新、5 年日常维护支撑与平台应用技术指导服务", ["portal", "pc:cms/articles", "pc:cms/ops"]],
    ["7", "网络安全等级保护测评及建设", "安全防护体系建设、主机加固、数据保护、监测应急、定级备案、安全管理制度完善、系统/数据库/中间件/应用四层漏洞整改与等保二级初复测", ["pc:sys/audit", "security"]]
  ];
  const OVER_SCOPE = [
    ["企业外部协同账号运维", "取消独立企业 Web 端；日常企业/岗位/协议由校方在统一 PC 后台代维护。若后续企业确需派专人维护，仅在统一后台按企业数据范围赋权开通，明确记录为【不在本期预算范围内】", "预算外选配", ["pc:sys/role", "pc:intern/post"]],
    ["实训管理与耗材仓库", "实训室档案、预约排期、安全准入考试、设备台账与耗材仓库（超出原需求 7 项）", "超纲拓展", ["pc:lab/booking", "pc:lab/stock"]],
    ["心理健康与深度宿舍管理", "心理普测批次/关注名单/干预记录、楼栋床位调整、查寝打分与归寝闸机联动（超出原需求 7 项）", "超纲拓展", ["pc:xg/psy-batch", "pc:dorm/rooms"]],
    ["1+X 证书、技能竞赛与职教上报", "1+X 证书考核台账、技能大赛训练队与获奖库、国家/省职教数据采集标准上报（超出原需求 7 项）", "超纲拓展", ["pc:edu/cert", "pc:edu/contest", "pc:stat/report"]],
    ["门户可视化建站 + VR + AI + 3D/监控/播音大屏", "门户多皮肤拖拽装修、三审三校、专题建站、VR 看校、AI 招生客服、3D 航拍、6 路实景监控与带真人播音配乐宣传片剧场（超出原需求 7 项）", "超纲拓展", ["cockpit", "pc:cms/media", "pc:cms/layout"]]
  ];
  function scopeBody() {
    const std = isStd();
    if (std) {
      return sec("01", "《建设函附件》7 项建设内容清单",
        table([{ t: "序号", w: 54 }, { t: "建设名称", w: 190 }, "建设内容与系统落地", { t: "系统入口", w: 340 }],
          STD_ITEMS.map(r => [`<b class="num">${r[0]}</b>`, `<b>${esc(r[1])}</b>`, esc(r[2]), `<div class="dc-gos">${r[3].map(goBtn).join("")}</div>`])));
    }
    const curBadge = note("当前为 <b>拓展完整版（含超纲规划）</b>：在满足原需求书 7 项的基础上，完整展示展厅 3D/播音宣传片大屏、强可控门户 CMS、实训/心理/宿舍/技能竞赛等拓展规划，侧栏统一标注「扩展」以区分报价范围。", "warn");
    const entPolicy = note("<b>企业端优化与预算边界记录：</b>合作企业不可能长期派专人替学校维护数据，因此<b>取消独立企业 Web 端</b>，将企业资质、岗位、简历录用、三方协议盖章与责任险登记全部整合进统一 PC 管理端「实习就业」，由招就科/系部日常代维护；后续若个别企业确有专人配合维护，仅需在统一后台按单企业数据范围配权限，且明确<b>记录为不在本期预算范围内</b>。", "warn");
    const t1 = sec("01", "《建设函附件》7 项需求标准范围（预算内 · 不超纲版全覆盖）",
      table([{ t: "序号", w: 54 }, { t: "建设名称", w: 190 }, "建设内容与系统落地", { t: "Demo 位置", w: 340 }],
        STD_ITEMS.map(r => [`<b class="num">${r[0]}</b>`, `<b>${esc(r[1])}</b>`, esc(r[2]), `<div class="dc-gos">${r[3].map(goBtn).join("")}</div>`])));
    const t2 = sec("02", "超纲拓展与预算外选配清单（另行评估）",
      table([{ t: "项目", w: 190 }, "范围说明与预算边界", { t: "标识", w: 100 }, { t: "Demo 位置", w: 280 }],
        OVER_SCOPE.map(e => [`<b>${esc(e[0])}</b>`, esc(e[1]), tag(e[2], e[2] === "预算外选配" ? "danger" : "accent"), `<div class="dc-gos">${e[3].map(goBtn).join("")}</div>`])));
    return curBadge + entPolicy + t1 + t2;
  }

  // =========================================================
  // 功能清单（各端独立入口 + 系统 → 业务 → 功能模块明细）
  // =========================================================
  const FEATURE_CATALOG = [
    {
      termKey: "pc",
      termName: "统一 PC 管理端",
      termIcon: "computer-line",
      users: "校领导、职能科室、专业部、班主任、任课教师",
      entryHash: "pc/wb/home",
      summary: "作为 OA 应用单点登录进入，按「职能科室 × 专业部」矩阵划分工作台与三级数据权限，统一承接全校日常业务管理。",
      quickEntries: [
        { label: "工作台首页", hash: "pc/wb/home", target: "pc:wb/home" },
        { label: "办公 OA", hash: "pc/oa/doc", target: "pc:oa/doc" },
        { label: "学生综合管理", hash: "pc/stu/list", target: "pc:stu/list" },
        { label: "教学与师资", hash: "pc/edu/course", target: "pc:edu/course" },
        { label: "实习就业", hash: "pc/intern/batch", target: "pc:intern/batch" },
        { label: "财务管理系统", hash: "pc/fee/batch", target: "pc:fee/batch" },
        { label: "报修系统", hash: "pc/svc/repair", target: "pc:svc/repair" },
        { label: "新生报名", hash: "pc/enroll/apply", target: "pc:enroll/apply" },
        { label: "数据中台", hash: "pc/stat/hub", target: "pc:stat/hub" },
        { label: "门户运维", hash: "pc/cms/articles", target: "pc:cms/articles" },
        { label: "等保与正版化", hash: "pc/sys/audit", target: "pc:sys/audit" }
      ],
      systems: [
        {
          name: "工作台与预警",
          req: "需求第 3 项",
          owner: "全员 / 校级",
          entry: "pc:wb/home",
          modules: [
            { biz: "个人与科室工作台", name: "工作台首页", desc: "聚合个人待办、通知公告、核心运行指标与常用业务入口，按科室和系部视角动态呈现。", go: "pc:wb/home" },
            { biz: "校级风险预警", name: "预警中心", desc: "统一归集假条超期、成绩异常、实习风险与报修超时预警，支持派发处置与闭环跟踪。", go: "pc:wb/alerts" }
          ]
        },
        {
          name: "办公 OA 与自定义模块",
          req: "需求第 3 项",
          owner: "党政办 × 全员",
          entry: "pc:oa/doc",
          modules: [
            { biz: "公文流转", name: "公文管理", desc: "支持校内发文拟稿、核稿会签、领导签批、套红用印及收文签收分发全流程留痕。", go: "pc:oa/doc" },
            { biz: "行政审批", name: "流程与审批中心", desc: "提供用印、用车、采购、教职工请休假等日常行政事项在线发起、多级审批与进度查询。", go: "pc:oa/flow" },
            { biz: "会务协同", name: "会议与日程管理", desc: "支持校级和部门会议发起、参会回执统计、会议纪要归档与个人日程提醒。", go: "pc:oa/meeting" },
            { biz: "会务协同", name: "会议室管理", desc: "维护校内会议室档案与设备配置，可视化展示预约占用时段并避免撞期冲突。", go: "pc:oa/rooms" },
            { biz: "制度沉淀", name: "校内知识库", desc: "按部门分类沉淀校纪校规、办事模板、红头文件与业务制度，支持检索与下载。", go: "pc:oa/kb" },
            { biz: "低代码扩展", name: "自定义模块中心", desc: "支持表单与列表可视化配置，新建业务模块免发版热加载至 PC 侧栏、小程序与门户。", go: "pc:oa/builder" }
          ]
        },
        {
          name: "数据中台与专题分析",
          req: "需求第 3 项",
          owner: "信息中心 × 校级",
          entry: "pc:stat/hub",
          modules: [
            { biz: "系统集成汇集", name: "系统集成数据汇集", desc: "集中监控 OA、一卡通、报修、新生报名、门户 5 大系统数据同步状态、主数据目录与对账质量。", go: "pc:stat/hub" },
            { biz: "专题分析", name: "学生专题分析", desc: "多维度统计各专业部在校生规模、出勤请假、德育量化与奖惩趋势，支持按系部下钻。", go: "pc:stat/xg" },
            { biz: "专题分析", name: "实习专题分析", desc: "汇总顶岗实习上岗率、协议签署率、周记提交率与专业对口情况，辅助实习质量督导。", go: "pc:stat/intern" },
            { biz: "专题分析", name: "报修服务专题", desc: "统计报修工单总量、高频故障区域、平均响应与完工时长及师生满意度趋势。", go: "pc:stat/svc" },
            { biz: "专题分析", name: "实训专题", desc: "分析全校实训室利用率、设备完好率与耗材领用情况。", go: "pc:stat/lab", ext: true },
            { biz: "数据上报", name: "职教数据上报", desc: "按国家与省级中职状态数据采集表口径自动汇总校核并导出上报数据包。", go: "pc:stat/report", ext: true }
          ]
        },
        {
          name: "学生与班级管理",
          req: "需求第 1 项 · 学生综合管理",
          owner: "学生科 × 系部",
          entry: "pc:stu/list",
          modules: [
            { biz: "学籍管理", name: "学籍档案", desc: "维护在校生基础信息、家庭联络与“一人一档”成长全貌，支持多条件筛选、批量导入与导出。", go: "pc:stu/list" },
            { biz: "班级管理", name: "班级管理", desc: "管理全校行政班级花名册、班主任任命、班委设置及班级德育与出勤概况。", go: "pc:stu/class" },
            { biz: "学籍管理", name: "学籍异动", desc: "办理休学、复学、转专业、退学等学籍异动申请、审批与档案状态自动联动更新。", go: "pc:stu/change" },
            { biz: "家校协同", name: "家长绑定", desc: "管理学生监护人微信绑定关系与邀请码发放，支撑假条确认、协议签字与消息触达。", go: "pc:stu/parent" },
            { biz: "成长报告", name: "学业报告单", desc: "按学期自动生成含成绩、德育与考勤的综合学业成长报告并推送家长。", go: "pc:stu/report", ext: true }
          ]
        },
        {
          name: "日常管理（请假 / 德育 / 奖惩）",
          req: "需求第 1 项 · 学生综合管理",
          owner: "学生科 × 系部",
          entry: "pc:xg/leave",
          modules: [
            { biz: "电子假条", name: "请假审批", desc: "承接学生小程序假条申请，按天数自动路由家长确认、班主任及学生科审批并同步门禁放行。", go: "pc:xg/leave" },
            { biz: "电子假条", name: "请假统计", desc: "按专业部、班级与请假事由汇总请假频次和在假人数，及时识别高频请假学生。", go: "pc:xg/leave-stat" },
            { biz: "德育量化", name: "德育量化", desc: "记录学生日常加分与扣分明细，自动核算学期德育总分并同步推送班主任与家长。", go: "pc:xg/moral" },
            { biz: "德育量化", name: "德育统计", desc: "按专业部、班级及量化类别生成德育得分分布与月度对比报表。", go: "pc:xg/moral-stat" },
            { biz: "奖惩管理", name: "奖惩处分", desc: "管理奖学金、优秀学生等荣誉表彰及违纪处分的登记、审批、公示与解除流程。", go: "pc:xg/reward" },
            { biz: "文明班与心理", name: "文明班评比", desc: "按周期汇总班级德育、卫生与纪律积分，自动生成流动红旗与文明班排名。", go: "pc:xg/civil", ext: true },
            { biz: "文明班与心理", name: "心理健康管理", desc: "组织心理健康普测批次、建立分级关注名单并加密留存干预辅导记录。", go: "pc:xg/psy-batch", ext: true },
            { biz: "校园安全", name: "安全隐患随手拍", desc: "汇集师生上报的校园安全隐患照片与位置，联动总务与保卫部门限期整改。", go: "pc:xg/hazard", ext: true }
          ]
        },
        {
          name: "教学与师资管理",
          req: "需求第 1 项 · 学生综合管理",
          owner: "教务科 × 系部",
          entry: "pc:edu/course",
          modules: [
            { biz: "课程管理", name: "课程管理", desc: "维护专业核心课、公共基础课与实训课程库，管理学分、课时、考核方式与开课计划。", go: "pc:edu/course" },
            { biz: "课表管理", name: "课表管理", desc: "支持按班级、教师、教室多视角编排与查询学期周课表，自动校验时间与场地冲突。", go: "pc:edu/timetable" },
            { biz: "课表管理", name: "调停课管理", desc: "处理教师因公或因病发起的调课、代课与停课审批，通过后自动更新师生课表。", go: "pc:edu/adjust" },
            { biz: "场地资源", name: "上课地点管理", desc: "维护教学楼教室与专业场地的容量、多媒体配置及节次空余占用情况。", go: "pc:edu/rooms" },
            { biz: "成绩管理", name: "成绩管理", desc: "支持平时、期中、期末成绩录入与权重折算，自动生成及格率统计、补考名单与成绩单。", go: "pc:edu/score" },
            { biz: "教师管理", name: "教师管理", desc: "建立教职工业务档案、职称资格、双师型认定、授课任务与工作量汇总台账。", go: "pc:edu/teacher" },
            { biz: "教学评价", name: "教学评价", desc: "发起学生评教与同行听评课任务，自动汇总各课程与教师评分排名及教学改进建议。", go: "pc:edu/eval" },
            { biz: "证书与竞赛", name: "1+X 证书与技能竞赛", desc: "管理职业技能等级证书考核台账以及各级技能大赛训练队与获奖成果库。", go: "pc:edu/cert", ext: true }
          ]
        },
        {
          name: "学生实习信息化管理平台",
          req: "需求第 2 项",
          owner: "招就科 × 系部",
          entry: "pc:intern/batch",
          modules: [
            { biz: "实习组织", name: "实习批次", desc: "按学年学期创建顶岗实习批次，设定时间节点、指导教师分组与过程考核标准。", go: "pc:intern/batch" },
            { biz: "校企资源", name: "合作企业（校方代维）", desc: "统一维护合作企业资质、联系人与历年接收记录，由招就科和系部集中代维护。", go: "pc:intern/company" },
            { biz: "岗位双选", name: "岗位与简历录用", desc: "发布实习岗位需求与薪资待遇，管理学生电子简历投递、筛选面试与录用确认。", go: "pc:intern/post" },
            { biz: "协议备案", name: "三方协议与在岗", desc: "跟踪学生、家长、企业、学校四方三方协议签署进度、责任险保单备案及在岗状态。", go: "pc:intern/agreement" },
            { biz: "过程管理", name: "过程与考勤管理", desc: "核查学生地理围栏定位签到、月度考勤汇总与实习周记提交评阅记录，支持异常提醒。", go: "pc:intern/process" },
            { biz: "校企互动", name: "校企通讯与通知", desc: "面向实习批次定向下发通知公告，支持学生、校内导师与企业导师在线即时通讯。", go: "pc:intern/comm" },
            { biz: "在线测评", name: "实习在线测评", desc: "发布岗位安全规范与职业素养在线测评题库，自动判分并留存实习生达标档案。", go: "pc:intern/exam" },
            { biz: "考核评价", name: "实习考评", desc: "综合考勤、周记、企业导师评分与校内导师评价，按权重核算学生最终实习成绩。", go: "pc:intern/eval" },
            { biz: "就业服务", name: "就业跟踪", desc: "登记毕业生就业去向、升学情况、起薪区间与专业对口率，支持后续跟踪回访。", go: "pc:intern/destination" },
            { biz: "质量报告", name: "毕业生质量报告", desc: "基于实习与就业数据自动汇总生成年度毕业生就业质量统计图表与分析报告。", go: "pc:intern/report" },
            { biz: "智能预警", name: "AI 风险队列", desc: "自动识别实习周记中的异常关键词与雷同文本，推送指导老师优先核查。", go: "pc:intern/risk", ext: true }
          ]
        },
        {
          name: "财务管理系统",
          req: "需求第 4 项",
          owner: "财务科",
          entry: "pc:fee/batch",
          modules: [
            { biz: "收费配置", name: "收费项目", desc: "配置学费、住宿费、教材费、保险费等标准收费项目、适用年级与减免政策。", go: "pc:fee/items" },
            { biz: "收缴统计", name: "批次导入与按日统计", desc: "支持分批导入应缴名单、按条件筛选置顶核对，并自动按日、周、月汇总实收进度。", go: "pc:fee/batch" },
            { biz: "收缴明细", name: "缴费明细", desc: "逐笔查询学生缴费状态、支付渠道、票据编号与减免记录，支持单据打印与明细导出。", go: "pc:fee/detail" },
            { biz: "对账催缴", name: "对账催缴", desc: "自动比对银行及一卡通流水与应收台账，识别欠费名单并向家长端一键推送提醒。", go: "pc:fee/recon" },
            { biz: "预算报销", name: "部门预算与报销审批", desc: "编制各科室及专业部年度经费预算，线上审批经费报销并实时扣减对应预算余额。", go: "pc:fee/budget" },
            { biz: "总账报表", name: "财务收支总账与报表", desc: "由收费与报销业务自动生成记账凭证归入收支总账，输出财务收支月报与年度汇总表。", go: "pc:fee/ledger" }
          ]
        },
        {
          name: "报修系统",
          req: "需求第 3 项 · 优化接管",
          owner: "总务科",
          entry: "pc:svc/repair",
          modules: [
            { biz: "报修调度", name: "报修工单", desc: "承接师生小程序提交的故障报修，完成审核派单、维修进度跟踪、完工核验与历史工单检索。", go: "pc:svc/repair" },
            { biz: "派单配置", name: "派单规则", desc: "按报修区域（教学区/宿舍区/实训区）与故障工种配置自动派单策略及超时升级时限。", go: "pc:svc/rule" },
            { biz: "班组管理", name: "维修人员", desc: "维护水电、木工、空调、网络等维修班组人员档案、排班状态与在手负荷。", go: "pc:svc/staff" },
            { biz: "质量统计", name: "满意度统计", desc: "汇总师生完工评价星级、维修人员绩效得分与高频报修设施分析。", go: "pc:svc/satisfaction" }
          ]
        },
        {
          name: "新生报名系统",
          req: "需求第 3 项 · 优化接管",
          owner: "招就科",
          entry: "pc:enroll/apply",
          modules: [
            { biz: "招生计划", name: "招生计划", desc: "设置各年度、各专业及培养层次（三二分段/中职三年等）的招生名额与报考条件。", go: "pc:enroll/plan" },
            { biz: "报名审核", name: "报名登记与审核", desc: "承接小程序免登录提交的新生报名信息，完成资格初审、黑名单核验与专业调剂。", go: "pc:enroll/apply" },
            { biz: "生源管理", name: "生源学校库", desc: "维护区域生源初中档案、联系教师与历年输送生源统计，辅助招生宣传精准覆盖。", go: "pc:enroll/schools" },
            { biz: "录取报到", name: "录取通知与报到", desc: "批量签发电子录取通知书，跟踪新生预报到进度并在开学后一键转入学籍档案。", go: "pc:enroll/admit" }
          ]
        },
        {
          name: "智慧门户运维",
          req: "需求第 6 项 · 5 年运维",
          owner: "党政办 × 信息中心",
          entry: "pc:cms/articles",
          modules: [
            { biz: "内容发布", name: "新闻与公示发布", desc: "提供校园新闻、通知公告与政务公示的富文本编辑、敏感词预检、定时发布与撤稿管理。", go: "pc:cms/articles" },
            { biz: "栏目维护", name: "栏目与导航维护", desc: "管理官网顶部导航树与二级子栏目启停排序，对长期未更新栏目自动发出停更预警。", go: "pc:cms/nav" },
            { biz: "对外信息", name: "专业部与办事指南", desc: "维护五大专业部简介、特色专业目录以及面向师生家长的在线办事流程指引。", go: "pc:cms/depts" },
            { biz: "入口配置", name: "通道与站点配置", desc: "配置官网快速业务入口通道、统一身份认证跳转地址及站点基础信息。", go: "pc:cms/channels" },
            { biz: "安全运维", name: "安全与5年运维", desc: "记录门户漏洞扫描修复、性能监测告警、安全防护软件更新及 5 年日常运维服务台账。", go: "pc:cms/ops" },
            { biz: "可视化建站", name: "首页装修与控屏", desc: "支持多皮肤可视化拖拽装修、三审三校、专题建站以及展厅宣传片和大屏内容总控。", go: "pc:cms/layout", ext: true }
          ]
        },
        {
          name: "系统管理、等保与正版化",
          req: "需求第 5 / 7 项",
          owner: "信息中心",
          entry: "pc:sys/audit",
          modules: [
            { biz: "主数据底座", name: "组织架构", desc: "与 OA 同步全校职能科室、专业部与教研室层级树，作为全平台统一主数据源头。", go: "pc:sys/org" },
            { biz: "主数据底座", name: "用户管理", desc: "维护教职工、学生及系统账号生命周期，支持账号启停、口令重置与登录锁定解除。", go: "pc:sys/user" },
            { biz: "权限控制", name: "角色权限", desc: "配置细粒度菜单与按钮操作权限，按科室岗位精准授权并落实三员分立互斥约束。", go: "pc:sys/role" },
            { biz: "权限控制", name: "数据权限", desc: "定义全校、专业部、班级三级数据可见边界，保障跨部门数据访问安全隔离。", go: "pc:sys/scope" },
            { biz: "基础参数", name: "学年学期", desc: "设置当前学年、学期起止日期、教学周历与节假日安排，驱动课表与考勤周期计算。", go: "pc:sys/term" },
            { biz: "基础参数", name: "数据字典", desc: "统一维护专业代码、请假类型、报修类别、收费科目等全局标准编码表。", go: "pc:sys/dict" },
            { biz: "合规与正版化", name: "三员·等保与128台正版化", desc: "集中管理三员分立账号、180 天不可篡改审计日志、等保二级整改台账及 128 台正版化激活清册。", go: "pc:sys/audit" }
          ]
        },
        {
          name: "宿舍与实训管理",
          req: "拓展规划",
          owner: "学生科 / 实训中心",
          entry: "pc:dorm/rooms",
          ext: true,
          modules: [
            { biz: "宿舍管理", name: "楼栋床位与归寝考勤", desc: "管理学生宿舍楼栋房间、床位调配、查寝打分、优秀宿舍评比与闸机归寝异常联动。", go: "pc:dorm/rooms", ext: true },
            { biz: "实训与仓库", name: "实训预约与耗材库存", desc: "支持实训室档案、排期预约、安全准入考试、设备台账及多仓库耗材入出库盘点。", go: "pc:lab/booking", ext: true }
          ]
        }
      ]
    },
    {
      termKey: "mp",
      termName: "微信小程序（移动五端 + 新生报名）",
      termIcon: "smartphone-line",
      users: "学生、教职工、家长、企业导师、维修工、报考新生",
      entryHash: "mp/student",
      summary: "统一校园小程序，按微信身份自动切换角色工作台；未登录态直接开放新生在线报名入口，所有写操作与 PC 端和驾驶舱实时联动。",
      quickEntries: [
        { label: "学生端入口", hash: "mp/student", target: "mp:student" },
        { label: "教师端入口", hash: "mp/teacher", target: "mp:teacher" },
        { label: "家长端入口", hash: "mp/parent", target: "mp:parent" },
        { label: "企业导师端入口", hash: "mp/mentor", target: "mp:mentor" },
        { label: "维修工端入口", hash: "mp/worker", target: "mp:worker" },
        { label: "新生报名（免登录）", hash: "mp/enroll", target: "mp:enroll" }
      ],
      systems: [
        {
          name: "学生端小程序",
          req: "需求第 1 / 2 / 3 项",
          owner: "在校学生",
          entry: "mp:student",
          modules: [
            { biz: "日常校园", name: "首页与电子身份码", desc: "展示今日课表、校园通知、个人待办及动态刷新的校内门禁与消费电子身份码。", go: "mp:student" },
            { biz: "学工日常", name: "在线请假", desc: "手机端发起病/事假申请并上传佐证，实时查看家长确认、班主任审批及门禁放行状态。", go: "mp:student" },
            { biz: "教学服务", name: "课表与成绩查询", desc: "按教学周查看个人课表与上课地点，按学期查询各科考试成绩、学分及补考结果。", go: "mp:student" },
            { biz: "校园生活", name: "一卡通查询", desc: "直连智威一卡通数据，随时查看校园卡余额、食堂与超市消费流水及卡状态。", go: "mp:student" },
            { biz: "后勤服务", name: "在线报修", desc: "拍摄宿舍或教室故障现场一键报修，跟踪维修人员接单进度并在完工后评分。", go: "mp:student" },
            { biz: "学工日常", name: "德育日常", desc: "随时查阅个人学期德育量化加扣分明细及各类奖惩记录。", go: "mp:student" },
            { biz: "顶岗实习", name: "实习管理与定位打卡", desc: "在岗期间完成地理围栏签到打卡、实习周记提交、岗位投递及三方协议确认。", go: "mp:student" },
            { biz: "顶岗实习", name: "实习在线测评与校企通讯", desc: "手机端完成岗位安全规范在线测评，并与校内指导老师、企业导师即时沟通。", go: "mp:student" },
            { biz: "学习成长", name: "教学评价与电子简历", desc: "对本学期任课教师开展线上评教，并在线编辑维护求职电子简历。", go: "mp:student" },
            { biz: "拓展服务", name: "心理普测、安全准入与随手拍", desc: "支持学生参与心理普测问卷、实训室安全准入考试及校园安全隐患随手拍上报。", go: "mp:student", ext: true }
          ]
        },
        {
          name: "教师端小程序",
          req: "需求第 1 / 2 / 3 项",
          owner: "全体教职工 / 班主任",
          entry: "mp:teacher",
          modules: [
            { biz: "移动办公", name: "OA 协同办公", desc: "随时处理公文签批、行政流程审批、公文签收转发、会议日程及动态加载的自定义应用。", go: "mp:teacher" },
            { biz: "教学助手", name: "课表、成绩与调停课", desc: "手机端查询个人课表、录入课程成绩、提交调停课申请及查看评教结果统计。", go: "mp:teacher" },
            { biz: "班主任工作", name: "假条审批、德育与实习跟进", desc: "按班主任身份授权展示本班假条审批、德育量化录入及实习生异常跟进处置。", go: "mp:teacher" },
            { biz: "校园通用与岗位", name: "在线报修、校企通讯与岗位扩展", desc: "支持教职工报修与校企沟通；具后勤或财务岗位授权时自动显示报修派单与收缴统计。", go: "mp:teacher" }
          ]
        },
        {
          name: "家长端小程序",
          req: "需求第 1 / 2 / 4 项",
          owner: "学生监护人",
          entry: "mp:parent",
          modules: [
            { biz: "家校知情", name: "在校动态与考勤查看", desc: "实时掌握孩子当日入校、请假离校闸机通行动态及日常考勤记录。", go: "mp:parent" },
            { biz: "在线确认", name: "假条确认与三方协议签字", desc: "在线核实并确认孩子请假申请，审阅安全条款并完成实习三方协议微信签字。", go: "mp:parent" },
            { biz: "学业德育", name: "成绩与德育查看", desc: "同步查阅孩子各学期成绩单、德育加扣分记录及班主任推送通知。", go: "mp:parent" },
            { biz: "缴费充值", name: "在线缴费与一卡通充值", desc: "查看待缴学杂费账单并完成缴费，支持校园卡快捷充值及一键联系班主任。", go: "mp:parent" }
          ]
        },
        {
          name: "企业导师端小程序",
          req: "需求第 2 项",
          owner: "合作企业带教导师",
          entry: "mp:mentor",
          modules: [
            { biz: "在岗带教", name: "实习生名单与考勤核查", desc: "查看分配至本企业的在岗实习生花名册、每日打卡出勤及迟到未到岗统计。", go: "mp:mentor" },
            { biz: "过程评价", name: "周记评阅、考评打分与校企通讯", desc: "在线批阅实习周记、填写岗位考核评分，并通过校企通讯随时对接学校指导教师。", go: "mp:mentor" },
            { biz: "协议与异常", name: "三方协议签章与异常上报", desc: "在线电子签章确认三方协议，遇未到岗或安全异常可一键上报学校预警。", go: "mp:mentor" }
          ]
        },
        {
          name: "维修工端小程序",
          req: "需求第 3 项 · 报修系统",
          owner: "总务科维修班组",
          entry: "mp:worker",
          modules: [
            { biz: "工单执行", name: "待接单 / 维修中 / 已完工处置", desc: "实时接收总务派单并一键接单，支持现场拍照、登记耗材用量与扫码确认完工。", go: "mp:worker" }
          ]
        },
        {
          name: "新生在线报名（免登录）",
          req: "需求第 3 项 · 新生报名",
          owner: "报考初中毕业生及家长",
          entry: "mp:enroll",
          modules: [
            { biz: "招生报名", name: "免登录报名登记与录取查询", desc: "无需注册账号即可浏览专业计划、填报个人志愿信息提交审核并查询电子录取状态。", go: "mp:enroll" }
          ]
        }
      ]
    },
    {
      termKey: "portal",
      termName: "智慧门户网站",
      termIcon: "global-line",
      users: "社会公众、报考学生家长、全校师生",
      entryHash: "portal",
      summary: "学校对外官方网站升级与 5 年持续安全运维，支持 PC 浏览器与手机端自适应浏览，并与 PC 门户运维后台实时同源发布。",
      quickEntries: [
        { label: "官网首页", hash: "portal", target: "portal" },
        { label: "新闻与公示", hash: "portal/news", target: "portal:news" },
        { label: "学校概况", hash: "portal/about", target: "portal:about" },
        { label: "专业部与专业介绍", hash: "portal/majors", target: "portal:majors" },
        { label: "招生入口", hash: "portal/admission", target: "portal:admission" },
        { label: "办事指南", hash: "portal/guide", target: "portal:guide" },
        { label: "手机端自适应预览", hash: "portal/mobile", target: "portal:mobile" }
      ],
      systems: [
        {
          name: "学校官方网站（PC + 手机自适应）",
          req: "需求第 6 项",
          owner: "党政办 × 信息中心",
          entry: "portal",
          modules: [
            { biz: "信息公开", name: "首页轮播与新闻公示", desc: "集中呈现校园风貌轮播、校园新闻、通知公告与政务公示，支持按栏目检索阅读。", go: "portal:news" },
            { biz: "办学展示", name: "学校概况与专业部介绍", desc: "展示学校办学成果、五大专业部特色、26 个专业培养方向与实训条件。", go: "portal:majors" },
            { biz: "招生与服务", name: "招生专栏与办事指南", desc: "提供招生简章查阅、新生在线报名直达入口以及师生家长常用事务办理指引。", go: "portal:admission" },
            { biz: "校内导航", name: "快速通道与统一认证", desc: "汇聚 OA、PC 管理端、小程序、领导驾驶舱等校内系统入口并支持统一身份认证跳转。", go: "portal:channels" },
            { biz: "移动适配", name: "手机端响应式访问", desc: "面向手机浏览器自动重排导航与版面，确保家长与考生在移动端流畅浏览。", go: "portal:mobile" },
            { biz: "拓展体验", name: "VR 看校与 AI 招生问答", desc: "提供 360 度校园实景漫游与基于校本知识库的 7×24 小时智能招生咨询。", go: "portal:vr", ext: true }
          ]
        }
      ]
    },
    {
      termKey: "cockpit",
      termName: "领导驾驶舱",
      termIcon: "tv-2-line",
      users: "校领导、职能科室及专业部负责人",
      entryHash: "cockpit",
      summary: "依托校园数据中台汇聚 5 大系统与核心业务数据，面向校领导提供全校综合态势及教学、实习、校园服务多专题可视化分析。",
      quickEntries: [
        { label: "综合总览大屏", hash: "cockpit", target: "cockpit" },
        { label: "教学与课程专题", hash: "cockpit/teach", target: "cockpit:teach" },
        { label: "实习与就业专题", hash: "cockpit/intern", target: "cockpit:intern" },
        { label: "校园服务与德育专题", hash: "cockpit/safety", target: "cockpit:safety" }
      ],
      systems: [
        {
          name: "数据中台可视分析驾驶舱",
          req: "需求第 3 项 · 数据汇集与分析",
          owner: "校领导 × 信息中心",
          entry: "cockpit",
          modules: [
            { biz: "校级总览", name: "智慧校园综合总览", desc: "实时汇总全校师生规模、今日出勤、5 大集成系统数据汇集状态与待处置预警态势。", go: "cockpit" },
            { biz: "教学运行", name: "教学与课程运行专题", desc: "可视化监测各专业部开课进度、课表执行、成绩合格率趋势与教学评价分布。", go: "cockpit:teach" },
            { biz: "实习就业", name: "实习与就业服务专题", desc: "呈现合作企业区域分布、顶岗实习在岗率、三方协议签署进度及毕业生就业去向结构。", go: "cockpit:intern" },
            { biz: "学工后勤", name: "校园服务与德育专题", desc: "动态汇总请假在校分布、德育量化趋势、报修工单响应时效与高频校园预警。", go: "cockpit:safety" },
            { biz: "展厅拓展", name: "3D 航拍、监控物联与迎宾剧场", desc: "支持展厅大屏 3D 校园漫游、6 路实景监控预览及带播音配乐的宣传片轮播。", go: "cockpit:theater", ext: true }
          ]
        }
      ]
    }
  ];

  function getFilteredCatalog(termFilter, kw) {
    const std = isStd();
    const q = (kw || "").trim().toLowerCase();
    return FEATURE_CATALOG
      .filter(t => termFilter === "all" || t.termKey === termFilter)
      .map(t => {
        const systems = t.systems
          .filter(sys => !(std && sys.ext))
          .map(sys => {
            const modules = sys.modules
              .filter(m => !(std && m.ext))
              .filter(m => !q || (sys.name + " " + sys.req + " " + sys.owner + " " + m.biz + " " + m.name + " " + m.desc).toLowerCase().includes(q));
            return { ...sys, modules };
          })
          .filter(sys => sys.modules.length > 0);
        return { ...t, systems };
      })
      .filter(t => t.systems.length > 0);
  }

  function renderFeatureListHtml(termFilter, kw) {
    const std = isStd();
    const groups = getFilteredCatalog(termFilter, kw);
    if (!groups.length) {
      return `<div class="dc-empty-res">${icon("search-line")}<span>未找到匹配“${esc(kw)}”的系统或功能模块，请尝试其他关键词。</span></div>`;
    }
    return groups.map(g => {
      const modCount = g.systems.reduce((sum, s) => sum + s.modules.length, 0);
      return `<div class="dc-term-group">
        <div class="dc-term-hd">
          <div class="dc-term-hd-l">${icon(g.termIcon)}<h3>${esc(g.termName)}</h3><span class="dc-term-cnt">${g.systems.length} 个系统 · ${modCount} 个功能模块</span></div>
          <div class="dc-term-hd-r">
            <button class="dc-go" data-go="${esc(g.termKey === "pc" ? "pc:wb/home" : g.termKey === "mp" ? "mp:student" : g.termKey)}">${icon("arrow-right-up-line")}进入${esc(g.termName.replace(/（.*）/, ""))}</button>
            <a class="dc-open-new" href="${esc(entryUrl(g.entryHash))}" target="_blank" rel="noopener">${icon("external-link-line")}新窗口打开</a>
          </div>
        </div>
        ${g.systems.map(sys => {
          const rows = sys.modules.map(m => {
            const hash = targetHash(m.go);
            const url = entryUrl(hash);
            return [
              `<span class="dc-biz-cell">${esc(m.biz)}</span>`,
              `<b>${esc(m.name)}</b>${!std && m.ext ? " " + ext() : ""}`,
              esc(m.desc),
              `<div class="dc-mod-act"><button class="dc-go" data-go="${esc(m.go)}">${icon("arrow-right-up-line")}进入查看</button><a class="dc-open-ico" href="${esc(url)}" target="_blank" rel="noopener" title="新窗口打开：${esc(url)}">${icon("external-link-line")}</a></div>`
            ];
          });
          return `<div class="dc-sys-card">
            <div class="dc-sys-hd">
              <div class="dc-sys-hd-l">
                <h4>${esc(sys.name)}</h4>
                ${tag(sys.req, sys.ext ? "accent" : "brand")}
                <span class="dc-sys-owner">使用/负责：${esc(sys.owner)}</span>
              </div>
              <div class="dc-sys-hd-r">
                <span class="dc-sys-cnt">${sys.modules.length} 项功能</span>
                <button class="dc-go" data-go="${esc(sys.entry)}">${icon("link")}直达本系统</button>
              </div>
            </div>
            ${table([{ t: "对应业务", w: 138 }, { t: "功能模块", w: 178 }, "功能简介", { t: "访问入口", w: 146 }], rows)}
          </div>`;
        }).join("")}
      </div>`;
    }).join("");
  }

  function featuresBody() {
    const std = isStd();
    const allGroups = getFilteredCatalog("all", "");
    const sysTotal = allGroups.reduce((sum, g) => sum + g.systems.length, 0);
    const modTotal = allGroups.reduce((sum, g) => sum + g.systems.reduce((s2, sys) => s2 + sys.modules.length, 0), 0);

    const entryCards = `<div class="dc-entry-grid">${FEATURE_CATALOG.map(t => {
      const url = entryUrl(t.entryHash);
      const goKey = t.termKey === "pc" ? "pc:wb/home" : t.termKey === "mp" ? "mp:student" : t.termKey;
      return `<div class="dc-entry-card">
        <div class="dc-entry-hd">
          <div class="dc-entry-ico">${icon(t.termIcon)}</div>
          <div class="dc-entry-meta">
            <h3>${esc(t.termName)}</h3>
            <span>面向对象：${esc(t.users)}</span>
          </div>
        </div>
        <p class="dc-entry-desc">${esc(t.summary)}</p>
        <div class="dc-url-box">
          <a class="dc-url-text" href="${esc(url)}" target="_blank" rel="noopener" title="${esc(url)}">${icon("link")}<span>${esc(url)}</span></a>
          <div class="dc-url-ops">
            <button class="dc-mini-btn primary" data-go="${esc(goKey)}">${icon("arrow-right-up-line")}进入</button>
            <a class="dc-mini-btn" href="${esc(url)}" target="_blank" rel="noopener">${icon("external-link-line")}新窗</a>
            <button class="dc-mini-btn" data-copy-url="${esc(t.entryHash)}" data-copy-label="${esc(t.termName)}">${icon("file-copy-2-line")}复制</button>
          </div>
        </div>
        <div class="dc-sub-links">
          <span class="dc-sub-lbl">快捷直达：</span>
          ${t.quickEntries.map(q => `<a class="dc-sub-a" href="${esc(entryUrl(q.hash))}" data-go="${esc(q.target)}" title="${esc(entryUrl(q.hash))}">${esc(q.label)}</a>`).join("")}
        </div>
      </div>`;
    }).join("")}</div>`;

    const summary = `<div class="dc-sum">
      <div><span>覆盖终端</span><b class="num">4 端</b><em>PC 管理端 / 微信小程序 / 门户 / 驾驶舱</em></div>
      <div><span>业务系统</span><b class="num">${sysTotal} 个</b><em>${std ? "对照《建设函附件》7 项建设内容" : "含标准 7 项与拓展规划"}</em></div>
      <div><span>功能模块</span><b class="num">${modTotal} 项</b><em>覆盖教学、学工、实习、财务与后勤</em></div>
      <div><span>${std ? "访问方式" : "当前版本口径"}</span><b>${std ? "多端独立入口" : "拓展完整版"}</b><em>各端均支持独立链接直达</em></div>
    </div>`;

    const toolbar = `<div class="dc-flt-bar">
      <div class="dc-flt-tabs">
        <button class="dc-flt-tab on" data-term="all">全部端（${modTotal}）</button>
        ${allGroups.map(g => {
          const c = g.systems.reduce((s, x) => s + x.modules.length, 0);
          return `<button class="dc-flt-tab" data-term="${g.termKey}">${icon(g.termIcon)}${esc(g.termName.replace(/（.*）/, ""))}（${c}）</button>`;
        }).join("")}
      </div>
      <div class="dc-flt-search">${icon("search-line")}<input type="search" data-feat-q placeholder="搜索系统、对应业务或功能模块…"></div>
    </div>`;

    const deptSplits = [
      {
        name: "学生科专项演示",
        scope: "学籍档案 · 班级管理 · 电子请假 · 德育量化 · 奖惩处分",
        frontHash: "mp/student/s-leave",
        frontGo: "mp:student/s-leave",
        frontDesc: "覆盖学生、班主任与家长三类移动端日常高频场景，点击直达对应小程序界面。",
        frontItems: [
          { label: "学生 · 在线请假", hash: "mp/student/s-leave", target: "mp:student/s-leave" },
          { label: "学生 · 德育日常", hash: "mp/student/s-dorm", target: "mp:student/s-dorm" },
          { label: "班主任 · 假条审批", hash: "mp/teacher/t-leave", target: "mp:teacher/t-leave" },
          { label: "班主任 · 德育录入", hash: "mp/teacher/t-moral", target: "mp:teacher/t-moral" },
          { label: "家长 · 假条确认", hash: "mp/parent/p-leaves", target: "mp:parent/p-leaves" },
          { label: "家长 · 在校考勤", hash: "mp/parent/p-attend", target: "mp:parent/p-attend" },
          { label: "家长 · 德育查看", hash: "mp/parent/p-moral", target: "mp:parent/p-moral" }
        ],
        backHash: "pc/@xg/xg/leave",
        backGo: "pc:@xg/xg/leave",
        backDesc: "点击自动切换为「学生科」专属后台视角，左侧菜单仅保留学生科管辖模块。",
        backItems: [
          { label: "学籍档案", hash: "pc/@xg/stu/list", target: "pc:@xg/stu/list" },
          { label: "班级管理", hash: "pc/@xg/stu/class", target: "pc:@xg/stu/class" },
          { label: "学籍异动", hash: "pc/@xg/stu/change", target: "pc:@xg/stu/change" },
          { label: "家长绑定", hash: "pc/@xg/stu/parent", target: "pc:@xg/stu/parent" },
          { label: "请假审批", hash: "pc/@xg/xg/leave", target: "pc:@xg/xg/leave" },
          { label: "请假统计", hash: "pc/@xg/xg/leave-stat", target: "pc:@xg/xg/leave-stat" },
          { label: "德育量化", hash: "pc/@xg/xg/moral", target: "pc:@xg/xg/moral" },
          { label: "德育统计", hash: "pc/@xg/xg/moral-stat", target: "pc:@xg/xg/moral-stat" },
          { label: "奖惩处分", hash: "pc/@xg/xg/reward", target: "pc:@xg/xg/reward" },
          { label: "学生专题分析", hash: "pc/@xg/stat/xg", target: "pc:@xg/stat/xg" },
          { label: "预警中心", hash: "pc/@xg/wb/alerts", target: "pc:@xg/wb/alerts" }
        ]
      },
      {
        name: "招就科专项演示",
        scope: "顶岗实习全流程 · 就业跟踪与质量报告 · 新生报名与录取",
        frontHash: "mp/enroll",
        frontGo: "mp:enroll",
        frontDesc: "覆盖新生免登录报名、学生实习过程、企业导师带教与家长三方签字全移动场景。",
        frontItems: [
          { label: "新生 · 免登录报名", hash: "mp/enroll", target: "mp:enroll" },
          { label: "学生 · 实习与打卡", hash: "mp/student/s-intern", target: "mp:student/s-intern" },
          { label: "学生 · 岗位双选", hash: "mp/student/s-jobs", target: "mp:student/s-jobs" },
          { label: "学生 · 实习周记", hash: "mp/student/s-diary", target: "mp:student/s-diary" },
          { label: "学生 · 实习测评", hash: "mp/student/s-intern-exam", target: "mp:student/s-intern-exam" },
          { label: "学生 · 校企通讯", hash: "mp/student/s-intern-im", target: "mp:student/s-intern-im" },
          { label: "企业导师 · 在岗考勤", hash: "mp/mentor/m-attend", target: "mp:mentor/m-attend" },
          { label: "企业导师 · 周记评阅", hash: "mp/mentor/m-diary", target: "mp:mentor/m-diary" },
          { label: "企业导师 · 考评打分", hash: "mp/mentor/m-assess", target: "mp:mentor/m-assess" },
          { label: "企业导师 · 三方协议", hash: "mp/mentor/m-agree", target: "mp:mentor/m-agree" },
          { label: "家长 · 三方协议签字", hash: "mp/parent/p-agree", target: "mp:parent/p-agree" }
        ],
        backHash: "pc/@zjc/intern/post",
        backGo: "pc:@zjc/intern/post",
        backDesc: "点击自动切换为「招生就业科」专属后台视角，左侧菜单仅保留实习就业与招生模块。",
        backItems: [
          { label: "实习批次", hash: "pc/@zjc/intern/batch", target: "pc:@zjc/intern/batch" },
          { label: "合作企业", hash: "pc/@zjc/intern/company", target: "pc:@zjc/intern/company" },
          { label: "岗位与简历录用", hash: "pc/@zjc/intern/post", target: "pc:@zjc/intern/post" },
          { label: "三方协议与在岗", hash: "pc/@zjc/intern/agreement", target: "pc:@zjc/intern/agreement" },
          { label: "过程与考勤管理", hash: "pc/@zjc/intern/process", target: "pc:@zjc/intern/process" },
          { label: "校企通讯与通知", hash: "pc/@zjc/intern/comm", target: "pc:@zjc/intern/comm" },
          { label: "实习在线测评", hash: "pc/@zjc/intern/exam", target: "pc:@zjc/intern/exam" },
          { label: "实习考评", hash: "pc/@zjc/intern/eval", target: "pc:@zjc/intern/eval" },
          { label: "就业跟踪", hash: "pc/@zjc/intern/destination", target: "pc:@zjc/intern/destination" },
          { label: "毕业生质量报告", hash: "pc/@zjc/intern/report", target: "pc:@zjc/intern/report" },
          { label: "招生计划", hash: "pc/@zjc/enroll/plan", target: "pc:@zjc/enroll/plan" },
          { label: "报名登记与审核", hash: "pc/@zjc/enroll/apply", target: "pc:@zjc/enroll/apply" },
          { label: "生源学校库", hash: "pc/@zjc/enroll/schools", target: "pc:@zjc/enroll/schools" },
          { label: "录取通知与报到", hash: "pc/@zjc/enroll/admit", target: "pc:@zjc/enroll/admit" }
        ]
      }
    ];

    const deptCards = `<div class="dc-dept-grid">${deptSplits.map(d => {
      const fUrl = entryUrl(d.frontHash);
      const bUrl = entryUrl(d.backHash);
      return `<div class="dc-dept-card">
        <div class="dc-dept-hd">
          <div>
            <h3>${esc(d.name)}</h3>
            <span>${esc(d.scope)}</span>
          </div>
          ${tag("前端 + 后端拆分", "brand")}
        </div>
        <div class="dc-dept-block">
          <div class="dc-dept-subhd">
            <b>${icon("smartphone-line")}前端演示（微信小程序）</b>
            <div class="dc-url-ops">
              <button class="dc-mini-btn primary" data-go="${esc(d.frontGo)}">${icon("arrow-right-up-line")}进入前端</button>
              <a class="dc-mini-btn" href="${esc(fUrl)}" target="_blank" rel="noopener">${icon("external-link-line")}新窗</a>
              <button class="dc-mini-btn" data-copy-url="${esc(d.frontHash)}" data-copy-label="${esc(d.name)}前端">${icon("file-copy-2-line")}复制</button>
            </div>
          </div>
          <p class="dc-dept-desc">${esc(d.frontDesc)}</p>
          <div class="dc-sub-links dc-dept-links">
            ${d.frontItems.map(it => `<a class="dc-sub-a" href="${esc(entryUrl(it.hash))}" data-go="${esc(it.target)}" title="${esc(entryUrl(it.hash))}">${esc(it.label)}</a>`).join("")}
          </div>
        </div>
        <div class="dc-dept-block">
          <div class="dc-dept-subhd">
            <b>${icon("computer-line")}后端演示（PC 管理端 · 专属科室视角）</b>
            <div class="dc-url-ops">
              <button class="dc-mini-btn primary" data-go="${esc(d.backGo)}">${icon("arrow-right-up-line")}进入后端</button>
              <a class="dc-mini-btn" href="${esc(bUrl)}" target="_blank" rel="noopener">${icon("external-link-line")}新窗</a>
              <button class="dc-mini-btn" data-copy-url="${esc(d.backHash)}" data-copy-label="${esc(d.name)}后端">${icon("file-copy-2-line")}复制</button>
            </div>
          </div>
          <p class="dc-dept-desc">${esc(d.backDesc)}</p>
          <div class="dc-sub-links dc-dept-links">
            ${d.backItems.map(it => `<a class="dc-sub-a" href="${esc(entryUrl(it.hash))}" data-go="${esc(it.target)}" title="${esc(entryUrl(it.hash))}">${esc(it.label)}</a>`).join("")}
          </div>
        </div>
      </div>`;
    }).join("")}</div>`;

    return sec("01", "各端独立访问入口", entryCards, "统一 PC 管理端、微信小程序、智慧门户网站与领导驾驶舱均提供独立访问地址，支持直接跳转、新窗口打开或复制链接。")
      + sec("02", "科室专项演示（学生科 / 招就科 · 前端 + 后端）", deptCards, "将学生科与招就科拆分为独立的「前端小程序」与「后端 PC 专属视角」演示入口，点击任意功能模块即可直达对应界面。")
      + sec("03", "业务系统与功能模块明细", summary + toolbar + `<div data-feat-list>${renderFeatureListHtml("all", "")}</div>`, "汇总各终端下属业务系统及功能模块清单，支持按终端筛选与关键词检索，并可点击右侧入口进入对应页面。");
  }

  function bindFeatures(el) {
    let curTerm = "all";
    let curKw = "";
    const listEl = $("[data-feat-list]", el);
    const refreshList = () => { listEl.innerHTML = renderFeatureListHtml(curTerm, curKw); };
    on(el, "click", ".dc-flt-tab", (e, b) => {
      curTerm = b.dataset.term || "all";
      $$(".dc-flt-tab", el).forEach(x => x.classList.toggle("on", x === b));
      refreshList();
    });
    const inp = $("[data-feat-q]", el);
    if (inp) inp.addEventListener("input", () => { curKw = inp.value; refreshList(); });
  }

  // =========================================================
  // 三方对标（内部）
  // =========================================================
  function compareBody() {
    const rows = [
      ["部署方式", "多租户 SaaS 租用，合同 2027-05 到期", "本地部署，前端多套框架并存", "学校私有化部署，交付源代码"],
      ["数据归属与扩展", "数据存储在厂商平台，定制需厂商排期", "数据在本地，改造成本较高", "数据在学校服务器，可自主扩展"],
      ["移动端", "小程序，以报修、充值、报名为主", "公众号 H5，与一卡通小程序分离", "统一小程序，覆盖学生、教师、家长、企业导师"],
      ["学工管理", "未覆盖假条、德育量化、心理", "德育量化细分较全（文明班、加扣分、处分）", "电子假条、德育量化、文明班评比、心理健康、随手拍"],
      ["实习就业", "未覆盖", "有顶岗实习模块，实际使用较少", "批次、协议、打卡、周记、AI 初审、考评、质量报告"],
      ["实训管理", "耗材仓库", "—", "实训室预约、安全准入、设备报修；耗材为扩展"],
      ["既有系统集成", "与 OA、财务、门禁未打通", "自成体系，未接入一卡通考勤", "SSO 接入 OA；对接智威一卡通；财务只读视图"],
      ["管理深度", "一级菜单为主", "三级菜单，约 228 个菜单项", "三级菜单，按业务域分组，规则与流程可配置"],
      ["领导决策", "无驾驶舱", "无驾驶舱", "领导驾驶舱与分级预警"],
      ["AI 能力", "无", "无", "周记初审、招生问答、校园助手"]
    ];
    return note("本页仅供内部方案评审使用，不在客户版中显示。内容依据 2026 年 11 月对各平台界面与公开信息的梳理，表述以可核实的事实为准。", "warn")
      + sec("01", "对比矩阵", table([{ t: "维度", w: 130 }, `原平台（${L.vendor}）`, "同城参考平台", "新方案"], rows.map(r => [`<b>${esc(r[0])}</b>`, esc(r[1]), esc(r[2]), `<span class="dc-ours">${esc(r[3])}</span>`]), "dc-matrix"))
      + sec("02", "可借鉴之处", `<ul class="dc-ul">
          <li>同城参考平台的德育模块拆分细致（文明班评比、班容班貌、行政值日、加扣分、处分），新方案的量化规则与评比维度可参照其分类。</li>
          <li>原平台报修与新生报名已有多年使用基础，师生熟悉其流程，迁移时保持主要操作路径不变可降低培训成本。</li></ul>`)
      + sec("03", "汇报口径建议", `<ul class="dc-ul">
          <li>对校方汇报时只讲新方案能做什么，不点评原平台与其他学校的系统。</li>
          <li>原平台到期属于客观时间节点，可作为迁移计划的依据陈述。</li></ul>`);
  }

  // ---------- 注册 ----------
  const BUILD = {
    arch: { title: "总体架构", lead: `${esc(S.name)}智慧校园采用“一底座、三端、一舱”的分层架构，围绕《建设函附件》7 项建设内容，深度对接 OA 与智威一卡通，优化接管原报修、新生报名与门户网站，并建设学生综合管理、实习信息化与学校财务全流程系统。`, body: archBody, after(el) { renderInfo(el, "cockpit"); on(el, "click", "[data-node]", (e, n) => renderInfo(el, n.dataset.node)); } },
    scope: {
      title: "建设范围",
      lead: () => isStd()
        ? "对照《河源理工学校智慧校园系统平台建设函附件》7 项建设任务，明确各项业务内容与系统对应入口。"
        : "严格对照《河源理工学校智慧校园系统平台建设函附件》7 项服务项目清单逐项对应落地位置，并清晰标注预算外选配与拓展规划边界。",
      body: scopeBody
    },
    features: {
      title: "功能清单",
      lead: () => isStd()
        ? "围绕《河源理工学校智慧校园系统平台建设函附件》7 项建设内容，梳理 PC 管理端、微信小程序、智慧门户网站与领导驾驶舱的业务系统、功能模块及各端独立访问入口。"
        : "梳理智慧校园 PC 管理端、微信小程序、智慧门户网站与领导驾驶舱的全部业务系统、功能模块及各端独立访问入口。",
      body: featuresBody,
      after: bindFeatures
    },
    migrate: { title: "数据迁移", lead: `从原平台迁移报修、新生报名、账号与历史台账数据，完成清洗、对账后由新系统接管。以下体量为原平台导出口径。`, body: migrateBody },
    security: { title: "安全合规", lead: "按网络安全等级保护第二级要求，落实身份鉴别、访问控制、数据加密、安全审计、四层漏洞整改与 128 台办公电脑软件正版化核验。", body: securityBody, after(el) { on(el, "click", "[data-audit]", () => { App.go("pc"); PC.go("sys/audit"); }); } },
    compare: { title: "三方对标", lead: "原平台、同城参考平台与新方案在部署、业务覆盖、集成与决策支持方面的对比。", body: compareBody }
  };
  DOCS.forEach(d => {
    App.view(d.key, {
      label: d.label, icon: d.icon, group: "docs", internal: !!d.internal,
      mount(el) {
        const b = BUILD[d.key];
        const lead = typeof b.lead === "function" ? b.lead() : b.lead;
        el.innerHTML = layout(d.key, b.title, lead, b.body());
        bind(el);
        b.after && b.after(el);
      }
    });
  });
})();
