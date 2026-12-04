/* =========================================================
   企业 Web 端（HR / 企业管理员协同平台）
   5 大模块：企业资质与总览 / 岗位发布与审核 / 简历筛选与录用 /
             三方协议与实习保险 / 在岗花名册与留用退岗
   共享数据：DOMAIN.*（COMPANIES / JOBS / APPLICATIONS / AGREEMENTS /
             REASSIGN_REQS / RISKS），写操作均 STORE.log + STORE.emit
   ========================================================= */
(function () {
  "use strict";
  const { esc, icon, emblem, tag, kpis, card, table, ops, drawer, modal, desc, steps, timeline, form, readForm, toast, confirm, empty, on } = UI;
  const { PERSONS, DEPTS, TODAY: TODAY_D, fmt, fmtDate, pad, maskName } = DATA;
  const TODAY = fmtDate(TODAY_D);
  const nowStr = () => { const d = new Date(); return `${TODAY} ${pad(d.getHours())}:${pad(d.getMinutes())}`; };
  const ACTOR = "张经理 · 企业管理员";
  const DEPT_NAMES = DEPTS.map(d => d.name);
  const ALL_MAJORS = [...new Set(DEPTS.flatMap(d => d.majors))];
  const INSURERS = [
    ["中国人民财产保险股份有限公司河源市分公司", "人保"],
    ["中国平安财产保险股份有限公司河源中心支公司", "平安"],
    ["中国太平洋财产保险股份有限公司河源中心支公司", "太保"]
  ];
  const IND_LIST = ["智能制造", "机械制造", "电子信息", "电子制造", "汽车服务", "新能源汽车", "酒店旅游", "餐饮服务", "现代物流", "电子商务", "财税服务", "学前教育", "健康养老", "装饰设计", "服装制造"];
  const AREA_LIST = ["河源高新区", "源城区", "江东新区", "东源县", "龙川县", "紫金县", "和平县", "连平县", "深圳坪山", "东莞", "惠州", "广州"];

  const TABS = [
    { key: "overview", label: "企业资质与总览", icon: "building-2-line" },
    { key: "jobs", label: "岗位发布与审核", icon: "briefcase-4-line" },
    { key: "resumes", label: "简历筛选与录用", icon: "contacts-book-2-line" },
    { key: "agreements", label: "三方协议与保险", icon: "contract-line" },
    { key: "interns", label: "在岗花名册", icon: "team-line" }
  ];

  const st = {
    companyName: PERSONS.mentor.company || (DOMAIN.COMPANIES[0] && DOMAIN.COMPANIES[0].name) || "",
    tab: "overview",
    retentionMap: {},
    mentorMap: {}
  };

  let rootEl = null;
  let selfEmit = false;

  function emit(evt, payload) {
    selfEmit = true;
    try { STORE.emit(evt, payload); } finally { selfEmit = false; }
  }

  function curCompany() {
    return DOMAIN.COMPANIES.find(c => c.name === st.companyName) || DOMAIN.COMPANIES[0];
  }

  function coMeta(c) {
    const idx = Math.max(0, DOMAIN.COMPANIES.indexOf(c));
    const credit = c.credit || ("91441600MA52" + String(8100 + idx * 37).padStart(5, "0") + "X");
    const safetyCert = c.safetyCert || `安全生产标准化三级 · 粤安标准〔2025〕${String(108 + idx * 13)}号`;
    const safetyExpire = c.safetyExpire || "2028-06-30";
    const licExpire = c.licExpire || "2029-12-31";
    const legal = c.legal || "周*华";
    const address = c.address || `${c.area || "河源高新区"}兴业大道 ${88 + idx * 6} 号`;
    const scale = c.scale || (c.interns > 60 ? "1000 人以上" : c.interns > 30 ? "300–999 人" : "100–299 人");
    const insurer = c.insurer || INSURERS[0][0];
    const policy = c.policy || ("PZAB20264416" + String(20100 + idx * 19));
    const mentors = Array.from(new Set(["王主管", "李师傅"].concat(c.mentors || [])));
    return { credit, safetyCert, safetyExpire, licExpire, legal, address, scale, insurer, policy, mentors };
  }

  const rateMeta = r => ({ A: ["A 级", "ok"], B: ["B 级", "brand"], C: ["C 级", "warn"], D: ["D 级", "danger"], "待审核": ["待审核", "accent"], "未评级": ["未评级", ""] }[r] || [r || "未评级", ""]);
  const jobTone = s => ({ "已上架": "ok", "待系部初审": "accent", "待招就科终审": "warn", "已驳回": "danger" }[s] || "");
  const appTone = s => ({ "已投递": "accent", "面试邀请": "brand", "已录用": "ok", "学生已确认": "ok", "已婉拒": "" }[s] || "");
  const agreeTone = s => ({ "已生效": "ok", "待招就科备案": "brand", "待企业盖章": "accent", "待家长确认": "warn", "已解约": "danger" }[s] || "");

  function companyJobs(c) { return DOMAIN.JOBS.filter(j => j.company === c.name); }
  function companyApps(c) { return DOMAIN.APPLICATIONS.filter(a => a.company === c.name); }
  function companyAgreements(c) { return DOMAIN.AGREEMENTS.filter(a => a.company === c.name); }
  function companyRisks(c) { return DOMAIN.RISKS.filter(r => r.company === c.name); }
  function companyReassigns(c) { return DOMAIN.REASSIGN_REQS.filter(r => r.company === c.name); }

  function activeInterns(c) {
    const out = [];
    const seen = new Set();
    const pendingOrTerminated = new Set(
      DOMAIN.AGREEMENTS.filter(a => a.company === c.name && a.status !== "已生效").map(a => a.no)
    );
    DOMAIN.AGREEMENTS.filter(a => a.company === c.name && a.status === "已生效").forEach(a => {
      seen.add(a.no);
      out.push({
        id: a.id, no: a.no, name: a.name, cls: a.cls, dept: a.dept,
        major: (DATA.CLASSES.find(x => x.name === a.cls) || {}).major || "",
        post: a.jobTitle, mentor: st.mentorMap[a.no] || a.mentor || "王主管",
        start: a.start, end: a.end, insurance: a.insurance || "已投保", _ag: a
      });
    });
    if (window.INTERN && Array.isArray(INTERN.INTERNS)) {
      INTERN.INTERNS.filter(i => i.company === c.name && i.agree !== "已解约" && i.status !== "待重派").forEach(i => {
        if (seen.has(i.no) || pendingOrTerminated.has(i.no)) return;
        seen.add(i.no);
        const defaultMentor = i.mentor && i.mentor !== "张经理" ? i.mentor : "李师傅";
        out.push({
          id: i.id, no: i.no, name: i.name, cls: i.cls, dept: i.dept,
          major: i.major || "", post: i.post, mentor: st.mentorMap[i.no] || defaultMentor,
          start: i.start, end: "2027-06-30", insurance: "统一保单有效", _intern: i
        });
      });
    }
    return out;
  }

  function signPillsHtml(a) {
    const step = (label, done, cur, err) => `<span class="ent-pill ${err ? "err" : done ? "ok" : cur ? "cur" : ""}">${done ? icon("check-line") : ""}${esc(label)}</span>`;
    if (a.status === "已解约") {
      return `<div class="ent-pills">${step("已解约", false, false, true)}</div>`;
    }
    return `<div class="ent-pills">
      ${step("学生", a.studentSigned, !a.studentSigned)}
      <span class="ent-pill-sep">/</span>
      ${step("家长", a.parentSigned, a.studentSigned && !a.parentSigned)}
      <span class="ent-pill-sep">/</span>
      ${step("企业+险", a.companySigned, a.parentSigned && !a.companySigned)}
      <span class="ent-pill-sep">/</span>
      ${step("备案", a.schoolFiled, a.companySigned && !a.schoolFiled)}
    </div>`;
  }

  function jobAuditHtml(j) {
    const dDone = j.deptCheck && j.deptCheck.startsWith("已通过");
    const dErr = j.status === "已驳回" && !dDone;
    const oDone = j.officeCheck && j.officeCheck.startsWith("已");
    const oErr = j.status === "已驳回" && dDone;
    const p = (lb, ok, cur, err) => `<span class="ent-pill ${err ? "err" : ok ? "ok" : cur ? "cur" : ""}">${ok ? icon("check-line") : ""}${esc(lb)}</span>`;
    return `<div class="ent-pills">
      ${p("系部初审", dDone, j.status === "待系部初审", dErr)}
      <span class="ent-pill-sep">/</span>
      ${p("招就终审", oDone, j.status === "待招就科终审", oErr)}
    </div>`;
  }

  // =========================================================
  // 外框渲染
  // =========================================================
  function renderShell() {
    const c = curCompany();
    const rm = rateMeta(c.rating);
    const pendingJobs = companyJobs(c).filter(j => j.status.startsWith("待")).length;
    const pendingApps = companyApps(c).filter(a => a.status === "已投递").length;
    const pendingSign = companyAgreements(c).filter(a => a.status === "待企业盖章").length;
    const openRisks = companyRisks(c).filter(r => r.status !== "closed").length;
    const badges = { overview: openRisks, jobs: pendingJobs, resumes: pendingApps, agreements: pendingSign, interns: 0 };

    const bar = rootEl.querySelector(".ent-bar");
    bar.innerHTML = `
      <div class="ent-brand">${emblem(28)}<div><b>校企合作 · 企业服务平台</b><small>${esc(DATA.SCHOOL.name)} · 企业 HR 协同端</small></div></div>
      <div class="ent-switcher" title="切换演示合作企业">
        ${icon("building-line")}
        <select data-co-sel>${DOMAIN.COMPANIES.map(x => `<option value="${esc(x.name)}" ${x.name === c.name ? "selected" : ""}>${esc(x.name)}</option>`).join("")}</select>
        <span class="ent-rate-pill ${rm[1] === "ok" ? "ok" : rm[1] === "warn" || rm[1] === "accent" ? "warn" : ""}">${esc(rm[0])}</span>
      </div>
      <div class="ent-bar-right">
        <button class="ent-mp-btn" data-go-mentor>${icon("smartphone-line")}切至车间带教导师小程序</button>
        <div class="ent-user"><span class="avatar">张</span><div><b>张经理</b><small>企业管理员</small></div></div>
      </div>`;

    const side = rootEl.querySelector(".ent-side");
    side.innerHTML = `
      <div class="ent-co-card">
        <div class="ent-co-name">${esc(c.name)}</div>
        <div class="ent-co-meta">${tag(rm[0], rm[1])}${tag(c.industry || "合作企业", "brand")}<span>${esc(c.area || "")}</span></div>
      </div>
      <nav class="ent-nav">
        <div class="ent-nav-grp">企业事务管理</div>
        ${TABS.map(t => `<button class="ent-nav-item ${st.tab === t.key ? "on" : ""}" data-tab="${t.key}">${icon(t.icon)}<span class="ent-nav-t">${esc(t.label)}</span>${badges[t.key] ? `<span class="badge">${badges[t.key]}</span>` : ""}</button>`).join("")}
      </nav>
      <div class="ent-side-ft">
        <div class="ent-role-tip"><b>双端分工</b>：企业 HR 在本端办理资质、发岗、录用与协议盖章；车间师傅在小程序批周记、考评打分。</div>
        <button class="btn sm block" data-go-pc="intern/post">${icon("computer-line")}查看学校招就科后台</button>
      </div>`;
  }

  function renderAll() {
    if (!rootEl) return;
    renderShell();
    const host = rootEl.querySelector(".ent-body");
    host.innerHTML = `<div class="ent-page"></div>`;
    const pageEl = host.querySelector(".ent-page");
    const c = curCompany();
    if (st.tab === "overview") renderOverview(pageEl, c);
    else if (st.tab === "jobs") renderJobs(pageEl, c);
    else if (st.tab === "resumes") renderResumes(pageEl, c);
    else if (st.tab === "agreements") renderAgreements(pageEl, c);
    else renderInterns(pageEl, c);
  }

  // =========================================================
  // 1. 企业资质与总览
  // =========================================================
  function renderOverview(el, c) {
    const m = coMeta(c);
    const rm = rateMeta(c.rating);
    const jobs = companyJobs(c);
    const apps = companyApps(c);
    const agrees = companyAgreements(c);
    const risks = companyRisks(c);
    const openRisks = risks.filter(r => r.status !== "closed");
    const roster = activeInterns(c);
    const pendingApps = apps.filter(a => a.status === "已投递" || a.status === "面试邀请").length;
    const pendingSign = agrees.filter(a => a.status === "待企业盖章").length;
    const pendingJobs = jobs.filter(j => j.status.startsWith("待")).length;

    const docs = [
      ["营业执照副本", "file-text-line", `信用代码 ${m.credit} · 有效期至 ${m.licExpire}`, c.status === "待招就科审核" ? "warn" : "ok"],
      ["安全生产资质证明", "shield-check-line", `${m.safetyCert} · 至 ${m.safetyExpire}`, "ok"],
      ["实习责任保险保单", "file-shield-2-line", `${m.insurer} · ${m.policy}`, "ok"],
      ["校企合作协议", "contract-line", `年度评级 ${rm[0]} · 对口专业优先双选`, rm[1] === "danger" ? "danger" : "ok"]
    ];

    el.innerHTML = `
      <div class="page-hd">
        <div>
          <h2>企业资质与总览 ${tag(rm[0], rm[1])} ${c.status === "待招就科审核" ? tag("入驻待审核", "accent") : tag("已认证入库", "ok")}</h2>
          <p>${esc(c.name)} · ${esc(c.industry)} · ${esc(c.area)} · 统一社会信用代码 <span class="num">${esc(m.credit)}</span></p>
        </div>
        <div class="row">
          <button class="btn" data-annual>${icon("shield-check-line")}资质年审</button>
          <button class="btn primary" data-apply-co>${icon("add-line")}新企业入驻申请</button>
        </div>
      </div>
      ${kpis([
        { label: "年度校企评级", value: rm[0], icon: "award-line", foot: c.annualReview ? "已提交 2026 资质年审" : "招就科年度综合评定" },
        { label: "在岗实习生", value: fmt(roster.length), unit: "人", icon: "team-line", foot: `在线三方生效 ${agrees.filter(a => a.status === "已生效").length} 份` },
        { label: "待审简历", value: pendingApps, unit: "份", icon: "contacts-book-2-line", tone: pendingApps ? "warn" : "", foot: `累计收到投递 ${apps.length} 份` },
        { label: "待盖章协议", value: pendingSign, unit: "份", icon: "contract-line", tone: pendingSign ? "warn" : "", foot: `待招就科备案 ${agrees.filter(a => a.status === "待招就科备案").length} 份` },
        { label: "高危风险整改单", value: openRisks.length, unit: "单", icon: "alarm-warning-line", tone: openRisks.length ? "danger" : "", foot: openRisks.length ? "需企业限时整改反馈" : "当前无未结风险单" }
      ], 5)}
      <div class="ent-g2">
        <div class="col" style="gap:12px;">
          ${card("企业基础与资质信息", `
            ${desc([
              ["企业全称", `<b>${esc(c.name)}</b>`, true],
              ["营业执照编号", `<span class="num">${esc(m.credit)}</span>`, true],
              ["安全生产资质", esc(m.safetyCert), true],
              ["年度校企评级", tag(rm[0], rm[1])],
              ["法定代表人", esc(m.legal)],
              ["所属行业", esc(c.industry)],
              ["所在区域", esc(c.area)],
              ["企业规模", esc(m.scale)],
              ["企业联系人", `${esc(c.contact || "张经理")} · <span class="num">${esc(c.phone || "138****8820")}</span>`],
              ["企业地址", esc(m.address), true]
            ])}
            <div class="mt12">
              ${docs.map(d => `<div class="ent-doc"><span class="ent-doc-ic">${icon(d[1])}</span><div class="grow"><div>${esc(d[0])}</div><div class="muted" style="font-size:12px;">${esc(d[2])}</div></div>${tag(d[3] === "ok" ? "有效" : d[3] === "danger" ? "已暂停" : "待审", d[3])}</div>`).join("")}
            </div>`, `<button class="btn text sm" data-annual>更新资质</button>`)}
        </div>
        <div class="col" style="gap:12px;">
          ${card("待办业务快捷入口", `
            <div class="ent-todo" data-jump="resumes"><span class="ent-todo-ic ${pendingApps ? "warn" : ""}">${icon("contacts-book-2-line")}</span><div class="grow"><div><b>简历筛选与录用</b></div><div class="muted" style="font-size:12px;">${pendingApps ? `${pendingApps} 份学生 1+X 简历待筛选或面试` : "暂无待筛选简历"}</div></div>${pendingApps ? tag(pendingApps + " 份待办", "accent") : tag("已清空", "ok")}${icon("arrow-right-s-line")}</div>
            <div class="ent-todo" data-jump="agreements"><span class="ent-todo-ic ${pendingSign ? "warn" : ""}">${icon("contract-line")}</span><div class="grow"><div><b>三方协议盖章与传险</b></div><div class="muted" style="font-size:12px;">${pendingSign ? `${pendingSign} 份协议已完成学生与家长签字，待盖章` : "暂无待企业盖章协议"}</div></div>${pendingSign ? tag(pendingSign + " 份待签", "accent") : tag("已清空", "ok")}${icon("arrow-right-s-line")}</div>
            <div class="ent-todo" data-jump="jobs"><span class="ent-todo-ic">${icon("briefcase-4-line")}</span><div class="grow"><div><b>岗位发布与两级审核</b></div><div class="muted" style="font-size:12px;">已上架 ${jobs.filter(j => j.status === "已上架").length} 个 · 审核中 ${pendingJobs} 个</div></div>${pendingJobs ? tag(pendingJobs + " 个审核中", "warn") : tag("运行中", "brand")}${icon("arrow-right-s-line")}</div>
            <div class="ent-todo" data-jump="interns"><span class="ent-todo-ic">${icon("team-line")}</span><div class="grow"><div><b>在岗实习生与留用转正</b></div><div class="muted" style="font-size:12px;">已分配车间导师 ${m.mentors.slice(0, 2).join("、")}，可发起留用 Offer</div></div>${tag(roster.length + " 人", "brand")}${icon("arrow-right-s-line")}</div>
          `, "", true)}
          ${card("高危风险整改单", risks.length ? risks.map(r => `
            <div class="ent-risk ${r.status === "closed" ? "closed" : r.level === "mid" ? "mid" : ""}">
              <div class="row between">
                <div class="row">${tag(r.level === "high" ? "高危" : r.level === "mid" ? "中危" : "正常", r.level === "high" ? "danger" : r.level === "mid" ? "warn" : "ok")}<b>${esc(r.name)}</b><span class="muted">${esc(r.cls)} · ${esc(r.week)}</span></div>
                ${tag(r.status === "closed" ? "已结案" : r.entFeedback ? "已反馈整改" : "待企业整改", r.status === "closed" ? "ok" : r.entFeedback ? "brand" : "danger")}
              </div>
              <div class="ent-risk-tx">${esc(r.text)}</div>
              <div class="row between">
                <div class="row wrap">${r.hits.length ? r.hits.map(h => tag(h, "accent")).join("") : tag("AI 周记初审通过", "ok")}</div>
                ${r.status !== "closed" ? `<button class="btn sm primary" data-fix-risk="${esc(r.id)}">${icon("edit-box-line")}${r.entFeedback ? "补充整改" : "提交整改反馈"}</button>` : `<span class="muted" style="font-size:12px;">${esc(r.suggestion || "已归档")}</span>`}
              </div>
              ${r.entFeedback ? `<div class="muted mt8" style="font-size:12px;">企业整改回执：${esc(r.entFeedback)}</div>` : ""}
            </div>`).join("") : empty("本企业当前无实习风险整改单（可切换至「龙记汽车」或「东莞立讯」查看高危整改单）", "shield-check-line"),
            `<span class="muted" style="font-size:12px;">来源：学校 AI 风险队列</span>`)}
        </div>
      </div>`;

    on(el, "click", "[data-jump]", (e, b) => { st.tab = b.dataset.jump; renderAll(); });
    on(el, "click", "[data-apply-co]", () => openCompanyModal("apply", c));
    on(el, "click", "[data-annual]", () => openCompanyModal("review", c));
    on(el, "click", "[data-fix-risk]", (e, b) => {
      const r = DOMAIN.RISKS.find(x => x.id === b.dataset.fixRisk);
      if (!r) return;
      const fields = [
        { key: "measure", label: "整改措施", type: "select", options: ["立即恢复每日 8 小时工作制与双休", "补发并结清实习报酬", "补齐岗位劳动防护用品并复检", "调整至专业对口安全岗位"], required: true },
        { key: "note", label: "整改回执说明", type: "textarea", full: true, required: true, placeholder: "说明整改完成时间、涉及人数及核验情况" },
        { key: "proof", label: "整改凭证（工资表 / 排班表 / 防护照片）", type: "upload", full: true, placeholder: "PDF / JPG" }
      ];
      modal({
        title: `提交风险整改反馈 · ${r.id}`, width: 720,
        body: `<div class="ent-banner" style="margin-bottom:14px;"><div class="ent-b-l">${icon("alarm-warning-line")}<span>涉及学生：<b>${esc(r.name)}</b>（${esc(r.cls)}）· 命中项：${r.hits.map(esc).join("、")}</span></div></div>${form(fields)}`,
        footer: [{ text: "取消" }, { text: "提交至招就科复核", type: "primary", onClick: mCtx => {
          const v = readForm(mCtx.body, fields); if (!v) return false;
          r.entFeedback = `${v.measure}：${v.note}（${nowStr()}）`;
          if (r.status === "todo") { r.status = "doing"; r.owner = r.owner || "招就科复核中"; }
          r.logs = r.logs || [{ time: r.time, text: `AI 周记初审命中：${r.hits.map(esc).join("、")}`, tone: "danger" }];
          r.logs.push({ time: nowStr(), text: `[企业端整改反馈] ${esc(v.measure)}：${esc(v.note)}`, tone: "ok" });
          STORE.log(ACTOR, "提交实习风险整改反馈", `${r.id} · ${r.name} · ${c.name}`);
          emit("risk:update", { risk: r, from: "ent" });
          toast("整改回执已提交学校 AI 风险队列复核", "ok");
          renderAll();
        } }]
      });
    });
  }

  function openCompanyModal(mode, c) {
    const isApply = mode === "apply";
    const m = coMeta(c);
    const fields = [
      { key: "name", label: "企业名称", required: true, full: true, value: isApply ? "" : c.name, placeholder: "与营业执照完全一致" },
      { key: "credit", label: "营业执照编号（统一社会信用代码）", required: true, value: isApply ? "" : m.credit, placeholder: "18 位数字或大写字母" },
      { key: "industry", label: "所属行业", type: "select", options: IND_LIST, value: isApply ? "智能制造" : c.industry, required: true },
      { key: "area", label: "所在区域", type: "select", options: AREA_LIST, value: isApply ? "河源高新区" : c.area, required: true },
      { key: "safetyCert", label: "安全生产资质编号", required: true, value: isApply ? "安全生产标准化三级 · 粤安标准〔2026〕" : m.safetyCert },
      { key: "licExpire", label: "资质有效期至", type: "date", required: true, value: isApply ? "2029-12-31" : m.licExpire },
      { key: "contact", label: "企业联系人", required: true, value: isApply ? "" : (c.contact || "张经理") },
      { key: "phone", label: "联系电话", required: true, value: isApply ? "" : (c.phone || "138****8820") },
      { key: "licFile", label: "营业执照扫描件", type: "upload", placeholder: "PDF / JPG" },
      { key: "safeFile", label: "安全生产资质证明", type: "upload", placeholder: "PDF / JPG" },
      { key: "remark", label: isApply ? "拟对接专业与合作说明" : "年审变更说明", type: "textarea", full: true, placeholder: "如拟接收专业部、实习岗位数量、食宿与保险保障说明" }
    ];
    modal({
      title: isApply ? "提交新企业入驻申请" : `企业资质年审 · ${esc(c.name)}`, width: 720,
      body: `<div class="ent-banner" style="margin-bottom:14px;"><div class="ent-b-l">${icon("information-line")}<span>${isApply ? "提交后进入招生与就业指导科企业库审核队列，审核通过后可发布实习岗位。" : "资质年审信息提交后同步更新学校企业库档案。"}</span></div></div>${form(fields)}`,
      footer: [{ text: "取消" }, { text: isApply ? "提交入驻申请" : "提交资质年审", type: "primary", onClick: mCtx => {
        const v = readForm(mCtx.body, fields); if (!v) return false;
        const phoneMasked = v.phone.length >= 11 && !v.phone.includes("*") ? v.phone.slice(0, 3) + "****" + v.phone.slice(-4) : v.phone;
        if (isApply) {
          if (DOMAIN.COMPANIES.some(x => x.name === v.name)) { toast("该企业已在合作企业库中", "warn"); return false; }
          const nc = {
            id: "QY" + String(DOMAIN.COMPANIES.length + 1).padStart(3, "0"),
            name: v.name, industry: v.industry, area: v.area, interns: 0, rating: "待审核",
            agreement: 0, risk: 0, contact: maskName(v.contact), phone: phoneMasked,
            credit: v.credit.toUpperCase(), safetyCert: v.safetyCert, licExpire: v.licExpire,
            status: "待招就科审核", mentors: ["王主管", "李师傅"], hist: [], visits: [], logs: []
          };
          DOMAIN.COMPANIES.unshift(nc);
          if (window.INTERN && Array.isArray(INTERN.COMPANIES) && !INTERN.COMPANIES.some(x => x.name === nc.name)) {
            INTERN.COMPANIES.unshift({ ...nc, depts: ["智能制造专业部"], since: 2026, scale: "100–299 人", insurer: INSURERS[0][0], policy: "待投保", capital: "500 万元", legal: maskName(v.contact), address: v.area });
          }
          st.companyName = nc.name;
          STORE.log(ACTOR, "提交新企业入驻申请", nc.name, "成功", "联系人电话已脱敏");
          emit("company:update", { company: nc, action: "apply" });
          toast(`已提交「${nc.name}」入驻申请，已同步至招就科企业库`, "ok");
        } else {
          c.credit = v.credit.toUpperCase();
          c.industry = v.industry;
          c.area = v.area;
          c.safetyCert = v.safetyCert;
          c.licExpire = v.licExpire;
          c.contact = v.contact;
          c.phone = phoneMasked;
          c.annualReview = nowStr();
          STORE.log(ACTOR, "提交企业资质年审", `${c.name} · 有效期至 ${v.licExpire}`, "成功", "联系电话已脱敏");
          emit("company:update", { company: c, action: "review" });
          toast("企业资质年审材料已提交并同步学校企业库", "ok");
        }
        renderAll();
      } }]
    });
  }

  // =========================================================
  // 2. 岗位发布与审核
  // =========================================================
  function renderJobs(el, c) {
    const list = () => companyJobs(c);
    const L = list();
    const waitDept = L.filter(j => j.status === "待系部初审").length;
    const waitOffice = L.filter(j => j.status === "待招就科终审").length;
    const online = L.filter(j => j.status === "已上架").length;

    el.innerHTML = `
      <div class="page-hd">
        <div>
          <h2>岗位发布与审核</h2>
          <p>企业发布实习/就业岗位，经对口专业部初审、招就科终审上架后，学生可在小程序岗位大厅一键投递 1+X 简历</p>
        </div>
        <div class="row">
          <button class="btn" data-go-pc="intern/post">${icon("computer-line")}去 PC 岗位库审核</button>
          <button class="btn primary" data-new-job>${icon("add-line")}发布新岗位</button>
        </div>
      </div>
      ${kpis([
        { label: "本企业岗位", value: L.length, unit: "个", icon: "briefcase-4-line", foot: `计划招聘 ${L.reduce((s, j) => s + (+j.count || 0), 0)} 人` },
        { label: "已上架招募", value: online, unit: "个", icon: "checkbox-circle-line", foot: "学生端岗位大厅可见" },
        { label: "两级审核中", value: waitDept + waitOffice, unit: "个", icon: "survey-line", tone: (waitDept + waitOffice) ? "warn" : "", foot: `待系部初审 ${waitDept} · 待招就科终审 ${waitOffice}` },
        { label: "投递 / 录用", value: `${L.reduce((s, j) => s + (+j.applied || 0), 0)} / ${L.reduce((s, j) => s + (+j.hired || 0), 0)}`, unit: "人", icon: "user-follow-line", foot: "含 1+X 电子简历投递" }
      ], 4)}
      <div class="ent-flow">
        <div class="ent-flow-node"><span class="ent-flow-num">1</span><div><b>企业提交岗位</b><span>明确专业、人数、薪资与工时</span></div></div>
        <div class="ent-flow-node ${waitDept ? "warn" : ""}"><span class="ent-flow-num">2</span><div><b>专业部对口初审</b><span>当前待审 ${waitDept} 个</span></div></div>
        <div class="ent-flow-node ${waitOffice ? "warn" : ""}"><span class="ent-flow-num">3</span><div><b>招就科终审上架</b><span>当前待审 ${waitOffice} 个</span></div></div>
        <div class="ent-flow-node ok"><span class="ent-flow-num">4</span><div><b>学生端在线投递</b><span>已上架 ${online} 个岗位</span></div></div>
      </div>
      <div class="card" data-tbl></div>`;

    table(el.querySelector("[data-tbl]"), {
      rowKey: "id", pageSize: 10, dataFn: list,
      filters: [
        { key: "q", placeholder: "岗位名称 / 专业", match: (r, v) => (r.title + r.major + r.id).includes(v) },
        { key: "status", label: "审核状态", type: "select", options: ["待系部初审", "待招就科终审", "已上架", "已驳回"], width: 140 }
      ],
      columns: [
        { title: "岗位编号", width: 105, render: r => `<span class="num">${esc(r.id)}</span>` },
        { title: "岗位名称", render: r => `<b>${esc(r.title)}</b><div class="muted" style="font-size:12px;">${esc(r.pay)} · ${esc(r.place)}</div>` },
        { title: "对口专业部 / 专业", render: r => `<div>${esc(r.dept)}</div><div class="muted" style="font-size:12px;">${esc(r.major)}</div>` },
        { title: "计划人数", align: "right", width: 84, render: r => `<span class="num">${r.count} 人</span>` },
        { title: "投递 / 录用", align: "right", width: 96, render: r => `<span class="num">${r.applied || 0} / ${r.hired || 0}</span>` },
        { title: "两级审核进度", width: 185, render: r => jobAuditHtml(r) },
        { title: "状态", width: 108, render: r => tag(r.status, jobTone(r.status)) },
        { title: "发布日期", width: 100, render: r => `<span class="num">${esc(r.createdAt || TODAY)}</span>` },
        { title: "操作", cls: "c-ops", render: r => ops([
          { op: "detail", text: "详情" },
          r.status === "已上架" ? { op: "resumes", text: "看简历" } : null,
          r.status === "已驳回" ? { op: "resubmit", text: "重提" } : null
        ]) }
      ],
      onRowClick: r => openJobDetail(r),
      onOp: (op, r) => {
        if (op === "resumes") { st.tab = "resumes"; renderAll(); }
        else if (op === "resubmit") {
          r.status = "待系部初审"; r.deptCheck = "待审"; r.officeCheck = "待审";
          STORE.log(ACTOR, "重新提交实习岗位审核", `${r.id} ${r.title}`);
          emit("job:update", { job: r });
          toast("已重新提交至对口专业部初审", "ok");
          renderAll();
        } else openJobDetail(r);
      }
    });

    on(el, "click", "[data-new-job]", () => openNewJobDrawer(c));
  }

  function openJobDetail(j) {
    const dDone = j.deptCheck && j.deptCheck.startsWith("已通过");
    const oDone = j.officeCheck && j.officeCheck.startsWith("已");
    const isRej = j.status === "已驳回";
    const flow = [
      { label: "企业发布", meta: j.createdAt || TODAY, state: "done" },
      { label: "专业部初审", meta: esc(j.deptCheck || "待审"), state: isRej && !dDone ? "err" : dDone ? "done" : "cur" },
      { label: "招就科终审", meta: esc(j.officeCheck || "待审"), state: isRej && dDone ? "err" : oDone ? "done" : dDone ? "cur" : "" },
      { label: "上架双选", meta: j.status === "已上架" ? `已收 ${j.applied || 0} 份简历` : "", state: j.status === "已上架" ? "done" : "" }
    ];
    drawer({
      title: `岗位详情 · ${esc(j.title)}`, width: 760,
      body: `
        <div class="row wrap" style="gap:8px;margin-bottom:14px;">${tag(j.status, jobTone(j.status))}<b>${esc(j.title)}</b><span class="muted">${esc(j.id)} · ${esc(j.company)}</span></div>
        ${steps(flow)}
        <div class="mt16">${desc([
          ["对口专业部", esc(j.dept)],
          ["对口专业", esc(j.major)],
          ["招聘人数", `<span class="num">${j.count} 人</span>`],
          ["月薪待遇", esc(j.pay)],
          ["工作地点", esc(j.place), true],
          ["投递 / 录用", `<span class="num">${j.applied || 0} / ${j.hired || 0}</span>`],
          ["系部初审意见", esc(j.deptCheck || "待审")],
          ["招就科终审意见", esc(j.officeCheck || "待审")],
          ["岗位说明与保障", esc(j.desc || "—"), true]
        ])}</div>
        ${j.status.startsWith("待") ? `<div class="ent-banner mt12"><div class="ent-b-l">${icon("information-line")}<span>当前岗位正在学校审批队列，可点击下方按钮直接前往 PC「实习就业 / 岗位库」演示两级审核。</span></div></div>` : ""}`,
      footer: [
        { text: "关闭" },
        ...(j.status.startsWith("待") ? [{ text: "前往 PC 岗位库审核", type: "primary", onClick: () => PC.go("intern/post") }] : [])
      ]
    });
  }

  function openNewJobDrawer(c) {
    const m = coMeta(c);
    const defaultDept = (c.depts && c.depts[0]) || DEPT_NAMES[0];
    const defaultMajor = (DEPTS.find(d => d.name === defaultDept) || DEPTS[0]).majors[0];
    const fields = [
      { key: "title", label: "岗位名称", required: true, full: true, placeholder: "例：五轴数控加工工艺员（顶岗）" },
      { key: "dept", label: "对口专业部", type: "select", options: DEPT_NAMES, value: defaultDept, required: true },
      { key: "major", label: "对口专业", type: "select", options: ALL_MAJORS, value: defaultMajor, required: true },
      { key: "count", label: "计划招聘人数", type: "number", required: true, value: 6 },
      { key: "pay", label: "月薪待遇", required: true, value: "3,500–4,300 元/月" },
      { key: "place", label: "工作地点", required: true, full: true, value: m.address },
      { key: "rule", label: "工时与保险承诺", type: "radio", options: ["8 小时白班 · 购买实习责任险", "不安排夜班与超时加班 · 包食宿"], value: "8 小时白班 · 购买实习责任险", full: true },
      { key: "desc", label: "岗位职责与安全防护说明", type: "textarea", full: true, required: true, placeholder: "说明实训内容、导师带教安排、劳动防护用品配备与转正留用政策" }
    ];
    const d = drawer({
      title: "发布新实习岗位", width: 760,
      body: `<div class="ent-banner" style="margin-bottom:14px;"><div class="ent-b-l">${icon("information-line")}<span>新岗位提交后初始状态为<b>待系部初审</b>，经对口专业部初审、招就科终审后自动上架至学生小程序。</span></div></div>${form(fields)}`,
      footer: [{ text: "取消" }, { text: "提交岗位审核", type: "primary", onClick: dd => {
        const v = readForm(dd.body, fields); if (!v) return false;
        const job = {
          id: "GW" + (202601 + DOMAIN.JOBS.length + 1),
          company: c.name, title: v.title, dept: v.dept, major: v.major,
          count: Math.max(1, +v.count || 1), applied: 0, hired: 0,
          pay: v.pay, place: v.place, desc: `${v.desc}（${v.rule}）`,
          status: "待系部初审", deptCheck: "待审", officeCheck: "待审", createdAt: TODAY
        };
        DOMAIN.JOBS.unshift(job);
        STORE.log(ACTOR, "企业发布实习岗位", `${c.name} · ${job.title}（${job.count} 人）`);
        emit("job:add", { job });
        toast("岗位已发布（待系部初审），可前往 PC「实习就业 / 岗位库」查看审核", "ok", 3400);
        renderAll();
      } }]
    });
    const deptSel = d.body.querySelector('select[name="dept"]');
    const majorSel = d.body.querySelector('select[name="major"]');
    if (deptSel && majorSel) {
      deptSel.addEventListener("change", () => {
        const dp = DEPTS.find(x => x.name === deptSel.value);
        if (dp && dp.majors.length) {
          majorSel.innerHTML = dp.majors.map(mj => `<option value="${esc(mj)}">${esc(mj)}</option>`).join("");
        }
      });
    }
  }

  // =========================================================
  // 3. 简历筛选与录用
  // =========================================================
  function renderResumes(el, c) {
    const list = () => companyApps(c);
    const L = list();
    el.innerHTML = `
      <div class="page-hd">
        <div>
          <h2>简历筛选与录用</h2>
          <p>审阅学生从小程序投递的 1+X 电子简历（含技能证书、德育量化与学业均分），在线发起面试与录用 Offer</p>
        </div>
        <div class="row">
          <button class="btn" data-go-stu>${icon("smartphone-line")}小程序学生端查收 Offer</button>
        </div>
      </div>
      ${kpis([
        { label: "收到简历", value: L.length, unit: "份", icon: "contacts-book-2-line", foot: "含 1+X 证书核验信息" },
        { label: "待筛选", value: L.filter(a => a.status === "已投递").length, unit: "份", icon: "survey-line", tone: L.some(a => a.status === "已投递") ? "warn" : "" },
        { label: "面试邀请中", value: L.filter(a => a.status === "面试邀请").length, unit: "人", icon: "calendar-check-line" },
        { label: "已录用 / 确认", value: L.filter(a => a.status === "已录用" || a.status === "学生已确认").length, unit: "人", icon: "checkbox-circle-line", foot: "学生确认后生成三方协议" }
      ], 4)}
      <div class="card" data-tbl></div>`;

    table(el.querySelector("[data-tbl]"), {
      rowKey: "id", pageSize: 10, dataFn: list,
      filters: [
        { key: "q", placeholder: "学生姓名 / 学号 / 岗位", width: 210, match: (r, v) => (r.name + r.no + r.jobTitle + r.certs).includes(v) },
        { key: "status", label: "状态", type: "select", options: ["已投递", "面试邀请", "已录用", "学生已确认", "已婉拒"], width: 130 }
      ],
      columns: [
        { title: "学生", render: r => `<b>${esc(r.name)}</b> <span class="muted num">${esc(r.no)}</span><div class="muted" style="font-size:12px;">${esc(r.cls)} · ${esc(r.dept)}</div>` },
        { title: "应聘岗位", render: r => `<b>${esc(r.jobTitle)}</b><div class="muted" style="font-size:12px;">投递 ${esc(r.appliedAt)}</div>` },
        { title: "1+X 证书与竞赛", render: r => `<span>${esc(r.certs || "—")}</span>` },
        { title: "德育 / 均分", align: "right", width: 108, render: r => `<span class="num"><b>${r.moral ?? "—"}</b> / ${r.gpa ?? "—"}</span>` },
        { title: "进展说明", render: r => `<span class="muted">${esc(r.offerNote || r.interviewTime || r.note || "—")}</span>` },
        { title: "状态", width: 96, render: r => tag(r.status, appTone(r.status)) },
        { title: "操作", cls: "c-ops", render: r => ops([
          { op: "view", text: "电子简历" },
          r.status === "已投递" ? { op: "interview", text: "邀面试" } : null,
          (r.status === "已投递" || r.status === "面试邀请") ? { op: "offer", text: "发 Offer" } : null,
          (r.status === "已投递" || r.status === "面试邀请") ? { op: "reject", text: "婉拒", danger: true } : null,
          r.status === "已录用" ? { op: "goStu", text: "学生端查收" } : null
        ]) }
      ],
      onRowClick: r => openResumeDrawer(r),
      onOp: (op, r) => {
        if (op === "interview") openInterviewModal(r);
        else if (op === "offer") openOfferModal(r);
        else if (op === "reject") rejectApp(r);
        else if (op === "goStu") App.go("mp", "student");
        else openResumeDrawer(r);
      }
    });

    on(el, "click", "[data-go-stu]", () => App.go("mp", "student"));
  }

  function openResumeDrawer(a) {
    const canAct = a.status === "已投递" || a.status === "面试邀请";
    const d = drawer({
      title: `电子简历 · ${esc(a.name)}`, width: 760,
      body: `
        <div class="ent-resume-hd">
          <div class="ent-resume-ava">${esc((a.name || "生")[0])}</div>
          <div class="grow">
            <div class="row" style="gap:8px;"><b style="font-size:16px;">${esc(a.name)}</b>${tag(a.status, appTone(a.status))}<span class="muted num">${esc(a.no)}</span></div>
            <div class="muted" style="font-size:13px;margin-top:4px;">${esc(a.cls)} · ${esc(a.dept)} · 应聘 ${esc(a.jobTitle)}</div>
          </div>
          <div class="ent-resume-stat">
            <div><b>${a.moral ?? "—"}</b><span>德育量化分</span></div>
            <div><b>${a.gpa ?? "—"}</b><span>学业均分</span></div>
          </div>
        </div>
        ${desc([
          ["投递编号", `<span class="num">${esc(a.id)}</span>`],
          ["投递时间", `<span class="num">${esc(a.appliedAt)}</span>`],
          ["应聘岗位", `<b>${esc(a.jobTitle)}</b>`, true],
          ["1+X 职业技能证书与获奖", `${tag("学校教务核验", "ok")} ${esc(a.certs || "暂无")}`, true],
          ["学生自荐说明", esc(a.note || "专业对口，已完成校内实训安全准入考核。"), true],
          ...(a.interviewTime ? [["面试安排", esc(a.interviewTime), true]] : []),
          ...(a.offerNote ? [["录用 Offer 说明", `<b>${esc(a.offerNote)}</b>`, true]] : [])
        ])}
        ${a.status === "已录用" ? `<div class="ent-banner mt12"><div class="ent-b-l">${icon("checkbox-circle-line")}<span>已发送录用 Offer，等待学生在小程序确认并生成三方协议。</span></div><button class="btn sm primary" data-jump-stu>${icon("smartphone-line")}切至学生端查收 Offer</button></div>` : ""}`,
      footer: canAct ? [
        { text: "婉拒", type: "danger", onClick: () => rejectApp(a) },
        ...(a.status === "已投递" ? [{ text: "邀请面试", onClick: () => openInterviewModal(a) }] : []),
        { text: "发送录用 Offer", type: "primary", onClick: () => openOfferModal(a) }
      ] : [
        { text: "关闭" },
        ...(a.status === "已录用" ? [{ text: "去小程序学生端查收 Offer", type: "primary", onClick: () => App.go("mp", "student") }] : [])
      ]
    });
    on(d.el, "click", "[data-jump-stu]", () => { d.close(); App.go("mp", "student"); });
  }

  function openInterviewModal(a) {
    const fields = [
      { key: "time", label: "面试时间", type: "datetime", required: true, value: "2026-12-06T14:30" },
      { key: "way", label: "面试方式", type: "select", options: ["企业微信视频面", "校内双选室现场面", "企业园区实地参观面"], required: true },
      { key: "note", label: "面试准备提醒", type: "textarea", full: true, value: "请提前 10 分钟进入面试会议，准备 1+X 证书电子版与实训作品简介。" }
    ];
    modal({
      title: `发送面试邀请 · ${esc(a.name)}`, width: 720, body: form(fields),
      footer: [{ text: "取消" }, { text: "发送邀请", type: "primary", onClick: mCtx => {
        const v = readForm(mCtx.body, fields); if (!v) return false;
        a.status = "面试邀请";
        a.interviewTime = `${v.time.replace("T", " ")} · ${v.way}`;
        STORE.log(ACTOR, "发送面试邀请", `${a.name} · ${a.jobTitle}`);
        emit("app:update", { app: a });
        toast(`已向 ${a.name} 发送面试邀请，学生小程序已同步提醒`, "ok");
        renderAll();
      } }]
    });
  }

  function openOfferModal(a) {
    const fields = [
      { key: "salary", label: "实习津贴 / 月薪", required: true, value: "月薪 3,800 元 + 包食宿 + 实习责任险" },
      { key: "reportDate", label: "预计报到日期", type: "date", required: true, value: "2026-12-15" },
      { key: "mentor", label: "拟分配带教导师", type: "select", options: ["王主管", "李师傅", "陈工程师"] },
      { key: "note", label: "录用附言", type: "textarea", full: true, value: "欢迎加入公司顶岗实习，请在小程序确认录用后签署电子三方协议。" }
    ];
    modal({
      title: `发送录用 Offer · ${esc(a.name)}`, width: 720, body: form(fields),
      footer: [{ text: "取消" }, { text: "确认发送 Offer", type: "primary", onClick: mCtx => {
        const v = readForm(mCtx.body, fields); if (!v) return false;
        const wasHired = a.status === "已录用" || a.status === "学生已确认";
        a.status = "已录用";
        a.offerNote = `${v.salary}，报到日 ${v.reportDate}，带教导师 ${v.mentor}`;
        if (!wasHired) {
          const j = DOMAIN.JOBS.find(x => x.id === a.jobId);
          if (j) j.hired = (j.hired || 0) + 1;
        }
        STORE.log(ACTOR, "发送实习录用 Offer", `${a.name} · ${a.jobTitle}`);
        emit("app:update", { app: a });
        renderAll();
        confirm(`已向 <b>${esc(a.name)}</b> 发送录用 Offer（状态：已录用）。是否立即跳转至「小程序 · 学生端」查收并确认 Offer？`, () => App.go("mp", "student"), { title: "录用 Offer 已发出", okText: "去学生端查收 Offer" });
      } }]
    });
  }

  function rejectApp(a) {
    confirm(`确定婉拒 <b>${esc(a.name)}</b>（${esc(a.cls)}）对「${esc(a.jobTitle)}」的简历投递？`, () => {
      a.status = "已婉拒";
      STORE.log(ACTOR, "婉拒学生简历", `${a.name} · ${a.jobTitle}`);
      emit("app:update", { app: a });
      toast(`已更新 ${a.name} 的投递状态为「已婉拒」`, "info");
      renderAll();
    }, { danger: true, okText: "确认婉拒" });
  }

  // =========================================================
  // 4. 三方协议与实习保险
  // =========================================================
  function renderAgreements(el, c) {
    const list = () => companyAgreements(c);
    const L = list();
    const waitParent = L.filter(a => a.status === "待家长确认").length;
    const waitCo = L.filter(a => a.status === "待企业盖章").length;
    const waitSch = L.filter(a => a.status === "待招就科备案").length;
    const okCnt = L.filter(a => a.status === "已生效").length;

    el.innerHTML = `
      <div class="page-hd">
        <div>
          <h2>三方协议与实习保险</h2>
          <p>四方电子签章闭环：学生确认 → 家长监护人签字 → 企业盖章并上传实习责任险 → 招就科备案生效</p>
        </div>
        <div class="row">
          <button class="btn" data-go-parent>${icon("parent-line")}小程序家长端签字</button>
          <button class="btn" data-go-pc="intern/agreement">${icon("computer-line")}去 PC 招就科备案</button>
        </div>
      </div>
      ${kpis([
        { label: "本企业协议", value: L.length, unit: "份", icon: "contract-line", foot: `待家长确认 ${waitParent} 份` },
        { label: "待企业盖章", value: waitCo, unit: "份", icon: "edit-box-line", tone: waitCo ? "warn" : "", foot: "须同步上传实习责任险" },
        { label: "待招就科备案", value: waitSch, unit: "份", icon: "shield-check-line", foot: "企业已盖章，待校方核验" },
        { label: "已备案生效", value: okCnt, unit: "份", icon: "checkbox-circle-line", foot: "纳入在岗花名册与打卡" }
      ], 4)}
      <div class="card" data-tbl></div>`;

    table(el.querySelector("[data-tbl]"), {
      rowKey: "id", pageSize: 10, dataFn: list,
      filters: [
        { key: "q", placeholder: "协议编号 / 学生 / 岗位", width: 210, match: (r, v) => (r.id + r.name + r.no + r.jobTitle).includes(v) },
        { key: "status", label: "签署状态", type: "select", options: ["待家长确认", "待企业盖章", "待招就科备案", "已生效", "已解约"], width: 140 }
      ],
      columns: [
        { title: "协议编号", width: 112, render: r => `<span class="num">${esc(r.id)}</span>` },
        { title: "学生", render: r => `<b>${esc(r.name)}</b> <span class="muted num">${esc(r.no)}</span><div class="muted" style="font-size:12px;">${esc(r.cls)}</div>` },
        { title: "岗位与期限", render: r => `<div>${esc(r.jobTitle)}</div><div class="muted num" style="font-size:12px;">${esc(r.start)} ~ ${esc(r.end)}</div>` },
        { title: "四方签章进度", width: 250, render: r => signPillsHtml(r) },
        { title: "实习责任险", render: r => r.insurance ? `<span class="tag ok">${icon("file-shield-2-line")}${esc(r.insurance)}</span>` : `<span class="muted">待上传保单</span>` },
        { title: "状态", width: 112, render: r => tag(r.status, agreeTone(r.status)) },
        { title: "操作", cls: "c-ops", render: r => ops([
          r.status === "待企业盖章" ? { op: "stamp", text: "上传责任险并盖章" } : { op: "detail", text: "详情" },
          r.status === "待招就科备案" ? { op: "goPc", text: "去招就科备案" } : null
        ]) }
      ],
      onRowClick: r => openAgreementDrawer(r, c),
      onOp: (op, r) => {
        if (op === "goPc") PC.go("intern/agreement");
        else openAgreementDrawer(r, c);
      }
    });

    on(el, "click", "[data-go-parent]", () => App.go("mp", "parent"));
  }

  function openAgreementDrawer(ag, c) {
    const m = coMeta(c);
    const canStamp = ag.status === "待企业盖章";
    const flow = [
      { label: "学生确认", meta: ag.studentSigned ? "已确认" : "待确认", state: ag.studentSigned ? "done" : "cur" },
      { label: "家长监护人签字", meta: ag.parentSigned ? "电子签已核验" : "待监护人签字", state: ag.parentSigned ? "done" : ag.studentSigned ? "cur" : "" },
      { label: "企业盖章 + 责任险", meta: ag.companySigned ? "已盖章传险" : "待企业处理", state: ag.companySigned ? "done" : ag.parentSigned ? "cur" : "" },
      { label: "招就科备案", meta: ag.schoolFiled ? "已备案生效" : "待校方核验", state: ag.status === "已解约" ? "err" : ag.schoolFiled ? "done" : ag.companySigned ? "cur" : "" }
    ];
    const stampFields = [
      { key: "insurer", label: "承保机构", type: "select", options: INSURERS.map(x => ({ value: x[1], label: x[0] })), required: true },
      { key: "policyNo", label: "实习责任险保单号", required: true, value: m.policy },
      { key: "insFile", label: "上传实习责任险保单（PDF / JPG）", type: "upload", full: true, placeholder: "点击上传电子保单扫描件" },
      { key: "mentor", label: "指派车间带教导师", type: "select", options: m.mentors, value: ag.mentor || "王主管" },
      { key: "confirmSeal", label: "电子公章授权确认", type: "radio", options: ["同意条款并加盖企业电子公章"], value: "同意条款并加盖企业电子公章" }
    ];

    const d = drawer({
      title: canStamp ? `上传责任险并电子盖章 · ${ag.id}` : `三方协议详情 · ${ag.id}`, width: 760,
      body: `
        <div class="row wrap" style="gap:8px;margin-bottom:14px;">${tag(ag.status, agreeTone(ag.status))}<b>${esc(ag.name)}</b><span class="muted">${esc(ag.cls)} · ${esc(ag.jobTitle)}</span></div>
        ${steps(flow)}
        <div class="mt16">${desc([
          ["甲方（学校）", "河源理工学校"],
          ["乙方（实习单位）", esc(ag.company)],
          ["丙方（学生）", `${esc(ag.name)}（${esc(ag.no)}）`],
          ["监护人确认", ag.parentSigned ? tag("家长已电子签字", "ok") : tag("待家长在小程序确认", "warn")],
          ["实习岗位", esc(ag.jobTitle)],
          ["实习期限", `<span class="num">${esc(ag.start)} 至 ${esc(ag.end)}</span>`],
          ["车间带教导师", esc(ag.mentor || "王主管")],
          ["实习责任险保单", ag.insurance ? tag(ag.insurance, "ok") : tag("尚未上传", "warn")]
        ])}</div>
        ${canStamp ? `
          <div class="card mt12">
            <div class="card-hd"><h3>上传实习责任险并电子盖章</h3></div>
            <div class="card-bd">
              ${form(stampFields)}
              <div class="ent-seal-box mt12">
                <div>
                  <b>企业电子公章预览</b>
                  <div class="muted" style="font-size:12px;margin-top:4px;">${esc(c.name)} · 信用代码 ${esc(m.credit)}</div>
                  <div class="muted" style="font-size:12px;">加盖后协议自动流转至河源理工学校招生与就业指导科备案。</div>
                </div>
                <div class="ent-seal-mark"><span>电子合同章</span><span>${esc(TODAY)}</span></div>
              </div>
            </div>
          </div>` : ""}
        ${ag.status === "待家长确认" ? `<div class="ent-banner mt12"><div class="ent-b-l">${icon("parent-line")}<span>中职生三方协议须先经监护人微信确认，完成后企业方可盖章。</span></div><button class="btn sm primary" data-jump-parent>去小程序家长端签字</button></div>` : ""}
        ${ag.status === "待招就科备案" ? `<div class="ent-banner mt12"><div class="ent-b-l">${icon("shield-check-line")}<span>企业已完成盖章与责任险上传，等待学校招就科核验备案生效。</span></div><button class="btn sm primary" data-jump-pc>前往 PC 三方协议备案</button></div>` : ""}`,
      footer: canStamp ? [
        { text: "取消" },
        { text: "确认盖章并提交招就科备案", type: "primary", onClick: dd => {
          const v = readForm(dd.body, stampFields); if (!v) return false;
          ag.companySigned = true;
          ag.insurance = `${v.insurer}实习责任险_2026_${ag.no.slice(-4)}.pdf`;
          ag.mentor = v.mentor;
          ag.status = "待招就科备案";
          STORE.log(ACTOR, "三方协议企业盖章并上传责任险", `${ag.id} · ${ag.name} · ${ag.insurance}`);
          emit("agreement:sign", { agreement: ag, actor: "company" });
          toast(`已完成电子盖章并上传「${ag.insurance}」，协议已推送至招就科备案`, "ok", 3200);
          renderAll();
        } }
      ] : [{ text: "关闭" }]
    });
    on(d.el, "click", "[data-jump-parent]", () => { d.close(); App.go("mp", "parent"); });
    on(d.el, "click", "[data-jump-pc]", () => { d.close(); PC.go("intern/agreement"); });
  }

  // =========================================================
  // 5. 在岗花名册与留用/退岗
  // =========================================================
  function renderInterns(el, c) {
    const m = coMeta(c);
    const list = () => activeInterns(c);
    const L = list();
    const reqs = companyReassigns(c);
    const retentionCnt = L.filter(i => st.retentionMap[i.no]).length;
    const mentorOpts = Array.from(new Set(m.mentors.concat(L.map(i => i.mentor))));

    el.innerHTML = `
      <div class="page-hd">
        <div>
          <h2>在岗花名册与留用 / 退岗</h2>
          <p>管理本企业已生效实习生，分配车间带教导师、发起毕业留用转正 Offer 或申请退岗调岗</p>
        </div>
        <div class="row">
          <button class="btn" data-go-pc="intern/destination">${icon("computer-line")}查看 PC 就业去向</button>
          <button class="btn primary" data-go-mentor>${icon("smartphone-line")}切至车间带教导师小程序</button>
        </div>
      </div>
      ${kpis([
        { label: "在岗实习生", value: L.length, unit: "人", icon: "team-line", foot: "三方协议已备案生效" },
        { label: "车间带教导师", value: Math.max(2, new Set(L.map(i => i.mentor)).size), unit: "名", icon: "user-star-line", foot: "小程序批阅周记与考评" },
        { label: "已发留用转正", value: retentionCnt, unit: "人", icon: "medal-line", foot: "实时同步至学校就业去向" },
        { label: "退岗 / 调岗申请", value: reqs.filter(r => r.status === "待处理").length, unit: "单", icon: "swap-line", tone: reqs.some(r => r.status === "待处理") ? "warn" : "", foot: `累计 ${reqs.length} 条记录` }
      ], 4)}
      <div class="card" data-tbl></div>
      ${reqs.length ? `<div class="card">
        <div class="card-hd"><h3>退岗 / 调岗申请进度</h3><button class="btn text sm" data-go-pc="intern/agreement">前往 PC 三方协议处理</button></div>
        <div class="card-bd flush">
          <table class="tbl">
            <thead><tr><th>申请编号</th><th>学生</th><th>班级</th><th>原因说明</th><th>申请时间</th><th>状态</th></tr></thead>
            <tbody>${reqs.map(r => `<tr><td class="num">${esc(r.id)}</td><td><b>${esc(r.name)}</b> <span class="muted num">${esc(r.no)}</span></td><td>${esc(r.cls)}</td><td class="muted">${esc(r.reason)}</td><td class="num">${esc(r.time)}</td><td>${tag(r.status, r.status === "待处理" ? "accent" : r.status === "已解约重派" ? "ok" : "")}</td></tr>`).join("")}</tbody>
          </table>
        </div>
      </div>` : ""}`;

    table(el.querySelector("[data-tbl]"), {
      rowKey: "no", pageSize: 10, dataFn: list,
      filters: [
        { key: "q", placeholder: "姓名 / 学号 / 岗位", match: (r, v) => (r.name + r.no + r.post + r.cls).includes(v) },
        { key: "mentor", label: "带教导师", type: "select", options: mentorOpts, width: 130 }
      ],
      columns: [
        { title: "学生", render: r => `<b>${esc(r.name)}</b> <span class="muted num">${esc(r.no)}</span>` },
        { title: "班级 / 专业部", render: r => `<div>${esc(r.cls)}</div><div class="muted" style="font-size:12px;">${esc(r.dept)}</div>` },
        { title: "实习岗位", render: r => esc(r.post) },
        { title: "车间带教导师", width: 120, render: r => tag(r.mentor, "brand") },
        { title: "实习期限", width: 165, render: r => `<span class="num">${esc(r.start)} ~ ${esc(r.end)}</span>` },
        { title: "留用 / 状态", width: 136, render: r => {
          const ret = st.retentionMap[r.no];
          const hasReq = reqs.some(x => x.no === r.no && x.status === "待处理");
          if (hasReq) return tag("退岗审批中", "warn");
          if (ret) return tag(`已发留用 ¥${fmt(ret.salary)}`, "ok");
          return tag("在岗实习", "brand");
        } },
        { title: "操作", cls: "c-ops", render: r => {
          const ret = st.retentionMap[r.no];
          const hasReq = reqs.some(x => x.no === r.no && x.status === "待处理");
          return ops([
            { op: "mentor", text: "调整导师" },
            !ret && !hasReq ? { op: "retention", text: "发起留用" } : null,
            !hasReq ? { op: "reassign", text: "申请退岗", danger: true } : null
          ]);
        } }
      ],
      onOp: (op, r) => {
        if (op === "mentor") openMentorModal(r, m.mentors);
        else if (op === "retention") openRetentionModal(r, c);
        else if (op === "reassign") openReassignModal(r, c);
      }
    });
  }

  function openMentorModal(row, mentors) {
    const opts = Array.from(new Set(["王主管", "李师傅"].concat(mentors)));
    const fields = [
      { key: "stu", label: "实习生", type: "readonly", value: `<b>${esc(row.name)}</b>（${esc(row.cls)} · ${esc(row.post)}）`, full: true },
      { key: "mentor", label: "车间带教导师", type: "select", options: opts, value: row.mentor, required: true },
      { key: "workshop", label: "所属车间 / 班组", value: "精密加工一车间", required: true }
    ];
    modal({
      title: `分配 / 调整车间带教导师`, width: 520, body: form(fields),
      footer: [{ text: "取消" }, { text: "确认分配", type: "primary", onClick: mCtx => {
        const v = readForm(mCtx.body, fields); if (!v) return false;
        const old = row.mentor;
        st.mentorMap[row.no] = v.mentor;
        if (row._ag) row._ag.mentor = v.mentor;
        if (row._intern) row._intern.mentor = v.mentor;
        STORE.log(ACTOR, "调整车间带教导师", `${row.name}：${old} → ${v.mentor}（${v.workshop}）`);
        emit("intern:mentor", { no: row.no, mentor: v.mentor });
        toast(`已将 ${row.name} 的车间带教导师调整为「${v.mentor}」`, "ok");
        renderAll();
      } }]
    });
  }

  function openRetentionModal(row, c) {
    const fields = [
      { key: "stu", label: "留用对象", type: "readonly", value: `<b>${esc(row.name)}</b> · ${esc(row.cls)} · 现岗：${esc(row.post)}`, full: true },
      { key: "post", label: "转正定岗名称", required: true, value: row.post.replace(/（顶岗）|实习生|助理/g, "") + "（正式）" },
      { key: "salary", label: "转正月薪（元）", type: "number", required: true, value: 5200 },
      { key: "date", label: "预计转正日期", type: "date", required: true, value: "2027-07-01" },
      { key: "welfare", label: "福利待遇", value: "五险一金 + 技能津贴 + 食宿补贴" },
      { key: "note", label: "留用说明", type: "textarea", full: true, value: "顶岗期间实操表现优秀，符合正式技术员录用标准，特发留用转正 Offer。" }
    ];
    modal({
      title: `发起留用转正 Offer · ${esc(row.name)}`, width: 720, body: form(fields),
      footer: [{ text: "取消" }, { text: "发送留用 Offer", type: "primary", onClick: mCtx => {
        const v = readForm(mCtx.body, fields); if (!v) return false;
        st.retentionMap[row.no] = { post: v.post, salary: +v.salary, date: v.date, time: nowStr() };
        STORE.log(ACTOR, "发起留用转正 Offer", `${row.name} · ${c.name} · ¥${v.salary}/月`);
        emit("offer:retention", {
          no: row.no, name: row.name, cls: row.cls, dept: row.dept, major: row.major || "",
          company: c.name, post: v.post, salary: +v.salary, date: v.date, note: v.note
        });
        toast(`已向 ${row.name} 发起留用转正 Offer，已同步计入学校「就业去向」`, "ok", 3200);
        renderAll();
      } }]
    });
  }

  function openReassignModal(row, c) {
    const fields = [
      { key: "stu", label: "涉及实习生", type: "readonly", value: `<b>${esc(row.name)}</b>（${esc(row.no)} · ${esc(row.cls)}）`, full: true },
      { key: "type", label: "申请类型", type: "radio", options: ["协商调岗换企", "企业申请退岗"], value: "协商调岗换企", full: true },
      { key: "reason", label: "申请原因与交接说明", type: "textarea", full: true, required: true, placeholder: "说明岗位调整原因、考勤与补贴结算情况，便于招就科核准解约重派" }
    ];
    modal({
      title: `申请退岗 / 调岗 · ${esc(row.name)}`, width: 720, body: form(fields),
      footer: [{ text: "取消" }, { text: "提交至招就科", type: "danger", onClick: mCtx => {
        const v = readForm(mCtx.body, fields); if (!v) return false;
        const req = {
          id: "TG" + String(20261202 + DOMAIN.REASSIGN_REQS.length),
          no: row.no, name: row.name, cls: row.cls, dept: row.dept,
          company: c.name, reason: `${v.type}：${v.reason}`,
          from: `企业端 · ${c.name.slice(0, 8)}`, status: "待处理", time: nowStr()
        };
        DOMAIN.REASSIGN_REQS.unshift(req);
        STORE.log(ACTOR, "发起实习生退岗调岗申请", `${row.name} · ${c.name} · ${v.type}`);
        emit("reassign:add", { req });
        toast("退岗 / 调岗申请已提交招就科，可在 PC「实习就业 / 三方协议」处理", "ok", 3200);
        renderAll();
      } }]
    });
  }

  // =========================================================
  // 挂载与跨端监听
  // =========================================================
  function mount(el) {
    rootEl = el;
    el.innerHTML = `
      <div class="ent">
        <header class="ent-bar"></header>
        <div class="ent-main">
          <aside class="ent-side"></aside>
          <section class="ent-body"></section>
        </div>
      </div>`;

    on(el, "change", "[data-co-sel]", (e, sel) => {
      st.companyName = sel.value;
      renderAll();
      toast(`已切换至「${st.companyName}」`, "info");
    });
    on(el, "click", "[data-tab]", (e, b) => {
      st.tab = b.dataset.tab;
      renderAll();
    });
    on(el, "click", "[data-go-mentor]", () => App.go("mp", "mentor"));
    on(el, "click", "[data-go-pc]", (e, b) => PC.go(b.dataset.goPc));

    STORE.on("*", evt => {
      if (selfEmit) return;
      if (/^(job:update|job:add|app:add|app:update|agreement:sign|risk:update|company:update|reassign:add|reassign:update)$/.test(evt)) {
        if (App.current() === "ent" && rootEl) renderAll();
      }
    });

    renderAll();
  }

  function show(el, sub) {
    if (sub && TABS.some(t => t.key === sub)) st.tab = sub;
    renderAll();
  }

  App.view("ent", { label: "企业端", icon: "building-line", group: "product", mount, show });
})();
