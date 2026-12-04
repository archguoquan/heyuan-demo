/* =========================================================
   方案说明（docs）：总体架构 / 数据迁移 / 安全合规 / 建设范围 / 三方对标（内部）
   版式：浅色文档风格（css/docs.css），标题 + 段落 + 表格
   ========================================================= */
(function () {
  "use strict";
  const { $, $$, esc, icon, on, tag, ext } = UI;
  const S = DATA.SCHOOL, L = S.legacy, fmt = DATA.fmt;

  const DOCS = [
    { key: "arch", label: "总体架构", icon: "node-tree" },
    { key: "migrate", label: "数据迁移", icon: "database-2-line" },
    { key: "security", label: "安全合规", icon: "shield-keyhole-line" },
    { key: "scope", label: "建设范围", icon: "list-check" },
    { key: "compare", label: "三方对标", icon: "scales-3-line", internal: true }
  ];

  // ---------- 通用 ----------
  function goTarget(t) {
    if (!t) return;
    const [kind, ...rest] = t.split(":"); const arg = rest.join(":");
    if (kind === "pc") { App.go("pc"); if (window.PC) PC.go(arg); }
    else if (kind === "mp") App.go("mp", arg || undefined);
    else App.go(kind, arg || undefined);
  }
  function locLabel(t) {
    const [kind, ...rest] = t.split(":"); const arg = rest.join(":");
    if (kind === "pc") { const m = window.PC && PC.INDEX[arg]; return "PC · " + (m ? m.trail.slice(-2).join(" / ") : arg); }
    if (kind === "mp") return "小程序" + (arg ? " · " + ({ student: "学生端", teacher: "教师端", parent: "家长端", mentor: "企业导师端", worker: "维修工端", enroll: "新生报名" }[arg.split("/")[0]] || arg) : "");
    return ({ cockpit: "领导驾驶舱", portal: "门户网站", arch: "总体架构", migrate: "数据迁移", security: "安全合规" }[kind] || kind) + (arg ? " · " + ({ vr: "VR 全景", ai: "AI 招生问答", mobile: "手机预览" }[arg] || arg) : "");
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
    on(el, "click", "[data-go]", (e, b) => goTarget(b.dataset.go));
  }

  // =========================================================
  // 总体架构
  // =========================================================
  const NODES = {
    mp: { t: "微信小程序", layer: "触达层", d: "面向学生、教职工、家长、企业导师、维修工的统一小程序，并在未登录页提供免登录「新生报名」登记入口。标准版严格对照需求书聚焦核心模块，完整版含拓展服务。", caps: ["学生：请假、课表成绩、德育日常、一卡通、校园报修、实习定位打卡/周记/在线测评/校企通讯", "教职工：课表成绩、教学评价、校园报修、班主任假条审批与德育录入", "家长/新生：假条确认、三方协议签字、缴费查询，以及免登录新生报名登记", "企业导师与维修工：实习考勤/周记/考评/校企通讯；维修工扫码接单与完工"], go: "mp" },
    pc: { t: "统一 PC 管理端", layer: "触达层", d: "作为 OA 的一个应用接入，按「职能科室 × 专业系部」矩阵分工作台。原独立企业 Web 端已取消，全部企业资质/岗位/简历/协议维护整合至统一 PC 后台，由招就科/系部日常代维护；后续若企业确需专人维护，仅在统一后台按单企业数据范围配权限（记录为不在本期预算范围内）。", caps: ["标准版严格对齐需求书 7 项（含报修系统、新生报名与学校财务全流程）", "财务批次导入支持筛选置顶 + 按日/周/月统计汇总，预算报销自动生成凭证入总账", "支持切换「企业协同账号（预算外选配）」体验单企业权限隔离"], go: "pc:wb/home" },
    portal: { t: "门户网站", layer: "触达层", d: "学校官网升级改版，PC 与手机浏览器自适应。标准版聚焦页面设计优化、性能与安全防护测评整改及 5 年日常运维；完整版拓展可视化装修、VR 看校、带声宣传片与 AI 问答。", caps: ["新闻通知与公示发布、专业简介、招生入口与办事指南", "门户安全防护与漏洞修复、性能监测与 5 年日常技术运维", "统一身份认证入口与等保二级防护"], go: "portal" },
    cockpit: { t: "领导驾驶舱", layer: "一舱", d: "基于校园数据中台汇聚 5 大既有系统与核心业务数据。标准版提供纯数据可视分析总览与教学/实习子专题；完整版拓展 3D 航拍、6 路实景监控与带播音配乐迎宾剧场。", caps: ["数据中台 5 大既有系统汇集监控与质量态势", "学生综合管理、教学运行与实习就业专题可视分析", "完整版支持 3D 航拍总览、监控物联与宣传片播音剧场"], go: "cockpit" },
    biz: { t: "标准业务应用", layer: "业务应用层", d: "严格对照《智慧校园系统平台建设函附件》7 项需求建设的业务应用，共用统一底座的人员、组织、权限、流程与审计能力。", caps: ["学生综合管理（8 模块全齐）、学生实习信息化管理平台", "系统集成数据汇集 + 报修系统 + 新生报名系统", "财务管理系统（收费/预算报销/收支总账）、门户 5 年运维、等保二级与 128 台正版化"], go: "scope" },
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
  const node = (k, sub, cls = "", label) => `<button class="dc-node ${cls}" data-node="${k}"><b>${esc(label || (NODES[k] ? NODES[k].t : k))}</b>${sub ? `<span>${esc(sub)}</span>` : ""}</button>`;
  const chip = (t, cls = "") => `<span class="dc-chip ${cls}" data-node="${cls.includes("ext") ? "ext" : "biz"}">${esc(t)}</span>`;

  function archBody() {
    const diagram = `<div class="dc-arch">
      <div class="dc-arch-diagram">
        <div class="dc-layer"><div class="dc-layer-l"><b>三端一舱</b><span>触达层</span></div><div class="dc-layer-c dc-g4">
          ${node("mp", "学生/师/家/导师")}${node("pc", "OA·统一后台含企业代维")}${node("portal", "官网升级运维")}${node("cockpit", "可视分析/展厅", "accent")}</div></div>
        <div class="dc-pipe">统一 API 网关 · 单点登录票据 · HTTPS 传输</div>
        <div class="dc-layer"><div class="dc-layer-l"><b>业务应用</b><span>对照需求 7 项</span></div><div class="dc-layer-c dc-chips">
          ${["学生与班级", "日常管理", "课程/课表/成绩/教师/评价", "实习就业(含IM与测评)", "数据中台汇集", "报修系统", "新生报名系统", "财务全流程管理", "门户升级与5年运维", "等保二级与128台正版化"].map(t => chip(t)).join("")}
          ${["企业协同账号开权(预算外)", "实训与耗材", "心理与深度宿舍", "3D/监控/宣传片剧场", "VR与AI客服"].map(t => chip(t, "ext")).join("")}</div></div>
        <div class="dc-layer base"><div class="dc-layer-l"><b>一底座</b><span>数据与能力</span></div><div class="dc-layer-c dc-g7">
          ${node("sso", "SSO", "", "身份认证")}${node("mdm", "人员组织", "", "主数据")}${node("etl", "汇聚清洗", "", "数据治理")}${node("flow", "审批消息", "", "流程引擎")}${node("ai", "拓展大模型", "", "AI 能力")}${node("audit", "三员等保", "", "安全审计")}${node("report", "专题分析", "", "可视分析")}</div></div>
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
    const n = NODES[k]; if (!n) return;
    $$(".dc-node, .dc-chip", el).forEach(x => x.classList.toggle("on", x.dataset.node === k));
    $("[data-info]", el).innerHTML = `<div class="dc-info-layer">${esc(n.layer)}</div><h3>${esc(n.t)}</h3><p>${esc(n.d)}</p>
      <div class="dc-info-t">主要能力</div><ul>${n.caps.map(c => `<li>${esc(c)}</li>`).join("")}</ul>
      ${n.go && n.go !== "arch" ? `<div class="dc-info-t">Demo 位置</div>${goBtn(n.go)}` : ""}`;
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
      ["<b>耗材台账</b>", "易行 · 耗材仓库", `${fmt(L.skus)} SKU / ${fmt(L.stockOrders)} 张出入库单`, `${S.warehouses} 个库房的 SKU 与库存余额先以只读台账导入；进销存流程是否迁移在二期确定`, "实训管理 · 耗材仓库（扩展）", st("待确认", "")],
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
    const isStd = window.App && App.isStandard && App.isStandard();
    const curBadge = isStd
      ? note("当前为 <b>标准版（不超纲版本）</b>：仅展示严格对照《建设函附件》7 项原始需求的页面与功能，所有超纲拓展项均已剔除。")
      : note("当前为 <b>拓展完整版（含超纲规划）</b>：在满足原需求书 7 项的基础上，完整展示展厅 3D/播音宣传片大屏、强可控门户 CMS、实训/心理/宿舍/技能竞赛等拓展规划，侧栏统一标注「扩展」以区分报价范围。", "warn");
    const entPolicy = note("<b>企业端优化与预算边界记录：</b>合作企业不可能长期派专人替学校维护数据，因此<b>取消独立企业 Web 端</b>，将企业资质、岗位、简历录用、三方协议盖章与责任险登记全部整合进统一 PC 管理端「实习就业」，由招就科/系部日常代维护；后续若个别企业确有专人配合维护，仅需在统一后台按单企业数据范围配权限，且明确<b>记录为不在本期预算范围内</b>。", "warn");
    const t1 = sec("01", "《建设函附件》7 项需求标准范围（预算内 · 不超纲版全覆盖）",
      table([{ t: "序号", w: 54 }, { t: "建设名称", w: 190 }, "建设内容与系统落地", { t: "Demo 位置", w: 340 }],
        STD_ITEMS.map(r => [`<b class="num">${r[0]}</b>`, `<b>${esc(r[1])}</b>`, esc(r[2]), `<div class="dc-gos">${r[3].map(goBtn).join("")}</div>`])));
    const t2 = sec("02", "超纲拓展与预算外选配清单（另行评估）",
      table([{ t: "项目", w: 190 }, "范围说明与预算边界", { t: "标识", w: 100 }, { t: "Demo 位置", w: 280 }],
        OVER_SCOPE.map(e => [`<b>${esc(e[0])}</b>`, esc(e[1]), tag(e[2], e[2] === "预算外选配" ? "danger" : "accent"), isStd ? `<span class="muted">不在本期需求 7 项预算范围内</span>` : `<div class="dc-gos">${e[3].map(goBtn).join("")}</div>`])));
    return curBadge + entPolicy + t1 + t2;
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
    migrate: { title: "数据迁移", lead: `从原平台迁移报修、新生报名、账号与历史台账数据，完成清洗、对账后由新系统接管。以下体量为原平台导出口径。`, body: migrateBody },
    security: { title: "安全合规", lead: "按网络安全等级保护第二级要求，落实身份鉴别、访问控制、数据加密、安全审计、四层漏洞整改与 128 台办公电脑软件正版化核验。", body: securityBody, after(el) { on(el, "click", "[data-audit]", () => { App.go("pc"); PC.go("sys/audit"); }); } },
    scope: { title: "建设范围", lead: "严格对照《河源理工学校智慧校园系统平台建设函附件》7 项服务项目清单逐项对应落地位置，并清晰标注预算外选配与拓展规划边界。", body: scopeBody },
    compare: { title: "三方对标", lead: "原平台、同城参考平台与新方案在部署、业务覆盖、集成与决策支持方面的对比。", body: compareBody }
  };
  DOCS.forEach(d => {
    App.view(d.key, {
      label: d.label, icon: d.icon, group: "docs", internal: !!d.internal,
      mount(el) {
        const b = BUILD[d.key];
        el.innerHTML = layout(d.key, b.title, b.lead, b.body());
        bind(el);
        b.after && b.after(el);
      }
    });
  });
})();
