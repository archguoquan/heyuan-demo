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
    if (kind === "mp") return "小程序" + (arg ? " · " + ({ student: "学生端", teacher: "教师端", parent: "家长端", mentor: "企业导师端", worker: "维修工端" }[arg.split("/")[0]] || arg) : "");
    return ({ ent: "企业 Web 端", cockpit: "领导驾驶舱", portal: "门户网站", arch: "总体架构", migrate: "数据迁移", security: "安全合规" }[kind] || kind) + (arg ? " · " + ({ vr: "VR 全景", ai: "AI 招生问答", mobile: "手机预览" }[arg] || arg) : "");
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
    mp: { t: "微信小程序", layer: "触达层", d: "面向学生、教职工、家长、企业带教导师、后勤维修工五类角色的统一小程序。通过微信 UnionID 绑定，按身份自动呈现首页与高频服务。", caps: ["学生：假条、课表成绩、报修、求职双选、实习打卡与实训预约", "教职工：通用报修/随手拍 + 教学 + 班主任/岗位权限叠加", "家长：假条确认、三方协议监护人签字、考勤与缴费", "企业导师与维修工：带教评阅打分 / 工单接单扫码完工"], go: "mp" },
    ent: { t: "企业 Web 端", layer: "触达层", d: "面向合作企业 HR 与负责人的轻量级 Web 门户，与车间带教导师小程序分工协同，打通校企合作全闭环。", caps: ["企业入驻、营业执照与安全资质年审", "发布岗位（经专业部初审 + 招就科终审上架）", "筛选学生 1+X 电子简历、发面试与录用 Offer", "三方协议电子签章、实习责任险上传、留用与退岗"], go: "ent" },
    pc: { t: "PC 管理端", layer: "触达层", d: "作为 OA 的一个应用接入，按「职能科室 × 专业系部」矩阵分工作台，切换科室或系部主任视角即自动裁切菜单与数据范围。", caps: ["6 大治理域、77 个页面，含门户与融媒 CMS 三审三校", "学工德育、实习就业、系统管理三条主线全链路贯通", "班主任 → 专业部 → 职能科室二级审批与审计留痕"], go: "pc:wb/home" },
    portal: { t: "门户网站", layer: "触达层", d: "学校官网改版，PC 与手机浏览器自适应，所有新闻通知、轮播、专业简介、办事指南、VR 与 AI 知识库均由 PC 端「门户与融媒 CMS」实时驱动。", caps: ["三审三校发布，一稿多发至官网 + 小程序 + PC", "AI 招生问答浮窗与 VR 全景看校后台可维护", "统一身份认证入口"], go: "portal" },
    cockpit: { t: "领导驾驶舱", layer: "一舱", d: "汇聚各业务系统数据，面向校领导展示办学运行与安全态势，按高水平中职建设关注点组织指标。", caps: ["在校生、到校率、在岗实习、就业率、1+X 持证率、实训室利用率", "校园分区态势与分级预警", "视察模式（迎宾横幅、姓名二次脱敏）"], go: "cockpit" },
    biz: { t: "业务应用", layer: "业务应用层", d: "按报价单 B 版范围建设的业务模块，共用底座的人员、组织、权限、流程与消息能力。", caps: ["学工德育、学生管理、宿舍、教学教务", "实习就业、智慧实训、后勤服务", "统计分析、系统管理"], go: "scope" },
    ext: { t: "扩展模块", layer: "业务应用层", d: "不在本期报价范围内、Demo 中保留展示的模块，可作为二期或增项单独评估。", caps: ["收费管理（代收代缴、对账）", "耗材仓库（27 个库房进销存）", "招生全流程（计划、报名、录取）"], go: "scope" },
    sso: { t: "统一身份认证", layer: "数据底座", d: "以 OA 账号体系为主账号，提供 OAuth2 / CAS 单点登录；小程序端通过 UnionID 绑定。", caps: ["PC 端从 OA 免密进入", "账号生命周期随 OA 组织架构同步", "登录失败锁定、口令策略"], go: "security" },
    mdm: { t: "主数据中心", layer: "数据底座", d: "统一维护学生、教职工、组织、班级、宿舍、企业等主数据，作为各业务模块的唯一来源。", caps: [`在校生 ${fmt(S.students)} 人、教职工 ${S.teachers} 人`, `${S.classes} 个班级、${S.dormRooms} 间宿舍`, `${S.partnerCompanies} 家合作企业`], go: "pc:sys/org" },
    etl: { t: "数据汇聚与治理", layer: "数据底座", d: "对接既有系统的接口与只读视图，完成清洗、映射与增量同步，支撑驾驶舱与统计分析。", caps: ["智威一卡通通行与消费数据增量同步", "原平台历史数据迁移与清洗", "数据质量校验与对账"], go: "migrate" },
    flow: { t: "流程与消息", layer: "数据底座", d: "可配置的审批流程引擎与消息模板，支持微信订阅消息、短信与 OA 待办推送。", caps: ["电子假条多级审批与条件分支", "消息模板与发送记录", "OA 待办回推"], go: "pc:sys/flow" },
    ai: { t: "AI 能力", layer: "数据底座", d: "接入国产大模型，结合校本知识库提供文本审核与问答能力。", caps: ["实习周记初审（雷同、风险关键词）", "AI 招生问答", "AI 校园助手（校规、办事指引）"], go: "pc:intern/risk" },
    audit: { t: "安全与审计", layer: "数据底座", d: "三员分立、敏感字段加密、全量操作审计，满足等保二级应用层要求。", caps: ["SM4 敏感字段加密与界面脱敏", "审计日志留存不少于 180 天", "防 SQL 注入、XSS、CSRF"], go: "security" },
    report: { t: "数据上报", layer: "数据底座", d: "按国家与省职业教育数据采集规范生成上报数据，减少手工填报。", caps: ["学生、教师、专业、实训条件等数据表", "上报前校验与差异提示", "导出标准格式文件"], go: "pc:stat/report" },
    oa: { t: "OA 办公系统", layer: "既有系统", d: "学校现有 OA。本期通过 SSO 接入，同步组织架构，回推待办，不重复建设公文与行政流程。", caps: ["SSO 单点登录", "组织架构每日同步", "待办推送"], go: "arch" },
    card: { t: "智威一卡通", layer: "既有系统", d: "闸机、宿舍门禁、消费系统。通过接口与只读视图获取通行与消费数据，向门禁下发假条放行名单。", caps: ["到校率、未归寝比对", "电子假条门禁核验", "消费数据汇总"], go: "arch" },
    fin: { t: "财务系统", layer: "既有系统", d: "学校现有财务系统。只读视图汇聚收费指标，提供单点链接，不改造财务业务。", caps: ["收费指标汇聚", "单点链接"], go: "arch" },
    repair: { t: "报修系统", layer: "既有系统", d: "原易行平台报修模块。历史工单迁移后由新系统后勤模块接管。", caps: [`历史工单 ${fmt(L.repairOrders)} 单迁移`, "报修类别映射"], go: "migrate" },
    enroll: { t: "新生报名", layer: "既有系统", d: "原易行平台新生报名模块。历年招生数据迁移，招生季可按批次 Excel 同步。", caps: [`${L.enrollYears} 年招生数据`, `黑名单 ${fmt(L.blacklist)} 条`], go: "migrate" },
    oldsite: { t: "原门户网站", layer: "既有系统", d: "学校原官网。栏目与文章迁移至新门户 CMS，新门户上线后旧站下线。", caps: ["栏目、文章、附件迁移", "访问地址保持不变"], go: "portal" }
  };
  const node = (k, sub, cls = "", label) => `<button class="dc-node ${cls}" data-node="${k}"><b>${esc(label || (NODES[k] ? NODES[k].t : k))}</b>${sub ? `<span>${esc(sub)}</span>` : ""}</button>`;
  const chip = (t, cls = "") => `<span class="dc-chip ${cls}" data-node="${cls.includes("ext") ? "ext" : "biz"}">${esc(t)}</span>`;

  function archBody() {
    const diagram = `<div class="dc-arch">
      <div class="dc-arch-diagram">
        <div class="dc-layer"><div class="dc-layer-l"><b>多端一舱</b><span>触达层</span></div><div class="dc-layer-c dc-g5">
          ${node("mp", "五端角色")}${node("pc", "OA · 科室×系部")}${node("ent", "HR入驻·发岗")}${node("portal", "CMS实时驱动")}${node("cockpit", "校领导决策", "accent")}</div></div>
        <div class="dc-pipe">统一 API 网关 · 单点登录票据 · HTTPS 传输</div>
        <div class="dc-layer"><div class="dc-layer-l"><b>业务应用</b><span>报价单 B 版</span></div><div class="dc-layer-c dc-chips">
          ${["学工德育", "学生管理", "宿舍管理", "教学教务", "实习就业", "智慧实训", "门户与融媒(CMS)", "后勤服务", "统计分析", "系统管理"].map(t => chip(t)).join("")}
          ${["收费管理", "耗材仓库", "招生全流程"].map(t => chip(t, "ext")).join("")}</div></div>
        <div class="dc-layer base"><div class="dc-layer-l"><b>一底座</b><span>数据与能力</span></div><div class="dc-layer-c dc-g7">
          ${node("sso", "SSO", "", "身份认证")}${node("mdm", "人员组织", "", "主数据")}${node("etl", "汇聚清洗", "", "数据治理")}${node("flow", "审批消息", "", "流程引擎")}${node("ai", "大模型", "", "AI 能力")}${node("audit", "三员审计", "", "安全审计")}${node("report", "标准上报", "", "数据上报")}</div></div>
        <div class="dc-pipe">标准适配层 · SSO / REST 接口 / 只读视图 / Excel 同步</div>
        <div class="dc-layer legacy"><div class="dc-layer-l"><b>既有系统</b><span>保留并对接</span></div><div class="dc-layer-c dc-g6">
          ${node("oa", "SSO", "", "OA 系统")}${node("card", "接口 · 视图", "", "智威一卡通")}${node("fin", "只读视图")}${node("repair", "迁移接管")}${node("enroll", "Excel 同步")}${node("oldsite", "内容迁移", "", "原门户")}</div></div>
      </div>
      <div class="dc-arch-info" data-info></div></div>`;
    const integ = table([{ t: "既有系统", w: 120 }, { t: "对接方式", w: 160 }, "数据内容", { t: "方向", w: 110 }, { t: "频率", w: 150 }, "说明"], [
      ["<b>OA 办公系统</b>", tag("SSO", "brand") + " " + tag("REST"), "组织架构、人员、待办", "双向", "组织架构每日 02:00；待办实时", "PC 管理端作为 OA 应用接入，教职工免密进入；不重复建设公文流程"],
      ["<b>智威一卡通</b>", tag("REST") + " " + tag("只读视图"), "闸机通行、宿舍门禁、消费流水、卡状态", "汇入；下发放行名单", "通行数据 5 分钟增量", "用于到校率、未归寝比对和电子假条门禁核验"],
      ["<b>财务系统</b>", tag("只读视图") + " " + tag("SSO", "brand"), "收费项目、缴费状态汇总", "汇入", "每日", "不改造财务系统，仅汇聚指标并提供单点链接"],
      ["<b>报修系统</b>", tag("迁移") + " " + tag("REST"), `历史工单 ${fmt(L.repairOrders)} 单`, "迁移后停用", "切换前全量 + 增量", "由新系统后勤服务模块接管，详见数据迁移"],
      ["<b>新生报名</b>", tag("Excel 同步"), `${L.enrollYears} 年招生项目、报名记录、黑名单`, "导入", "招生季按批次", "招生全流程为扩展模块，本期保留数据导入"],
      ["<b>原门户网站</b>", tag("内容迁移") + " " + tag("SSO", "brand"), "栏目、文章、附件", "迁移", "一次性", "新门户由 CMS 维护，提供统一身份认证入口"]
    ]);
    return sec("01", "分层架构", diagram, "整体采用“一底座、三端、一舱”：一套数据底座，小程序、PC 管理端、门户网站三个触达端，加上面向校领导的驾驶舱。点击图中节点查看说明。")
      + sec("02", "既有系统对接方式", integ, "原则是保留学校已有投资，按“能对接不重建”处理：OA 与财务保持现状，通过单点登录和只读视图接入；原平台的报修与新生报名完成数据迁移后由新系统接管。")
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
      ["<b>报修工单</b>", "易行 · 报修模块", `${fmt(L.repairOrders)} 单`, `其中 ${fmt(L.dirtyRepairOwners)} 条工单的归属人为管理员账号，按报修地点与报修人回填归属部门；报修类别映射为 11 类；现场照片转存至学校对象存储`, "后勤服务 · 报修工单", st("脚本就绪", "ok")],
      ["<b>招生项目与报名</b>", "易行 · 新生报名", `${L.enrollYears} 个年度`, `历年招生项目映射到当前 ${S.majors} 个专业 × 培养层次；报名记录中的身份证号、手机号 SM4 加密存储；生源初中库 ${S.feederSchools} 所去重`, "招生管理（扩展）", st("脚本就绪", "ok")],
      ["<b>招生黑名单</b>", "易行 · 新生报名", `${fmt(L.blacklist)} 条`, "身份证号校验位校验、重复记录合并、加密存储；仅招生管理员可查询", "招生管理（扩展）", st("脚本就绪", "ok")],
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
  // 建设范围
  // =========================================================
  const SCOPE = [
    { no: "一", name: "智慧学工与校园安全平台", items: [
      ["档案同步", "专业、年级、班级、教师、学生档案同步，支持省市平台导入", "基础", ["pc:stu/list", "pc:stu/class"]],
      ["成绩查询与统计", "成绩录入、审核、补考与统计", "基础", ["pc:edu/score"]],
      ["课表查询", "课表导入与学生、教师课表查询", "基础", ["pc:edu/timetable", "mp:student"]],
      ["教学评价", "评教问卷配置与结果统计", "基础", ["pc:edu/eval"]],
      ["宿舍管理与查寝", "楼栋房间、床位、查寝评分、归寝考勤", "基础", ["pc:dorm/rooms", "pc:dorm/check"]],
      ["电子假条", "学生申请 → 家长确认 → 班主任审批 → 门禁放行", "B 版新增", ["pc:xg/leave", "mp:student"]],
      ["心理普测与预警", "普测批次、关注名单、干预记录", "B 版新增", ["pc:xg/psy-batch", "pc:xg/psy-focus"]],
      ["德育量化", "加分扣分、量化规则配置、文明班评比", "B 版新增", ["pc:xg/moral", "pc:xg/civil"]],
      ["1+X 电子简历", "证书审核与学生电子简历", "B 版新增", ["pc:edu/cert", "mp:student"]],
      ["安全隐患随手拍", "拍照上报、派单整改，联动报修", "B 版新增", ["pc:xg/hazard", "mp:student"]]
    ] },
    { no: "二", name: "实习就业与智慧实训平台", items: [
      ["五端小程序 + 企业 Web", "学生、教师、家长、企业导师、维修工 + 企业 HR Web 端", "基础", ["mp", "ent", "mp:worker"]],
      ["岗位双选与三方协议", "企业发岗 → 系部/招就科两级审 → 学生投1+X简历 → 四方签约与保险", "基础", ["ent", "pc:intern/post", "pc:intern/agreement"]],
      ["通知公告", "三审三校发布，一稿多发至官网 + 小程序 + PC", "基础", ["pc:cms/articles", "mp:student"]],
      ["定位打卡", "电子围栏、异常打卡拦截", "基础", ["pc:intern/process"]],
      ["实习周记", "周记提交与教师批阅", "基础", ["pc:intern/process", "mp:student"]],
      ["考勤与考评", "企业考评与学校考评合成实习成绩", "基础", ["pc:intern/eval", "mp:mentor"]],
      ["校企沟通", "学生、指导教师、企业导师在线沟通", "基础", ["mp:mentor"]],
      ["就业跟踪与质量报告", "就业去向登记与年度质量报告导出", "基础", ["pc:intern/destination", "pc:intern/report"]],
      ["AI 周记初审", "雷同检测与安全、欠薪、情绪风险识别", "B 版新增", ["pc:intern/risk"]],
      ["实训室预约", "实训室排期与预约审批", "B 版新增", ["pc:lab/booking", "mp:student"]],
      ["安全准入考试", "题库、在线考试，未通过不能预约", "B 版新增", ["pc:lab/access"]],
      ["设备扫码报修", "设备台账与扫码报修", "B 版新增", ["pc:lab/device", "pc:svc/repair"]]
    ] },
    { no: "三", name: "智慧校园数据底座与 AI 校园大脑", items: [
      ["统一身份认证", "PC 端从 OA 免密进入各业务后台", "基础", ["portal", "pc:sys/user"]],
      ["5 大系统数据汇集", "报修、OA、一卡通、新生报名、门户数据清洗汇集", "基础", ["arch", "migrate"]],
      ["领导驾驶舱", "校领导可视化数据大屏", "基础", ["cockpit"]],
      ["AI 校园助手", "国产大模型 + 校本知识库，覆盖招生问答与办事指引", "B 版新增", ["mp:student", "portal:ai"]],
      ["职教数据上报", "按国家与省数据采集规范导出", "B 版新增", ["pc:stat/report"]]
    ] },
    { no: "四", name: "学校智慧门户升级改版", items: [
      ["响应式改版", "PC 与手机浏览器自适应", "基础", ["portal", "portal:mobile"]],
      ["导航与 CMS", "栏目与焦点图管理、新闻通知三审三校、系部专业页与办事指南维护", "基础", ["pc:cms/articles", "pc:cms/review", "pc:cms/banners"]],
      ["AI 招生问答", "首页浮窗问答 + 后台知识库维护", "B 版新增", ["portal:ai", "pc:cms/vr-ai"]],
      ["VR 全景看校", "校园与实训基地全景入口 + 后台场景热点维护", "B 版新增", ["portal:vr", "pc:cms/vr-ai"]],
      ["招生小程序直达", "首页二维码与入口", "B 版新增", ["portal"]]
    ] }
  ];
  const EXT = [
    ["收费管理", "收费项目、批次导入、缴费明细、对账催缴", ["pc:fee/items", "pc:fee/recon"]],
    ["耗材仓库", `${S.warehouses} 个库房的耗材入库、出库、盘点（本期仅保留基础台账）`, ["pc:lab/stock"]],
    ["招生全流程", "招生计划、报名审核、生源学校库、录取通知", ["pc:enroll/plan", "pc:enroll/apply"]]
  ];
  function scopeBody() {
    const sum = `<div class="dc-sum">${SCOPE.map(s => { const b = s.items.filter(i => i[2] !== "基础").length; return `<div><span>子系统${s.no}</span><b>${esc(s.name)}</b><em>${s.items.length} 项功能 · 其中 B 版新增 ${b} 项</em></div>`; }).join("")}</div>`;
    const body = SCOPE.map((s, i) => sec(String(i + 1).padStart(2, "0"), `子系统${s.no} · ${s.name}`, table([{ t: "功能点", w: 160 }, "说明", { t: "版本", w: 96 }, { t: "Demo 位置", w: 360 }],
      s.items.map(it => [`<b>${esc(it[0])}</b>`, esc(it[1]), it[2] === "基础" ? tag("基础") : tag("B 版新增", "brand"), `<div class="dc-gos">${it[3].map(goBtn).join("")}</div>`])))).join("");
    const extSec = sec("05", "扩展模块（不在本期报价）", table([{ t: "模块", w: 160 }, "内容", { t: "标记", w: 96 }, { t: "Demo 位置", w: 360 }],
      EXT.map(e => [`<b>${esc(e[0])}</b>`, esc(e[1]), ext(), `<div class="dc-gos">${e[2].map(goBtn).join("")}</div>`])),
      "以下模块在 Demo 中保留展示，界面统一标注“扩展模块”，不计入本期验收范围，可作为二期或增项另行评估。");
    return note("范围以报价单 B 版的 4 个子系统为准。每个功能点后的按钮可直接跳转到 Demo 中对应页面。") + sum + body + extSec;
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
    arch: { title: "总体架构", lead: `${esc(S.name)}智慧校园采用“一底座、三端、一舱”的分层架构，在保留 OA、智威一卡通、财务等既有系统的前提下，补齐学工、实习、实训等业务，并统一身份、数据与权限。`, body: archBody, after(el) { renderInfo(el, "cockpit"); on(el, "click", "[data-node]", (e, n) => renderInfo(el, n.dataset.node)); } },
    migrate: { title: "数据迁移", lead: `从原平台迁移报修、招生、账号与耗材数据，完成清洗、对账后由新系统接管。以下体量为原平台导出口径。`, body: migrateBody },
    security: { title: "安全合规", lead: "按网络安全等级保护第二级要求，在应用软件层面落实身份鉴别、访问控制、数据加密与安全审计，并明确软件与硬件、测评的分工边界。", body: securityBody, after(el) { on(el, "click", "[data-audit]", () => { App.go("pc"); PC.go("sys/audit"); }); } },
    scope: { title: "建设范围", lead: "对照报价单 B 版的 4 个子系统逐项列出功能点及其在 Demo 中的位置；报价范围之外的模块单列为扩展模块。", body: scopeBody },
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
