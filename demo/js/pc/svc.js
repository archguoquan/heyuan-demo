/* =========================================================
   PC · 后勤服务：报修工单 / 派单规则 / 维修人员 / 满意度统计
   - 共享数据：DOMAIN.REPAIRS（近期工单，跨端一致）；本文件补充历史工单、人员、规则
   - 写操作：改数据 → STORE.log → STORE.emit("repair:update") → 刷新
   ========================================================= */
(function () {
  "use strict";
  const { icon, esc, tag, kpis, card, table, ops, drawer, modal, desc, timeline, steps, form, readForm, toast, chart, tabs } = UI;
  const { SCHOOL, fmt, PERSONS, makeRng, maskName, genName, fmtDate, daysAgo, TODAY, pad } = DATA;
  const OP = PERSONS.officer.name;
  const rng = makeRng(5150);

  UI.style("svc", `
    .sv-over { color: var(--danger); font-weight: 600; }
    .sv-id { font-family: var(--font-num); }
    .sv-id.over::before { content: ""; display: inline-block; width: 3px; height: 14px; background: var(--danger); margin-right: 6px; vertical-align: -2px; }
    .sv-matrix { width: 100%; border-collapse: collapse; font-size: 12px; }
    .sv-matrix th, .sv-matrix td { border: 1px solid var(--line-2); padding: 6px 8px; text-align: center; }
    .sv-matrix th { background: var(--surface-2); color: var(--fg-2); font-weight: 600; }
    .sv-matrix td.hd { background: var(--surface-2); font-weight: 600; text-align: left; white-space: nowrap; }
    .sv-matrix td .tr { color: var(--brand); }
    .sv-matrix td .lm { color: var(--fg-3); display: block; font-size: 11px; }
    .sv-matrix td.spec { background: var(--brand-50); }
    .sv-esc { display: flex; align-items: center; gap: 12px; padding: 10px 0; border-bottom: 1px dashed var(--line-2); font-size: 13px; }
    .sv-esc:last-child { border-bottom: 0; }
    .sv-esc .lv { width: 52px; flex: none; }
    .sv-esc .cd { width: 260px; flex: none; color: var(--fg); }
    .sv-esc .ac { flex: 1; color: var(--fg-2); }
    .sv-sim { display: flex; gap: 8px; align-items: center; flex-wrap: wrap; }
    .sv-sim .res { margin-left: 8px; font-size: 13px; }
    .sv-stars { color: var(--accent); letter-spacing: 1px; font-family: var(--font-num); }
  `);

  // ---------- 字典 ----------
  const CATS = DOMAIN.REPAIR_CATS;
  const AREAS = ["教学区", "实训区", "宿舍区", "行政区", "生活区"];
  const TRADES = ["空调工", "网络运维", "实训设备", "电工", "水暖工", "木工", "综合维修"];
  const PLACE_META = [
    ["尚技楼", "实训区", "交通旅游专业部", ""], ["实训中心", "实训区", "智能制造专业部", ""], ["实训楼", "实训区", "电子信息专业部", ""],
    ["崇德楼", "教学区", "商务管理专业部", ""], ["明德楼", "教学区", "艺术教育专业部", ""], ["图书馆", "教学区", "", ""],
    ["学生宿舍 5栋 402", "宿舍区", "智能制造专业部", "24数控1班"], ["学生宿舍 5栋 403", "宿舍区", "交通旅游专业部", "24汽修2班"],
    ["学生宿舍 3栋", "宿舍区", "艺术教育专业部", "25幼保1班"], ["学生宿舍", "宿舍区", "", ""], ["行政楼", "行政区", "", ""], ["食堂", "生活区", "", ""]
  ];
  const placeMeta = p => { const m = PLACE_META.find(x => p.includes(x[0])) || ["", "生活区", "", ""]; return { area: m[1], dept: m[2], cls: m[3] }; };
  const ST = { "待派单": "accent", "待接单": "warn", "维修中": "brand", "待评价": "", "已完成": "ok" };
  const FLOW = ["待派单", "待接单", "维修中", "待评价", "已完成"];

  // ---------- 维修人员（33 人 / 7 工种） ----------
  const TRADE_N = { "空调工": 5, "网络运维": 5, "实训设备": 6, "电工": 5, "水暖工": 4, "木工": 3, "综合维修": 5 };
  const STAFF = [];
  TRADES.forEach(tr => {
    for (let i = 0; i < TRADE_N[tr]; i++) {
      const full = genName(rng);
      STAFF.push({
        id: "WX" + String(STAFF.length + 1).padStart(3, "0"), name: maskName(full), trade: tr, leader: i === 0,
        phone: DATA.maskPhone(rng), unit: tr === "空调工" || tr === "木工" ? "河源市鸿顺物业服务有限公司（驻校）" : "总务科",
        status: rng.weighted([["在岗", 82], ["外出采购", 6], ["休息", 8], ["请假", 4]]),
        joined: `20${rng.int(12, 24)}-${pad(rng.int(1, 12))}`, cert: tr === "电工" ? "低压电工作业证" : tr === "空调工" ? "制冷与空调作业证" : tr === "实训设备" ? "工业机器人运维（中级）" : tr === "网络运维" ? "网络工程师（中级）" : "—",
        base: rng.int(42, 96), sat: +(4.55 + rng.next() * 0.43).toFixed(2), avgH: +(1.2 + rng.next() * 3.4).toFixed(1)
      });
    }
  });
  const staffOf = tr => STAFF.filter(s => s.trade === tr);
  const findStaff = n => STAFF.find(s => s.name === n);

  // ---------- 派单规则（区域 × 设备类别 → 工种 / 人员） ----------
  const RULES = [
    { id: "PD01", area: "实训区", cats: ["实训中心设备维护"], trade: "实训设备", mode: "指定人员", assignee: staffOf("实训设备")[0].name, limit: 3, priority: "紧急", enabled: true, note: "影响实训教学，3 小时内到场" },
    { id: "PD02", area: "实训区", cats: ["电类", "多媒体设备"], trade: "电工", mode: "最少负载", assignee: "", limit: 4, priority: "紧急", enabled: true, note: "实训用电优先保障" },
    { id: "PD03", area: "宿舍区", cats: ["宿舍设施", "水具类", "门窗类"], trade: "综合维修", mode: "最少负载", assignee: "", limit: 12, priority: "普通", enabled: true, note: "晚间报修次日 12:00 前完成" },
    { id: "PD04", area: "宿舍区", cats: ["空调维护"], trade: "空调工", mode: "轮派", assignee: "", limit: 12, priority: "普通", enabled: true, note: "" },
    { id: "PD05", area: "教学区", cats: ["多媒体设备", "网络及教师办公IT设备"], trade: "网络运维", mode: "最少负载", assignee: "", limit: 2, priority: "紧急", enabled: true, note: "影响上课，2 小时内处理" },
    { id: "PD06", area: "全部区域", cats: ["空调维护"], trade: "空调工", mode: "最少负载", assignee: "", limit: 24, priority: "普通", enabled: true, note: "" },
    { id: "PD07", area: "全部区域", cats: ["网络及教师办公IT设备", "多媒体设备"], trade: "网络运维", mode: "最少负载", assignee: "", limit: 4, priority: "普通", enabled: true, note: "" },
    { id: "PD08", area: "全部区域", cats: ["电类"], trade: "电工", mode: "最少负载", assignee: "", limit: 8, priority: "普通", enabled: true, note: "" },
    { id: "PD09", area: "全部区域", cats: ["水具类"], trade: "水暖工", mode: "最少负载", assignee: "", limit: 8, priority: "普通", enabled: true, note: "" },
    { id: "PD10", area: "全部区域", cats: ["桌椅类", "门窗类"], trade: "木工", mode: "轮派", assignee: "", limit: 48, priority: "普通", enabled: true, note: "" },
    { id: "PD11", area: "全部区域", cats: ["消防设施"], trade: "电工", mode: "指定人员", assignee: staffOf("电工")[0].name, limit: 2, priority: "紧急", enabled: true, note: "同步抄送保卫科" },
    { id: "PD12", area: "全部区域", cats: ["实训中心设备维护"], trade: "实训设备", mode: "最少负载", assignee: "", limit: 6, priority: "普通", enabled: true, note: "" },
    { id: "PD13", area: "全部区域", cats: ["宿舍设施", "其他"], trade: "综合维修", mode: "最少负载", assignee: "", limit: 24, priority: "普通", enabled: true, note: "兜底规则" }
  ];
  const ESC = [
    { lv: 1, min: 30, cond: "派单后 {n} 分钟未接单", action: "自动改派同工种空闲人员，短信提醒原维修人员", enabled: true },
    { lv: 2, min: 0, cond: "超过处理时限", action: "工单标红，推送班组长督办", enabled: true },
    { lv: 3, min: 200, cond: "超过处理时限的 {n}%", action: "升级至总务科科长，计入维修人员月度考核", enabled: true },
    { lv: 4, min: 3, cond: "同一位置 7 日内重复报修 {n} 次", action: "推送分管副校长，生成预警中心“报修超时”预警", enabled: true }
  ];
  const matchRule = (area, cat) => RULES.find(r => r.enabled && r.area === area && r.cats.includes(cat)) || RULES.find(r => r.enabled && r.area === "全部区域" && r.cats.includes(cat)) || RULES[RULES.length - 1];
  const loadOf = name => DOMAIN.REPAIRS.filter(o => o.worker === name && ["待接单", "维修中"].includes(o.status)).length;
  function pickWorker(rule) {
    if (rule.mode === "指定人员" && rule.assignee) return rule.assignee;
    const cands = staffOf(rule.trade).filter(s => s.status === "在岗");
    const list = cands.length ? cands : staffOf(rule.trade);
    return list.slice().sort((a, b) => loadOf(a.name) - loadOf(b.name))[0].name;
  }

  // ---------- 时间工具 ----------
  const parse = s => { const [d, t] = s.split(" "); const [y, m, dd] = d.split("-").map(Number); const [h, mi] = (t || "00:00").split(":").map(Number); return new Date(y, m - 1, dd, h, mi); };
  const addMin = (s, m) => fmtDate(new Date(parse(s).getTime() + m * 60000), true);
  let tick = 0;
  const nowStr = () => fmtDate(new Date(TODAY.getTime() + (tick++) * 60000), true);
  const hoursSince = s => (TODAY - parse(s)) / 3.6e6;

  // ---------- 工单增强（共享 DOMAIN.REPAIRS + 本地历史） ----------
  const DESC_CAT = { "空调不制冷": "空调维护", "网口无信号": "网络及教师办公IT设备", "示教器无法开机": "实训中心设备维护", "灯管闪烁": "电类", "水龙头漏水": "水具类", "椅子腿松动": "桌椅类", "投影仪无信号": "多媒体设备", "门锁损坏": "门窗类", "床板断裂": "宿舍设施" };
  function enrich(o, r) {
    if (parse(o.time) > TODAY) o.time = addMin(o.time, -12 * 60);
    const fixCat = DESC_CAT[o.desc]; if (fixCat) o.cat = fixCat;
    if (o.desc === "床板断裂" && !o.place.includes("宿舍")) o.place = "学生宿舍 3栋 208";
    if (o.desc === "示教器无法开机" && !/实训/.test(o.place)) o.place = "实训中心 E204";
    const m = placeMeta(o.place); Object.assign(o, { area: m.area, dept: m.dept, cls: m.cls });
    const rule = matchRule(o.area, o.cat);
    o.trade = rule.trade; o.limit = rule.limit; o.priority = rule.priority; o.ruleId = rule.id;
    o.source = o.source || r.weighted([["小程序", 70], ["扫码报修", 18], ["电话代报", 12]]);
    o.phone = o.phone || DATA.maskPhone(r);
    if (o.status === "维修中" && r.chance(0.3) && !o.overtime) o.status = "待接单";
    if (o.status !== "待派单" && (!o.worker || !findStaff(o.worker))) o.worker = r.pick(staffOf(o.trade)).name;
    if (o.status === "待派单") o.worker = "";
    const L = [{ time: o.time, text: `${esc(o.reporter)} 通过${o.source}提交报修：${esc(o.desc)}` }];
    const idx = FLOW.indexOf(o.status);
    if (idx >= 1) { o.dispatchAt = addMin(o.time, r.int(3, 15)); L.push({ time: o.dispatchAt, text: `按规则 ${rule.id} 自动派单：${rule.trade} · ${esc(o.worker)}，时限 ${rule.limit} 小时` }); }
    if (idx >= 2) { o.acceptAt = addMin(o.dispatchAt, r.int(5, 25)); L.push({ time: o.acceptAt, text: `${esc(o.worker)} 已接单，预计 ${r.int(20, 60)} 分钟到场` }); }
    if (idx >= 3) { o.doneAt = addMin(o.acceptAt, r.int(40, Math.max(60, Math.round(o.limit * 50)))); o.result = o.result || r.pick(["更换配件后恢复正常", "现场检修，线路接头松动已紧固", "清洗滤网并补充冷媒", "更换水龙头阀芯", "加固椅腿螺栓", "更换门锁锁芯", "重新配置网络端口"]); L.push({ time: o.doneAt, text: `${esc(o.worker)} 登记完工：${esc(o.result)}`, tone: "ok" }); }
    if (idx >= 4) { o.score = o.score || r.weighted([[5, 80], [4, 15], [3, 4], [2, 1]]); o.rateAt = addMin(o.doneAt, r.int(30, 600)); o.comment = o.score >= 5 ? r.pick(["处理很快，师傅态度好", "当天修好，满意", "响应及时", ""]) : o.score === 4 ? r.pick(["修好了，但等了比较久", "基本满意"]) : r.pick(["第二次报修才修好", "到场太慢，影响上课"]); L.push({ time: o.rateAt, text: `报修人评价 ${o.score} 星${o.comment ? "：" + esc(o.comment) : ""}`, tone: o.score <= 3 ? "warn" : "" }); }
    o.logs = L;
    return o;
  }
  // 与预警中心“E204 示教器故障临近时限”联动的工单
  if (!DOMAIN.REPAIRS.find(o => o.id === "BX2026120401")) {
    DOMAIN.REPAIRS.unshift({ id: "BX2026120401", place: "实训中心 E204", cat: "实训中心设备维护", desc: "工业机器人示教器无法开机，影响 25机器人1班 实训课", reporter: "实训中心 · 设备管理员", worker: staffOf("实训设备")[1].name, status: "维修中", time: "2026-12-04 13:40", overtime: false, score: null });
  }
  const er = makeRng(5151);
  DOMAIN.REPAIRS.forEach(o => enrich(o, er));
  const HISTORY = [];
  const hr = makeRng(5152);
  const HPLACES = ["尚技楼 G103", "尚技楼 G303", "实训中心 E101", "实训中心 E102", "实训楼 T305", "实训楼 F302", "崇德楼 C105", "崇德楼 305", "明德楼 A306", "明德楼 A402", "学生宿舍 1栋 216", "学生宿舍 2栋 508", "学生宿舍 3栋 208", "学生宿舍 5栋 402", "学生宿舍 6栋 115", "行政楼 302", "图书馆 3F", "二楼食堂", "一楼食堂"];
  const HDESC = { "空调维护": ["空调不制冷", "空调漏水", "遥控器失灵"], "网络及教师办公IT设备": ["网口无信号", "打印机卡纸", "办公电脑蓝屏"], "实训中心设备维护": ["数控车床主轴异响", "示教器无法开机", "焊机无输出"], "电类": ["灯管闪烁", "插座无电", "空开频繁跳闸"], "水具类": ["水龙头漏水", "下水道堵塞", "热水器不出热水"], "桌椅类": ["椅子腿松动", "课桌抽屉脱落"], "门窗类": ["门锁损坏", "窗户关不严"], "多媒体设备": ["投影仪无信号", "音响无声音", "一体机触屏失灵"], "宿舍设施": ["床板断裂", "衣柜门脱落", "晾衣架损坏"], "消防设施": ["应急灯不亮", "灭火器压力不足"], "其他": ["墙面渗水", "楼道指示牌脱落"] };
  for (let i = 0; i < 96; i++) {
    const cat = hr.pick(CATS); const d = hr.int(3, 150);
    HISTORY.push(enrich({ id: "BX" + fmtDate(daysAgo(d)).replace(/-/g, "") + String(hr.int(10, 99)), place: hr.pick(HPLACES), cat, desc: hr.pick(HDESC[cat]), reporter: maskName(genName(hr)), worker: "", status: "已完成", time: fmtDate(daysAgo(d, hr.int(8, 16), hr.int(0, 59)), true), overtime: hr.chance(0.05), score: null }, hr));
  }
  HISTORY.sort((a, b) => b.time.localeCompare(a.time));
  const ALL = () => DOMAIN.REPAIRS.concat(HISTORY);
  const scoped = () => PC.scopeFilter(ALL());

  const isOpen = o => ["待派单", "待接单", "维修中"].includes(o.status);
  const isOver = o => o.overtime || (isOpen(o) && hoursSince(o.time) > o.limit);
  function limitText(o) {
    if (!isOpen(o)) return o.overtime ? `<span class="sv-over">曾超时</span>` : `<span class="muted">按时完成</span>`;
    const left = o.limit - hoursSince(o.time);
    if (isOver(o)) return `<span class="sv-over">超时 ${Math.max(0.1, -left).toFixed(1)}h</span>`;
    return left < 1 ? `<span style="color:var(--accent)">剩 ${Math.round(left * 60)} 分钟</span>` : `<span class="muted">剩 ${left.toFixed(1)}h</span>`;
  }

  // ---------- 写操作 ----------
  function commit(o, action, text, tone) {
    o.logs.push({ time: nowStr(), text, tone });
    STORE.log(OP, action, `${o.id} ${o.place}`);
    STORE.emit("repair:update", { order: o });
  }
  function doDispatch(o, worker, note, auto) {
    const was = o.worker;
    o.worker = worker; o.status = "待接单"; o.dispatchAt = nowStr(); o.urge = 0;
    commit(o, was ? "改派报修工单" : "派发报修工单", `${OP} ${was ? `改派：${esc(was)} → ` : auto ? `按规则 ${o.ruleId} 自动派单给 ` : "手动派单给 "}${esc(worker)}（${esc(findStaff(worker) ? findStaff(worker).trade : o.trade)}），时限 ${o.limit} 小时${note ? "；备注：" + esc(note) : ""}`);
  }
  function doUrge(o) {
    o.urge = (o.urge || 0) + 1;
    commit(o, "催办报修工单", `${OP} 第 ${o.urge} 次催办，已向 ${esc(o.worker)} 推送小程序消息与短信`, "warn");
  }
  function doAccept(o) { o.status = "维修中"; o.acceptAt = nowStr(); commit(o, "确认接单", `${esc(o.worker)} 已接单（小程序端），预计 30 分钟到场`); }
  function doFinish(o, v) { o.status = "待评价"; o.doneAt = nowStr(); o.result = v.result; o.parts = v.parts; commit(o, "登记完工", `${esc(o.worker)} 登记完工：${esc(v.result)}${v.parts ? "；耗材：" + esc(v.parts) : ""}`, "ok"); }
  function doRate(o, v) { o.status = "已完成"; o.score = +v.score; o.comment = v.comment; o.rateAt = nowStr(); commit(o, "工单回访评价", `回访评价 ${o.score} 星${v.comment ? "：" + esc(v.comment) : ""}`, o.score <= 3 ? "warn" : "ok"); }

  function workerOptions(o) {
    return STAFF.filter(s => s.trade === o.trade).concat(STAFF.filter(s => s.trade !== o.trade))
      .map(s => ({ value: s.name, label: `${s.name} · ${s.trade}${s.leader ? "（班组长）" : ""} · ${s.status} · 在办 ${loadOf(s.name)}` }));
  }

  // ---------- 工单详情抽屉 ----------
  function openOrder(o, onDone) {
    const idx = FLOW.indexOf(o.status);
    const meta = [o.time, o.dispatchAt, o.acceptAt, o.doneAt, o.rateAt].map(t => t ? t.slice(5) : "");
    const flow = ["报修", "派单", "接单", "完工", "评价"].map((l, i) => ({ label: l, meta: meta[i], state: i < idx || (idx === 4 && i === 4) ? "done" : i === idx ? (isOver(o) && i > 0 ? "err" : "cur") : "" }));
    if (idx === 0) flow[0].state = "done", flow[1].state = isOver(o) ? "err" : "cur";
    const rule = RULES.find(r => r.id === o.ruleId) || matchRule(o.area, o.cat);
    const dispFields = [
      { key: "worker", label: "维修人员", type: "select", multiple: true, joinSep: "、", required: true, options: workerOptions(o), value: [o.worker || pickWorker(rule)], placeholder: "搜索工种或姓名，支持协同多选维修人员" },
      { key: "limit", label: "处理时限", type: "readonly", value: `${o.limit} 小时（规则 ${rule.id}）` },
      { key: "note", label: "派单备注", type: "textarea", full: true, placeholder: "例：需携带示教器备用电源板，联系实训中心设备管理员开门" }
    ];
    const done = () => { onDone && onDone(); };
    let footer;
    if (o.status === "待派单") footer = [{ text: "取消" }, { text: "按规则自动派单", onClick: () => { doDispatch(o, pickWorker(rule), "", true); toast(`已按规则 ${rule.id} 派给 ${o.worker}`, "ok"); done(); } }, { text: "确认派单", type: "primary", onClick: dd => { const v = readForm(dd.body, dispFields); if (!v) return false; doDispatch(o, v.worker, v.note); toast(`已派单给 ${v.worker}，小程序已推送接单提醒`, "ok"); done(); } }];
    else if (o.status === "待接单") footer = [{ text: "关闭" }, { text: "催办", onClick: () => { doUrge(o); toast("已催办", "warn"); done(); } }, { text: "改派", onClick: () => { reassign(o, done); return true; } }, { text: "确认接单", type: "primary", onClick: () => { doAccept(o); toast("已更新为维修中", "ok"); done(); } }];
    else if (o.status === "维修中") footer = [{ text: "关闭" }, { text: "催办", onClick: () => { doUrge(o); toast("已催办", "warn"); done(); } }, { text: "改派", onClick: () => { reassign(o, done); } }, { text: "登记完工", type: "primary", onClick: () => { finish(o, done); } }];
    else if (o.status === "待评价") footer = [{ text: "关闭" }, { text: "电话回访评价", type: "primary", onClick: () => { rate(o, done); } }];
    else footer = [{ text: "关闭" }];
    const sameLoc = ALL().filter(x => x.place === o.place && x !== o).slice(0, 6);
    drawer({
      title: `报修工单 · ${o.id}`, width: 760, footer,
      body: (el) => {
        el.innerHTML = `
          <div class="row wrap" style="gap:8px;margin-bottom:14px;">${tag(o.status, ST[o.status])}${tag(o.priority, o.priority === "紧急" ? "danger" : "")}${isOver(o) ? tag("已超时", "danger") : ""}${o.urge ? tag(`已催办 ${o.urge} 次`, "warn") : ""}<b style="font-size:15px;">${esc(o.place)} · ${esc(o.desc)}</b></div>
          ${steps(flow)}
          <div class="mt16">${desc([["报修位置", esc(o.place)], ["所属区域", esc(o.area)], ["设备类别", esc(o.cat)], ["责任工种", esc(o.trade)], ["报修人", `${esc(o.reporter)} <span class="muted">${o.phone}</span>`], ["报修渠道", esc(o.source)], ["报修时间", o.time], ["处理时限", `${o.limit} 小时 · ${limitText(o)}`], ["维修人员", o.worker ? esc(o.worker) + (findStaff(o.worker) ? ` <span class="muted">${findStaff(o.worker).phone}</span>` : "") : "—"], ["匹配规则", `${rule.id} · ${esc(rule.area)} / ${esc(rule.trade)}`], ["处理结果", esc(o.result || "")], ["报修人评价", o.score ? `${o.score} 星${o.comment ? " · " + esc(o.comment) : ""}` : "—"], ["故障描述", esc(o.desc), true]])}</div>
          <div class="mt12" data-tabs></div>
          ${o.status === "待派单" ? `<div class="card mt12"><div class="card-hd"><h3>派单</h3><div class="row"><span class="muted" style="font-size:12px;">规则推荐：${esc(pickWorker(rule))}</span></div></div><div class="card-bd">${form(dispFields)}</div></div>` : ""}`;
        tabs(el.querySelector("[data-tabs]"), [
          { key: "log", label: "流转记录", render: b => (b.innerHTML = `<div style="padding-top:12px;">${timeline(o.logs.slice().reverse())}</div>`) },
          { key: "photo", label: "现场照片", render: b => (b.innerHTML = `<div class="grid g3" style="padding-top:12px;">${["报修照片", o.doneAt ? "完工照片" : null].filter(Boolean).map(t => `<div style="height:110px;border:1px solid var(--line-2);border-radius:4px;background:var(--surface-2);display:flex;flex-direction:column;align-items:center;justify-content:center;color:var(--fg-3);font-size:12px;gap:4px;">${icon("image-line")}<span>${t}_${o.id.slice(-4)}.jpg</span></div>`).join("")}</div>`) },
          { key: "same", label: `同位置历史（${sameLoc.length}）`, render: b => (b.innerHTML = sameLoc.length ? `<table class="tbl mt8"><thead><tr><th>单号</th><th>类别</th><th>描述</th><th>时间</th><th>状态</th></tr></thead><tbody>${sameLoc.map(x => `<tr><td class="num">${x.id}</td><td>${esc(x.cat)}</td><td>${esc(x.desc)}</td><td class="num">${x.time.slice(5)}</td><td>${tag(x.status, ST[x.status])}</td></tr>`).join("")}</tbody></table>` : UI.empty("该位置暂无其它工单")) }
        ]);
      }
    });
  }
  function reassign(o, done) {
    const f = [{ key: "worker", label: "改派给", type: "select", required: true, options: workerOptions(o).filter(x => x.value !== o.worker) }, { key: "reason", label: "改派原因", type: "select", options: ["原维修人员不在岗", "超时未接单", "需更换工种", "报修人要求"] }, { key: "note", label: "备注", type: "textarea", full: true }];
    modal({ title: `改派工单 · ${o.id}`, width: 720, body: form(f, { worker: "" }), footer: [{ text: "取消" }, { text: "确认改派", type: "primary", onClick: m => { const v = readForm(m.body, f); if (!v) return false; doDispatch(o, v.worker, `${v.reason}${v.note ? "，" + v.note : ""}`); toast(`已改派给 ${v.worker}`, "ok"); done(); } }] });
  }
  function finish(o, done) {
    const f = [{ key: "result", label: "处理结果", type: "textarea", required: true, full: true, placeholder: "例：更换示教器电源板，开机自检正常，已交实训中心验收" }, { key: "parts", label: "使用耗材", type: "input", placeholder: "例：电源板 ×1" }, { key: "photo", label: "完工照片", type: "upload", placeholder: "jpg/png" }];
    modal({ title: `登记完工 · ${o.id}`, width: 720, body: form(f), footer: [{ text: "取消" }, { text: "提交完工", type: "primary", onClick: m => { const v = readForm(m.body, f); if (!v) return false; doFinish(o, v); toast("已登记完工，已推送报修人评价", "ok"); done(); } }] });
  }
  function rate(o, done) {
    const f = [{ key: "score", label: "满意度评分", type: "radio", required: true, options: ["5", "4", "3", "2", "1"], value: "5" }, { key: "way", label: "回访方式", type: "select", options: ["电话回访", "现场回访"] }, { key: "comment", label: "评价内容", type: "textarea", full: true }];
    modal({ title: `回访评价 · ${o.id}`, width: 720, body: form(f), footer: [{ text: "取消" }, { text: "提交评价", type: "primary", onClick: m => { const v = readForm(m.body, f); if (!v) return false; doRate(o, v); toast("工单已完成归档", "ok"); done(); } }] });
  }
  function newOrder(onDone) {
    const places = ["尚技楼 G303", "尚技楼 G103", "实训中心 E204", "实训中心 E101", "实训楼 T301", "崇德楼 305", "明德楼 A402", "图书馆 2F", "行政楼 201", "学生宿舍 5栋 402", "学生宿舍 3栋 208", "二楼食堂"];
    const f = [
      { key: "place", label: "报修位置", type: "select", required: true, options: places, placeholder: "请选择楼栋 / 房间" },
      { key: "cat", label: "设备类别", type: "select", required: true, options: CATS, placeholder: "请选择" },
      { key: "reporter", label: "报修人", type: "input", required: true, value: OP },
      { key: "phone", label: "联系电话", type: "input", value: "138****0091" },
      { key: "desc", label: "故障描述", type: "textarea", required: true, full: true, placeholder: "例：投影仪开机后无信号，已更换 HDMI 线仍无法显示" },
      { key: "photo", label: "现场照片", type: "upload", full: true, placeholder: "最多 3 张" },
      { key: "auto", label: "派单方式", type: "radio", options: ["提交后按规则自动派单", "暂不派单"], value: "提交后按规则自动派单", full: true }
    ];
    drawer({
      title: "新增报修", width: 560, body: el => {
        el.innerHTML = form(f) + `<div class="mt12 muted" data-hint style="font-size:12px;"></div>`;
        const hint = () => { const p = el.querySelector("[name=place]").value, c = el.querySelector("[name=cat]").value; if (!p || !c) return; const r = matchRule(placeMeta(p).area, c); el.querySelector("[data-hint]").innerHTML = `${icon("information-line")} 将匹配派单规则 ${r.id}：${esc(placeMeta(p).area)} / ${esc(c)} → ${esc(r.trade)}（${esc(r.mode)}），处理时限 ${r.limit} 小时`; };
        el.addEventListener("change", hint);
      },
      footer: [{ text: "取消" }, { text: "提交报修", type: "primary", onClick: d => {
        const v = readForm(d.body, f); if (!v) return false;
        const o = enrich({ id: "BX" + fmtDate(TODAY).replace(/-/g, "") + String(50 + (tick % 50)), place: v.place, cat: v.cat, desc: v.desc, reporter: v.reporter, phone: v.phone, source: "电话代报", worker: "", status: "待派单", time: nowStr(), overtime: false, score: null }, makeRng(tick + 7));
        DOMAIN.REPAIRS.unshift(o);
        STORE.log(OP, "新增报修工单", `${o.id} ${o.place}`);
        if (v.auto.startsWith("提交后")) doDispatch(o, pickWorker(matchRule(o.area, o.cat)), "", true); else STORE.emit("repair:update", { order: o });
        toast(`已提交报修 ${o.id}${o.worker ? "，已派给 " + o.worker : ""}`, "ok"); onDone && onDone();
      } }]
    });
  }

  // ---------- 报修工单 ----------
  PC.page("svc/repair", {
    render(el, ctx) {
      el.innerHTML = `
        ${PC.header({ title: "报修工单", desc: `11 类设备报修，按区域与设备类别自动派单，超时自动升级。当前视角：${ctx.scope.label}`, actions: `<button class="btn" data-rule>${icon("git-branch-line")}派单规则</button><button class="btn" data-exp>${icon("download-2-line")}导出</button><button class="btn primary" data-new>${icon("add-line")}新增报修</button>` })}
        <div data-kpi></div>
        <div class="card" data-tbl></div>`;
      const renderKpi = () => {
        const A = scoped(), cur = PC.scopeFilter(DOMAIN.REPAIRS);
        const rated = A.filter(o => o.score);
        el.querySelector("[data-kpi]").innerHTML = kpis([
          { label: "历史工单总量", value: fmt(PC.scopeNum(SCHOOL.legacy.repairOrders + DOMAIN.REPAIRS.length)), unit: "单", icon: "history-line", foot: `含历史迁移 ${fmt(SCHOOL.legacy.repairOrders)} 单（原易行平台）` },
          { label: "待派单", value: cur.filter(o => o.status === "待派单").length, unit: "单", icon: "send-plane-line", tone: cur.some(o => o.status === "待派单") ? "warn" : "" },
          { label: "待接单 / 维修中", value: `${cur.filter(o => o.status === "待接单").length} / ${cur.filter(o => o.status === "维修中").length}`, icon: "tools-line" },
          { label: "超时工单", value: cur.filter(o => isOpen(o) && isOver(o)).length, unit: "单", icon: "alarm-warning-line", tone: cur.some(o => isOpen(o) && isOver(o)) ? "danger" : "", foot: "超时限自动标红并升级" },
          { label: "满意度", value: rated.length ? (rated.reduce((s, o) => s + o.score, 0) / rated.length).toFixed(2) : "—", unit: "/ 5", icon: "thumb-up-line", foot: `近 150 日评价 ${rated.length} 条` },
          { label: "在岗维修人员", value: STAFF.filter(s => s.status === "在岗").length, unit: `/ ${STAFF.length} 人`, icon: "user-settings-line", foot: "7 个工种" }
        ], 6);
      };
      renderKpi();
      const reload = () => { t.reload(); renderKpi(); };
      const t = table(el.querySelector("[data-tbl]"), {
        rowKey: "id", selectable: true, pageSize: 10, dataFn: scoped, toolbar: "",
        toolbarLeft: `<span class="muted" style="font-size:12px;">列表含近期工单与近 150 日历史工单；历史迁移数据可在“方案说明 · 数据迁移”中查询</span>`,
        filters: [
          { key: "q", placeholder: "单号 / 位置 / 描述 / 报修人", width: 200, match: (r, v) => (r.id + r.place + r.desc + r.reporter + (r.worker || "")).includes(v) },
          { key: "status", label: "状态", type: "select", options: FLOW, width: 100 },
          { key: "cat", label: "类别", type: "select", options: CATS, width: 150 },
          { key: "area", label: "区域", type: "select", options: AREAS, width: 100 },
          { key: "over", label: "时效", type: "select", options: [{ value: "1", label: "仅超时" }], placeholder: "全部", width: 90, match: r => isOver(r) }
        ],
        batchActions: [
          { text: "批量自动派单", icon: "send-plane-line", onClick: (rows, api) => { const td = rows.filter(r => r.status === "待派单"); td.forEach(o => doDispatch(o, pickWorker(matchRule(o.area, o.cat)), "", true)); STORE.log(OP, "批量自动派单", `${td.length} 单`); toast(td.length ? `已按规则派发 ${td.length} 单` : "所选工单中没有待派单工单", td.length ? "ok" : "warn"); api.clearSelection(); renderKpi(); } },
          { text: "批量催办", icon: "notification-3-line", onClick: (rows, api) => { const td = rows.filter(r => ["待接单", "维修中"].includes(r.status)); td.forEach(doUrge); toast(td.length ? `已催办 ${td.length} 单` : "所选工单中没有可催办工单", td.length ? "warn" : "info"); api.clearSelection(); renderKpi(); } }
        ],
        columns: [
          { title: "工单号", width: 130, render: r => `<span class="sv-id ${isOver(r) && isOpen(r) ? "over" : ""}">${r.id}</span>` },
          { title: "报修位置", render: r => esc(r.place) },
          { title: "设备类别", render: r => `<span class="muted">${esc(r.cat)}</span>` },
          { title: "故障描述", render: r => `<div class="ellipsis" style="max-width:220px;" title="${esc(r.desc)}">${r.priority === "紧急" && isOpen(r) ? tag("紧急", "danger") + " " : ""}${esc(r.desc)}</div>` },
          { title: "报修人", render: r => esc(r.reporter) },
          { title: "维修人员", render: r => r.worker ? `${esc(r.worker)} <span class="muted">${esc(r.trade)}</span>` : `<span class="muted">—</span>` },
          { title: "报修时间", render: r => `<span class="num">${r.time.slice(5)}</span>` },
          { title: "时效", render: limitText },
          { title: "状态", width: 76, render: r => tag(r.status, ST[r.status]) },
          { title: "操作", cls: "c-ops", render: r => ops(r.status === "待派单" ? [{ op: "view", text: "派单" }] : ["待接单", "维修中"].includes(r.status) ? [{ op: "urge", text: "催办" }, { op: "re", text: "改派" }, { op: "view", text: "详情" }] : [{ op: "view", text: r.status === "待评价" ? "回访" : "详情" }]) }
        ],
        onRowClick: r => openOrder(r, reload),
        onOp: (op, r) => { if (op === "urge") { doUrge(r); toast(`已催办 ${r.worker}`, "warn"); reload(); } else if (op === "re") reassign(r, reload); else openOrder(r, reload); }
      });
      if (ctx.params.id) { const o = ALL().find(x => x.id === ctx.params.id); if (o) openOrder(o, reload); }
      UI.on(el, "click", "[data-new]", () => newOrder(reload));
      UI.on(el, "click", "[data-rule]", () => PC.go("svc/rule"));
      UI.on(el, "click", "[data-exp]", () => { STORE.log(OP, "导出报修工单", "报修工单台账", "成功", "报修人电话已脱敏"); toast("已导出《报修工单台账.xlsx》（电话已脱敏）", "ok"); });
    }
  });

  // ---------- 派单规则 ----------
  PC.page("svc/rule", {
    render(el) {
      el.innerHTML = `
        ${PC.header({ title: "派单规则", desc: "按“区域 × 设备类别”匹配责任工种与派单方式；先匹配指定区域规则，再匹配全部区域规则", actions: `<button class="btn" data-sim>${icon("route-line")}派单模拟</button><button class="btn primary" data-add>${icon("add-line")}新增规则</button>` })}
        ${kpis([
          { label: "启用规则", value: RULES.filter(r => r.enabled).length, unit: `/ ${RULES.length} 条`, icon: "git-branch-line" },
          { label: "覆盖组合", value: `${AREAS.length * CATS.length}`, unit: "个", icon: "grid-line", foot: "5 个区域 × 11 类设备" },
          { label: "本月自动派单率", value: "93.7", unit: "%", icon: "send-plane-line", foot: "其余为人工改派" },
          { label: "超时升级", value: ESC.filter(e => e.enabled).length, unit: "级", icon: "alarm-warning-line", foot: "逐级通知直至分管校领导" }
        ], 4)}
        <div class="card"><div class="card-hd"><h3>规则矩阵</h3><div class="row"><span class="muted" style="font-size:12px;">浅色底为区域专属规则；点击单元格可编辑对应规则</span></div></div><div class="card-bd" data-matrix style="overflow:auto;"></div></div>
        <div class="card" data-tbl></div>
        <div class="card"><div class="card-hd"><h3>超时升级规则</h3><div class="row"><button class="btn sm" data-esc-save>${icon("check-line")}保存升级规则</button></div></div><div class="card-bd" data-esc></div></div>`;
      const renderMatrix = () => {
        el.querySelector("[data-matrix]").innerHTML = `<table class="sv-matrix"><thead><tr><th style="width:90px;">区域 \\ 类别</th>${CATS.map(c => `<th>${esc(c)}</th>`).join("")}</tr></thead><tbody>${AREAS.map(a => `<tr><td class="hd">${a}</td>${CATS.map(c => { const r = matchRule(a, c); return `<td class="${r.area === a ? "spec" : ""}" data-rid="${r.id}" style="cursor:pointer;" title="${r.id}"><span class="tr">${esc(r.trade)}</span><span class="lm">${r.limit}h · ${r.mode === "指定人员" ? esc(r.assignee) : r.mode}</span></td>`; }).join("")}</tr>`).join("")}</tbody></table>`;
      };
      const renderEsc = () => {
        el.querySelector("[data-esc]").innerHTML = ESC.map((e, i) => `<div class="sv-esc"><span class="lv">${tag("L" + e.lv, e.lv >= 3 ? "danger" : e.lv === 2 ? "warn" : "brand")}</span><span class="cd">${e.cond.includes("{n}") ? e.cond.replace("{n}", `<input class="input" data-esc-n="${i}" type="number" value="${e.min}" style="width:70px;height:28px;margin:0 4px;">`) : esc(e.cond)}</span><span class="ac">${esc(e.action)}</span><button class="switch ${e.enabled ? "on" : ""}" data-esc-sw="${i}" title="启用"></button></div>`).join("");
      };
      renderMatrix(); renderEsc();
      const refresh = () => { t.reload(); renderMatrix(); };
      const t = table(el.querySelector("[data-tbl]"), {
        rowKey: "id", pageSize: 10, data: RULES, toolbar: "", toolbarLeft: `<b>规则列表</b>`,
        filters: [
          { key: "area", label: "区域", type: "select", options: ["全部区域"].concat(AREAS), width: 110 },
          { key: "trade", label: "工种", type: "select", options: TRADES, width: 110 },
          { key: "cat", label: "类别", type: "select", options: CATS, width: 150, match: (r, v) => r.cats.includes(v) }
        ],
        columns: [
          { title: "编号", width: 70, render: r => `<span class="num">${r.id}</span>` },
          { title: "区域", render: r => r.area === "全部区域" ? `<span class="muted">全部区域</span>` : tag(r.area, "brand") },
          { title: "设备类别", render: r => esc(r.cats.join("、")) },
          { title: "责任工种", render: r => esc(r.trade) },
          { title: "派单方式", render: r => r.mode === "指定人员" ? `指定 · ${esc(r.assignee)}` : esc(r.mode) },
          { title: "时限", align: "right", render: r => `<span class="num">${r.limit}</span> 小时` },
          { title: "优先级", render: r => tag(r.priority, r.priority === "紧急" ? "danger" : "") },
          { title: "启用", render: r => `<button class="switch ${r.enabled ? "on" : ""}" data-op="toggle"></button>` },
          { title: "操作", cls: "c-ops", render: () => ops([{ op: "edit", text: "编辑" }, { op: "del", text: "删除", danger: true }]) }
        ],
        onRowClick: r => editRule(r, refresh),
        onOp: (op, r) => {
          if (op === "toggle") { r.enabled = !r.enabled; STORE.log(OP, r.enabled ? "启用派单规则" : "停用派单规则", r.id); toast(`${r.id} 已${r.enabled ? "启用" : "停用"}`, "ok"); refresh(); }
          else if (op === "edit") editRule(r, refresh);
          else if (op === "del") UI.confirm(`确定删除规则 ${r.id}？删除后相应组合将由兜底规则匹配。`, () => { RULES.splice(RULES.indexOf(r), 1); STORE.log(OP, "删除派单规则", r.id); toast("规则已删除", "ok"); refresh(); }, { danger: true, okText: "删除" });
        }
      });
      UI.on(el, "click", "[data-rid]", (e, td) => editRule(RULES.find(r => r.id === td.dataset.rid), refresh));
      UI.on(el, "click", "[data-add]", () => editRule(null, refresh));
      UI.on(el, "click", "[data-esc-sw]", (e, b) => { const x = ESC[+b.dataset.escSw]; x.enabled = !x.enabled; b.classList.toggle("on", x.enabled); STORE.log(OP, x.enabled ? "启用超时升级" : "停用超时升级", "L" + x.lv); });
      UI.on(el, "click", "[data-esc-save]", () => { el.querySelectorAll("[data-esc-n]").forEach(i => (ESC[+i.dataset.escN].min = +i.value || ESC[+i.dataset.escN].min)); STORE.log(OP, "保存超时升级规则", ESC.map(e => `L${e.lv}:${e.min}`).join(" ")); toast("超时升级规则已保存，即时生效", "ok"); renderEsc(); });
      UI.on(el, "click", "[data-sim]", () => {
        const f = [{ key: "area", label: "区域", type: "select", options: AREAS, value: "实训区" }, { key: "cat", label: "设备类别", type: "select", options: CATS, value: "实训中心设备维护" }];
        modal({ title: "派单模拟", width: 720, body: b => { b.innerHTML = form(f) + `<div class="mt16" data-res></div>`; const run = () => { const v = readForm(b, f); const r = matchRule(v.area, v.cat); b.querySelector("[data-res]").innerHTML = desc([["命中规则", `${r.id}${r.area === "全部区域" ? "（通用规则）" : "（区域专属）"}`], ["责任工种", esc(r.trade)], ["派单方式", esc(r.mode)], ["预计派给", esc(pickWorker(r)) + ` <span class="muted">在办 ${loadOf(pickWorker(r))} 单</span>`], ["处理时限", r.limit + " 小时"], ["优先级", tag(r.priority, r.priority === "紧急" ? "danger" : "")]]); }; b.addEventListener("change", run); run(); }, footer: [{ text: "关闭" }] });
      });
    }
  });
  function editRule(r, done) {
    const isNew = !r;
    const f = [
      { key: "area", label: "适用区域", type: "select", required: true, options: ["全部区域"].concat(AREAS) },
      { key: "trade", label: "责任工种", type: "select", required: true, options: TRADES },
      { key: "cats", label: "设备类别", type: "readonly", full: true, value: `<div class="row wrap" style="gap:4px 14px;" data-cats>${CATS.map(c => `<label class="chk"><input type="checkbox" value="${esc(c)}" ${r && r.cats.includes(c) ? "checked" : ""}>${esc(c)}</label>`).join("")}</div>` },
      { key: "mode", label: "派单方式", type: "select", options: ["最少负载", "轮派", "指定人员"] },
      { key: "assignee", label: "指定人员", type: "select", options: [""].concat(STAFF.map(s => s.name)), hint: "派单方式为“指定人员”时生效" },
      { key: "limit", label: "处理时限（小时）", type: "number", required: true },
      { key: "priority", label: "优先级", type: "radio", options: ["普通", "紧急"] },
      { key: "note", label: "说明", type: "textarea", full: true }
    ];
    const vals = r ? { ...r } : { area: "全部区域", trade: "综合维修", mode: "最少负载", limit: 24, priority: "普通" };
    drawer({
      title: isNew ? "新增派单规则" : `编辑派单规则 · ${r.id}`, width: 760, body: form(f, vals),
      footer: [{ text: "取消" }, { text: "保存", type: "primary", onClick: d => {
        const v = readForm(d.body, f); if (!v) return false;
        const cats = Array.from(d.body.querySelectorAll("[data-cats] input:checked")).map(i => i.value);
        if (!cats.length) { toast("请至少选择一个设备类别", "warn"); return false; }
        const obj = { area: v.area, trade: v.trade, cats, mode: v.mode, assignee: v.mode === "指定人员" ? v.assignee : "", limit: +v.limit, priority: v.priority || "普通", note: v.note };
        if (isNew) { const id = "PD" + String(RULES.length + 1).padStart(2, "0"); RULES.splice(RULES.length - 1, 0, { id, enabled: true, ...obj }); STORE.log(OP, "新增派单规则", `${id} ${v.area}/${v.trade}`); }
        else { Object.assign(r, obj); STORE.log(OP, "修改派单规则", `${r.id} ${v.area}/${v.trade}`); }
        toast("规则已保存，新工单即时按新规则派单", "ok"); done();
      } }]
    });
  }

  // ---------- 维修人员 ----------
  const monthOrders = s => s.base + ALL().filter(o => o.worker === s.name && o.time >= "2026-12-01").length;
  PC.page("svc/staff", {
    render(el) {
      el.innerHTML = `
        ${PC.header({ title: "维修人员", desc: "校内维修班组与驻校物业人员统一管理，在岗状态同步小程序接单端", actions: `<button class="btn" data-exp>${icon("download-2-line")}导出</button><button class="btn primary" data-add>${icon("user-add-line")}新增人员</button>` })}
        <div data-kpi></div>
        <div class="grid" style="grid-template-columns:minmax(0,1fr) 360px;align-items:start;"><div class="card" data-tbl></div><div data-side></div></div>`;
      const renderTop = () => {
        el.querySelector("[data-kpi]").innerHTML = kpis([
          { label: "维修人员", value: STAFF.length, unit: "人", icon: "team-line", foot: "7 个工种" },
          { label: "当前在岗", value: STAFF.filter(s => s.status === "在岗").length, unit: "人", icon: "user-follow-line" },
          { label: "本月工单", value: fmt(STAFF.reduce((s, x) => s + monthOrders(x), 0)), unit: "单", icon: "tools-line" },
          { label: "平均满意度", value: (STAFF.reduce((s, x) => s + x.sat, 0) / STAFF.length).toFixed(2), unit: "/ 5", icon: "thumb-up-line" }
        ], 4);
        el.querySelector("[data-side]").innerHTML = card("工种在岗分布", chart.hbar({ items: TRADES.map(tr => ({ label: tr, value: staffOf(tr).filter(s => s.status === "在岗").length, display: `${staffOf(tr).filter(s => s.status === "在岗").length} / ${staffOf(tr).length}` })), max: 6 })) + `<div class="mt12">${card("本月工单量 Top 5", chart.hbar({ items: STAFF.slice().sort((a, b) => monthOrders(b) - monthOrders(a)).slice(0, 5).map(s => ({ label: `${s.name} · ${s.trade}`, value: monthOrders(s) })), unit: " 单" }))}</div>`;
      };
      renderTop();
      const t = table(el.querySelector("[data-tbl]"), {
        rowKey: "id", pageSize: 10, data: STAFF, selectable: true,
        filters: [
          { key: "q", placeholder: "姓名 / 工号", width: 140, match: (r, v) => (r.name + r.id).includes(v) },
          { key: "trade", label: "工种", type: "select", options: TRADES, width: 110 },
          { key: "status", label: "状态", type: "select", options: ["在岗", "外出采购", "休息", "请假"], width: 100 }
        ],
        batchActions: [{ text: "设为在岗", icon: "user-follow-line", onClick: (rows, api) => { rows.forEach(s => (s.status = "在岗")); STORE.log(OP, "批量设置在岗", rows.map(s => s.id).join(",")); toast(`已将 ${rows.length} 人设为在岗`, "ok"); api.clearSelection(); renderTop(); } }],
        columns: [
          { title: "工号", width: 70, render: r => `<span class="num">${r.id}</span>` },
          { title: "姓名", render: r => `${esc(r.name)}${r.leader ? " " + tag("班组长", "brand") : ""}` },
          { title: "工种", render: r => esc(r.trade) },
          { title: "所属单位", render: r => `<span class="muted">${esc(r.unit)}</span>` },
          { title: "在岗状态", render: r => tag(r.status, r.status === "在岗" ? "ok" : r.status === "请假" ? "warn" : "") },
          { title: "在办", align: "right", render: r => `<span class="num">${loadOf(r.name)}</span>` },
          { title: "本月工单", align: "right", render: r => `<span class="num">${monthOrders(r)}</span>` },
          { title: "满意度", align: "right", render: r => `<span class="num" style="${r.sat < 4.7 ? "color:var(--accent)" : ""}">${r.sat.toFixed(2)}</span>` },
          { title: "操作", cls: "c-ops", render: r => ops([{ op: "st", text: r.status === "在岗" ? "设为休息" : "设为在岗" }, { op: "view", text: "详情" }]) }
        ],
        onRowClick: r => openStaff(r, () => { t.reload(); renderTop(); }),
        onOp: (op, r) => { if (op === "st") { r.status = r.status === "在岗" ? "休息" : "在岗"; STORE.log(OP, "调整维修人员状态", `${r.id} ${r.name} → ${r.status}`); toast(`${r.name} 已${r.status === "在岗" ? "设为在岗，可接单" : "设为休息，暂停派单"}`, "ok"); t.reload(); renderTop(); } else openStaff(r, () => { t.reload(); renderTop(); }); }
      });
      UI.on(el, "click", "[data-exp]", () => { STORE.log(OP, "导出维修人员", "维修人员名单", "成功", "手机号已脱敏"); toast("已导出《维修人员名单.xlsx》", "ok"); });
      UI.on(el, "click", "[data-add]", () => {
        const f = [{ key: "name", label: "姓名", type: "input", required: true }, { key: "trade", label: "工种", type: "select", required: true, options: TRADES }, { key: "phone", label: "手机号", type: "input", required: true }, { key: "unit", label: "所属单位", type: "select", options: ["总务科", "河源市鸿顺物业服务有限公司（驻校）"] }, { key: "cert", label: "持证情况", type: "input", placeholder: "例：低压电工作业证" }, { key: "joined", label: "入职时间", type: "date" }];
        drawer({ title: "新增维修人员", width: 560, body: form(f), footer: [{ text: "取消" }, { text: "保存", type: "primary", onClick: d => { const v = readForm(d.body, f); if (!v) return false; const s = { id: "WX" + String(STAFF.length + 1).padStart(3, "0"), name: maskName(v.name), trade: v.trade, leader: false, phone: v.phone.replace(/^(\d{3})\d{4}/, "$1****"), unit: v.unit, status: "在岗", joined: (v.joined || "2026-12").slice(0, 7), cert: v.cert || "—", base: 0, sat: 5, avgH: 0 }; STAFF.push(s); STORE.log(OP, "新增维修人员", `${s.id} ${s.name} ${s.trade}`); toast(`已新增 ${s.name}，已同步开通小程序接单权限`, "ok"); t.reload(); renderTop(); } }] });
      });
    }
  });
  function openStaff(s, done) {
    const mine = ALL().filter(o => o.worker === s.name);
    drawer({
      title: `维修人员 · ${s.name}`, width: 760,
      footer: [{ text: "关闭" }, { text: s.status === "在岗" ? "设为休息" : "设为在岗", type: "primary", onClick: () => { s.status = s.status === "在岗" ? "休息" : "在岗"; STORE.log(OP, "调整维修人员状态", `${s.id} ${s.name} → ${s.status}`); toast("状态已更新", "ok"); done(); } }],
      body: el => {
        el.innerHTML = `${desc([["工号", s.id], ["姓名", esc(s.name) + (s.leader ? " " + tag("班组长", "brand") : "")], ["工种", esc(s.trade)], ["所属单位", esc(s.unit)], ["手机号", s.phone], ["在岗状态", tag(s.status, s.status === "在岗" ? "ok" : "")], ["持证情况", esc(s.cert)], ["入职时间", s.joined], ["本月工单", monthOrders(s) + " 单"], ["平均完工时长", s.avgH + " 小时"], ["满意度", s.sat.toFixed(2) + " / 5"], ["在办工单", loadOf(s.name) + " 单"]])}<div class="mt12" data-t></div>`;
        tabs(el.querySelector("[data-t]"), [
          { key: "o", label: `经办工单（${mine.length}）`, render: b => (b.innerHTML = mine.length ? `<table class="tbl mt8"><thead><tr><th>单号</th><th>位置</th><th>描述</th><th>时间</th><th>状态</th><th>评分</th></tr></thead><tbody>${mine.slice(0, 10).map(x => `<tr><td class="num">${x.id}</td><td>${esc(x.place)}</td><td>${esc(x.desc)}</td><td class="num">${x.time.slice(5)}</td><td>${tag(x.status, ST[x.status])}</td><td class="num">${x.score || "—"}</td></tr>`).join("")}</tbody></table>` : UI.empty("暂无经办工单")) },
          { key: "c", label: "月度趋势", render: b => { const r = makeRng(s.id.charCodeAt(4) * 31); const d = [7, 8, 9, 10, 11, 12].map(() => r.int(40, 110)); b.innerHTML = `<div class="mt8">${chart.bar({ labels: ["7月", "8月", "9月", "10月", "11月", "12月"], series: [{ name: "工单量", data: d.map((v, i) => i === 5 ? monthOrders(s) : v) }], height: 180 })}</div>`; } },
          { key: "l", label: "操作日志", render: b => (b.innerHTML = `<div class="mt8">${timeline(STORE.audit.filter(a => a.target.includes(s.id) || a.target.includes(s.name)).slice(0, 8).map(a => ({ time: a.time, text: `${esc(a.actor)} ${esc(a.action)}：${esc(a.target)}` })).concat([{ time: s.joined + "-01", text: "建档：同步自 OA 组织架构" }]))}</div>`) }
        ]);
      }
    });
  }

  // ---------- 满意度统计 ----------
  PC.page("svc/satisfaction", {
    render(el, ctx) {
      const A = scoped(); const rated = A.filter(o => o.score);
      const avg = list => list.length ? +(list.reduce((s, o) => s + o.score, 0) / list.length).toFixed(2) : 0;
      const good = rated.filter(o => o.score >= 4).length;
      const bad = rated.filter(o => o.score <= 3);
      const months = ["07", "08", "09", "10", "11", "12"];
      const mAvg = months.map((m, i) => { const l = rated.filter(o => o.time.slice(5, 7) === m); return l.length ? avg(l) : +(4.72 + i * 0.02).toFixed(2); });
      const byCat = CATS.map(c => ({ c, l: rated.filter(o => o.cat === c) })).filter(x => x.l.length);
      el.innerHTML = `
        ${PC.header({ title: "满意度统计", desc: `完工后报修人在小程序评价；3 星及以下自动生成回访任务。当前视角：${ctx.scope.label}`, actions: `<button class="btn" data-exp>${icon("download-2-line")}导出报表</button>` })}
        ${kpis([
          { label: "综合满意度", value: avg(rated).toFixed(2), unit: "/ 5", icon: "thumb-up-line" },
          { label: "满意率（4 星及以上）", value: DATA.pct(good, rated.length), unit: "%", icon: "checkbox-circle-line" },
          { label: "评价工单", value: rated.length, unit: "单", icon: "chat-smile-2-line", foot: `参评率 ${DATA.pct(rated.length, A.filter(o => ["待评价", "已完成"].includes(o.status)).length)}%` },
          { label: "待回访差评", value: bad.filter(o => !o.revisit).length, unit: "单", icon: "customer-service-2-line", tone: bad.some(o => !o.revisit) ? "warn" : "" }
        ], 4)}
        <div class="grid g2">
          ${card("月度满意度趋势", chart.line({ labels: months.map(m => +m + "月"), series: [{ name: "满意度", data: mAvg, min: 4 }], height: 200 }))}
          ${card("评分分布", `<div class="row" style="gap:24px;justify-content:center;">${chart.donut({ items: [5, 4, 3, 2, 1].map((s, i) => ({ label: s + " 星", value: rated.filter(o => o.score === s).length, color: ["#1B4B8A", "#4A73AA", "#C98A06", "#E8710A", "#C23B30"][i] })), center: [avg(rated).toFixed(2), "平均分"] })}${chart.legend([5, 4, 3, 2, 1].map((s, i) => ({ label: s + " 星", value: rated.filter(o => o.score === s).length, color: ["#1B4B8A", "#4A73AA", "#C98A06", "#E8710A", "#C23B30"][i] })))}</div>`)}
          ${card("各设备类别满意度", chart.hbar({ items: byCat.map(x => ({ label: x.c, value: avg(x.l), display: avg(x.l).toFixed(2) })).sort((a, b) => b.value - a.value), max: 5 }))}
          ${card("各工种满意度与工单量", `${chart.bar({ labels: TRADES, series: [{ name: "评价工单", data: TRADES.map(tr => rated.filter(o => o.trade === tr).length) }, { name: "差评", data: TRADES.map(tr => bad.filter(o => o.trade === tr).length), color: "#E8710A" }], height: 220 })}${chart.legend([{ label: "评价工单" }, { label: "差评（3 星及以下）", color: "#E8710A" }])}`)}
        </div>
        <div class="card" data-tbl></div>`;
      const t = table(el.querySelector("[data-tbl]"), {
        rowKey: "id", pageSize: 10, dataFn: () => scoped().filter(o => o.score && o.score <= 3), toolbar: "", toolbarLeft: `<b>差评回访</b>`,
        filters: [{ key: "cat", label: "类别", type: "select", options: CATS, width: 150 }, { key: "rv", label: "回访", type: "select", options: [{ value: "0", label: "待回访" }, { value: "1", label: "已回访" }], width: 100, match: (r, v) => (v === "1") === !!r.revisit }],
        columns: [
          { title: "工单号", render: r => `<span class="num">${r.id}</span>` },
          { title: "位置", render: r => esc(r.place) },
          { title: "类别", render: r => esc(r.cat) },
          { title: "维修人员", render: r => esc(r.worker) },
          { title: "评分", render: r => tag(r.score + " 星", r.score <= 2 ? "danger" : "warn") },
          { title: "评价内容", render: r => esc(r.comment || "—") },
          { title: "回访", render: r => r.revisit ? tag("已回访", "ok") : tag("待回访", "accent") },
          { title: "操作", cls: "c-ops", render: r => ops([r.revisit ? null : { op: "rv", text: "登记回访" }, { op: "view", text: "工单" }]) }
        ],
        onRowClick: r => openOrder(r, () => t.reload()),
        onOp: (op, r) => {
          if (op === "view") return openOrder(r, () => t.reload());
          const f = [{ key: "res", label: "回访结果", type: "textarea", required: true, full: true, placeholder: "例：已电话致歉，问题已彻底解决，报修人表示认可" }, { key: "fix", label: "整改措施", type: "select", options: ["无需整改", "约谈维修人员", "纳入月度考核", "优化派单规则"] }];
          modal({ title: `登记回访 · ${r.id}`, width: 720, body: form(f), footer: [{ text: "取消" }, { text: "保存", type: "primary", onClick: m => { const v = readForm(m.body, f); if (!v) return false; r.revisit = v.res; r.logs.push({ time: nowStr(), text: `差评回访：${esc(v.res)}（${v.fix}）`, tone: "ok" }); STORE.log(OP, "差评回访", r.id); STORE.emit("repair:update", { order: r }); toast("回访已登记", "ok"); ctx.refresh(); } }] });
        }
      });
      UI.on(el, "click", "[data-exp]", () => { STORE.log(OP, "导出满意度报表", "后勤满意度"); toast("已导出《后勤报修满意度报表.xlsx》", "ok"); });
    }
  });

  // 供统计分析等模块读取
  window.SVC = { STAFF, RULES, HISTORY, ALL, isOver, isOpen, TRADES, AREAS };
})();
