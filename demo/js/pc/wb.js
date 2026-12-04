/* =========================================================
   PC · 工作台（参考实现：其它模块请照此模式编写）
   - 页面头 PC.header / KPI UI.kpis / 表格 UI.table / 抽屉 UI.drawer / 表单 UI.form + UI.readForm
   - 写操作：改 DOMAIN 数据 → STORE.log 审计 → STORE.emit 广播 → 刷新
   ========================================================= */
(function () {
  "use strict";
  const { icon, esc, tag, kpis, card, table, ops, drawer, desc, timeline, steps, form, readForm, toast, chart } = UI;
  const { SCHOOL, fmt, PERSONS } = DATA;
  const LV = { high: ["高危", "danger"], mid: ["中危", "warn"], low: ["低", ""] };
  const STS = { todo: ["待派发", "accent"], doing: ["处置中", "brand"], closed: ["已结案", "ok"] };
  const nowStr = () => { const d = new Date(); return `${DATA.fmtDate(DATA.TODAY)} ${DATA.pad(d.getHours())}:${DATA.pad(d.getMinutes())}`; };

  // ---------- 工作台首页 ----------
  PC.page("wb/home", {
    render(el, ctx) {
      const A = PC.scopeFilter(DOMAIN.ALERTS);
      const todoAlerts = A.filter(a => a.status !== "closed");
      const pendLeaves = PC.scopeFilter(DOMAIN.LEAVES).filter(l => l.parent === "confirmed" && (l.teacher === "pending" || l.office === "pending"));
      const pendAdjusts = PC.scopeFilter(DOMAIN.ADJUSTS || []).filter(a => PC.perm && PC.perm.canApproveAdjust ? PC.perm.canApproveAdjust(a) : (a.status === "dept_pending" || a.status === "edu_pending"));
      const risks = PC.scopeFilter(DOMAIN.RISKS).filter(r => r.status === "todo");
      const n = PC.scopeNum;
      const curUser = (PC.persona && PC.persona().user) || PERSONS.officer.name;
      const curRole = (PC.persona && PC.persona().role) || PERSONS.officer.dept;
      const isStd = !!(window.App && App.isStandard && App.isStandard());
      const canMixIntern = !(PC.perm && (PC.perm.isTeacher() || PC.perm.current().level === "company"));
      const quickItems = (isStd ? [
        ["file-excel-2-line", "实习安排导入(混合企业)", "__imp_mixed__"],
        ["contract-line", "三方协议与在岗", "intern/agreement"],
        ["building-line", "合作企业库", "intern/company"],
        ["file-list-3-line", "假条审批", "xg/leave"],
        ["medal-line", "德育量化", "xg/moral"],
        ["user-3-line", "学籍档案", "stu/list"],
        ["calendar-schedule-line", "课表管理", "edu/timetable"],
        ["flow-chart", "OA 审批中心", "oa/flow"],
        ["tools-line", "报修工单", "svc/repair"]
      ] : [
        ["file-excel-2-line", "实习安排导入(混合企业)", "__imp_mixed__"],
        ["contract-line", "三方协议与在岗", "intern/agreement"],
        ["file-list-3-line", "假条审批", "xg/leave"],
        ["medal-line", "德育量化", "xg/moral"],
        ["trophy-line", "文明班评比", "xg/civil"],
        ["briefcase-4-line", "实习风险", "intern/risk"],
        ["user-3-line", "学籍档案", "stu/list"],
        ["calendar-schedule-line", "实训排期", "lab/booking"],
        ["tools-line", "报修工单", "svc/repair"]
      ]).filter(x => canMixIntern || x[2] !== "__imp_mixed__");
      el.innerHTML = `
        ${PC.header({ title: `下午好，${curUser}`, desc: `${curRole} · ${SCHOOL.term} · 第 ${SCHOOL.week} 周 · 当前数据视角：${ctx.scope.label}`, actions: `${canMixIntern ? `<button class="btn" data-imp-mixed>${icon("file-excel-2-line")}混合企业实习导入</button>` : ""}<button class="btn" data-go="stat/xg">${icon("bar-chart-box-line")}学工专题报表</button><button class="btn primary" data-go="xg/moral" data-new>${icon("add-line")}录入德育记录</button>` })}
        ${kpis([
          { label: "在校生", value: fmt(n(SCHOOL.students)), unit: "人", icon: "user-3-line", foot: `住校 ${fmt(n(SCHOOL.boarders))} 人` },
          { label: "今日到校率", value: SCHOOL.attendanceRate, unit: "%", icon: "door-open-line", foot: "智威闸机实时同步" },
          { label: "待处理预警", value: todoAlerts.length, unit: "条", icon: "alarm-warning-line", tone: todoAlerts.some(a => a.level === "high") ? "danger" : "", foot: `其中高危 ${todoAlerts.filter(a => a.level === "high").length} 条` },
          { label: "待审批假条", value: pendLeaves.length, unit: "条", icon: "file-list-3-line", tone: pendLeaves.length ? "warn" : "", foot: "含超 3 天需学生科审批" },
          { label: "在岗实习", value: fmt(n(SCHOOL.internsOnDuty)), unit: "人", icon: "briefcase-4-line", foot: `在线三方协议 ${DOMAIN.AGREEMENTS.length} 份 · AI 风险 ${risks.length} 条` },
          { label: "本周德育均分", value: ctx.scope.level === "class" ? "95.1" : "94.2", unit: "分", icon: "medal-line", foot: "文明班 12 维量化" }
        ], 6)}
        <div class="grid" style="grid-template-columns:minmax(0,2fr) minmax(0,1fr);">
          <div class="card"><div class="card-hd"><h3>我的待办</h3><div class="row"><button class="btn text" data-go="wb/alerts">全部预警 ${icon("arrow-right-s-line")}</button></div></div><div class="card-bd flush" data-todo></div></div>
          <div class="card"><div class="card-hd"><h3>常用功能</h3></div><div class="card-bd"><div class="grid g3" style="gap:8px;">
            ${quickItems.map(([ic, t, p]) => p === "__imp_mixed__"
              ? `<button class="quick" data-imp-mixed>${icon(ic)}<span>${t}</span></button>`
              : `<button class="quick" data-go="${p}">${icon(ic)}<span>${t}</span></button>`).join("")}
          </div></div></div>
        </div>
        <div class="grid g2">
          ${card("近 7 日预警处置", `${chart.bar({ labels: ["11-28", "11-29", "11-30", "12-01", "12-02", "12-03", "今日"], series: [{ name: "新增", data: [12, 9, 6, 14, 11, 10, todoAlerts.length + 5] }, { name: "结案", data: [11, 10, 6, 12, 12, 9, 4], color: "#2F8F5B" }], height: 200 })}${chart.legend([{ label: "新增" }, { label: "结案", color: "#2F8F5B" }])}`)}
          ${card("通知公告", `<div class="col" style="gap:0;">${DOMAIN.NOTICES.map(x => `<div class="row between" style="padding:9px 0;border-bottom:1px dashed var(--line-2);font-size:13px;"><span class="ellipsis grow">${x.top ? tag("置顶", "accent") + " " : ""}${esc(x.title)}</span><span class="muted num" style="flex:none;">${x.time.slice(5, 10)}</span></div>`).join("")}</div>`)}
        </div>`;
      const todos = [
        ...todoAlerts.filter(a => a.status === "todo").map(a => ({ ic: "alarm-warning-line", tone: a.level === "high" ? "danger" : "warn", t: a.title, s: `${a.source} · ${a.time.slice(5)}`, act: "去派发", fn: () => openAlert(a, ctx) })),
        ...pendAdjusts.map(a => ({ ic: "exchange-line", tone: "warn", t: `调停课审批：${a.cls} · ${a.course}（${a.type}）`, s: `${a.applicant || a.teacher} · ${a.status === "dept_pending" ? "待专业部初审" : "待教务科终审"} · ${a.source}`, act: "去审批", fn: () => PC.go("edu/adjust", { id: a.id }) })),
        ...pendLeaves.map(l => ({ ic: "file-list-3-line", tone: "brand", t: `${l.name}（${l.cls}）${l.type} ${l.days} 天`, s: l.office === "pending" ? "超 3 天 · 待学生科审批" : "待班主任审批", act: "去审批", fn: () => PC.go("xg/leave", { id: l.id }) }))
      ].slice(0, 7);
      el.querySelector("[data-todo]").innerHTML = todos.length ? todos.map((x, i) => `<div class="todo-row"><span class="todo-ico ${x.tone}">${icon(x.ic)}</span><div class="grow"><div class="ellipsis">${esc(x.t)}</div><div class="muted" style="font-size:12px;">${esc(x.s)}</div></div><button class="btn sm" data-t="${i}">${x.act}</button></div>`).join("") : UI.empty("暂无待办");
      UI.on(el, "click", "[data-t]", (e, b) => todos[+b.dataset.t].fn());
      UI.on(el, "click", "[data-go]", (e, b) => PC.go(b.dataset.go, b.hasAttribute("data-new") ? { action: "new" } : undefined));
      UI.on(el, "click", "[data-imp-mixed]", () => {
        if (!PC.openInternImport) { toast("实习模块尚未加载", "warn"); return; }
        PC.openInternImport({ mode: "mixed", onDone: () => ctx.refresh() });
      });
    }
  });

  // ---------- 预警详情 / 派发 / 跟进 / 结案（PC.openAlert 供其它模块复用） ----------
  function openAlert(a, ctx, onDone) {
    const s = DATA.STUDENTS.find(x => x.no === a.targetNo);
    const done = () => (onDone ? onDone() : ctx && ctx.refresh());
    const flow = [
      { label: "预警产生", meta: a.time.slice(5), state: "done" },
      { label: "派发处置", meta: a.status !== "todo" ? esc(a.owner) : "", state: a.status === "todo" ? "cur" : "done" },
      { label: "跟进反馈", state: a.status === "doing" ? "cur" : a.status === "closed" ? "done" : "" },
      { label: "结案归档", meta: a.closedAt ? a.closedAt.slice(5) : "", state: a.status === "closed" ? "done" : "" }
    ];
    const owners = a.cls ? [`班主任 · ${a.cls === PERSONS.alertStudent.cls ? PERSONS.alertStudent.headTeacher : a.cls === PERSONS.student.cls ? PERSONS.headTeacher.name : "班主任"}`, "学生科 · 值班干事", "心理中心 · 何*", "宿管 · 5栋宿管员"] : ["总务科 · 张师傅", "实训中心 · 设备管理员", "学生科 · 值班干事"];
    const dispatchFields = [
      { key: "owner", label: "处置人", type: "select", required: true, options: owners },
      { key: "deadline", label: "处置时限", type: "select", options: ["2 小时内", "当日内", "24 小时内", "3 日内"], value: a.level === "high" ? "2 小时内" : "当日内" },
      { key: "notify", label: "同步通知", type: "radio", options: ["微信 + 短信", "仅微信"], value: "微信 + 短信" },
      { key: "req", label: "处置要求", type: "textarea", full: true, value: a.type === "未归寝" ? "立即电话联系学生及家长核实去向，确认安全后反馈；返校后按《德育量化细则》处理。" : "" }
    ];
    const noteField = [{ key: "note", label: "跟进 / 结案说明", type: "textarea", full: true, required: true, placeholder: "例：已电话联系家长，学生在亲戚家留宿，今日 07:40 已安全返校。" }];
    const logs = a.logs || [{ time: a.time, text: `系统产生预警：${esc(a.title)}`, tone: "danger" }].concat(a.status !== "todo" ? [{ time: a.time, text: `已派发给 ${esc(a.owner)}` }] : []);
    const footer = a.status === "closed" ? [{ text: "关闭" }] :
      a.status === "todo" ? [{ text: "取消" }, { text: "派发处置", type: "primary", onClick: dispatch }] :
      [{ text: "取消" }, { text: "登记跟进", onClick: follow }, { text: "结案", type: "primary", onClick: close }];
    const d = drawer({
      title: `预警详情 · ${a.id}`, width: 760,
      body: `
        <div class="row wrap" style="gap:8px;margin-bottom:14px;">${tag(LV[a.level][0], LV[a.level][1])}${tag(a.type, "brand")}${tag(STS[a.status][0], STS[a.status][1])}<b style="font-size:15px;">${esc(a.title)}</b></div>
        ${steps(flow)}
        <div class="mt16">${desc([["预警对象", esc(a.target) + (s ? ` <button class="btn text" data-profile="${s.no}">查看一人一档</button>` : "")], ["来源", esc(a.source)], ["班级", esc(a.cls || "")], ["专业部", esc(a.dept || "")], ["产生时间", a.time], ["处置人", esc(a.owner || "")]])}</div>
        ${a.type === "未归寝" ? `<div class="card mt12"><div class="card-hd"><h3>关联数据（自动汇聚）</h3></div><div class="card-bd">${desc([["最近门禁", "12-03 07:12 5栋宿舍 出寝"], ["最近消费", "12-03 18:20 二楼食堂 ¥11.00"], ["有效假条", tag("无", "danger")], ["家长电话", "136****2207（已绑定微信）"], ["心理状态", tag("一般关注", "warn")], ["近 30 日德育", "扣 3 分（迟到 3 次）"]])}</div></div>` : ""}
        <div class="card mt12"><div class="card-hd"><h3>${a.status === "todo" ? "派发处置" : "处置记录"}</h3></div><div class="card-bd">
          ${a.status === "todo" ? form(dispatchFields) : timeline(logs.concat(a.result ? [{ time: a.closedAt, text: `结案：${esc(a.result)}`, tone: "ok" }] : []))}
          ${a.status === "doing" ? `<div class="mt12">${form(noteField)}</div>` : ""}
        </div></div>`,
      footer
    });
    UI.on(d.el, "click", "[data-profile]", (e, b) => { d.close(); PC.go("stu/profile", { no: b.dataset.profile }); });

    function dispatch(dd) {
      const v = readForm(dd.body, dispatchFields); if (!v) return false;
      a.status = "doing"; a.owner = v.owner;
      a.logs = logs.concat([{ time: nowStr(), text: `${PERSONS.officer.name} 派发给 ${esc(v.owner)}，时限 ${v.deadline}，已${v.notify}通知` }]);
      STORE.log(PERSONS.officer.name, "派发预警", `${a.id} ${a.type}`);
      STORE.emit("alert:update", { alert: a });
      toast(`已派发给 ${v.owner}，并通过${v.notify}推送`, "ok"); done();
    }
    function follow(dd) {
      const v = readForm(dd.body, noteField); if (!v) return false;
      a.logs = logs.concat([{ time: nowStr(), text: `跟进：${esc(v.note)}`, tone: "warn" }]);
      STORE.log(PERSONS.officer.name, "登记预警跟进", a.id); toast("已登记跟进记录", "ok"); done();
    }
    function close(dd) {
      const v = readForm(dd.body, noteField); if (!v) return false;
      a.status = "closed"; a.result = v.note; a.closedAt = nowStr(); a.logs = logs;
      STORE.log(PERSONS.officer.name, "预警结案", a.id); STORE.emit("alert:update", { alert: a });
      toast("预警已结案归档", "ok"); done();
    }
    return d;
  }
  PC.openAlert = openAlert;

  // ---------- 预警中心 ----------
  PC.page("wb/alerts", {
    render(el) {
      const all = () => PC.scopeFilter(DOMAIN.ALERTS);
      const cnt = f => all().filter(f).length;
      el.innerHTML = `
        ${PC.header({ title: "预警中心", desc: "汇聚门禁归寝、AI 周记、心理普测、报修时效、随手拍等多源预警，统一分级派发、跟进与结案", actions: `<button class="btn" data-cfg>${icon("settings-3-line")}预警规则</button><button class="btn" data-exp>${icon("download-2-line")}导出</button>` })}
        <div data-kpi></div>
        <div class="card" data-tbl></div>`;
      const renderKpi = () => el.querySelector("[data-kpi]").innerHTML = kpis([
        { label: "待派发", value: cnt(a => a.status === "todo"), icon: "alarm-warning-line", tone: "warn" },
        { label: "处置中", value: cnt(a => a.status === "doing"), icon: "timer-line" },
        { label: "已结案", value: cnt(a => a.status === "closed"), icon: "checkbox-circle-line" },
        { label: "本月闭环率", value: "98.6", unit: "%", icon: "shield-check-line", foot: "平均处置时长 1.8 小时" }
      ]);
      renderKpi();
      const t = table(el.querySelector("[data-tbl]"), {
        rowKey: "id", selectable: true, pageSize: 10, dataFn: all,
        filters: [
          { key: "q", placeholder: "搜索对象 / 内容", match: (r, v) => (r.title + r.target).includes(v) },
          { key: "level", label: "等级", type: "select", options: [{ value: "high", label: "高危" }, { value: "mid", label: "中危" }, { value: "low", label: "低" }], width: 110 },
          { key: "type", label: "类型", type: "select", options: [...new Set(DOMAIN.ALERTS.map(a => a.type))], width: 120 },
          { key: "status", label: "状态", type: "select", options: [{ value: "todo", label: "待派发" }, { value: "doing", label: "处置中" }, { value: "closed", label: "已结案" }], width: 110 }
        ],
        batchActions: [{ text: "批量派发给班主任", icon: "send-plane-line", onClick: (rows, api) => { const td = rows.filter(r => r.status === "todo"); td.forEach(r => { r.status = "doing"; r.owner = "对应班主任"; STORE.emit("alert:update", { alert: r }); }); STORE.log(PERSONS.officer.name, "批量派发预警", td.length + " 条"); toast(`已批量派发 ${td.length} 条预警`, "ok"); api.clearSelection(); renderKpi(); } }],
        columns: [
          { title: "等级", width: 70, render: r => tag(LV[r.level][0], LV[r.level][1]) },
          { title: "类型", width: 90, render: r => esc(r.type) },
          { title: "预警内容", render: r => `<div class="ellipsis" style="max-width:420px;" title="${esc(r.title)}">${esc(r.title)}</div>` },
          { title: "对象", render: r => esc(r.target) },
          { title: "来源", render: r => `<span class="muted">${esc(r.source)}</span>` },
          { title: "产生时间", render: r => `<span class="num">${r.time.slice(5)}</span>` },
          { title: "状态", width: 80, render: r => tag(STS[r.status][0], STS[r.status][1]) },
          { title: "处置人", render: r => esc(r.owner || "—") },
          { title: "操作", cls: "c-ops", render: r => ops([{ op: "view", text: r.status === "todo" ? "派发" : r.status === "doing" ? "跟进" : "查看" }]) }
        ],
        onRowClick: r => openAlert(r, null, () => { t.reload(); renderKpi(); }),
        onOp: (op, r) => openAlert(r, null, () => { t.reload(); renderKpi(); })
      });
      UI.on(el, "click", "[data-cfg]", () => PC.go("sys/flow"));
      UI.on(el, "click", "[data-exp]", () => { STORE.log(PERSONS.officer.name, "导出预警台账", "预警中心", "成功", "学生姓名已脱敏"); toast("已导出《预警处置台账.xlsx》（姓名已脱敏）", "ok"); });
    }
  });
})();
