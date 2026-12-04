/* =========================================================
   PC · 宿舍管理：楼栋房间（房态图）/ 床位调整 / 查寝评分 / 归寝考勤 / 优秀宿舍
   口径：6 栋 648 间（每栋 6 层 × 18 间），住校生 DATA.SCHOOL.boarders
   ========================================================= */
(function () {
  "use strict";
  const { icon, esc, tag, kpis, card, table, ops, drawer, modal, desc, timeline, steps, form, readForm, toast, chart, confirm } = UI;
  const { SCHOOL, PERSONS, CLASSES, STUDENTS, makeRng, genName, maskName, fmt, pad, fmtDate, daysAgo } = DATA;
  const ME = PERSONS.officer.name;
  const nowStr = () => { const d = new Date(); return `${fmtDate(DATA.TODAY)} ${pad(d.getHours())}:${pad(d.getMinutes())}`; };
  const dt = (n, h, m) => fmtDate(daysAgo(n, h, m), true);
  const exp = (name) => { STORE.log(ME, "导出", name, "成功", "学生姓名已脱敏"); toast(`已导出《${name}.xlsx》（姓名已脱敏）`, "ok"); };

  UI.style("dorm", `
    .page-root .grid.g5 { grid-template-columns:repeat(5,minmax(0,1fr)); }
    .dm-bar { display:flex; align-items:center; gap:16px; flex-wrap:wrap; }
    .dm-seg { display:inline-flex; border:1px solid var(--line); border-radius:var(--r-pc); overflow:hidden; }
    .dm-seg button { border:0; background:var(--surface); height:30px; padding:0 14px; font-size:13px; color:var(--fg-2); border-right:1px solid var(--line-2); }
    .dm-seg button:last-child { border-right:0; }
    .dm-seg button.on { background:var(--brand); color:#fff; }
    .dm-seg button small { color:inherit; opacity:.7; margin-left:4px; font-family:var(--font-num); }
    .dm-legend { display:flex; gap:14px; font-size:12px; color:var(--fg-2); margin-left:auto; }
    .dm-legend i { display:inline-block; width:14px; height:6px; border-radius:1px; margin-right:5px; vertical-align:middle; background:var(--brand-400); }
    .dm-legend i.leave { background:var(--warn); } .dm-legend i.miss { background:var(--danger); } .dm-legend i.dm-vac, .room .beds i.dm-vac { background:var(--line); }
    .room .rc { color:var(--fg-3); margin-top:4px; white-space:nowrap; overflow:hidden; text-overflow:ellipsis; }
    .room .rs { font-weight:400; font-family:var(--font-num); color:var(--fg-3); }
    .room.dim { opacity:.35; }
    .dm-beds { display:grid; grid-template-columns:repeat(2,minmax(0,1fr)); gap:8px; }
    .dm-bed { border:1px solid var(--line-2); border-radius:var(--r-pc); padding:10px 12px; display:flex; align-items:center; gap:10px; font-size:13px; }
    .dm-bed .bn { width:40px; height:40px; border-radius:var(--r-pc); background:var(--brand-50); color:var(--brand); display:grid; place-items:center; font-weight:600; flex:none; font-family:var(--font-num); }
    .dm-bed.dm-vac .bn { background:var(--surface-2); color:var(--fg-4); }
    .dm-bed.leave .bn { background:var(--warn-50); color:var(--warn); }
    .dm-bed.miss { border-color:#F1CCC8; } .dm-bed.miss .bn { background:var(--danger-50); color:var(--danger); }
    .dm-link { color:var(--brand); cursor:pointer; font-weight:600; } .dm-link:hover { text-decoration:underline; }
    .dm-score { font-family:var(--font-num); font-weight:600; }
  `);

  // ---------- 楼栋与房间数据 ----------
  const BLDS = [1, 2, 3, 4, 5, 6].map(n => ({ no: n, name: `${n}栋`, manager: ["温*芳", "罗*珍", "邓*强", "叶*兰", "黄*发", "赖*生"][n - 1], phone: `0762-33${n}${n}2${n}0` }));
  const FLOORS = 6, PER_FLOOR = 18;
  const FIXED_CLS = { "5-4": [["24数控1班", "智能制造专业部"], ["24汽修2班", "交通旅游专业部"]], "1-3": [["25幼保1班", "艺术教育专业部"]], "2-2": [["25电商2班", "商务管理专业部"]], "3-5": [["24网络1班", "电子信息专业部"]] };
  const clsDept = name => { const c = CLASSES.find(x => x.name === name); return c ? c.dept : (Object.values(FIXED_CLS).flat().find(x => x[0] === name) || [])[1] || ""; };
  let ROOMS = null; // key -> room
  function build() {
    if (ROOMS) return ROOMS;
    ROOMS = {};
    const byDorm = {};
    const keyNos = new Set([PERSONS.student.no, PERSONS.alertStudent.no]);
    STUDENTS.forEach(s => { if (s.dorm && s.dorm !== "走读" && !keyNos.has(s.no)) (byDorm[s.dorm] = byDorm[s.dorm] || []).push(s); });
    const lastNight = dt(1, 22, 30);
    for (const b of BLDS) for (let f = 1; f <= FLOORS; f++) {
      const rng = makeRng(b.no * 1000 + f * 31);
      const fixed = FIXED_CLS[`${b.no}-${f}`] || [];
      const pool = rng.shuffle(CLASSES.filter(c => c.status === "在校" || rng.chance(.3))).slice(0, 5).map(c => [c.name, c.dept]);
      const segs = fixed.concat(pool);
      for (let r = 1; r <= PER_FLOOR; r++) {
        const key = `${b.no}栋${f}${pad(r)}`;
        const cap = r >= 17 ? 8 : 6;
        const seg = segs[Math.min(segs.length - 1, Math.floor((r - 1) / 4))];
        const room = { key, bld: b.no, floor: f, no: `${f}${pad(r)}`, cap, cls: seg[0], dept: seg[1], beds: [], checks: [], leader: "" };
        const real = byDorm[key] || [];
        let occ = cap - (rng.chance(.3) ? rng.int(1, 2) : 0);
        occ = Math.max(occ, real.length);
        for (let i = 0; i < cap; i++) {
          if (i >= occ) { room.beds.push({ bed: i + 1, empty: true, status: "empty" }); continue; }
          const s = real[i];
          const full = s ? s.fullName : genName(rng);
          const st = rng.weighted([["in", 97], ["leave", 3]]);
          room.beds.push({ bed: i + 1, name: s ? s.name : maskName(full), no: s ? s.no : `20${seg[0].slice(0, 2)}${pad(b.no)}${String(rng.int(1000, 9999))}`, cls: s ? s.cls : seg[0], dept: s ? s.dept : seg[1], status: st, lastSwipe: st === "in" ? dt(1, rng.int(18, 21), rng.int(0, 59)) : "" });
        }
        room.leader = (room.beds.find(x => !x.empty) || {}).name || "";
        for (let k = 0; k < 4; k++) {
          const items = [rng.int(24, 30), rng.int(24, 30), rng.int(16, 20), rng.int(17, 20)];
          room.checks.push({ date: fmtDate(daysAgo(k * 2 + 1)), by: b.manager, items, total: items.reduce((a, c) => a + c, 0), note: rng.pick(["", "", "床铺整洁", "阳台有杂物", "地面有积水", "垃圾未倒"]) });
        }
        room.lastNight = lastNight;
        ROOMS[key] = room;
      }
    }
    // 主线人物：林*宇 5栋402 3号床 / 陈*明 5栋403 未归
    const r402 = ROOMS["5栋402"], r403 = ROOMS["5栋403"];
    const ps = PERSONS.student, pa = PERSONS.alertStudent;
    r402.cls = ps.cls; r402.dept = ps.dept;
    r402.beds[2] = { bed: 3, name: ps.name, no: ps.no, cls: ps.cls, dept: ps.dept, status: "in", lastSwipe: dt(1, 21, 6) };
    r403.cls = pa.cls; r403.dept = pa.dept;
    r403.beds[1] = { bed: 2, name: pa.name, no: pa.no, cls: pa.cls, dept: pa.dept, status: "miss", lastSwipe: dt(1, 7, 12) + "（出寝）" };
    ROOMS["3栋215"].beds[0].status = "miss"; ROOMS["3栋215"].beds[0].lastSwipe = dt(1, 17, 40) + "（出寝）";
    // 校准床位总数 = 住校生口径
    const all = Object.values(ROOMS);
    const occCount = () => all.reduce((s, r) => s + r.beds.filter(x => !x.empty).length, 0);
    const adj = makeRng(648);
    const protect = new Set(["5栋402", "5栋403", "3栋215"]);
    let diff = SCHOOL.boarders - occCount(), guard = 0;
    while (diff !== 0 && guard++ < 20000) {
      const r = adj.pick(all); if (protect.has(r.key)) continue;
      if (diff > 0) { const e = r.beds.find(x => x.empty); if (!e) continue; Object.assign(e, { empty: false, name: maskName(genName(adj)), no: `20${r.cls.slice(0, 2)}${pad(r.bld)}${adj.int(1000, 9999)}`, cls: r.cls, dept: r.dept, status: "in", lastSwipe: dt(1, 20, adj.int(0, 59)) }); diff--; }
      else { const occ = r.beds.filter(x => !x.empty); if (occ.length <= 4) continue; const x = occ[occ.length - 1]; if (x.status !== "in") continue; Object.keys(x).forEach(k => k !== "bed" && delete x[k]); x.empty = true; x.status = "empty"; diff++; }
    }
    return ROOMS;
  }
  const roomList = () => Object.values(build());
  const scopedRooms = () => PC.scopeFilter(roomList());
  function roomStat(rooms) {
    const s = { rooms: rooms.length, beds: 0, occ: 0, in: 0, leave: 0, miss: 0, empty: 0 };
    rooms.forEach(r => r.beds.forEach(b => { s.beds++; if (b.empty) s.empty++; else { s.occ++; s[b.status]++; } }));
    return s;
  }
  const profileLink = b => b.no ? `<span class="dm-link" data-profile="${esc(b.no)}">${esc(b.name)}</span>` : esc(b.name || "");
  const BED_ST = { in: ["在寝", "ok"], leave: ["请假", "warn"], miss: ["未归", "danger"], empty: ["空床", ""] };

  function openRoom(room, after) {
    const s = roomStat([room]);
    const d = drawer({
      title: `${room.key} 宿舍`, width: 760,
      body: (el) => {
        el.innerHTML = `
          <div class="row wrap" style="gap:8px;margin-bottom:12px;">${tag(room.cap + " 人间", "brand")}${tag(room.cls)}${s.miss ? tag(`未归 ${s.miss} 人`, "danger") : ""}${s.leave ? tag(`请假 ${s.leave} 人`, "warn") : ""}<span class="muted" style="font-size:12px;">点名时点：${room.lastNight}（智威门禁）</span></div>
          ${desc([["楼栋 / 楼层", `${room.bld}栋 · ${room.floor} 层`], ["所属班级", esc(room.cls)], ["专业部", esc(room.dept)], ["宿舍长", esc(room.leader)], ["宿管员", esc(BLDS[room.bld - 1].manager)], ["入住 / 床位", `${s.occ} / ${s.beds}`]])}
          <div class="mt12" data-tabs></div>`;
        UI.tabs(el.querySelector("[data-tabs]"), [
          { key: "beds", label: "床位学生", render: bd => {
            bd.innerHTML = `<div class="dm-beds">${room.beds.map(b => `<div class="dm-bed ${b.empty ? "dm-vac" : b.status}"><div class="bn">${b.bed}</div><div class="grow">${b.empty ? `<span class="muted">空床</span>` : `<div class="row between">${profileLink(b)}${tag(BED_ST[b.status][0], BED_ST[b.status][1])}</div><div class="muted" style="font-size:12px;margin-top:2px;">${esc(b.cls)} · ${esc(b.no)}</div><div class="muted" style="font-size:12px;">最近刷卡 ${esc(b.lastSwipe || "—")}</div>`}</div></div>`).join("")}</div>`;
          } },
          { key: "check", label: "查寝记录", badge: room.checks.length, render: bd => {
            bd.innerHTML = `<table class="tbl"><thead><tr><th>日期</th><th>内务</th><th>卫生</th><th>纪律</th><th>安全</th><th>总分</th><th>检查人</th><th>备注</th></tr></thead><tbody>${room.checks.map(c => `<tr><td class="num">${c.date}</td>${c.items.map(v => `<td class="num">${v}</td>`).join("")}<td><span class="dm-score" style="color:${c.total < 80 ? "var(--danger)" : c.total >= 95 ? "var(--ok)" : "inherit"}">${c.total}</span></td><td>${esc(c.by)}</td><td class="muted">${esc(c.note || "—")}</td></tr>`).join("")}</tbody></table>`;
          } },
          { key: "log", label: "操作日志", render: bd => {
            bd.innerHTML = timeline([{ time: room.lastNight, text: `智威门禁晚点名同步：在寝 ${s.in} 人，请假 ${s.leave} 人，未归 ${s.miss} 人`, tone: s.miss ? "danger" : "" }, { time: room.checks[0].date + " 21:40", text: `${esc(room.checks[0].by)} 查寝评分 ${room.checks[0].total} 分` }, { time: "2026-09-01 10:00", text: "2026 秋季学期床位分配完成" }]);
          } }
        ]);
      },
      footer: [{ text: "关闭" }, { text: "床位调整", onClick: () => PC.go("dorm/beds", { room: room.key }) }, { text: "录入查寝评分", type: "primary", onClick: () => PC.go("dorm/check", { room: room.key }) }]
    });
    UI.on(d.el, "click", "[data-profile]", (e, b) => { d.close(); PC.go("stu/profile", { no: b.dataset.profile }); });
    return d;
  }

  // ---------- 楼栋房间（房态图） ----------
  const view = { bld: 0, floor: 0 };
  PC.page("dorm/rooms", {
    render(el, ctx) {
      const rooms = scopedRooms();
      const scoped = ctx.scope.level !== "school";
      if (!view.bld || (scoped && !rooms.some(r => r.bld === view.bld && r.floor === view.floor))) {
        const first = rooms[0] || { bld: 1, floor: 1 }; view.bld = first.bld; view.floor = first.floor;
      }
      if (ctx.params.room && ROOMS[ctx.params.room]) { const r = ROOMS[ctx.params.room]; view.bld = r.bld; view.floor = r.floor; }
      const tot = roomStat(rooms);
      el.innerHTML = `
        ${PC.header({ title: "楼栋房间", desc: `共 ${SCHOOL.dormBuildings} 栋 ${fmt(SCHOOL.dormRooms)} 间，房态按最近一次晚点名（智威门禁 22:30）同步`, actions: `<button class="btn" data-exp>${icon("download-2-line")}导出房态</button><button class="btn" data-go="dorm/return">${icon("door-open-line")}归寝考勤</button><button class="btn primary" data-go="dorm/beds">${icon("exchange-line")}床位调整</button>` })}
        ${kpis([
          { label: scoped ? "视角内房间" : "宿舍房间", value: fmt(tot.rooms), unit: "间", icon: "building-2-line", foot: `${SCHOOL.dormBuildings} 栋 · 每栋 6 层` },
          { label: "入住人数", value: fmt(tot.occ), unit: "人", icon: "hotel-bed-line", foot: `床位 ${fmt(tot.beds)} 个 · 入住率 ${DATA.pct(tot.occ, tot.beds)}%` },
          { label: "昨晚在寝", value: fmt(tot.in), unit: "人", icon: "checkbox-circle-line", foot: `归寝率 ${DATA.pct(tot.in + tot.leave, tot.occ)}%` },
          { label: "请假离寝", value: tot.leave, unit: "人", icon: "file-list-3-line", foot: "电子假条自动核销" },
          { label: "无假条未归", value: tot.miss, unit: "人", icon: "alarm-warning-line", tone: tot.miss ? "danger" : "", foot: "已推送预警中心" },
          { label: "空床位", value: tot.empty, unit: "个", icon: "inbox-line", foot: "可用于分配 / 调宿" }
        ], 6)}
        <div class="card"><div class="card-bd">
          <div class="dm-bar"><span class="muted">楼栋</span><div class="dm-seg" data-blds>${BLDS.map(b => `<button data-b="${b.no}" class="${b.no === view.bld ? "on" : ""}">${b.name}<small>${rooms.filter(r => r.bld === b.no).length}</small></button>`).join("")}</div>
          <span class="muted">楼层</span><div class="dm-seg" data-floors>${[1, 2, 3, 4, 5, 6].map(f => `<button data-f="${f}" class="${f === view.floor ? "on" : ""}">${f}F</button>`).join("")}</div>
          <div class="dm-legend"><span><i></i>在寝</span><span><i class="leave"></i>请假</span><span><i class="miss"></i>未归</span><span><i class="dm-vac"></i>空床</span></div></div>
          <div class="mt12" data-floorinfo></div>
          <div class="room-grid mt12" data-grid></div>
        </div></div>`;
      const draw = () => {
        el.querySelectorAll("[data-b]").forEach(b => b.classList.toggle("on", +b.dataset.b === view.bld));
        el.querySelectorAll("[data-f]").forEach(b => b.classList.toggle("on", +b.dataset.f === view.floor));
        const fl = roomList().filter(r => r.bld === view.bld && r.floor === view.floor);
        const inScope = new Set(rooms.map(r => r.key));
        const fs = roomStat(fl.filter(r => inScope.has(r.key)));
        const b = BLDS[view.bld - 1];
        el.querySelector("[data-floorinfo]").innerHTML = `<div class="row wrap" style="gap:16px;font-size:13px;color:var(--fg-2);"><b style="color:var(--fg);">${b.name} ${view.floor} 层</b><span>宿管员 ${esc(b.manager)}（${b.phone}）</span><span>入住 <b class="num">${fs.occ}</b> / ${fs.beds}</span><span>在寝 <b class="num">${fs.in}</b></span><span>请假 <b class="num" style="color:var(--warn)">${fs.leave}</b></span><span>未归 <b class="num" style="color:var(--danger)">${fs.miss}</b></span>${scoped ? tag(`数据视角：${ctx.scope.label}，非本视角房间置灰`, "brand") : ""}</div>`;
        el.querySelector("[data-grid]").innerHTML = fl.map(r => {
          const st = roomStat([r]);
          return `<div class="room ${st.miss ? "warn" : ""} ${inScope.has(r.key) ? "" : "dim"}" data-room="${r.key}"><div class="rn"><span>${r.no}</span><span class="rs">${st.occ}/${r.cap}</span></div><div class="beds">${r.beds.map(x => `<i class="${x.empty ? "dm-vac" : x.status === "in" ? "" : x.status}"></i>`).join("")}</div><div class="rc">${esc(r.cls)}</div></div>`;
        }).join("");
      };
      draw();
      UI.on(el, "click", "[data-b]", (e, b) => { view.bld = +b.dataset.b; draw(); });
      UI.on(el, "click", "[data-f]", (e, b) => { view.floor = +b.dataset.f; draw(); });
      UI.on(el, "click", "[data-room]", (e, b) => { const r = ROOMS[b.dataset.room]; if (!rooms.includes(r)) { toast("该房间不在当前数据视角范围内", "warn"); return; } openRoom(r); });
      UI.on(el, "click", "[data-go]", (e, b) => PC.go(b.dataset.go));
      UI.on(el, "click", "[data-exp]", () => exp(`${BLDS[view.bld - 1].name}房态表`));
      if (ctx.params.room && ROOMS[ctx.params.room]) openRoom(ROOMS[ctx.params.room]);
    }
  });

  // ---------- 床位调整 ----------
  const ADJ_TYPES = ["新生分配", "调宿", "退宿"];
  const ADJ_ST = { pending: ["待班主任审核", "accent"], office: ["待学生科审批", "warn"], exec: ["待宿管执行", "brand"], done: ["已办结", "ok"], rejected: ["已驳回", "danger"] };
  let ADJ = null;
  function adjData() {
    if (ADJ) return ADJ;
    build();
    const rng = makeRng(5150); ADJ = [];
    const reasons = { "新生分配": ["插班生入学", "转专业后入住", "走读转住校"], "调宿": ["同班同学集中住宿", "舍友作息冲突，经班主任调解", "身体原因申请低层床位", "宿舍维修临时调整"], "退宿": ["转为走读（家长接送）", "顶岗实习离校", "休学", "毕业离校"] };
    const keys = Object.keys(ROOMS);
    for (let i = 0; i < 18; i++) {
      const type = rng.weighted([["新生分配", 3], ["调宿", 5], ["退宿", 3]]);
      const from = ROOMS[rng.pick(keys)], to = ROOMS[rng.pick(keys)];
      const occ = from.beds.filter(b => !b.empty && b.status === "in");
      const stu = type === "新生分配" ? { name: maskName(genName(rng)), no: `2026${pad(rng.int(1, 5))}${rng.int(1000, 9999)}`, cls: to.cls, dept: to.dept } : rng.pick(occ);
      const st = i < 3 ? "pending" : i < 5 ? "office" : i < 7 ? "exec" : rng.weighted([["done", 8], ["rejected", 1]]);
      const t = daysAgo(Math.floor(i / 2), rng.int(8, 17), rng.int(0, 59));
      const toBed = (to.beds.find(b => b.empty) || {}).bed || rng.int(1, 6);
      const rec = { id: "CW" + (20261204 - i * 3), type, name: stu.name, no: stu.no, cls: stu.cls, dept: stu.dept, from: type === "新生分配" ? "" : `${from.key}-${stu.bed || 1}号床`, to: type === "退宿" ? "" : `${to.key}-${toBed}号床`, reason: rng.pick(reasons[type]), applicant: rng.pick(["班主任", "学生本人", "宿管员"]), date: fmtDate(t), status: st, logs: [] };
      rec.logs.push({ time: fmtDate(t, true), text: `${rec.applicant}提交${type}申请：${esc(rec.reason)}` });
      if (st !== "pending") rec.logs.push({ time: fmtDate(t, true), text: "班主任审核通过", tone: "ok" });
      if (["exec", "done"].includes(st)) rec.logs.push({ time: fmtDate(t, true), text: `学生科 ${ME} 审批通过`, tone: "ok" });
      if (st === "done") rec.logs.push({ time: fmtDate(t, true), text: `${BLDS[(to || from).bld - 1].manager} 执行完成，门禁权限已同步`, tone: "ok" });
      if (st === "rejected") rec.logs.push({ time: fmtDate(t, true), text: "学生科驳回：目标房间为他班宿舍，请协调后重新申请", tone: "danger" });
      ADJ.push(rec);
    }
    return ADJ;
  }
  function parseBed(s) { const m = /^(\d栋\d{3})-(\d+)号床$/.exec(s || ""); return m ? { room: ROOMS[m[1]], bed: +m[2] } : null; }
  function applyAdj(r) {
    const f = parseBed(r.from), t = parseBed(r.to);
    if (f && f.room) { const b = f.room.beds[f.bed - 1]; if (b && b.no === r.no) { Object.keys(b).forEach(k => k !== "bed" && delete b[k]); b.empty = true; b.status = "empty"; } }
    if (t && t.room) { const b = t.room.beds[t.bed - 1]; if (b && b.empty) Object.assign(b, { empty: false, name: r.name, no: r.no, cls: r.cls, dept: r.dept, status: "in", lastSwipe: "" }); }
  }
  function adjSteps(r) {
    const order = ["pending", "office", "exec", "done"]; const idx = r.status === "rejected" ? 1 : order.indexOf(r.status);
    return steps([{ label: "提交申请", meta: r.date.slice(5), state: "done" }, { label: "班主任审核", state: idx > 0 ? "done" : "cur" }, { label: "学生科审批", state: r.status === "rejected" ? "err" : idx > 1 ? "done" : idx === 1 ? "cur" : "" }, { label: "宿管执行", state: idx > 2 ? "done" : idx === 2 ? "cur" : "" }, { label: "办结", state: r.status === "done" ? "done" : "" }]);
  }
  PC.page("dorm/beds", {
    render(el, ctx) {
      const all = () => PC.scopeFilter(adjData());
      el.innerHTML = `${PC.header({ title: "床位调整", desc: "新生分配、调宿、退宿统一线上申请，班主任审核 → 学生科审批 → 宿管员执行，执行后门禁权限自动同步", actions: `<button class="btn" data-exp>${icon("download-2-line")}导出</button><button class="btn primary" data-new>${icon("add-line")}新建申请</button>` })}<div data-kpi></div><div class="card" data-tbl></div>`;
      const renderKpi = () => { const a = all(); el.querySelector("[data-kpi]").innerHTML = kpis([
        { label: "待审核 / 审批", value: a.filter(r => ["pending", "office"].includes(r.status)).length, unit: "条", icon: "time-line", tone: "warn" },
        { label: "待宿管执行", value: a.filter(r => r.status === "exec").length, unit: "条", icon: "tools-line" },
        { label: "本月已办结", value: a.filter(r => r.status === "done").length, unit: "条", icon: "checkbox-circle-line" },
        { label: "可分配空床", value: roomStat(roomList()).empty, unit: "个", icon: "hotel-bed-line", foot: "全校 6 栋合计" }
      ], 4); };
      renderKpi();
      const reload = () => { t.reload(); renderKpi(); };
      const advance = (r, note) => {
        const next = { pending: "office", office: "exec", exec: "done" }[r.status]; if (!next) return;
        const who = { pending: "班主任", office: `学生科 ${ME}`, exec: BLDS[(parseBed(r.to || r.from) || { room: { bld: 1 } }).room.bld - 1].manager }[r.status];
        r.logs.push({ time: nowStr(), text: r.status === "exec" ? `${who} 执行完成，门禁权限已同步${note ? "：" + esc(note) : ""}` : `${who} 审核通过${note ? "：" + esc(note) : ""}`, tone: "ok" });
        r.status = next; if (next === "done") applyAdj(r);
        STORE.log(ME, next === "done" ? "执行床位调整" : "审批床位调整", `${r.id} ${r.type} ${r.name}`);
        STORE.emit("dorm:update", { adj: r });
      };
      const open = r => {
        const noteF = [{ key: "note", label: "审批意见", type: "textarea", full: true, placeholder: "可选填" }];
        const act = !["done", "rejected"].includes(r.status);
        const d = drawer({
          title: `床位调整 · ${r.id}`, width: 760,
          body: `<div class="row" style="gap:8px;margin-bottom:12px;">${tag(r.type, "brand")}${tag(ADJ_ST[r.status][0], ADJ_ST[r.status][1])}<b>${esc(r.name)}</b><span class="muted">${esc(r.cls)}</span></div>${adjSteps(r)}
            <div class="mt16">${desc([["学生", `<span class="dm-link" data-profile="${esc(r.no)}">${esc(r.name)}</span>（${esc(r.no)}）`], ["班级", esc(r.cls)], ["原床位", esc(r.from || "—")], ["目标床位", esc(r.to || "—")], ["申请人", esc(r.applicant)], ["申请日期", r.date], ["申请原因", esc(r.reason), true]])}</div>
            ${card("审批记录", timeline(r.logs))}${act ? `<div class="mt12">${form(noteF)}</div>` : ""}`,
          footer: act ? [{ text: "取消" }, { text: "驳回", onClick: dd => { const v = readForm(dd.body, noteF); r.status = "rejected"; r.logs.push({ time: nowStr(), text: `${ME} 驳回${v && v.note ? "：" + esc(v.note) : ""}`, tone: "danger" }); STORE.log(ME, "驳回床位调整", r.id); toast("已驳回，申请人将收到微信通知", "warn"); reload(); } }, { text: r.status === "exec" ? "确认执行" : "审核通过", type: "primary", onClick: dd => { const v = readForm(dd.body, noteF); advance(r, v && v.note); toast(r.status === "done" ? "已执行，房态与门禁权限已同步" : `已流转至「${ADJ_ST[r.status][0].replace("待", "")}」`, "ok"); reload(); } }] : [{ text: "关闭" }]
        });
        UI.on(d.el, "click", "[data-profile]", (e, b) => { d.close(); PC.go("stu/profile", { no: b.dataset.profile }); });
      };
      const t = table(el.querySelector("[data-tbl]"), {
        rowKey: "id", selectable: true, dataFn: all,
        filters: [
          { key: "q", placeholder: "学生 / 学号 / 房间", match: (r, v) => (r.name + r.no + r.from + r.to).includes(v) },
          { key: "type", label: "类型", type: "select", options: ADJ_TYPES, width: 110 },
          { key: "status", label: "状态", type: "select", options: Object.keys(ADJ_ST).map(k => ({ value: k, label: ADJ_ST[k][0] })), width: 130 },
          { key: "bld", label: "楼栋", type: "select", options: BLDS.map(b => b.name), width: 90, match: (r, v) => (r.from + r.to).includes(v) }
        ],
        batchActions: [{ text: "批量审核通过", icon: "checkbox-multiple-line", onClick: (rows, api) => { const ok = rows.filter(r => ["pending", "office"].includes(r.status)); ok.forEach(r => advance(r)); toast(`已批量审核 ${ok.length} 条`, "ok"); api.clearSelection(); renderKpi(); } }],
        columns: [
          { title: "申请编号", render: r => `<span class="num">${r.id}</span>` },
          { title: "类型", width: 90, render: r => tag(r.type, r.type === "退宿" ? "" : "brand") },
          { title: "学生", render: r => `${esc(r.name)}<div class="muted" style="font-size:12px;">${esc(r.cls)}</div>` },
          { title: "原床位", render: r => esc(r.from || "—") },
          { title: "目标床位", render: r => esc(r.to || "—") },
          { title: "原因", render: r => `<div class="ellipsis" style="max-width:220px;">${esc(r.reason)}</div>` },
          { title: "申请日期", render: r => `<span class="num">${r.date}</span>` },
          { title: "状态", render: r => tag(ADJ_ST[r.status][0], ADJ_ST[r.status][1]) },
          { title: "操作", cls: "c-ops", render: r => ops([{ op: "view", text: ["done", "rejected"].includes(r.status) ? "查看" : "审批" }]) }
        ],
        onRowClick: open, onOp: (op, r) => open(r)
      });
      const fields = [
        { key: "type", label: "调整类型", type: "select", required: true, options: ADJ_TYPES, value: "调宿" },
        { key: "name", label: "学生姓名", type: "input", required: true, placeholder: "例：林*宇" },
        { key: "no", label: "学号", type: "input", required: true, placeholder: "10 位学号" },
        { key: "cls", label: "班级", type: "select", required: true, options: CLASSES.map(c => c.name) },
        { key: "from", label: "原床位", type: "input", placeholder: "如 5栋402-3号床（分配可不填）" },
        { key: "to", label: "目标床位", type: "input", placeholder: "如 5栋405-6号床（退宿可不填）" },
        { key: "reason", label: "申请原因", type: "textarea", required: true, full: true },
        { key: "file", label: "附件", type: "upload", full: true, placeholder: "家长同意书 / 医院证明" }
      ];
      const newForm = (pre = {}) => drawer({
        title: "新建床位调整申请", width: 760, body: form(fields, pre),
        footer: [{ text: "取消" }, { text: "提交", type: "primary", onClick: dd => {
          const v = readForm(dd.body, fields); if (!v) return false;
          if (v.type !== "退宿") { const tb = parseBed(v.to); if (!tb || !tb.room) { toast("目标床位格式应为「5栋405-6号床」", "warn"); return false; } if (!tb.room.beds[tb.bed - 1] || !tb.room.beds[tb.bed - 1].empty) { toast(`${v.to} 已有人入住，请选择空床`, "danger"); return false; } }
          const rec = { id: STORE.seq("CW2026"), type: v.type, name: v.name, no: v.no, cls: v.cls, dept: clsDept(v.cls), from: v.type === "新生分配" ? "" : v.from, to: v.type === "退宿" ? "" : v.to, reason: v.reason, applicant: ME, date: fmtDate(DATA.TODAY), status: "pending", logs: [{ time: nowStr(), text: `${ME} 提交${v.type}申请：${esc(v.reason)}` }] };
          adjData().unshift(rec); STORE.log(ME, "新建床位调整申请", `${rec.id} ${rec.type} ${rec.name}`); STORE.emit("dorm:update", { adj: rec });
          toast("申请已提交，等待班主任审核", "ok"); reload();
        } }]
      });
      UI.on(el, "click", "[data-new]", () => newForm());
      UI.on(el, "click", "[data-exp]", () => exp("床位调整台账"));
      if (ctx.params.room) { const r = ROOMS[ctx.params.room]; const b = r && r.beds.find(x => !x.empty); newForm(b ? { name: b.name, no: b.no, cls: b.cls, from: `${r.key}-${b.bed}号床` } : {}); }
    }
  });

  // ---------- 查寝评分 ----------
  const ITEMS = [["内务", 30], ["卫生", 30], ["纪律", 20], ["安全", 20]];
  const grade = s => s >= 95 ? ["优秀", "ok"] : s >= 85 ? ["良好", "brand"] : s >= 80 ? ["合格", ""] : ["不合格", "danger"];
  const civilDeduct = s => s >= 80 ? 0 : s >= 70 ? -1 : -2;
  let CHECKS = null;
  function checkData() {
    if (CHECKS) return CHECKS;
    build(); const rng = makeRng(3030); CHECKS = [];
    const keys = Object.keys(ROOMS);
    for (let i = 0; i < 40; i++) {
      const r = ROOMS[i === 0 ? "5栋403" : i === 1 ? "5栋402" : rng.pick(keys)];
      const items = [rng.int(22, 30), rng.int(21, 30), rng.int(15, 20), rng.weighted([[20, 8], [18, 2], [12, 1]])];
      if (i === 0) items.splice(0, 4, 20, 22, 14, 20);
      const total = items.reduce((a, c) => a + c, 0);
      const issues = [items[0] < 25 ? "床铺未整理、物品摆放杂乱" : "", items[1] < 25 ? "地面有垃圾、阳台积水" : "", items[2] < 17 ? "熄灯后有喧哗" : "", items[3] < 18 ? "发现违规电器（电热杯）" : ""].filter(Boolean).join("；");
      CHECKS.push({ id: "CQ" + (2026120400 - i), date: fmtDate(daysAgo(Math.floor(i / 6))), room: r.key, bld: r.bld, cls: r.cls, dept: r.dept, by: rng.pick([BLDS[r.bld - 1].manager, "值周教师", "学生会生活部"]), items, total, issues, deduct: civilDeduct(total), synced: true });
    }
    return CHECKS;
  }
  PC.page("dorm/check", {
    render(el, ctx) {
      const all = () => PC.scopeFilter(checkData());
      el.innerHTML = `${PC.header({ title: "查寝评分", desc: "宿管员与值周教师按内务 30 / 卫生 30 / 纪律 20 / 安全 20 评分，低于 80 分自动计入文明班评比宿舍维度", actions: `<button class="btn" data-exp>${icon("download-2-line")}导出</button><button class="btn" data-go="xg/civil">${icon("trophy-line")}文明班排名</button><button class="btn primary" data-new>${icon("add-line")}录入评分</button>` })}<div data-kpi></div><div class="grid" style="grid-template-columns:minmax(0,2.2fr) minmax(0,1fr);align-items:start;"><div class="card" data-tbl></div><div data-side></div></div>`;
      const renderKpi = () => {
        const a = all(); const avg = a.length ? (a.reduce((s, r) => s + r.total, 0) / a.length).toFixed(1) : "—";
        el.querySelector("[data-kpi]").innerHTML = kpis([
          { label: "近 7 日查寝", value: a.length, unit: "间次", icon: "survey-line" },
          { label: "平均得分", value: avg, unit: "分", icon: "bar-chart-box-line" },
          { label: "不合格宿舍", value: a.filter(r => r.total < 80).length, unit: "间次", icon: "error-warning-line", tone: "danger" },
          { label: "计入文明班扣分", value: a.reduce((s, r) => s + r.deduct, 0), unit: "分", icon: "trophy-line", tone: "warn", foot: "宿舍维度 · 按班级汇总" }
        ], 4);
        const byB = BLDS.map(b => { const x = a.filter(r => r.bld === b.no); return x.length ? +(x.reduce((s, r) => s + r.total, 0) / x.length).toFixed(1) : 0; });
        el.querySelector("[data-side]").innerHTML = card("各楼栋平均分", chart.bar({ labels: BLDS.map(b => b.name), series: [{ name: "平均分", data: byB }], height: 200, unit: "分" })) + `<div class="mt12">${card("评分细则", `<table class="tbl"><thead><tr><th>项目</th><th>满分</th><th>主要扣分点</th></tr></thead><tbody>${[["内务", 30, "床铺、桌面、鞋柜"], ["卫生", 30, "地面、阳台、卫生间"], ["纪律", 20, "熄灯、喧哗、串寝"], ["安全", 20, "违规电器、明火"]].map(x => `<tr><td>${x[0]}</td><td class="num">${x[1]}</td><td class="muted">${x[2]}</td></tr>`).join("")}</tbody></table>`, "", true)}</div>`;
      };
      renderKpi();
      const open = r => drawer({
        title: `查寝评分 · ${r.room}`, width: 760,
        body: `<div class="row" style="gap:8px;margin-bottom:12px;"><span class="dm-score" style="font-size:28px;color:${r.total < 80 ? "var(--danger)" : "var(--brand)"}">${r.total}</span><span class="muted">分</span>${tag(grade(r.total)[0], grade(r.total)[1])}${r.deduct ? tag(`班级扣 ${-r.deduct} 分`, "danger") : ""}</div>
          ${desc([["宿舍", r.room], ["班级", esc(r.cls)], ["检查日期", r.date], ["检查人", esc(r.by)], ["问题描述", esc(r.issues || "无"), true], ["文明班", r.deduct ? `${r.cls} 宿舍维度 ${r.deduct} 分（已同步德育量化）` : "不扣分", true]])}
          <div class="mt12">${card("分项得分", chart.hbar({ items: ITEMS.map(([k, m], i) => ({ label: `${k}（满分 ${m}）`, value: r.items[i], display: r.items[i], tone: r.items[i] / m < .8 ? "danger" : "" })), max: 30 }))}</div>
          <div class="mt12">${card("现场照片", `<div class="row" style="gap:8px;">${[1, 2, 3].map(i => `<div style="width:120px;height:84px;background:var(--surface-2);border:1px solid var(--line-2);display:grid;place-items:center;color:var(--fg-4);">${icon("image-line")}</div>`).join("")}</div>`)}</div>`,
        footer: [{ text: "关闭" }, { text: "查看房间", type: "primary", onClick: () => PC.go("dorm/rooms", { room: r.room }) }]
      });
      const t = table(el.querySelector("[data-tbl]"), {
        rowKey: "id", dataFn: all, selectable: true,
        filters: [
          { key: "q", placeholder: "房间 / 班级", match: (r, v) => (r.room + r.cls).includes(v), width: 140 },
          { key: "bld", label: "楼栋", type: "select", options: BLDS.map(b => ({ value: b.no, label: b.name })), match: (r, v) => r.bld === +v, width: 90 },
          { key: "g", label: "等级", type: "select", options: ["优秀", "良好", "合格", "不合格"], match: (r, v) => grade(r.total)[0] === v, width: 100 }
        ],
        batchActions: [{ text: "导出所选", icon: "download-2-line", onClick: (rows, api) => { exp(`查寝评分（${rows.length} 条）`); api.clearSelection(); } }],
        columns: [
          { title: "日期", render: r => `<span class="num">${r.date.slice(5)}</span>` },
          { title: "宿舍", render: r => `<b>${r.room}</b>` },
          { title: "班级", render: r => esc(r.cls) },
          ...ITEMS.map(([k], i) => ({ title: k, align: "center", render: r => `<span class="num">${r.items[i]}</span>` })),
          { title: "总分", align: "center", render: r => `<span class="dm-score" style="color:${r.total < 80 ? "var(--danger)" : "inherit"}">${r.total}</span>` },
          { title: "等级", render: r => tag(grade(r.total)[0], grade(r.total)[1]) },
          { title: "文明班", render: r => r.deduct ? `<span class="num" style="color:var(--danger)">${r.deduct}</span>` : `<span class="muted">—</span>` },
          { title: "检查人", render: r => esc(r.by) }
        ],
        onRowClick: open
      });
      const fields = [
        { key: "room", label: "宿舍", type: "input", required: true, placeholder: "如 5栋403", value: ctx.params.room || "" },
        { key: "date", label: "检查日期", type: "date", required: true, value: fmtDate(DATA.TODAY) },
        ...ITEMS.map(([k, m], i) => ({ key: "s" + i, label: `${k}（满分 ${m}）`, type: "number", required: true, value: m })),
        { key: "by", label: "检查人", type: "select", options: ["宿管员", "值周教师", "学生会生活部", ME], value: "宿管员" },
        { key: "issues", label: "问题描述", type: "textarea", full: true, placeholder: "例：阳台晾晒杂乱，发现电热杯 1 个已暂扣" },
        { key: "photo", label: "现场照片", type: "upload", full: true }
      ];
      const newForm = () => drawer({
        title: "录入查寝评分", width: 760,
        body: (b) => { b.innerHTML = form(fields) + `<div class="mt12 muted" data-preview style="font-size:13px;"></div>`; const pv = () => { const s = ITEMS.reduce((a, _, i) => a + (+(b.querySelector(`[name=s${i}]`).value) || 0), 0); b.querySelector("[data-preview]").innerHTML = `合计 <b class="dm-score" style="color:${s < 80 ? "var(--danger)" : "var(--brand)"}">${s}</b> 分 · ${grade(s)[0]}${civilDeduct(s) ? ` · 将计入所属班级文明班宿舍维度 <b style="color:var(--danger)">${civilDeduct(s)}</b> 分` : ""}`; }; b.addEventListener("input", pv); pv(); },
        footer: [{ text: "取消" }, { text: "保存", type: "primary", onClick: dd => {
          const v = readForm(dd.body, fields); if (!v) return false;
          const room = build()[v.room.replace(/\s/g, "")]; if (!room) { toast("未找到该宿舍，请按「5栋403」格式填写", "warn"); return false; }
          const items = ITEMS.map((_, i) => Math.max(0, Math.min(ITEMS[i][1], +v["s" + i] || 0)));
          const total = items.reduce((a, c) => a + c, 0);
          const rec = { id: STORE.seq("CQ2026"), date: v.date, room: room.key, bld: room.bld, cls: room.cls, dept: room.dept, by: v.by, items, total, issues: v.issues, deduct: civilDeduct(total) };
          checkData().unshift(rec);
          room.checks.unshift({ date: v.date, by: v.by, items, total, note: v.issues });
          STORE.log(ME, "录入查寝评分", `${room.key} ${total} 分`);
          STORE.emit("dorm:check", { record: rec });
          if (rec.deduct) {
            const m = { id: STORE.seq("DY2026"), no: "", name: `${room.key} 宿舍`, cls: room.cls, dept: room.dept, ruleId: "R05", cat: "宿舍", item: `查寝不合格（${total} 分）`, points: rec.deduct, by: v.by, time: nowStr(), evidence: true };
            DOMAIN.MORAL_RECORDS.unshift(m); STORE.emit("moral:add", { record: m });
            STORE.log(ME, "查寝扣分计入文明班", `${room.cls} ${rec.deduct} 分`);
            toast(`已保存，${room.cls} 文明班宿舍维度 ${rec.deduct} 分`, "warn");
          } else toast("查寝评分已保存", "ok");
          t.reload(); renderKpi();
        } }]
      });
      UI.on(el, "click", "[data-new]", newForm);
      UI.on(el, "click", "[data-go]", (e, b) => PC.go(b.dataset.go));
      UI.on(el, "click", "[data-exp]", () => exp("查寝评分记录"));
      if (ctx.params.room) newForm();
    }
  });

  // ---------- 归寝考勤 ----------
  let RET = null; const SYNC = [];
  function retData() {
    if (RET) return RET;
    build(); const rng = makeRng(2230); RET = [];
    const a = PERSONS.alertStudent;
    RET.push({ id: "GQ001", date: fmtDate(daysAgo(1)), name: a.name, no: a.no, cls: a.cls, dept: a.dept, room: a.dorm + "-2号床", type: "未归", swipe: "07:12 出寝", leave: "无", status: "todo", alertId: "YJ20261204001", note: "" });
    const r215 = ROOMS["3栋215"].beds[0];
    RET.push({ id: "GQ002", date: fmtDate(daysAgo(1)), name: r215.name, no: r215.no, cls: r215.cls, dept: r215.dept, room: "3栋215-1号床", type: "未归", swipe: "17:40 出寝", leave: "无", status: "todo", alertId: "", note: "" });
    const keys = Object.keys(ROOMS);
    for (let i = 0; i < 18; i++) {
      const r = ROOMS[rng.pick(keys)]; const b = rng.pick(r.beds.filter(x => !x.empty));
      const day = 1 + Math.floor(i / 3);
      const type = rng.weighted([["晚归", 7], ["未归", 2]]);
      RET.push({ id: "GQ" + pad(i + 3).padStart(3, "0"), date: fmtDate(daysAgo(day)), name: b.name, no: b.no, cls: b.cls, dept: b.dept, room: `${r.key}-${b.bed}号床`, type, swipe: type === "晚归" ? `22:${rng.int(36, 59)} 入寝` : `${rng.int(12, 18)}:${pad(rng.int(0, 59))} 出寝`, leave: type === "未归" && rng.chance(.5) ? "补登假条" : "无", status: day === 1 && i < 2 ? "todo" : "closed", alertId: "", note: type === "晚归" ? rng.pick(["食堂排队晚归，已教育", "参加社团活动，班主任已确认", "晚自习答疑延时"]) : rng.pick(["已联系家长，在家留宿，补登假条", "亲属家留宿，家长已确认"]) });
    }
    for (let i = 0; i < 7; i++) SYNC.push({ time: dt(i + 1, 22, 35), count: 3880 - i * 3 + (i % 3), result: "成功", by: "智威门禁接口" });
    return RET;
  }
  const retStatus = r => { if (r.alertId) { const a = DOMAIN.ALERTS.find(x => x.id === r.alertId); if (a) return a.status === "todo" ? ["预警待派发", "accent"] : a.status === "doing" ? ["预警处置中", "brand"] : ["已结案", "ok"]; } return r.status === "todo" ? ["待核实", "accent"] : ["已核实", "ok"]; };
  PC.page("dorm/return", {
    render(el, ctx) {
      const all = () => PC.scopeFilter(retData());
      const n = PC.scopeNum;
      const dates = [...Array(7)].map((_, i) => fmtDate(daysAgo(i + 1)));
      el.innerHTML = `${PC.header({ title: "归寝考勤", desc: "每晚 22:30 从智威宿舍门禁同步刷卡数据，与电子假条自动比对，生成未归 / 晚归名单并推送预警中心", actions: `<button class="btn" data-exp>${icon("download-2-line")}导出</button><button class="btn primary" data-sync>${icon("refresh-line")}同步门禁</button>` })}<div data-kpi></div><div class="grid" style="grid-template-columns:minmax(0,2.2fr) minmax(0,1fr);align-items:start;"><div class="card" data-tabs style="padding:0 16px 12px;"></div><div data-side></div></div>`;
      const renderKpi = () => {
        const last = all().filter(r => r.date === dates[0]);
        const leave = roomStat(scopedRooms()).leave;
        const should = n(SCHOOL.boarders);
        el.querySelector("[data-kpi]").innerHTML = kpis([
          { label: "应归人数", value: fmt(should), unit: "人", icon: "hotel-bed-line", foot: `${dates[0].slice(5)} 晚点名` },
          { label: "请假离寝", value: leave, unit: "人", icon: "file-list-3-line", foot: "电子假条自动核销" },
          { label: "晚归", value: last.filter(r => r.type === "晚归").length, unit: "人", icon: "time-line", tone: "warn" },
          { label: "无假条未归", value: last.filter(r => r.type === "未归").length, unit: "人", icon: "alarm-warning-line", tone: "danger" },
          { label: "归寝率", value: SCHOOL.dormReturnRate, unit: "%", icon: "door-open-line", foot: "近 30 日均值" }
        ], 5);
        el.querySelector("[data-side]").innerHTML = card("近 7 日归寝率", chart.line({ labels: dates.slice().reverse().map(d => d.slice(5)), series: [{ name: "归寝率", data: [99.1, 99.3, 99.0, 99.4, 99.2, 99.3, 99.2] }], height: 180, unit: "%" })) +
          `<div class="mt12">${card("门禁同步记录", `<div class="col" style="gap:0;">${SYNC.slice(0, 6).map(s => `<div class="row between" style="padding:8px 0;border-bottom:1px dashed var(--line-2);font-size:13px;"><span class="num">${s.time}</span><span class="muted">${fmt(s.count)} 条</span>${tag(s.result, "ok")}</div>`).join("")}</div>`)}</div>`;
      };
      retData(); renderKpi();
      let tbl;
      const reload = () => { tbl && tbl.reload(); renderKpi(); };
      const handle = r => {
        if (r.alertId) { const a = DOMAIN.ALERTS.find(x => x.id === r.alertId); if (a) return PC.openAlert(a, null, reload); }
        if (r.type === "未归" && r.status === "todo") {
          confirm(`为 <b>${esc(r.name)}</b>（${esc(r.room)}）生成「未归寝」预警并进入派发流程？`, () => {
            const a = { id: "YJ" + (20261204100 + DOMAIN.ALERTS.length), level: "high", type: "未归寝", title: `${r.room.split("-")[0]} ${r.name} 22:30 无假条未归寝`, target: r.name, targetNo: r.no, cls: r.cls, dept: r.dept, source: "智威宿舍门禁", time: `${r.date} 22:30`, status: "todo", owner: "" };
            DOMAIN.ALERTS.unshift(a); r.alertId = a.id;
            STORE.log(ME, "生成未归寝预警", `${a.id} ${r.name}`); STORE.emit("alert:update", { alert: a });
            reload(); PC.openAlert(a, null, reload);
          }, { okText: "生成预警" });
          return;
        }
        const f = [{ key: "note", label: "核实情况", type: "textarea", full: true, required: true, value: r.note }];
        modal({ title: `核实 · ${r.name}`, body: desc([["宿舍", r.room], ["类型", r.type], ["门禁记录", r.swipe], ["假条", r.leave]]) + `<div class="mt12">${form(f)}</div>`, footer: r.status === "closed" ? [{ text: "关闭" }] : [{ text: "取消" }, { text: "确认核实", type: "primary", onClick: m => { const v = readForm(m.body, f); if (!v) return false; r.note = v.note; r.status = "closed"; STORE.log(ME, "核实归寝异常", `${r.id} ${r.name}`); toast("已核实", "ok"); reload(); } }] });
      };
      UI.tabs(el.querySelector("[data-tabs]"), [
        { key: "list", label: "未归 / 晚归名单", render: bd => {
          tbl = table(bd, {
            rowKey: "id", dataFn: all,
            filters: [
              { key: "date", label: "日期", type: "select", options: dates, placeholder: "近 7 日", width: 130 },
              { key: "type", label: "类型", type: "select", options: ["未归", "晚归"], width: 90 },
              { key: "q", placeholder: "姓名 / 班级 / 宿舍", match: (r, v) => (r.name + r.cls + r.room).includes(v), width: 150 }
            ],
            columns: [
              { title: "日期", render: r => `<span class="num">${r.date.slice(5)}</span>` },
              { title: "类型", render: r => tag(r.type, r.type === "未归" ? "danger" : "warn") },
              { title: "学生", render: r => `<span class="dm-link" data-profile="${esc(r.no)}">${esc(r.name)}</span>` },
              { title: "班级", render: r => esc(r.cls) },
              { title: "宿舍床位", render: r => esc(r.room) },
              { title: "最后刷卡", render: r => `<span class="num">${esc(r.swipe)}</span>` },
              { title: "假条", render: r => r.leave === "无" ? tag("无", "danger") : tag(r.leave) },
              { title: "状态", render: r => { const s = retStatus(r); return tag(s[0], s[1]); } },
              { title: "操作", cls: "c-ops", render: r => ops([{ op: "h", text: r.alertId ? "处置预警" : r.type === "未归" && r.status === "todo" ? "生成预警" : r.status === "todo" ? "核实" : "查看" }]) }
            ],
            onRowClick: handle, onOp: (op, r) => handle(r)
          });
          if (!all().some(r => r.date === dates[0])) {} else tbl.setFilter("date", dates[0]);
          UI.on(bd, "click", "[data-profile]", (e, b) => PC.go("stu/profile", { no: b.dataset.profile }));
        } },
        { key: "cls", label: "按班级统计", render: bd => {
          const rows = {}; all().forEach(r => { const x = rows[r.cls] = rows[r.cls] || { cls: r.cls, dept: r.dept, late: 0, miss: 0 }; r.type === "晚归" ? x.late++ : x.miss++; });
          table(bd, { rowKey: "cls", data: Object.values(rows).sort((a, b) => b.miss * 3 + b.late - a.miss * 3 - a.late), columns: [
            { title: "班级", key: "cls" }, { title: "专业部", key: "dept" },
            { title: "晚归人次", align: "center", render: r => `<span class="num">${r.late}</span>` },
            { title: "未归人次", align: "center", render: r => `<span class="num" style="color:${r.miss ? "var(--danger)" : "inherit"}">${r.miss}</span>` },
            { title: "德育影响", render: r => r.miss ? `<span class="muted">无假条夜不归宿 -10 分 / 人次</span>` : `<span class="muted">—</span>` }
          ] });
        } }
      ]);
      UI.on(el, "click", "[data-sync]", () => {
        const rec = { time: nowStr(), count: 3884, result: "成功", by: ME };
        SYNC.unshift(rec); STORE.log(ME, "手动同步门禁归寝数据", `智威门禁 ${rec.count} 条`);
        toast(`已同步智威门禁刷卡记录 ${fmt(rec.count)} 条，比对假条完成`, "ok"); renderKpi();
      });
      UI.on(el, "click", "[data-exp]", () => exp("归寝考勤异常名单"));
    }
  });

  // ---------- 优秀宿舍评比 ----------
  const BEST_ST = { cand: ["候选", ""], pub: ["公示中", "brand"], award: ["已授牌", "ok"] };
  let BEST = null;
  const CYCLES = ["2026年11月", "2026年10月", "2026年09月"];
  function bestData() {
    if (BEST) return BEST;
    build(); const rng = makeRng(8899); BEST = [];
    const keys = rng.shuffle(Object.keys(ROOMS));
    CYCLES.forEach((cy, ci) => {
      const picks = keys.slice(ci * 20, ci * 20 + 20); if (ci === 0) picks[3] = "5栋402";
      picks.map(k => {
        const r = ROOMS[k]; const check = +(rng.int(905, 995) / 10).toFixed(1); const vio = rng.weighted([[0, 7], [1, 2], [2, 1]]); const ret = +(rng.int(985, 1000) / 10).toFixed(1);
        return { id: `YX${ci}${k}`, cycle: cy, room: k, bld: r.bld, cls: r.cls, dept: r.dept, leader: r.leader, check, vio, ret, total: +(check * .6 + ret * .3 + (10 - vio * 3)).toFixed(1) };
      }).sort((a, b) => b.total - a.total).forEach((x, i) => { x.rank = i + 1; x.status = ci === 0 ? (i < 10 ? "cand" : "cand") : (i < 10 ? "award" : "cand"); BEST.push(x); });
    });
    return BEST;
  }
  PC.page("dorm/best", {
    render(el) {
      const all = () => PC.scopeFilter(bestData());
      el.innerHTML = `${PC.header({ title: "优秀宿舍", desc: "按月评比：查寝均分 60% + 归寝率 30% + 违纪扣减，排名前 10 的宿舍公示 3 个工作日后授牌", actions: `<button class="btn" data-exp>${icon("download-2-line")}导出</button><button class="btn primary" data-new>${icon("add-line")}发起评比</button>` })}<div data-kpi></div><div class="card" data-tbl></div>`;
      const renderKpi = () => { const a = all(); const cur = a.filter(r => r.cycle === CYCLES[0]); el.querySelector("[data-kpi]").innerHTML = kpis([
        { label: "本期候选", value: cur.length, unit: "间", icon: "hotel-bed-line", foot: CYCLES[0] },
        { label: "公示中", value: cur.filter(r => r.status === "pub").length, unit: "间", icon: "megaphone-line" },
        { label: "累计授牌", value: a.filter(r => r.status === "award").length, unit: "间", icon: "award-line", foot: "本学期" },
        { label: "候选平均分", value: cur.length ? (cur.reduce((s, r) => s + r.total, 0) / cur.length).toFixed(1) : "—", unit: "分", icon: "star-line" }
      ], 4); };
      renderKpi();
      const setSt = (rows, st) => { rows.forEach(r => (r.status = st)); STORE.log(ME, st === "pub" ? "公示优秀宿舍" : "优秀宿舍授牌", `${rows.length} 间`); toast(st === "pub" ? `已公示 ${rows.length} 间，公示期 3 个工作日` : `已授牌 ${rows.length} 间，通知已推送至班主任`, "ok"); t.reload(); renderKpi(); };
      const open = r => { const room = ROOMS[r.room]; const d = drawer({
        title: `优秀宿舍 · ${r.room}`, width: 760,
        body: `<div class="row" style="gap:8px;margin-bottom:12px;">${tag(r.cycle, "brand")}${tag("第 " + r.rank + " 名", r.rank <= 10 ? "accent" : "")}${tag(BEST_ST[r.status][0], BEST_ST[r.status][1])}</div>
          ${desc([["宿舍", r.room], ["班级", esc(r.cls)], ["专业部", esc(r.dept)], ["宿舍长", esc(r.leader)], ["查寝均分", r.check], ["归寝率", r.ret + "%"], ["违纪次数", r.vio], ["综合得分", `<b class="dm-score">${r.total}</b>`]])}
          <div class="mt12">${card("近 4 次查寝", chart.line({ labels: room.checks.map(c => c.date.slice(5)).reverse(), series: [{ name: "得分", data: room.checks.map(c => c.total).reverse() }], height: 160 }))}</div>
          <div class="mt12">${card("宿舍成员", `<div class="row wrap" style="gap:12px;">${room.beds.filter(b => !b.empty).map(b => `<span>${b.bed}号床 ${profileLink(b)}</span>`).join("")}</div>`)}</div>`,
        footer: r.status === "cand" ? [{ text: "取消" }, { text: "公示", type: "primary", onClick: () => setSt([r], "pub") }] : r.status === "pub" ? [{ text: "取消" }, { text: "授牌", type: "primary", onClick: () => setSt([r], "award") }] : [{ text: "关闭" }]
      }); UI.on(d.el, "click", "[data-profile]", (e, b) => { d.close(); PC.go("stu/profile", { no: b.dataset.profile }); }); };
      const t = table(el.querySelector("[data-tbl]"), {
        rowKey: "id", dataFn: all, selectable: true,
        filters: [
          { key: "cycle", label: "评比周期", type: "select", options: CYCLES, width: 130 },
          { key: "bld", label: "楼栋", type: "select", options: BLDS.map(b => ({ value: b.no, label: b.name })), match: (r, v) => r.bld === +v, width: 90 },
          { key: "status", label: "状态", type: "select", options: Object.keys(BEST_ST).map(k => ({ value: k, label: BEST_ST[k][0] })), width: 100 }
        ],
        batchActions: [{ text: "公示", icon: "megaphone-line", onClick: (rows, api) => { setSt(rows.filter(r => r.status === "cand"), "pub"); api.clearSelection(); } }, { text: "授牌", icon: "award-line", onClick: (rows, api) => { setSt(rows.filter(r => r.status === "pub"), "award"); api.clearSelection(); } }],
        columns: [
          { title: "排名", width: 60, align: "center", render: r => `<b class="num" style="color:${r.rank <= 3 ? "var(--accent)" : "inherit"}">${r.rank}</b>` },
          { title: "周期", render: r => esc(r.cycle) },
          { title: "宿舍", render: r => `<b>${r.room}</b>` },
          { title: "班级", render: r => esc(r.cls) },
          { title: "宿舍长", render: r => esc(r.leader) },
          { title: "查寝均分", align: "center", render: r => `<span class="num">${r.check}</span>` },
          { title: "归寝率", align: "center", render: r => `<span class="num">${r.ret}%</span>` },
          { title: "违纪", align: "center", render: r => `<span class="num">${r.vio}</span>` },
          { title: "综合分", align: "center", render: r => `<b class="dm-score">${r.total}</b>` },
          { title: "状态", render: r => tag(BEST_ST[r.status][0], BEST_ST[r.status][1]) }
        ],
        onRowClick: open
      });
      t.setFilter("cycle", CYCLES[0]);
      const fields = [
        { key: "cycle", label: "评比周期", type: "select", required: true, options: ["2026年12月"] },
        { key: "quota", label: "授牌名额", type: "number", required: true, value: 10 },
        { key: "line", label: "查寝均分门槛", type: "number", value: 90 },
        { key: "vio", label: "违纪一票否决", type: "radio", options: ["是", "否"], value: "是" },
        { key: "desc", label: "评比说明", type: "textarea", full: true, value: "按《学生宿舍管理办法》第十二条执行，查寝均分 60%、归寝率 30%、违纪扣减。" }
      ];
      UI.on(el, "click", "[data-new]", () => drawer({ title: "发起优秀宿舍评比", width: 560, body: form(fields), footer: [{ text: "取消" }, { text: "发起", type: "primary", onClick: dd => { const v = readForm(dd.body, fields); if (!v) return false; STORE.log(ME, "发起优秀宿舍评比", `${v.cycle} 名额 ${v.quota}`); toast(`已发起 ${v.cycle} 评比，月末自动汇总查寝与归寝数据生成候选名单`, "ok"); } }] }));
      UI.on(el, "click", "[data-exp]", () => exp("优秀宿舍评比结果"));
    }
  });
})();
