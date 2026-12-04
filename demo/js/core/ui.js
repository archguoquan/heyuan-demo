/* =========================================================
   UI 组件库（零依赖）：图标 / 提示 / 抽屉 / 弹窗 / 表格 / 表单 / 图表
   约定：所有组件返回 HTML 字符串或挂载到传入容器；事件用 UI.on 委托。
   ========================================================= */
(function () {
  "use strict";
  const $ = (sel, root = document) => root.querySelector(sel);
  const $$ = (sel, root = document) => Array.from(root.querySelectorAll(sel));
  const esc = s => String(s == null ? "" : s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

  // ---------- 图标 ----------
  function icon(name, cls = "") {
    const p = (window.ICON_PATHS || {})[name];
    if (!p) { console.warn("[icon] missing:", name); return `<svg class="ico ${cls}" viewBox="0 0 24 24"></svg>`; }
    return `<svg class="ico ${cls}" viewBox="0 0 24 24" aria-hidden="true">${p}</svg>`;
  }

  // 校徽占位（拿到真实校徽后替换此函数输出）
  function emblem(size = 26, light = true) {
    const c1 = light ? "#FFFFFF" : "#1B4B8A", c2 = light ? "rgba(255,255,255,.55)" : "#4A73AA";
    return `<svg class="school-emblem" width="${size}" height="${size}" viewBox="0 0 40 40" aria-label="校徽占位">
      <circle cx="20" cy="20" r="18.5" fill="none" stroke="${c1}" stroke-width="1.6"/>
      <circle cx="20" cy="20" r="14.5" fill="none" stroke="${c2}" stroke-width="1"/>
      <path d="M20 9.5l9 4.6-9 4.6-9-4.6z" fill="${c1}"/>
      <path d="M14 16.8v4.6c0 1.9 2.7 3.4 6 3.4s6-1.5 6-3.4v-4.6l-6 3.1z" fill="${c1}" opacity=".85"/>
      <path d="M13 27.5h14M15.5 30.5h9" stroke="${c1}" stroke-width="1.6" stroke-linecap="round"/>
    </svg>`;
  }

  // ---------- 事件委托 ----------
  function on(root, event, selector, handler) {
    root.addEventListener(event, e => {
      const t = e.target.closest(selector);
      if (t && root.contains(t)) handler(e, t);
    });
  }

  // ---------- Toast ----------
  function toast(msg, type = "ok", ms = 2400) {
    let wrap = $(".toast-wrap");
    if (!wrap) { wrap = document.createElement("div"); wrap.className = "toast-wrap"; document.body.appendChild(wrap); }
    const ic = { ok: "checkbox-circle-fill", warn: "error-warning-fill", danger: "close-circle-fill", info: "information-fill" }[type] || "information-fill";
    const el = document.createElement("div");
    el.className = `toast ${type}`;
    el.innerHTML = `${icon(ic)}<span>${esc(msg)}</span>`;
    wrap.appendChild(el);
    setTimeout(() => { el.style.opacity = "0"; el.style.transition = "opacity .3s"; setTimeout(() => el.remove(), 300); }, ms);
  }

  // ---------- 按钮组 ----------
  function renderFooter(btns) {
    return (btns || []).map((b, i) => `<button class="btn ${b.type || ""}" data-fi="${i}">${b.icon ? icon(b.icon) : ""}${esc(b.text)}</button>`).join("");
  }
  function bindFooter(el, btns, ctx) {
    (btns || []).forEach((b, i) => {
      const btn = el.querySelector(`[data-fi="${i}"]`);
      if (btn) btn.addEventListener("click", () => { const r = b.onClick ? b.onClick(ctx) : undefined; if (r !== false && b.close !== false) ctx.close(); });
    });
  }

  // ---------- 抽屉 ----------
  function drawer(opts) {
    const mask = document.createElement("div"); mask.className = "mask";
    const el = document.createElement("div");
    el.className = `drawer ${opts.width ? "w" + opts.width : ""}`;
    el.innerHTML = `<div class="drawer-hd"><h3>${opts.title || ""}</h3><div class="row">${opts.extra || ""}<button class="icon-btn" data-x>${icon("close-line")}</button></div></div>
      <div class="drawer-bd"></div>${opts.footer ? `<div class="drawer-ft">${renderFooter(opts.footer)}</div>` : ""}`;
    document.body.append(mask, el);
    const body = el.querySelector(".drawer-bd");
    const ctx = {
      el, body,
      close() { el.classList.remove("show"); mask.classList.remove("show"); setTimeout(() => { el.remove(); mask.remove(); }, 250); opts.onClose && opts.onClose(); },
      setTitle(t) { el.querySelector(".drawer-hd h3").innerHTML = t; }
    };
    if (typeof opts.body === "function") opts.body(body, ctx); else body.innerHTML = opts.body || "";
    bindFooter(el, opts.footer, ctx);
    mask.addEventListener("click", ctx.close);
    el.querySelector("[data-x]").addEventListener("click", ctx.close);
    requestAnimationFrame(() => { mask.classList.add("show"); el.classList.add("show"); });
    return ctx;
  }

  // ---------- 弹窗 ----------
  function modal(opts) {
    const mask = document.createElement("div"); mask.className = "mask m2";
    const el = document.createElement("div");
    el.className = `modal ${opts.width ? "w" + opts.width : ""}`;
    el.innerHTML = `<div class="modal-hd"><h3>${opts.title || ""}</h3><button class="icon-btn" data-x>${icon("close-line")}</button></div>
      <div class="modal-bd"></div>${opts.footer !== null ? `<div class="modal-ft">${renderFooter(opts.footer || [{ text: "关闭" }])}</div>` : ""}`;
    document.body.append(mask, el);
    const body = el.querySelector(".modal-bd");
    let closed = false;
    const ctx = {
      el, body,
      close() {
        if (closed) return;
        closed = true;
        el.classList.remove("show"); mask.classList.remove("show");
        setTimeout(() => { el.remove(); mask.remove(); }, 200);
        opts.onClose && opts.onClose();
      }
    };
    if (typeof opts.body === "function") opts.body(body, ctx); else body.innerHTML = opts.body || "";
    bindFooter(el, opts.footer || [{ text: "关闭" }], ctx);
    mask.addEventListener("click", ctx.close);
    el.querySelector("[data-x]").addEventListener("click", ctx.close);
    requestAnimationFrame(() => { mask.classList.add("show"); el.classList.add("show"); });
    return ctx;
  }
  function confirm(msg, onOk, opts = {}) {
    return modal({
      title: opts.title || "操作确认",
      body: `<div class="row" style="align-items:flex-start;gap:10px;"><span style="color:var(--accent);font-size:20px;">${icon("error-warning-line")}</span><div>${msg}</div></div>`,
      footer: [{ text: "取消" }, { text: opts.okText || "确定", type: opts.danger ? "danger" : "primary", onClick: onOk }]
    });
  }

  // ---------- 小部件 ----------
  const tag = (text, type = "") => `<span class="tag ${type}">${esc(text)}</span>`;
  const ext = (text = "扩展模块") => `<span class="tag ext">${esc(text)}</span>`;
  const dot = (type = "") => `<i class="dot ${type}"></i>`;
  function kpis(list, cols) {
    return `<div class="grid g${cols || list.length}">${list.map(k => `
      <div class="kpi ${k.tone || ""}">
        ${k.icon ? `<div class="kpi-ico">${icon(k.icon)}</div>` : ""}
        <div class="grow"><div class="kpi-label">${esc(k.label)}</div>
        <div class="kpi-val">${k.value}${k.unit ? `<small>${esc(k.unit)}</small>` : ""}</div>
        ${k.foot ? `<div class="kpi-foot">${k.foot}</div>` : ""}</div>
      </div>`).join("")}</div>`;
  }
  function steps(list) {
    return `<div class="steps">${list.map((s, i) => `<div class="st ${s.state || ""}">
      <div class="sn">${s.state === "done" ? icon("check-line") : s.state === "err" ? icon("close-line") : i + 1}</div>
      <div class="sl">${esc(s.label)}</div>${s.meta ? `<div class="sm">${s.meta}</div>` : ""}</div>`).join("")}</div>`;
  }
  function timeline(list) {
    return `<div class="timeline">${list.map(t => `<div class="tl ${t.tone || ""}"><div class="tt">${esc(t.time)}</div><div class="tc">${t.text}</div></div>`).join("")}</div>`;
  }
  function desc(pairs, cols = 2) {
    return `<div class="desc ${cols === 3 ? "c3" : ""}">${pairs.map(p => `<div class="di ${p[2] ? "full" : ""}"><div class="dk">${esc(p[0])}</div><div class="dv">${p[1] == null || p[1] === "" ? "—" : p[1]}</div></div>`).join("")}</div>`;
  }
  function progress(v, tone = "") { return `<div class="row" style="gap:8px;"><div class="progress ${tone} grow"><i style="width:${Math.min(100, v)}%"></i></div><span class="num muted" style="width:42px;text-align:right;">${v}%</span></div>`; }
  function card(title, body, extra = "", flush = false) {
    return `<div class="card">${title ? `<div class="card-hd"><h3>${title}</h3><div class="row">${extra}</div></div>` : ""}<div class="card-bd ${flush ? "flush" : ""}">${body}</div></div>`;
  }
  function empty(text = "暂无数据", ic = "inbox-line") { return `<div class="empty">${icon(ic)}${esc(text)}</div>`; }

  // ---------- 页签 ----------
  function tabs(container, items, active) {
    let cur = active || items[0].key;
    container.innerHTML = `<div class="tabs">${items.map(t => `<button class="tab ${t.key === cur ? "on" : ""}" data-k="${t.key}">${esc(t.label)}${t.badge ? `<span class="badge">${t.badge}</span>` : ""}</button>`).join("")}</div><div class="tabs-bd"></div>`;
    const bd = container.querySelector(".tabs-bd");
    const show = k => { cur = k; $$(".tab", container).forEach(b => b.classList.toggle("on", b.dataset.k === k)); const it = items.find(i => i.key === k); bd.innerHTML = ""; it.render(bd); };
    on(container.querySelector(".tabs"), "click", ".tab", (e, b) => show(b.dataset.k));
    show(cur);
    return { show };
  }

  // ---------- 表格（筛选 + 分页 + 勾选 + 批量 + 行点击） ----------
  function table(container, o) {
    const st = { page: 1, size: o.pageSize || 10, filters: {}, selected: new Set(), data: o.data || [] };
    const rowKey = o.rowKey || "id";
    const filters = o.filters || [];
    container.innerHTML = `
      ${filters.length ? `<div class="filters">${filters.map(f => `<div class="ff">${f.label ? `<span>${esc(f.label)}</span>` : ""}${
        f.type === "select"
          ? `<select class="select" data-f="${f.key}" style="${f.width ? `width:${f.width}px` : ""}"><option value="">${esc(f.placeholder || "全部")}</option>${(f.options || []).map(op => { const v = typeof op === "object" ? op.value : op; const l = typeof op === "object" ? op.label : op; return `<option value="${esc(v)}">${esc(l)}</option>`; }).join("")}</select>`
          : `<span class="input-search">${icon("search-line")}<input class="input" data-f="${f.key}" placeholder="${esc(f.placeholder || "")}" style="${f.width ? `width:${f.width}px` : ""}"></span>`
      }</div>`).join("")}<div class="ff-actions"><button class="btn" data-reset>${icon("refresh-line")}重置</button></div></div>` : ""}
      ${o.toolbar !== undefined ? `<div class="tbl-toolbar"><div class="row">${o.toolbarLeft || ""}</div><div class="row">${o.toolbar || ""}</div></div>` : ""}
      <div class="tbl-batchbar hide"></div>
      <div class="tbl-wrap" style="${o.maxHeight ? `max-height:${o.maxHeight}px` : ""}"><table class="tbl"><thead></thead><tbody></tbody></table></div>
      ${o.pager === false ? "" : `<div class="pager"></div>`}`;
    const thead = $("thead", container), tbody = $("tbody", container), pager = $(".pager", container), batchbar = $(".tbl-batchbar", container);

    function filtered() {
      let rows = typeof o.dataFn === "function" ? o.dataFn() : st.data;
      for (const f of filters) {
        const v = st.filters[f.key];
        if (!v) continue;
        rows = rows.filter(r => f.match ? f.match(r, v) : String(r[f.key] ?? "").includes(v));
      }
      return rows;
    }
    function render() {
      const rows = filtered();
      const total = rows.length;
      const pages = Math.max(1, Math.ceil(total / st.size));
      if (st.page > pages) st.page = pages;
      const pageRows = o.pager === false ? rows : rows.slice((st.page - 1) * st.size, st.page * st.size);
      const allSel = pageRows.length && pageRows.every(r => st.selected.has(r[rowKey]));
      thead.innerHTML = `<tr>${o.selectable ? `<th class="c-chk"><label class="chk"><input type="checkbox" data-all ${allSel ? "checked" : ""}></label></th>` : ""}${o.columns.map(c => `<th style="${c.width ? `width:${c.width}px;` : ""}${c.align ? `text-align:${c.align};` : ""}">${esc(c.title)}</th>`).join("")}</tr>`;
      tbody.innerHTML = pageRows.length ? pageRows.map((r, i) => `<tr data-i="${i}" class="${o.onRowClick ? "clickable" : ""} ${st.selected.has(r[rowKey]) ? "selected" : ""}">${o.selectable ? `<td class="c-chk"><label class="chk"><input type="checkbox" data-sel ${st.selected.has(r[rowKey]) ? "checked" : ""}></label></td>` : ""}${o.columns.map(c => `<td class="${c.cls || ""}" style="${c.align ? `text-align:${c.align};` : ""}">${c.render ? c.render(r) : esc(r[c.key])}</td>`).join("")}</tr>`).join("")
        : `<tr><td colspan="${o.columns.length + (o.selectable ? 1 : 0)}"><div class="tbl-empty">${icon("inbox-line")} 暂无匹配数据</div></td></tr>`;
      tbody._rows = pageRows;
      if (pager) {
        const btns = [];
        const win = 5; let s = Math.max(1, st.page - 2); let e = Math.min(pages, s + win - 1); s = Math.max(1, e - win + 1);
        for (let p = s; p <= e; p++) btns.push(`<button data-p="${p}" class="${p === st.page ? "on" : ""}">${p}</button>`);
        pager.innerHTML = `<span>共 <b class="num">${(o.totalOverride ? o.totalOverride(total) : total).toLocaleString()}</b> 条</span>
          <select class="select" data-size style="height:28px;width:92px;">${[10, 20, 50].map(n => `<option value="${n}" ${n === st.size ? "selected" : ""}>${n} 条/页</option>`).join("")}</select>
          <button data-p="${st.page - 1}" ${st.page <= 1 ? "disabled" : ""}>${icon("arrow-left-s-line")}</button>${btns.join("")}<button data-p="${st.page + 1}" ${st.page >= pages ? "disabled" : ""}>${icon("arrow-right-s-line")}</button>`;
      }
      renderBatch();
    }
    function renderBatch() {
      if (!o.selectable) return;
      const n = st.selected.size;
      batchbar.classList.toggle("hide", n === 0);
      if (n) {
        batchbar.innerHTML = `${icon("checkbox-multiple-line")} 已选 <b class="num">${n}</b> 项 ${(o.batchActions || []).map((b, i) => `<button class="btn sm ${b.type || ""}" data-b="${i}">${b.icon ? icon(b.icon) : ""}${esc(b.text)}</button>`).join("")}<button class="btn text" data-clear>取消选择</button>`;
      }
    }
    function selectedRows() { const all = typeof o.dataFn === "function" ? o.dataFn() : st.data; return all.filter(r => st.selected.has(r[rowKey])); }

    // 事件
    on(container, "input", "[data-f]", (e, el) => { st.filters[el.dataset.f] = el.value.trim(); st.page = 1; render(); });
    on(container, "change", "select[data-f]", (e, el) => { st.filters[el.dataset.f] = el.value; st.page = 1; render(); });
    on(container, "click", "[data-reset]", () => { st.filters = {}; $$("[data-f]", container).forEach(i => (i.value = "")); st.page = 1; render(); });
    if (pager) {
      on(pager, "click", "button[data-p]", (e, b) => { if (b.disabled) return; st.page = +b.dataset.p; render(); });
      on(pager, "change", "[data-size]", (e, s) => { st.size = +s.value; st.page = 1; render(); });
    }
    on(tbody, "click", "tr[data-i]", (e, tr) => {
      const r = tbody._rows[+tr.dataset.i];
      if (e.target.closest("[data-sel]")) { e.target.checked ? st.selected.add(r[rowKey]) : st.selected.delete(r[rowKey]); tr.classList.toggle("selected", e.target.checked); renderBatch(); const all = $("[data-all]", thead); if (all) all.checked = tbody._rows.every(x => st.selected.has(x[rowKey])); return; }
      if (e.target.closest("button, a, label, input, select")) return;
      o.onRowClick && o.onRowClick(r);
    });
    on(tbody, "click", "[data-op]", (e, b) => {
      const tr = b.closest("tr[data-i]"); const r = tbody._rows[+tr.dataset.i];
      o.onOp && o.onOp(b.dataset.op, r, b);
    });
    on(thead, "change", "[data-all]", (e, c) => { tbody._rows.forEach(r => c.checked ? st.selected.add(r[rowKey]) : st.selected.delete(r[rowKey])); render(); });
    on(batchbar, "click", "[data-b]", (e, b) => { const act = o.batchActions[+b.dataset.b]; act.onClick(selectedRows(), api); });
    on(batchbar, "click", "[data-clear]", () => { st.selected.clear(); render(); });

    const api = {
      reload: render,
      setData(d) { st.data = d; render(); },
      getSelected: selectedRows,
      clearSelection() { st.selected.clear(); render(); },
      setFilter(k, v) { st.filters[k] = v; const el = $(`[data-f="${k}"]`, container); if (el) el.value = v; st.page = 1; render(); },
      el: container
    };
    render();
    return api;
  }
  // 行内操作按钮
  const ops = list => list.filter(Boolean).map(x => `<button class="btn text ${x.danger ? "danger" : ""}" data-op="${x.op}">${esc(x.text)}</button>`).join("");

  // ---------- 表单 ----------
  // fields: [{key,label,type:'input'|'select'|'textarea'|'date'|'number'|'upload'|'radio'|'readonly',options,required,full,placeholder,hint,value}]
  function form(fields, values = {}) {
    return `<div class="form">${fields.map(f => {
      const v = values[f.key] ?? f.value ?? "";
      let ctl;
      switch (f.type) {
        case "select": ctl = `<select class="select" name="${f.key}">${f.placeholder ? `<option value="">${esc(f.placeholder)}</option>` : ""}${(f.options || []).map(op => { const ov = typeof op === "object" ? op.value : op; const ol = typeof op === "object" ? op.label : op; return `<option value="${esc(ov)}" ${String(ov) === String(v) ? "selected" : ""}>${esc(ol)}</option>`; }).join("")}</select>`; break;
        case "textarea": ctl = `<textarea class="textarea" name="${f.key}" placeholder="${esc(f.placeholder || "")}">${esc(v)}</textarea>`; break;
        case "radio": ctl = `<div class="row gap16" style="height:32px;">${f.options.map(op => `<label class="chk"><input type="radio" name="${f.key}" value="${esc(op)}" ${op === v ? "checked" : ""}>${esc(op)}</label>`).join("")}</div>`; break;
        case "upload": ctl = `<div class="upload-box" data-upload="${f.key}">${icon("upload-2-line")} 点击上传${f.placeholder ? `（${esc(f.placeholder)}）` : ""}</div>`; break;
        case "readonly": ctl = `<div style="height:32px;display:flex;align-items:center;">${v}</div>`; break;
        default: ctl = `<input class="input" type="${f.type === "date" ? "date" : f.type === "number" ? "number" : f.type === "datetime" ? "datetime-local" : "text"}" name="${f.key}" value="${esc(v)}" placeholder="${esc(f.placeholder || "")}">`;
      }
      return `<div class="fi ${f.full ? "full" : ""}" data-k="${f.key}"><label>${f.required ? '<span class="req">*</span>' : ""}${esc(f.label)}</label>${ctl}${f.hint ? `<div class="hint">${f.hint}</div>` : ""}</div>`;
    }).join("")}</div>`;
  }
  function readForm(root, fields) {
    const vals = {}; let ok = true;
    for (const f of fields) {
      const fi = root.querySelector(`.fi[data-k="${f.key}"]`);
      if (!fi) continue;
      fi.classList.remove("err"); const old = fi.querySelector(".errmsg"); if (old) old.remove();
      let v;
      if (f.type === "radio") { const c = fi.querySelector("input:checked"); v = c ? c.value : ""; }
      else if (f.type === "upload") v = fi.querySelector(".upload-box").dataset.done || "";
      else if (f.type === "readonly") v = f.value;
      else { const c = fi.querySelector("[name]"); v = c ? c.value.trim() : ""; }
      vals[f.key] = v;
      if (f.required && !v && f.type !== "upload") { ok = false; fi.classList.add("err"); fi.insertAdjacentHTML("beforeend", `<div class="errmsg">请填写${esc(f.label)}</div>`); }
    }
    return ok ? vals : null;
  }
  // 上传占位交互
  document.addEventListener("click", e => {
    const u = e.target.closest(".upload-box");
    if (!u) return;
    u.dataset.done = "1";
    u.innerHTML = `${icon("image-line")} 现场照片_${Date.now() % 10000}.jpg <span class="tag ok" style="margin-left:6px;">已上传</span>`;
  });

  // ---------- 图表（SVG） ----------
  const PALETTE = ["#1B4B8A", "#4A73AA", "#8BA7CC", "#E8710A", "#2F8F5B", "#B9CBE3", "#C98A06", "#C23B30"];
  const chart = {
    palette: PALETTE,
    // 竖柱：labels, series:[{name,data,color}], stacked
    bar({ labels, series, height = 200, stacked = false, dark = false, unit = "" }) {
      const W = 600, H = height, P = { l: 36, r: 10, t: 12, b: 26 };
      const iw = W - P.l - P.r, ih = H - P.t - P.b;
      const max = Math.max(1, ...labels.map((_, i) => stacked ? series.reduce((s, se) => s + se.data[i], 0) : Math.max(...series.map(se => se.data[i]))));
      const nice = niceMax(max);
      const bw = iw / labels.length;
      const inner = stacked ? Math.min(28, bw * 0.5) : Math.min(16, bw * 0.7 / series.length);
      const gridC = dark ? "rgba(255,255,255,.08)" : "#EEF1F5";
      let g = "";
      for (let k = 0; k <= 4; k++) { const y = P.t + ih - ih * k / 4; g += `<line x1="${P.l}" x2="${W - P.r}" y1="${y}" y2="${y}" stroke="${gridC}"/><text x="${P.l - 6}" y="${y + 4}" text-anchor="end" ${dark ? 'style="fill:#8FA6C4"' : ""}>${fmtShort(nice * k / 4)}</text>`; }
      labels.forEach((lb, i) => {
        const cx = P.l + bw * i + bw / 2;
        if (stacked) {
          let acc = 0;
          series.forEach((se, si) => { const h = ih * se.data[i] / nice; const y = P.t + ih - acc - h; acc += h; g += `<rect x="${cx - inner / 2}" y="${y}" width="${inner}" height="${h}" fill="${se.color || PALETTE[si]}"><title>${lb} ${se.name}: ${se.data[i]}${unit}</title></rect>`; });
        } else {
          series.forEach((se, si) => { const h = ih * se.data[i] / nice; const x = cx - (inner * series.length) / 2 + inner * si; g += `<rect x="${x}" y="${P.t + ih - h}" width="${inner - 2}" height="${h}" rx="1" fill="${se.color || PALETTE[si]}"><title>${lb} ${se.name}: ${se.data[i]}${unit}</title></rect>`; });
        }
        g += `<text x="${cx}" y="${H - 8}" text-anchor="middle" ${dark ? 'style="fill:#8FA6C4"' : ""}>${esc(lb)}</text>`;
      });
      return `<svg class="chart" viewBox="0 0 ${W} ${H}" preserveAspectRatio="none" style="height:${H}px">${g}</svg>`;
    },
    // 折线
    line({ labels, series, height = 200, dark = false, area = true, unit = "" }) {
      const W = 600, H = height, P = { l: 36, r: 12, t: 12, b: 26 };
      const iw = W - P.l - P.r, ih = H - P.t - P.b;
      const all = series.flatMap(s => s.data);
      const min0 = Math.min(...all), max0 = Math.max(...all);
      const lo = series[0].min != null ? series[0].min : (min0 > 0 && (max0 - min0) / max0 < 0.2 ? Math.floor(min0 - (max0 - min0)) : 0);
      const hi = niceMax(max0 - lo) + lo;
      const X = i => P.l + (labels.length === 1 ? iw / 2 : iw * i / (labels.length - 1));
      const Y = v => P.t + ih - ih * (v - lo) / (hi - lo || 1);
      const gridC = dark ? "rgba(255,255,255,.08)" : "#EEF1F5";
      let g = "";
      for (let k = 0; k <= 4; k++) { const v = lo + (hi - lo) * k / 4; const y = Y(v); g += `<line x1="${P.l}" x2="${W - P.r}" y1="${y}" y2="${y}" stroke="${gridC}"/><text x="${P.l - 6}" y="${y + 4}" text-anchor="end" ${dark ? 'style="fill:#8FA6C4"' : ""}>${fmtShort(v)}</text>`; }
      labels.forEach((lb, i) => { if (labels.length > 12 && i % Math.ceil(labels.length / 8) !== 0) return; g += `<text x="${X(i)}" y="${H - 8}" text-anchor="middle" ${dark ? 'style="fill:#8FA6C4"' : ""}>${esc(lb)}</text>`; });
      series.forEach((s, si) => {
        const c = s.color || PALETTE[si];
        const pts = s.data.map((v, i) => `${X(i)},${Y(v)}`).join(" ");
        if (area && si === 0) g += `<polygon points="${X(0)},${P.t + ih} ${pts} ${X(s.data.length - 1)},${P.t + ih}" fill="${c}" opacity="${dark ? .18 : .08}"/>`;
        g += `<polyline points="${pts}" fill="none" stroke="${c}" stroke-width="2" ${s.dash ? 'stroke-dasharray="4 4"' : ""}/>`;
        s.data.forEach((v, i) => { g += `<circle cx="${X(i)}" cy="${Y(v)}" r="2.5" fill="${dark ? "#081A33" : "#fff"}" stroke="${c}" stroke-width="1.5"><title>${labels[i]} ${s.name}: ${v}${unit}</title></circle>`; });
      });
      return `<svg class="chart" viewBox="0 0 ${W} ${H}" preserveAspectRatio="none" style="height:${H}px">${g}</svg>`;
    },
    // 环形
    donut({ items, size = 140, thickness = 18, center, dark = false }) {
      const tot = items.reduce((s, i) => s + i.value, 0) || 1;
      const r = (size - thickness) / 2, c = size / 2, C = 2 * Math.PI * r;
      let off = 0, g = `<circle cx="${c}" cy="${c}" r="${r}" fill="none" stroke="${dark ? "rgba(255,255,255,.06)" : "#EEF1F5"}" stroke-width="${thickness}"/>`;
      items.forEach((it, i) => { const len = C * it.value / tot; g += `<circle cx="${c}" cy="${c}" r="${r}" fill="none" stroke="${it.color || PALETTE[i]}" stroke-width="${thickness}" stroke-dasharray="${len} ${C - len}" stroke-dashoffset="${-off}" transform="rotate(-90 ${c} ${c})"><title>${it.label}: ${it.value}</title></circle>`; off += len; });
      if (center) g += `<text x="${c}" y="${c - 2}" text-anchor="middle" style="font-size:20px;font-weight:600;fill:${dark ? "#fff" : "#1E2633"};font-family:var(--font-num)">${center[0]}</text><text x="${c}" y="${c + 16}" text-anchor="middle" style="font-size:11px;fill:${dark ? "#8FA6C4" : "#8A94A6"}">${center[1]}</text>`;
      return `<svg width="${size}" height="${size}" viewBox="0 0 ${size} ${size}">${g}</svg>`;
    },
    legend(items) { return `<div class="legend">${items.map((it, i) => `<span><i style="background:${it.color || PALETTE[i]}"></i>${esc(it.label)}${it.value != null ? ` <b class="num">${it.value}</b>` : ""}</span>`).join("")}</div>`; },
    // 横条排行
    hbar({ items, max, unit = "", tone = "", dark = false }) {
      const m = max || Math.max(...items.map(i => i.value)) || 1;
      return `<div class="col" style="gap:10px;">${items.map((it, i) => `<div><div class="row between" style="font-size:12px;margin-bottom:4px;${dark ? "color:#DCE6F3" : ""}"><span>${esc(it.label)}</span><span class="num">${it.display ?? it.value}${unit}</span></div><div class="progress ${it.tone || tone}" style="${dark ? "background:rgba(255,255,255,.08)" : ""}"><i style="width:${it.value / m * 100}%;${it.color ? `background:${it.color}` : ""}"></i></div></div>`).join("")}</div>`;
    },
    // 漏斗
    funnel({ items, dark = false }) {
      const m = items[0].value || 1;
      return `<div class="col" style="gap:6px;">${items.map((it, i) => `<div class="row" style="gap:10px;"><span style="width:64px;font-size:12px;color:${dark ? "#8FA6C4" : "var(--fg-2)"};text-align:right;">${esc(it.label)}</span><div style="flex:1;"><div style="width:${Math.max(18, it.value / m * 100)}%;margin:0 auto;height:26px;background:${it.color || PALETTE[Math.min(i, 2)]};color:#fff;border-radius:2px;display:flex;align-items:center;justify-content:center;font-size:12px;" class="num">${it.value.toLocaleString()}</div></div><span class="num" style="width:48px;font-size:12px;color:${dark ? "#8FA6C4" : "var(--fg-3)"};">${i ? (it.value / m * 100).toFixed(1) + "%" : ""}</span></div>`).join("")}</div>`;
    }
  };
  function niceMax(v) { if (v <= 0) return 1; const p = Math.pow(10, Math.floor(Math.log10(v))); const n = v / p; return (n <= 1 ? 1 : n <= 2 ? 2 : n <= 2.5 ? 2.5 : n <= 5 ? 5 : 10) * p; }
  function fmtShort(v) { if (Math.abs(v) >= 10000) return (v / 10000).toFixed(v % 10000 ? 1 : 0) + "万"; return Number.isInteger(v) ? v : v.toFixed(1); }

  // ---------- 模块样式注入（各模块私有 CSS 用它，避免多人同改一个 CSS 文件） ----------
  function style(id, css) {
    if (document.getElementById("st-" + id)) return;
    const s = document.createElement("style"); s.id = "st-" + id; s.setAttribute("data-module-style", id); s.textContent = css; document.head.appendChild(s);
  }

  window.UI = { $, $$, esc, icon, emblem, on, toast, drawer, modal, confirm, tag, ext, dot, kpis, steps, timeline, desc, progress, card, empty, tabs, table, ops, form, readForm, chart, style };
})();
