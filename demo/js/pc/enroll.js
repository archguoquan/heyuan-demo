/* =========================================================
   PC · 新生报名系统（需求第3项集成优化子系统）：
   招生计划（含年度定时开放窗口控制）/ 报名登记与审核 / 生源学校库 / 录取通知·在线注册与学籍建档
   口径：35 个招生项目 = 26 个专业 × 培养层次（DATA.DEPTS）；生源学校 445 所（DATA.SCHOOL.feederSchools）
   ========================================================= */
(function () {
  "use strict";
  const { icon, esc, tag, kpis, card, table, ops, drawer, modal, desc, timeline, form, readForm, toast, chart, tabs } = UI;
  const { SCHOOL, DEPTS, CLASSES, fmt, PERSONS, makeRng, maskName, fmtDate, pad } = DATA;
  const EN = DOMAIN.ENROLL;
  const ITEMS = EN.items;
  const SCHOOLS = EN.schools;
  const COUNTIES = EN.counties;
  const APPS = EN.apps;
  const OP = PERSONS.officer.name;
  const YEAR = EN.config.year;

  // 招生数据无班级维度：班级视角按所属专业部过滤
  const scoped = rows => PC.scope.level === "class" ? rows.filter(r => r.dept === ((CLASSES.find(c => c.name === PC.scope.cls) || {}).dept)) : PC.scopeFilter(rows);
  const itemLabel = i => `${i.name}（${i.level}）`;
  const ST = { "待审核": "accent", "已退回": "danger", "已通过": "brand", "已录取": "ok" };
  const REG_ST = { "待发通知书": "", "已录取待注册": "warn", "已注册待建档": "brand", "已入籍建档": "ok" };
  let tick = 0;
  const nowStr = () => `${fmtDate(DATA.TODAY)} ${pad(16)}:${pad(30 + (tick++ % 29))}`;

  UI.style("enroll", `
    .page-root .grid.g5 { grid-template-columns: repeat(5, minmax(0, 1fr)); }
    .en-win-card { border: 1px solid var(--line-2); border-radius: var(--r-pc); padding: 12px 14px; background: var(--surface); display: flex; flex-direction: column; gap: 6px; }
    .en-win-card.on { border-color: var(--brand-200, #bfdbfe); background: linear-gradient(180deg, rgba(27,75,138,.035), #fff); }
    .en-win-card.off { background: var(--surface-2); opacity: .88; }
    .en-win-hd { display: flex; align-items: center; justify-content: space-between; gap: 8px; }
    .en-win-hd b { font-size: 13.5px; color: var(--fg); }
    .en-win-meta { font-size: 12px; color: var(--fg-2); display: flex; align-items: center; gap: 6px; flex-wrap: wrap; }
    .en-win-desc { font-size: 11.5px; color: var(--fg-3); line-height: 1.5; }
    .en-win-ft { display: flex; align-items: center; justify-content: space-between; gap: 8px; margin-top: 4px; padding-top: 8px; border-top: 1px dashed var(--line-2); }
    .en-link { color: var(--brand); cursor: pointer; } .en-link:hover { text-decoration: underline; }
    .en-notice { width: 560px; margin: 0 auto; background: #fff; border: 1px solid var(--line); padding: 36px 44px 30px; position: relative; font-size: 14px; line-height: 2; color: var(--fg); box-shadow: var(--shadow-1); }
    .en-notice::before { content: ""; position: absolute; inset: 8px; border: 1px solid var(--brand-100); pointer-events: none; }
    .en-notice .hd { text-align: center; color: var(--brand); }
    .en-notice .hd h1 { margin: 8px 0 0; font-size: 26px; letter-spacing: 8px; font-weight: 600; }
    .en-notice .hd .sch { font-size: 15px; letter-spacing: 2px; }
    .en-notice .no { text-align: right; color: var(--fg-3); font-size: 12px; margin-top: 8px; }
    .en-notice p { margin: 6px 0; text-indent: 2em; }
    .en-notice p.nm { text-indent: 0; font-weight: 600; }
    .en-notice b.u { border-bottom: 1px solid var(--fg-2); padding: 0 4px; }
    .en-notice .ft { display: flex; justify-content: space-between; align-items: flex-end; margin-top: 18px; }
    .en-notice .qr { width: 72px; height: 72px; border: 1px solid var(--line); display: grid; place-items: center; font-size: 40px; color: var(--fg-2); }
    .en-notice .qr + small { display: block; font-size: 11px; color: var(--fg-3); text-align: center; line-height: 1.4; margin-top: 2px; }
    .en-notice .sign { text-align: center; position: relative; padding-right: 10px; }
    .en-notice .seal { position: absolute; right: 0; top: -34px; width: 92px; height: 92px; border: 2px solid rgba(194,59,48,.55); border-radius: 50%; color: rgba(194,59,48,.6); display: grid; place-items: center; font-size: 12px; transform: rotate(-12deg); }
  `);

  // ---------- 招生计划（含年度定时开放窗口控制） ----------
  PC.page("enroll/plan", {
    render(el, ctx) {
      const rows = () => scoped(ITEMS);
      el.innerHTML = `
        ${PC.header({ title: "招生计划与通道管理", desc: `${EN.config.batchName}：${SCHOOL.depts} 个专业部 · ${SCHOOL.majors} 个专业 · ${SCHOOL.enrollItems} 个招生项目；支持按年度周期定时开启预报名、录取查询与新生注册报到通道`, actions: `<button class="btn" data-go-admit>${icon("user-follow-line")}录取与注册建档</button><button class="btn" data-exp>${icon("download-2-line")}导出</button><button class="btn primary" data-add>${icon("add-line")}新增招生项目</button>` })}
        <div data-kpi></div>
        <div class="card" data-win-wrap></div>
        <div class="grid" style="grid-template-columns:minmax(0,1fr) 380px;align-items:start;"><div class="card" data-tbl></div><div data-side></div></div>`;

      const renderWindows = () => {
        const ws = [EN.config.windows.apply, EN.config.windows.query, EN.config.windows.register];
        el.querySelector("[data-win-wrap]").innerHTML = `
          <div class="card-hd">
            <h3>${icon("calendar-schedule-line")} 招生季定时开放窗口控制（实时联动小程序招生大厅）</h3>
            <span class="muted" style="font-size:12px;">当前批次：${esc(EN.config.batchName)} · 关闭通道后前端自动拦截提交并展示开放时间表</span>
          </div>
          <div class="card-bd">
            <div class="grid g3" style="gap:12px;">
              ${ws.map((w, idx) => `
                <div class="en-win-card ${w.enabled ? "on" : "off"}">
                  <div class="en-win-hd">
                    <b>${idx + 1}. ${esc(w.title)}</b>
                    ${w.enabled ? tag("开放中", "ok") : tag("已关闭", "")}
                  </div>
                  <div class="en-win-meta">
                    ${tag(w.period, "brand")}
                    <span class="num">${esc(w.start)} 至 ${esc(w.end)}</span>
                  </div>
                  <div class="en-win-desc">${esc(w.desc)}</div>
                  <div class="en-win-ft">
                    <button class="btn sm" data-win-edit="${w.key}">${icon("edit-line")}配置时间</button>
                    <button class="btn sm ${w.enabled ? "" : "primary"}" data-win-toggle="${w.key}">${icon(w.enabled ? "forbid-line" : "play-circle-line")}${w.enabled ? "关闭通道" : "立即开启"}</button>
                  </div>
                </div>`).join("")}
            </div>
          </div>`;
      };

      const renderTop = () => {
        const R = rows();
        const plan = R.reduce((s, i) => s + i.plan, 0), cnt = R.reduce((s, i) => s + i.count, 0);
        const openWinCnt = Object.values(EN.config.windows).filter(w => w.enabled).length;
        el.querySelector("[data-kpi]").innerHTML = kpis([
          { label: "招生项目", value: R.length, unit: "个", icon: "graduation-cap-line", foot: ctx.scope.level === "school" ? `${SCHOOL.majors} 个专业 × 培养层次` : ctx.scope.label },
          { label: "计划招生", value: fmt(plan), unit: "人", icon: "flag-line" },
          { label: "预报名登记", value: fmt(cnt), unit: "人", icon: "user-add-line", foot: ctx.scope.level === "school" ? `登记完成率 ${DATA.pct(cnt, plan)}%` : "" },
          { label: "定时开放通道", value: `${openWinCnt} / 3`, unit: "个", icon: "time-line", tone: openWinCnt ? "brand" : "warn", foot: "预报名 / 查录取 / 在线注册" },
          { label: "已满额项目", value: R.filter(i => i.count >= i.plan).length, unit: "个", icon: "checkbox-circle-line", tone: "warn", foot: "满额后仅接受服从调剂" }
        ], 5);
        el.querySelector("[data-side]").innerHTML = card("各专业部计划完成", chart.bar({ labels: DEPTS.map(d => d.short), series: [{ name: "计划", data: DEPTS.map(d => ITEMS.filter(i => i.dept === d.name).reduce((s, i) => s + i.plan, 0)), color: "#B9CBE3" }, { name: "登记", data: DEPTS.map(d => ITEMS.filter(i => i.dept === d.name).reduce((s, i) => s + i.count, 0)) }], height: 200 }) + chart.legend([{ label: "计划", color: "#B9CBE3" }, { label: "登记" }])) + `<div class="mt12">${card("培养层次结构", `<div class="row" style="gap:16px;">${chart.donut({ items: ["全日制", "三二分段", "3+4中本贯通"].map((l, i) => ({ label: l, value: ITEMS.filter(x => x.level === l).length, color: ["#1B4B8A", "#4A73AA", "#8BA7CC"][i] })), center: [ITEMS.length, "招生项目"], size: 120 })}${chart.legend(["全日制", "三二分段", "3+4中本贯通"].map((l, i) => ({ label: l, value: ITEMS.filter(x => x.level === l).length, color: ["#1B4B8A", "#4A73AA", "#8BA7CC"][i] })))}</div>`)}</div>`;
      };
      renderTop();
      renderWindows();

      const t = table(el.querySelector("[data-tbl]"), {
        rowKey: "id", pageSize: 10, dataFn: rows, selectable: true,
        filters: [
          { key: "q", placeholder: "专业名称", width: 140, match: (r, v) => r.name.includes(v) },
          { key: "dept", label: "专业部", type: "select", options: DEPTS.map(d => d.name), width: 140 },
          { key: "level", label: "层次", type: "select", options: ["全日制", "三二分段", "3+4中本贯通"], width: 120 },
          { key: "full", label: "进度", type: "select", options: [{ value: "full", label: "已满额" }, { value: "low", label: "低于 80%" }], width: 100, match: (r, v) => v === "full" ? r.count >= r.plan : r.count / r.plan < 0.8 }
        ],
        batchActions: [
          { text: "暂停招生", icon: "forbid-line", onClick: (rs, api) => { rs.forEach(r => (r.status = "暂停")); STORE.log(OP, "暂停招生项目", rs.map(r => r.id).join(",")); STORE.emit("enroll:config", {}); toast(`已暂停 ${rs.length} 个项目，小程序报名入口同步关闭`, "warn"); api.clearSelection(); } },
          { text: "恢复招生", icon: "play-circle-line", onClick: (rs, api) => { rs.forEach(r => (r.status = "招生中")); STORE.log(OP, "恢复招生项目", rs.map(r => r.id).join(",")); STORE.emit("enroll:config", {}); toast(`已恢复 ${rs.length} 个项目`, "ok"); api.clearSelection(); } }
        ],
        columns: [
          { title: "编号", width: 56, render: r => `<span class="num">${r.id}</span>` },
          { title: "专业部", render: r => `<span class="muted">${esc(r.deptShort)}</span>` },
          { title: "专业", render: r => esc(r.name) },
          { title: "培养层次", render: r => tag(r.level, r.level === "全日制" ? "" : "brand") },
          { title: "计划", align: "right", render: r => `<span class="num">${r.plan}</span>` },
          { title: "登记", align: "right", render: r => `<span class="num">${r.count}</span>` },
          { title: "进度", width: 150, render: r => UI.progress(Math.round(r.count / r.plan * 100), r.count >= r.plan ? "ok" : r.count / r.plan < 0.8 ? "warn" : "") },
          { title: "状态", render: r => r.status === "暂停" ? tag("暂停", "") : r.count >= r.plan ? tag("已满额", "warn") : tag("招生中", "ok") },
          { title: "操作", cls: "c-ops", render: () => ops([{ op: "edit", text: "调整计划" }, { op: "view", text: "详情" }]) }
        ],
        onRowClick: r => openItem(r, () => { t.reload(); renderTop(); }),
        onOp: (op, r) => op === "edit" ? adjust(r, () => { t.reload(); renderTop(); }) : openItem(r, () => { t.reload(); renderTop(); })
      });

      UI.on(el, "click", "[data-win-toggle]", (e, b) => {
        const k = b.dataset.winToggle;
        const w = EN.config.windows[k];
        if (!w) return;
        EN.setWindow(k, { enabled: !w.enabled }, OP);
        renderWindows(); renderTop();
        toast(`「${w.title}」通道已${w.enabled ? "开启" : "关闭"}，招生小程序实时生效`, w.enabled ? "ok" : "warn");
      });
      UI.on(el, "click", "[data-win-edit]", (e, b) => {
        const k = b.dataset.winEdit;
        const w = EN.config.windows[k];
        if (!w) return;
        const f = [
          { key: "period", label: "年度开启周期说明", type: "input", required: true, value: w.period, placeholder: "例：每年 5–6 月定时开启" },
          { key: "start", label: "开始日期", type: "date", required: true, value: w.start },
          { key: "end", label: "截止日期", type: "date", required: true, value: w.end },
          { key: "enabled", label: "当前通道开关", type: "radio", required: true, options: ["开放中", "已关闭"], value: w.enabled ? "开放中" : "已关闭" },
          { key: "desc", label: "前端展示说明", type: "textarea", full: true, value: w.desc }
        ];
        modal({
          title: `配置招生通道时间 · ${w.title}`, width: 640, body: form(f),
          footer: [{ text: "取消" }, { text: "保存配置", type: "primary", onClick: m => {
            const v = readForm(m.body, f); if (!v) return false;
            EN.setWindow(k, { period: v.period, start: v.start, end: v.end, enabled: v.enabled === "开放中", desc: v.desc }, OP);
            renderWindows(); renderTop();
            toast(`已更新「${w.title}」开放窗口并同步前端`, "ok");
          } }]
        });
      });
      UI.on(el, "click", "[data-go-admit]", () => PC.go("enroll/admit"));
      UI.on(el, "click", "[data-exp]", () => { STORE.log(OP, "导出招生计划", `${YEAR} 年招生计划`); toast(`已导出《${YEAR} 年招生计划表.xlsx》`, "ok"); });
      UI.on(el, "click", "[data-add]", () => {
        const f = [{ key: "dept", label: "专业部", type: "select", required: true, options: DEPTS.map(d => d.name) }, { key: "name", label: "专业名称", type: "input", required: true, placeholder: "须为教育部《中职专业目录》内专业" }, { key: "level", label: "培养层次", type: "select", required: true, options: ["全日制", "三二分段", "3+4中本贯通"] }, { key: "plan", label: "计划人数", type: "number", required: true }, { key: "partner", label: "对口高校", type: "input", placeholder: "三二分段 / 中本贯通填写" }, { key: "doc", label: "备案文件", type: "upload", placeholder: "市教育局备案回执" }];
        drawer({ title: "新增招生项目", width: 560, body: form(f), footer: [{ text: "取消" }, { text: "保存", type: "primary", onClick: d => { const v = readForm(d.body, f); if (!v) return false; const dp = DEPTS.find(x => x.name === v.dept); const it = { id: "ZS" + String(ITEMS.length + 1).padStart(2, "0"), dept: v.dept, deptShort: dp.short, name: v.name, level: v.level, plan: +v.plan, count: 0, admitted: 0, years: v.level === "全日制" ? 3 : v.level === "三二分段" ? "3+2" : "3+4", partner: v.partner, status: "招生中", fee: "免学费" }; ITEMS.push(it); STORE.log(OP, "新增招生项目", `${it.id} ${itemLabel(it)}`); STORE.emit("enroll:config", {}); toast("已新增招生项目，门户与招生小程序同步上线", "ok"); t.reload(); renderTop(); } }] });
      });
    }
  });
  function adjust(r, done) {
    const f = [{ key: "cur", label: "当前计划", type: "readonly", value: `${r.plan} 人（已登记 ${r.count} 人）` }, { key: "plan", label: "调整后计划", type: "number", required: true }, { key: "reason", label: "调整原因", type: "textarea", required: true, full: true, placeholder: "例：新增合作企业订单班 1 个，经招生工作领导小组会议研究同意" }];
    modal({ title: `调整计划 · ${itemLabel(r)}`, width: 720, body: form(f, { plan: r.plan }), footer: [{ text: "取消" }, { text: "提交", type: "primary", onClick: m => { const v = readForm(m.body, f); if (!v) return false; const old = r.plan; r.plan = +v.plan; (r.logs = r.logs || []).push({ time: nowStr(), text: `${OP} 调整计划 ${old} → ${r.plan}：${esc(v.reason)}` }); STORE.log(OP, "调整招生计划", `${r.id} ${old}→${r.plan}`); toast("招生计划已调整", "ok"); done(); } }] });
  }
  function openItem(r, done) {
    const apps = APPS.filter(a => a.item === r);
    const rr = makeRng(+r.id.slice(2) * 17);
    const cty = COUNTIES.map(c => ({ label: c[0], value: rr.int(2, 30) })).sort((a, b) => b.value - a.value);
    drawer({
      title: `招生项目 · ${itemLabel(r)}`, width: 760, footer: [{ text: "关闭" }, { text: "调整计划", type: "primary", onClick: () => adjust(r, done) }],
      body: el => {
        el.innerHTML = `${desc([["专业部", esc(r.dept)], ["专业", esc(r.name)], ["培养层次", esc(r.level)], ["学制", r.years + (typeof r.years === "number" ? " 年" : "")], ["对口高校", esc(r.partner)], ["学费政策", r.fee], ["计划人数", r.plan], ["报名登记", r.count], ["预录取", r.admitted], ["状态", r.status]])}<div class="mt12" data-t></div>`;
        tabs(el.querySelector("[data-t]"), [
          { key: "c", label: "生源县区", render: b => (b.innerHTML = `<div class="mt12">${chart.hbar({ items: cty, unit: " 人" })}</div>`) },
          { key: "w", label: "登记趋势", render: b => { let acc = 0; const d = [5, 6, 7, 8].flatMap(m => [1, 2]).map(() => (acc += rr.int(4, Math.max(6, Math.round(r.count / 6))))); const k = r.count / acc; b.innerHTML = `<div class="mt12">${chart.line({ labels: ["5月上", "5月下", "6月上", "6月下", "7月上", "7月下", "8月上", "8月下"], series: [{ name: "累计登记", data: d.map(v => Math.round(v * k)) }], height: 200 })}</div>`; } },
          { key: "a", label: `报名记录（${apps.length}）`, render: b => (b.innerHTML = apps.length ? `<table class="tbl mt8"><thead><tr><th>报名号</th><th>姓名</th><th>毕业学校</th><th>中考总分</th><th>状态</th></tr></thead><tbody>${apps.slice(0, 10).map(a => `<tr><td class="num">${a.id}</td><td>${esc(a.name)}</td><td>${esc(a.school)}</td><td class="num">${a.score}</td><td>${tag(a.status, ST[a.status])}</td></tr>`).join("")}</tbody></table>` : UI.empty("样本中暂无该项目报名")) },
          { key: "l", label: "操作日志", render: b => (b.innerHTML = `<div class="mt12">${timeline((r.logs || []).slice().reverse().concat([{ time: `${YEAR}-03-15 10:00`, text: "招生计划经市教育局备案，系统发布" }]))}</div>`) }
        ]);
      }
    });
  }

  // ---------- 报名登记与审核 ----------
  PC.page("enroll/apply", {
    render(el) {
      const rows = () => scoped(APPS);
      el.innerHTML = `
        ${PC.header({ title: "报名登记与审核", desc: "支持招生小程序定期预报名汇入、Excel 批量导入与现场代录审核；审核通过或直接录取后自动进入「录取查询与在线注册」库", actions: `<button class="btn" data-go-admit>${icon("user-follow-line")}录取与注册建档</button><button class="btn" data-import>${icon("file-excel-2-line")}Excel 导入</button><button class="btn" data-exp>${icon("download-2-line")}导出</button><button class="btn primary" data-add-app>${icon("user-add-line")}新增报名登记</button>` })}
        <div data-kpi></div><div class="card" data-tbl></div>`;
      const renderKpi = () => { const R = rows(); el.querySelector("[data-kpi]").innerHTML = kpis([
        { label: "待审核", value: R.filter(a => a.status === "待审核").length, unit: "人", icon: "time-line", tone: "warn" },
        { label: "材料不全", value: R.filter(a => a.status === "待审核" && a.missing.length).length, unit: "人", icon: "file-shield-2-line", foot: "需退回补交" },
        { label: "已通过 / 已录取", value: `${R.filter(a => a.status === "已通过").length} / ${R.filter(a => a.status === "已录取").length}`, icon: "checkbox-circle-line" },
        { label: "已退回", value: R.filter(a => a.status === "已退回").length, unit: "人", icon: "arrow-go-back-line" }
      ], 4); };
      renderKpi();
      const reload = () => { t.reload(); renderKpi(); };
      const t = table(el.querySelector("[data-tbl]"), {
        rowKey: "id", pageSize: 10, dataFn: rows, selectable: true,
        filters: [
          { key: "q", placeholder: "报名号 / 准考证号 / 姓名 / 学校", width: 210, match: (r, v) => (r.id + (r.examNo || "") + r.name + (r.fullName || "") + r.school).includes(v) },
          { key: "status", label: "状态", type: "select", options: Object.keys(ST), width: 100 },
          { key: "dept", label: "专业部", type: "select", options: DEPTS.map(d => d.name), width: 140 },
          { key: "county", label: "县区", type: "select", options: COUNTIES.map(c => c[0]), width: 110 }
        ],
        batchActions: [
          { text: "批量审核通过", icon: "check-line", onClick: (rs, api) => { const ok = rs.filter(a => a.status === "待审核" && !a.missing.length); ok.forEach(a => { a.status = "已通过"; a.notice = "未生成"; a.regStatus = "待发通知书"; a.auditAt = nowStr(); a.auditor = OP; }); STORE.log(OP, "批量审核报名", `${ok.length} 人通过`); STORE.emit("enroll:update", {}); toast(ok.length < rs.length ? `已通过 ${ok.length} 人；${rs.length - ok.length} 人材料不全或非待审核，已跳过` : `已审核通过 ${ok.length} 人`, ok.length < rs.length ? "warn" : "ok"); api.clearSelection(); renderKpi(); } },
          { text: "批量通过并录取", icon: "send-plane-line", type: "primary", onClick: (rs, api) => { const ok = rs.filter(a => (a.status === "待审核" || a.status === "已通过") && !a.missing.length); ok.forEach(a => { a.auditAt = nowStr(); a.auditor = OP; }); EN.sendNotice(ok, OP); toast(ok.length ? `已正式录取并推送 ${ok.length} 人通知书，现可在小程序查询录取并在线注册` : "无可录取记录", ok.length ? "ok" : "warn"); api.clearSelection(); renderKpi(); } }
        ],
        columns: [
          { title: "报名号 / 准考证号", width: 136, render: r => `<div class="num">${r.id}</div><div class="muted num" style="font-size:11px;">${esc(r.examNo || "—")}</div>` },
          { title: "姓名", render: r => `${esc(r.name)} <span class="muted">${r.gender}</span>` },
          { title: "毕业学校", render: r => `<div class="ellipsis" style="max-width:165px;">${esc(r.school)}</div>` },
          { title: "县区", render: r => `<span class="muted">${r.county}</span>` },
          { title: "中考总分", align: "right", render: r => `<span class="num">${r.score}</span>` },
          { title: "第一志愿", render: r => `<div class="ellipsis" style="max-width:190px;">${esc(itemLabel(r.item))}</div>` },
          { title: "材料", render: r => r.missing.length ? tag(`缺 ${r.missing.length} 项`, "warn") : tag("齐全", "ok") },
          { title: "状态", render: r => tag(r.status, ST[r.status]) },
          { title: "操作", cls: "c-ops", render: r => ops(r.status === "待审核" ? [{ op: "pass", text: "通过" }, { op: "admit", text: "录取" }, { op: "back", text: "退回", danger: true }] : [{ op: "view", text: "查看" }]) }
        ],
        onRowClick: r => openApp(r, reload),
        onOp: (op, r) => op === "pass" ? pass(r, reload) : op === "admit" ? admitNow(r, reload) : op === "back" ? back(r, reload) : openApp(r, reload)
      });
      UI.on(el, "click", "[data-go-admit]", () => PC.go("enroll/admit"));
      UI.on(el, "click", "[data-exp]", () => { STORE.log(OP, "导出报名名单", "报名登记与审核", "成功", "身份证号、电话已脱敏"); toast("已导出《报名名单.xlsx》（身份证号已脱敏）", "ok"); });
      UI.on(el, "click", "[data-import]", () => {
        const CTYS = COUNTIES.map(c => c[0]);
        const allowItems = scoped(ITEMS);
        const item0 = allowItems[0] || ITEMS[0], item1 = allowItems[1] || item0;
        const outItem = ITEMS.find(x => !allowItems.includes(x));
        const cols = [
          { key: "name", label: "学生姓名", required: true, width: 90, note: "考生真实姓名", example: "黄宇轩", aliases: ["姓名"] },
          { key: "gender", label: "性别", required: true, width: 64, note: "男 / 女", example: "男" },
          { key: "school", label: "毕业初中", required: true, width: 150, note: "毕业初中学校全称", example: "河源市第二中学", aliases: ["毕业学校"] },
          { key: "county", label: "所属县区", required: true, width: 90, note: CTYS.join(" / "), example: "源城区", aliases: ["县区"] },
          { key: "score", label: "中考总分", required: true, width: 80, note: "0-750数字", example: "548" },
          { key: "major", label: "第一志愿专业", required: true, width: 165, note: PC.scope.level === "dept" ? `权限限定：仅限「${PC.scope.dept}」下属专业` : "填写在招专业名称，如：" + item0.name, example: item0.name, aliases: ["第一志愿", "意向专业"] },
          { key: "channel", label: "报名渠道", width: 105, note: "招生小程序 / 现场报名 / 初中学校推荐", example: "初中学校推荐" },
          { key: "parent", label: "家长姓名", required: true, width: 90, note: "监护人姓名", example: "黄建军" },
          { key: "phone", label: "联系电话", required: true, width: 115, note: "11位手机号", example: "13829308801" }
        ];
        UI.excelImport({
          title: "Excel 批量导入新生报名名单",
          fileName: "新生报名导入模板",
          scopeSubject: "新生报名名单",
          desc: "支持中招平台导出名单或初中学校批量推荐表导入，自动匹配招生项目并校验专业部权限。",
          columns: cols,
          templateSamples: [
            { name: "黄宇轩", gender: "男", school: "河源市第二中学", county: "源城区", score: "548", major: item0.name, channel: "初中学校推荐", parent: "黄建军", phone: "13829308801" },
            { name: "陈语嫣", gender: "女", school: "东源县仙塘中学", county: "东源县", score: "516", major: item1.name, channel: "现场报名", parent: "陈丽梅", phone: "13829308802" }
          ],
          demoFileName: "2026中招_第一批新生报名导入名单.xlsx",
          demoRows: () => [
            { name: "黄宇轩", gender: "男", school: "河源市第二中学", county: "源城区", score: "548", major: item0.name, channel: "初中学校推荐", parent: "黄建军", phone: "13829308801" },
            { name: "陈语嫣", gender: "女", school: "东源县仙塘中学", county: "东源县", score: "516", major: item1.name, channel: "现场报名", parent: "陈丽梅", phone: "13829308802" },
            { name: "刘志豪", gender: "男", school: "龙川县老隆中学", county: "龙川县", score: "492", major: outItem ? outItem.name : item0.name, channel: "初中学校推荐", parent: "刘伟明", phone: "13829308803" },
            { name: "周异常", gender: "男", school: "紫金县紫城中学", county: "紫金县", score: "999", major: "不存在的专业", channel: "现场报名", parent: "周某", phone: "138001" }
          ],
          validate(r) {
            const errs = [];
            if (r.gender && !["男", "女"].includes(r.gender)) errs.push("性别须为男/女");
            if (r.score !== "" && (isNaN(+r.score) || +r.score < 0 || +r.score > 750)) errs.push("中考总分须在 0~750 之间");
            if (r.major) {
              const found = ITEMS.find(x => x.name === r.major || itemLabel(x) === r.major);
              if (!found) errs.push(`专业「${r.major}」不在招生计划中`);
              else if (!allowItems.includes(found)) errs.push(`越权拦截：专业「${found.name}（${found.dept}）」不在当前权限范围内`);
            }
            if (r.phone && !/^1\d{10}$/.test(r.phone)) errs.push("联系电话须为11位手机号");
            return errs;
          },
          onTemplateDownload: fn => STORE.log(OP, "下载新生报名导入模板", fn),
          onCommit(validRows, { fileName, badCount }) {
            validRows.forEach(r => {
              EN.submitApply({
                fullName: r.name, gender: r.gender || "男", school: r.school,
                county: CTYS.includes(r.county) ? r.county : "源城区", score: +r.score || 500,
                major: r.major, channel: ["招生小程序", "现场报名", "初中学校推荐"].includes(r.channel) ? r.channel : "初中学校推荐",
                parent: r.parent, phone: r.phone
              }, OP);
            });
            STORE.log(OP, "Excel 批量导入新生报名", `${validRows.length} 人（${fileName}）`, "成功", "身份证号、电话已脱敏");
            reload();
            return `已导入 ${validRows.length} 条新生报名记录进入待审核${badCount ? `，跳过 ${badCount} 条异常` : ""}`;
          }
        });
      });
      UI.on(el, "click", "[data-add-app]", () => {
        const allowItems = scoped(ITEMS);
        const f = [
          { key: "name", label: "学生姓名", type: "input", required: true, placeholder: "请输入学生姓名" },
          { key: "gender", label: "性别", type: "radio", options: ["男", "女"], value: "男" },
          { key: "examNo", label: "中考准考证号", type: "input", placeholder: "留空自动生成" },
          { key: "school", label: "毕业初中", type: "input", required: true, placeholder: "如：河源市第二中学" },
          { key: "county", label: "所属县区", type: "select", required: true, options: COUNTIES.map(c => c[0]), value: "源城区" },
          { key: "score", label: "中考总分", type: "number", required: true, value: 520 },
          { key: "itemId", label: "第一志愿", type: "select", required: true, options: (allowItems.length ? allowItems : ITEMS).map(x => ({ value: x.id, label: itemLabel(x) })) },
          { key: "channel", label: "报名渠道", type: "select", required: true, options: ["现场报名", "初中学校推荐", "招生小程序"], value: "现场报名" },
          { key: "parent", label: "家长姓名", type: "input", required: true, placeholder: "请输入监护人姓名" },
          { key: "phone", label: "联系电话", type: "input", required: true, placeholder: "138****0000" }
        ];
        drawer({
          title: "新增新生报名登记", width: 560, body: form(f),
          footer: [{ text: "取消" }, {
            text: "提交登记", type: "primary", onClick: d => {
              const v = readForm(d.body, f); if (!v) return false;
              const res = EN.submitApply({
                fullName: v.name, gender: v.gender, examNo: v.examNo, school: v.school,
                county: v.county, score: +v.score || 500, itemId: v.itemId,
                channel: v.channel, parent: v.parent, phone: v.phone
              }, OP);
              if (res.ok) {
                toast(`已登记 ${res.record.name}（${res.record.id}）的报名信息，等待审核`, "ok");
                reload();
              }
            }
          }]
        });
      });
      const offSync = STORE.on("enroll:update", () => { if (!el.isConnected) { offSync(); return; } reload(); });
    }
  });
  function pass(a, done) {
    if (a.missing.length) { toast(`材料不全（缺：${a.missing.join("、")}），请退回补交`, "warn"); return false; }
    a.status = "已通过"; a.notice = "未生成"; a.regStatus = "待发通知书"; a.auditAt = nowStr(); a.auditor = OP;
    STORE.log(OP, "报名审核通过", `${a.id} ${a.name}`); STORE.emit("enroll:update", { record: a });
    toast(`${a.name} 审核通过，已进入录取通知队列`, "ok"); done();
  }
  function admitNow(a, done) {
    if (a.missing.length) { toast(`材料不全（缺：${a.missing.join("、")}），请退回补交`, "warn"); return false; }
    a.auditAt = nowStr(); a.auditor = OP;
    EN.sendNotice([a], OP);
    toast(`${a.name} 已正式录取（${a.noticeNo}），现可在小程序「录取查询」核验并办理在线注册`, "ok"); done();
  }
  function back(a, done) {
    const f = [{ key: "reason", label: "退回原因", type: "select", required: true, options: ["初中毕业证明未上传", "身份证号与户口簿不一致", "照片不符合要求", "报名专业已满额，请改报或勾选服从调剂", "其他"], value: a.missing.length ? "初中毕业证明未上传" : "" }, { key: "note", label: "补充说明", type: "textarea", full: true }];
    modal({ title: `退回报名 · ${a.id}`, width: 720, body: form(f), footer: [{ text: "取消" }, { text: "确认退回", type: "danger", onClick: m => { const v = readForm(m.body, f); if (!v) return false; a.status = "已退回"; a.regStatus = "已退回"; a.reason = v.reason + (v.note ? "；" + v.note : ""); a.auditAt = nowStr(); a.auditor = OP; STORE.log(OP, "报名审核退回", `${a.id} ${v.reason}`); STORE.emit("enroll:update", { record: a }); toast("已退回，招生小程序已通知家长补交", "warn"); done(); } }] });
  }
  function openApp(a, done) {
    const footer = a.status === "待审核" ? [{ text: "取消" }, { text: "退回", type: "danger", onClick: () => back(a, done) }, { text: "审核通过", onClick: () => pass(a, done) }, { text: "通过并直接录取", type: "primary", onClick: () => admitNow(a, done) }] : [{ text: "关闭" }];
    drawer({
      title: `报名详情 · ${a.id}`, width: 760, footer,
      body: el => {
        el.innerHTML = `<div class="row" style="gap:8px;margin-bottom:12px;">${tag(a.status, ST[a.status])}${a.missing.length ? tag("材料不全", "warn") : ""}<b style="font-size:15px;">${esc(a.name)} · ${esc(itemLabel(a.item))}</b></div>
          ${desc([["报名号", `<span class="num">${a.id}</span>`], ["中考准考证号", `<span class="num">${esc(a.examNo || "—")}</span>`], ["姓名", esc(a.name)], ["性别", a.gender], ["身份证号", a.idno], ["毕业学校", esc(a.school)], ["县区", a.county], ["中考总分", a.score], ["第一志愿", esc(itemLabel(a.item))], ["第二志愿", esc(itemLabel(a.alt))], ["服从调剂", a.obey ? "是" : "否"], ["报名渠道", a.channel], ["家长", `${esc(a.parent)} ${a.phone}`], ["报名时间", a.time], ["退回原因", esc(a.reason)], ["审核人", a.auditor ? `${esc(a.auditor)} · ${a.auditAt}` : ""]])}
          <div class="mt12" data-t></div>`;
        tabs(el.querySelector("[data-t]"), [
          { key: "d", label: "报名材料", render: b => (b.innerHTML = `<div class="grid g4 mt12">${Object.keys(a.docs).map(k => `<div style="border:1px solid var(--line-2);border-radius:4px;padding:12px;text-align:center;font-size:12px;"><div style="font-size:26px;color:${a.docs[k] ? "var(--brand)" : "var(--fg-4)"};">${icon(a.docs[k] ? "file-text-line" : "file-upload-line")}</div><div>${k}</div><div class="mt8">${a.docs[k] ? tag("已上传", "ok") : tag("未上传", "warn")}</div></div>`).join("")}</div>`) },
          { key: "l", label: "流转记录", render: b => (b.innerHTML = `<div class="mt12">${timeline([{ time: a.time, text: `家长通过${a.channel}提交预报名` }].concat(a.auditAt ? [{ time: a.auditAt, text: `${esc(a.auditor)} ${a.status === "已退回" ? "退回：" + esc(a.reason) : "审核通过"}`, tone: a.status === "已退回" ? "warn" : "ok" }] : []).concat(a.status === "已录取" ? [{ time: a.sentAt || `${YEAR}-08-05 09:00`, text: `发放电子录取通知书 ${a.noticeNo}` }] : []).concat(a.regInfo ? [{ time: a.regInfo.regTime, text: `新生完成在线注册报到（报到单号 ${a.regInfo.regNo}）`, tone: "ok" }] : []).concat(a.studentNo ? [{ time: a.archivedAt || `${YEAR}-08-30 10:00`, text: `完成分班并转入学籍档案：${a.assignedCls} · 学号 ${a.studentNo}`, tone: "ok" }] : []).reverse())}</div>`) }
        ]);
      }
    });
  }

  // ---------- 生源学校 ----------
  PC.page("enroll/schools", {
    render(el) {
      let cur = "";
      el.innerHTML = `
        ${PC.header({ title: "生源学校库", desc: `覆盖河源市 8 个县区及市直初中 ${SCHOOL.feederSchools} 所，记录历年生源与招生宣传走访`, actions: `<button class="btn" data-exp>${icon("download-2-line")}导出</button><button class="btn primary" data-add>${icon("add-line")}新增学校</button>` })}
        ${kpis([
          { label: "生源学校", value: SCHOOLS.length, unit: "所", icon: "school-line", foot: "8 个县区" },
          { label: "共建生源基地", value: SCHOOLS.filter(s => s.base).length, unit: "所", icon: "hand-heart-line" },
          { label: `${YEAR} 年有报名的学校`, value: SCHOOLS.filter(s => s.applied > 0).length, unit: "所", icon: "user-add-line" },
          { label: "本年已走访", value: SCHOOLS.filter(s => s.visit).length, unit: "所", icon: "map-pin-2-line" }
        ], 4)}
        <div class="split"><div class="card"><div class="card-hd"><h3>县区</h3></div><div class="tree" data-tree></div></div><div class="card" data-tbl></div></div>`;
      const renderTree = () => { el.querySelector("[data-tree]").innerHTML = [["", SCHOOLS.length, "全部县区"]].concat(COUNTIES.map(c => [c[0], SCHOOLS.filter(s => s.county === c[0]).length, c[0]])).map(([k, n, l]) => `<div class="tn ${k === cur ? "on" : ""}" data-c="${k}">${icon(k ? "map-pin-2-line" : "government-line")}<span>${l}</span><span class="cnt">${n}</span></div>`).join(""); };
      renderTree();
      const t = table(el.querySelector("[data-tbl]"), {
        rowKey: "id", pageSize: 12, dataFn: () => cur ? SCHOOLS.filter(s => s.county === cur) : SCHOOLS,
        filters: [
          { key: "q", placeholder: "学校名称", width: 160, match: (r, v) => r.name.includes(v) },
          { key: "type", label: "性质", type: "select", options: ["公办", "民办"], width: 90 },
          { key: "base", label: "生源基地", type: "select", options: [{ value: "1", label: "是" }, { value: "0", label: "否" }], width: 80, match: (r, v) => (v === "1") === r.base }
        ],
        columns: [
          { title: "编号", width: 64, render: r => `<span class="num">${r.id}</span>` },
          { title: "学校名称", render: r => `${esc(r.name)}${r.base ? " " + tag("生源基地", "brand") : ""}` },
          { title: "县区", render: r => r.county },
          { title: "性质", render: r => `<span class="muted">${r.type}</span>` },
          { title: "应届毕业生", align: "right", render: r => `<span class="num">${r.grads}</span>` },
          { title: `${YEAR} 报名`, align: "right", render: r => `<span class="num">${r.applied}</span>` },
          { title: "录取", align: "right", render: r => `<span class="num">${r.admitted}</span>` },
          { title: "联系人", render: r => esc(r.contact) },
          { title: "最近走访", render: r => r.visit ? `<span class="num">${r.visit}</span>` : `<span class="muted">未走访</span>` },
          { title: "操作", cls: "c-ops", render: () => ops([{ op: "visit", text: "登记走访" }]) }
        ],
        onRowClick: r => openSchool(r, () => t.reload()),
        onOp: (op, r) => visit(r, () => t.reload())
      });
      UI.on(el, "click", "[data-c]", (e, n) => { cur = n.dataset.c; renderTree(); t.reload(); });
      UI.on(el, "click", "[data-exp]", () => { STORE.log(OP, "导出生源学校库", cur || "全部县区"); toast("已导出《生源学校库.xlsx》", "ok"); });
      UI.on(el, "click", "[data-add]", () => {
        const f = [{ key: "name", label: "学校名称", type: "input", required: true }, { key: "county", label: "县区", type: "select", required: true, options: COUNTIES.map(c => c[0]) }, { key: "type", label: "性质", type: "radio", options: ["公办", "民办"], value: "公办" }, { key: "grads", label: "应届毕业生", type: "number" }, { key: "contact", label: "联系人", type: "input" }, { key: "phone", label: "联系电话", type: "input" }];
        drawer({ title: "新增生源学校", width: 560, body: form(f), footer: [{ text: "取消" }, { text: "保存", type: "primary", onClick: d => { const v = readForm(d.body, f); if (!v) return false; if (SCHOOLS.some(s => s.name === v.name)) { toast("学校已存在", "warn"); return false; } SCHOOLS.unshift({ id: "SY" + String(SCHOOLS.length + 1).padStart(3, "0"), name: v.name, county: v.county, type: v.type, kind: "初级中学", grads: +v.grads || 0, applied: 0, admitted: 0, contact: v.contact ? maskName(v.contact) : "", phone: v.phone, base: false, hist: [0, 0, 0, 0, 0, 0, 0], visit: "" }); STORE.log(OP, "新增生源学校", v.name); toast("已新增生源学校", "ok"); t.reload(); renderTree(); } }] });
      });
    }
  });
  function visit(s, done) {
    const f = [{ key: "date", label: "走访日期", type: "date", required: true, value: fmtDate(DATA.TODAY) }, { key: "who", label: "走访人", type: "input", required: true, value: OP }, { key: "content", label: "走访内容", type: "textarea", full: true, required: true, placeholder: "例：面向初三年级开展专业宣讲，发放招生简章 300 份" }];
    modal({ title: `登记走访 · ${s.name}`, width: 720, body: form(f), footer: [{ text: "取消" }, { text: "保存", type: "primary", onClick: m => { const v = readForm(m.body, f); if (!v) return false; s.visit = v.date; (s.logs = s.logs || []).push({ time: v.date, text: `${esc(v.who)} 走访：${esc(v.content)}` }); STORE.log(OP, "登记生源学校走访", s.name); toast("走访记录已保存", "ok"); done(); } }] });
  }
  function openSchool(s, done) {
    drawer({
      title: s.name, width: 760, footer: [{ text: "关闭" }, { text: s.base ? "取消生源基地" : "设为生源基地", onClick: () => { s.base = !s.base; STORE.log(OP, s.base ? "设为生源基地" : "取消生源基地", s.name); toast("已更新", "ok"); done(); } }, { text: "登记走访", type: "primary", onClick: () => visit(s, done) }],
      body: el => {
        el.innerHTML = `${desc([["学校名称", esc(s.name)], ["县区", s.county], ["性质", s.type], ["办学类型", s.kind], ["应届毕业生", s.grads], ["生源基地", s.base ? "是" : "否"], ["联系人", esc(s.contact)], ["联系电话", s.phone]])}<div class="mt12" data-t></div>`;
        tabs(el.querySelector("[data-t]"), [
          { key: "h", label: "历年生源", render: b => (b.innerHTML = `<div class="mt12">${chart.bar({ labels: ["2020", "2021", "2022", "2023", "2024", "2025", "2026"], series: [{ name: "报名", data: s.hist.slice(0, 6).concat([s.applied]) }], height: 200 })}<div class="muted" style="font-size:12px;">2020–2025 年数据由原招生系统迁入（连续 ${SCHOOL.legacy.enrollYears} 年招生档案）</div></div>`) },
          { key: "a", label: "本年报名", render: b => { const l = APPS.filter(a => a.school === s.name); b.innerHTML = l.length ? `<table class="tbl mt8"><thead><tr><th>报名号</th><th>姓名</th><th>志愿</th><th>状态</th></tr></thead><tbody>${l.map(a => `<tr><td class="num">${a.id}</td><td>${esc(a.name)}</td><td>${esc(itemLabel(a.item))}</td><td>${tag(a.status, ST[a.status])}</td></tr>`).join("")}</tbody></table>` : UI.empty("样本中暂无该校报名记录"); } },
          { key: "v", label: "走访记录", render: b => (b.innerHTML = `<div class="mt12">${(s.logs || []).length || s.visit ? timeline((s.logs || []).slice().reverse().concat(s.visit ? [{ time: s.visit, text: "开展中考前专业宣讲与招生对接走访" }] : [])) : UI.empty("暂无走访记录")}</div>`) }
        ]);
      }
    });
  }

  // ---------- 录取通知、在线注册与建档入籍 ----------
  PC.page("enroll/admit", {
    render(el) {
      const rows = () => scoped(APPS.filter(a => a.status === "已通过" || a.status === "已录取"));
      el.innerHTML = `
        ${PC.header({ title: "录取通知、在线注册与入籍建档", desc: "打通「录取通知书发放 → 小程序录取查询 → 新生在线注册报到 → 一键分班并转入学籍档案（stu/list）」全链路闭环", actions: `<button class="btn" data-go-plan>${icon("calendar-schedule-line")}通道开关设置</button><button class="btn" data-go-stu>${icon("user-3-line")}学籍档案库</button><button class="btn" data-tpl>${icon("file-text-line")}通知书模板</button>` })}
        <div data-kpi></div><div class="card" data-tbl></div>`;
      const renderKpi = () => {
        const R = rows();
        const admitted = R.filter(a => a.status === "已录取");
        const regWait = R.filter(a => a.regStatus === "已注册待建档");
        const archived = R.filter(a => a.regStatus === "已入籍建档");
        const regRate = admitted.length ? (((regWait.length + archived.length) / admitted.length) * 100).toFixed(1) : "0.0";
        el.querySelector("[data-kpi]").innerHTML = kpis([
          { label: "待发通知书", value: R.filter(a => a.regStatus === "待发通知书").length, unit: "份", icon: "file-text-line", tone: R.some(a => a.regStatus === "待发通知书") ? "warn" : "" },
          { label: "已录取 · 待在线注册", value: R.filter(a => a.regStatus === "已录取待注册").length, unit: "人", icon: "time-line", foot: "小程序查询后可在线注册" },
          { label: "已在线注册 · 待建档", value: regWait.length, unit: "人", icon: "checkbox-multiple-line", tone: regWait.length ? "brand" : "", foot: "可一键分班转入学籍档案" },
          { label: "已入籍建档", value: archived.length, unit: "人", icon: "user-follow-line", tone: "ok", foot: "已自动写入学生管理 · 学籍档案" },
          { label: "在线注册报到率", value: regRate, unit: "%", icon: "pie-chart-2-line", foot: `已录取 ${admitted.length} 人` }
        ], 5);
      };
      renderKpi();
      const reload = () => { t.reload(); renderKpi(); };

      function openArchiveModal(a) {
        const matchCls = CLASSES.filter(c => c.grade === "2026级" && c.major === a.item.name);
        const deptCls = CLASSES.filter(c => c.grade === "2026级" && c.dept === a.dept && !matchCls.includes(c));
        const clsOpts = [...matchCls, ...deptCls].map(c => ({ value: c.name, label: `${c.name}（${c.major} · 现 ${c.size} 人 · 班主任 ${c.headTeacher}）` }));
        const needDorm = a.regInfo ? a.regInfo.needDorm : true;
        const f = [
          { key: "clsName", label: "分配 2026 级行政班（自动按录取专业推荐）", type: "select", required: true, options: clsOpts.length ? clsOpts : CLASSES.slice(0, 10).map(c => c.name), value: clsOpts[0] ? clsOpts[0].value : CLASSES[0].name },
          { key: "dorm", label: "分配宿舍床位 / 走读（自动带出在线注册意愿）", type: "input", required: true, value: needDorm ? `2栋${201 + (APPS.indexOf(a) % 28)}` : "走读", placeholder: "例：2栋306 或 走读" }
        ];
        modal({
          title: `新生分班与建档入籍 · ${a.name}`,
          width: 620,
          body: `${desc([
            ["录取通知书", `<span class="num">${esc(a.noticeNo)}</span>`],
            ["录取专业", esc(itemLabel(a.item))],
            ["在线注册状态", a.regInfo ? `${tag("已完成在线注册", "ok")}（${esc(a.regInfo.regNo)}）` : tag("现场补录建档", "warn")],
            ["住宿意愿 / 校服", a.regInfo ? `${a.regInfo.needDorm ? "申请住校" : "走读"} · 尺码 ${esc(a.regInfo.uniformSize)}` : "默认住校"]
          ])}<div class="mt12">${form(f)}</div>`,
          footer: [{ text: "取消" }, { text: "确认建档并写入学籍库", type: "primary", onClick: m => {
            const v = readForm(m.body, f); if (!v) return false;
            const res = EN.archiveToStudent(a.id, { clsName: v.clsName, dorm: v.dorm, actor: OP });
            if (!res.ok) { toast(res.msg, "warn"); return false; }
            toast(`已为「${a.name}」生成正式学籍档案（学号 ${res.studentNo} · ${v.clsName}），已同步至学生管理`, "ok");
            reload();
          } }]
        });
      }

      const t = table(el.querySelector("[data-tbl]"), {
        rowKey: "id", pageSize: 10, dataFn: rows, selectable: true,
        filters: [
          { key: "q", placeholder: "姓名 / 报名号 / 准考证号 / 通知书号 / 学号", width: 240, match: (r, v) => (r.name + (r.fullName || "") + r.id + (r.examNo || "") + (r.noticeNo || "") + (r.studentNo || "")).includes(v) },
          { key: "regStatus", label: "注册入籍进度", type: "select", options: Object.keys(REG_ST), width: 135 },
          { key: "dept", label: "专业部", type: "select", options: DEPTS.map(d => d.name), width: 140 },
          { key: "needDorm", label: "住宿", type: "select", options: ["申请住校", "走读"], match: (r, v) => r.regInfo ? (v === "申请住校" ? !!r.regInfo.needDorm : !r.regInfo.needDorm) : false, width: 100 }
        ],
        batchActions: [
          { text: "批量生成并发送通知书", icon: "send-plane-line", onClick: (rs, api) => { const l = rs.filter(a => a.regStatus === "待发通知书"); const n = EN.sendNotice(l, OP); toast(n ? `已生成并推送 ${n} 份电子录取通知书` : "所选记录均已发放通知书", n ? "ok" : "info"); api.clearSelection(); reload(); } },
          { text: "批量分班并转入学籍档案", icon: "user-follow-line", type: "primary", onClick: (rs, api) => { const todo = rs.filter(a => a.status === "已录取" && !a.studentNo); let cnt = 0; todo.forEach(a => { const r = EN.archiveToStudent(a.id, { actor: OP }); if (r.ok && !r.existed) cnt++; }); toast(cnt ? `已批量为 ${cnt} 名已录取新生分配 2026 级班级并转入学籍档案库` : "所选记录已建档或尚未录取", cnt ? "ok" : "warn"); api.clearSelection(); reload(); } }
        ],
        columns: [
          { title: "通知书编号 / 准考证号", width: 146, render: r => `${r.noticeNo ? `<div class="num" style="font-weight:600;">${r.noticeNo}</div>` : `<div class="muted">未生成</div>`}<div class="muted num" style="font-size:11px;">${esc(r.examNo || r.id)}</div>` },
          { title: "姓名", width: 84, render: r => `<b>${esc(r.name)}</b> <span class="muted">${r.gender}</span>` },
          { title: "录取专业", render: r => `<div>${esc(itemLabel(r.item))}</div><div class="muted" style="font-size:11.5px;">${esc(r.item.deptShort)} · ${esc(r.school)}</div>` },
          { title: "注册报到进度", width: 118, render: r => tag(r.regStatus || "待发通知书", REG_ST[r.regStatus] || "") },
          { title: "在线注册采集", width: 150, render: r => r.regInfo
            ? `<div style="font-size:12px;">${r.regInfo.needDorm ? tag("住校", "brand") : tag("走读", "")} 尺码 ${esc(r.regInfo.uniformSize)}</div><div class="muted num" style="font-size:11px;margin-top:2px;">${esc(r.regInfo.regNo)} · ¥${r.regInfo.feeTotal}</div>`
            : `<span class="muted" style="font-size:12px;">待新生小程序注册</span>` },
          { title: "关联学籍档案", width: 148, render: r => r.studentNo
            ? `<div><b class="en-link num" data-go-profile="${esc(r.studentNo)}">${esc(r.studentNo)}</b></div><div class="muted" style="font-size:11.5px;">${esc(r.assignedCls)} · ${esc(r.assignedDorm)}</div>`
            : `<span class="muted" style="font-size:12px;">未建档</span>` },
          { title: "操作", width: 142, render: r => {
            const list = [{ op: "view", text: "预览" }];
            if (r.regStatus === "待发通知书") list.push({ op: "send", text: "发通知" });
            else if (r.status === "已录取" && !r.studentNo) list.push({ op: "archive", text: "分班建档" });
            else if (r.studentNo) list.push({ op: "profile", text: "学籍档案" });
            return `<div class="row" style="gap:2px;white-space:nowrap;">${ops(list)}</div>`;
          } }
        ],
        onRowClick: r => preview(r, reload, openArchiveModal),
        onOp: (op, r) => {
          if (op === "send") { EN.sendNotice([r], OP); toast(`已推送 ${r.name} 的电子录取通知书（${r.noticeNo}）`, "ok"); reload(); }
          else if (op === "archive") openArchiveModal(r);
          else if (op === "profile") PC.go("stu/profile", { no: r.studentNo });
          else preview(r, reload, openArchiveModal);
        }
      });
      UI.on(el, "click", "[data-go-profile]", (e, b) => { e.stopPropagation(); PC.go("stu/profile", { no: b.dataset.goProfile }); });
      UI.on(el, "click", "[data-go-plan]", () => PC.go("enroll/plan"));
      UI.on(el, "click", "[data-go-stu]", () => PC.go("stu/list"));
      UI.on(el, "click", "[data-tpl]", () => { const a = rows()[0]; if (a) preview(a, reload, openArchiveModal); });
      const offUpd = STORE.on("enroll:update", () => { if (!el.isConnected) { offUpd(); return; } reload(); });
    }
  });

  function preview(a, done, openArchiveModal) {
    const no = a.noticeNo || "（发送时生成）";
    const footer = [{ text: "关闭" }, { text: "打印", onClick: () => { STORE.log(OP, "打印录取通知书", a.id); toast("已发送至打印队列", "ok"); return false; } }];
    if (a.regStatus === "待发通知书") {
      footer.push({ text: "生成并发送通知书", type: "primary", onClick: () => { EN.sendNotice([a], OP); toast("已推送至招生小程序", "ok"); done(); } });
    } else if (a.status === "已录取" && !a.studentNo && openArchiveModal) {
      footer.push({ text: "分班并转入学籍档案", type: "primary", onClick: d => { d.close(); openArchiveModal(a); } });
    } else if (a.studentNo) {
      footer.push({ text: "查看学生学籍档案", type: "primary", onClick: d => { d.close(); PC.go("stu/profile", { no: a.studentNo }); } });
    }
    const dRef = drawer({
      title: `录取通知与注册档案 · ${esc(a.name)}`, width: 760, footer,
      body: `<div class="en-notice">
          <div class="hd">${UI.emblem(48, false)}<div class="sch">${esc(SCHOOL.name)}</div><h1>录取通知书</h1></div>
          <div class="no">编号：${no}</div>
          <p class="nm">${esc(a.name)} 同学：</p>
          <p>经审核，你已被我校 <b class="u">${esc(a.item.dept)}</b> <b class="u">${esc(a.item.name)}</b> 专业（${esc(a.item.level)}）录取，学制 ${a.item.years}${typeof a.item.years === "number" ? " 年" : ""}。</p>
          <p>请于 ${EN.config.reportDate}，先在“河源理工智慧校园”小程序完成线上注册报到，再凭本通知书、户口簿及初中毕业证明到校核验入学。全日制中职学生按国家政策免除学费。</p>
          <div class="ft"><div><div class="qr">${icon("qr-code-line")}</div><small>扫码核验</small></div>
          <div class="sign"><div class="seal">河源理工学校<br>招生专用章</div><div>${esc(SCHOOL.name)}</div><div>${YEAR} 年 8 月 5 日</div></div></div>
        </div>
        <div class="mt16">${desc([
          ["注册报到状态", tag(a.regStatus || "待发通知书", REG_ST[a.regStatus] || "")],
          ["中考准考证号", `<span class="num">${esc(a.examNo || "—")}</span>`],
          ["通知书发放时间", a.sentAt || "—"],
          ["家长联系", `${esc(a.parent)} ${a.phone}`],
          ...(a.regInfo ? [
            ["在线报到单号", `<span class="num">${esc(a.regInfo.regNo)}</span>（${esc(a.regInfo.regTime)}）`],
            ["住校与校服", `${a.regInfo.needDorm ? "申请住校" : "走读"} · 校服尺码 ${esc(a.regInfo.uniformSize)}`],
            ["家庭住址", esc(a.regInfo.address)],
            ["确认缴费明细", `¥${a.regInfo.feeTotal}（${esc(a.regInfo.feeDetail || "学费免缴")}）`]
          ] : []),
          ...(a.studentNo ? [
            ["正式学籍学号", `<b class="en-link num" data-go-p="${esc(a.studentNo)}">${esc(a.studentNo)}</b>（${esc(a.assignedCls)} · ${esc(a.assignedDorm)}）`]
          ] : [])
        ])}</div>`
    });
    UI.on(dRef.el, "click", "[data-go-p]", (e, b) => { dRef.close(); PC.go("stu/profile", { no: b.dataset.goP }); });
  }
})();
