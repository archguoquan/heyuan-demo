/* =========================================================
   PC · 实习就业（主线 B：一个实习批次的全过程）
   实习批次 → 企业库 / 企业详情 → 岗位库 → 三方协议 → 过程管理（打卡围栏 / 周记）
   → AI 风险队列（周记命中 → 派发指导老师 → 电访 → 结案，与预警中心同步）
   → 实习考评（企业 + 学校按比例合成）→ 就业去向 → 质量报告
   ========================================================= */
(function () {
  "use strict";
  const { icon, esc, tag, kpis, card, table, ops, drawer, modal, desc, timeline, steps, form, readForm, toast, chart, confirm } = UI;
  const { SCHOOL, PERSONS, fmt, makeRng, genName, maskName, maskPhone, CLASSES, DEPTS, pad } = DATA;
  const ME = PERSONS.officer.name;
  const TODAY = DATA.fmtDate(DATA.TODAY);
  const nowStr = () => { const d = new Date(); return `${TODAY} ${pad(d.getHours())}:${pad(d.getMinutes())}`; };
  const DEPT_NAMES = DEPTS.map(d => d.name);
  const shortDept = n => String(n || "").replace("专业部", "");
  const dAgo = (n, h, m) => DATA.fmtDate(DATA.daysAgo(n, h, m), true);

  UI.style("it", `
    .it-g2 { display: grid; grid-template-columns: minmax(0, 1.55fr) minmax(0, 1fr); gap: 12px; }
    .it-g2e { display: grid; grid-template-columns: minmax(0, 1fr) minmax(0, 1fr); gap: 12px; }
    .it-stages { display: grid; grid-template-columns: repeat(5, minmax(0, 1fr)); border: 1px solid var(--line-2); border-radius: var(--r-pc); overflow: hidden; }
    .it-stage { padding: 12px 14px; border-right: 1px solid var(--line-2); cursor: pointer; background: var(--surface); position: relative; }
    .it-stage:last-child { border-right: 0; }
    .it-stage:hover { background: var(--surface-2); }
    .it-stage .k { font-size: 12px; color: var(--fg-2); display: flex; justify-content: space-between; align-items: center; }
    .it-stage .v { font-family: var(--font-num); font-size: 22px; font-weight: 600; margin-top: 4px; font-variant-numeric: tabular-nums; }
    .it-stage .m { font-size: 12px; color: var(--fg-3); margin-top: 2px; }
    .it-stage.cur { box-shadow: inset 0 -3px 0 var(--brand); }
    .it-stage.cur .v { color: var(--brand); }
    .it-journal { background: var(--surface-2); border: 1px solid var(--line-2); border-left: 3px solid var(--accent); border-radius: var(--r-pc); padding: 12px 16px; line-height: 2; font-size: 14px; }
    .it-journal mark.hit b { font-weight: 600; }
    .it-journal.prev { border-left-color: var(--fg-4); color: var(--fg-2); }
    .it-hit { display: flex; gap: 10px; align-items: flex-start; padding: 8px 0; border-bottom: 1px dashed var(--line-2); font-size: 13px; }
    .it-hit:last-child { border-bottom: 0; }
    .it-hit .tag { flex: none; }
    .it-fence { background: #F8F9FB; border: 1px solid var(--line-2); border-radius: var(--r-pc); overflow: hidden; }
    .it-fence svg { display: block; width: 100%; height: auto; }
    .it-fence text { font-family: var(--font); font-size: 11px; fill: var(--fg-3); }
    .it-fence .lb { font-size: 12px; fill: var(--fg-2); }
    .it-ratio { display: flex; align-items: center; gap: 10px; flex-wrap: wrap; font-size: 13px; }
    .it-ratio .input { width: 72px; text-align: right; }
    .it-rbar { display: flex; height: 8px; border-radius: 2px; overflow: hidden; width: 240px; background: var(--line-2); }
    .it-rbar i { display: block; height: 100%; }
    .it-items { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 0 24px; font-size: 13px; }
    .it-items > div { display: flex; justify-content: space-between; align-items: center; border-bottom: 1px dashed var(--line-2); padding: 7px 0; gap: 8px; }
    .it-items .input { width: 72px; height: 28px; text-align: right; }
    .it-score { font-family: var(--font-num); font-size: 28px; font-weight: 600; color: var(--brand); line-height: 1.1; }
    .it-sum { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); border: 1px solid var(--line-2); border-radius: var(--r-pc); }
    .it-sum > div { padding: 12px 16px; border-right: 1px solid var(--line-2); }
    .it-sum > div:last-child { border-right: 0; }
    .it-sum span { font-size: 12px; color: var(--fg-3); }
    .it-side { display: grid; grid-template-columns: 300px minmax(0, 1fr); gap: 12px; align-items: start; }
    .it-chk-list { display: flex; flex-direction: column; gap: 8px; font-size: 13px; }
    .it-rp-kpi { display: grid; grid-template-columns: repeat(5, 1fr); border: 1px solid var(--line); margin: 10px 0; }
    .it-rp-kpi div { padding: 10px 6px; text-align: center; border-right: 1px solid var(--line); }
    .it-rp-kpi div:last-child { border-right: 0; }
    .it-rp-kpi b { display: block; font-family: var(--font-num); font-size: 22px; color: var(--brand); line-height: 1.3; }
    .it-rp-kpi span { font-size: 12px; color: var(--fg-3); }
    .report-paper p { margin: 6px 0; text-indent: 2em; }
    .report-paper table.rp-tbl { width: 100%; border-collapse: collapse; font-size: 13px; margin: 8px 0; line-height: 1.5; }
    .report-paper .rp-tbl th, .report-paper .rp-tbl td { border: 1px solid var(--line); padding: 6px 10px; text-align: center; }
    .report-paper .rp-tbl th { background: var(--surface-2); font-weight: 600; }
    .report-paper .rp-fig { font-size: 12px; color: var(--fg-3); text-align: center; margin: 2px 0 8px; }
    .report-paper .rp-sign { text-align: right; margin-top: 36px; }
    .report-paper ol { margin: 6px 0; padding-left: 2.4em; }
    .it-donut { display: flex; align-items: center; gap: 28px; justify-content: center; padding: 6px 0; }
    .it-donut .legend { flex-direction: column; gap: 8px; }
    .it-doc { display: flex; align-items: center; gap: 12px; padding: 10px 0; border-bottom: 1px dashed var(--line-2); font-size: 13px; }
    .it-doc:last-child { border-bottom: 0; }
    .it-doc .ico-box { width: 34px; height: 34px; border-radius: var(--r-pc); background: var(--brand-50); color: var(--brand); display: grid; place-items: center; font-size: 17px; flex: none; }
    .it-banner { display: flex; align-items: center; gap: 10px; padding: 10px 14px; border: 1px solid var(--brand-100); background: var(--brand-50); border-radius: var(--r-pc); font-size: 13px; color: var(--brand-deep); }
    .it-pills { display: inline-flex; align-items: center; gap: 3px; flex-wrap: nowrap; }
    .it-pill { display: inline-flex; align-items: center; gap: 2px; height: 20px; padding: 0 6px; border-radius: 3px; font-size: 11px; border: 1px solid var(--line-2); background: var(--surface-2); color: var(--fg-3); white-space: nowrap; }
    .it-pill.ok { background: var(--ok-50); color: var(--ok); border-color: #CDE6D7; }
    .it-pill.cur { background: var(--accent-50); color: var(--accent); border-color: #F7D6B8; font-weight: 600; }
    .it-pill.err { background: var(--danger-50); color: var(--danger); border-color: #F1CCC8; }
    .it-pill-sep { color: var(--fg-4); font-size: 11px; }
    /* 校企通讯录与群聊工作台 */
    .cm-wrap { display: grid; grid-template-columns: 400px minmax(0, 1fr); min-height: 550px; background: var(--surface); border: 1px solid var(--line-2); border-radius: var(--r-pc); overflow: hidden; }
    .cm-left { border-right: 1px solid var(--line-2); display: flex; flex-direction: column; min-width: 0; background: #FAFBFD; }
    .cm-ltabs { display: grid; grid-template-columns: 1fr 1fr; border-bottom: 1px solid var(--line-2); background: var(--surface); }
    .cm-ltabs button { height: 42px; border: 0; background: none; font-size: 13px; font-weight: 500; color: var(--fg-2); display: inline-flex; align-items: center; justify-content: center; gap: 6px; border-bottom: 2px solid transparent; cursor: pointer; }
    .cm-ltabs button.on { color: var(--brand); border-bottom-color: var(--brand); font-weight: 600; background: var(--brand-50); }
    .cm-scope-bar { padding: 8px 12px; font-size: 11.5px; color: var(--brand-deep); background: var(--brand-50); border-bottom: 1px solid var(--brand-100); display: flex; align-items: center; gap: 6px; line-height: 1.45; }
    .cm-scope-bar.stu { background: var(--accent-50); color: var(--accent-600); border-bottom-color: #F7D6B8; }
    .cm-search-box { padding: 10px 12px 8px; background: var(--surface); border-bottom: 1px solid var(--line-2); display: flex; flex-direction: column; gap: 8px; }
    .cm-search-in { display: flex; align-items: center; gap: 6px; height: 32px; padding: 0 10px; border: 1px solid var(--line); border-radius: 4px; background: var(--surface); }
    .cm-search-in input { flex: 1; border: 0; outline: none; font-size: 12.5px; background: none; min-width: 0; }
    .cm-cats { display: flex; flex-wrap: wrap; gap: 5px; }
    .cm-cat { height: 24px; padding: 0 9px; border-radius: 12px; border: 1px solid var(--line); background: var(--surface); color: var(--fg-2); font-size: 11.5px; cursor: pointer; display: inline-flex; align-items: center; gap: 4px; }
    .cm-cat.on { border-color: var(--brand); background: var(--brand); color: #fff; }
    .cm-list { flex: 1; overflow-y: auto; max-height: 440px; padding: 8px 10px; display: flex; flex-direction: column; gap: 6px; }
    .cm-sec-t { font-size: 11.5px; font-weight: 600; color: var(--fg-3); padding: 6px 4px 2px; display: flex; align-items: center; justify-content: space-between; }
    .cm-row { display: flex; align-items: center; gap: 10px; padding: 9px 10px; border-radius: 6px; border: 1px solid var(--line-2); background: var(--surface); transition: border-color .15s; }
    .cm-row:hover { border-color: var(--brand-200); }
    .cm-ava { width: 34px; height: 34px; border-radius: 50%; background: var(--brand-50); color: var(--brand); display: grid; place-items: center; font-size: 13.5px; font-weight: 600; flex: none; }
    .cm-ava.mgr { background: #EDF3FF; color: #1D4ED8; }
    .cm-ava.ent { background: var(--accent-50); color: var(--accent-600); }
    .cm-ava.grp { border-radius: 8px; background: var(--brand); color: #fff; font-size: 16px; }
    .cm-info { flex: 1; min-width: 0; }
    .cm-info b { display: block; font-size: 13px; font-weight: 600; color: var(--fg); line-height: 1.3; }
    .cm-info .sub { font-size: 11.5px; color: var(--fg-3); margin-top: 2px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
    .cm-info .tel { font-size: 11px; color: var(--fg-2); margin-top: 2px; font-family: var(--font-num); display: inline-flex; align-items: center; gap: 3px; }
    .cm-ops { display: inline-flex; gap: 4px; flex: none; }
    .cm-op { height: 26px; padding: 0 8px; border-radius: 4px; border: 1px solid var(--line); background: var(--surface); color: var(--fg-2); font-size: 11.5px; display: inline-flex; align-items: center; gap: 3px; cursor: pointer; white-space: nowrap; }
    .cm-op:hover { border-color: var(--brand); color: var(--brand); }
    .cm-op.chat { border-color: var(--brand-200); background: var(--brand-50); color: var(--brand); }
    .cm-op.chat:hover { background: var(--brand); color: #fff; border-color: var(--brand); }
    .cm-cls-card { display: flex; align-items: center; gap: 10px; padding: 10px 11px; border-radius: 6px; border: 1px solid var(--line-2); background: var(--surface); cursor: pointer; }
    .cm-cls-card:hover { border-color: var(--brand); background: var(--brand-50); }
    .cm-th { width: 100%; text-align: left; display: flex; align-items: center; gap: 10px; padding: 10px; border-radius: 6px; border: 1px solid var(--line-2); background: var(--surface); cursor: pointer; }
    .cm-th:hover { border-color: var(--brand-200); }
    .cm-th.on { border-color: var(--brand); background: var(--brand-50); }
    .cm-right { display: flex; flex-direction: column; min-width: 0; background: var(--surface); }
    .cm-chat-hd { padding: 12px 16px; border-bottom: 1px solid var(--line-2); display: flex; align-items: center; justify-content: space-between; gap: 10px; background: var(--surface); }
    .cm-chat-bd { flex: 1; overflow-y: auto; max-height: 390px; padding: 14px 16px; display: flex; flex-direction: column; gap: 10px; background: #F7F9FC; }
    .cm-bub { align-self: flex-start; max-width: 78%; padding: 9px 12px; border-radius: 8px; background: var(--surface); border: 1px solid var(--line-2); font-size: 13px; line-height: 1.6; }
    .cm-bub.mine { align-self: flex-end; background: var(--brand-50); border-color: var(--brand-200); }
    .cm-bub.sys { align-self: center; max-width: 90%; padding: 4px 12px; border-radius: 12px; background: var(--muted-50); border: 0; font-size: 11.5px; color: var(--fg-3); text-align: center; }
    .cm-chat-ft { padding: 10px 14px; border-top: 1px solid var(--line-2); background: var(--surface); display: flex; flex-direction: column; gap: 8px; }
    .cm-quick { display: flex; flex-wrap: wrap; gap: 6px; }
    .cm-quick button { height: 24px; padding: 0 9px; border-radius: 12px; border: 1px solid var(--line-2); background: var(--surface-2); color: var(--fg-2); font-size: 11.5px; cursor: pointer; }
    .cm-quick button:hover { border-color: var(--brand-200); color: var(--brand); background: var(--brand-50); }
    .cm-view-sw { display: inline-flex; align-items: center; padding: 2px; border-radius: 6px; background: var(--surface-2); border: 1px solid var(--line); flex: none; }
    .cm-view-sw button { height: 28px; padding: 0 11px; border: 0; border-radius: 4px; background: none; font-size: 12.5px; color: var(--fg-2); cursor: pointer; white-space: nowrap; flex: none; display: inline-flex; align-items: center; gap: 4px; }
    .cm-view-sw button.on { background: var(--brand); color: #fff; font-weight: 500; }
  `);

  function bindStore(el, evts, fn) {
    const offs = evts.map(ev => STORE.on(ev, p => {
      if (!el.isConnected) { offs.forEach(o => o()); return; }
      fn(ev, p);
    }));
  }

  // =========================================================
  // 数据生成（固定种子）
  // =========================================================
  const IND_DEPT = {
    "智能制造": ["智能制造专业部"], "机械制造": ["智能制造专业部"], "电子信息": ["电子信息专业部"], "电子制造": ["电子信息专业部", "智能制造专业部"],
    "汽车服务": ["交通旅游专业部"], "新能源汽车": ["交通旅游专业部", "智能制造专业部"], "酒店旅游": ["交通旅游专业部"], "餐饮服务": ["交通旅游专业部"],
    "现代物流": ["商务管理专业部"], "电子商务": ["商务管理专业部"], "财税服务": ["商务管理专业部"], "学前教育": ["艺术教育专业部"],
    "健康养老": ["艺术教育专业部"], "装饰设计": ["艺术教育专业部"], "服装制造": ["艺术教育专业部"]
  };
  const IND_POST = {
    "智能制造": ["数控车床操作工", "加工中心操作员", "质检员", "工艺技术员"], "机械制造": ["数控磨床操作工", "装配钳工", "质检员"],
    "电子信息": ["网络运维助理", "服务器装调员", "测试技术员"], "电子制造": ["SMT 操作员", "电子装配工", "AOI 检测员", "焊接工"],
    "汽车服务": ["机电维修学徒", "售后服务顾问", "钣喷学徒"], "新能源汽车": ["电池包装配工", "整车检测员", "新能源维修学徒"],
    "酒店旅游": ["前厅接待", "餐饮服务员", "客房服务员"], "餐饮服务": ["中餐厨师助理", "面点学徒", "楼面服务员"],
    "现代物流": ["仓储管理员", "分拣调度员"], "电子商务": ["电商客服", "直播运营助理", "商品运营助理"], "财税服务": ["会计助理", "出纳助理"],
    "学前教育": ["保育员", "配班教师助理"], "健康养老": ["养老护理员", "康养服务助理"], "装饰设计": ["设计助理", "施工员助理"], "服装制造": ["制版助理", "缝纫工艺员"]
  };
  const RATING = { A: ["A 级", "ok"], B: ["B 级", "brand"], C: ["C 级", "warn"], D: ["D 级", "danger"], "未评级": ["未评级", ""] };
  const rng = makeRng(20270601);

  // ---- 企业库：DOMAIN.COMPANIES（15 家重点）+ 生成至 SCHOOL.partnerCompanies，在岗人数合计 = SCHOOL.internsOnDuty ----
  const BASE = DOMAIN.COMPANIES;
  const GEN_IND = [["智能制造", 14], ["机械制造", 8], ["电子制造", 14], ["电子信息", 10], ["汽车服务", 12], ["新能源汽车", 6], ["酒店旅游", 9], ["餐饮服务", 7], ["现代物流", 8], ["电子商务", 9], ["财税服务", 4], ["学前教育", 6], ["健康养老", 3], ["装饰设计", 3], ["服装制造", 3]];
  const HEADS = [["河源市", "源城区"], ["河源市", "河源高新区"], ["河源市", "江东新区"], ["东源县", "东源县"], ["龙川县", "龙川县"], ["紫金县", "紫金县"], ["和平县", "和平县"], ["连平县", "连平县"], ["深圳市", "深圳"], ["东莞市", "东莞"], ["惠州市", "惠州"], ["广州市", "广州"]];
  const CORES = "恒通 粤兴 万德 宏远 华强 创智 鑫源 中科 绿城 佳和 锦辉 东江 新丰 丰源 龙腾 嘉信 明阳 瑞丰 联创 正业 安达 永泰 天润 骏达 汇隆 长盈 普瑞 德信 众诚 金桥".split(" ");
  const TAILS = {
    "智能制造": ["精密机械", "数控设备", "自动化科技", "智能装备"], "机械制造": ["五金制品", "模具", "机电设备"], "电子制造": ["电子", "电子科技", "光电科技"],
    "电子信息": ["信息技术", "通信技术", "网络科技"], "汽车服务": ["汽车销售服务", "汽车维修服务", "汽车贸易"], "新能源汽车": ["新能源汽车服务", "动力电池"],
    "酒店旅游": ["酒店管理", "大酒店", "旅游发展"], "餐饮服务": ["餐饮管理", "饮食服务"], "现代物流": ["供应链管理", "物流", "仓储服务"],
    "电子商务": ["电子商务", "网络科技", "文化传媒"], "财税服务": ["财税咨询", "会计服务"], "学前教育": ["幼儿园", "教育咨询"],
    "健康养老": ["养老服务中心", "康养服务"], "装饰设计": ["装饰工程", "建筑装饰设计"], "服装制造": ["服饰", "制衣"]
  };
  const GEN = [];
  (function () {
    const used = new Set(BASE.map(c => c.name));
    const n = SCHOOL.partnerCompanies - BASE.length;
    const target = SCHOOL.internsOnDuty - BASE.reduce((s, c) => s + c.interns, 0);
    for (let i = 0; i < n; i++) {
      const ind = rng.weighted(GEN_IND); let name, head;
      do { const t = rng.pick(TAILS[ind]); head = rng.pick(HEADS); name = head[0] + rng.pick(CORES) + t + (/幼儿园|中心$/.test(t) ? "" : "有限公司"); } while (used.has(name));
      used.add(name);
      GEN.push({ id: "QY" + String(BASE.length + i + 1).padStart(3, "0"), name, industry: ind, area: head[1], interns: rng.int(4, 18), rating: rng.weighted([["A", 30], ["B", 55], ["C", 15]]), risk: 0, contact: maskName(genName(rng)), phone: maskPhone(rng) });
    }
    let diff = target - GEN.reduce((s, c) => s + c.interns, 0), k = 0;
    while (diff !== 0 && k < 100000) { const c = GEN[k % GEN.length]; if (diff > 0) { c.interns++; diff--; } else if (c.interns > 3) { c.interns--; diff++; } k++; }
    GEN.forEach(c => (c.agreement = c.interns));
  })();
  const COMPANIES = BASE.concat(GEN);
  const INSURERS = ["中国人民财产保险股份有限公司河源市分公司", "中国平安财产保险股份有限公司河源中心支公司", "中国太平洋财产保险股份有限公司河源中心支公司"];
  const AREA_CODE = a => a.includes("深圳") ? "440300" : a.includes("东莞") ? "441900" : a.includes("惠州") ? "441300" : a.includes("广州") ? "440100" : "441600";
  COMPANIES.forEach((c, i) => {
    const r = makeRng(9100 + i);
    c.depts = c.depts || IND_DEPT[c.industry] || ["智能制造专业部"];
    if (!c.credit) c.credit = "91" + AREA_CODE(c.area) + "MA" + Array.from({ length: 7 }, () => "0123456789ABCDEFGHJKLMNPQRTUWXY"[r.int(0, 30)]).join("") + "0123456789X"[r.int(0, 10)];
    c.scale = c.scale || (c.interns > 60 ? "1000 人以上" : c.interns > 30 ? "300–999 人" : c.interns > 12 ? "100–299 人" : "50–99 人");
    c.since = c.since || 2014 + r.int(0, 10);
    c.legal = c.legal || maskName(genName(r));
    c.capital = c.capital || r.pick([200, 500, 1000, 3000, 5000, 10000]) + " 万元";
    c.insurer = c.insurer || r.pick(INSURERS);
    c.policy = c.policy || "PZAB2026" + AREA_CODE(c.area) + String(r.int(10000, 99999));
    c.licExpire = c.licExpire || (i % 9 === 4 ? `2027-01-${pad(r.int(5, 28))}` : `${r.pick([2027, 2028, 2029])}-${pad(r.int(1, 12))}-${pad(r.int(1, 28))}`);
    c.address = c.address || `${c.area}${r.pick(["兴业大道", "科技三路", "工业园二路", "沿江东路", "创业大道", "长安路"])} ${r.int(8, 268)} 号`;
    const ms = ["主管", "工程师", "师傅", "经理", "组长"];
    c.mentors = c.mentors || Array.from({ length: 1 + Math.min(3, Math.floor(c.interns / 14)) }, () => r.pick(DATA.genName(r).split("")) + r.pick(ms));
    if (c.name === PERSONS.mentor.company) c.mentors[0] = PERSONS.mentor.name;
    const sc = { A: [90, 97], B: [80, 89], C: [70, 79], D: [55, 69] };
    c.hist = c.hist || [2023, 2024, 2025].filter(y => y >= c.since).map(y => { const rt = r.weighted([[c.rating, 6], ["A", 2], ["B", 3]]); return { year: y + " 年度", rating: rt, score: r.int(...sc[rt]), sat: r.int(86, 98), by: "招生与就业指导科" }; });
    c.visits = c.visits || Array.from({ length: r.int(1, 3) }, (_, k) => ({ time: dAgo(8 + k * 21 + r.int(0, 6), r.int(9, 16), r.int(0, 59)), text: `${r.pick(["指导教师", "就业科", "专业部主任"])}到企业巡访：${r.pick(["查看实习岗位与住宿条件，学生反馈良好", "与企业人事核对考勤与报酬发放", "检查劳动防护用品配备情况", "与企业导师交流学生技能提升情况"])}` }));
    c.logs = c.logs || [];
  });
  const companyById = id => COMPANIES.find(c => c.id === id);
  const companyByName = n => COMPANIES.find(c => c.name === n);

  // ---- 实习生：2024 级班级，共 SCHOOL.internsOnDuty 人 ----
  const G24 = CLASSES.filter(c => c.grade === "2024级");
  const CLS_BY_DEPT = {}; G24.forEach(c => (CLS_BY_DEPT[c.dept] = CLS_BY_DEPT[c.dept] || []).push(c));
  const TEACHER_OF = {}; const rt = makeRng(3131);
  G24.forEach(c => (TEACHER_OF[c.name] = maskName(genName(rt))));
  TEACHER_OF["24电子1班"] = "邓*"; TEACHER_OF["24数控1班"] = "钟*文"; TEACHER_OF["24汽修1班"] = "梁*文";
  const INTERNS = [];
  (function () {
    const ri = makeRng(5150); let seq = 0;
    COMPANIES.forEach(c => {
      for (let k = 0; k < c.interns; k++) {
        const dept = ri.pick(c.depts.filter(d => CLS_BY_DEPT[d])); const cl = ri.pick(CLS_BY_DEPT[dept]);
        const full = genName(ri);
        const entDone = ri.chance(0.92), schDone = ri.chance(0.86);
        INTERNS.push({
          id: "SX" + (270001 + seq++), no: "2024" + String(DEPT_NAMES.indexOf(dept) + 1).padStart(2, "0") + String(ri.int(1000, 9999)), name: maskName(full), gender: ri.chance(0.6) ? "男" : "女",
          cls: cl.name, dept, major: cl.major, companyId: c.id, company: c.name, post: ri.pick(IND_POST[c.industry] || ["实习员"]), mentor: ri.pick(c.mentors), teacher: TEACHER_OF[cl.name],
          start: ri.pick(["2026-09-07", "2026-09-07", "2026-09-14", "2026-10-08"]), salary: ri.int(26, 42) * 100, checkin: ri.int(88, 100), journal: ri.chance(0.935), journals: ri.int(11, 13),
          ent: entDone ? ri.int(70, 97) : null, sch: schDone ? ri.int(70, 96) : null, evalStatus: "", phone: maskPhone(ri),
          agreeNo: "SF2027" + String(seq).padStart(5, "0"), agree: ri.weighted([["已生效", 96], ["变更待审", 2], ["待企业盖章", 1], ["待监护人签字", 1]]),
          status: ri.weighted([["在岗", 97], ["请假", 2], ["换岗审批中", 1]]), lastVisit: dAgo(ri.int(3, 40))
        });
      }
    });
    // 主线人物落位（与 DOMAIN.RISKS、PERSONS 保持一致）
    const seen = new Set();
    DOMAIN.RISKS.forEach(r => {
      if (seen.has(r.no)) return; seen.add(r.no);
      const c = companyByName(r.company); if (!c) return;
      const slot = INTERNS.find(x => x.companyId === c.id && !x.key);
      if (!slot) return;
      const cl = CLASSES.find(x => x.name === r.cls);
      Object.assign(slot, { key: true, no: r.no, name: r.name, cls: r.cls, dept: r.dept, major: cl ? cl.major : slot.major, teacher: TEACHER_OF[r.cls] || slot.teacher });
      if (!TEACHER_OF[r.cls]) TEACHER_OF[r.cls] = slot.teacher;
      if (r.no === PERSONS.student.no) Object.assign(slot, { mentor: PERSONS.mentor.name, post: "加工中心操作员", ent: 94, sch: 92, checkin: 100, journal: true, journals: 13, salary: 3600, entNote: "该生操作规范，五轴加工中心上手快，本月完成 3 组零件质检零差错，服从车间安排。" });
    });
    INTERNS.forEach(i => (i.evalStatus = i.ent == null ? "待企业评" : i.sch == null ? "待学校评" : "已合成"));
  })();
  const entCo = () => (PC.persona && PC.persona().company) || "";
  const entBanner = () => entCo()
    ? `<div class="budget-note">${icon("error-warning-line")}<span>当前为「<b>企业协同账号</b> · ${esc(entCo())}」数据权限视角（仅展示本企业岗位、简历、协议与在岗学生）。<b>预算记录：</b>企业外部账号按需赋权协同维护不在本期预算范围内，日常由学校招就科 / 系部在统一 PC 管理端代维护。</span></div>`
    : "";

  // =========================================================
  // 统一实习学生安排 Excel 批量导入引擎（支持单企业批量导入 + 混合企业批量导入）
  // 暴露为 PC.openInternImport({ mode: "single" | "mixed", companyId, onDone })
  // =========================================================
  function openInternPlacementImport(opts = {}) {
    const mode = opts.mode === "single" ? "single" : "mixed";
    const coLocked = entCo();
    if (mode === "mixed" && coLocked) {
      STORE.log(ME, "拦截越权批量导入", `混合企业学生安排（企业协同账号 ${coLocked} 禁止跨企业导入）`, "已拦截");
      toast("越权拦截：企业协同账号仅允许使用「单企业批量导入」为本企业导入学生，禁止混合多企业导入", "danger");
      return;
    }
    const activeCompanies = COMPANIES.filter(c => c.rating !== "D" && (!coLocked || c.name === coLocked));
    const fixedCo = opts.companyId ? companyById(opts.companyId) : (coLocked ? companyByName(coLocked) : null);
    if (fixedCo && fixedCo.rating === "D") {
      toast(`企业「${fixedCo.name}」当前评级为 D 级（已暂停合作），禁止导入安排实习生`, "danger");
      return;
    }
    const initCo = fixedCo || activeCompanies[0] || COMPANIES[0];
    const allowedStus = PC.perm.allowedStudents();
    const stuPool = (allowedStus.length ? allowedStus : DATA.STUDENTS).slice(0, 12);
    const outStu = DATA.STUDENTS.find(s => PC.perm.allowStudent(s));

    const commitPlacement = (validRows, targetCo, fileName, badCount) => {
      const byCompany = {};
      validRows.forEach((r, idx) => {
        const c = mode === "single" ? targetCo : companyByName(r.company);
        if (!c) return;
        const stu = DATA.STUDENTS.find(s => s.no === r.no);
        const clsName = r.cls || (stu ? stu.cls : (G24[0] ? G24[0].name : "24数控1班"));
        const cl = CLASSES.find(x => x.name === clsName) || {};
        const deptName = (stu && stu.dept) || cl.dept || c.depts[0] || DEPT_NAMES[0];
        const postName = r.post || (IND_POST[c.industry] || ["岗位实习生"])[0];
        const mentorName = r.mentor || (c.mentors && c.mentors[0]) || "企业导师";
        const teacherName = r.teacher || TEACHER_OF[clsName] || cl.headTeacher || "指导教师";
        const sal = +(r.salary) || 3200;
        const startDt = r.start || "2026-12-14";
        const insStr = r.insurance && !/^待/.test(r.insurance) ? `${c.policy || "PZAB2026441600"}（${r.insurance}）` : "";
        const displayName = stu ? stu.name : maskName(r.name);
        const ag = {
          id: "XY" + String(20261210 + DOMAIN.AGREEMENTS.length + idx),
          no: r.no, name: displayName, cls: clsName, dept: deptName,
          company: c.name, jobTitle: postName, mentor: mentorName,
          start: startDt, end: "2027-06-30",
          studentSigned: true, parentSigned: true, companySigned: true, schoolFiled: !!insStr,
          insurance: insStr, status: insStr ? "已生效" : "待招就科备案", createdAt: nowStr()
        };
        DOMAIN.AGREEMENTS.unshift(ag);
        const existing = INTERNS.find(i => i.no === r.no);
        if (existing) {
          const oldCo = companyById(existing.companyId);
          if (oldCo && oldCo.id !== c.id) { oldCo.interns = Math.max(0, oldCo.interns - 1); c.interns++; }
          Object.assign(existing, { companyId: c.id, company: c.name, post: postName, mentor: mentorName, teacher: teacherName, salary: sal, start: startDt, agree: ag.status, status: "在岗" });
        } else {
          c.interns++;
          INTERNS.unshift({
            id: STORE.seq("SX27"), no: r.no, name: displayName, gender: (stu && stu.gender) || "男",
            cls: clsName, dept: deptName, major: (stu && stu.major) || cl.major || "对口专业",
            companyId: c.id, company: c.name, post: postName, mentor: mentorName, teacher: teacherName,
            start: startDt, salary: sal, checkin: 100, journal: true, journals: 0,
            ent: null, sch: null, evalStatus: "待企业评", phone: (stu && stu.phone) || "138****0000",
            agreeNo: ag.id, agree: ag.status, status: "在岗", lastVisit: TODAY
          });
        }
        byCompany[c.name] = (byCompany[c.name] || 0) + 1;
      });
      Object.entries(byCompany).forEach(([cname, cnt]) => {
        const c = companyByName(cname);
        if (c) c.logs.unshift({ time: nowStr(), text: `${ME} 通过 Excel（${mode === "single" ? "单企业批量导入" : "混合企业批量导入"}）安排 ${cnt} 名实习生到岗` });
      });
      const summary = Object.entries(byCompany).map(([k, v]) => `${k.replace(/有限公司|股份/g, "")} ${v} 人`).join("、");
      STORE.log(ME, mode === "single" ? "单企业批量导入实习生" : "混合企业批量导入实习生", `${validRows.length} 人（${summary} · ${fileName}）`, "成功", "学生信息按权限范围校验");
      STORE.emit("agreement:sign", { batch: true, mode, count: validRows.length });
      opts.onDone && opts.onDone({ count: validRows.length, byCompany });
      return `已批量安排 ${validRows.length} 名学生至 ${Object.keys(byCompany).length} 家企业（${summary}）${badCount ? `，跳过 ${badCount} 条异常` : ""}`;
    };

    if (mode === "single") {
      const cols = [
        { key: "no", label: "学号", required: true, width: 120, note: "须为当前权限范围内在校生学号", example: stuPool[0] ? stuPool[0].no : "2024010315" },
        { key: "name", label: "学生姓名", required: true, width: 85, note: "用于人工核对", example: stuPool[0] ? stuPool[0].name : "林*宇", aliases: ["姓名"] },
        { key: "cls", label: "班级", required: true, width: 110, note: "须与学籍班级一致", example: stuPool[0] ? stuPool[0].cls : "24数控1班" },
        { key: "post", label: "实习岗位", width: 135, note: "留空则自动带入目标企业默认岗位", example: (IND_POST[initCo.industry] || ["岗位实习生"])[0], aliases: ["岗位", "岗位名称"] },
        { key: "mentor", label: "企业导师", width: 95, note: "留空则自动带入企业主导师", example: initCo.mentors[0] || "张主管" },
        { key: "teacher", label: "校内指导教师", width: 100, note: "留空则自动带入班级指导教师", example: "钟*文" },
        { key: "salary", label: "月报酬(元)", width: 90, note: "正整数，默认 3200", example: "3600", aliases: ["月薪", "实习报酬"] },
        { key: "start", label: "到岗日期", width: 105, note: "YYYY-MM-DD", example: "2026-12-14", aliases: ["开始日期"] },
        { key: "insurance", label: "实习责任险", width: 90, note: "已投保 / 待投保", example: "已投保" }
      ];
      UI.excelImport({
        title: fixedCo ? `单企业批量导入实习生 · ${fixedCo.name}` : "单企业批量导入实习学生安排",
        fileName: `${(fixedCo || initCo).name.slice(0, 10)}_实习学生批量导入模板`,
        scopeSubject: "单企业实习学生安排",
        desc: "选定 1 家合作企业后批量导入整批到岗学生名单，无需在表格每行重复填写企业名称；自动校验学生学籍权限范围并生成三方协议与在岗记录。",
        extraTop: ex => {
          const curId = (ex && ex.companyId) || initCo.id;
          const curC = companyById(curId) || initCo;
          const postOpts = IND_POST[curC.industry] || ["岗位实习生"];
          return `<div style="padding:10px 12px;border-radius:8px;background:var(--surface-2);border:1px solid var(--line-2);display:flex;align-items:center;gap:12px;flex-wrap:wrap;">
            <span style="font-size:12.5px;font-weight:600;color:var(--fg-2);">${icon("building-line")} 目标实习企业：</span>
            ${fixedCo
              ? `<span class="tag brand">${esc(fixedCo.name)}</span><input type="hidden" data-imp-co value="${esc(fixedCo.id)}">`
              : `<select class="select" data-imp-co data-single-only="1" style="width:280px;">${activeCompanies.map(c => `<option value="${esc(c.id)}" ${c.id === curId ? "selected" : ""}>${esc(c.name)}（${c.rating}级 · ${esc(c.industry)}）</option>`).join("")}</select>`}
            <span class="muted" style="font-size:12px;">默认岗位：<b>${esc(postOpts[0])}</b> · 责任险：${curC.policy === "待投保" ? tag("待投保", "warn") : tag("已投保", "ok")}</span>
          </div>`;
        },
        readExtra: el => {
          const inp = el.querySelector("[data-imp-co]");
          return { companyId: inp ? inp.value : initCo.id };
        },
        columns: cols,
        templateSamples: stuPool.slice(0, 3).map((s, i) => ({
          no: s.no, name: s.name, cls: s.cls,
          post: (IND_POST[initCo.industry] || ["岗位实习生"])[i % (IND_POST[initCo.industry] || ["岗位实习生"]).length],
          mentor: initCo.mentors[0] || "企业导师", teacher: TEACHER_OF[s.cls] || "钟*文",
          salary: String(3400 + i * 200), start: "2026-12-14", insurance: "已投保"
        })),
        demoFileName: `${initCo.name.slice(0, 10)}_2026秋实习生批量安排表.xlsx`,
        demoRows: ex => {
          const c = companyById((ex && ex.companyId) || initCo.id) || initCo;
          const ps = IND_POST[c.industry] || ["岗位实习生"];
          const rows = stuPool.slice(0, 4).map((s, i) => ({
            no: s.no, name: s.name, cls: s.cls, post: ps[i % ps.length],
            mentor: c.mentors[i % c.mentors.length] || "企业导师",
            teacher: TEACHER_OF[s.cls] || "钟*文",
            salary: String(3400 + i * 150), start: "2026-12-14", insurance: "已投保"
          }));
          if (outStu) {
            rows.push({ no: outStu.no, name: outStu.name, cls: outStu.cls, post: ps[0], mentor: c.mentors[0] || "企业导师", teacher: "跨范围测试", salary: "3200", start: "2026-12-14", insurance: "已投保" });
          } else {
            rows.push({ no: "2099999999", name: "异常学号行", cls: stuPool[0] ? stuPool[0].cls : "24数控1班", post: ps[0], mentor: c.mentors[0] || "", teacher: "", salary: "800", start: "2026-12-14", insurance: "已投保" });
          }
          return rows;
        },
        validate(r, { seen }) {
          const errs = [];
          if (r.no) {
            if (seen.has(r.no)) errs.push("表内学号重复");
            else seen.add(r.no);
            const se = PC.perm.allowStudent(r.no);
            if (se) errs.push(se);
          }
          if (r.cls) {
            const ce = PC.perm.allowClass(r.cls);
            if (ce) errs.push(ce);
          }
          if (r.salary && (isNaN(+r.salary) || +r.salary < 1500)) errs.push("月报酬须为不低于 1500 的数字");
          return errs;
        },
        onTemplateDownload: fn => STORE.log(ME, "下载单企业实习生导入模板", fn),
        onCommit(validRows, { fileName, badCount, extra }) {
          const c = companyById((extra && extra.companyId) || initCo.id) || initCo;
          return commitPlacement(validRows, c, fileName, badCount);
        }
      });
      return;
    }

    // 混合企业批量导入（工作台 / 招就科 / 专业部 / 班主任通用）
    const mixCos = activeCompanies.slice(0, 4);
    const cols = [
      { key: "no", label: "学号", required: true, width: 118, note: "须为当前权限范围内在校生学号", example: stuPool[0] ? stuPool[0].no : "2024010315" },
      { key: "name", label: "学生姓名", required: true, width: 82, note: "用于人工核对", example: stuPool[0] ? stuPool[0].name : "林*宇", aliases: ["姓名"] },
      { key: "cls", label: "班级", required: true, width: 105, note: "须与学籍班级一致", example: stuPool[0] ? stuPool[0].cls : "24数控1班" },
      { key: "company", label: "实习企业名称", required: true, width: 185, note: "须为企业库内已准入合作企业全称（支持多企业混合填报）", example: mixCos[0] ? mixCos[0].name : "", aliases: ["实习单位", "企业名称", "企业"] },
      { key: "post", label: "实习岗位", required: true, width: 130, note: "具体实习岗位名称", example: mixCos[0] ? (IND_POST[mixCos[0].industry] || ["岗位实习生"])[0] : "加工中心操作员", aliases: ["岗位", "岗位名称"] },
      { key: "mentor", label: "企业导师", width: 90, note: "留空则取企业主导师", example: mixCos[0] ? mixCos[0].mentors[0] : "张主管" },
      { key: "teacher", label: "校内指导教师", width: 96, note: "留空则自动带入班级指导教师", example: "钟*文" },
      { key: "salary", label: "月报酬(元)", width: 85, note: "不低于 1500", example: "3600", aliases: ["月薪", "实习报酬"] },
      { key: "start", label: "到岗日期", width: 100, note: "YYYY-MM-DD", example: "2026-12-14", aliases: ["开始日期"] },
      { key: "insurance", label: "实习责任险", width: 85, note: "已投保 / 待投保", example: "已投保" }
    ];
    UI.excelImport({
      title: "混合企业实习学生安排 · Excel 批量导入",
      fileName: "混合企业_实习学生安排导入模板",
      scopeSubject: "混合企业实习学生安排",
      desc: "支持在一张 Excel 表内将整班或整专业部学生一次性分配至多家不同合作企业；系统自动校验企业准入资质（拦截 D 级与未入库企业）、学生学籍范围权限，并同步生成三方协议与各企业在岗台账。",
      columns: cols,
      templateSamples: stuPool.slice(0, 3).map((s, i) => {
        const c = mixCos[i % mixCos.length] || initCo;
        return {
          no: s.no, name: s.name, cls: s.cls, company: c.name,
          post: (IND_POST[c.industry] || ["岗位实习生"])[0],
          mentor: c.mentors[0] || "企业导师", teacher: TEACHER_OF[s.cls] || "钟*文",
          salary: String(3300 + i * 200), start: "2026-12-14", insurance: "已投保"
        };
      }),
      demoFileName: "2026秋_混合企业顶岗实习安排汇总表.xlsx",
      demoRows: () => {
        const rows = stuPool.slice(0, 5).map((s, i) => {
          const c = mixCos[i % Math.min(3, mixCos.length)] || initCo;
          return {
            no: s.no, name: s.name, cls: s.cls, company: c.name,
            post: (IND_POST[c.industry] || ["岗位实习生"])[0],
            mentor: c.mentors[0] || "企业导师", teacher: TEACHER_OF[s.cls] || "钟*文",
            salary: String(3300 + i * 150), start: "2026-12-14", insurance: "已投保"
          };
        });
        if (outStu) {
          rows.push({ no: outStu.no, name: outStu.name, cls: outStu.cls, company: mixCos[0].name, post: "岗位实习生", mentor: "张主管", teacher: "", salary: "3200", start: "2026-12-14", insurance: "已投保" });
        } else {
          rows.push({ no: stuPool[5] ? stuPool[5].no : "2024010999", name: stuPool[5] ? stuPool[5].name : "校验行", cls: stuPool[5] ? stuPool[5].cls : "24数控1班", company: "未准入测试企业有限公司", post: "操作员", mentor: "", teacher: "", salary: "3000", start: "2026-12-14", insurance: "待投保" });
        }
        return rows;
      },
      validate(r, { seen }) {
        const errs = [];
        if (r.no) {
          if (seen.has(r.no)) errs.push("表内学号重复");
          else seen.add(r.no);
          const se = PC.perm.allowStudent(r.no);
          if (se) errs.push(se);
        }
        if (r.cls) {
          const ce = PC.perm.allowClass(r.cls);
          if (ce) errs.push(ce);
        }
        if (r.company) {
          const c = companyByName(r.company);
          if (!c) errs.push(`企业「${r.company}」尚未录入合作企业库`);
          else if (c.rating === "D") errs.push(`企业「${r.company}」为 D 级暂停合作单位，禁止安排实习生`);
        }
        if (r.salary && (isNaN(+r.salary) || +r.salary < 1500)) errs.push("月报酬须为不低于 1500 的数字");
        return errs;
      },
      onTemplateDownload: fn => STORE.log(ME, "下载混合企业实习安排导入模板", fn),
      onCommit(validRows, { fileName, badCount }) {
        return commitPlacement(validRows, null, fileName, badCount);
      }
    });
  }
  PC.openInternImport = openInternPlacementImport;
  const scopedInterns = () => {
    const base = PC.scopeFilter(INTERNS);
    return entCo() ? base.filter(i => i.company === entCo()) : base;
  };
  const internOf = no => INTERNS.find(i => i.no === no);
  function scopedCompanies() {
    if (entCo()) return COMPANIES.filter(c => c.name === entCo());
    if (PC.scope.level === "school") return COMPANIES;
    const ids = new Set(scopedInterns().map(i => i.companyId));
    return COMPANIES.filter(c => ids.has(c.id));
  }
  function openEntBudgetModal() {
    modal({
      title: "企业数据维护模式与预算边界说明",
      width: 620,
      body: `<div class="budget-note">${icon("error-warning-line")}<span><b>明确记录：</b>企业外部协同账号维护<b>不在本期预算范围内</b>，不另建独立「企业 Web 端」。</span></div>
        ${desc([
          ["日常维护主体", "学校招生与就业指导科 + 各专业部管理员在统一 PC 管理端直接维护企业资质、岗位、简历录用、三方协议盖章与在岗花名册", true],
          ["为何取消独立企业端", "合作企业一般无法长期安排专人登录学校系统维护数据；将全部功能内嵌至统一 PC 后台，既避免成为僵尸端，又能保障完整闭环", true],
          ["后续企业按需协同", "若后续个别大型合作企业确有专人配合维护，仅需在「系统管理 → 角色权限」为其开通「企业协同维护员」角色并限定单企业数据范围（预算外选配）", true]
        ])}`,
      footer: [
        { text: "查看角色权限记录", onClick: () => PC.go("sys/role") },
        { text: "切换体验企业协同视角", type: "primary", onClick: () => { if (PC.setPersona) PC.setPersona("ent_coop", false); } },
        { text: "关闭" }
      ]
    });
  }
  const countIn = (c, list) => list.filter(i => i.companyId === c.id).length;

  // ---- 实习批次 ----
  const BATCHES = [
    { id: "PC2027-01", name: "2027 届顶岗实习", grade: "2024级", type: "岗位实习（顶岗）", start: "2026-09-07", end: "2027-06-30", students: SCHOOL.internsOnDuty, companies: SCHOOL.partnerCompanies, status: "进行中", owner: "招生与就业指导科 · 叶*", ratio: "企业 60 : 学校 40", funnel: [1986, 1931, SCHOOL.internsOnDuty, 1514, 1138], phase: 3 },
    { id: "PC2027-02", name: "2027 届现代学徒制（比亚迪订单班）", grade: "2024级", type: "现代学徒制", start: "2026-09-07", end: "2027-06-30", students: 86, companies: 1, status: "进行中", owner: "交通旅游专业部 · 曾*", ratio: "企业 70 : 学校 30", funnel: [90, 88, 86, 80, 72], phase: 3 },
    { id: "PC2028-01", name: "2028 届跟岗实习", grade: "2025级", type: "跟岗实习", start: "2027-03-01", end: "2027-03-26", students: 0, companies: 0, status: "未开始", owner: "招生与就业指导科 · 叶*", ratio: "企业 50 : 学校 50", funnel: [0, 0, 0, 0, 0], phase: 0 },
    { id: "PC2026-01", name: "2026 届顶岗实习", grade: "2023级", type: "岗位实习（顶岗）", start: "2025-09-08", end: "2026-06-30", students: 1796, companies: 118, status: "已结束", owner: "招生与就业指导科 · 叶*", ratio: "企业 60 : 学校 40", funnel: [1912, 1874, 1796, 1796, 1731], phase: 5 },
    { id: "PC2025-01", name: "2025 届顶岗实习", grade: "2022级", type: "岗位实习（顶岗）", start: "2024-09-09", end: "2025-06-30", students: 1702, companies: 109, status: "已归档", owner: "招生与就业指导科 · 叶*", ratio: "企业 60 : 学校 40", funnel: [1810, 1766, 1702, 1702, 1630], phase: 5 }
  ];
  BATCHES.forEach(b => (b.logs = b.logs || [{ time: b.start + " 08:30", text: `批次创建并发布，负责人 ${esc(b.owner)}` }]));
  BATCHES[0].logs.push({ time: "2026-09-01 10:00", text: "完成岗位分配 1,986 人" }, { time: "2026-09-06 17:20", text: "三方协议签订完成 1,931 份，实习责任险统一投保" }, { time: "2026-11-20 09:00", text: "发起中期考评（截止 12-20）", tone: "warn" });
  const STAGES = ["分配", "签约", "在岗", "考评", "去向"];
  const STAGE_GO = ["intern/post", "intern/agreement", "intern/process", "intern/eval", "intern/destination"];

  // ---- 历史风险（已结案，仅供队列追溯） ----
  const HIST_TPL = [
    ["mid", "这周订单多，晚上加班到十点，回宿舍有点累。", ["晚上加班到十点"], "已与企业确认为临时赶单，已恢复正常班次。"],
    ["low", "刚到岗位还不太适应，有点想家了，师傅人挺好。", ["有点想家了"], "指导老师电话沟通，学生情绪平稳。"],
    ["mid", "这个月实习补贴比协议上说的少了两百块，不知道为什么。", ["比协议上说的少了两百块"], "企业核实为代扣餐费，已向学生说明并出具明细。"],
    ["high", "冲压车间噪音很大，没有发耳塞，下班耳朵一直嗡嗡响。", ["没有发耳塞"], "已约谈企业，补发劳保用品并书面整改。"],
    ["mid", "说好是做电工的，现在一直在仓库搬货。", ["一直在仓库搬货"], "已与企业协调调回电工岗位，岗位与协议一致。"],
    ["mid", "连续两周单休，每天站十个小时，脚很痛。", ["每天站十个小时"], "已约谈企业，恢复每日 8 小时工作制及双休。"],
    ["low", "宿舍六个人一间，热水只有晚上才有。", ["热水只有晚上才有"], "企业已调整热水供应时段。"]
  ];
  const HIST_RISKS = [];
  (function () {
    const rh = makeRng(6060);
    for (let k = 0; k < 18; k++) {
      const i = rh.pick(INTERNS.filter(x => !x.key)); const t = rh.pick(HIST_TPL); const d = rh.int(7, 70);
      HIST_RISKS.push({ id: "FX" + String(900 - k).padStart(3, "0"), hist: true, level: t[0], no: i.no, name: i.name, cls: i.cls, dept: i.dept, company: i.company, week: `第 ${Math.max(1, 14 - Math.ceil(d / 7))} 周`, hits: t[2], text: t[1], suggestion: "", status: "closed", owner: "指导老师 · " + i.teacher, time: dAgo(d, rh.int(18, 22), rh.int(0, 59)), result: t[3], closedAt: dAgo(d - 2, 10, rh.int(0, 59)) });
    }
  })();

  // =========================================================
  // 公用：实习生详情抽屉
  // =========================================================
  function openIntern(i) {
    const r = makeRng(parseInt(i.no.slice(-4), 10) || 1);
    const weeks = Array.from({ length: 8 }, (_, k) => `第${7 + k}周`);
    const rates = weeks.map((_, k) => Math.min(100, i.checkin + r.int(-6, 3) + (k === 7 ? 0 : 0)));
    const ratio = evalCfg;
    drawer({
      title: `实习生 · ${esc(i.name)}`, width: 760,
      body: (el) => {
        el.innerHTML = `
          <div class="row wrap" style="gap:8px;margin-bottom:12px;">${tag(i.status, i.status === "在岗" ? "ok" : "warn")}${tag(i.post, "brand")}<b style="font-size:15px;">${esc(i.name)}</b><span class="muted">${esc(i.no)} · ${esc(i.cls)}</span></div>
          ${desc([["实习单位", `<a class="btn text" data-co="${i.companyId}">${esc(i.company)}</a>`, true], ["专业", esc(i.major)], ["专业部", esc(i.dept)], ["企业导师", esc(i.mentor)], ["指导教师", esc(i.teacher)], ["上岗日期", i.start], ["实习报酬", `<span class="num">¥${fmt(i.salary)}</span> / 月`], ["三方协议", tag(i.agree, i.agree === "已生效" ? "ok" : "warn")], ["实习责任险", tag("已投保", "ok")], ["最近巡访", i.lastVisit.slice(0, 10)], ["联系电话", i.phone]])}
          <div class="grid g2 mt12">
            ${card("近 8 周打卡率", chart.line({ labels: weeks, series: [{ name: "打卡率", data: rates, min: 80 }], height: 150, unit: "%" }))}
            ${card("考评进度", `<div class="it-sum" style="grid-template-columns:repeat(3,1fr)"><div><span>企业考评</span><div class="it-score">${i.ent ?? "—"}</div></div><div><span>学校考评</span><div class="it-score">${i.sch ?? "—"}</div></div><div><span>合成（${ratio.ent}:${ratio.sch}）</span><div class="it-score" style="color:var(--accent)">${composite(i) ?? "—"}</div></div></div><div class="muted mt12" style="font-size:12px;">周记 ${i.journals}/14 篇 · 本周${i.journal ? "已提交" : "未提交"}</div>`)}
          </div>
          ${card("实习记录", timeline([
            { time: `${TODAY} 08:${pad(r.int(10, 29))}`, text: `上班打卡 · ${esc(i.company.slice(0, 10))} 东门打卡点（围栏内）`, tone: "ok" },
            { time: dAgo(1, 20, r.int(0, 59)), text: `提交第 14 周周记，AI 初审评分 ${r.int(80, 95)}` },
            { time: i.lastVisit, text: `指导教师 ${esc(i.teacher)} 电话巡访，学生反馈正常` },
            { time: i.start + " 08:00", text: "到岗报到，三方协议生效，实习责任险生效", tone: "ok" }
          ]))}`;
        UI.on(el, "click", "[data-co]", (e, b) => { document.querySelectorAll(".drawer [data-x]").forEach(x => x.click()); PC.go("intern/company-detail", { id: b.dataset.co }); });
      },
      footer: [{ text: "关闭" }]
    });
  }

  // =========================================================
  // 1. 实习批次
  // =========================================================
  PC.page("intern/batch", {
    render(el, ctx) {
      const I = scopedInterns();
      const share = I.length / INTERNS.length;
      const comps = new Set(I.map(i => i.companyId)).size;
      const cur = BATCHES[0];
      const fun = cur.funnel.map((v, k) => (k === 2 ? I.length : Math.round(v * share)));
      const agreeOk = I.filter(i => i.agree === "已生效").length;
      const byDept = DEPT_NAMES.map(d => ({ d, n: I.filter(i => i.dept === d).length })).filter(x => x.n);
      el.innerHTML = `
        ${PC.header({ title: "实习批次", desc: `按届别组织岗位分配、协议签订、在岗管理、考评与去向登记 · 当前视角：${esc(ctx.scope.label)}`, actions: `<button class="btn" data-imp-mixed>${icon("file-excel-2-line")}混合企业批量导入安排</button><button class="btn" data-exp>${icon("download-2-line")}导出名单</button><button class="btn primary" data-new>${icon("add-line")}新建批次</button>` })}
        ${kpis([
          { label: "在岗实习", value: fmt(I.length), unit: "人", icon: "briefcase-4-line", foot: `${esc(cur.name)}` },
          { label: "合作企业", value: fmt(comps), unit: "家", icon: "building-line", foot: `A 级 ${scopedCompanies().filter(c => c.rating === "A").length} 家` },
          { label: "三方协议签订率", value: DATA.pct(agreeOk, I.length), unit: "%", icon: "contract-line", foot: `待处理 ${I.length - agreeOk} 份` },
          { label: "实习责任险", value: "100", unit: "%", icon: "shield-check-line", foot: "统一投保 · 覆盖全部在岗" },
          { label: "今日打卡率", value: "97.6", unit: "%", icon: "map-pin-user-line", foot: `异常待核实 ${ANOMALIES.filter(a => a.status === "待核实" && PC.scopeFilter([a]).length).length} 条` }
        ], 5)}
        <div class="it-g2">
          <div class="card"><div class="card-hd"><h3>${esc(cur.name)} · 进度</h3><div class="row">${tag("进行中", "brand")}<span class="muted" style="font-size:12px;">${cur.start} 至 ${cur.end}</span></div></div>
            <div class="card-bd">
              <div class="it-stages">${STAGES.map((s, k) => `<div class="it-stage ${k === 3 ? "cur" : ""}" data-stage="${k}"><div class="k"><span>${s}</span>${k < 3 ? tag("已完成", "ok") : k === 3 ? tag("进行中", "brand") : tag("登记中", "")}</div><div class="v">${fmt(fun[k])}</div><div class="m">${k ? "转化 " + DATA.pct(fun[k], fun[0]) + "%" : "岗位分配人数"}</div></div>`).join("")}</div>
              <div class="row between mt16" style="margin-bottom:8px;"><span class="muted" style="font-size:12px;">进度漏斗（点击阶段进入对应管理页）</span><span class="muted" style="font-size:12px;">考评截止 2026-12-20 · 去向登记截止 2027-06-30</span></div>
              ${chart.funnel({ items: STAGES.map((s, k) => ({ label: s, value: fun[k], color: k === 3 ? "#E8710A" : undefined })) })}
            </div></div>
          ${card("在岗分布", `${byDept.length ? chart.hbar({ items: byDept.map(x => ({ label: x.d, value: x.n, display: fmt(x.n) + " 人" })) }) : UI.empty("当前视角无在岗学生")}
            <div class="mt16 muted" style="font-size:12px;line-height:1.8;">实习地域：河源市内 ${DATA.pct(I.filter(i => !/深圳|东莞|惠州|广州/.test(companyById(i.companyId).area)).length, I.length || 1)}% · 珠三角 ${DATA.pct(I.filter(i => /深圳|东莞|惠州|广州/.test(companyById(i.companyId).area)).length, I.length || 1)}%<br>平均实习报酬 ¥${fmt(Math.round(I.reduce((s, i) => s + i.salary, 0) / (I.length || 1)))} / 月</div>`)}
        </div>
        <div class="card" data-tbl></div>`;
      const t = table(el.querySelector("[data-tbl]"), {
        rowKey: "id", pageSize: 10, data: BATCHES, selectable: true, toolbar: "", toolbarLeft: `<b>批次列表</b>`,
        filters: [
          { key: "q", placeholder: "批次名称 / 编号", match: (r, v) => (r.name + r.id).includes(v) },
          { key: "status", label: "状态", type: "select", options: ["未开始", "进行中", "已结束", "已归档"], width: 120 },
          { key: "type", label: "类型", type: "select", options: ["岗位实习（顶岗）", "跟岗实习", "认识实习", "现代学徒制"], width: 150 }
        ],
        batchActions: [{ text: "导出所选批次", icon: "download-2-line", onClick: (rows, api) => { STORE.log(ME, "导出实习批次", rows.map(r => r.id).join("、"), "成功", "学生姓名、手机号已脱敏"); toast(`已导出 ${rows.length} 个批次名单（已脱敏）`, "ok"); api.clearSelection(); } }],
        columns: [
          { title: "批次编号", width: 110, render: r => `<span class="num">${r.id}</span>` },
          { title: "批次名称", render: r => `<b>${esc(r.name)}</b>` },
          { title: "年级", width: 80, render: r => r.grade },
          { title: "实习类型", render: r => esc(r.type) },
          { title: "起止日期", render: r => `<span class="num">${r.start} ~ ${r.end}</span>` },
          { title: "学生", align: "right", render: r => `<span class="num">${fmt(r.id === cur.id ? I.length : PC.scopeNum(r.students))}</span>` },
          { title: "企业", align: "right", render: r => `<span class="num">${fmt(r.id === cur.id ? comps : r.companies)}</span>` },
          { title: "进度", width: 150, render: r => UI.progress(Math.round(r.phase / 5 * 100), r.phase >= 5 ? "ok" : "") },
          { title: "状态", width: 80, render: r => tag(r.status, { "进行中": "brand", "未开始": "", "已结束": "ok", "已归档": "", "已发布": "accent" }[r.status]) },
          { title: "负责人", render: r => `<span class="muted">${esc(r.owner)}</span>` },
          { title: "操作", cls: "c-ops", render: r => ops([{ op: "view", text: "详情" }]) }
        ],
        onRowClick: r => openBatch(r), onOp: (op, r) => openBatch(r)
      });
      function openBatch(b) {
        const isCur = b.id === cur.id;
        const f = isCur ? fun : b.funnel;
        const deptRows = isCur ? byDept : [];
        const d = drawer({
          title: `实习批次 · ${esc(b.name)}`, width: 760,
          body: `<div class="row wrap" style="gap:8px;margin-bottom:14px;">${tag(b.status, b.status === "进行中" ? "brand" : b.status === "已结束" ? "ok" : "")}${tag(b.type, "brand")}<span class="muted">${b.id}</span></div>
            ${steps(STAGES.map((s, k) => ({ label: s, meta: f[k] ? fmt(f[k]) + " 人" : "", state: k < b.phase ? "done" : k === b.phase ? "cur" : "" })))}
            <div class="mt16">${desc([["届别 / 年级", `${esc(b.name.slice(0, 7))} · ${b.grade}`], ["实习类型", esc(b.type)], ["实习期限", `${b.start} 至 ${b.end}`], ["成绩合成", esc(b.ratio)], ["负责人", esc(b.owner)], ["实习责任险", "学校统一投保（人保财险）"], ["周记要求", "每周 1 篇，不少于 300 字"], ["打卡要求", "每日上、下班各 1 次，电子围栏校验"]])}</div>
            ${deptRows.length ? `<div class="card mt12"><div class="card-hd"><h3>分专业部进度</h3></div><div class="card-bd flush"><table class="tbl"><thead><tr><th>专业部</th><th style="text-align:right">在岗</th><th style="text-align:right">企业</th><th style="text-align:right">协议签订</th><th style="text-align:right">企业已评</th><th style="text-align:right">周记提交</th></tr></thead><tbody>${deptRows.map(x => { const L = I.filter(i => i.dept === x.d); return `<tr><td>${esc(x.d)}</td><td class="c-num">${fmt(L.length)}</td><td class="c-num">${new Set(L.map(i => i.companyId)).size}</td><td class="c-num">${DATA.pct(L.filter(i => i.agree === "已生效").length, L.length)}%</td><td class="c-num">${DATA.pct(L.filter(i => i.ent != null).length, L.length)}%</td><td class="c-num">${DATA.pct(L.filter(i => i.journal).length, L.length)}%</td></tr>`; }).join("")}</tbody></table></div></div>` : ""}
            ${card("批次记录", timeline(b.logs.slice().reverse()))}`,
          footer: b.status === "未开始" ? [{ text: "取消" }, { text: "发布批次", type: "primary", onClick: () => { b.status = "已发布"; b.logs.push({ time: nowStr(), text: `${ME} 发布批次，已通知各专业部开展岗位对接`, tone: "ok" }); STORE.log(ME, "发布实习批次", `${b.id} ${b.name}`); toast("批次已发布，已推送至各专业部与指导教师", "ok"); t.reload(); } }]
            : b.status === "进行中" ? [{ text: "关闭" }, { text: "发送考评提醒", onClick: () => { b.logs.push({ time: nowStr(), text: `${ME} 向未完成考评的企业导师发送提醒（${INTERNS.filter(i => i.ent == null).length} 人）`, tone: "warn" }); STORE.log(ME, "发送实习考评提醒", b.id); toast(`已向 ${new Set(INTERNS.filter(i => i.ent == null).map(i => i.companyId)).size} 家企业导师推送考评提醒`, "ok"); } }, { text: "进入考评", type: "primary", onClick: () => PC.go("intern/eval") }]
            : b.status === "已结束" ? [{ text: "关闭" }, { text: "归档", type: "primary", onClick: () => { b.status = "已归档"; b.logs.push({ time: nowStr(), text: `${ME} 归档批次，资料移交档案室`, tone: "ok" }); STORE.log(ME, "归档实习批次", b.id); toast("批次已归档", "ok"); t.reload(); } }]
            : [{ text: "关闭" }]
        });
        return d;
      }
      UI.on(el, "click", "[data-stage]", (e, b) => PC.go(STAGE_GO[+b.dataset.stage]));
      UI.on(el, "click", "[data-exp]", () => { STORE.log(ME, "导出实习名单", `${cur.name}（${ctx.scope.label}）`, "成功", "学生手机号已脱敏"); toast(`已导出《${cur.name}在岗名单.xlsx》（${fmt(I.length)} 人，手机号已脱敏）`, "ok"); });
      UI.on(el, "click", "[data-new]", () => {
        const fields = [
          { key: "name", label: "批次名称", required: true, placeholder: "例：2028 届顶岗实习", full: true },
          { key: "grade", label: "实习年级", type: "select", options: ["2025级", "2024级", "2026级"], required: true },
          { key: "type", label: "实习类型", type: "select", options: ["岗位实习（顶岗）", "跟岗实习", "认识实习", "现代学徒制"], required: true },
          { key: "start", label: "开始日期", type: "date", required: true, value: "2027-03-01" },
          { key: "end", label: "结束日期", type: "date", required: true },
          { key: "dept", label: "适用专业部", type: "select", options: ["全部专业部"].concat(DEPT_NAMES) },
          { key: "owner", label: "批次负责人", type: "select", options: ["招生与就业指导科 · 叶*", "智能制造专业部 · 刘*", "电子信息专业部 · 何*", "交通旅游专业部 · 曾*", "商务管理专业部 · 温*", "艺术教育专业部 · 罗*"] },
          { key: "ratio", label: "成绩合成比例", type: "select", options: ["企业 60 : 学校 40", "企业 50 : 学校 50", "企业 70 : 学校 30"] },
          { key: "checkin", label: "打卡规则", type: "select", options: ["每日上、下班各 1 次", "每日 1 次", "按排班打卡"] },
          { key: "ins", label: "实习责任险", type: "radio", options: ["学校统一投保", "企业投保"], value: "学校统一投保" },
          { key: "remark", label: "说明", type: "textarea", full: true, placeholder: "岗位安排原则、安全教育要求等" }
        ];
        drawer({
          title: "新建实习批次", width: 760, body: `<div class="it-banner mb12" style="margin-bottom:14px;">${icon("information-line")}依据《职业学校学生实习管理规定》：岗位实习一般为 6 个月，不得安排加班和夜班，学校应为实习学生投保实习责任保险。</div>${form(fields)}`,
          footer: [{ text: "取消" }, { text: "保存", type: "primary", onClick: dd => {
            const v = readForm(dd.body, fields); if (!v) return false;
            if (v.end <= v.start) { const fi = dd.body.querySelector('.fi[data-k="end"]'); fi.classList.add("err"); fi.insertAdjacentHTML("beforeend", `<div class="errmsg">结束日期须晚于开始日期</div>`); return false; }
            const b = { id: "PC" + (v.grade === "2025级" ? "2028" : v.grade === "2026级" ? "2029" : "2027") + "-" + pad(BATCHES.length + 1), name: v.name, grade: v.grade, type: v.type, start: v.start, end: v.end, students: 0, companies: 0, status: "未开始", owner: v.owner, ratio: v.ratio, funnel: [0, 0, 0, 0, 0], phase: 0, logs: [{ time: nowStr(), text: `${ME} 创建批次（${esc(v.dept)}，${esc(v.checkin)}，${esc(v.ins)}）` }] };
            BATCHES.splice(1, 0, b);
            STORE.log(ME, "新建实习批次", `${b.id} ${b.name}`);
            toast(`已创建批次「${b.name}」，下一步进行岗位分配`, "ok"); t.reload();
          } }]
        });
      });
      UI.on(el, "click", "[data-imp-mixed]", () => openInternPlacementImport({ mode: "mixed", onDone: () => ctx.refresh() }));
    }
  });

  // =========================================================
  // 2. 企业库
  // =========================================================
  function rateCompany(c, done) {
    const fields = [
      { key: "rating", label: "评定等级", type: "radio", options: ["A", "B", "C", "D"], value: c.rating === "未评级" ? "B" : c.rating, required: true },
      { key: "score", label: "综合得分", type: "number", required: true, value: (c.hist[c.hist.length - 1] || {}).score || 85, hint: "A ≥ 90，B 80–89，C 70–79，D < 70（暂停合作）" },
      { key: "cycle", label: "评定周期", type: "select", options: ["2026 年度", "2026 年秋季复评", "专项评定"] },
      { key: "sat", label: "学生满意度 %", type: "number", value: 92 },
      { key: "basis", label: "评定依据", type: "textarea", full: true, required: true, value: `岗位与协议一致性、劳动防护、报酬发放、企业导师带教、风险事件 ${DOMAIN.RISKS.filter(r => r.company === c.name).length} 起` }
    ];
    modal({
      title: `企业评级 · ${esc(c.name)}`, width: 720, body: form(fields),
      footer: [{ text: "取消" }, { text: "确认评级", type: "primary", onClick: m => {
        const v = readForm(m.body, fields); if (!v) return false;
        const old = c.rating; c.rating = v.rating;
        c.hist.push({ year: v.cycle, rating: v.rating, score: +v.score, sat: +v.sat || 0, by: ME });
        c.logs.unshift({ time: nowStr(), text: `${ME} 评级 ${old} → ${v.rating}（${v.score} 分）：${esc(v.basis)}`, tone: v.rating === "D" ? "danger" : "ok" });
        STORE.log(ME, "企业评级", `${c.name} ${old}→${v.rating}`);
        STORE.emit("company:update", { company: c });
        toast(v.rating === "D" ? "已评为 D 级并暂停合作，在岗学生需在 30 日内完成转岗" : `已评定为 ${v.rating} 级`, v.rating === "D" ? "warn" : "ok");
        done && done();
      } }]
    });
  }
  function newCompany(done) {
    const fields = [
      { key: "name", label: "企业名称", required: true, full: true, placeholder: "与营业执照一致" },
      { key: "credit", label: "统一社会信用代码", required: true, placeholder: "18 位" },
      { key: "industry", label: "所属行业", type: "select", options: Object.keys(IND_DEPT), required: true },
      { key: "area", label: "所在区域", type: "select", options: ["源城区", "河源高新区", "江东新区", "东源县", "龙川县", "紫金县", "和平县", "连平县", "深圳", "东莞", "惠州", "广州"] },
      { key: "scale", label: "企业规模", type: "select", options: ["50–99 人", "100–299 人", "300–999 人", "1000 人以上"] },
      { key: "legal", label: "法定代表人" },
      { key: "coop", label: "合作形式", type: "select", options: ["校外实习基地", "订单班", "现代学徒制", "产业学院"] },
      { key: "contact", label: "联系人", required: true },
      { key: "phone", label: "联系电话", required: true },
      { key: "licExpire", label: "资质有效期至", type: "date", value: "2029-12-31" },
      { key: "lic", label: "营业执照", type: "upload", placeholder: "PDF / JPG" },
      { key: "safe", label: "安全生产相关证明", type: "upload", placeholder: "PDF / JPG" },
      { key: "remark", label: "备注", type: "textarea", full: true }
    ];
    drawer({
      title: "新增合作企业", width: 760, body: form(fields),
      footer: [{ text: "取消" }, { text: "提交审核", type: "primary", onClick: dd => {
        const v = readForm(dd.body, fields); if (!v) return false;
        if (!/^[0-9A-Z]{18}$/.test(v.credit.toUpperCase())) { const fi = dd.body.querySelector('.fi[data-k="credit"]'); fi.classList.add("err"); fi.insertAdjacentHTML("beforeend", `<div class="errmsg">统一社会信用代码应为 18 位数字或大写字母</div>`); return false; }
        if (companyByName(v.name)) { toast("企业已存在于企业库", "warn"); return false; }
        const c = { id: "QY" + String(COMPANIES.length + 1).padStart(3, "0"), name: v.name, industry: v.industry, area: v.area, interns: 0, agreement: 0, rating: "未评级", risk: 0, contact: DATA.maskName(v.contact), phone: v.phone.length >= 11 ? v.phone.slice(0, 3) + "****" + v.phone.slice(-4) : v.phone, credit: v.credit.toUpperCase(), scale: v.scale, legal: v.legal ? maskName(v.legal) : "", licExpire: v.licExpire, since: 2026, depts: IND_DEPT[v.industry], mentors: ["待指定"], hist: [], visits: [], logs: [{ time: nowStr(), text: `${ME} 新增企业（${esc(v.coop)}），待实地考察与评级` }] };
        c.insurer = INSURERS[0]; c.policy = "待投保"; c.capital = "—"; c.address = c.area;
        COMPANIES.push(c);
        STORE.log(ME, "新增合作企业", c.name, "成功", "联系电话已脱敏");
        toast("企业已加入企业库，状态：待评级", "ok");
        done && done(c);
      } }]
    });
  }

  PC.page("intern/company", {
    render(el, ctx) {
      const I = scopedInterns();
      const list = () => scopedCompanies();
      const riskOf = c => DOMAIN.RISKS.filter(r => r.company === c.name && r.status !== "closed").length;
      const expSoon = c => c.licExpire && c.licExpire <= "2027-02-04";
      const renderKpi = () => el.querySelector("[data-kpi]").innerHTML = kpis([
        { label: "合作企业", value: list().length, unit: "家", icon: "building-line", foot: ctx.scope.level === "school" ? `口径：${SCHOOL.partnerCompanies} 家` : `当前视角：${esc(ctx.scope.label)}` },
        { label: "A 级企业", value: list().filter(c => c.rating === "A").length, unit: "家", icon: "award-line", foot: "优先安排岗位" },
        { label: "在岗学生", value: fmt(I.length), unit: "人", icon: "team-line" },
        { label: "资质临期", value: list().filter(expSoon).length, unit: "家", icon: "file-shield-2-line", tone: list().some(expSoon) ? "warn" : "", foot: "60 日内到期" },
        { label: "存在风险", value: list().filter(c => riskOf(c)).length, unit: "家", icon: "alarm-warning-line", tone: list().some(c => riskOf(c)) ? "danger" : "", foot: "AI 风险未结案" }
      ], 5);
      el.innerHTML = `${PC.header({ title: "企业库", desc: "实习单位准入、资质、评级与风险档案；支持对单家合作企业批量导入实习学生或混合企业批量安排", actions: `<button class="btn" data-imp-single>${icon("user-add-line")}单企业导入实习生</button><button class="btn" data-import>${icon("file-excel-2-line")}Excel 导入企业</button><button class="btn" data-exp>${icon("download-2-line")}导出</button><button class="btn primary" data-new>${icon("add-line")}新增企业</button>` })}
        <div data-kpi></div><div class="card" data-tbl></div>`;
      renderKpi();
      const t = table(el.querySelector("[data-tbl]"), {
        rowKey: "id", selectable: true, pageSize: 10, dataFn: list,
        filters: [
          { key: "q", placeholder: "企业名称 / 信用代码", match: (r, v) => (r.name + r.credit).includes(v) },
          { key: "industry", label: "行业", type: "select", options: Object.keys(IND_DEPT), width: 120 },
          { key: "rating", label: "评级", type: "select", options: ["A", "B", "C", "D", "未评级"], width: 100 },
          { key: "risk", label: "风险", type: "select", options: [{ value: "1", label: "有未结风险" }, { value: "lic", label: "资质临期" }], match: (r, v) => v === "1" ? riskOf(r) > 0 : expSoon(r), width: 120 }
        ],
        batchActions: [
          { text: "导出所选", icon: "download-2-line", onClick: (rows, api) => { STORE.log(ME, "导出企业信息", rows.length + " 家"); toast(`已导出 ${rows.length} 家企业档案`, "ok"); api.clearSelection(); } },
          { text: "安排巡访", icon: "route-line", onClick: (rows, api) => { rows.forEach(c => c.visits.unshift({ time: nowStr(), text: `${ME} 安排指导教师巡访（计划本周内完成）`, plan: true })); STORE.log(ME, "批量安排企业巡访", rows.length + " 家"); toast(`已为 ${rows.length} 家企业安排巡访任务，推送至对应指导教师`, "ok"); api.clearSelection(); } }
        ],
        columns: [
          { title: "企业名称", render: r => `<a class="btn text" style="padding:0" data-op="detail">${esc(r.name)}</a>${expSoon(r) ? " " + tag("资质临期", "warn") : ""}` },
          { title: "行业", render: r => esc(r.industry) },
          { title: "区域", render: r => `<span class="muted">${esc(r.area)}</span>` },
          { title: "评级", width: 76, render: r => tag(...RATING[r.rating]) },
          { title: "在岗", align: "right", render: r => `<span class="num">${countIn(r, I)}</span>` },
          { title: "对接专业部", render: r => `<span class="muted">${r.depts.map(shortDept).join("、")}</span>` },
          { title: "实习责任险", render: r => r.policy === "待投保" ? tag("待投保", "warn") : tag("已投保", "ok") },
          { title: "风险", width: 70, render: r => riskOf(r) ? tag(riskOf(r) + " 起", "danger") : `<span class="muted">—</span>` },
          { title: "合作起始", render: r => `<span class="num">${r.since}</span>` },
          { title: "操作", cls: "c-ops", render: r => ops([{ op: "impStu", text: "导入学生" }, { op: "detail", text: "详情" }, { op: "rate", text: "评级" }]) }
        ],
        onRowClick: r => PC.go("intern/company-detail", { id: r.id }),
        onOp: (op, r) => op === "impStu" ? openInternPlacementImport({ mode: "single", companyId: r.id, onDone: () => { t.reload(); renderKpi(); } }) : op === "rate" ? rateCompany(r, () => { t.reload(); renderKpi(); }) : PC.go("intern/company-detail", { id: r.id })
      });
      UI.on(el, "click", "[data-imp-single]", () => openInternPlacementImport({ mode: "single", onDone: () => { t.reload(); renderKpi(); } }));
      UI.on(el, "click", "[data-new]", () => {
        if (PC.perm.current().level === "company") { toast("越权拦截：企业协同账号仅允许维护本企业资料，无权新增其他企业", "danger"); return; }
        newCompany(c => { t.reload(); renderKpi(); });
      });
      UI.on(el, "click", "[data-import]", () => {
        if (PC.perm.current().level === "company") {
          STORE.log(ME, "拦截越权批量导入", "合作企业库（企业协同账号禁止批量导入）", "已拦截");
          toast("越权拦截：企业协同账号仅限定本企业数据范围，无权批量导入企业库", "danger");
          return;
        }
        const INDS = Object.keys(IND_DEPT);
        const allowInds = PC.scope.level === "school" ? INDS : INDS.filter(k => (IND_DEPT[k] || []).includes(PC.scope.dept));
        const myInd = allowInds[0] || INDS[0];
        const outInd = INDS.find(k => !allowInds.includes(k));
        const cols = [
          { key: "name", label: "企业名称", required: true, width: 190, note: "与营业执照全称一致，不可重复", example: "河源市东江智控科技有限公司" },
          { key: "credit", label: "统一社会信用代码", required: true, width: 165, note: "18位数字或大写字母", example: "91441600MA5688123X" },
          { key: "industry", label: "所属行业", required: true, width: 110, note: allowInds.join(" / "), example: myInd },
          { key: "area", label: "所在区域", required: true, width: 100, note: "如 河源高新区 / 源城区 / 江东新区 / 深圳", example: "河源高新区" },
          { key: "contact", label: "联系人", required: true, width: 85, note: "企业对接联系人姓名", example: "刘经理" },
          { key: "phone", label: "联系电话", required: true, width: 115, note: "11位手机号", example: "13829307711" },
          { key: "scale", label: "企业规模", width: 95, note: "50–99 人 / 100–299 人 / 300–999 人 / 1000 人以上", example: "100–299 人" },
          { key: "rating", label: "初始评级", width: 80, note: "A / B / C / D / 未评级，默认未评级", example: "A" }
        ];
        UI.excelImport({
          title: "Excel 批量导入合作企业",
          fileName: "合作企业导入模板",
          scopeSubject: "合作企业档案",
          desc: "支持招就科与专业部批量导入校企合作单位名录，自动校验企业重名、对口专业部权限与信用代码格式。",
          columns: cols,
          templateSamples: [
            { name: "河源市东江智控科技有限公司", credit: "91441600MA5688123X", industry: myInd, area: "河源高新区", contact: "刘志明", phone: "13829307711", scale: "100–299 人", rating: "A" },
            { name: "河源绿能新能源汽车服务有限公司", credit: "91441600MA5699234K", industry: allowInds[1] || myInd, area: "源城区", contact: "陈晓峰", phone: "13829307712", scale: "50–99 人", rating: "B" }
          ],
          demoFileName: "2026秋_新增校企合作企业名录.xlsx",
          demoRows: () => [
            { name: "河源市东江智控科技有限公司", credit: "91441600MA5688123X", industry: myInd, area: "河源高新区", contact: "刘志明", phone: "13829307711", scale: "100–299 人", rating: "A" },
            { name: "河源绿能新能源汽车服务有限公司", credit: "91441600MA5699234K", industry: allowInds[1] || myInd, area: "源城区", contact: "陈晓峰", phone: "13829307712", scale: "50–99 人", rating: "B" },
            { name: "河源万绿湖跨境电商产业园有限公司", credit: "91441600MA5700345P", industry: outInd || INDS[3] || myInd, area: "江东新区", contact: "周丽华", phone: "13829307713", scale: "300–999 人", rating: "A" },
            { name: "代码错误测试企业", credit: "91441600", industry: myInd, area: "源城区", contact: "王某", phone: "1382930", scale: "50–99 人", rating: "未评级" }
          ],
          validate(r, { seen }) {
            const errs = [];
            if (r.name) {
              if (companyByName(r.name)) errs.push("企业名称已存在");
              else if (seen.has(r.name)) errs.push("表内企业名称重复");
              else seen.add(r.name);
            }
            if (r.credit && !/^[0-9A-Z]{18}$/.test(r.credit.toUpperCase())) errs.push("信用代码应为18位");
            if (r.industry) {
              if (!IND_DEPT[r.industry]) errs.push(`行业须为：${INDS.join("/")}`);
              else if (PC.scope.level === "dept" && !(IND_DEPT[r.industry] || []).includes(PC.scope.dept)) errs.push(`越权拦截：行业「${r.industry}」不对口本专业部「${PC.scope.dept}」`);
            }
            if (r.phone && !/^1\d{10}$/.test(r.phone)) errs.push("联系电话须为11位手机号");
            return errs;
          },
          onTemplateDownload: fn => STORE.log(ME, "下载合作企业导入模板", fn),
          onCommit(validRows, { fileName, badCount }) {
            validRows.forEach(r => {
              const c = {
                id: "QY" + String(COMPANIES.length + 1).padStart(3, "0"),
                name: r.name, industry: r.industry, area: r.area, interns: 0, agreement: 0,
                rating: ["A", "B", "C", "D", "未评级"].includes(r.rating) ? r.rating : "未评级",
                risk: 0, contact: maskName(r.contact),
                phone: r.phone.replace(/^(\d{3})\d{4}(\d{4})$/, "$1****$2"),
                credit: r.credit.toUpperCase(), scale: r.scale || "100–299 人", legal: "",
                licExpire: "2029-12-31", since: 2026, depts: IND_DEPT[r.industry] || [DEPT_NAMES[0]],
                mentors: ["待指定"], hist: [], visits: [],
                logs: [{ time: nowStr(), text: `${ME} 通过 Excel 批量导入企业库` }],
                insurer: INSURERS[0], policy: "待投保", capital: "—", address: r.area
              };
              COMPANIES.unshift(c);
            });
            STORE.log(ME, "Excel 批量导入合作企业", `${validRows.length} 家（${fileName}）`, "成功", "联系电话已脱敏");
            t.reload(); renderKpi();
            return `已导入 ${validRows.length} 家合作企业${badCount ? `，跳过 ${badCount} 条异常` : ""}`;
          }
        });
      });
      UI.on(el, "click", "[data-exp]", () => { STORE.log(ME, "导出企业库", ctx.scope.label); toast(`已导出《合作企业库.xlsx》（${list().length} 家）`, "ok"); });
    }
  });

  // ---- 企业详情（隐藏页） ----
  PC.page("intern/company-detail", {
    title: "企业详情", parent: "intern/company", multi: true,
    tabTitle: p => { const c = companyById(p.id); return c ? c.name.replace(/有限公司|股份/g, "").slice(0, 10) : "企业详情"; },
    render(el, ctx) {
      const c = companyById(ctx.params.id) || COMPANIES[0];
      const I = scopedInterns().filter(i => i.companyId === c.id);
      const allI = INTERNS.filter(i => i.companyId === c.id);
      const risks = DOMAIN.RISKS.concat(HIST_RISKS).filter(r => r.company === c.name);
      const last = c.hist[c.hist.length - 1];
      el.innerHTML = `
        <div class="card"><div class="profile-hd">
          <div class="avatar-lg">${icon("building-line")}</div>
          <div class="grow"><h2>${esc(c.name)} ${tag(...RATING[c.rating])} ${tag(c.industry, "brand")}${c.licExpire <= "2027-02-04" ? " " + tag("资质临期", "warn") : ""}</h2>
            <div class="meta"><span>统一社会信用代码 <span class="num">${c.credit}</span></span><span>${esc(c.area)}</span><span>合作始于 ${c.since} 年</span><span>联系人 ${esc(c.contact)} ${esc(c.phone)}</span></div></div>
          <div class="row"><button class="btn" data-imp-stu>${icon("file-excel-2-line")}单企业批量导入学生</button><button class="btn" data-visit>${icon("route-line")}巡访登记</button><button class="btn" data-rate>${icon("award-line")}评级</button><button class="btn primary" data-assign>${icon("user-add-line")}安排实习生</button></div>
        </div></div>
        ${kpis([
          { label: "在岗学生", value: allI.length, unit: "人", icon: "team-line", foot: ctx.scope.level !== "school" ? `当前视角 ${I.length} 人` : `企业导师 ${c.mentors.length} 名` },
          { label: "三方协议", value: allI.filter(i => i.agree === "已生效").length, unit: "份", icon: "contract-line", foot: `待处理 ${allI.filter(i => i.agree !== "已生效").length} 份` },
          { label: "最近考评", value: last ? last.score : "—", unit: last ? "分" : "", icon: "award-line", foot: last ? `${esc(last.year)} · ${last.rating} 级` : "待评级" },
          { label: "风险记录", value: risks.length, unit: "起", icon: "alarm-warning-line", tone: risks.some(r => r.status !== "closed") ? "danger" : "", foot: `未结案 ${risks.filter(r => r.status !== "closed").length} 起` },
          { label: "平均实习报酬", value: allI.length ? fmt(Math.round(allI.reduce((s, i) => s + i.salary, 0) / allI.length)) : "—", unit: "元/月", icon: "money-cny-circle-line", foot: "不低于同岗试用期工资 80%" }
        ], 5)}
        <div class="card" data-tabs></div>`;
      const tabsEl = el.querySelector("[data-tabs]");
      UI.tabs(tabsEl, [
        { key: "qual", label: "资质信息", render: bd => {
          const docs = [["营业执照", "file-text-line", `有效期至 ${c.licExpire}`, c.licExpire <= "2027-02-04" ? "warn" : "ok"], ["安全生产标准化证书", "shield-check-line", "三级 · 有效期至 2028-06-30", "ok"], ["实习责任保险保单", "file-shield-2-line", `${esc(c.insurer)} · ${c.policy}`, c.policy === "待投保" ? "warn" : "ok"], ["校企合作协议", "contract-line", `${c.since}-09-01 签订 · 每 3 年续签`, "ok"], ["实习岗位安全评估表", "survey-line", "2026-08-20 实地评估 · 合格", "ok"]];
          bd.innerHTML = `<div class="card-bd"><div class="grid" style="grid-template-columns:minmax(0,1.2fr) minmax(0,1fr);gap:16px;">
            <div>${desc([["企业名称", esc(c.name), true], ["法定代表人", esc(c.legal)], ["注册资本", esc(c.capital)], ["企业规模", esc(c.scale)], ["所属行业", esc(c.industry)], ["对接专业部", c.depts.map(esc).join("、"), true], ["企业地址", esc(c.address), true], ["企业导师", c.mentors.map(esc).join("、"), true]])}</div>
            <div>${docs.map((x, k) => `<div class="it-doc"><span class="ico-box">${icon(x[1])}</span><div class="grow"><div>${x[0]}</div><div class="muted" style="font-size:12px;">${x[2]}</div></div>${tag(x[3] === "ok" ? "有效" : "需更新", x[3])}<button class="btn text" data-doc="${k}">更新</button></div>`).join("")}</div>
          </div></div>`;
          UI.on(bd, "click", "[data-doc]", (e, b) => {
            const doc = docs[+b.dataset.doc]; const f = [{ key: "exp", label: "新有效期至", type: "date", required: true, value: "2029-12-31" }, { key: "file", label: "扫描件", type: "upload", placeholder: "PDF / JPG" }];
            modal({ title: `更新资质 · ${doc[0]}`, body: form(f), footer: [{ text: "取消" }, { text: "保存", type: "primary", onClick: m => { const v = readForm(m.body, f); if (!v) return false; if (+b.dataset.doc === 0) c.licExpire = v.exp; if (+b.dataset.doc === 2 && c.policy === "待投保") c.policy = "PZAB2026441600" + String(Date.now()).slice(-5); c.logs.unshift({ time: nowStr(), text: `${ME} 更新资质「${doc[0]}」，有效期至 ${v.exp}` }); STORE.log(ME, "更新企业资质", `${c.name} ${doc[0]}`); toast("资质已更新", "ok"); ctx.refresh(); } }] });
          });
        } },
        { key: "stu", label: "在岗学生", badge: I.length, render: bd => {
          table(bd, {
            rowKey: "id", pageSize: 10, data: I, toolbar: `<button class="btn sm" data-x-exp>${icon("download-2-line")}导出</button>`, toolbarLeft: `<span class="muted">企业导师 ${c.mentors.map(esc).join("、")}</span>`,
            filters: [{ key: "q", placeholder: "姓名 / 学号", match: (r, v) => (r.name + r.no).includes(v) }, { key: "post", label: "岗位", type: "select", options: [...new Set(I.map(i => i.post))], width: 140 }],
            columns: [
              { title: "学号", render: r => `<span class="num">${r.no}</span>` }, { title: "姓名", render: r => esc(r.name) }, { title: "班级", render: r => esc(r.cls) },
              { title: "岗位", render: r => esc(r.post) }, { title: "企业导师", render: r => esc(r.mentor) }, { title: "指导教师", render: r => esc(r.teacher) },
              { title: "打卡率", width: 140, render: r => UI.progress(r.checkin, r.checkin < 92 ? "warn" : "") }, { title: "本周周记", render: r => r.journal ? tag("已提交", "ok") : tag("未提交", "warn") },
              { title: "状态", render: r => tag(r.status, r.status === "在岗" ? "ok" : "warn") }
            ],
            onRowClick: r => openIntern(r)
          });
          UI.on(bd, "click", "[data-x-exp]", () => { STORE.log(ME, "导出企业在岗名单", c.name, "成功", "手机号已脱敏"); toast(`已导出在岗名单（${I.length} 人）`, "ok"); });
        } },
        { key: "eval", label: "历史考评", render: bd => {
          bd.innerHTML = `<div class="card-bd"><div class="grid" style="grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:16px;">
            <div>${c.hist.length ? chart.line({ labels: c.hist.map(h => h.year.replace(" 年度", "")), series: [{ name: "综合得分", data: c.hist.map(h => h.score), min: 50 }, { name: "学生满意度", data: c.hist.map(h => h.sat), color: "#E8710A" }], height: 200 }) + chart.legend([{ label: "综合得分" }, { label: "学生满意度", color: "#E8710A" }]) : UI.empty("暂无考评记录")}</div>
            <div><table class="tbl"><thead><tr><th>评定周期</th><th>等级</th><th style="text-align:right">得分</th><th style="text-align:right">满意度</th><th>评定人</th></tr></thead><tbody>${c.hist.slice().reverse().map(h => `<tr><td>${esc(h.year)}</td><td>${tag(...RATING[h.rating])}</td><td class="c-num">${h.score}</td><td class="c-num">${h.sat}%</td><td class="muted">${esc(h.by)}</td></tr>`).join("") || `<tr><td colspan="5"><div class="tbl-empty">暂无</div></td></tr>`}</tbody></table></div>
          </div></div>`;
        } },
        { key: "risk", label: "风险记录", badge: risks.filter(r => r.status !== "closed").length || "", render: bd => {
          table(bd, {
            rowKey: "id", pageSize: 10, data: risks, pager: risks.length > 10 ? undefined : false,
            columns: [
              { title: "等级", width: 70, render: r => tag(LV[r.level][0], LV[r.level][1]) }, { title: "学生", render: r => `${esc(r.name)} <span class="muted">${esc(r.cls)}</span>` },
              { title: "周次", render: r => r.week }, { title: "AI 命中", render: r => r.hits.map(h => tag(h, "accent")).join(" ") || `<span class="muted">—</span>` },
              { title: "状态", render: r => tag(RS[r.status][0], RS[r.status][1]) }, { title: "处置结果", render: r => `<span class="muted ellipsis" style="max-width:240px;display:inline-block;">${esc(r.result || "—")}</span>` },
              { title: "时间", render: r => `<span class="num">${r.time.slice(5)}</span>` }
            ],
            onRowClick: r => openRisk(r, () => ctx.refresh())
          });
        } },
        { key: "agree", label: "三方协议", render: bd => {
          table(bd, {
            rowKey: "id", pageSize: 10, data: allI, filters: [{ key: "agree", label: "状态", type: "select", options: ["已生效", "变更待审", "待企业盖章", "待监护人签字"], width: 140 }],
            columns: [
              { title: "协议编号", render: r => `<span class="num">${r.agreeNo}</span>` }, { title: "学生", render: r => `${esc(r.name)} <span class="muted">${esc(r.cls)}</span>` },
              { title: "岗位", render: r => esc(r.post) }, { title: "实习期限", render: r => `<span class="num">${r.start} ~ 2027-06-30</span>` },
              { title: "报酬", align: "right", render: r => `<span class="num">¥${fmt(r.salary)}</span>` }, { title: "状态", render: r => tag(r.agree, r.agree === "已生效" ? "ok" : "warn") }
            ],
            onRowClick: r => openAgreement(r, () => ctx.refresh())
          });
        } },
        { key: "log", label: "巡访与日志", render: bd => {
          const items = c.logs.concat(c.visits).sort((a, b) => b.time.localeCompare(a.time));
          bd.innerHTML = `<div class="card-bd">${items.length ? timeline(items.map(x => ({ time: x.time, text: (x.plan ? tag("计划", "accent") + " " : "") + x.text, tone: x.tone }))) : UI.empty("暂无记录")}</div>`;
        } }
      ]);
      UI.on(el, "click", "[data-rate]", () => rateCompany(c, () => ctx.refresh()));
      UI.on(el, "click", "[data-visit]", () => {
        const f = [
          { key: "who", label: "巡访人", type: "select", options: [...new Set(allI.map(i => "指导教师 · " + i.teacher))].slice(0, 6).concat(["招生与就业指导科 · 叶*"]), required: true },
          { key: "way", label: "巡访方式", type: "radio", options: ["实地巡访", "视频巡访", "电话巡访"], value: "实地巡访" },
          { key: "time", label: "巡访时间", type: "datetime", value: TODAY + "T10:00" },
          { key: "cnt", label: "访谈学生数", type: "number", value: Math.min(8, allI.length) },
          { key: "content", label: "巡访记录", type: "textarea", full: true, required: true, placeholder: "岗位、住宿、劳动防护、报酬发放、学生思想动态等" },
          { key: "photo", label: "现场照片", type: "upload", placeholder: "可多张", full: true }
        ];
        drawer({ title: `巡访登记 · ${esc(c.name)}`, width: 560, body: form(f).replace('class="form"', 'class="form" style="grid-template-columns:1fr"'), footer: [{ text: "取消" }, { text: "保存", type: "primary", onClick: dd => { const v = readForm(dd.body, f); if (!v) return false; c.visits.unshift({ time: v.time.replace("T", " "), text: `${esc(v.who)} ${v.way}（访谈 ${v.cnt} 人）：${esc(v.content)}`, tone: "ok" }); STORE.log(ME, "登记企业巡访", c.name); toast("巡访记录已保存", "ok"); ctx.refresh(); } }] });
      });
      UI.on(el, "click", "[data-imp-stu]", () => openInternPlacementImport({ mode: "single", companyId: c.id, onDone: () => ctx.refresh() }));
      UI.on(el, "click", "[data-assign]", () => {
        if (c.rating === "D") { toast("D 级企业已暂停合作，不能安排实习生", "warn"); return; }
        const pool = INTERNS.filter(i => c.depts.includes(i.dept) && i.companyId !== c.id).slice(0, 60);
        const f = [{ key: "stu", label: "选择学生（可搜索/多选批量安排）", type: "select", multiple: true, full: true, required: true, placeholder: "搜索姓名 / 班级 / 原企业，支持多选", options: pool.map(i => ({ value: i.id, label: `${i.name} · ${i.cls} · 现 ${i.company.slice(0, 10)}` })) }, { key: "post", label: "岗位", type: "select", options: IND_POST[c.industry] || ["实习员"] }, { key: "mentor", label: "企业导师", type: "select", options: c.mentors }, { key: "date", label: "到岗日期", type: "date", value: "2026-12-07" }];
        modal({ title: `安排实习生 · ${c.name}`, width: 720, body: form(f) + `<div class="muted mt12" style="font-size:12px;">保存后将生成三方协议变更，待学生、监护人、企业三方确认后生效。</div>`, footer: [{ text: "取消" }, { text: "确认安排", type: "primary", onClick: m => {
          const v = readForm(m.body, f); if (!v) return false;
          const ids = Array.isArray(v.stu) ? v.stu : [v.stu];
          const picked = ids.map(id => INTERNS.find(i => i.id === id)).filter(Boolean);
          picked.forEach(s => {
            const from = companyById(s.companyId);
            if (from) from.interns = Math.max(0, from.interns - 1);
            c.interns++;
            Object.assign(s, { companyId: c.id, company: c.name, post: v.post, mentor: v.mentor, agree: "变更待审", status: "换岗审批中", start: v.date });
            c.logs.unshift({ time: nowStr(), text: `${ME} 安排 ${esc(s.name)}（${esc(s.cls)}）由 ${esc(from ? from.name : "原企业")} 换岗至本企业 ${esc(v.post)}` });
          });
          STORE.log(ME, "安排实习换岗", `${picked.map(x => x.name).join("、")} → ${c.name}`);
          toast(`已安排 ${picked.length} 名学生到岗，三方协议变更待确认`, "ok"); ctx.refresh();
        } }] });
      });
    }
  });

  // =========================================================
  // 3. 岗位库（整合 DOMAIN.JOBS + 两级审核闭环）
  // =========================================================
  const POSTS = [];
  (function () {
    const rp = makeRng(7171);
    COMPANIES.slice(0, 40).forEach((c, k) => {
      const ps = IND_POST[c.industry] || ["实习员"];
      ps.slice(0, k % 3 === 0 ? 2 : 1).forEach(p => {
        const need = rp.int(4, 30); const filled = INTERNS.filter(i => i.companyId === c.id && i.post === p).length;
        POSTS.push({ id: "GW" + (2027001 + POSTS.length), name: p, companyId: c.id, company: c.name, industry: c.industry, depts: c.depts, dept: c.depts[0], need: Math.max(need, filled), filled, salary: `${rp.int(26, 34) * 100}–${rp.int(36, 46) * 100}`, hours: "每日 8 小时 · 每周不超过 40 小时", night: "否", food: rp.pick(["包食宿", "包住宿 · 餐补 15 元/日", "包工作餐"]), status: k > 36 ? "待审核" : filled >= need ? "已满员" : "招募中", time: dAgo(rp.int(10, 120), 10, 0) });
      });
    });
  })();
  // 兼容小程序或外部发出的 job:add：未入 DOMAIN.JOBS 时自动补入
  STORE.on("job:add", p => {
    const j = p && p.job;
    if (!j || DOMAIN.JOBS.some(x => x.id === j.id)) return;
    const c = companyByName(j.company);
    const dept = j.dept || (c && c.depts && c.depts[0]) || DEPT_NAMES[0];
    DOMAIN.JOBS.unshift({
      id: j.id || ("GW" + (202601 + DOMAIN.JOBS.length + 1)),
      company: j.company || PERSONS.mentor.company,
      title: j.title || j.name || "实习岗位",
      dept, major: j.major || "对口专业",
      count: +(j.count || j.n || 6), applied: j.applied || 0, hired: j.hired || 0,
      pay: j.pay || "3,200–4,000 元/月", place: j.place || (c ? c.area : "河源高新区"),
      desc: j.desc || "企业提交的实习岗位，不安排夜班与超时加班，购买实习责任险。",
      status: j.status === "待学校审核" ? "待系部初审" : (j.status || "待系部初审"),
      deptCheck: j.deptCheck || "待审", officeCheck: j.officeCheck || "待审",
      createdAt: j.createdAt || j.time || TODAY
    });
  });
  function jobToRow(j) {
    const c = companyByName(j.company);
    const dept = j.dept || (c && c.depts && c.depts[0]) || DEPT_NAMES[0];
    return {
      id: j.id, name: j.title || j.name, companyId: c ? c.id : "", company: j.company,
      industry: c ? c.industry : "校企合作", depts: [dept], dept, major: j.major || "",
      need: +j.count || 0, filled: +j.hired || 0, applied: +j.applied || 0,
      salary: String(j.pay || "").replace(/\s*元\/月$/, ""), hours: "每日 8 小时 · 不安排夜班",
      night: "否", food: j.place || "包食宿", status: j.status,
      deptCheck: j.deptCheck || "待审", officeCheck: j.officeCheck || "待审",
      desc: j.desc || "", time: j.createdAt || TODAY, _job: j
    };
  }
  function postAuditHtml(r) {
    if (!r._job) {
      const done = r.status !== "待审核" && r.status !== "已下架";
      return `<div class="it-pills"><span class="it-pill ${done ? "ok" : "cur"}">${done ? icon("check-line") : ""}已核验</span></div>`;
    }
    const dDone = r.deptCheck && r.deptCheck.startsWith("已通过");
    const dErr = r.status === "已驳回" && !dDone;
    const oDone = r.officeCheck && r.officeCheck.startsWith("已");
    const oErr = r.status === "已驳回" && dDone;
    const p = (lb, ok, cur, err) => `<span class="it-pill ${err ? "err" : ok ? "ok" : cur ? "cur" : ""}">${ok ? icon("check-line") : ""}${lb}</span>`;
    return `<div class="it-pills">${p("系部初审", dDone, r.status === "待系部初审", dErr)}<span class="it-pill-sep">/</span>${p("招就终审", oDone, r.status === "待招就科终审", oErr)}</div>`;
  }
  PC.page("intern/post", {
    render(el, ctx) {
      const list = () => {
        const co = entCo();
        const shared = DOMAIN.JOBS.map(jobToRow).filter(p => co ? p.company === co : PC.scope.level === "school" ? true : PC.scope.level === "dept" ? p.depts.includes(PC.scope.dept) : scopedCompanies().some(c => c.name === p.company));
        const local = co ? POSTS.filter(p => p.company === co) : PC.scope.level === "school" ? POSTS : PC.scope.level === "dept" ? POSTS.filter(p => p.depts.includes(PC.scope.dept)) : POSTS.filter(p => scopedCompanies().some(c => c.id === p.companyId));
        return shared.concat(local);
      };
      const appList = () => {
        const co = entCo();
        const base = PC.scopeFilter(DOMAIN.APPLICATIONS);
        return co ? base.filter(a => a.company === co) : base;
      };
      const isPending = p => ["待系部初审", "待招就科终审", "待审核"].includes(p.status);
      const isOnline = p => p.status === "已上架" || p.status === "招募中";
      const renderKpi = () => {
        const L = list();
        const apps = appList();
        const waitDept = L.filter(p => p.status === "待系部初审").length;
        const waitOff = L.filter(p => p.status === "待招就科终审").length;
        const waitOld = L.filter(p => p.status === "待审核").length;
        el.querySelector("[data-kpi]").innerHTML = kpis([
          { label: "岗位总数", value: L.length, unit: "个", icon: "briefcase-4-line", foot: `统一后台维护（含协同 ${DOMAIN.JOBS.length} 个）` },
          { label: "已上架 / 招募中", value: L.filter(isOnline).length, unit: "个", icon: "megaphone-line", foot: "同步开放至学生端岗位双选" },
          { label: "学生简历投递", value: apps.length, unit: "份", icon: "contacts-book-2-line", foot: `已录用/确认 ${apps.filter(a => a.status === "已录用" || a.status === "学生已确认").length} 人` },
          { label: "待两级审核", value: L.filter(isPending).length, unit: "个", icon: "survey-line", tone: L.some(isPending) ? "warn" : "", foot: `初审 ${waitDept} · 终审 ${waitOff}${waitOld ? ` · 存量 ${waitOld}` : ""}` }
        ], 4);
      };
      const isStdPost = !!(window.App && App.isStandard && App.isStandard());
      el.innerHTML = `${PC.header({
        title: "岗位与简历录用",
        desc: isStdPost
          ? "由招就科与专业部在统一后台维护企业岗位与简历录用，实行系部初审与招就科终审"
          : "由招就科与专业部在统一后台代维护企业岗位与简历录用（后续如需企业专人协同可按权限开放 · 预算外）；实行系部初审与招就科终审",
        actions: `<button class="btn" data-imp-single>${icon("file-excel-2-line")}单企业导入实习生</button>${isStdPost ? "" : `<button class="btn" data-ent-perm>${icon("shield-user-line")}企业协同权限（预算外）</button>`}<button class="btn primary" data-new>${icon("add-line")}发布岗位</button>`
      })}
        ${entBanner()}
        <div data-kpi></div>
        <div class="card" data-tabs></div>`;
      renderKpi();
      function reviewJob(p, act) {
        if (p._job) {
          const j = p._job;
          if (act === "deptOk") {
            j.status = "待招就科终审";
            j.deptCheck = `已通过（${j.dept}）`;
            STORE.log(ME, "岗位系部对口初审通过", `${j.id} ${j.title}`);
            STORE.emit("job:update", { job: j });
            toast(`「${j.title}」系部对口初审通过，已流转至招就科终审`, "ok");
          } else if (act === "officeOk") {
            j.status = "已上架";
            j.officeCheck = "已备案上架";
            STORE.log(ME, "岗位招就科终审上架", `${j.id} ${j.title}`);
            STORE.emit("job:update", { job: j });
            toast(`「${j.title}」招就科终审通过并已上架，学生端可实时投递`, "ok");
          } else if (act === "reject") {
            if (j.status === "待系部初审") j.deptCheck = "已驳回（待修改）";
            else j.officeCheck = "已驳回（待修改）";
            j.status = "已驳回";
            STORE.log(ME, "驳回实习岗位", `${j.id} ${j.title}`);
            STORE.emit("job:update", { job: j });
            toast(`已驳回「${j.title}」，请修改后重新提交`, "warn");
          }
          PC.refreshSide();
        } else {
          if (act === "reject") { p.status = "已下架"; STORE.log(ME, "驳回实习岗位", p.id); toast("已下架该岗位", "warn"); }
          else { p.status = "招募中"; STORE.log(ME, "审核通过实习岗位", p.id); toast("岗位已开放分配", "ok"); }
        }
        t && t.reload(); renderKpi();
      }
      const postTone = s => ({ "已上架": "ok", "招募中": "brand", "已满员": "ok", "待系部初审": "accent", "待招就科终审": "warn", "待审核": "accent", "已驳回": "danger", "已下架": "" }[s] || "");
      const appTone = s => ({ "已投递": "accent", "面试邀请": "brand", "已录用": "ok", "学生已确认": "ok", "已婉拒": "" }[s] || "");
      let t = null, at = null;
      UI.tabs(el.querySelector("[data-tabs]"), [
        {
          key: "posts", label: "岗位库与两级审核",
          render(box) {
            t = table(box, {
              rowKey: "id", pageSize: 10, dataFn: list, selectable: true,
              filters: [
                { key: "q", placeholder: "岗位 / 企业", match: (r, v) => (r.name + r.company + (r.major || "")).includes(v) },
                { key: "dept", label: "专业部", type: "select", options: DEPT_NAMES, match: (r, v) => r.depts.includes(v), width: 150 },
                { key: "status", label: "状态", type: "select", options: ["待系部初审", "待招就科终审", "已上架", "已驳回", "招募中", "已满员", "待审核", "已下架"], width: 130 }
              ],
              batchActions: [{ text: "批量推进审核", icon: "checkbox-circle-line", onClick: (rows, api) => {
                const td = rows.filter(isPending);
                td.forEach(r => {
                  if (r._job) {
                    if (r.status === "待系部初审") { r._job.status = "待招就科终审"; r._job.deptCheck = `已通过（${r._job.dept}）`; STORE.emit("job:update", { job: r._job }); }
                    else if (r.status === "待招就科终审") { r._job.status = "已上架"; r._job.officeCheck = "已备案上架"; STORE.emit("job:update", { job: r._job }); }
                  } else r.status = "招募中";
                });
                STORE.log(ME, "批量审核实习岗位", td.length + " 个");
                PC.refreshSide();
                toast(`已批量推进 ${td.length} 个岗位审核`, "ok");
                api.clearSelection(); renderKpi();
              } }],
              columns: [
                { title: "岗位编号", width: 98, render: r => `<span class="num">${esc(r.id)}</span>` },
                { title: "岗位名称", render: r => `<b>${esc(r.name)}</b>${r._job ? " " + tag("在线双选", "brand") : ""}` },
                { title: "企业", render: r => `<span class="ellipsis" style="max-width:190px;display:inline-block;vertical-align:middle;">${esc(r.company)}</span>` },
                { title: "对口专业部", render: r => `<span class="muted">${r.depts.map(shortDept).join("、")}${r.major ? " · " + esc(r.major) : ""}</span>` },
                { title: "需求 / 已录", align: "right", width: 86, render: r => `<span class="num">${r.need} / ${r.filled}</span>` },
                { title: "月报酬（元）", render: r => `<span class="num">${esc(r.salary)}</span>` },
                { title: "两级审核", width: 165, render: r => postAuditHtml(r) },
                { title: "状态", width: 108, render: r => tag(r.status, postTone(r.status)) },
                { title: "操作", cls: "c-ops", render: r => {
                  if (r.status === "待系部初审") return ops([{ op: "deptOk", text: "系部初审" }, { op: "reject", text: "驳回", danger: true }]);
                  if (r.status === "待招就科终审") return ops([{ op: "officeOk", text: "终审上架" }, { op: "reject", text: "驳回", danger: true }]);
                  return ops([{ op: "view", text: r.status === "待审核" ? "审核" : "详情" }]);
                } }
              ],
              onRowClick: r => openPost(r),
              onOp: (op, r) => {
                if (op === "deptOk" || op === "officeOk" || op === "reject") reviewJob(r, op);
                else openPost(r);
              }
            });
          }
        },
        {
          key: "apps", label: `简历筛选与录用（校方代维）`, badge: String(appList().filter(a => a.status === "已投递" || a.status === "面试邀请").length || ""),
          render(box) {
            at = table(box, {
              rowKey: "id", pageSize: 10, dataFn: appList,
              toolbarLeft: `<span class="muted" style="font-size:12px;">整合原企业端简历筛选功能：日常由招就科/系部联系企业确认后直接操作面试与录用，实时同步学生小程序端</span>`,
              filters: [
                { key: "q", placeholder: "学生 / 岗位 / 企业", match: (r, v) => (r.name + r.jobTitle + r.company + r.cls).includes(v) },
                { key: "status", label: "状态", type: "select", options: ["已投递", "面试邀请", "已录用", "学生已确认", "已婉拒"], width: 120 }
              ],
              columns: [
                { title: "投递编号", width: 96, render: r => `<span class="num">${esc(r.id)}</span>` },
                { title: "学生", render: r => `<b>${esc(r.name)}</b> <span class="muted">${esc(r.cls)}</span>` },
                { title: "投递企业 / 岗位", render: r => `<div><b>${esc(r.jobTitle)}</b></div><div class="muted" style="font-size:11px;">${esc(r.company)}</div>` },
                { title: "德育 / 证书", render: r => `<span class="num">${r.moral || 88}分</span> · <span class="muted">${esc((r.certs || []).join("、") || "常规")}</span>` },
                { title: "投递时间", render: r => `<span class="num muted">${esc((r.time || "").slice(5))}</span>` },
                { title: "状态", render: r => tag(r.status, appTone(r.status)) },
                { title: "操作", cls: "c-ops", render: r => {
                  if (r.status === "已投递") return ops([{ op: "interview", text: "发面试" }, { op: "hire", text: "直接录用" }, { op: "rej", text: "婉拒", danger: true }]);
                  if (r.status === "面试邀请") return ops([{ op: "hire", text: "确认录用" }, { op: "rej", text: "婉拒", danger: true }]);
                  return `<span class="muted">—</span>`;
                } }
              ],
              onOp: (op, a) => {
                if (op === "interview") {
                  a.status = "面试邀请"; a.interviewTime = "2026-12-06 14:30 · 企业线上面试";
                  STORE.log(ME, "代企业发送面试邀请", `${a.name} · ${a.jobTitle}`);
                  STORE.emit("app:update", { app: a });
                  toast(`已向 ${a.name} 发送面试通知并同步小程序`, "ok");
                } else if (op === "hire") {
                  a.status = "已录用";
                  const j = DOMAIN.JOBS.find(x => x.id === a.jobId); if (j) j.hired = (j.hired || 0) + 1;
                  STORE.log(ME, "代企业确认实习录用", `${a.name} · ${a.company} · ${a.jobTitle}`);
                  STORE.emit("app:update", { app: a });
                  toast(`已录用 ${a.name}，学生可在小程序确认录用并生成三方协议`, "ok");
                } else if (op === "rej") {
                  a.status = "已婉拒";
                  STORE.log(ME, "婉拒实习投递", `${a.name} · ${a.jobTitle}`);
                  STORE.emit("app:update", { app: a });
                  toast(`已婉拒 ${a.name} 的投递申请`, "info");
                }
                at && at.reload(); renderKpi();
              }
            });
          }
        }
      ]);
      function openPost(p) {
        const stu = INTERNS.filter(i => i.companyId === p.companyId && i.post === p.name);
        const dDone = p._job ? (p.deptCheck && p.deptCheck.startsWith("已通过")) : p.status !== "待审核";
        const oDone = p._job ? (p.officeCheck && p.officeCheck.startsWith("已")) : p.status !== "待审核";
        const isRej = p.status === "已驳回";
        const flowHtml = p._job ? steps([
          { label: "岗位提交", meta: p.time, state: "done" },
          { label: "系部对口初审", meta: esc(p.deptCheck), state: isRej && !dDone ? "err" : dDone ? "done" : "cur" },
          { label: "招就科终审上架", meta: esc(p.officeCheck), state: isRej && dDone ? "err" : oDone ? "done" : dDone ? "cur" : "" },
          { label: "学生端双选", meta: p.status === "已上架" ? `投递 ${p.applied} 份` : "", state: p.status === "已上架" ? "done" : "" }
        ]) : "";
        const footer = p.status === "待系部初审" ? [
          { text: "关闭" },
          { text: "驳回", type: "danger", onClick: () => reviewJob(p, "reject") },
          { text: "系部对口初审通过", type: "primary", onClick: () => reviewJob(p, "deptOk") }
        ] : p.status === "待招就科终审" ? [
          { text: "关闭" },
          { text: "驳回", type: "danger", onClick: () => reviewJob(p, "reject") },
          { text: "招就科终审上架", type: "primary", onClick: () => reviewJob(p, "officeOk") }
        ] : p.status === "待审核" ? [
          { text: "驳回", onClick: () => reviewJob(p, "reject") },
          { text: "审核通过", type: "primary", onClick: () => reviewJob(p, "officeOk") }
        ] : isOnline(p) ? [
          { text: "关闭" },
          { text: "下架", onClick: () => { if (p._job) { p._job.status = "已驳回"; STORE.emit("job:update", { job: p._job }); } else p.status = "已下架"; STORE.log(ME, "下架实习岗位", p.id); toast("岗位已下架", "ok"); t && t.reload(); renderKpi(); } }
        ] : [{ text: "关闭" }];
        drawer({
          title: `岗位 · ${esc(p.name)}`, width: 760,
          body: `<div class="row" style="gap:8px;margin-bottom:12px;">${tag(p.status, postTone(p.status))}<b>${esc(p.company)}</b></div>
            ${flowHtml ? `<div style="margin-bottom:14px;">${flowHtml}</div>` : ""}
            ${desc([["岗位编号", esc(p.id)], ["发布时间", p.time.slice(0, 10)], ["需求人数", p.need + " 人"], ["已录用 / 安排", p.filled + " 人"], ["月报酬", esc(p.salary) + " 元"], ["工作地点 / 食宿", esc(p.food)], ["工时制度", p.hours], ["夜班 / 加班", "不安排（协议约定）"], ["劳动防护", "企业提供岗位所需劳保用品", true], ["岗位要求与说明", esc(p.desc || `对口${p.depts.map(shortDept).join("、")}专业；完成岗前安全教育`), true]])}
            ${card(`已安排学生（${stu.length}）`, stu.length ? `<table class="tbl"><thead><tr><th>姓名</th><th>班级</th><th>企业导师</th><th>上岗日期</th></tr></thead><tbody>${stu.slice(0, 8).map(i => `<tr><td>${esc(i.name)}</td><td>${esc(i.cls)}</td><td>${esc(i.mentor)}</td><td class="num">${i.start}</td></tr>`).join("")}</tbody></table>${stu.length > 8 ? `<div class="muted mt12" style="font-size:12px;">另有 ${stu.length - 8} 人</div>` : ""}` : UI.empty("暂未安排"), "", true)}`,
          footer
        });
      }
      UI.on(el, "click", "[data-imp-single]", () => openInternPlacementImport({ mode: "single", onDone: () => { t && t.reload(); renderKpi(); } }));
      UI.on(el, "click", "[data-ent-perm]", openEntBudgetModal);
      UI.on(el, "click", "[data-new]", () => {
        const f = [
          { key: "company", label: "实习单位", type: "select", required: true, placeholder: "请选择", options: scopedCompanies().filter(c => c.rating !== "D").slice(0, 60).map(c => ({ value: c.id, label: c.name })) },
          { key: "name", label: "岗位名称", required: true }, { key: "need", label: "需求人数", type: "number", required: true, value: 10 },
          { key: "salary", label: "月报酬（元）", required: true, placeholder: "例：3000–3800" }, { key: "food", label: "工作地点 / 食宿", type: "select", options: ["河源高新区 · 包食宿", "包住宿 · 餐补", "包工作餐", "不提供"] },
          { key: "hours", label: "工时制度", type: "select", options: ["每日 8 小时 · 每周不超过 40 小时"] }, { key: "req", label: "岗位要求", type: "textarea", full: true }
        ];
        drawer({ title: "发布实习岗位（校方代维 / 协同）", width: 760, body: form(f), footer: [{ text: "取消" }, { text: "提交并上架", type: "primary", onClick: dd => {
          const v = readForm(dd.body, f); if (!v) return false;
          const c = companyById(v.company);
          const job = { id: "GW" + (202601 + DOMAIN.JOBS.length + 1), company: c.name, title: v.name, dept: c.depts[0], major: (DEPTS.find(d => d.name === c.depts[0]) || DEPTS[0]).majors[0], count: +v.need, applied: 0, hired: 0, pay: v.salary + " 元/月", place: v.food, desc: v.req || "校方核验发布，8 小时白班，购买实习责任险。", status: "已上架", deptCheck: `已通过（${c.depts[0]}）`, officeCheck: "已备案上架", createdAt: TODAY };
          DOMAIN.JOBS.unshift(job);
          STORE.log(ME, "发布实习岗位", `${c.name} ${v.name}`);
          STORE.emit("job:add", { job });
          toast("岗位已发布并同步至学生小程序端", "ok"); t && t.reload(); renderKpi();
        } }] });
      });
      bindStore(el, ["job:add", "job:update", "app:add", "app:update"], () => { t && t.reload(); at && at.reload(); renderKpi(); });
    }
  });

  // =========================================================
  // 4. 三方协议（整合 DOMAIN.AGREEMENTS + 四方签章 + 退岗重派）
  // =========================================================
  const EXTRA_AGREE = [];
  function agToRow(a) {
    const c = companyByName(a.company);
    const inter = INTERNS.find(x => x.no === a.no);
    return {
      id: a.id, agreeNo: a.id, no: a.no, name: a.name, cls: a.cls, dept: a.dept,
      company: a.company, companyId: c ? c.id : "", post: a.jobTitle,
      salary: inter ? inter.salary : 3600, start: a.start, end: a.end || "2027-06-30",
      mentor: a.mentor || "王主管", agree: a.status,
      studentSigned: !!a.studentSigned, parentSigned: !!a.parentSigned,
      companySigned: !!a.companySigned, schoolFiled: !!a.schoolFiled,
      insurance: a.insurance || "", _ag: a
    };
  }
  function hasAgreeRisk(r) {
    return DOMAIN.RISKS.some(x => x.no === r.no && x.status !== "closed") ||
      DOMAIN.REASSIGN_REQS.some(x => x.no === r.no && x.status === "待处理");
  }
  function agreeSignHtml(r) {
    if (r.agree === "已解约") return `<div class="it-pills"><span class="it-pill err">已解约重派</span></div>`;
    const stu = r._ag ? r.studentSigned : true;
    const par = r._ag ? r.parentSigned : (r.agree !== "待监护人签字" && r.agree !== "待家长确认");
    const ent = r._ag ? r.companySigned : (r.agree === "已生效" || r.agree === "待招就科备案");
    const sch = r._ag ? r.schoolFiled : (r.agree === "已生效");
    const p = (lb, ok, cur) => `<span class="it-pill ${ok ? "ok" : cur ? "cur" : ""}">${ok ? icon("check-line") : ""}${lb}</span>`;
    return `<div class="it-pills">${p("学生", stu, !stu)}<span class="it-pill-sep">/</span>${p("家长", par, stu && !par)}<span class="it-pill-sep">/</span>${p("企业+险", ent, par && !ent)}<span class="it-pill-sep">/</span>${p("备案", sch, ent && !sch)}</div>`;
  }
  function fileAgreement(r, done) {
    if (r._ag) {
      r._ag.schoolFiled = true;
      r._ag.status = "已生效";
      if (!r._ag.insurance) r._ag.insurance = `人保实习责任险_2026_${r.no.slice(-4)}.pdf`;
    }
    r.agree = "已生效";
    const inter = INTERNS.find(x => x.no === r.no);
    if (inter) { inter.agree = "已生效"; inter.status = "在岗"; }
    STORE.log(ME, "三方协议核验保险并备案生效", `${r.agreeNo} · ${r.name} · ${r.company}`);
    STORE.emit("agreement:sign", { agreement: r._ag || r, actor: "school" });
    PC.refreshSide();
    toast(`已核验责任险并备案生效：${r.name}（${r.agreeNo}）`, "ok");
    done && done();
  }
  function execReassign(r, req, done) {
    confirm(`确定为 <b>${esc(r.name)}</b>（${esc(r.company)}）办理退岗重派？原三方协议将置为<b>已解约</b>，学生退回双选重新匹配岗位。`, () => {
      if (r._ag) r._ag.status = "已解约";
      const ag = DOMAIN.AGREEMENTS.find(x => x.no === r.no && x.company === r.company);
      if (ag) ag.status = "已解约";
      const inter = INTERNS.find(x => x.no === r.no);
      if (inter) { inter.agree = "已解约"; inter.status = "待重派"; }
      const targetReq = req || DOMAIN.REASSIGN_REQS.find(x => x.no === r.no && x.status === "待处理");
      if (targetReq) {
        targetReq.status = "已解约重派";
      } else {
        DOMAIN.REASSIGN_REQS.unshift({
          id: "TG" + String(20261202 + DOMAIN.REASSIGN_REQS.length),
          no: r.no, name: r.name, cls: r.cls, dept: r.dept, company: r.company,
          reason: "招就科风险联动解除原协议，退回双选重派", from: "三方协议台账", status: "已解约重派", time: nowStr()
        });
      }
      const c = companyByName(r.company);
      if (c) c.logs.unshift({ time: nowStr(), text: `${ME} 办理 ${esc(r.name)} 退岗解约重派，纳入年度信用复核`, tone: "warn" });
      STORE.log(ME, "三方协议退岗解约重派", `${r.name} · ${r.company}`);
      STORE.emit("agreement:sign", { agreement: ag || r._ag || r, actor: "school" });
      STORE.emit("reassign:update", { req: targetReq || DOMAIN.REASSIGN_REQS[0] });
      PC.refreshSide();
      toast(`已解除原协议并将 ${r.name} 退回双选重派`, "ok");
      done && done();
    }, { danger: true, okText: "确认解约并退回双选" });
  }
  function openAgreement(i, done) {
    const st = i.agree;
    const isShared = !!i._ag;
    const riskFlag = st === "已生效" && hasAgreeRisk(i);
    const sign = isShared ? [
      { label: "学生确认", meta: esc(i.name), state: i.studentSigned ? "done" : "cur" },
      { label: "家长监护人签字", meta: i.parentSigned ? "已电子签" : "待家长确认", state: i.parentSigned ? "done" : i.studentSigned ? "cur" : "" },
      { label: "企业盖章 + 责任险", meta: i.companySigned ? "已盖章传险" : "待企业处理", state: i.companySigned ? "done" : i.parentSigned ? "cur" : "" },
      { label: "招就科备案生效", meta: i.schoolFiled ? i.start : "待校方核验", state: st === "已解约" ? "err" : i.schoolFiled ? "done" : i.companySigned ? "cur" : "" }
    ] : [
      { label: "学生确认", meta: esc(i.name), state: "done" },
      { label: "监护人签字", meta: "电子签", state: st === "待监护人签字" ? "cur" : "done" },
      { label: "企业盖章 + 责任险", meta: esc((i.company || "").slice(0, 6)), state: st === "待企业盖章" ? "cur" : "done" },
      { label: "招就科备案生效", meta: st === "已生效" ? i.start : "", state: st === "已解约" ? "err" : st === "已生效" ? "done" : "cur" }
    ];
    const agreeTone = s => ({ "已生效": "ok", "待招就科备案": "brand", "待企业盖章": "accent", "待家长确认": "warn", "已解约": "danger" }[s] || "warn");
    drawer({
      title: `三方协议 · ${i.agreeNo}`, width: 760,
      body: `<div class="row wrap" style="gap:8px;margin-bottom:14px;">${tag(st, agreeTone(st))}${riskFlag ? tag("关联未结风险", "danger") : ""}<b>${esc(i.name)}</b><span class="muted">${esc(i.cls)} · ${esc(i.company)}</span></div>
        ${steps(sign)}
        <div class="mt16">${desc([["甲方（学校）", "河源理工学校"], ["乙方（实习单位）", esc(i.company)], ["丙方（学生）", `${esc(i.name)}（${esc(i.no)}）`], ["监护人", isShared ? (i.parentSigned ? tag("家长已电子签字", "ok") : tag("待家长签字", "warn")) : "已绑定 · 电子签"], ["实习岗位", esc(i.post)], ["实习期限", `${i.start} 至 ${i.end || "2027-06-30"}`], ["实习报酬", `¥${fmt(i.salary)} / 月，每月 15 日前发放`], ["工作时间", "每日不超过 8 小时，不安排加班和夜班"], ["实习责任险", isShared ? (i.insurance ? tag(i.insurance, "ok") : tag("待企业上传", "warn")) : "学校统一投保 · 人保财险河源市分公司"], ["企业导师", esc(i.mentor)]])}</div>
        ${card("协议要点核验", `<div class="it-chk-list">${["岗位与所学专业对口或相近", "报酬不低于同岗位试用期工资的 80%", "不安排夜班、加班及高危作业", "企业提供必要的劳动防护用品与岗前安全培训", "实习责任保险覆盖实习期全程"].map(x => `<div class="row">${icon("checkbox-circle-line")}<span>${x}</span></div>`).join("")}</div>`)}`,
      footer: st === "待招就科备案" ? [
        { text: "关闭" },
        { text: "核验保险并备案生效", type: "primary", onClick: () => fileAgreement(i, done) }
      ] : st === "已生效" ? [
        { text: "关闭" },
        ...(riskFlag ? [{ text: "退岗重派", type: "danger", onClick: () => execReassign(i, null, done) }] : []),
        { text: "下载协议", onClick: () => { STORE.log(ME, "下载三方协议", i.agreeNo); toast(`已下载《${i.agreeNo} 三方协议.pdf》`, "ok"); } }
      ] : st === "已解约" ? [{ text: "关闭" }] : [
        { text: "关闭" },
        { text: "催签", onClick: () => { STORE.log(ME, "三方协议催签", i.agreeNo); toast(`已向${st.replace("待", "").replace("盖章", "").replace("签字", "")}推送签署提醒`, "ok"); } },
        ...(st === "待企业盖章" ? [{
          text: "代企业盖章并登记责任险",
          type: "primary",
          onClick: () => {
            if (i._ag) { i._ag.companySigned = true; i._ag.insurance = `人保实习责任险_2026_${i.no.slice(-4)}.pdf`; i._ag.status = "待招就科备案"; }
            i.companySigned = true; i.agree = "待招就科备案";
            STORE.log(ME, "代企业盖章并登记实习责任险", `${i.agreeNo} · ${i.name}`);
            STORE.emit("agreement:sign", { agreement: i._ag || i, actor: "school_for_ent" });
            PC.refreshSide();
            toast(`已代企业完成盖章与保险登记，${i.agreeNo} 流转至待备案`, "ok");
            done && done();
          }
        }] : []),
        { text: st === "变更待审" ? "审核通过" : "直接备案生效", onClick: () => fileAgreement(i, done) }
      ]
    });
  }
  PC.page("intern/agreement", {
    render(el, ctx) {
      const list = () => {
        const co = entCo();
        const shared = PC.scopeFilter(DOMAIN.AGREEMENTS).map(agToRow);
        const sharedNos = new Set(shared.map(x => x.no));
        const rest = PC.scopeFilter(EXTRA_AGREE).concat(scopedInterns().filter(x => !sharedNos.has(x.no)));
        const all = shared.concat(rest);
        return co ? all.filter(x => x.company === co) : all;
      };
      const reqList = () => {
        const co = entCo();
        const base = PC.scopeFilter(DOMAIN.REASSIGN_REQS);
        return co ? base.filter(x => x.company === co) : base;
      };
      const agreeTone = s => ({ "已生效": "ok", "待招就科备案": "brand", "待企业盖章": "accent", "待家长确认": "warn", "已解约": "danger" }[s] || "warn");
      const renderKpi = () => {
        const L = list();
        const waitFile = L.filter(i => i.agree === "待招就科备案").length;
        const waitReassign = reqList().filter(r => r.status === "待处理").length;
        el.querySelector("[data-kpi]").innerHTML = kpis([
          { label: "协议总数", value: fmt(L.length), unit: "份", icon: "contract-line", foot: `在线签署 ${DOMAIN.AGREEMENTS.length} 份` },
          { label: "已备案生效", value: fmt(L.filter(i => i.agree === "已生效").length), unit: "份", icon: "checkbox-circle-line", foot: `签订率 ${DATA.pct(L.filter(i => i.agree === "已生效").length, L.length || 1)}%` },
          { label: "待招就科备案", value: waitFile, unit: "份", icon: "shield-check-line", tone: waitFile ? "warn" : "", foot: `含已完成企业盖章传险` },
          { label: "退岗重派待处理", value: waitReassign, unit: "单", icon: "swap-line", tone: waitReassign ? "danger" : "", foot: `累计申请 ${reqList().length} 单` }
        ], 4);
      };
      const isStdAgr = !!(window.App && App.isStandard && App.isStandard());
      el.innerHTML = `${PC.header({ title: "三方协议与在岗", desc: "支持单企业或混合企业 Excel 批量导入学生实习安排，自动生成三方协议与在岗台账；完整覆盖学生确认 → 家长签字 → 企业盖章/责任险 → 招就科备案生效", actions: `<button class="btn" data-imp-single>${icon("building-line")}单企业批量导入</button><button class="btn" data-imp-mixed>${icon("file-excel-2-line")}混合企业批量导入</button>${isStdAgr ? "" : `<button class="btn" data-ent-perm>${icon("shield-user-line")}企业协同权限</button>`}<button class="btn primary" data-new>${icon("add-line")}新建协议</button>` })}
        ${entBanner()}
        <div data-kpi></div>
        <div class="card" data-tbl></div>
        <div class="card" data-req-card>
          <div class="card-hd"><h3>退岗与换企申请处理</h3><div class="row"><span class="muted" style="font-size:12px;">风险核实或企业发起的解约重派队列</span></div></div>
          <div data-req-tbl></div>
        </div>`;
      renderKpi();
      let rt;
      const reloadAll = () => { t.reload(); rt && rt.reload(); renderKpi(); };
      const t = table(el.querySelector("[data-tbl]"), {
        rowKey: "id", pageSize: 10, dataFn: list, selectable: true,
        filters: [
          { key: "q", placeholder: "学生 / 企业 / 协议编号", width: 210, match: (r, v) => (r.name + r.company + r.agreeNo + r.no).includes(v) },
          { key: "agree", label: "状态", type: "select", options: ["待招就科备案", "待企业盖章", "待家长确认", "已生效", "已解约", "变更待审", "待监护人签字"], width: 140 },
          { key: "dept", label: "专业部", type: "select", options: DEPT_NAMES, width: 150 }
        ],
        batchActions: [{ text: "批量催签", icon: "notification-3-line", onClick: (rows, api) => { const td = rows.filter(r => r.agree !== "已生效" && r.agree !== "已解约"); STORE.log(ME, "批量催签三方协议", td.length + " 份"); toast(`已对 ${td.length} 份未生效协议推送签署提醒`, "ok"); api.clearSelection(); } }],
        columns: [
          { title: "协议编号", width: 106, render: r => `<span class="num">${esc(r.agreeNo)}</span>` },
          { title: "学生", render: r => `<b>${esc(r.name)}</b> <span class="muted">${esc(r.no)}</span>` },
          { title: "班级", render: r => esc(r.cls) },
          { title: "实习单位", render: r => `<span class="ellipsis" style="max-width:190px;display:inline-block;vertical-align:middle;">${esc(r.company)}</span>` },
          { title: "岗位", render: r => esc(r.post) },
          { title: "四方签章与保险", width: 220, render: r => agreeSignHtml(r) },
          { title: "状态", width: 136, render: r => `<span class="row" style="gap:4px;flex-wrap:nowrap;">${tag(r.agree, agreeTone(r.agree))}${r.agree === "已生效" && hasAgreeRisk(r) ? tag("风控", "danger") : ""}</span>` },
          { title: "操作", cls: "c-ops", render: r => {
            if (r.agree === "待招就科备案") return ops([{ op: "file", text: "核验保险并备案生效" }]);
            if (r.agree === "已生效" && hasAgreeRisk(r)) return ops([{ op: "reassign", text: "退岗重派", danger: true }, { op: "v", text: "详情" }]);
            return ops([{ op: "v", text: r.agree === "已生效" || r.agree === "已解约" ? "查看" : "处理" }]);
          } }
        ],
        onRowClick: r => openAgreement(r, reloadAll),
        onOp: (op, r) => {
          if (op === "file") fileAgreement(r, reloadAll);
          else if (op === "reassign") execReassign(r, null, reloadAll);
          else openAgreement(r, reloadAll);
        }
      });
      rt = table(el.querySelector("[data-req-tbl]"), {
        rowKey: "id", pageSize: 5, dataFn: reqList, pager: false,
        columns: [
          { title: "申请编号", width: 110, render: r => `<span class="num">${esc(r.id)}</span>` },
          { title: "学生", render: r => `<b>${esc(r.name)}</b> <span class="muted">${esc(r.cls)}</span>` },
          { title: "原实习企业", render: r => esc(r.company) },
          { title: "来源", width: 130, render: r => tag(r.from, "brand") },
          { title: "退岗 / 换企原因", render: r => `<span class="muted">${esc(r.reason)}</span>` },
          { title: "申请时间", width: 135, render: r => `<span class="num">${esc(r.time)}</span>` },
          { title: "状态", width: 100, render: r => tag(r.status, r.status === "待处理" ? "accent" : r.status === "已解约重派" ? "ok" : "") },
          { title: "操作", cls: "c-ops", render: r => r.status === "待处理" ? ops([{ op: "approve", text: "解约并退回双选", danger: true }, { op: "deny", text: "驳回" }]) : `<span class="muted">—</span>` }
        ],
        onOp: (op, req) => {
          if (op === "approve") {
            const ag = DOMAIN.AGREEMENTS.find(x => x.no === req.no && x.company === req.company);
            const row = ag ? agToRow(ag) : { no: req.no, name: req.name, cls: req.cls, dept: req.dept, company: req.company };
            execReassign(row, req, reloadAll);
          } else {
            req.status = "已驳回";
            STORE.log(ME, "驳回退岗重派申请", `${req.id} ${req.name}`);
            STORE.emit("reassign:update", { req });
            toast("已驳回退岗申请", "info");
            reloadAll();
          }
        }
      });
      UI.on(el, "click", "[data-imp-single]", () => openInternPlacementImport({ mode: "single", onDone: reloadAll }));
      UI.on(el, "click", "[data-imp-mixed]", () => openInternPlacementImport({ mode: "mixed", onDone: reloadAll }));
      UI.on(el, "click", "[data-ent-perm]", openEntBudgetModal);
      UI.on(el, "click", "[data-new]", () => {
        const stuOpts = PC.perm.allowedStudents().map(s => ({ value: s.no, label: `${s.name} · ${s.no} · ${s.cls}` }));
        const f = [
          { key: "students", label: "选择学生（支持搜索/多选批量建协议）", type: "select", multiple: true, full: true, required: true, options: stuOpts, placeholder: "搜索姓名 / 学号 / 班级，可多选学生" },
          { key: "company", label: "实习单位", type: "select", required: true, placeholder: "搜索选择合作企业", options: COMPANIES.filter(c => c.rating !== "D" && (!entCo() || c.name === entCo())).map(c => ({ value: c.id, label: c.name })) },
          { key: "post", label: "实习岗位", required: true, placeholder: "例：加工中心操作员" },
          { key: "salary", label: "月报酬（元）", type: "number", required: true, value: 3200 },
          { key: "start", label: "开始日期", type: "date", required: true, value: "2026-12-14" },
          { key: "end", label: "结束日期", type: "date", value: "2027-06-30" }
        ];
        drawer({ title: "新建三方协议（支持多选学生）", width: 760, body: form(f), footer: [{ text: "取消" }, { text: "发起签署", type: "primary", onClick: dd => {
          const v = readForm(dd.body, f); if (!v) return false;
          const c = companyById(v.company);
          const nos = Array.isArray(v.students) ? v.students : [v.students];
          nos.forEach((no, idx) => {
            const stu = DATA.STUDENTS.find(s => s.no === no);
            if (!stu) return;
            const ag = { id: "XY" + String(20261204 + DOMAIN.AGREEMENTS.length + idx), no: stu.no, name: stu.name, cls: stu.cls, dept: stu.dept, company: c.name, jobTitle: v.post, mentor: c.mentors[0], start: v.start, end: v.end || "2027-06-30", studentSigned: true, parentSigned: true, companySigned: false, schoolFiled: false, insurance: "", status: "待企业盖章", createdAt: nowStr() };
            DOMAIN.AGREEMENTS.unshift(ag);
          });
          STORE.log(ME, "发起三方协议签署", `${nos.length} 名学生 · ${c.name}`);
          STORE.emit("agreement:sign", { batch: true, count: nos.length, actor: "school" });
          toast(`已为 ${nos.length} 名学生生成三方协议，可点击「处理」代录企业盖章与责任险`, "ok"); reloadAll();
        } }] });
      });
      bindStore(el, ["agreement:sign", "reassign:add", "reassign:update", "risk:update"], reloadAll);
    }
  });

  // =========================================================
  // 5. 过程管理：打卡围栏 / 异常打卡 / 周记提交
  // =========================================================
  const ANOMALIES = [];
  (function () {
    const ra = makeRng(8282);
    const TYPES = [["虚拟定位拦截", 6], ["围栏外打卡", 10], ["未打卡", 6], ["更换设备打卡", 4]];
    const pool = INTERNS.filter(i => !i.key);
    for (let k = 0; k < 28; k++) {
      const i = ra.pick(pool); const type = ra.weighted(TYPES); const d = k < 10 ? 0 : ra.int(1, 6);
      const detail = type === "虚拟定位拦截" ? `检测到模拟定位应用（${ra.pick(["位置修改类插件", "开发者模式模拟位置", "多开定位软件"])}），已拦截` : type === "围栏外打卡" ? `距围栏 ${(ra.int(6, 380) / 10).toFixed(1)} km · ${ra.pick(["源城区越王大道", "东源县仙塘镇", "火车站附近", "学校宿舍区"])}` : type === "未打卡" ? `${ra.pick(["上班", "下班"])}未打卡，企业考勤显示${ra.pick(["正常出勤", "请假", "无记录"])}` : `更换登录设备（${ra.pick(["HUAWEI nova 11", "OPPO Reno10", "vivo Y78", "Redmi Note 12"])}），需二次人脸核验`;
      ANOMALIES.push({ id: "YC" + (26120400 - k), time: dAgo(d, ra.pick([8, 8, 9, 17, 18]), ra.int(0, 59)), no: i.no, name: i.name, cls: i.cls, dept: i.dept, company: i.company, companyId: i.companyId, teacher: i.teacher, type, detail, status: d === 0 ? "待核实" : ra.weighted([["已确认异常", 4], ["已补签", 6]]) });
    }
    ANOMALIES.sort((a, b) => b.time.localeCompare(a.time));
  })();
  function polyIn(pt, poly) { let c = false; for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) { const [xi, yi] = poly[i], [xj, yj] = poly[j]; if ((yi > pt[1]) !== (yj > pt[1]) && pt[0] < (xj - xi) * (pt[1] - yi) / (yj - yi) + xi) c = !c; } return c; }
  function fenceSvg(c, I) {
    const r = makeRng(parseInt(c.id.slice(2), 10) * 97 + 11);
    const F = [[150, 70], [470, 60], [520, 150], [500, 290], [200, 300], [120, 200]];
    const fence = F.map(p => p.join(",")).join(" ");
    const bld = [[190, 100, 120, 70, "1 号厂房"], [330, 92, 130, 78, "2 号厂房"], [200, 200, 90, 60, "办公楼"], [310, 200, 70, 60, "食堂"], [400, 200, 80, 70, "员工宿舍"]];
    const stu = I.slice(0, 60);
    const anom = ANOMALIES.filter(a => a.companyId === c.id && a.type === "围栏外打卡");
    let pts = "", inside = 0;
    stu.forEach((s, k) => {
      let p, n = 0; do { p = [r.int(140, 510), r.int(70, 295)]; n++; } while (!polyIn(p, F) && n < 50);
      inside++; pts += `<circle cx="${p[0]}" cy="${p[1]}" r="4" fill="#2F8F5B" stroke="#fff" stroke-width="1.5"><title>${esc(s.name)} ${TODAY} 08:${pad(r.int(5, 29))} 围栏内</title></circle>`;
    });
    const outs = [[585, 60], [600, 300], [70, 320]].slice(0, Math.max(1, anom.length) > 3 ? 3 : Math.max(1, anom.length));
    outs.forEach((p, k) => { const a = anom[k]; pts += `<line x1="${p[0]}" y1="${p[1]}" x2="${k === 2 ? 160 : 505}" y2="${k === 0 ? 120 : k === 1 ? 270 : 280}" stroke="#C23B30" stroke-dasharray="3 3" stroke-width="1"/><circle cx="${p[0]}" cy="${p[1]}" r="5" fill="#C23B30" stroke="#fff" stroke-width="1.5"/><text x="${p[0] + (k === 2 ? 10 : -10)}" y="${p[1] + (k === 1 ? 18 : -10)}" text-anchor="${k === 2 ? "start" : "end"}" style="fill:#C23B30">${a ? esc(a.name) + " · " + esc(a.detail.split(" · ")[0]) : "围栏外打卡（已拦截）"}</text>`; });
    return `<div class="it-fence"><svg viewBox="0 0 640 360">
      <defs><pattern id="itg" width="20" height="20" patternUnits="userSpaceOnUse"><path d="M20 0H0V20" fill="none" stroke="#EEF1F5" stroke-width="1"/></pattern></defs>
      <rect width="640" height="360" fill="url(#itg)"/>
      <rect x="0" y="322" width="640" height="18" fill="#E3E7EE"/><text x="560" y="335" class="lb">兴业大道</text>
      <rect x="548" y="0" width="16" height="322" fill="#E3E7EE"/><text x="556" y="20" class="lb" text-anchor="middle" transform="rotate(90 556 20)">科技三路</text>
      <polygon points="${fence}" fill="rgba(27,75,138,.06)" stroke="#1B4B8A" stroke-width="1.6" stroke-dasharray="6 4"/>
      ${bld.map(b => `<rect x="${b[0]}" y="${b[1]}" width="${b[2]}" height="${b[3]}" fill="#E8EBF0" stroke="#C9D1DC"/><text x="${b[0] + b[2] / 2}" y="${b[1] + b[3] / 2 + 4}" text-anchor="middle" class="lb">${b[4]}</text>`).join("")}
      <g><rect x="${492 - 7}" y="${150 - 7}" width="14" height="14" fill="#1B4B8A"/><text x="476" y="146" text-anchor="end" class="lb" style="fill:#1B4B8A">东门打卡点</text></g>
      <g><rect x="${440 - 7}" y="${282 - 7}" width="14" height="14" fill="#1B4B8A"/><text x="440" y="304" text-anchor="middle" class="lb" style="fill:#1B4B8A">宿舍打卡点</text></g>
      ${pts}
      <text x="160" y="62" class="lb" style="fill:#1B4B8A">电子围栏 · 有效半径约 300 m</text>
    </svg></div>
    <div class="row between mt12">${chart.legend([{ label: "围栏内打卡", color: "#2F8F5B", value: inside }, { label: "围栏外 / 拦截", color: "#C23B30", value: outs.length }, { label: "指定打卡点", color: "#1B4B8A" }])}<span class="muted" style="font-size:12px;">定位：小程序 GPS + 基站 + Wi-Fi 混合，模拟定位检测开启</span></div>`;
  }
  function openAnomaly(a, done) {
    drawer({
      title: `异常打卡 · ${a.id}`, width: 560,
      body: `<div class="row" style="gap:8px;margin-bottom:12px;">${tag(a.type, a.type === "虚拟定位拦截" ? "danger" : "warn")}${tag(a.status, a.status === "待核实" ? "accent" : a.status === "已补签" ? "ok" : "danger")}</div>
        ${desc([["学生", `${esc(a.name)}（${esc(a.no)}）`, true], ["班级", esc(a.cls)], ["指导教师", esc(a.teacher)], ["实习单位", esc(a.company), true], ["打卡时间", a.time], ["检测结果", esc(a.detail), true], ["设备信息", a.type === "更换设备打卡" ? "新设备 · 待人脸核验" : "原绑定设备 · Android 13"], ["企业考勤", a.type === "未打卡" ? "待企业导师确认" : "当日正常出勤"]], 2)}
        <div class="card mt12"><div class="card-hd"><h3>核实处理</h3></div><div class="card-bd">${a.status === "待核实" ? form([{ key: "note", label: "核实说明", type: "textarea", full: true, placeholder: "例：已电话联系企业导师，学生当日在岗，系手机定位漂移。" }]) : `<div class="muted">已处理：${esc(a.result || a.status)}</div>`}</div></div>`,
      footer: a.status !== "待核实" ? [{ text: "关闭" }] : [{ text: "判定正常（补签）", onClick: d => { const note = d.body.querySelector("textarea").value.trim() || "经核实学生在岗"; a.status = "已补签"; a.result = note; STORE.log(ME, "异常打卡补签", `${a.id} ${a.name}`); toast("已补签并记入考勤", "ok"); done(); } }, { text: "确认异常并通知指导教师", type: "primary", onClick: d => { const note = d.body.querySelector("textarea").value.trim() || "确认异常"; a.status = "已确认异常"; a.result = note; STORE.log(ME, "确认异常打卡", `${a.id} ${a.name} ${a.type}`); toast(`已确认异常，已通知指导教师 ${a.teacher}`, "ok"); done(); } }]
    });
  }
  PC.page("intern/process", {
    render(el, ctx) {
      const I = scopedInterns();
      el.innerHTML = `${PC.header({ title: "过程管理", desc: "定位打卡（电子围栏 + 模拟定位检测）、周记提交与 AI 初审、实习期间请假", actions: `<button class="btn" data-rule>${icon("settings-3-line")}打卡规则</button><button class="btn" data-exp>${icon("download-2-line")}导出考勤</button>` })}<div class="card" data-tabs></div>`;
      UI.tabs(el.querySelector("[data-tabs]"), [
        { key: "ck", label: "打卡监控", badge: PC.scopeFilter(ANOMALIES).filter(a => a.status === "待核实").length || "", render: bd => {
          const A = () => PC.scopeFilter(ANOMALIES);
          const comps = [...new Set(I.map(i => i.companyId))].map(id => companyById(id)).sort((a, b) => countIn(b, I) - countIn(a, I)).slice(0, 12);
          bd.innerHTML = `<div class="card-bd">
            <div data-k></div>
            <div class="it-g2 mt12">
              <div class="card"><div class="card-hd"><h3>电子围栏</h3><div class="row"><select class="select" data-co style="width:260px;height:28px;">${comps.map(c => `<option value="${c.id}">${esc(c.name)}（${countIn(c, I)} 人）</option>`).join("")}</select></div></div><div class="card-bd" data-fence></div></div>
              ${card("今日打卡构成", `<div class="it-donut">${chart.donut({ items: [{ label: "正常", value: Math.round(I.length * 0.962), color: "#2F8F5B" }, { label: "迟到", value: Math.round(I.length * 0.014), color: "#C98A06" }, { label: "围栏外", value: A().filter(a => a.type === "围栏外打卡" && a.time.startsWith(TODAY)).length + Math.round(I.length * 0.004), color: "#C23B30" }, { label: "请假", value: I.filter(i => i.status === "请假").length, color: "#8BA7CC" }, { label: "未打卡", value: Math.round(I.length * 0.01), color: "#B4BCC8" }], center: ["97.6%", "打卡率"], size: 150 })}${chart.legend([{ label: "正常", color: "#2F8F5B" }, { label: "迟到", color: "#C98A06" }, { label: "围栏外", color: "#C23B30" }, { label: "请假", color: "#8BA7CC" }, { label: "未打卡", color: "#B4BCC8" }])}</div>
                <div class="muted mt12" style="font-size:12px;line-height:1.8;">本周拦截模拟定位 ${A().filter(a => a.type === "虚拟定位拦截").length} 次；围栏外打卡需指导教师在 24 小时内核实。</div>`)}
            </div>
            <div class="mt12" data-at></div></div>`;
          const renderK = () => bd.querySelector("[data-k]").innerHTML = kpis([
            { label: "今日应打卡", value: fmt(I.length), unit: "人", icon: "team-line" },
            { label: "已打卡", value: fmt(Math.round(I.length * 0.976)), unit: "人", icon: "map-pin-user-line", foot: "打卡率 97.6%" },
            { label: "异常待核实", value: A().filter(a => a.status === "待核实").length, unit: "条", icon: "alarm-warning-line", tone: "warn" },
            { label: "模拟定位拦截", value: A().filter(a => a.type === "虚拟定位拦截").length, unit: "次", icon: "forbid-line", tone: "danger", foot: "近 7 日" }
          ], 4);
          renderK();
          const fenceEl = bd.querySelector("[data-fence]");
          const drawFence = id => { const c = companyById(id); fenceEl.innerHTML = c ? fenceSvg(c, I.filter(i => i.companyId === c.id)) : UI.empty("当前视角无实习单位"); };
          drawFence(comps[0] && comps[0].id);
          bd.querySelector("[data-co]").addEventListener("change", e => drawFence(e.target.value));
          const at = table(bd.querySelector("[data-at]"), {
            rowKey: "id", pageSize: 10, dataFn: A, selectable: true, toolbar: "", toolbarLeft: "<b>异常打卡</b>",
            filters: [{ key: "q", placeholder: "学生 / 企业", match: (r, v) => (r.name + r.company + r.no).includes(v) }, { key: "type", label: "类型", type: "select", options: ["虚拟定位拦截", "围栏外打卡", "未打卡", "更换设备打卡"], width: 140 }, { key: "status", label: "状态", type: "select", options: ["待核实", "已确认异常", "已补签"], width: 120 }],
            batchActions: [{ text: "批量通知指导教师", icon: "send-plane-line", onClick: (rows, api) => { const td = rows.filter(r => r.status === "待核实"); td.forEach(r => (r.status = "已确认异常")); STORE.log(ME, "批量确认异常打卡", td.length + " 条"); toast(`已确认 ${td.length} 条并通知对应指导教师`, "ok"); api.clearSelection(); renderK(); } }],
            columns: [
              { title: "打卡时间", render: r => `<span class="num">${r.time.slice(5)}</span>` }, { title: "学生", render: r => `${esc(r.name)} <span class="muted">${esc(r.cls)}</span>` },
              { title: "实习单位", render: r => `<span class="ellipsis" style="max-width:200px;display:inline-block;vertical-align:middle;">${esc(r.company)}</span>` },
              { title: "异常类型", render: r => tag(r.type, r.type === "虚拟定位拦截" ? "danger" : "warn") }, { title: "检测详情", render: r => `<span class="muted">${esc(r.detail)}</span>` },
              { title: "状态", render: r => tag(r.status, r.status === "待核实" ? "accent" : r.status === "已补签" ? "ok" : "danger") },
              { title: "操作", cls: "c-ops", render: r => ops([{ op: "v", text: r.status === "待核实" ? "核实" : "查看" }]) }
            ],
            onRowClick: r => openAnomaly(r, () => { at.reload(); renderK(); }), onOp: (op, r) => openAnomaly(r, () => { at.reload(); renderK(); })
          });
        } },
        { key: "jn", label: "周记提交", render: bd => {
          const groups = PC.scope.level === "school" ? DEPT_NAMES.map(d => [shortDept(d), I.filter(i => i.dept === d)]) : [...new Set(I.map(i => i.cls))].slice(0, 10).map(c => [c, I.filter(i => i.cls === c)]);
          const subRate = I.length ? +(I.filter(i => i.journal).length / I.length * 100).toFixed(1) : 0;
          bd.innerHTML = `<div class="card-bd">${kpis([
            { label: "本周应交", value: fmt(I.length), unit: "篇", icon: "file-text-line", foot: "第 14 周 · 截止周日 22:00" },
            { label: "已提交", value: fmt(I.filter(i => i.journal).length), unit: "篇", icon: "checkbox-circle-line", foot: `提交率 ${subRate}%` },
            { label: "AI 初审完成", value: fmt(I.filter(i => i.journal).length), unit: "篇", icon: "robot-2-line", foot: `命中风险 ${PC.scopeFilter(DOMAIN.RISKS).filter(r => r.week === "第 14 周" && r.hits.length).length} 篇` },
            { label: "待导师评阅", value: fmt(Math.round(I.filter(i => i.journal).length * 0.18)), unit: "篇", icon: "edit-box-line", tone: "warn" }
          ], 4)}
            <div class="it-g2e mt12">${card(PC.scope.level === "school" ? "各专业部提交率" : "各班提交率", chart.bar({ labels: groups.map(g => g[0]), series: [{ name: "提交率", data: groups.map(g => g[1].length ? +(g[1].filter(i => i.journal).length / g[1].length * 100).toFixed(1) : 0) }], height: 210, unit: "%" }))}
            ${card("近 8 周提交率", chart.line({ labels: ["第7周", "第8周", "第9周", "第10周", "第11周", "第12周", "第13周", "第14周"], series: [{ name: "提交率", data: [91.2, 92.8, 90.6, 93.5, 94.1, 93.0, 94.8, subRate], min: 85 }], height: 210, unit: "%" }))}</div>
            <div class="mt12" data-nt></div></div>`;
          const miss = () => I.filter(i => !i.journal);
          table(bd.querySelector("[data-nt]"), {
            rowKey: "id", pageSize: 10, dataFn: miss, selectable: true, toolbar: "", toolbarLeft: "<b>本周未提交名单</b>",
            filters: [{ key: "q", placeholder: "学生 / 企业", match: (r, v) => (r.name + r.company).includes(v) }, { key: "dept", label: "专业部", type: "select", options: DEPT_NAMES, width: 150 }],
            batchActions: [{ text: "批量催交", icon: "notification-3-line", onClick: (rows, api) => { rows.forEach(r => (r.reminded = true)); STORE.log(ME, "批量催交实习周记", rows.length + " 人"); toast(`已通过小程序订阅消息向 ${rows.length} 名学生催交`, "ok"); api.clearSelection(); } }],
            columns: [{ title: "学生", render: r => `${esc(r.name)} <span class="muted">${esc(r.no)}</span>` }, { title: "班级", render: r => esc(r.cls) }, { title: "实习单位", render: r => esc(r.company) }, { title: "指导教师", render: r => esc(r.teacher) }, { title: "累计提交", align: "right", render: r => `<span class="num">${r.journals} / 14</span>` }, { title: "状态", render: r => r.reminded ? tag("已催交", "brand") : tag("未提交", "warn") }, { title: "操作", cls: "c-ops", render: r => ops([{ op: "remind", text: "催交" }]) }],
            onOp: (op, r) => { r.reminded = true; STORE.log(ME, "催交实习周记", `${r.name} ${r.no}`); toast(`已向 ${r.name} 发送催交提醒`, "ok"); bd.querySelector("[data-nt] tbody") && (bd.querySelector("[data-nt]").querySelector(".tbl").closest("[data-nt]"), null); this; },
            onRowClick: r => openIntern(r)
          });
        } },
        { key: "lv", label: "实习请假", render: bd => {
          const L = I.filter(i => i.status === "请假" || i.status === "换岗审批中").slice(0, 30).map((i, k) => (i._leave = i._leave || { type: i.status === "请假" ? ["病假", "事假"][k % 2] : "换岗", days: (k % 3) + 1, st: k % 4 === 0 ? "待审批" : "已批准", reason: i.status === "请假" ? ["感冒发烧就医", "家中有事返乡", "办理身份证"][k % 3] : "岗位与专业不符申请换岗" }, i));
          table(bd, {
            rowKey: "id", pageSize: 10, data: L,
            filters: [{ key: "q", placeholder: "学生 / 企业", match: (r, v) => (r.name + r.company).includes(v) }],
            columns: [{ title: "学生", render: r => `${esc(r.name)} <span class="muted">${esc(r.cls)}</span>` }, { title: "实习单位", render: r => esc(r.company) }, { title: "类型", render: r => tag(r._leave.type, "brand") }, { title: "天数", align: "right", render: r => `<span class="num">${r._leave.days}</span>` }, { title: "事由", render: r => `<span class="muted">${esc(r._leave.reason)}</span>` }, { title: "企业导师", render: r => esc(r.mentor) }, { title: "状态", render: r => tag(r._leave.st, r._leave.st === "待审批" ? "accent" : "ok") }, { title: "操作", cls: "c-ops", render: r => r._leave.st === "待审批" ? ops([{ op: "ok", text: "同意" }, { op: "no", text: "驳回", danger: true }]) : `<span class="muted">—</span>` }],
            onOp: (op, r) => { r._leave.st = op === "ok" ? "已批准" : "已驳回"; STORE.log(ME, op === "ok" ? "批准实习请假" : "驳回实习请假", `${r.name} ${r._leave.type}`); toast(op === "ok" ? "已批准，同步通知企业导师" : "已驳回", "ok"); ctx.refresh(); }
          });
        } },
        { key: "att", label: "月度考勤统计", render: bd => {
          const rows = I.slice(0, 60).map((i, k) => {
            const should = 22;
            const miss = i.checkin >= 98 ? 0 : i.checkin >= 93 ? 1 : 2;
            const late = k % 5 === 0 ? 1 : 0;
            const leaveD = i.status === "请假" ? 2 : (k % 9 === 0 ? 1 : 0);
            const actual = Math.max(16, should - miss - leaveD);
            const rate = +DATA.pct(actual, should);
            return { ...i, should, actual, late, miss, leaveD, rate };
          });
          table(bd, {
            rowKey: "id", pageSize: 10, data: rows,
            toolbarLeft: `<span class="muted" style="font-size:12px;">2026 年 11–12 月岗位实习月度考勤汇总（按电子围栏定位打卡 + 请假单自动核算）</span>`,
            filters: [
              { key: "q", placeholder: "学生 / 班级 / 企业", match: (r, v) => (r.name + r.cls + r.company).includes(v) },
              { key: "dept", label: "专业部", type: "select", options: DEPT_NAMES, width: 150 }
            ],
            columns: [
              { title: "学生", render: r => `<b>${esc(r.name)}</b> <span class="muted">${esc(r.no)}</span>` },
              { title: "班级", render: r => esc(r.cls) },
              { title: "实习单位", render: r => `<span class="ellipsis" style="max-width:170px;display:inline-block;">${esc(r.company)}</span>` },
              { title: "应出勤", align: "right", render: r => `<span class="num">${r.should} 天</span>` },
              { title: "实出勤", align: "right", render: r => `<span class="num" style="color:var(--ok);font-weight:600;">${r.actual} 天</span>` },
              { title: "迟到", align: "right", render: r => r.late ? `<span class="num" style="color:var(--accent)">${r.late} 次</span>` : `<span class="muted">0</span>` },
              { title: "缺卡", align: "right", render: r => r.miss ? `<span class="num" style="color:var(--danger)">${r.miss} 次</span>` : `<span class="muted">0</span>` },
              { title: "请假", align: "right", render: r => r.leaveD ? `<span class="num">${r.leaveD} 天</span>` : `<span class="muted">0</span>` },
              { title: "月考勤率", width: 140, render: r => UI.progress(r.rate, r.rate >= 95 ? "ok" : "warn") }
            ],
            onRowClick: r => openIntern(r)
          });
        } }
      ]);
      UI.on(el, "click", "[data-rule]", () => {
        const f = [{ key: "times", label: "打卡次数", type: "select", options: ["每日上、下班各 1 次", "每日 1 次"] }, { key: "radius", label: "围栏半径（米）", type: "number", value: 300 }, { key: "mock", label: "模拟定位检测", type: "radio", options: ["开启", "关闭"], value: "开启" }, { key: "face", label: "人脸核验", type: "radio", options: ["更换设备时", "每次打卡"], value: "更换设备时" }, { key: "late", label: "迟到判定（分钟）", type: "number", value: 15 }, { key: "verify", label: "异常核实时限", type: "select", options: ["24 小时", "12 小时", "48 小时"] }];
        modal({ title: "打卡规则", width: 720, body: form(f), footer: [{ text: "取消" }, { text: "保存", type: "primary", onClick: m => { const v = readForm(m.body, f); STORE.log(ME, "修改实习打卡规则", `半径 ${v.radius} m，模拟定位检测${v.mock}`); toast("打卡规则已保存，次日生效", "ok"); } }] });
      });
      UI.on(el, "click", "[data-exp]", () => { STORE.log(ME, "导出实习考勤", ctx.scope.label); toast("已导出《实习考勤月报.xlsx》", "ok"); });
    }
  });

  // =========================================================
  // 6. AI 风险队列
  // =========================================================
  const LV = { high: ["高危", "danger"], mid: ["中危", "warn"], low: ["低", ""] };
  const RS = { todo: ["待派发", "accent"], doing: ["处置中", "brand"], closed: ["已结案", "ok"] };
  const HIT_CAT = h => /加班|凌晨|夜班|十个小时|十点/.test(h) ? ["工时超限", "《职业学校学生实习管理规定》：不得安排学生加班和夜班"] : /工资|补贴|少了/.test(h) ? ["报酬异常", "实习报酬应按协议按时足额发放"] : /难受|不想干|想家/.test(h) ? ["情绪异常", "关注心理状态，必要时转介心理中心"] : /防护|手套|耳塞/.test(h) ? ["劳动保护", "企业应提供必要的劳动防护用品"] : /雷同/.test(h) ? ["内容真实性", "周记与历史内容高度相似"] : /搬货/.test(h) ? ["岗位不符", "岗位应与协议约定一致"] : ["其他", ""];
  const allRisks = () => PC.scopeFilter(DOMAIN.RISKS.concat(HIST_RISKS));
  function ensureLogs(r) {
    if (r.logs) return r.logs;
    r.logs = [{ time: r.time, text: r.hits.length ? `AI 周记初审命中：${r.hits.map(esc).join("、")}` : `AI 周记初审完成${r.score ? "，评分 " + r.score : ""}`, tone: r.level === "high" ? "danger" : r.hits.length ? "warn" : "ok" }];
    if (r.status !== "todo" && r.owner) r.logs.push({ time: r.time, text: `派发给 ${esc(r.owner)}` });
    if (r.status === "closed" && r.result) r.logs.push({ time: r.closedAt || r.time, text: `结案：${esc(r.result)}`, tone: "ok" });
    return r.logs;
  }
  function linkedAlert(r) { return DOMAIN.ALERTS.find(a => a.type === "实习风险" && a.targetNo === r.no); }
  // 风险 → 预警中心同步（高危必同步；中危有对应预警时一并同步）
  function syncAlert(r, text) {
    const a = linkedAlert(r); if (!a) return null;
    a.logs = a.logs || [{ time: a.time, text: `系统产生预警：${esc(a.title)}`, tone: "danger" }];
    a.logs.push({ time: nowStr(), text: `[实习风险队列同步] ${text}`, tone: r.status === "closed" ? "ok" : undefined });
    a.status = r.status; if (r.owner) a.owner = r.owner;
    if (r.status === "closed") { a.result = r.result; a.closedAt = r.closedAt; }
    STORE.emit("alert:update", { alert: a, from: "intern" });
    return a;
  }
  STORE.on("alert:update", p => {
    if (!p || p.from === "intern" || !p.alert || p.alert.type !== "实习风险") return;
    const a = p.alert; const r = DOMAIN.RISKS.find(x => x.no === a.targetNo);
    if (!r || r.status === a.status) return;
    ensureLogs(r);
    r.status = a.status; if (a.owner) r.owner = a.owner;
    if (a.status === "closed") { r.result = a.result; r.closedAt = a.closedAt; r.logs.push({ time: a.closedAt || nowStr(), text: `[预警中心同步] 结案：${esc(a.result || "")}`, tone: "ok" }); }
    else r.logs.push({ time: nowStr(), text: `[预警中心同步] 已派发给 ${esc(a.owner || "")}` });
    STORE.emit("risk:update", { risk: r, from: "alert" });
  });
  function journalHtml(r) {
    const hits = r.hits.filter(h => r.text.includes(h));
    if (!hits.length && r.hits.some(h => /雷同/.test(h))) return `<mark class="hit">${esc(r.text)}</mark>`;
    return r.text.split(/(?<=[。！？])/).map(s => {
      const hs = hits.filter(h => s.includes(h));
      if (!hs.length) return esc(s);
      let x = esc(s); hs.forEach(h => (x = x.split(esc(h)).join(`<b>${esc(h)}</b>`)));
      return `<mark class="hit">${x}</mark>`;
    }).join("");
  }
  function openRisk(r, onDone) {
    const logs = ensureLogs(r);
    const i = internOf(r.no) || {};
    const a = linkedAlert(r);
    const teacher = i.teacher || TEACHER_OF[r.cls] || "指导教师";
    const done = () => { STORE.emit("risk:update", { risk: r }); PC.refreshSide(); onDone && onDone(); };
    const flow = [
      { label: "AI 初审命中", meta: r.time.slice(5), state: "done" },
      { label: "派给指导老师", meta: r.status !== "todo" ? esc((r.owner || "").replace("指导老师 · ", "")) : "", state: r.status === "todo" ? "cur" : "done" },
      { label: "电访核实", meta: r.call ? r.call.time.slice(5) : "", state: r.status === "doing" && !r.call ? "cur" : (r.call || r.status === "closed") ? "done" : "" },
      { label: "结案归档", meta: r.closedAt ? r.closedAt.slice(5) : "", state: r.status === "closed" ? "done" : r.call ? "cur" : "" }
    ];
    const dispatchF = [
      { key: "owner", label: "指导老师", type: "select", required: true, options: [`指导老师 · ${teacher}`, "招生与就业指导科 · 叶*", "心理中心 · 何*", `班主任 · ${r.cls === PERSONS.student.cls ? PERSONS.headTeacher.name : "所在班班主任"}`] },
      { key: "deadline", label: "处置时限", type: "select", options: ["24 小时内", "12 小时内", "3 日内"], value: r.level === "high" ? "24 小时内" : "3 日内" },
      { key: "notify", label: "同步通知", type: "radio", options: ["微信 + 短信", "仅微信"], value: "微信 + 短信" },
      { key: "req", label: "处置要求", type: "textarea", full: true, value: r.suggestion }
    ];
    const callF = [
      { key: "who", label: "电访对象", type: "select", required: true, options: ["学生本人", "监护人", "企业导师 · " + (i.mentor || "企业导师"), "企业人事"] },
      { key: "time", label: "通话时间", type: "datetime", value: TODAY + "T" + nowStr().slice(11) },
      { key: "dur", label: "通话时长（分钟）", type: "number", value: 8 },
      { key: "fact", label: "核实结论", type: "radio", options: ["情况属实", "部分属实", "不属实"], value: "情况属实" },
      { key: "note", label: "电访记录", type: "textarea", full: true, required: true, placeholder: "例：学生反映本周加班至凌晨 1 点 3 次，11 月工资尚未发放；已联系企业人事核实。" }
    ];
    const closeF = [
      { key: "res", label: "处置结论", type: "select", required: true, options: ["企业已整改", "已约谈企业", "已调换岗位", "学生情绪平稳", "经核实为误报"] },
      { key: "rate", label: "计入企业评级", type: "radio", options: ["是", "否"], value: r.level === "high" ? "是" : "否" },
      { key: "note", label: "结案说明", type: "textarea", full: true, required: true, placeholder: "例：企业已补发 11 月工资，承诺严格执行 8 小时工作制，学生确认。" }
    ];
    const hits = r.hits.length ? r.hits : [];
    const actCard = r.status === "todo" ? `<div class="card mt12"><div class="card-hd"><h3>派发处置</h3></div><div class="card-bd">${form(dispatchF)}</div></div>`
      : r.status === "doing" && !r.call ? `<div class="card mt12"><div class="card-hd"><h3>登记电访结果</h3></div><div class="card-bd">${form(callF)}</div></div>`
      : r.status === "doing" ? `<div class="card mt12"><div class="card-hd"><h3>结案</h3></div><div class="card-bd">${form(closeF)}</div></div>` : "";
    const d = drawer({
      title: `风险详情 · ${r.id}`, width: 760,
      body: `
        <div class="row wrap" style="gap:8px;margin-bottom:14px;">${tag(LV[r.level][0], LV[r.level][1])}${tag(RS[r.status][0], RS[r.status][1])}${a ? tag("已同步预警 " + a.id, "brand") : ""}<b style="font-size:15px;">${esc(r.name)} · ${esc(r.week)}实习周记</b></div>
        ${steps(flow)}
        <div class="mt16">${desc([["学生", `${esc(r.name)}（${esc(r.no)}）`], ["班级", esc(r.cls)], ["实习单位", `<a class="btn text" style="padding:0" data-co>${esc(r.company)}</a>`, true], ["企业导师", esc(i.mentor || "—")], ["指导教师", esc(teacher)], ["提交时间", r.time], ["处置人", esc(r.owner || "")]])}</div>
        <div class="card mt12"><div class="card-hd"><h3>周记原文</h3><div class="row"><span class="muted" style="font-size:12px;">${r.text.length} 字 · 小程序提交 · 已脱敏</span></div></div><div class="card-bd">
          <div class="it-journal">${journalHtml(r)}</div>
          ${r.hits.some(h => /雷同/.test(h)) ? `<div class="muted mt12" style="font-size:12px;margin-bottom:6px;">第 13 周周记（对比）</div><div class="it-journal prev">本周继续学习服务器装机与系统部署，师傅讲解了 RAID 配置，完成了 2 台服务器的上架。</div>` : ""}
        </div></div>
        <div class="card mt12"><div class="card-hd"><h3>AI 初审结论</h3><div class="row"><span class="muted" style="font-size:12px;">模型置信度 ${r.level === "high" ? "0.91" : r.level === "mid" ? "0.78" : "0.62"} · 情绪倾向 ${r.level === "high" ? "负面" : r.level === "mid" ? "中性偏负" : "正常"}</span></div></div><div class="card-bd">
          ${hits.length ? hits.map(h => { const c = HIT_CAT(h); return `<div class="it-hit">${tag(c[0], "accent")}<div class="grow"><div>命中：“${esc(h)}”</div><div class="muted" style="font-size:12px;">${esc(c[1])}</div></div></div>`; }).join("") : `<div class="muted">未命中风险规则${r.score ? `，周记质量评分 ${r.score}` : ""}。</div>`}
          ${r.suggestion ? `<div class="it-banner mt12">${icon("robot-2-line")}<div><b>处置建议：</b>${esc(r.suggestion)}</div></div>` : ""}
        </div></div>
        ${actCard}
        ${card("处置记录", timeline(logs.concat(r.call && !logs.some(x => x.call) ? [] : [])))}`,
      footer: r.status === "closed" ? [{ text: "关闭" }]
        : r.status === "todo" ? [{ text: "取消" }, { text: "标记误报", onClick: dd => { r.status = "closed"; r.owner = ME; r.result = "人工复核为误报"; r.closedAt = nowStr(); logs.push({ time: r.closedAt, text: `${ME} 复核为误报，直接结案`, tone: "ok" }); STORE.log(ME, "实习风险标记误报", `${r.id} ${r.name}`); syncAlert(r, "复核为误报，结案"); toast("已标记误报并结案", "ok"); done(); } }, { text: "派给指导老师", type: "primary", onClick: dispatch }]
        : !r.call ? [{ text: "取消" }, { text: "登记电访结果", type: "primary", onClick: call }]
        : [{ text: "取消" }, { text: "结案", type: "primary", onClick: close }]
    });
    UI.on(d.el, "click", "[data-co]", () => { const c = companyByName(r.company); d.close(); if (c) PC.go("intern/company-detail", { id: c.id }); });
    function dispatch(dd) {
      const v = readForm(dd.body, dispatchF); if (!v) return false;
      r.status = "doing"; r.owner = v.owner;
      logs.push({ time: nowStr(), text: `${ME} 派发给 ${esc(v.owner)}，时限 ${v.deadline}，已${v.notify}通知；要求：${esc(v.req)}` });
      STORE.log(ME, "派发实习风险", `${r.id} ${r.name} → ${v.owner}`);
      syncAlert(r, `已派发给 ${v.owner}`);
      toast(`已派发给 ${v.owner}${linkedAlert(r) ? "，预警中心已同步" : ""}`, "ok"); done();
    }
    function call(dd) {
      const v = readForm(dd.body, callF); if (!v) return false;
      r.call = { time: v.time.replace("T", " "), who: v.who, fact: v.fact, note: v.note };
      logs.push({ time: r.call.time, text: `${esc(r.owner)} 电访${esc(v.who)}（${v.dur} 分钟），结论：${v.fact}。${esc(v.note)}`, tone: "warn" });
      STORE.log(r.owner || ME, "登记实习风险电访", `${r.id} ${r.name}`, "成功", "通话内容中的手机号已脱敏");
      syncAlert(r, `电访${v.who}，${v.fact}`);
      toast("电访结果已登记，可进行结案", "ok"); done();
    }
    function close(dd) {
      const v = readForm(dd.body, closeF); if (!v) return false;
      r.status = "closed"; r.result = `${v.res}：${v.note}`; r.closedAt = nowStr();
      logs.push({ time: r.closedAt, text: `结案（${v.res}）：${esc(v.note)}${v.rate === "是" ? "；已计入企业年度评级" : ""}`, tone: "ok" });
      if (v.rate === "是") { const c = companyByName(r.company); if (c) c.logs.unshift({ time: r.closedAt, text: `风险事件 ${r.id} 结案（${v.res}），计入年度评级`, tone: "warn" }); }
      STORE.log(ME, "实习风险结案", `${r.id} ${r.name}`);
      syncAlert(r, `结案：${v.res}`);
      toast(`风险已结案${linkedAlert(r) ? "，预警中心对应预警同步结案" : ""}`, "ok"); done();
    }
    return d;
  }
  PC.openRisk = openRisk;

  PC.page("intern/risk", {
    render(el, ctx) {
      let level = ctx.params.level || "";
      const cnt = (lv, st) => allRisks().filter(r => (!lv || r.level === lv) && (!st || r.status === st)).length;
      el.innerHTML = `${PC.header({ title: "AI 风险队列", desc: "AI 对实习周记逐篇初审，识别欠薪、超时加班、夜班、劳动保护、情绪异常与内容雷同；高危风险同步至预警中心", actions: `<button class="btn" data-cfg>${icon("settings-3-line")}风险规则</button><button class="btn" data-exp>${icon("download-2-line")}导出</button>` })}
        <div data-kpi></div>
        <div class="card"><div class="tbl-toolbar" style="border-bottom:1px solid var(--line-2);"><div class="row"><span class="muted" style="font-size:13px;">风险等级</span><div class="btn-group" data-seg></div></div><div class="row muted" style="font-size:12px;">${icon("robot-2-line")}本周 AI 已初审周记 ${fmt(scopedInterns().filter(i => i.journal).length)} 篇</div></div><div data-tbl></div></div>`;
      const renderTop = () => {
        el.querySelector("[data-kpi]").innerHTML = kpis([
          { label: "高危待处置", value: cnt("high", "todo"), unit: "条", icon: "alarm-warning-line", tone: cnt("high", "todo") ? "danger" : "", foot: "24 小时内派发" },
          { label: "中危待处置", value: cnt("mid", "todo"), unit: "条", icon: "error-warning-line", tone: cnt("mid", "todo") ? "warn" : "" },
          { label: "处置中", value: cnt("", "doing"), unit: "条", icon: "timer-line", foot: "待电访 / 待结案" },
          { label: "已结案", value: cnt("", "closed"), unit: "条", icon: "checkbox-circle-line", foot: "近 10 周" },
          { label: "平均处置时长", value: "16.4", unit: "小时", icon: "time-line", foot: "高危 6.2 小时" }
        ], 5);
        el.querySelector("[data-seg]").innerHTML = [["", "全部", allRisks().length], ["high", "高危", cnt("high")], ["mid", "中危", cnt("mid")], ["low", "低", cnt("low")]].map(([k, l, n]) => `<button class="btn sm ${level === k ? "on" : ""}" data-lv="${k}">${l} <span class="num">${n}</span></button>`).join("");
      };
      renderTop();
      const t = table(el.querySelector("[data-tbl]"), {
        rowKey: "id", selectable: true, pageSize: 10,
        dataFn: () => allRisks().filter(r => !level || r.level === level).sort((a, b) => ({ todo: 0, doing: 1, closed: 2 }[a.status] - { todo: 0, doing: 1, closed: 2 }[b.status]) || ({ high: 0, mid: 1, low: 2 }[a.level] - { high: 0, mid: 1, low: 2 }[b.level]) || b.time.localeCompare(a.time)),
        filters: [
          { key: "q", placeholder: "学生 / 企业 / 命中词", match: (r, v) => (r.name + r.company + r.hits.join("") + r.no).includes(v) },
          { key: "status", label: "状态", type: "select", options: [{ value: "todo", label: "待派发" }, { value: "doing", label: "处置中" }, { value: "closed", label: "已结案" }], width: 110 },
          { key: "dept", label: "专业部", type: "select", options: DEPT_NAMES, width: 150 }
        ],
        batchActions: [{ text: "批量派给指导老师", icon: "send-plane-line", onClick: (rows, api) => {
          const td = rows.filter(r => r.status === "todo");
          td.forEach(r => { ensureLogs(r); const tch = (internOf(r.no) || {}).teacher || TEACHER_OF[r.cls] || "指导教师"; r.status = "doing"; r.owner = "指导老师 · " + tch; r.logs.push({ time: nowStr(), text: `${ME} 批量派发给 ${esc(r.owner)}` }); syncAlert(r, `已派发给 ${r.owner}`); STORE.emit("risk:update", { risk: r }); });
          STORE.log(ME, "批量派发实习风险", td.length + " 条"); toast(`已派发 ${td.length} 条至对应指导老师`, "ok"); api.clearSelection(); renderTop(); PC.refreshSide();
        } }],
        columns: [
          { title: "等级", width: 64, render: r => tag(LV[r.level][0], LV[r.level][1]) },
          { title: "学生", render: r => `<b>${esc(r.name)}</b> <span class="muted">${esc(r.cls)}</span>` },
          { title: "实习单位", render: r => `<span class="ellipsis" style="max-width:210px;display:inline-block;vertical-align:middle;">${esc(r.company)}</span>` },
          { title: "周次", width: 76, render: r => r.week },
          { title: "AI 命中", render: r => r.hits.length ? r.hits.map(h => tag(h, "accent")).join(" ") : `<span class="muted">无</span>` },
          { title: "状态", width: 76, render: r => tag(RS[r.status][0], RS[r.status][1]) },
          { title: "处置人", render: r => `<span class="muted">${esc(r.owner || "—")}</span>` },
          { title: "时间", render: r => `<span class="num">${r.time.slice(5)}</span>` },
          { title: "操作", cls: "c-ops", render: r => ops([{ op: "v", text: r.status === "todo" ? "派发" : r.status === "doing" ? (r.call ? "结案" : "电访") : "查看" }]) }
        ],
        onRowClick: r => openRisk(r, () => { t.reload(); renderTop(); }),
        onOp: (op, r) => openRisk(r, () => { t.reload(); renderTop(); })
      });
      UI.on(el, "click", "[data-lv]", (e, b) => { level = b.dataset.lv; renderTop(); t.reload(); });
      UI.on(el, "click", "[data-exp]", () => { STORE.log(ME, "导出实习风险台账", ctx.scope.label, "成功", "周记原文不导出，学生姓名已脱敏"); toast("已导出《实习风险处置台账.xlsx》（不含周记原文）", "ok"); });
      UI.on(el, "click", "[data-cfg]", () => {
        const rules = [["工时超限", "加班、凌晨、夜班、通宵、连续上班", "高危"], ["报酬异常", "工资没发、拖欠、克扣、少发", "高危"], ["情绪异常", "不想干、难受、想死、崩溃", "高危"], ["劳动保护", "没有防护、受伤、烫伤、没发手套", "高危"], ["岗位不符", "搬货、打杂、和专业无关", "中危"], ["内容真实性", "与历史周记相似度 ≥ 85%", "中危"]];
        modal({ title: "AI 风险识别规则", width: 720, body: `<table class="tbl"><thead><tr><th>风险类别</th><th>识别要素（关键词 + 语义）</th><th>默认等级</th><th>启用</th></tr></thead><tbody>${rules.map((x, k) => `<tr><td>${x[0]}</td><td class="muted">${x[1]}</td><td>${tag(x[2], x[2] === "高危" ? "danger" : "warn")}</td><td><button class="switch on" data-sw="${k}"></button></td></tr>`).join("")}</tbody></table><div class="muted mt12" style="font-size:12px;">高危命中后自动推送指导老师并生成预警中心记录；规则调整记入审计日志。</div>`,
          footer: [{ text: "取消" }, { text: "保存", type: "primary", onClick: m => { const off = [...m.body.querySelectorAll(".switch:not(.on)")].map(s => rules[+s.dataset.sw][0]); STORE.log(ME, "修改 AI 风险识别规则", off.length ? "停用：" + off.join("、") : "全部启用"); toast("规则已保存", "ok"); } }] });
        document.querySelectorAll(".modal [data-sw]").forEach(s => s.addEventListener("click", () => s.classList.toggle("on")));
      });
    }
  });

  // =========================================================
  // 7. 实习考评（企业 + 学校按比例合成）
  // =========================================================
  const evalCfg = { ent: 60, sch: 40, bands: [90, 80, 60] };
  const ENT_ITEMS = [["职业素养", 20], ["岗位技能", 30], ["劳动纪律", 20], ["团队协作", 15], ["安全规范", 15]];
  const SCH_ITEMS = [["周记质量", 30], ["打卡出勤", 30], ["巡访表现", 20], ["实习总结", 20]];
  function composite(i) { if (i.ent == null || i.sch == null) return null; return +(i.ent * evalCfg.ent / 100 + i.sch * evalCfg.sch / 100).toFixed(1); }
  function gradeOf(v) { if (v == null) return ["—", ""]; const [a, b, c] = evalCfg.bands; return v >= a ? ["优秀", "ok"] : v >= b ? ["良好", "brand"] : v >= c ? ["合格", ""] : ["不合格", "danger"]; }
  function splitItems(total, items, seed) { const r = makeRng(seed); let acc = 0; return items.map(([n, w], k) => { if (k === items.length - 1) return [n, w, +(total - acc).toFixed(0)]; const v = Math.min(w, Math.max(0, Math.round(w * total / 100 + r.int(-2, 2)))); acc += v; return [n, w, v]; }); }
  PC.page("intern/eval", {
    render(el, ctx) {
      const list = () => scopedInterns();
      el.innerHTML = `${PC.header({ title: "实习考评", desc: "企业导师按岗位表现评分，指导教师按周记、出勤、巡访评分，按配置比例合成实习成绩并一键回写教务成绩库", actions: `<button class="btn" data-exp>${icon("download-2-line")}导出成绩</button><button class="btn primary" data-writeback>${icon("exchange-line")}回写教务成绩库</button>` })}
        <div data-kpi></div>
        <div data-sync-bar></div>
        <div class="card"><div class="card-hd"><h3>成绩合成规则</h3><div class="row"><span class="muted" style="font-size:12px;" data-ver></span></div></div><div class="card-bd">
          <div class="grid" style="grid-template-columns:minmax(0,1.1fr) minmax(0,1fr) minmax(0,1fr);gap:24px;">
            <div><div class="it-ratio"><span>企业考评</span><input class="input num" type="number" min="0" max="100" data-r="ent" value="${evalCfg.ent}"><span>%</span><span class="muted">+</span><span>学校考评</span><input class="input num" type="number" min="0" max="100" data-r="sch" value="${evalCfg.sch}"><span>%</span></div>
              <div class="row mt12" style="gap:10px;"><div class="it-rbar" data-bar></div><button class="btn primary sm" data-save>${icon("check-line")}保存并重算</button></div>
              <div class="muted mt12" style="font-size:12px;">等级：优秀 ≥ ${evalCfg.bands[0]} · 良好 ≥ ${evalCfg.bands[1]} · 合格 ≥ ${evalCfg.bands[2]}；不合格须补实习</div></div>
            <div><div class="muted" style="font-size:12px;margin-bottom:4px;">企业考评项（企业导师）</div><div class="it-items" style="grid-template-columns:1fr 1fr;">${ENT_ITEMS.map(x => `<div><span>${x[0]}</span><span class="num muted">${x[1]}</span></div>`).join("")}</div></div>
            <div><div class="muted" style="font-size:12px;margin-bottom:4px;">学校考评项（指导教师）</div><div class="it-items" style="grid-template-columns:1fr 1fr;">${SCH_ITEMS.map(x => `<div><span>${x[0]}</span><span class="num muted">${x[1]}</span></div>`).join("")}</div></div>
          </div></div></div>
        <div class="card" data-tbl></div>`;
      const renderTop = () => {
        const L = list(); const done = L.filter(i => composite(i) != null);
        el.querySelector("[data-kpi]").innerHTML = kpis([
          { label: "参评人数", value: fmt(L.length), unit: "人", icon: "team-line" },
          { label: "企业已评", value: DATA.pct(L.filter(i => i.ent != null).length, L.length || 1), unit: "%", icon: "building-line", foot: `待评 ${L.filter(i => i.ent == null).length} 人` },
          { label: "学校已评", value: DATA.pct(L.filter(i => i.sch != null).length, L.length || 1), unit: "%", icon: "school-line", foot: `待评 ${L.filter(i => i.sch == null).length} 人` },
          { label: "平均成绩", value: done.length ? (done.reduce((s, i) => s + composite(i), 0) / done.length).toFixed(1) : "—", unit: "分", icon: "bar-chart-box-line", foot: `比例 ${evalCfg.ent} : ${evalCfg.sch}` },
          { label: "已回写教务", value: fmt(DOMAIN.INTERN_SCORES.length), unit: "人", icon: "checkbox-circle-line", foot: DOMAIN.INTERN_SCORES.length ? "已同步至成绩管理" : `可回写 ${fmt(done.length)} 人` }
        ], 5);
        el.querySelector("[data-bar]").innerHTML = `<i style="width:${evalCfg.ent}%;background:var(--brand)"></i><i style="width:${evalCfg.sch}%;background:var(--accent)"></i>`;
        el.querySelector("[data-ver]").textContent = `当前版本：企业 ${evalCfg.ent}% / 学校 ${evalCfg.sch}%`;
        el.querySelector("[data-sync-bar]").innerHTML = DOMAIN.INTERN_SCORES.length
          ? `<div class="it-banner"><span class="grow">${icon("checkbox-circle-line")} 已将 <b>${fmt(DOMAIN.INTERN_SCORES.length)}</b> 名学生的实习总评成绩写入教务成绩库（最近同步：${esc(DOMAIN.INTERN_SCORES[0].syncedAt)}）。</span><button class="btn sm" data-go-edu>${icon("book-open-line")}查看教务成绩管理</button></div>`
          : "";
      };
      renderTop();
      const t = table(el.querySelector("[data-tbl]"), {
        rowKey: "id", pageSize: 10, selectable: true, dataFn: () => list().slice().sort((a, b) => (a.key ? -1 : 0) - (b.key ? -1 : 0)),
        filters: [
          { key: "q", placeholder: "学生 / 企业", match: (r, v) => (r.name + r.no + r.company).includes(v) },
          { key: "evalStatus", label: "状态", type: "select", options: ["待企业评", "待学校评", "已合成", "已归档"], width: 120 },
          { key: "grade", label: "等级", type: "select", options: ["优秀", "良好", "合格", "不合格"], match: (r, v) => gradeOf(composite(r))[0] === v, width: 100 },
          { key: "dept", label: "专业部", type: "select", options: DEPT_NAMES, width: 150 }
        ],
        batchActions: [
          { text: "催企业评分", icon: "notification-3-line", onClick: (rows, api) => { const n = rows.filter(r => r.ent == null).length; STORE.log(ME, "催企业导师考评", n + " 人"); toast(`已向 ${n} 名学生的企业导师推送考评提醒`, "ok"); api.clearSelection(); } },
          { text: "确认归档", icon: "archive-line", onClick: (rows, api) => { const td = rows.filter(r => r.evalStatus === "已合成"); td.forEach(r => (r.evalStatus = "已归档")); STORE.log(ME, "实习成绩确认归档", td.length + " 人"); toast(`已归档 ${td.length} 人成绩${rows.length > td.length ? `，${rows.length - td.length} 人未完成评分已跳过` : ""}`, "ok"); api.clearSelection(); } }
        ],
        columns: [
          { title: "学生", render: r => `<b>${esc(r.name)}</b> <span class="muted">${esc(r.no)}</span>` }, { title: "班级", render: r => esc(r.cls) },
          { title: "实习单位", render: r => `<span class="ellipsis" style="max-width:190px;display:inline-block;vertical-align:middle;">${esc(r.company)}</span>` },
          { title: "企业导师", render: r => esc(r.mentor) },
          { title: `企业（${evalCfg.ent}%）`, align: "right", render: r => r.ent == null ? `<span class="muted">待评</span>` : `<span class="num">${r.ent}</span>` },
          { title: `学校（${evalCfg.sch}%）`, align: "right", render: r => r.sch == null ? `<span class="muted">待评</span>` : `<span class="num">${r.sch}</span>` },
          { title: "实习成绩", align: "right", render: r => composite(r) == null ? `<span class="muted">—</span>` : `<b class="num" style="color:var(--brand)">${composite(r)}</b>` },
          { title: "等级", render: r => composite(r) == null ? "" : tag(...gradeOf(composite(r))) },
          { title: "状态", render: r => tag(r.syncedEdu ? "已回写教务" : r.evalStatus, r.syncedEdu ? "brand" : { "已合成": "ok", "已归档": "", "待企业评": "accent", "待学校评": "warn" }[r.evalStatus]) },
          { title: "操作", cls: "c-ops", render: r => ops([{ op: "v", text: r.sch == null ? "评分" : "明细" }]) }
        ],
        onRowClick: r => openEval(r), onOp: (op, r) => openEval(r)
      });
      function openEval(i) {
        const entItems = i.ent != null ? splitItems(i.ent, ENT_ITEMS, parseInt(i.no.slice(-4), 10)) : null;
        const schItems = i.sch != null ? splitItems(i.sch, SCH_ITEMS, parseInt(i.no.slice(-4), 10) + 7) : SCH_ITEMS.map(([n, w]) => [n, w, ""]);
        drawer({
          title: `实习考评 · ${esc(i.name)}`, width: 760,
          body: (bd) => {
            bd.innerHTML = `<div class="row" style="gap:8px;margin-bottom:12px;">${tag(i.evalStatus, "brand")}<b>${esc(i.name)}</b><span class="muted">${esc(i.cls)} · ${esc(i.company)} · ${esc(i.post)}</span></div>
              <div class="it-sum"><div><span>企业考评 × ${evalCfg.ent}%</span><div class="it-score" data-e>${i.ent ?? "—"}</div></div><div><span>学校考评 × ${evalCfg.sch}%</span><div class="it-score" data-s>${i.sch ?? "—"}</div></div><div><span>实习成绩</span><div class="it-score" style="color:var(--accent)" data-c>${composite(i) ?? "—"}</div><div data-g>${composite(i) != null ? tag(...gradeOf(composite(i))) : ""}</div></div></div>
              <div class="grid g2 mt12">
                ${card(`企业考评 · ${esc(i.mentor)}`, entItems ? `<div class="it-items" style="grid-template-columns:1fr;">${entItems.map(x => `<div><span>${x[0]} <span class="muted">/ ${x[1]}</span></span><b class="num">${x[2]}</b></div>`).join("")}</div><div class="mt12" style="font-size:13px;line-height:1.8;"><span class="muted">评语：</span>${esc(i.entNote || "工作认真，能按岗位作业指导书完成任务，服从安排。")}</div><div class="muted mt12" style="font-size:12px;">导师端提交于 ${dAgo(3, 17, 20)}</div>` : `<div class="empty" style="padding:24px 0;">${icon("time-line")}企业导师尚未评分</div><button class="btn block" data-remind>${icon("notification-3-line")}提醒 ${esc(i.mentor)} 评分</button>`)}
                ${card(`学校考评 · ${esc(i.teacher)}`, `<div class="it-items" style="grid-template-columns:1fr;">${schItems.map((x, k) => `<div><span>${x[0]} <span class="muted">/ ${x[1]}</span></span><input class="input num" type="number" min="0" max="${x[1]}" data-si="${k}" value="${x[2]}"></div>`).join("")}</div><div class="muted mt12" style="font-size:12px;">参考：打卡率 ${i.checkin}% · 周记 ${i.journals}/14 · 最近巡访 ${i.lastVisit.slice(0, 10)}</div>`)}
              </div>`;
            const recalc = () => { const vals = [...bd.querySelectorAll("[data-si]")].map(x => x.value === "" ? null : Math.min(+x.max, Math.max(0, +x.value))); if (vals.some(v => v == null)) return null; const s = vals.reduce((a, b) => a + b, 0); bd.querySelector("[data-s]").textContent = s; if (i.ent != null) { const c = +(i.ent * evalCfg.ent / 100 + s * evalCfg.sch / 100).toFixed(1); bd.querySelector("[data-c]").textContent = c; bd.querySelector("[data-g]").innerHTML = tag(...gradeOf(c)); } return s; };
            bd.addEventListener("input", e => { if (e.target.matches("[data-si]")) recalc(); });
            bd._recalc = recalc;
            UI.on(bd, "click", "[data-remind]", () => { STORE.log(ME, "提醒企业导师考评", `${i.mentor} · ${i.name}`); toast(`已向 ${i.mentor} 推送考评提醒`, "ok"); });
          },
          footer: [{ text: "取消" }, { text: "保存学校考评", type: "primary", onClick: dd => {
            const s = dd.body._recalc(); if (s == null) { toast("请填写全部学校考评项", "warn"); return false; }
            const old = i.sch; i.sch = s; i.evalStatus = i.ent == null ? "待企业评" : "已合成";
            STORE.log(ME, "录入学校实习考评", `${i.name} ${old ?? "—"} → ${s}`);
            toast(composite(i) != null ? `已保存，实习成绩 ${composite(i)}（${gradeOf(composite(i))[0]}）` : "已保存，待企业导师评分后合成", "ok");
            t.reload(); renderTop();
          } }]
        });
      }
      UI.on(el, "input", "[data-r]", (e, inp) => { const v = Math.max(0, Math.min(100, +inp.value || 0)); const other = el.querySelector(`[data-r="${inp.dataset.r === "ent" ? "sch" : "ent"}"]`); other.value = 100 - v; el.querySelector("[data-bar]").innerHTML = `<i style="width:${inp.dataset.r === "ent" ? v : 100 - v}%;background:var(--brand)"></i><i style="width:${inp.dataset.r === "ent" ? 100 - v : v}%;background:var(--accent)"></i>`; });
      UI.on(el, "click", "[data-save]", () => {
        const e = +el.querySelector('[data-r="ent"]').value, s = +el.querySelector('[data-r="sch"]').value;
        if (e + s !== 100 || e < 0 || s < 0) { toast("两项比例之和须为 100%", "warn"); return; }
        if (e === evalCfg.ent) { toast("比例未变化", "info"); return; }
        confirm(`将合成比例由 <b>企业 ${evalCfg.ent}% : 学校 ${evalCfg.sch}%</b> 调整为 <b>企业 ${e}% : 学校 ${s}%</b>，并重新计算 ${fmt(INTERNS.filter(i => composite(i) != null).length)} 名学生的实习成绩（已归档成绩不受影响）。`, () => {
          const old = `${evalCfg.ent}:${evalCfg.sch}`; evalCfg.ent = e; evalCfg.sch = s; BATCHES[0].ratio = `企业 ${e} : 学校 ${s}`;
          STORE.log(ME, "修改实习成绩合成比例", `${old} → ${e}:${s}`);
          toast("比例已保存，成绩已重新计算", "ok"); ctx.refresh();
        }, { okText: "保存并重算" });
      });
      UI.on(el, "click", "[data-exp]", () => { STORE.log(ME, "导出实习成绩", ctx.scope.label); toast("已导出《实习成绩汇总表.xlsx》", "ok"); });
      UI.on(el, "click", "[data-go-edu]", () => PC.go("edu/score"));
      UI.on(el, "click", "[data-writeback]", () => {
        const done = list().filter(i => composite(i) != null);
        if (!done.length) { toast("当前视角暂无已评定合成的实习成绩", "warn"); return; }
        const ts = nowStr();
        const byNo = new Map(DOMAIN.INTERN_SCORES.map(x => [x.no, x]));
        done.forEach(i => {
          const sc = composite(i);
          const rec = {
            no: i.no, name: i.name, cls: i.cls, dept: i.dept, major: i.major,
            company: i.company, course: "岗位实习（顶岗）",
            entScore: i.ent, schScore: i.sch, score: sc, grade: gradeOf(sc)[0],
            ratio: `${evalCfg.ent}:${evalCfg.sch}`, syncedAt: ts
          };
          if (byNo.has(i.no)) Object.assign(byNo.get(i.no), rec);
          else { DOMAIN.INTERN_SCORES.unshift(rec); byNo.set(i.no, rec); }
          i.syncedEdu = true;
          if (i.evalStatus === "已合成") i.evalStatus = "已归档";
        });
        STORE.log(ME, "实习总评回写教务成绩库", `${done.length} 人（比例 ${evalCfg.ent}:${evalCfg.sch}）`);
        STORE.emit("intern:scoreSync", { count: DOMAIN.INTERN_SCORES.length });
        toast(`已将 ${fmt(done.length)} 名学生实习总评成绩回写至教务科成绩管理`, "ok");
        renderTop(); t.reload();
      });
    }
  });

  // =========================================================
  // 8. 就业去向（联动留用转正 Offer + 电子简历同步）
  // =========================================================
  const DEST_TYPES = [["直接就业", 58.6], ["升学（高职）", 34.1], ["参军入伍", 1.9], ["自主创业", 1.8], ["待就业", 3.6]];
  const GRADS = [];
  (function () {
    const rg = makeRng(4646);
    for (let k = 0; k < 180; k++) {
      const c = rg.pick(G24); const type = rg.weighted(DEST_TYPES); const comp = rg.pick(COMPANIES.filter(x => x.depts.includes(c.dept)).concat(COMPANIES.slice(0, 2)));
      GRADS.push({ id: "JY" + (2026001 + k), no: "2023" + String(DEPT_NAMES.indexOf(c.dept) + 1).padStart(2, "0") + String(rg.int(1000, 9999)), name: maskName(genName(rg)), cls: c.name.replace(/^24/, "23"), dept: c.dept, major: c.major, type,
        unit: type === "直接就业" ? comp.name : type === "升学（高职）" ? rg.pick(["河源职业技术学院", "广东机电职业技术学院", "广东交通职业技术学院", "深圳信息职业技术学院", "广州番禺职业技术学院", "惠州城市职业学院"]) : type === "参军入伍" ? "中国人民解放军" : type === "自主创业" ? rg.pick(["个体经营 · 汽车美容", "个体经营 · 网店", "个体经营 · 烘焙工作室"]) : "—",
        match: type === "直接就业" ? rg.chance(0.842) : type === "升学（高职）" ? rg.chance(0.9) : false, salary: type === "直接就业" ? rg.int(32, 52) * 100 : null, local: rg.chance(0.61), follow: rg.weighted([["已半年回访", 6], ["待一年回访", 3], ["失联", 1]]), time: `2026-0${rg.int(6, 8)}-${pad(rg.int(1, 28))}` });
    }
  })();
  STORE.on("offer:retention", p => {
    if (!p || !p.name) return;
    const old = GRADS.find(g => g.no === p.no && g.source === "retention");
    const rec = {
      id: old ? old.id : "JY" + (2027001 + GRADS.length),
      no: p.no || "2024010000", name: p.name, cls: p.cls || "24数控1班",
      dept: p.dept || DEPT_NAMES[0], major: p.major || "数控技术应用",
      type: "直接就业", unit: `${p.company || PERSONS.mentor.company}（实习留用转正）`,
      match: true, salary: p.salary ? +p.salary : 5000,
      local: !/深圳|东莞|惠州|广州/.test(p.company || ""),
      follow: "留用转正已发", time: TODAY, source: "retention"
    };
    if (old) Object.assign(old, rec);
    else GRADS.unshift(rec);
  });
  STORE.on("resume:sync", p => {
    const no = p && p.no;
    if (!no) return;
    const stu = DATA.STUDENTS.find(s => s.no === no) || PERSONS.student;
    if (GRADS.some(g => g.no === no && g.source === "resume")) return;
    GRADS.unshift({
      id: "JY" + (2027001 + GRADS.length),
      no: stu.no, name: stu.name, cls: stu.cls, dept: stu.dept, major: stu.major || "数控技术应用",
      type: "待就业", unit: "1+X 电子简历已同步双选平台",
      match: true, salary: null, local: true, follow: "双选跟进中", time: TODAY, source: "resume"
    });
  });
  PC.page("intern/destination", {
    render(el, ctx) {
      const list = () => PC.scopeFilter(GRADS);
      el.innerHTML = `${PC.header({ title: "就业去向", desc: "毕业生去向登记、Excel 批量导入与跟踪回访，实时汇入企业留用转正 Offer 与学生电子简历记录", actions: `<button class="btn" data-import>${icon("file-excel-2-line")}Excel 导入</button><button class="btn" data-exp>${icon("download-2-line")}导出</button><button class="btn primary" data-new>${icon("add-line")}登记去向</button>` })}
        <div data-kpi></div>
        <div class="card" data-tbl></div>`;
      const renderKpi = () => {
        const L = list();
        const retN = L.filter(g => g.source === "retention").length;
        el.querySelector("[data-kpi]").innerHTML = kpis([
          { label: "就业率", value: SCHOOL.employmentRate, unit: "%", icon: "briefcase-4-line", foot: retN ? `含新增企业留用 ${retN} 人` : "含升学 · 2026 届" },
          { label: "专业对口率", value: SCHOOL.matchRate, unit: "%", icon: "checkbox-circle-line" },
          { label: "升学占比", value: "34.1", unit: "%", icon: "graduation-cap-line", foot: "三二分段 / 高职高考" },
          { label: "本地就业", value: "61.3", unit: "%", icon: "map-pin-2-line", foot: "河源市内" },
          { label: "待回访", value: L.filter(g => g.follow !== "已半年回访").length, unit: "人", icon: "phone-line", tone: "warn" }
        ], 5);
      };
      renderKpi();
      const t = table(el.querySelector("[data-tbl]"), {
        rowKey: "id", pageSize: 10, dataFn: list, selectable: true,
        filters: [{ key: "q", placeholder: "姓名 / 单位", match: (r, v) => (r.name + r.unit + r.no).includes(v) }, { key: "type", label: "去向", type: "select", options: DEST_TYPES.map(x => x[0]), width: 130 }, { key: "dept", label: "专业部", type: "select", options: DEPT_NAMES, width: 150 }, { key: "follow", label: "回访", type: "select", options: ["已半年回访", "待一年回访", "留用转正已发", "双选跟进中", "失联"], width: 130 }],
        batchActions: [{ text: "发起回访", icon: "phone-line", onClick: (rows, api) => { STORE.log(ME, "发起毕业生回访", rows.length + " 人"); toast(`已向 ${rows.length} 名毕业生推送回访问卷`, "ok"); api.clearSelection(); } }],
        columns: [
          { title: "姓名", render: r => `${esc(r.name)} <span class="muted">${r.no}</span>${r.source === "retention" ? " " + tag("留用", "ok") : r.source === "resume" ? " " + tag("简历同步", "brand") : ""}` }, { title: "班级", render: r => esc(r.cls) }, { title: "去向", render: r => tag(r.type, r.type === "待就业" ? "warn" : r.type === "直接就业" ? "brand" : "") },
          { title: "单位 / 院校", render: r => `<span class="ellipsis" style="max-width:220px;display:inline-block;vertical-align:middle;">${esc(r.unit)}</span>` }, { title: "对口", render: r => r.type === "待就业" && !r.source ? "—" : r.match ? tag("对口", "ok") : tag("不对口", "") },
          { title: "月薪", align: "right", render: r => r.salary ? `<span class="num">¥${fmt(r.salary)}</span>` : "—" }, { title: "回访", render: r => tag(r.follow, r.follow === "失联" ? "danger" : r.follow === "已半年回访" || r.follow === "留用转正已发" ? "ok" : "accent") }, { title: "登记日期", render: r => `<span class="num">${r.time}</span>` }
        ],
        onRowClick: g => drawer({
          title: `就业去向 · ${esc(g.name)}`, width: 560,
          body: `${desc([["学号", g.no], ["班级", esc(g.cls)], ["专业", esc(g.major), true], ["去向类型", tag(g.type, "brand")], ["专业对口", g.match ? "是" : "否"], ["单位 / 院校", esc(g.unit), true], ["月薪", g.salary ? "¥" + fmt(g.salary) : "—"], ["就业地", g.local ? "河源市内" : "市外"]])}
            ${card("跟踪回访", timeline([{ time: g.time, text: g.source === "retention" ? "企业 Web 端发起留用转正 Offer，自动写入就业去向" : g.source === "resume" ? "学生小程序同步 1+X 电子简历进入双选平台" : "毕业去向登记（学生自主填报，班主任审核）", tone: "ok" }].concat(g.follow !== "待一年回访" && !g.source ? [{ time: "2026-12-01", text: g.follow === "失联" ? "半年回访：电话未接通，短信未回复" : "半年回访：在岗稳定，对工作满意", tone: g.follow === "失联" ? "danger" : undefined }] : [])))}
            <div class="card mt12"><div class="card-hd"><h3>登记回访</h3></div><div class="card-bd">${form([{ key: "r", label: "回访结果", type: "select", options: ["在岗稳定", "已离职 · 再就业", "已离职 · 待就业", "继续升学", "未联系上"] }, { key: "n", label: "说明", type: "textarea", full: true }])}</div></div>`,
          footer: [{ text: "取消" }, { text: "保存回访", type: "primary", onClick: d => { const v = d.body.querySelector("select").value; g.follow = v === "未联系上" ? "失联" : "已半年回访"; STORE.log(ME, "登记毕业生回访", `${g.name} ${v}`); toast("回访记录已保存", "ok"); t.reload(); renderKpi(); } }]
        })
      });
      UI.on(el, "click", "[data-new]", () => {
        const allowG = PC.scope.level === "class" ? [PC.scope.cls, PC.scope.cls.replace(/^24/, "23")] : PC.perm.allowedClasses().filter(c => c.grade === "2024级").map(c => c.name.replace(/^24/, "23"));
        const clsOpts = allowG.length ? allowG : G24.map(c => c.name.replace(/^24/, "23"));
        const f = [{ key: "name", label: "姓名", required: true }, { key: "no", label: "学号", required: true }, { key: "cls", label: "班级", type: "select", options: clsOpts, value: clsOpts[0] }, { key: "type", label: "去向类型", type: "select", options: DEST_TYPES.map(x => x[0]), required: true }, { key: "unit", label: "单位 / 院校", required: true, full: true }, { key: "match", label: "专业对口", type: "radio", options: ["是", "否"], value: "是" }, { key: "salary", label: "月薪（元）", type: "number" }];
        drawer({ title: "登记就业去向", width: 760, body: form(f), footer: [{ text: "取消" }, { text: "保存", type: "primary", onClick: d => { const v = readForm(d.body, f); if (!v) return false; const pe = PC.perm.allowGradClass(v.cls); if (pe) { toast(pe, "danger"); return false; } const cl = G24.find(c => c.name === v.cls.replace(/^23/, "24")) || CLASSES.find(c => c.name === v.cls); GRADS.unshift({ id: "JY" + (2026001 + GRADS.length), no: v.no, name: maskName(v.name), cls: v.cls, dept: cl ? cl.dept : DEPT_NAMES[0], major: cl ? cl.major : "", type: v.type, unit: v.unit, match: v.match === "是", salary: v.salary ? +v.salary : null, local: true, follow: "待一年回访", time: TODAY }); STORE.log(ME, "登记毕业去向", `${maskName(v.name)} ${v.type}`); toast("去向已登记", "ok"); t.reload(); renderKpi(); } }] });
      });
      UI.on(el, "click", "[data-import]", () => {
        const TYPES = DEST_TYPES.map(x => x[0]);
        const FOLLOWS = ["已半年回访", "待一年回访", "留用转正已发", "双选跟进中", "失联"];
        const scoped24 = PC.perm.allowedClasses().filter(c => c.grade === "2024级");
        const sampleCls = PC.scope.level === "class" ? PC.scope.cls : ((scoped24[0] || G24[0]) ? (scoped24[0] || G24[0]).name.replace(/^24/, "23") : "23数控1班");
        const sampleCls2 = PC.scope.level === "class" ? PC.scope.cls : ((scoped24[1] || scoped24[0] || G24[1]) ? (scoped24[1] || scoped24[0] || G24[1]).name.replace(/^24/, "23") : "23汽修1班");
        const outClsObj = G24.find(c => PC.perm.allowGradClass(c.name.replace(/^24/, "23")));
        const cols = [
          { key: "no", label: "学号", required: true, width: 120, note: "毕业生学籍学号", example: "2023010801" },
          { key: "name", label: "姓名", required: true, width: 85, note: "毕业生真实姓名（入库脱敏）", example: "张子轩" },
          { key: "cls", label: "班级", required: true, width: 110, note: PC.scope.level === "class" ? `权限限定：仅允许填写本班（${PC.scope.cls}）` : "毕业班级名称，如 " + sampleCls, example: sampleCls },
          { key: "type", label: "去向类型", required: true, width: 115, note: TYPES.join(" / "), example: "直接就业" },
          { key: "unit", label: "单位或院校", required: true, width: 190, note: "就业企业全称或升学高职院校名称", example: "河源高新区精密智造有限公司", aliases: ["单位 / 院校", "就业单位"] },
          { key: "match", label: "专业对口", width: 80, note: "是 / 否，默认是", example: "是" },
          { key: "salary", label: "月薪", width: 80, note: "纯数字（元），升学/待就业可留空", example: "4500", aliases: ["月薪（元）", "起薪"] },
          { key: "local", label: "本地就业", width: 80, note: "是（河源市内）/ 否（市外）", example: "是" },
          { key: "follow", label: "回访状态", width: 105, note: FOLLOWS.join(" / "), example: "已半年回访" }
        ];
        UI.excelImport({
          title: "Excel 批量导入毕业生就业去向",
          fileName: PC.scope.level === "class" ? `${PC.scope.cls}_就业去向导入模板` : "毕业生就业去向导入模板",
          scopeSubject: "毕业生就业去向",
          desc: "支持班主任与招就科按届别汇总表批量导入就业去向与回访结果，自动校验班级归属权限并同步至质量报告。",
          columns: cols,
          templateSamples: [
            { no: "2023010801", name: "张子轩", cls: sampleCls, type: "直接就业", unit: "河源高新区精密智造有限公司", match: "是", salary: "4600", local: "是", follow: "已半年回访" },
            { no: "2023030802", name: "李欣怡", cls: sampleCls2, type: TYPES[1] || "升学（高职）", unit: "河源职业技术学院", match: "是", salary: "", local: "是", follow: "已半年回访" }
          ],
          demoFileName: PC.scope.level === "class" ? `${PC.scope.cls}_就业跟踪表.xlsx` : "2026届毕业生就业跟踪台账.xlsx",
          demoRows: () => [
            { no: "2023010901", name: "张子轩", cls: sampleCls, type: "直接就业", unit: "河源高新区精密智造有限公司", match: "是", salary: "4600", local: "是", follow: "已半年回访" },
            { no: "2023010902", name: "陈俊杰", cls: sampleCls, type: "直接就业", unit: "农夫山泉广东万绿湖有限公司", match: "是", salary: "4300", local: "是", follow: "待一年回访" },
            { no: "2023030903", name: "李欣怡", cls: sampleCls2, type: TYPES[1] || "升学（高职）", unit: "河源职业技术学院", match: "是", salary: "", local: "是", follow: "已半年回访" },
            { no: "2023040904", name: "吴佳琪", cls: outClsObj ? outClsObj.name.replace(/^24/, "23") : sampleCls2, type: "直接就业", unit: "深圳比亚迪精密制造事业部", match: "是", salary: "5800", local: "否", follow: "已半年回访" },
            { no: "2023010905", name: "林某", cls: sampleCls, type: "其他去向", unit: "测试单位", match: "是", salary: "-500", local: "是", follow: "待一年回访" }
          ],
          validate(r, { seen }) {
            const errs = [];
            if (r.no) {
              if (seen.has(r.no)) errs.push("表内学号重复");
              else seen.add(r.no);
            }
            if (r.cls) { const pe = PC.perm.allowGradClass(r.cls); if (pe) errs.push(pe); }
            if (r.type && !TYPES.includes(r.type)) errs.push(`去向类型须为：${TYPES.join("/")}`);
            if (r.salary && (isNaN(+r.salary) || +r.salary < 0)) errs.push("月薪须为非负数字");
            return errs;
          },
          onTemplateDownload: fn => STORE.log(ME, "下载就业去向导入模板", fn),
          onCommit(validRows, { fileName, badCount }) {
            validRows.forEach(r => {
              const cl = G24.find(c => c.name === r.cls.replace(/^23/, "24")) || CLASSES.find(c => c.name === r.cls);
              GRADS.unshift({
                id: "JY" + (2026500 + GRADS.length),
                no: r.no, name: maskName(r.name), cls: r.cls,
                dept: cl ? cl.dept : DEPT_NAMES[0], major: cl ? cl.major : "数控技术应用",
                type: r.type, unit: r.unit, match: r.match !== "否",
                salary: r.salary ? +r.salary : null, local: r.local !== "否",
                follow: FOLLOWS.includes(r.follow) ? r.follow : "待一年回访", time: TODAY
              });
            });
            STORE.log(ME, "Excel 批量导入就业去向", `${validRows.length} 人（${fileName}）`, "成功", "姓名已脱敏");
            t.reload(); renderKpi();
            return `已导入 ${validRows.length} 条毕业生就业去向${badCount ? `，跳过 ${badCount} 条异常` : ""}`;
          }
        });
      });
      UI.on(el, "click", "[data-exp]", () => { STORE.log(ME, "导出就业去向", ctx.scope.label, "成功", "身份证号、手机号已脱敏"); toast("已导出《2026 届毕业生去向表.xlsx》", "ok"); });
      bindStore(el, ["offer:retention", "resume:sync"], () => { t.reload(); renderKpi(); });
    }
  });

  // =========================================================
  // 9. 质量报告
  // =========================================================
  const YEAR_DATA = {
    "2026 届": { emp: SCHOOL.employmentRate, match: SCHOOL.matchRate, up: 34.1, local: 61.3, salary: 3860, sat: 95.1 },
    "2025 届": { emp: 95.8, match: 82.7, up: 31.6, local: 59.8, salary: 3720, sat: 94.3 },
    "2024 届": { emp: 95.2, match: 81.5, up: 29.4, local: 58.2, salary: 3580, sat: 93.6 }
  };
  const DEPT_RATE = { "智能制造专业部": [97.3, 88.6], "电子信息专业部": [96.8, 85.1], "交通旅游专业部": [96.1, 83.4], "商务管理专业部": [95.7, 79.8], "艺术教育专业部": [95.9, 82.6] };
  const REPORTS = [{ year: "2025 届", type: "就业质量年度报告", time: "2025-12-18 15:20", by: "叶*", status: "已报送" }, { year: "2024 届", type: "就业质量年度报告", time: "2024-12-20 10:05", by: "叶*", status: "已报送" }];
  function reportHtml(year, scope, secs) {
    const Y = YEAR_DATA[year];
    const isDept = scope.level !== "school";
    const deptName = scope.level === "dept" ? scope.dept : scope.level === "class" ? (CLASSES.find(c => c.name === scope.cls) || {}).dept : "";
    const emp = isDept && deptName ? DEPT_RATE[deptName][0] : Y.emp, match = isDept && deptName ? DEPT_RATE[deptName][1] : Y.match;
    const yrs = Object.keys(YEAR_DATA).reverse();
    const struct = DEST_TYPES.map(([l, v]) => ({ label: l, value: l === "直接就业" ? +(emp - Y.up - 3.7).toFixed(1) : l === "升学（高职）" ? Y.up : l === "待就业" ? +(100 - emp).toFixed(1) : v }));
    const sec = k => secs.includes(k);
    const risksN = DOMAIN.RISKS.length + HIST_RISKS.length;
    return `<div class="report-paper">
      <h1>河源理工学校${isDept && deptName ? deptName : ""} ${year}毕业生就业质量年度报告</h1>
      <div class="rp-sub">招生与就业指导科 · 统计截止 ${year === "2026 届" ? "2026-08-31" : year === "2025 届" ? "2025-08-31" : "2024-08-31"} · 生成于 ${TODAY}</div>
      <h2>一、总体情况</h2>
      <p>学校为${esc(SCHOOL.title)}，现有在校生 ${fmt(SCHOOL.students)} 人，设 ${SCHOOL.depts} 大专业部、${SCHOOL.majors} 个在招专业，与 ${SCHOOL.partnerCompanies} 家企业建立稳定的实习就业合作关系。${year}毕业生${isDept && deptName ? deptName : "全校"}就业率 ${emp}%，专业对口率 ${match}%，毕业生升学占比 ${Y.up}%，河源市内就业占比 ${Y.local}%。</p>
      <div class="it-rp-kpi"><div><b>${emp}%</b><span>就业率</span></div><div><b>${match}%</b><span>专业对口率</span></div><div><b>${Y.up}%</b><span>升学占比</span></div><div><b>${Y.local}%</b><span>本地就业</span></div><div><b>${fmt(Y.salary)}</b><span>平均起薪（元）</span></div></div>
      ${sec("struct") ? `<h2>二、毕业去向结构</h2><p>直接就业仍是毕业生主要去向，升学比例随三二分段、高职高考规模扩大持续提高。</p>
        <div class="it-donut">${chart.donut({ items: struct.map((s, k) => ({ label: s.label, value: s.value, color: ["#1B4B8A", "#4A73AA", "#8BA7CC", "#2F8F5B", "#E8710A"][k] })), center: [emp + "%", "就业率"], size: 160, thickness: 22 })}${chart.legend(struct.map((s, k) => ({ label: s.label, value: s.value + "%", color: ["#1B4B8A", "#4A73AA", "#8BA7CC", "#2F8F5B", "#E8710A"][k] })))}</div><div class="rp-fig">图 1 ${year}毕业生去向结构</div>` : ""}
      ${sec("dept") ? `<h2>三、各专业部就业情况</h2>${chart.bar({ labels: DEPT_NAMES.map(shortDept), series: [{ name: "就业率", data: DEPT_NAMES.map(d => DEPT_RATE[d][0]) }, { name: "对口率", data: DEPT_NAMES.map(d => DEPT_RATE[d][1]), color: "#E8710A" }], height: 200, unit: "%" })}${chart.legend([{ label: "就业率" }, { label: "对口率", color: "#E8710A" }])}<div class="rp-fig">图 2 各专业部就业率与对口率（%）</div>
        <table class="rp-tbl"><thead><tr><th>专业部</th><th>就业率</th><th>对口率</th><th>主要就业领域</th></tr></thead><tbody>${DEPT_NAMES.map(d => `<tr${d === deptName ? ' style="background:var(--brand-50)"' : ""}><td>${d}</td><td>${DEPT_RATE[d][0]}%</td><td>${DEPT_RATE[d][1]}%</td><td>${{ "智能制造专业部": "精密制造、工业机器人运维", "电子信息专业部": "电子制造、网络运维", "交通旅游专业部": "汽车后市场、酒店餐饮", "商务管理专业部": "电商运营、现代物流", "艺术教育专业部": "学前教育、康养服务" }[d]}</td></tr>`).join("")}</tbody></table>` : ""}
      ${sec("trend") ? `<h2>四、近三年趋势</h2>${chart.line({ labels: yrs, series: [{ name: "就业率", data: yrs.map(y => YEAR_DATA[y].emp), min: 75 }, { name: "对口率", data: yrs.map(y => YEAR_DATA[y].match), color: "#E8710A" }], height: 180, unit: "%" })}${chart.legend([{ label: "就业率" }, { label: "对口率", color: "#E8710A" }])}<div class="rp-fig">图 3 近三届就业率与对口率</div>` : ""}
      ${sec("process") ? `<h2>五、实习过程管理</h2><p>2027 届顶岗实习在岗 ${fmt(SCHOOL.internsOnDuty)} 人，分布于 ${SCHOOL.partnerCompanies} 家合作企业。三方协议签订、实习责任保险投保实现全覆盖；学生通过小程序完成定位打卡与周记提交，AI 对周记逐篇初审，本学期累计识别风险 ${risksN} 起，全部按“派发指导老师—电访核实—结案”流程处置。</p>` : ""}
      ${sec("employer") ? `<h2>六、用人单位评价</h2>${chart.hbar({ items: [{ label: "职业素养", value: 96.2, display: "96.2%" }, { label: "岗位技能", value: 93.8, display: "93.8%" }, { label: "劳动纪律", value: 95.4, display: "95.4%" }, { label: "团队协作", value: 94.9, display: "94.9%" }, { label: "综合满意度", value: Y.sat, display: Y.sat + "%" }], max: 100 })}<div class="rp-fig">图 4 用人单位满意度（问卷回收 ${SCHOOL.partnerCompanies - 9} 份）</div>` : ""}
      ${sec("improve") ? `<h2>七、存在问题与改进措施</h2><ol><li>商务管理类专业对口率相对偏低，下一步扩大电商直播、现代物流订单班规模。</li><li>珠三角地区实习单位巡访频次不足，推行“视频巡访 + 季度实地巡访”相结合。</li><li>部分企业存在临时加班现象，将风险事件纳入企业年度评级，评级结果与岗位分配挂钩。</li></ol>` : ""}
      <div class="rp-sign">河源理工学校 招生与就业指导科<br>${TODAY.slice(0, 4)} 年 ${+TODAY.slice(5, 7)} 月</div>
    </div>`;
  }
  PC.page("intern/report", {
    render(el, ctx) {
      const SECS = [["struct", "毕业去向结构"], ["dept", "各专业部就业情况"], ["trend", "近三年趋势"], ["process", "实习过程管理"], ["employer", "用人单位评价"], ["improve", "问题与改进措施"]];
      el.innerHTML = `${PC.header({ title: "质量报告", desc: `按届别生成就业质量年度报告；口径与统计分析、职教数据上报一致 · 当前视角：${esc(ctx.scope.label)}` })}
        <div class="it-side">
          <div class="col" style="gap:12px;">
            <div class="card"><div class="card-hd"><h3>报告参数</h3></div><div class="card-bd">
              <div class="form" style="grid-template-columns:1fr;">
                <div class="fi"><label>届别</label><select class="select" data-y>${Object.keys(YEAR_DATA).map(y => `<option>${y}</option>`).join("")}</select></div>
                <div class="fi"><label>报告类型</label><select class="select"><option>就业质量年度报告</option><option>实习工作总结</option></select></div>
                <div class="fi"><label>包含章节</label><div class="it-chk-list">${SECS.map(s => `<label class="chk"><input type="checkbox" data-sec="${s[0]}" checked>${s[1]}</label>`).join("")}</div></div>
              </div>
              <button class="btn primary block mt16" data-gen>${icon("file-chart-line")}生成报告</button>
            </div></div>
            <div class="card"><div class="card-hd"><h3>历史报告</h3></div><div class="card-bd flush" data-hist></div></div>
          </div>
          <div class="card"><div class="card-hd"><h3>报告预览</h3><div class="row" data-tools></div></div><div class="card-bd" style="background:var(--bg);" data-pv>${UI.empty("选择届别后点击“生成报告”", "file-chart-line")}</div></div>
        </div>`;
      const renderHist = () => el.querySelector("[data-hist]").innerHTML = `<table class="tbl"><tbody>${REPORTS.map((r, k) => `<tr class="clickable" data-h="${k}"><td><div>${r.year} ${r.type}</div><div class="muted" style="font-size:12px;">${r.time} · ${esc(r.by)}</div></td><td style="text-align:right">${tag(r.status, r.status === "已报送" ? "ok" : "brand")}</td></tr>`).join("")}</tbody></table>`;
      renderHist();
      let cur = null;
      const gen = (year, log) => {
        const secs = [...el.querySelectorAll("[data-sec]:checked")].map(x => x.dataset.sec);
        el.querySelector("[data-pv]").innerHTML = reportHtml(year, ctx.scope, secs);
        el.querySelector("[data-tools]").innerHTML = `<button class="btn sm" data-print>${icon("printer-line")}打印</button><button class="btn sm" data-word>${icon("file-download-line")}导出 Word</button><button class="btn sm primary" data-pdf>${icon("download-2-line")}导出 PDF</button>`;
        cur = { year, type: "就业质量年度报告", time: nowStr(), by: ME, status: "草稿" };
        if (log) { REPORTS.unshift(cur); renderHist(); STORE.log(ME, "生成就业质量报告", `${year}（${ctx.scope.label}）`); toast(`已生成《${year}就业质量年度报告》`, "ok"); }
      };
      UI.on(el, "click", "[data-gen]", () => gen(el.querySelector("[data-y]").value, true));
      UI.on(el, "click", "[data-h]", (e, tr) => { const r = REPORTS[+tr.dataset.h]; el.querySelector("[data-y]").value = r.year; gen(r.year, false); });
      UI.on(el, "click", "[data-pdf],[data-word]", (e, b) => { const ext = b.hasAttribute("data-pdf") ? "pdf" : "docx"; const y = el.querySelector("[data-y]").value; if (cur) cur.status = "已导出"; renderHist(); STORE.log(ME, "导出就业质量报告", `${y} .${ext}`); toast(`已导出《河源理工学校${y}毕业生就业质量年度报告.${ext}》`, "ok"); });
      UI.on(el, "click", "[data-print]", () => { STORE.log(ME, "打印就业质量报告", el.querySelector("[data-y]").value); toast("已发送至打印队列", "ok"); });
      gen("2026 届", false);
    }
  });

  // =========================================================
  // 10. 校企通讯与通知（通讯录：内聊 + 手机联系、角色隔离范围、教师创建群组、通知公告）
  // =========================================================
  const INTERN_NOTICES = [
    { id: "TZ01", title: "关于开展 2027 届顶岗实习中期在线测评的通知", scope: "全体在岗实习生（1,842 人）", time: "2026-12-03 09:30", readRate: 94.2, by: "招生与就业指导科" },
    { id: "TZ02", title: "12 月份实习考勤定位打卡与周记提交规范提醒", scope: "全体在岗实习生 + 指导教师", time: "2026-12-01 08:40", readRate: 98.1, by: "招生与就业指导科" },
    { id: "TZ03", title: "冬季安全生产与防寒防滑劳动防护提示", scope: "智能制造 / 交通旅游专业部", time: "2026-11-26 15:10", readRate: 96.5, by: "智能制造专业部" }
  ];

  PC.page("intern/comm", {
    render(el) {
      const IM = DOMAIN.IM;
      const perm = PC.perm.current();
      const actorName = (PC.persona && PC.persona() && PC.persona().user) || ME;
      const canCreate = PC.perm.canCreateGroup();

      let mainTab = "comm";       // comm | notice
      let viewMode = "staff";     // staff（当前教师/管理视角）| student（学生端通讯录视角预览）
      let leftTab = "contacts";   // contacts | threads
      let staffCat = "classes";   // classes | teachers | managers | mentors
      let stuCat = "teachers";    // teachers | classmates | mentors
      let activeClass = "";       // 钻取中的班级名称
      let searchQ = "";
      let activeId = IM.threads[0].id;

      const getStaffDir = () => IM.staffDirectory({
        personaKey: perm.personaKey,
        level: perm.level,
        dept: perm.dept,
        cls: perm.cls,
        company: perm.company,
        isTeacher: PC.perm.isTeacher(),
        isHeadTeacher: PC.perm.isHeadTeacher()
      });
      const getStuDir = () => IM.studentDirectory(PERSONS.student.no);

      el.innerHTML = `${PC.header({
        title: "校企通讯（通讯录 · 群聊 · 通知）",
        desc: "通讯录支持校内即时内聊与手机联系方式，按角色隔离可见范围（学生仅见本班同学/班主任/相关任课老师；教师及以上可见全校教师、管理人员及所涉授课班级学生，且支持创建群组）",
        actions: `
          <div class="cm-view-sw" data-view-sw title="演示不同角色的通讯录可见范围与建群权限">
            <button type="button" class="on" data-vm="staff">${icon("user-star-line")}教师 / 管理端</button>
            <button type="button" data-vm="student">${icon("graduation-cap-line")}学生端预览</button>
          </div>
          <button class="btn primary" data-new-group${canCreate ? "" : " style=\"display:none;\""}>${icon("group-line")}创建群组</button>
          <button class="btn" data-pub-n>${icon("megaphone-line")}发布实习通知</button>`
      })}
        ${entBanner()}
        <div class="tabs" data-main-tabs style="padding-left:0;margin-bottom:4px;">
          <button type="button" class="tab on" data-mt="comm">${icon("contacts-book-2-line")} 通讯录与即时群聊</button>
          <button type="button" class="tab" data-mt="notice">${icon("megaphone-line")} 实习通知公告 <span class="badge">${INTERN_NOTICES.length}</span></button>
        </div>
        <div data-pane-comm>
          <div class="cm-wrap">
            <div class="cm-left">
              <div class="cm-ltabs" data-ltabs>
                <button type="button" class="on" data-lt="contacts">${icon("contacts-book-2-line")} 通讯录</button>
                <button type="button" data-lt="threads">${icon("chat-3-line")} 消息会话 <span class="badge" data-th-cnt>${IM.threads.length}</span></button>
              </div>
              <div data-scope-bar></div>
              <div class="cm-search-box">
                <div class="cm-search-in">${icon("search-line")}<input type="text" data-cm-q placeholder="搜索姓名、部门、班级或手机号…"></div>
                <div class="cm-cats" data-cats></div>
              </div>
              <div class="cm-list" data-left-list></div>
            </div>
            <div class="cm-right" data-chat></div>
          </div>
        </div>
        <div data-pane-notice style="display:none;">
          <div class="card">
            <div class="card-hd"><h3>实习通知公告</h3><span class="muted" style="font-size:12px;">同步推送至小程序消息中心与阅读率回执追踪</span></div>
            <div class="card-bd flush" data-ntbl></div>
          </div>
        </div>`;

      const nt = table(el.querySelector("[data-ntbl]"), {
        rowKey: "id", pageSize: 8, data: INTERN_NOTICES, pager: false,
        columns: [
          { title: "编号", width: 80, render: r => `<span class="num">${esc(r.id)}</span>` },
          { title: "通知标题", render: r => `<b>${esc(r.title)}</b><div class="muted" style="font-size:11.5px;margin-top:2px;">发送范围：${esc(r.scope)}</div>` },
          { title: "发布部门", width: 150, render: r => esc(r.by) },
          { title: "发布时间", width: 140, render: r => `<span class="num">${esc(r.time)}</span>` },
          { title: "阅读率", width: 130, render: r => UI.progress(r.readRate, "ok") }
        ]
      });

      const contactIndex = new Map();
      const regContact = c => {
        const key = `${c.kind || "c"}_${c.id || c.no || c.name}`;
        contactIndex.set(key, c);
        return key;
      };

      const renderContactRow = (c, avaCls = "") => {
        const ck = regContact(c);
        const sub = [c.role, c.dept && !String(c.role || "").includes(c.dept) ? c.dept : "", c.dorm && c.dorm !== "走读" ? c.dorm : ""].filter(Boolean).join(" · ");
        const telTxt = c.phone ? `${c.phone}${c.ext ? " · 分机 " + c.ext : ""}${c.parentPhone ? " · 家长 " + c.parentPhone : ""}` : "校内虚拟号";
        return `<div class="cm-row">
          <span class="cm-ava ${avaCls}">${esc((c.name || "?").replace(/\*/g, "").slice(0, 1))}</span>
          <div class="cm-info">
            <b>${esc(c.name)} ${c.no ? `<span class="muted num" style="font-weight:400;font-size:11px;">${esc(c.no)}</span>` : ""}</b>
            <div class="sub">${esc(sub)}</div>
            <div class="tel">${icon("phone-line")}<span>${esc(telTxt)}</span></div>
          </div>
          <div class="cm-ops">
            <button type="button" class="cm-op chat" data-dm="${esc(ck)}" title="发起校内即时聊天">${icon("chat-3-line")}内聊</button>
            <button type="button" class="cm-op" data-tel="${esc(ck)}" title="手机联系 / 虚拟号拨打">${icon("phone-line")}手机</button>
          </div>
        </div>`;
      };

      const openPhoneModal = c => {
        if (!c) return;
        const rows = [
          ["联系人", `<b>${esc(c.name)}</b>`],
          ["身份 / 部门", esc([c.role, c.dept].filter(Boolean).join(" · "))],
          ["手机号码（脱敏）", `<b class="num" style="font-size:15px;color:var(--brand);">${esc(c.phone || "138****0000")}</b>`]
        ];
        if (c.ext) rows.push(["校内办公电话", `<span class="num">${esc(c.ext)}</span>`]);
        if (c.parentPhone) rows.push(["监护人手机（脱敏）", `<span class="num">${esc(c.parentPhone)}</span>`]);
        modal({
          title: `手机联系方式 · ${c.name}`,
          width: 440,
          body: `${desc(rows, 1)}<div class="muted" style="font-size:12px;margin-top:10px;line-height:1.6;">${icon("shield-check-line")} 校企通讯启用隐私虚拟号保护，外呼记录自动留痕；也可一键转入校内即时内聊。</div>`,
          footer: [
            { text: "关闭" },
            { text: "复制号码", onClick: () => {
              if (navigator.clipboard && c.phone) navigator.clipboard.writeText(c.phone).catch(() => {});
              toast(`已复制 ${c.name} 联系方式：${c.phone}`, "ok");
            } },
            { text: "发起内聊", onClick: m => {
              const th = IM.openOrCreateDm(c, viewMode === "student" ? PERSONS.student.name : actorName);
              activeId = th.id;
              renderAll();
              toast(`已打开与 ${c.name} 的校内私聊`, "ok");
            } },
            { text: "虚拟号拨打", type: "primary", onClick: () => {
              STORE.log(actorName, "校企通讯手机外呼", `${c.name}（${c.phone}）`);
              toast(`正在通过校内虚拟号呼叫 ${c.name}（${c.phone}）…`, "ok");
            } }
          ]
        });
      };

      const openCreateGroupDrawer = (presetClass = "") => {
        if (viewMode === "student") { toast("学生角色无权创建群组，仅教师及以上角色支持建群", "warn"); return; }
        if (!canCreate) { toast("当前账号不支持创建校内群组", "warn"); return; }
        const dir = getStaffDir();
        const clsOpts = dir.classes.map(c => ({ value: c.name, label: `${c.name}（${c.students.length}人 · ${c.courseRole}）` }));
        const staffOpts = [
          ...dir.managers.map(m => ({ value: `${m.name}（${m.dept}·${m.role}）`, label: `[管理] ${m.name} · ${m.dept} · ${m.role}` })),
          ...dir.teachers.map(t => ({ value: `${t.name}（${t.dept}）`, label: `[教师] ${t.name} · ${t.dept} · ${t.role}` }))
        ];
        const stuPool = [];
        const seenStu = new Set();
        dir.classes.slice(0, 12).forEach(c => c.students.forEach(s => {
          if (seenStu.has(s.no)) return;
          seenStu.add(s.no);
          stuPool.push({ value: `${s.name}（${s.cls}）`, label: `${s.name} · ${s.cls} · ${s.no}` });
        }));
        const mentorOpts = dir.mentors.map(m => ({ value: `${m.name}（${m.dept}）`, label: `[企业导师] ${m.name} · ${m.dept}` }));

        const fields = [
          { key: "title", label: "群组名称", required: true, full: true, value: presetClass ? `${presetClass} · 教学与实习协同群` : "", placeholder: "例如：24数控1班教学答疑群 / 数控教研协作群" },
          { key: "kind", label: "群组类型", type: "select", required: true, options: ["班级群", "校企实习群", "教研学科群", "专项工作群"], value: presetClass ? "班级群" : "校企实习群" },
          { key: "classes", label: "按授课/管理班级整班拉入（可搜索多选）", type: "select", multiple: true, full: true, placeholder: "搜索并多选班级，自动拉入该班全部学生", options: clsOpts, value: presetClass ? [presetClass] : [] },
          { key: "staff", label: "邀请教师 / 管理人员（可搜索多选）", type: "select", multiple: true, full: true, placeholder: "搜索并多选全校教师或科室管理人员", options: staffOpts, value: [] },
          { key: "students", label: "单独邀请学生（可搜索多选）", type: "select", multiple: true, full: true, placeholder: "搜索并多选所涉班级学生", options: stuPool, value: [] },
          { key: "mentors", label: "邀请合作企业导师（可搜索多选）", type: "select", multiple: true, full: true, placeholder: "搜索并多选合作企业导师（选填）", options: mentorOpts, value: [] },
          { key: "desc", label: "群公告 / 建群说明（选填）", type: "textarea", full: true, placeholder: "如：用于本学期课程作业通知、顶岗实习答疑与三方协同沟通" }
        ];
        drawer({
          title: "创建通讯群组（教师及以上权限）",
          width: 620,
          body: `<div class="it-banner" style="margin-bottom:12px;">${icon("group-line")}<span>支持跨部门搜索多选全校教师、管理人员、所涉授课班级学生及企业导师，建群后自动同步至师生微信小程序。</span></div>${form(fields)}`,
          footer: [
            { text: "取消" },
            { text: "立即创建群组", type: "primary", onClick: d => {
              const v = readForm(d.body, fields);
              if (!v) return false;
              const pickedClasses = Array.isArray(v.classes) ? v.classes : [];
              const pickedStaff = Array.isArray(v.staff) ? v.staff : [];
              const pickedStus = Array.isArray(v.students) ? v.students : [];
              const pickedMentors = Array.isArray(v.mentors) ? v.mentors : [];
              const classStuNames = [];
              let extraCount = 0;
              pickedClasses.forEach(cn => {
                const c = dir.classes.find(x => x.name === cn);
                if (c) {
                  c.students.slice(0, 6).forEach(s => classStuNames.push(`${s.name}（${c.name}）`));
                  extraCount += Math.max(0, (c.size || c.students.length) - Math.min(6, c.students.length));
                }
              });
              const allMembers = [...new Set([...pickedStaff, ...pickedMentors, ...pickedStus, ...classStuNames])];
              if (!allMembers.length) {
                toast("请至少选择 1 个班级或 1 位群成员", "warn");
                return false;
              }
              const th = IM.createGroup({
                title: v.title, kind: v.kind, creator: actorName,
                members: allMembers, memberCount: allMembers.length + 1 + extraCount, desc: v.desc || ""
              });
              activeId = th.id;
              leftTab = "threads";
              renderAll();
              toast(`已创建群组「${th.title}」（${th.memberCount} 人），并同步至小程序`, "ok");
            } }
          ]
        });
      };

      const openGroupMembersDrawer = cur => {
        if (!cur || cur.type !== "group") return;
        const dir = getStaffDir();
        const addOpts = [
          ...dir.managers.map(m => ({ value: `${m.name}（${m.dept}·${m.role}）`, label: `[管理] ${m.name} · ${m.dept}` })),
          ...dir.teachers.slice(0, 30).map(t => ({ value: `${t.name}（${t.dept}）`, label: `[教师] ${t.name} · ${t.dept}` })),
          ...dir.mentors.map(m => ({ value: `${m.name}（${m.dept}）`, label: `[企业导师] ${m.name} · ${m.dept}` }))
        ];
        const canInvite = viewMode !== "student" && canCreate;
        const addFields = [{ key: "add", label: "继续邀请新成员（可搜索多选）", type: "select", multiple: true, full: true, placeholder: "搜索教师、管理人员或企业导师加入本群", options: addOpts }];
        drawer({
          title: `群成员管理 · ${cur.title}`,
          width: 540,
          body: `
            <div style="margin-bottom:12px;">
              <div class="muted" style="font-size:12px;margin-bottom:8px;">群类型：${esc(cur.kind)} · 创建人：${esc(cur.creator || "系统")} · 共 <b class="num">${cur.memberCount}</b> 人</div>
              <div style="display:flex;flex-wrap:wrap;gap:6px;">${cur.members.map(m => tag(m, m.includes("群主") || m.includes("班主任") ? "brand" : "")).join("")}</div>
            </div>
            ${canInvite ? `<div style="border-top:1px solid var(--line-2);padding-top:12px;">${form(addFields)}</div>` : `<div class="muted" style="font-size:12px;">当前为学生预览视角，仅教师及以上角色可邀请或管理群成员。</div>`}`,
          footer: canInvite ? [
            { text: "关闭" },
            { text: "添加选中成员", type: "primary", onClick: d => {
              const v = readForm(d.body, addFields);
              if (!v || !v.add || !v.add.length) { toast("请先选择要邀请的成员", "warn"); return false; }
              IM.addMembers(cur.id, v.add, actorName);
              renderAll();
              toast(`已邀请 ${v.add.length} 位新成员加入群聊`, "ok");
            } }
          ] : [{ text: "关闭" }]
        });
      };

      const renderLeft = () => {
        contactIndex.clear();
        const thCnt = el.querySelector("[data-th-cnt]");
        if (thCnt) thCnt.textContent = String(IM.threads.length);
        const newGrpBtn = el.querySelector("[data-new-group]");
        if (newGrpBtn) newGrpBtn.style.display = (viewMode === "staff" && canCreate) ? "" : "none";

        el.querySelectorAll("[data-lt]").forEach(b => b.classList.toggle("on", b.dataset.lt === leftTab));
        el.querySelectorAll("[data-vm]").forEach(b => b.classList.toggle("on", b.dataset.vm === viewMode));

        const scopeEl = el.querySelector("[data-scope-bar]");
        const catsEl = el.querySelector("[data-cats]");
        const listEl = el.querySelector("[data-left-list]");
        const q = searchQ.trim().toLowerCase();

        if (leftTab === "threads") {
          scopeEl.innerHTML = `<div class="cm-scope-bar${viewMode === "student" ? " stu" : ""}">${icon("chat-3-line")}<span>${viewMode === "student" ? "学生视角：仅展示本人参与的班级群、实习群及一对一私聊" : "校企实时会话：支持群聊、一对一内聊，消息与小程序双向同步"}</span></div>`;
          catsEl.innerHTML = "";
          const list = IM.threads.filter(th => !q || th.title.toLowerCase().includes(q) || (th.kind || "").toLowerCase().includes(q) || (th.peerRole || "").toLowerCase().includes(q));
          listEl.innerHTML = list.length ? list.map(th => {
            const last = th.msgs[th.msgs.length - 1];
            return `<button type="button" class="cm-th${th.id === activeId ? " on" : ""}" data-th="${esc(th.id)}">
              <span class="cm-ava ${th.type === "group" ? "grp" : ""}">${th.type === "group" ? icon("group-line") : esc((th.peerName || th.title).replace(/\*/g, "").slice(0, 1))}</span>
              <div class="cm-info">
                <div class="row between" style="gap:6px;">
                  <b class="ellipsis">${esc(th.title)}</b>
                  <span class="muted num" style="font-size:10.5px;flex:none;">${esc(th.lastTime || "")}</span>
                </div>
                <div class="sub">${tag(th.kind || (th.type === "group" ? "群聊" : "私聊"), th.type === "group" ? "brand" : "")} <span style="margin-left:4px;">${esc(last ? last.text : "")}</span></div>
              </div>
              ${th.unread ? `<span class="badge">${th.unread}</span>` : ""}
            </button>`;
          }).join("") : `<div class="muted" style="text-align:center;padding:36px 12px;font-size:12.5px;">未找到匹配的会话记录</div>`;
          return;
        }

        // 通讯录模式
        if (viewMode === "student") {
          const sdir = getStuDir();
          scopeEl.innerHTML = `<div class="cm-scope-bar stu">${icon("graduation-cap-line")}<span>学生视角（${esc(sdir.me.name)} · ${esc(sdir.clsName)}）：可见本班同学、班主任、相关任课老师及企业导师（不可建群）</span></div>`;
          catsEl.innerHTML = [
            ["teachers", `班主任与任课老师 (${1 + sdir.subjectTeachers.length})`],
            ["classmates", `本班同学 (${sdir.classmates.length})`],
            ["mentors", `企业导师 (${sdir.mentors.length})`]
          ].map(([k, l]) => `<button type="button" class="cm-cat${stuCat === k ? " on" : ""}" data-scat="${k}">${esc(l)}</button>`).join("");

          const matchC = c => !q || (c.name || "").toLowerCase().includes(q) || (c.role || "").toLowerCase().includes(q) || (c.dept || "").toLowerCase().includes(q) || (c.no || "").toLowerCase().includes(q) || (c.phone || "").toLowerCase().includes(q);
          if (q) {
            const ht = [sdir.headTeacher].filter(matchC);
            const ts = sdir.subjectTeachers.filter(matchC);
            const cs = sdir.classmates.filter(matchC);
            const ms = sdir.mentors.filter(matchC);
            listEl.innerHTML = (ht.length ? `<div class="cm-sec-t"><span>班主任</span></div>${ht.map(c => renderContactRow(c, "mgr")).join("")}` : "")
              + (ts.length ? `<div class="cm-sec-t"><span>相关任课老师</span><span>${ts.length} 人</span></div>${ts.map(c => renderContactRow(c)).join("")}` : "")
              + (cs.length ? `<div class="cm-sec-t"><span>本班同学 · ${esc(sdir.clsName)}</span><span>${cs.length} 人</span></div>${cs.map(c => renderContactRow(c)).join("")}` : "")
              + (ms.length ? `<div class="cm-sec-t"><span>实习企业导师</span></div>${ms.map(c => renderContactRow(c, "ent")).join("")}` : "")
              || `<div class="muted" style="text-align:center;padding:36px 12px;font-size:12.5px;">未在学生通讯录中找到匹配联系人</div>`;
          } else if (stuCat === "teachers") {
            listEl.innerHTML = `<div class="cm-sec-t"><span>班主任</span><span>1 人</span></div>${renderContactRow(sdir.headTeacher, "mgr")}
              <div class="cm-sec-t"><span>相关任课老师（${esc(sdir.clsName)}）</span><span>${sdir.subjectTeachers.length} 人</span></div>${sdir.subjectTeachers.map(c => renderContactRow(c)).join("")}`;
          } else if (stuCat === "classmates") {
            listEl.innerHTML = `<div class="cm-sec-t"><span>${esc(sdir.clsName)} 本班同学</span><span>共 ${sdir.classmates.length} 人</span></div>${sdir.classmates.map(c => renderContactRow(c)).join("")}`;
          } else {
            listEl.innerHTML = `<div class="cm-sec-t"><span>实习企业带教导师</span><span>${sdir.mentors.length} 人</span></div>${sdir.mentors.map(c => renderContactRow(c, "ent")).join("")}`;
          }
          return;
        }

        // 教师及以上视角
        const dir = getStaffDir();
        scopeEl.innerHTML = `<div class="cm-scope-bar">${icon("shield-user-line")}<span>${esc(perm.role)} · ${esc(dir.scopeLabel)}</span></div>`;
        catsEl.innerHTML = [
          ["classes", `授课/管理班级 (${dir.classes.length})`],
          ["teachers", `全校教师 (${dir.teachers.length})`],
          ["managers", `管理人员 (${dir.managers.length})`],
          ["mentors", `企业导师 (${dir.mentors.length})`]
        ].map(([k, l]) => `<button type="button" class="cm-cat${staffCat === k ? " on" : ""}" data-cat="${k}">${esc(l)}</button>`).join("");

        const matchC = c => !q || (c.name || "").toLowerCase().includes(q) || (c.role || "").toLowerCase().includes(q) || (c.dept || "").toLowerCase().includes(q) || (c.no || "").toLowerCase().includes(q) || (c.cls || "").toLowerCase().includes(q) || (c.phone || "").toLowerCase().includes(q);
        if (q) {
          const mgrs = dir.managers.filter(matchC);
          const tchs = dir.teachers.filter(matchC).slice(0, 20);
          const clss = dir.classes.filter(c => c.name.toLowerCase().includes(q) || (c.dept || "").toLowerCase().includes(q));
          const stus = [];
          dir.classes.forEach(c => c.students.forEach(s => { if (matchC(s) && stus.length < 25) stus.push(s); }));
          const mnts = dir.mentors.filter(matchC);
          listEl.innerHTML = (mgrs.length ? `<div class="cm-sec-t"><span>行政与科室管理人员</span><span>${mgrs.length} 人</span></div>${mgrs.map(c => renderContactRow(c, "mgr")).join("")}` : "")
            + (tchs.length ? `<div class="cm-sec-t"><span>全校教师</span><span>${tchs.length} 人</span></div>${tchs.map(c => renderContactRow(c)).join("")}` : "")
            + (clss.length ? `<div class="cm-sec-t"><span>相关班级</span><span>${clss.length} 个</span></div>${clss.slice(0, 8).map(c => `<div class="cm-cls-card" data-open-cls="${esc(c.name)}"><span class="cm-ava">${icon("team-line")}</span><div class="cm-info"><b>${esc(c.name)}</b><div class="sub">${esc(c.courseRole)} · 实有 ${c.size} 人</div></div>${icon("arrow-right-s-line")}</div>`).join("")}` : "")
            + (stus.length ? `<div class="cm-sec-t"><span>所涉班级学生</span><span>${stus.length} 人</span></div>${stus.map(c => renderContactRow(c)).join("")}` : "")
            + (mnts.length ? `<div class="cm-sec-t"><span>合作企业导师</span><span>${mnts.length} 人</span></div>${mnts.map(c => renderContactRow(c, "ent")).join("")}` : "")
            || `<div class="muted" style="text-align:center;padding:36px 12px;font-size:12.5px;">未在通讯录中找到匹配人员或班级</div>`;
          return;
        }

        if (staffCat === "classes") {
          if (activeClass) {
            const clsObj = dir.classes.find(c => c.name === activeClass) || dir.classes[0];
            listEl.innerHTML = `
              <div class="row between" style="padding:4px 2px 6px;border-bottom:1px solid var(--line-2);margin-bottom:4px;">
                <button type="button" class="btn sm ghost" data-back-cls>${icon("arrow-left-s-line")}返回班级列表</button>
                ${canCreate ? `<button type="button" class="btn sm primary" data-cls-grp="${esc(clsObj.name)}">${icon("group-line")}整班建群</button>` : ""}
              </div>
              <div class="cm-sec-t"><span>${esc(clsObj.name)} · 学生名单（${esc(clsObj.courseRole)}）</span><span>${clsObj.students.length} 人</span></div>
              ${clsObj.students.map(s => renderContactRow(s)).join("")}`;
          } else {
            listEl.innerHTML = `<div class="cm-sec-t"><span>所涉及授课 / 管理班级列表（点击查看学生）</span><span>${dir.classes.length} 个班</span></div>`
              + dir.classes.slice(0, 30).map(c => `
                <div class="cm-cls-card" data-open-cls="${esc(c.name)}">
                  <span class="cm-ava">${icon("team-line")}</span>
                  <div class="cm-info">
                    <b>${esc(c.name)} ${tag(c.grade || "在校", "")}</b>
                    <div class="sub">${esc(c.courseRole)} · 在籍 ${c.size} 人（已载入 ${c.students.length} 人）</div>
                  </div>
                  ${canCreate ? `<button type="button" class="cm-op chat" data-cls-grp="${esc(c.name)}" title="按本班快速建群">${icon("group-line")}建群</button>` : ""}
                  ${icon("arrow-right-s-line")}
                </div>`).join("");
          }
        } else if (staffCat === "teachers") {
          listEl.innerHTML = `<div class="cm-sec-t"><span>全校教师通讯录（可按姓名/专业部/职称搜索）</span><span>共 ${dir.teachers.length} 人</span></div>`
            + dir.teachers.map(t => renderContactRow(t)).join("");
        } else if (staffCat === "managers") {
          listEl.innerHTML = `<div class="cm-sec-t"><span>校领导与各科室 / 专业部管理人员</span><span>共 ${dir.managers.length} 人</span></div>`
            + dir.managers.map(m => renderContactRow(m, "mgr")).join("");
        } else {
          listEl.innerHTML = `<div class="cm-sec-t"><span>合作企业带教导师与校企负责人</span><span>共 ${dir.mentors.length} 人</span></div>`
            + dir.mentors.map(m => renderContactRow(m, "ent")).join("");
        }
      };

      const renderChat = () => {
        const cur = IM.threads.find(x => x.id === activeId) || IM.threads[0];
        if (!cur) return;
        const isGrp = cur.type === "group";
        const hdRight = isGrp
          ? `<div class="row" style="gap:6px;">
              ${tag(`${cur.kind || "群聊"} · ${cur.memberCount} 人`, "brand")}
              <button type="button" class="btn sm" data-grp-members>${icon("team-line")}群成员${viewMode !== "student" && canCreate ? " / 邀人" : ""}</button>
            </div>`
          : `<div class="row" style="gap:6px;">
              ${tag(cur.peerRole || "一对一私聊", "brand")}
              <button type="button" class="btn sm" data-chat-tel>${icon("phone-line")}${esc(cur.peerPhone || "手机联系")}</button>
            </div>`;
        el.querySelector("[data-chat]").innerHTML = `
          <div class="cm-chat-hd">
            <div class="row" style="gap:10px;min-width:0;">
              <span class="cm-ava ${isGrp ? "grp" : ""}">${isGrp ? icon("group-line") : esc((cur.peerName || cur.title).replace(/\*/g, "").slice(0, 1))}</span>
              <div style="min-width:0;">
                <b style="font-size:14.5px;display:block;" class="ellipsis">${esc(cur.title)}</b>
                <div class="muted" style="font-size:11.5px;">${isGrp ? `创建人：${esc(cur.creator || "教师")} · 与微信小程序实时同步` : `${esc(cur.peerDept || "")} · 校内私聊（支持一键手机外呼）`}</div>
              </div>
            </div>
            ${hdRight}
          </div>
          <div class="cm-chat-bd" data-chat-bd>
            ${cur.msgs.map(m => m.system
              ? `<div class="cm-bub sys">${esc(m.text)}</div>`
              : `<div class="cm-bub${m.mine ? " mine" : ""}">
                  <div class="muted" style="font-size:11px;margin-bottom:3px;"><b>${esc(m.who)}</b> · <span class="num">${esc(m.time)}</span></div>
                  <div>${esc(m.text)}</div>
                </div>`).join("")}
          </div>
          <div class="cm-chat-ft">
            <div class="cm-quick">
              <button type="button" data-qmsg="请同学们于今晚 20:00 前提交第 14 周实习周记。">提醒交周记</button>
              <button type="button" data-qmsg="请确认明早 08:00 准时到达实训室集合。">实训集合通知</button>
              <button type="button" data-qmsg="收到，如有紧急情况请直接通过上方手机联系方式致电确认。">电话确认提醒</button>
            </div>
            <div class="row" style="gap:8px;">
              <input class="input" data-im-in placeholder="输入消息发送至「${esc(cur.title)}」（实时同步小程序）…" style="flex:1;">
              <button type="button" class="btn primary" data-im-send>${icon("send-plane-line")}发送</button>
            </div>
          </div>`;
        const bd = el.querySelector("[data-chat-bd]");
        if (bd) bd.scrollTop = bd.scrollHeight;
      };

      const renderAll = () => { renderLeft(); renderChat(); };
      renderAll();

      // 监听跨端消息与新建群组实时刷新
      bindStore(el, ["im:msg", "im:group"], () => {
        if (mainTab === "comm") renderAll();
      });

      // 顶部主标签切换
      UI.on(el, "click", "[data-mt]", (e, b) => {
        mainTab = b.dataset.mt;
        el.querySelectorAll("[data-mt]").forEach(x => x.classList.toggle("on", x.dataset.mt === mainTab));
        el.querySelector("[data-pane-comm]").style.display = mainTab === "comm" ? "" : "none";
        el.querySelector("[data-pane-notice]").style.display = mainTab === "notice" ? "" : "none";
      });
      // 视角预览切换（教师/管理 vs 学生端通讯录）
      UI.on(el, "click", "[data-vm]", (e, b) => {
        viewMode = b.dataset.vm;
        activeClass = "";
        searchQ = "";
        const qi = el.querySelector("[data-cm-q]"); if (qi) qi.value = "";
        renderAll();
      });
      // 左侧 通讯录 / 消息会话 切换
      UI.on(el, "click", "[data-lt]", (e, b) => {
        leftTab = b.dataset.lt;
        renderLeft();
      });
      // 分类筛选
      UI.on(el, "click", "[data-cat]", (e, b) => {
        staffCat = b.dataset.cat;
        activeClass = "";
        renderLeft();
      });
      UI.on(el, "click", "[data-scat]", (e, b) => {
        stuCat = b.dataset.scat;
        renderLeft();
      });
      // 搜索输入
      UI.on(el, "input", "[data-cm-q]", (e, inp) => {
        searchQ = inp.value;
        renderLeft();
      });
      // 班级钻取查看学生名单
      UI.on(el, "click", "[data-open-cls]", (e, cardEl) => {
        if (e.target.closest("[data-cls-grp]")) return;
        activeClass = cardEl.dataset.openCls;
        renderLeft();
      });
      UI.on(el, "click", "[data-back-cls]", () => {
        activeClass = "";
        renderLeft();
      });
      // 整班快捷建群
      UI.on(el, "click", "[data-cls-grp]", (e, b) => {
        e.stopPropagation();
        openCreateGroupDrawer(b.dataset.clsGrp);
      });
      // 通讯录发起内聊
      UI.on(el, "click", "[data-dm]", (e, b) => {
        const c = contactIndex.get(b.dataset.dm);
        if (!c) return;
        const th = IM.openOrCreateDm(c, viewMode === "student" ? PERSONS.student.name : actorName);
        activeId = th.id;
        renderAll();
        toast(`已开启与 ${c.name} 的校内私聊`, "ok");
      });
      // 通讯录手机联系
      UI.on(el, "click", "[data-tel]", (e, b) => {
        openPhoneModal(contactIndex.get(b.dataset.tel));
      });
      // 聊天窗口顶部手机联系
      UI.on(el, "click", "[data-chat-tel]", () => {
        const cur = IM.threads.find(x => x.id === activeId);
        if (!cur) return;
        openPhoneModal({ id: cur.peerId, name: cur.peerName || cur.title, role: cur.peerRole, dept: cur.peerDept, phone: cur.peerPhone });
      });
      // 群成员管理
      UI.on(el, "click", "[data-grp-members]", () => {
        const cur = IM.threads.find(x => x.id === activeId);
        openGroupMembersDrawer(cur);
      });
      // 切换会话
      UI.on(el, "click", "[data-th]", (e, b) => {
        activeId = b.dataset.th;
        const th = IM.threads.find(x => x.id === activeId);
        if (th) th.unread = 0;
        renderAll();
      });
      // 快捷话术
      UI.on(el, "click", "[data-qmsg]", (e, b) => {
        const inp = el.querySelector("[data-im-in]");
        if (inp) { inp.value = b.dataset.qmsg; inp.focus(); }
      });
      // 发送消息
      const sendMsg = () => {
        const inp = el.querySelector("[data-im-in]");
        const txt = inp && inp.value.trim();
        if (!txt) return;
        const sender = viewMode === "student" ? `学生 · ${PERSONS.student.name}` : `${perm.role.split("·")[0].trim()} · ${actorName}`;
        IM.sendMessage(activeId, { who: sender, text: txt, mine: true, fromRole: "pc" });
        toast("消息已送达并同步至微信小程序", "ok");
        renderAll();
      };
      UI.on(el, "click", "[data-im-send]", sendMsg);
      UI.on(el, "keydown", "[data-im-in]", e => { if (e.key === "Enter") sendMsg(); });
      // 创建群组按钮
      UI.on(el, "click", "[data-new-group]", () => openCreateGroupDrawer(""));
      // 发布实习通知
      UI.on(el, "click", "[data-pub-n]", () => {
        const f = [
          { key: "title", label: "通知标题", required: true, full: true },
          { key: "scope", label: "发送对象", type: "select", multiple: true, joinSep: "、", required: true, full: true, placeholder: "搜索并多选群组、专业部、班级或指导教师", options: ["全体在岗实习生（1,842 人）", "全体指导教师", ...IM.threads.filter(t => t.type === "group").map(t => `群组：${t.title}`), ...DATA.DEPTS.map(d => d.name), ...DATA.CLASSES.slice(0, 12).map(c => c.name), ...DATA.TEACHERS.slice(0, 20).map(t => `${t.name}（${t.org}）`)] },
          { key: "body", label: "通知内容", type: "textarea", required: true, full: true }
        ];
        drawer({ title: "发布实习通知公告", width: 580, body: form(f), footer: [{ text: "取消" }, { text: "立即推送", type: "primary", onClick: d => {
          const v = readForm(d.body, f); if (!v) return false;
          INTERN_NOTICES.unshift({ id: "TZ" + pad(INTERN_NOTICES.length + 1), title: v.title, scope: v.scope, time: nowStr(), readRate: 12.5, by: actorName });
          STORE.log(actorName, "发布实习通知公告", v.title);
          const tabNotice = el.querySelector("[data-mt='notice']");
          if (tabNotice) tabNotice.innerHTML = `${icon("megaphone-line")} 实习通知公告 <span class="badge">${INTERN_NOTICES.length}</span>`;
          toast("实习通知已推送至学生及教师移动端", "ok");
          nt.reload();
        } }] });
      });
    }
  });

  // =========================================================
  // 11. 实习在线测评（对照需求书第 2 项：在线测评）
  // =========================================================
  const INTERN_EXAMS = [
    { id: "CP01", name: "2027 届顶岗实习岗前安全与劳动法测评", type: "岗前必修", questions: 25, passLine: 80, total: SCHOOL.internsOnDuty, done: 1814, passed: 1796, avg: 91.4, deadline: "2026-09-15", status: "已达标" },
    { id: "CP02", name: "第 14 周职业素养与岗位规范中期在线测评", type: "中期测评", questions: 20, passLine: 75, total: SCHOOL.internsOnDuty, done: 1628, passed: 1584, avg: 88.6, deadline: "2026-12-12", status: "进行中" },
    { id: "CP03", name: "消防与特种设备车间防护专项测评", type: "专项测评", questions: 15, passLine: 85, total: 960, done: 912, passed: 894, avg: 92.8, deadline: "2026-12-10", status: "进行中" }
  ];

  PC.page("intern/exam", {
    render(el) {
      el.innerHTML = `${PC.header({ title: "实习在线测评", desc: "对接需求书第 2 项：组织岗前安全、劳动法规及中期岗位素养在线测评，学生在移动端作答自动判卷并统计合格率", actions: `<button class="btn primary" data-new-ex>${icon("add-line")}发起在线测评</button>` })}
        ${entBanner()}
        <div data-kpi></div>
        <div class="card" data-tbl></div>`;
      const renderKpi = () => {
        const cur = INTERN_EXAMS[1];
        el.querySelector("[data-kpi]").innerHTML = kpis([
          { label: "本学期测评批次", value: INTERN_EXAMS.length, unit: "期", icon: "survey-line", foot: `进行中 ${INTERN_EXAMS.filter(x => x.status === "进行中").length} 期` },
          { label: "岗前安全合格率", value: DATA.pct(INTERN_EXAMS[0].passed, INTERN_EXAMS[0].total), unit: "%", icon: "shield-check-line", foot: `${fmt(INTERN_EXAMS[0].passed)} / ${fmt(INTERN_EXAMS[0].total)} 人` },
          { label: "中期测评完成率", value: DATA.pct(cur.done, cur.total), unit: "%", icon: "checkbox-circle-line", foot: `未完成 ${fmt(cur.total - cur.done)} 人` },
          { label: "全校平均测评得分", value: cur.avg, unit: "分", icon: "award-line", foot: `及格线 ${cur.passLine} 分` }
        ], 4);
      };
      renderKpi();
      const t = table(el.querySelector("[data-tbl]"), {
        rowKey: "id", pageSize: 10, data: INTERN_EXAMS, pager: false,
        columns: [
          { title: "编号", width: 74, render: r => `<span class="num">${r.id}</span>` },
          { title: "测评名称", render: r => `<b>${esc(r.name)}</b>` },
          { title: "类型", render: r => tag(r.type, r.type === "岗前必修" ? "brand" : "accent") },
          { title: "题量 / 合格线", render: r => `<span class="num">${r.questions} 题 / ${r.passLine} 分</span>` },
          { title: "完成进度", width: 150, render: r => UI.progress(+DATA.pct(r.done, r.total), r.done / r.total > 0.95 ? "ok" : "") },
          { title: "合格率", align: "right", render: r => `<span class="num" style="color:var(--ok);font-weight:600;">${DATA.pct(r.passed, r.done || 1)}%</span>` },
          { title: "均分", align: "right", render: r => `<span class="num">${r.avg}</span>` },
          { title: "截止日期", render: r => `<span class="num muted">${r.deadline}</span>` },
          { title: "状态", render: r => tag(r.status, r.status === "已达标" ? "ok" : "brand") },
          { title: "操作", cls: "c-ops", render: r => ops([r.status === "进行中" ? { op: "remind", text: "催测未完" } : null, { op: "view", text: "详情" }]) }
        ],
        onOp: (op, r) => {
          if (op === "remind") {
            const left = r.total - r.done;
            STORE.log(ME, "催促完成实习在线测评", `${r.name} · ${left} 人`);
            toast(`已向未完成测评的 ${left} 名实习生推送移动端提醒`, "ok");
          } else {
            drawer({
              title: `在线测评详情 · ${esc(r.name)}`, width: 640,
              body: `${desc([["测评类型", esc(r.type)], ["题量与及格线", `${r.questions} 题 · ${r.passLine} 分合格`], ["应测 / 实测", `${fmt(r.total)} / ${fmt(r.done)} 人`], ["合格人数", `${fmt(r.passed)} 人（${DATA.pct(r.passed, r.done || 1)}%）`], ["平均分", `${r.avg} 分`], ["截止时间", r.deadline]])}
                <div class="card mt12"><div class="card-hd"><h3>代表性测评题型预览</h3></div><div class="card-bd"><ol style="margin:0;padding-left:18px;font-size:13px;line-height:1.8;color:var(--fg-2);"><li>中职学生顶岗实习每日工作时间不得超过多少小时？是否允许安排夜班？</li><li>发现实训或车间防护用具缺失时，正确的上报与处置流程是什么？</li><li>三方协议约定的实习报酬发放周期及个人权益申诉途径有哪些？</li></ol></div></div>`,
              footer: [{ text: "关闭" }]
            });
          }
        }
      });
      UI.on(el, "click", "[data-new-ex]", () => {
        const f = [
          { key: "name", label: "测评名称", required: true, full: true, placeholder: "例：2026 年 12 月实习岗位技能阶段测评" },
          { key: "type", label: "测评类型", type: "select", options: ["岗前必修", "中期测评", "专项测评"] },
          { key: "questions", label: "题目数量", type: "number", required: true, value: 20 },
          { key: "passLine", label: "及格分数", type: "number", required: true, value: 80 },
          { key: "deadline", label: "截止日期", type: "date", required: true, value: "2026-12-20" }
        ];
        drawer({ title: "发起实习在线测评", width: 580, body: form(f), footer: [{ text: "取消" }, { text: "发布至移动端", type: "primary", onClick: d => {
          const v = readForm(d.body, f); if (!v) return false;
          INTERN_EXAMS.unshift({ id: "CP" + pad(INTERN_EXAMS.length + 1), name: v.name, type: v.type, questions: +v.questions, passLine: +v.passLine, total: SCHOOL.internsOnDuty, done: 0, passed: 0, avg: 0, deadline: v.deadline, status: "进行中" });
          STORE.log(ME, "发起实习在线测评", v.name);
          toast("在线测评已发布至学生移动端", "ok"); t.reload(); renderKpi();
        } }] });
      });
      bindStore(el, ["intern:exam"], () => {
        const cur = INTERN_EXAMS[1];
        if (cur) { cur.done = Math.min(cur.total, cur.done + 1); cur.passed = Math.min(cur.done, cur.passed + 1); }
        t.reload(); renderKpi();
      });
    }
  });

  // 供其它模块读取
  window.INTERN = { COMPANIES, INTERNS, BATCHES, ANOMALIES, evalCfg, composite, openRisk, openIntern };
})();
