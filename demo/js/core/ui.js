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
      close() { closeCombo(); el.classList.remove("show"); mask.classList.remove("show"); setTimeout(() => { el.remove(); mask.remove(); }, 250); opts.onClose && opts.onClose(); },
      setTitle(t) { el.querySelector(".drawer-hd h3").innerHTML = t; }
    };
    if (typeof opts.body === "function") opts.body(body, ctx); else body.innerHTML = opts.body || "";
    enhanceSelects(el);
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
        closeCombo();
        el.classList.remove("show"); mask.classList.remove("show");
        setTimeout(() => { el.remove(); mask.remove(); }, 200);
        opts.onClose && opts.onClose();
      }
    };
    if (typeof opts.body === "function") opts.body(body, ctx); else body.innerHTML = opts.body || "";
    enhanceSelects(el);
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
    const show = k => { cur = k; $$(".tab", container).forEach(b => b.classList.toggle("on", b.dataset.k === k)); const it = items.find(i => i.key === k); bd.innerHTML = ""; it.render(bd); enhanceSelects(bd); };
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
          ? `<select class="select" data-f="${f.key}" multiple data-multi="1" data-compact="1" data-ph="${esc(f.placeholder || "全部")}" style="${f.width ? `width:${f.width}px` : ""}">${(f.options || []).map(op => { const v = typeof op === "object" ? op.value : op; const l = typeof op === "object" ? op.label : op; return `<option value="${esc(v)}">${esc(l)}</option>`; }).join("")}</select>`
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
        if (!v || (Array.isArray(v) && !v.length)) continue;
        if (Array.isArray(v)) {
          rows = rows.filter(r => v.some(val => f.match ? f.match(r, val) : String(r[f.key] ?? "").includes(val)));
        } else {
          rows = rows.filter(r => f.match ? f.match(r, v) : String(r[f.key] ?? "").includes(v));
        }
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
    on(container, "input", "input[data-f]", (e, el) => { st.filters[el.dataset.f] = el.value.trim(); st.page = 1; render(); });
    on(container, "change", "select[data-f]", (e, el) => { const vs = getValues(el); st.filters[el.dataset.f] = vs.length ? vs : ""; st.page = 1; render(); });
    on(container, "click", "[data-reset]", () => { st.filters = {}; $$("[data-f]", container).forEach(i => { if (i.tagName === "SELECT") setValues(i, [], true); else i.value = ""; }); st.page = 1; render(); });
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
      setFilter(k, v) { st.filters[k] = v; const el = $(`[data-f="${k}"]`, container); if (el) { if (el.tagName === "SELECT") setValues(el, Array.isArray(v) ? v : (v ? [v] : []), true); else el.value = v; } st.page = 1; render(); },
      el: container
    };
    enhanceSelects(container);
    render();
    return api;
  }
  // 行内操作按钮
  const ops = list => list.filter(Boolean).map(x => `<button class="btn text ${x.danger ? "danger" : ""}" data-op="${x.op}">${esc(x.text)}</button>`).join("");

  // ---------- 表单 ----------
  // fields: [{key,label,type:'input'|'select'|'multiselect'|'textarea'|'date'|'number'|'upload'|'radio'|'readonly',options,multiple,joinSep,singleOnly,required,full,placeholder,hint,value}]
  function form(fields, values = {}) {
    return `<div class="form">${fields.map(f => {
      const v = values[f.key] ?? f.value ?? "";
      let ctl;
      const isMulti = f.type === "multiselect" || !!f.multiple;
      switch (f.type) {
        case "select":
        case "multiselect": {
          const selArr = isMulti
            ? (Array.isArray(v) ? v.map(String) : String(v || "").split(/[、,，;；]+/).map(x => x.trim()).filter(Boolean))
            : [String(v)];
          const selSet = new Set(selArr);
          const ph = f.placeholder || (isMulti ? "点击搜索并多选..." : "搜索或选择...");
          ctl = `<select class="select" name="${f.key}" ${isMulti ? 'multiple data-multi="1"' : ""} ${f.singleOnly ? 'data-single-only="1"' : ""} data-ph="${esc(ph)}">${(!isMulti && f.placeholder) ? `<option value="">${esc(f.placeholder)}</option>` : ""}${(f.options || []).map(op => { const ov = typeof op === "object" ? op.value : op; const ol = typeof op === "object" ? op.label : op; return `<option value="${esc(ov)}" ${selSet.has(String(ov)) ? "selected" : ""}>${esc(ol)}</option>`; }).join("")}</select>`;
          break;
        }
        case "textarea": ctl = `<textarea class="textarea" name="${f.key}" placeholder="${esc(f.placeholder || "")}">${esc(v)}</textarea>`; break;
        case "radio": ctl = `<div class="row gap16" style="height:32px;">${f.options.map(op => `<label class="chk"><input type="radio" name="${f.key}" value="${esc(op)}" ${op === v ? "checked" : ""}>${esc(op)}</label>`).join("")}</div>`; break;
        case "upload": ctl = `<div class="upload-box" data-upload="${f.key}">${icon("upload-2-line")} 点击上传${f.placeholder ? `（${esc(f.placeholder)}）` : ""}</div>`; break;
        case "readonly": ctl = `<div style="height:32px;display:flex;align-items:center;">${v}</div>`; break;
        default: ctl = `<input class="input" type="${f.type === "date" ? "date" : f.type === "number" ? "number" : f.type === "datetime" ? "datetime-local" : "text"}" name="${f.key}" value="${esc(v)}" placeholder="${esc(f.placeholder || "")}">`;
      }
      return `<div class="fi ${f.full ? "full" : ""}" data-k="${f.key}"><label>${f.required ? '<span class="req">*</span>' : ""}${esc(f.label)}${isMulti ? ` <span class="muted" style="font-weight:400;font-size:11px;">(可搜索/多选)</span>` : ""}</label>${ctl}${f.hint ? `<div class="hint">${f.hint}</div>` : ""}</div>`;
    }).join("")}</div>`;
  }
  function readForm(root, fields) {
    const vals = {}; let ok = true;
    for (const f of fields) {
      const fi = root.querySelector(`.fi[data-k="${f.key}"]`);
      if (!fi) continue;
      fi.classList.remove("err"); const old = fi.querySelector(".errmsg"); if (old) old.remove();
      const isMulti = f.type === "multiselect" || !!f.multiple;
      let v;
      if (f.type === "radio") { const c = fi.querySelector("input:checked"); v = c ? c.value : ""; }
      else if (f.type === "upload") v = fi.querySelector(".upload-box").dataset.done || "";
      else if (f.type === "readonly") v = f.value;
      else if (f.type === "select" || f.type === "multiselect") {
        const c = fi.querySelector("select[name]");
        const arr = c ? getValues(c) : [];
        if (isMulti) v = f.joinSep != null ? arr.join(f.joinSep) : arr;
        else v = arr.length > 1 ? arr.join("、") : (arr[0] || "");
      }
      else { const c = fi.querySelector("[name]"); v = c ? c.value.trim() : ""; }
      vals[f.key] = v;
      const isEmpty = Array.isArray(v) ? v.length === 0 : !v;
      if (f.required && isEmpty && f.type !== "upload") { ok = false; fi.classList.add("err"); fi.insertAdjacentHTML("beforeend", `<div class="errmsg">请选择或填写${esc(f.label)}</div>`); }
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
    // 竖柱（单系列彩色 / 多系列分组 / 堆叠，支持自定义画布宽与顶部数值）
    bar({ labels, series, width, height = 200, stacked = false, dark = false, unit = "", showVal = false, colors = null, min = 0, max = null }) {
      const W = width || 600, H = height;
      const P = { l: width ? 32 : 36, r: 10, t: showVal ? 18 : 12, b: 24 };
      const iw = W - P.l - P.r, ih = H - P.t - P.b;
      const rawMax = Math.max(1, ...labels.map((_, i) => stacked ? series.reduce((s, se) => s + se.data[i], 0) : Math.max(...series.map(se => se.data[i]))));
      const lo = stacked ? 0 : (min || 0);
      const hi = max != null ? max : (niceMax(Math.max(1, rawMax - lo)) + lo);
      const span = Math.max(0.001, hi - lo);
      const bw = iw / Math.max(1, labels.length);
      const inner = stacked ? Math.min(28, bw * 0.5) : Math.min(series.length === 1 ? 26 : 16, bw * 0.72 / Math.max(1, series.length));
      const gridC = dark ? "rgba(255,255,255,.08)" : "#EEF1F5";
      const txtStyle = dark ? 'style="fill:#8FA6C4;font-size:10px;"' : 'style="font-size:10px;"';
      const valFill = dark ? "#CFE6FF" : "#445268";
      const valFont = series.length >= 2 ? 8.5 : 9.5;
      const steps = H < 90 ? 2 : 4;
      let g = "";
      for (let k = 0; k <= steps; k++) {
        const v = lo + span * k / steps;
        const y = P.t + ih - ih * k / steps;
        g += `<line x1="${P.l}" x2="${W - P.r}" y1="${y.toFixed(1)}" y2="${y.toFixed(1)}" stroke="${gridC}"/>`;
        g += `<text x="${P.l - 5}" y="${(y + 3.5).toFixed(1)}" text-anchor="end" ${txtStyle}>${fmtShort(v)}</text>`;
      }
      labels.forEach((lb, i) => {
        const cx = P.l + bw * i + bw / 2;
        if (stacked) {
          let acc = 0, totVal = 0;
          series.forEach((se, si) => {
            const v = se.data[i] || 0; totVal += v;
            const h = Math.max(0, ih * v / span);
            const y = P.t + ih - acc - h; acc += h;
            g += `<rect x="${(cx - inner / 2).toFixed(1)}" y="${y.toFixed(1)}" width="${inner.toFixed(1)}" height="${h.toFixed(1)}" rx="1.5" fill="${se.color || PALETTE[si]}"><title>${esc(lb)} ${esc(se.name)}: ${v}${unit}</title></rect>`;
          });
          if (showVal && totVal > 0) {
            g += `<text x="${cx.toFixed(1)}" y="${Math.max(11, P.t + ih - acc - 4).toFixed(1)}" text-anchor="middle" style="fill:${valFill};font-size:10px;font-weight:600;font-family:var(--font-num)">${fmtShort(totVal)}${unit}</text>`;
          }
        } else {
          const gap = series.length >= 2 ? 2.6 : 2;
          const stepW = inner + (series.length >= 2 ? 1.4 : 0);
          series.forEach((se, si) => {
            const v = se.data[i] || 0;
            const h = Math.max(2, ih * Math.max(0, v - lo) / span);
            const x = cx - (stepW * series.length) / 2 + stepW * si + gap / 2;
            const barW = Math.max(4, stepW - gap);
            const col = (series.length === 1 && colors && colors[i]) ? colors[i] : (se.color || PALETTE[si]);
            const y = P.t + ih - h;
            g += `<rect x="${x.toFixed(1)}" y="${y.toFixed(1)}" width="${barW.toFixed(1)}" height="${h.toFixed(1)}" rx="2.5" fill="${col}"><title>${esc(lb)} ${esc(se.name)}: ${v}${unit}</title></rect>`;
            if (showVal) {
              g += `<text x="${(x + barW / 2).toFixed(1)}" y="${Math.max(11, y - 4).toFixed(1)}" text-anchor="middle" style="fill:${valFill};font-size:${valFont}px;font-weight:600;font-family:var(--font-num)">${fmtShort(v)}${unit}</text>`;
            }
          });
        }
        g += `<text x="${cx.toFixed(1)}" y="${H - 6}" text-anchor="middle" ${txtStyle}>${esc(lb)}</text>`;
      });
      const par = width ? "xMidYMid meet" : "none";
      return `<svg class="chart" viewBox="0 0 ${W} ${H}" preserveAspectRatio="${par}" style="width:100%;height:${H}px">${g}</svg>`;
    },
    // 折线（支持自定义画布宽避免窄栏文字拉伸）
    line({ labels, series, width, height = 200, dark = false, area = true, unit = "" }) {
      const W = width || 600, H = height, P = { l: width ? 34 : 36, r: 12, t: 12, b: 24 };
      const iw = W - P.l - P.r, ih = H - P.t - P.b;
      const all = series.flatMap(s => s.data);
      const min0 = Math.min(...all), max0 = Math.max(...all);
      const lo = series[0].min != null ? series[0].min : (min0 > 0 && (max0 - min0) / max0 < 0.2 ? Math.floor(min0 - (max0 - min0)) : 0);
      const hi = niceMax(max0 - lo) + lo;
      const X = i => P.l + (labels.length === 1 ? iw / 2 : iw * i / (labels.length - 1));
      const Y = v => P.t + ih - ih * (v - lo) / (hi - lo || 1);
      const gridC = dark ? "rgba(255,255,255,.08)" : "#EEF1F5";
      const txtStyle = dark ? 'style="fill:#8FA6C4;font-size:10px;"' : 'style="font-size:10px;"';
      let g = "";
      for (let k = 0; k <= 4; k++) { const v = lo + (hi - lo) * k / 4; const y = Y(v); g += `<line x1="${P.l}" x2="${W - P.r}" y1="${y}" y2="${y}" stroke="${gridC}"/><text x="${P.l - 5}" y="${y + 3.5}" text-anchor="end" ${txtStyle}>${fmtShort(v)}</text>`; }
      labels.forEach((lb, i) => { if (labels.length > 12 && i % Math.ceil(labels.length / 8) !== 0) return; g += `<text x="${X(i)}" y="${H - 6}" text-anchor="middle" ${txtStyle}>${esc(lb)}</text>`; });
      series.forEach((s, si) => {
        const c = s.color || PALETTE[si];
        const pts = s.data.map((v, i) => `${X(i)},${Y(v)}`).join(" ");
        if (area && si === 0) g += `<polygon points="${X(0)},${P.t + ih} ${pts} ${X(s.data.length - 1)},${P.t + ih}" fill="${c}" opacity="${dark ? .18 : .08}"/>`;
        g += `<polyline points="${pts}" fill="none" stroke="${c}" stroke-width="2" ${s.dash ? 'stroke-dasharray="4 4"' : ""}/>`;
        s.data.forEach((v, i) => { g += `<circle cx="${X(i)}" cy="${Y(v)}" r="2.6" fill="${dark ? "#081A33" : "#fff"}" stroke="${c}" stroke-width="1.6"><title>${labels[i]} ${s.name}: ${v}${unit}</title></circle>`; });
      });
      const par = width ? "xMidYMid meet" : "none";
      return `<svg class="chart" viewBox="0 0 ${W} ${H}" preserveAspectRatio="${par}" style="width:100%;height:${H}px">${g}</svg>`;
    },
    // 实心扇形图 / 饼图（与环形图区分，适合结构占比展示）
    pie({ items, size = 124, dark = false, showPct = true, stroke }) {
      const valid = (items || []).filter(i => i.value > 0);
      const tot = valid.reduce((s, i) => s + i.value, 0) || 1;
      const c = size / 2, r = size / 2 - 3;
      const sep = stroke || (dark ? "#071A36" : "#fff");
      let ang0 = -Math.PI / 2, g = "";
      if (valid.length === 1) {
        const it = valid[0], col = it.color || PALETTE[0];
        g += `<circle cx="${c}" cy="${c}" r="${r}" fill="${col}"><title>${esc(it.label)}: ${it.value} (100%)</title></circle>`;
        if (showPct) g += `<text x="${c}" y="${c + 4}" text-anchor="middle" style="font-size:11px;font-weight:700;fill:#fff;font-family:var(--font-num)">100%</text>`;
      } else {
        valid.forEach((it, i) => {
          const share = it.value / tot;
          const sweep = share * Math.PI * 2;
          const ang1 = ang0 + sweep;
          const x1 = c + r * Math.cos(ang0), y1 = c + r * Math.sin(ang0);
          const x2 = c + r * Math.cos(ang1), y2 = c + r * Math.sin(ang1);
          const large = sweep > Math.PI ? 1 : 0;
          const col = it.color || PALETTE[i % PALETTE.length];
          const pct = Math.round(share * 100);
          g += `<path d="M${c.toFixed(2)},${c.toFixed(2)} L${x1.toFixed(2)},${y1.toFixed(2)} A${r.toFixed(2)},${r.toFixed(2)} 0 ${large},1 ${x2.toFixed(2)},${y2.toFixed(2)} Z" fill="${col}" stroke="${sep}" stroke-width="1.5" stroke-linejoin="round"><title>${esc(it.label)}: ${it.display ?? it.value} (${pct}%)</title></path>`;
          if (showPct && pct >= 11) {
            const mid = ang0 + sweep / 2;
            const lr = r * 0.62;
            const lx = c + lr * Math.cos(mid), ly = c + lr * Math.sin(mid) + 3.5;
            g += `<text x="${lx.toFixed(1)}" y="${ly.toFixed(1)}" text-anchor="middle" style="font-size:10px;font-weight:700;fill:#fff;pointer-events:none;font-family:var(--font-num)">${pct}%</text>`;
          }
          ang0 = ang1;
        });
      }
      g += `<circle cx="${c}" cy="${c}" r="${r}" fill="none" stroke="${dark ? "rgba(130,200,255,.26)" : "rgba(0,0,0,.06)"}" stroke-width="1"/>`;
      return `<svg width="${size}" height="${size}" viewBox="0 0 ${size} ${size}" style="display:block;flex:none;">${g}</svg>`;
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

  // ---------- 通用 Excel 导入模板下载 + 离线解析 + 三步导入向导（零依赖） ----------
  const xmlEsc = s => String(s == null ? "" : s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
  const normHead = s => String(s == null ? "" : s).replace(/[\s*＊()（）:：]/g, "").trim();

  function buildExcelXml({ sheetTitle, sheetName = "导入数据", columns, rows, includeGuide = true }) {
    const colXml = columns.map(c => `<Column ss:AutoFitWidth="0" ss:Width="${c.width || 110}"/>`).join("");
    const banner = `<Row ss:Height="28"><Cell ss:MergeAcross="${Math.max(0, columns.length - 1)}" ss:StyleID="sBanner"><Data ss:Type="String">${xmlEsc(sheetTitle || "河源理工学校智慧校园 · 数据导入模板（请从第 3 行开始填写，标 * 为必填项）")}</Data></Cell></Row>`;
    const header = `<Row ss:Height="24">${columns.map(c => `<Cell ss:StyleID="${c.required ? "sHeadReq" : "sHead"}"><Data ss:Type="String">${xmlEsc((c.required ? "*" : "") + c.label)}</Data></Cell>`).join("")}</Row>`;
    const body = (rows || []).map(r => `<Row ss:Height="21">${columns.map(c => {
      const v = typeof c.get === "function" ? c.get(r) : (r[c.key] != null ? r[c.key] : (r[c.label] != null ? r[c.label] : ""));
      return `<Cell ss:StyleID="sCell"><Data ss:Type="String">${xmlEsc(v)}</Data></Cell>`;
    }).join("")}</Row>`).join("");
    const guideSheet = includeGuide ? `
      <Worksheet ss:Name="填写说明">
        <Table>
          <Column ss:Width="64"/><Column ss:Width="130"/><Column ss:Width="80"/><Column ss:Width="260"/><Column ss:Width="160"/>
          <Row ss:Height="24">
            <Cell ss:StyleID="sHead"><Data ss:Type="String">列序号</Data></Cell>
            <Cell ss:StyleID="sHead"><Data ss:Type="String">字段名称</Data></Cell>
            <Cell ss:StyleID="sHead"><Data ss:Type="String">是否必填</Data></Cell>
            <Cell ss:StyleID="sHead"><Data ss:Type="String">填写规范与可选字典</Data></Cell>
            <Cell ss:StyleID="sHead"><Data ss:Type="String">填写示例</Data></Cell>
          </Row>
          ${columns.map((c, idx) => `<Row ss:Height="21">
            <Cell ss:StyleID="sCell"><Data ss:Type="String">第 ${idx + 1} 列</Data></Cell>
            <Cell ss:StyleID="sCell"><Data ss:Type="String">${xmlEsc(c.label)}</Data></Cell>
            <Cell ss:StyleID="sCell"><Data ss:Type="String">${c.required ? "必填" : "选填"}</Data></Cell>
            <Cell ss:StyleID="sCell"><Data ss:Type="String">${xmlEsc(c.note || "按标准文本填写")}</Data></Cell>
            <Cell ss:StyleID="sCell"><Data ss:Type="String">${xmlEsc(c.example != null ? c.example : (rows && rows[0] ? (rows[0][c.key] ?? "") : ""))}</Data></Cell>
          </Row>`).join("")}
        </Table>
      </Worksheet>` : "";
    return `<?xml version="1.0" encoding="UTF-8"?>
<?mso-application progid="Excel.Sheet"?>
<Workbook xmlns="urn:schemas-microsoft-com:office:spreadsheet"
  xmlns:o="urn:schemas-microsoft-com:office:office"
  xmlns:x="urn:schemas-microsoft-com:office:excel"
  xmlns:ss="urn:schemas-microsoft-com:office:spreadsheet">
  <Styles>
    <Style ss:ID="Default" ss:Name="Normal"><Font ss:FontName="Microsoft YaHei" ss:Size="10" ss:Color="#1E2633"/></Style>
    <Style ss:ID="sBanner"><Font ss:FontName="Microsoft YaHei" ss:Size="11" ss:Bold="1" ss:Color="#FFFFFF"/><Interior ss:Color="#1B4B8A" ss:Pattern="Solid"/><Alignment ss:Vertical="Center"/></Style>
    <Style ss:ID="sHead"><Font ss:FontName="Microsoft YaHei" ss:Size="10" ss:Bold="1" ss:Color="#0F2E57"/><Interior ss:Color="#EAF1FB" ss:Pattern="Solid"/><Alignment ss:Horizontal="Center" ss:Vertical="Center"/><Borders><Border ss:Position="Bottom" ss:LineStyle="Continuous" ss:Weight="1" ss:Color="#B9CBE3"/></Borders></Style>
    <Style ss:ID="sHeadReq"><Font ss:FontName="Microsoft YaHei" ss:Size="10" ss:Bold="1" ss:Color="#B42318"/><Interior ss:Color="#FEF3F2" ss:Pattern="Solid"/><Alignment ss:Horizontal="Center" ss:Vertical="Center"/><Borders><Border ss:Position="Bottom" ss:LineStyle="Continuous" ss:Weight="1" ss:Color="#F3B8B2"/></Borders></Style>
    <Style ss:ID="sCell"><Alignment ss:Vertical="Center"/><Borders><Border ss:Position="Bottom" ss:LineStyle="Continuous" ss:Weight="1" ss:Color="#E5EAF1"/></Borders></Style>
  </Styles>
  <Worksheet ss:Name="${xmlEsc(sheetName)}">
    <Table>${colXml}${banner}${header}${body}</Table>
  </Worksheet>${guideSheet}
</Workbook>`;
  }

  function triggerDownload(content, filename, mime = "application/vnd.ms-excel;charset=utf-8") {
    const blob = new Blob(["\uFEFF" + content], { type: mime });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url; a.download = filename; document.body.appendChild(a); a.click();
    setTimeout(() => { a.remove(); URL.revokeObjectURL(url); }, 400);
  }

  function downloadExcelTemplate({ fileName, sheetTitle, columns, samples, onDownload }) {
    const fn = (fileName || "数据导入模板").replace(/\.(xlsx?|csv)$/i, "") + ".xls";
    const xml = buildExcelXml({
      sheetTitle: sheetTitle || `河源理工学校智慧校园 · ${fileName || "数据导入模板"}（请从第 3 行起填写，标 * 为必填项）`,
      sheetName: "导入数据",
      columns,
      rows: samples || []
    });
    triggerDownload(xml, fn);
    onDownload && onDownload(fn);
    toast(`已下载《${fn}》（含导入示例与填写说明）`, "ok");
  }

  function exportExcel({ fileName, sheetTitle, sheetName = "导出数据", columns, rows, onExport }) {
    const list = rows || [];
    if (!list.length) { toast("当前筛选范围内暂无可导出的数据", "warn"); return false; }
    const fn = (fileName || "数据导出").replace(/\.(xlsx?|csv)$/i, "") + ".xls";
    const xml = buildExcelXml({
      sheetTitle: sheetTitle || `河源理工学校智慧校园 · ${fileName || "数据导出"}（共 ${list.length} 条记录）`,
      sheetName,
      columns: (columns || []).map(c => ({ ...c, required: false })),
      rows: list,
      includeGuide: false
    });
    triggerDownload(xml, fn);
    onExport && onExport(fn, list.length);
    toast(`已导出 Excel《${fn}》（共 ${list.length} 条记录）`, "ok");
    return true;
  }

  function parseCsvText(text) {
    const rows = []; let row = [], cell = "", inQ = false;
    const s = text.replace(/^\uFEFF/, "").replace(/\r\n/g, "\n").replace(/\r/g, "\n");
    for (let i = 0; i < s.length; i++) {
      const ch = s[i];
      if (inQ) {
        if (ch === '"' && s[i + 1] === '"') { cell += '"'; i++; }
        else if (ch === '"') inQ = false;
        else cell += ch;
      } else {
        if (ch === '"') inQ = true;
        else if (ch === ",") { row.push(cell.trim()); cell = ""; }
        else if (ch === "\n") { row.push(cell.trim()); if (row.some(x => x !== "")) rows.push(row); row = []; cell = ""; }
        else cell += ch;
      }
    }
    if (cell !== "" || row.length) { row.push(cell.trim()); if (row.some(x => x !== "")) rows.push(row); }
    return rows;
  }

  function parseXmlGrid(text) {
    const doc = new DOMParser().parseFromString(text, "text/xml");
    const ws = doc.getElementsByTagName("Worksheet")[0] || doc.getElementsByTagNameNS("*", "Worksheet")[0];
    if (!ws) return null;
    const rowEls = ws.getElementsByTagName("Row").length ? ws.getElementsByTagName("Row") : ws.getElementsByTagNameNS("*", "Row");
    const out = [];
    for (const r of rowEls) {
      const cells = r.getElementsByTagName("Cell").length ? r.getElementsByTagName("Cell") : r.getElementsByTagNameNS("*", "Cell");
      const line = []; let colIdx = 0;
      for (const c of cells) {
        const idxAttr = c.getAttribute("ss:Index") || c.getAttribute("Index");
        if (idxAttr) colIdx = Math.max(colIdx, parseInt(idxAttr, 10) - 1);
        const d = c.getElementsByTagName("Data")[0] || c.getElementsByTagNameNS("*", "Data")[0];
        line[colIdx++] = d ? d.textContent.trim() : "";
      }
      if (line.some(x => x)) out.push(line.map(x => x || ""));
    }
    return out;
  }

  function parseHtmlTableGrid(text) {
    const doc = new DOMParser().parseFromString(text, "text/html");
    const trs = doc.querySelectorAll("table tr");
    if (!trs.length) return null;
    return Array.from(trs).map(tr => Array.from(tr.querySelectorAll("th,td")).map(td => td.textContent.trim())).filter(r => r.some(Boolean));
  }

  async function unzipXlsxEntries(buf) {
    const u8 = new Uint8Array(buf), dv = new DataView(buf);
    let eocd = -1;
    for (let i = u8.length - 22; i >= Math.max(0, u8.length - 65558); i--) {
      if (dv.getUint32(i, true) === 0x06054b50) { eocd = i; break; }
    }
    if (eocd < 0) return null;
    const cdOffset = dv.getUint32(eocd + 16, true), cdCount = dv.getUint16(eocd + 10, true);
    const entries = {}; let off = cdOffset;
    const td = new TextDecoder("utf-8");
    for (let i = 0; i < cdCount && off < u8.length; i++) {
      if (dv.getUint32(off, true) !== 0x02014b50) break;
      const method = dv.getUint16(off + 10, true);
      const compSize = dv.getUint32(off + 20, true);
      const nameLen = dv.getUint16(off + 28, true);
      const extraLen = dv.getUint16(off + 30, true);
      const cmtLen = dv.getUint16(off + 32, true);
      const localOff = dv.getUint32(off + 42, true);
      const name = td.decode(u8.subarray(off + 46, off + 46 + nameLen));
      off += 46 + nameLen + extraLen + cmtLen;
      if (name === "xl/sharedStrings.xml" || name === "xl/worksheets/sheet1.xml") {
        const lhNameLen = dv.getUint16(localOff + 26, true);
        const lhExtraLen = dv.getUint16(localOff + 28, true);
        const dataStart = localOff + 30 + lhNameLen + lhExtraLen;
        const slice = u8.subarray(dataStart, dataStart + compSize);
        if (method === 0) entries[name] = td.decode(slice);
        else if (method === 8 && typeof DecompressionStream !== "undefined") {
          const ds = new DecompressionStream("deflate-raw");
          const outBuf = await new Response(new Blob([slice]).stream().pipeThrough(ds)).arrayBuffer();
          entries[name] = td.decode(outBuf);
        }
      }
    }
    return entries;
  }

  function colLettersToIndex(ref) {
    const m = String(ref || "").match(/^([A-Z]+)/i);
    if (!m) return -1;
    let n = 0;
    for (const ch of m[1].toUpperCase()) n = n * 26 + (ch.charCodeAt(0) - 64);
    return n - 1;
  }

  async function parseXlsxGrid(buf) {
    const entries = await unzipXlsxEntries(buf);
    if (!entries || !entries["xl/worksheets/sheet1.xml"]) return null;
    const shared = [];
    if (entries["xl/sharedStrings.xml"]) {
      const sdoc = new DOMParser().parseFromString(entries["xl/sharedStrings.xml"], "text/xml");
      for (const si of sdoc.getElementsByTagName("si")) {
        shared.push(Array.from(si.getElementsByTagName("t")).map(t => t.textContent).join(""));
      }
    }
    const wdoc = new DOMParser().parseFromString(entries["xl/worksheets/sheet1.xml"], "text/xml");
    const rows = [];
    for (const r of wdoc.getElementsByTagName("row")) {
      const line = [];
      for (const c of r.getElementsByTagName("c")) {
        const idx = colLettersToIndex(c.getAttribute("r"));
        const t = c.getAttribute("t");
        let val = "";
        if (t === "s") { const v = c.getElementsByTagName("v")[0]; val = v ? (shared[+v.textContent] || "") : ""; }
        else if (t === "inlineStr") { val = Array.from(c.getElementsByTagName("t")).map(x => x.textContent).join(""); }
        else { const v = c.getElementsByTagName("v")[0]; val = v ? v.textContent : ""; }
        if (idx >= 0) line[idx] = val.trim();
        else line.push(val.trim());
      }
      if (line.some(Boolean)) rows.push(line.map(x => x || ""));
    }
    return rows;
  }

  async function parseSpreadsheetFile(file) {
    const buf = await file.arrayBuffer();
    const u8 = new Uint8Array(buf);
    // ZIP magic bytes PK\x03\x04 -> real .xlsx
    if (u8.length > 4 && u8[0] === 0x50 && u8[1] === 0x4B && u8[2] === 0x03 && u8[3] === 0x04) {
      const grid = await parseXlsxGrid(buf);
      if (grid && grid.length) return grid;
    }
    let text = new TextDecoder("utf-8").decode(u8);
    if (text.includes("\uFFFD")) {
      try { text = new TextDecoder("gb18030").decode(u8); } catch (_) {}
    }
    if (/<Workbook[\s>]/i.test(text) && /<Worksheet[\s>]/i.test(text)) {
      const grid = parseXmlGrid(text);
      if (grid && grid.length) return grid;
    }
    if (/<table[\s>]/i.test(text)) {
      const grid = parseHtmlTableGrid(text);
      if (grid && grid.length) return grid;
    }
    return parseCsvText(text);
  }

  function mapGridToObjects(grid, columns) {
    if (!grid || !grid.length) return [];
    const colMap = new Map();
    columns.forEach(c => {
      colMap.set(normHead(c.label), c.key);
      colMap.set(normHead(c.key), c.key);
      (c.aliases || []).forEach(a => colMap.set(normHead(a), c.key));
    });
    let headerIdx = 0, bestScore = -1;
    for (let i = 0; i < Math.min(5, grid.length); i++) {
      const score = grid[i].reduce((s, cell) => s + (colMap.has(normHead(cell)) ? 1 : 0), 0);
      if (score > bestScore) { bestScore = score; headerIdx = i; }
    }
    const headers = bestScore > 0 ? grid[headerIdx].map(h => colMap.get(normHead(h)) || null) : columns.map(c => c.key);
    const startRow = bestScore > 0 ? headerIdx + 1 : 0;
    const out = [];
    for (let i = startRow; i < grid.length; i++) {
      const line = grid[i];
      if (!line || !line.some(x => String(x || "").trim() !== "")) continue;
      const obj = {};
      headers.forEach((k, ci) => { if (k) obj[k] = String(line[ci] == null ? "" : line[ci]).trim(); });
      if (Object.values(obj).some(v => v !== "")) out.push(obj);
    }
    return out;
  }

  function excelImport(opts) {
    style("excel-import", `
      .ex-tpl-box { border: 1px solid var(--line); border-radius: var(--r-pc); background: var(--surface-2); padding: 12px 14px; }
      .ex-tpl-hd { display: flex; align-items: center; justify-content: space-between; gap: 12px; margin-bottom: 10px; }
      .ex-tpl-hd b { font-size: 13px; color: var(--fg); display: flex; align-items: center; gap: 6px; }
      .ex-fields { display: flex; flex-wrap: wrap; gap: 6px; }
      .ex-field { font-size: 12px; padding: 3px 8px; border-radius: 3px; background: #fff; border: 1px solid var(--line); color: var(--fg-2); }
      .ex-field.req { border-color: #F3B8B2; background: #FFF8F7; color: #9F2017; font-weight: 500; }
      .ex-field.req i { font-style: normal; color: var(--danger); margin-right: 2px; }
      .ex-drop { border: 1.5px dashed var(--line); border-radius: var(--r-pc); padding: 24px 16px; text-align: center; background: #fff; cursor: pointer; transition: border-color .15s, background .15s; }
      .ex-drop:hover, .ex-drop.over { border-color: var(--brand); background: var(--brand-50); }
      .ex-drop.done { border-style: solid; border-color: var(--ok); background: var(--ok-50); }
      .ex-drop .ex-ic { font-size: 28px; color: var(--brand); margin-bottom: 6px; }
      .ex-drop.done .ex-ic { color: var(--ok); }
      .ex-drop p { margin: 4px 0 0; font-size: 12px; color: var(--fg-3); }
      .ex-demo-bar { display: flex; align-items: center; justify-content: space-between; gap: 10px; margin-top: 10px; padding: 8px 12px; background: var(--surface-2); border-radius: var(--r-pc); font-size: 12px; color: var(--fg-2); }
      .ex-sum { display: flex; align-items: center; gap: 14px; padding: 10px 14px; border-radius: var(--r-pc); border: 1px solid var(--brand-100); background: var(--brand-50); font-size: 13px; margin-bottom: 10px; }
      .ex-sum.has-err { border-color: #F7D6B8; background: var(--accent-50); }
      .ex-perm { display: flex; align-items: flex-start; gap: 8px; padding: 9px 12px; border-radius: var(--r-pc); border: 1px solid #F7D6B8; background: #FFF8EE; color: #9A4D06; font-size: 12.5px; line-height: 1.5; margin-bottom: 12px; }
      .ex-perm > .ico { font-size: 16px; color: var(--accent); flex: none; margin-top: 1px; }
      .ex-pv { max-height: 300px; overflow: auto; border: 1px solid var(--line); border-radius: var(--r-pc); }
      .ex-pv .tbl th, .ex-pv .tbl td { padding: 7px 10px; font-size: 12px; white-space: nowrap; }
      .ex-pv .tbl td:last-child { white-space: normal; min-width: 190px; }
      .ex-pv .tbl td:last-child .tag { white-space: normal; line-height: 1.4; height: auto; padding: 2px 7px; }
      .ex-pv tr.ex-bad td { background: var(--danger-50); }
    `);

    const st = { step: 0, fileName: "", rawRows: [], checked: [], dropErr: true, extra: {} };
    const cols = opts.columns || [];
    const pvCols = cols.slice(0, 6);

    const scopeNotice = opts.scopeNotice !== undefined
      ? opts.scopeNotice
      : (window.PC && PC.perm ? PC.perm.bannerText(opts.scopeSubject || "业务数据") : "");

    function runValidate() {
      const seen = new Set();
      st.checked = st.rawRows.map((raw, idx) => {
        const errs = [];
        cols.forEach(c => {
          const val = String(raw[c.key] == null ? "" : raw[c.key]).trim();
          if (c.required && !val) errs.push(`缺少「${c.label}」`);
        });
        if (opts.validate) {
          const res = opts.validate(raw, { idx, seen, extra: st.extra, all: st.rawRows });
          if (Array.isArray(res)) res.filter(Boolean).forEach(x => errs.push(x));
          else if (res) errs.push(res);
        }
        return { rowNo: idx + 1, data: raw, errs };
      });
      const blocked = st.checked.filter(x => x.errs.some(m => m.includes("越权")));
      if (blocked.length && window.STORE && STORE.log) {
        const actor = (window.PC && PC.persona && PC.persona().user) || "操作员";
        STORE.log(actor, "拦截越权批量导入", `${opts.title || "Excel 导入"}（拦截 ${blocked.length} 行跨权限数据）`, "已拦截", scopeNotice || "触发数据权限边界控制");
      }
    }

    const d = drawer({
      title: opts.title || "Excel 批量导入",
      width: 820,
      body: el => render(el)
    });

    function render(el) {
      const stLabels = [
        { label: "下载模板并上传", state: st.step === 0 ? "cur" : "done" },
        { label: "自动校验预览", state: st.step === 1 ? "cur" : st.step > 1 ? "done" : "" },
        { label: "确认批量入库", state: st.step === 2 ? "cur" : "" }
      ];
      let body = "";
      if (st.step === 0) {
        body = `
          ${scopeNotice ? `<div class="ex-perm">${icon("shield-keyhole-line")}<div>${esc(scopeNotice)}</div></div>` : ""}
          ${opts.desc ? `<p class="muted" style="font-size:13px;margin:0 0 12px;">${esc(opts.desc)}</p>` : ""}
          ${opts.extraTop ? `<div class="mb12" data-extra-wrap>${opts.extraTop(st.extra)}</div>` : ""}
          <div class="ex-tpl-box">
            <div class="ex-tpl-hd">
              <b>${icon("file-excel-2-line")}标准导入模板（共 ${cols.length} 个字段，标红 * 为必填）</b>
              <button class="btn sm" type="button" data-dl-tpl>${icon("download-2-line")}下载导入模板（.xls）</button>
            </div>
            <div class="ex-fields">
              ${cols.map(c => `<span class="ex-field ${c.required ? "req" : ""}" title="${esc(c.note || "")}">${c.required ? "<i>*</i>" : ""}${esc(c.label)}</span>`).join("")}
            </div>
          </div>
          <div class="mt12">
            <input type="file" accept=".xlsx,.xls,.csv" style="display:none" data-file-in>
            <div class="ex-drop ${st.fileName ? "done" : ""}" data-drop>
              <div class="ex-ic">${icon(st.fileName ? "file-excel-2-line" : "upload-2-line")}</div>
              <div><b>${st.fileName ? `${esc(st.fileName)}（已解析 ${st.rawRows.length} 行数据）` : "点击选择或拖拽 Excel 文件到此区域"}</b></div>
              <p>${st.fileName ? "点击可重新选择文件，或点击右下角「下一步：校验数据」" : "支持 .xlsx / .xls / .csv 格式，自动识别模板表头与 GBK/UTF-8 编码"}</p>
            </div>
          </div>
          ${opts.demoRows ? `<div class="ex-demo-bar">
            <span>${icon("information-line")} 演示快捷入口：手头暂无文件时，可直接加载一份内置 Excel 样本走完整校验入库流程</span>
            <button class="btn sm" type="button" data-load-demo>${icon("file-list-3-line")}加载演示样本</button>
          </div>` : ""}`;
      } else if (st.step === 1) {
        const okRows = st.checked.filter(x => !x.errs.length);
        const badRows = st.checked.filter(x => x.errs.length);
        body = `
          <div class="ex-sum ${badRows.length ? "has-err" : ""}">
            ${icon(badRows.length ? "error-warning-line" : "checkbox-circle-line")}
            <span class="grow">文件 <b>${esc(st.fileName)}</b> 共解析 <b>${st.checked.length}</b> 行：校验通过 <b style="color:var(--ok)">${okRows.length}</b> 行，异常 <b style="color:${badRows.length ? "var(--danger)" : "var(--fg-3)"}">${badRows.length}</b> 行</span>
            ${badRows.length ? `<button class="btn sm" type="button" data-dl-err>${icon("download-2-line")}下载异常修正表</button>` : ""}
          </div>
          <div class="ex-pv">
            <table class="tbl">
              <thead><tr><th>行号</th>${pvCols.map(c => `<th>${esc(c.label)}</th>`).join("")}<th>校验结果</th></tr></thead>
              <tbody>${st.checked.map(r => `<tr class="${r.errs.length ? "ex-bad" : ""}">
                <td class="num">${r.rowNo}</td>
                ${pvCols.map(c => `<td>${esc(r.data[c.key] || "—")}</td>`).join("")}
                <td>${r.errs.length ? tag(r.errs.join("；"), "danger") : tag("通过", "ok")}</td>
              </tr>`).join("")}</tbody>
            </table>
          </div>
          ${badRows.length ? `<label class="chk mt12"><input type="checkbox" data-drop-err ${st.dropErr ? "checked" : ""}>自动剔除 ${badRows.length} 条异常行，其余 ${okRows.length} 条校验通过数据继续导入</label>` : ""}`;
      } else {
        const valid = st.checked.filter(x => !x.errs.length);
        const bad = st.checked.filter(x => x.errs.length);
        body = `
          ${desc([
            ["导入模块", esc(opts.title || "Excel 批量导入")],
            ["源文件名", esc(st.fileName)],
            ["待入库记录", `<b class="num" style="color:var(--ok)">${valid.length}</b> 条`],
            ["已剔除异常", bad.length ? `<span class="num" style="color:var(--danger)">${bad.length} 条</span>` : "0 条"],
            ["模板字段", `${cols.length} 项（已按字段名自动映射）`],
            ["写入方式", "增量入库并同步刷新统计与审计日志"]
          ], 2)}
          <div class="mt12 muted" style="font-size:12px;">${icon("information-line")} 确认后将立即写入当前模块业务台账，可在系统管理「三员与审计」中追溯本次导入批次。</div>`;
      }

      const okCount = st.checked.filter(x => !x.errs.length).length;
      const canCommit = okCount > 0 && (st.dropErr || okCount === st.checked.length);
      el.innerHTML = `${steps(stLabels)}<div class="mt16">${body}</div>
        <div class="row between mt16" style="padding-top:12px;border-top:1px solid var(--line-2);">
          <div>${st.step > 0 ? `<button class="btn" type="button" data-prev>上一步</button>` : `<button class="btn" type="button" data-cancel>取消</button>`}</div>
          <div class="row" style="gap:8px;">
            ${st.step === 0 ? `<button class="btn primary" type="button" data-next ${st.rawRows.length ? "" : "disabled"}>下一步：校验数据</button>` : ""}
            ${st.step === 1 ? `<button class="btn primary" type="button" data-next ${canCommit ? "" : "disabled"}>下一步：确认导入（${okCount} 条）</button>` : ""}
            ${st.step === 2 ? `<button class="btn primary" type="button" data-commit>${icon("check-line")}确认入库（${okCount} 条）</button>` : ""}
          </div>
        </div>`;

      const fileIn = el.querySelector("[data-file-in]");
      const dropZone = el.querySelector("[data-drop]");
      if (dropZone && fileIn) {
        const handleFile = async file => {
          if (!file) return;
          try {
            const grid = await parseSpreadsheetFile(file);
            const objs = mapGridToObjects(grid, cols);
            if (!objs.length) { toast("未解析到有效数据行，请先下载标准模板填写后再上传", "warn"); return; }
            st.fileName = file.name;
            st.rawRows = objs;
            if (opts.readExtra) st.extra = opts.readExtra(el);
            toast(`已解析《${file.name}》共 ${objs.length} 行`, "ok");
            render(el);
          } catch (err) {
            toast("文件解析失败，请使用标准 .xls / .xlsx / .csv 模板", "danger");
          }
        };
        dropZone.onclick = () => fileIn.click();
        fileIn.onchange = () => handleFile(fileIn.files && fileIn.files[0]);
        dropZone.ondragover = e => { e.preventDefault(); dropZone.classList.add("over"); };
        dropZone.ondragleave = () => dropZone.classList.remove("over");
        dropZone.ondrop = e => { e.preventDefault(); dropZone.classList.remove("over"); handleFile(e.dataTransfer && e.dataTransfer.files[0]); };
      }

      const dlBtn = el.querySelector("[data-dl-tpl]");
      if (dlBtn) dlBtn.onclick = () => {
        const pScope = window.PC && PC.perm && PC.perm.current();
        const scopeHint = pScope && pScope.level !== "school" ? `【权限范围：仅限 ${pScope.label}】` : "";
        downloadExcelTemplate({
          fileName: opts.fileName,
          sheetTitle: (opts.sheetTitle || `河源理工学校智慧校园 · ${opts.fileName || "数据导入模板"}（请从第 3 行起填写，标 * 为必填项）`) + scopeHint,
          columns: cols,
          samples: typeof opts.templateSamples === "function" ? opts.templateSamples() : (opts.templateSamples || []),
          onDownload: opts.onTemplateDownload
        });
      };

      const demoBtn = el.querySelector("[data-load-demo]");
      if (demoBtn) demoBtn.onclick = () => {
        if (opts.readExtra) st.extra = opts.readExtra(el);
        st.rawRows = typeof opts.demoRows === "function" ? opts.demoRows(st.extra) : (opts.demoRows || []);
        st.fileName = opts.demoFileName || ((opts.fileName || "导入样本") + "_演示样本.xlsx");
        toast(`已加载演示文件《${st.fileName}》（${st.rawRows.length} 行）`, "ok");
        render(el);
      };

      const dlErr = el.querySelector("[data-dl-err]");
      if (dlErr) dlErr.onclick = () => {
        const bad = st.checked.filter(x => x.errs.length).map(x => ({ ...x.data, __err: x.errs.join("；") }));
        const errCols = cols.concat([{ key: "__err", label: "异常原因", width: 220 }]);
        const xml = buildExcelXml({ sheetTitle: `${opts.fileName || "数据"} · 异常行修正清单（修改后可重新上传）`, columns: errCols, rows: bad, includeGuide: false });
        triggerDownload(xml, `${opts.fileName || "导入"}_异常修正清单.xls`);
        toast(`已导出 ${bad.length} 条异常修正清单`, "info");
      };

      const dropChk = el.querySelector("[data-drop-err]");
      if (dropChk) dropChk.onchange = () => { st.dropErr = dropChk.checked; render(el); };

      const prevBtn = el.querySelector("[data-prev]");
      if (prevBtn) prevBtn.onclick = () => { st.step--; render(el); };
      const cancelBtn = el.querySelector("[data-cancel]");
      if (cancelBtn) cancelBtn.onclick = () => d.close();
      const nextBtn = el.querySelector("[data-next]");
      if (nextBtn) nextBtn.onclick = () => {
        if (st.step === 0) {
          if (opts.readExtra) st.extra = opts.readExtra(el);
          runValidate();
        }
        st.step++; render(el);
      };
      const commitBtn = el.querySelector("[data-commit]");
      if (commitBtn) commitBtn.onclick = () => {
        const validRows = st.checked.filter(x => !x.errs.length).map(x => x.data);
        const badCount = st.checked.length - validRows.length;
        const msg = opts.onCommit && opts.onCommit(validRows, { fileName: st.fileName, badCount, extra: st.extra });
        toast(typeof msg === "string" ? msg : `成功导入 ${validRows.length} 条数据${badCount ? `（已跳过 ${badCount} 条异常行）` : ""}`, "ok");
        d.close();
      };
    }
    return d;
  }

  // =========================================================
  // 全局可搜索 + 多选选择器引擎（自动增强全站 <select class="select">）
  // 兼容原生 select.value / change 事件，支持搜索、芯片标签、全选当前、清空与单/多选切换
  // =========================================================
  style("ui-combo", `
    .ui-cb-native { position:absolute !important; width:1px !important; height:1px !important; opacity:0 !important; pointer-events:none !important; margin:0 !important; padding:0 !important; border:0 !important; overflow:hidden !important; }
    .ui-cb { position:relative; display:inline-flex; align-items:center; flex-wrap:wrap; gap:4px; min-height:32px; padding:3px 26px 3px 8px; border:1px solid var(--line); border-radius:var(--r-pc, 4px); background:#fff; color:var(--fg); font-size:13px; cursor:pointer; box-sizing:border-box; transition:border-color .15s, box-shadow .15s; vertical-align:middle; user-select:none; }
    .ui-cb:hover { border-color:var(--brand-300, #8BA7CC); }
    .ui-cb.open { border-color:var(--brand); box-shadow:0 0 0 2px rgba(27,75,138,.12); }
    .form .fi .ui-cb { width:100%; min-height:34px; padding:4px 28px 4px 8px; }
    .ui-cb.compact { flex-wrap:nowrap; white-space:nowrap; overflow:hidden; height:32px; min-height:32px; padding:2px 24px 2px 8px; }
    .ui-cb-ph { color:var(--fg-4, #94a3b8); font-size:12.5px; overflow:hidden; text-overflow:ellipsis; white-space:nowrap; }
    .ui-cb-val { overflow:hidden; text-overflow:ellipsis; white-space:nowrap; font-size:13px; color:var(--fg); }
    .ui-cb-chip { display:inline-flex; align-items:center; gap:3px; max-width:190px; padding:1px 6px; border-radius:4px; background:var(--brand-50, #eff6ff); border:1px solid var(--brand-200, #bfdbfe); color:var(--brand, #1b4b8a); font-size:12px; line-height:18px; }
    .ui-cb-chip > span { overflow:hidden; text-overflow:ellipsis; white-space:nowrap; }
    .ui-cb-chip .ui-cb-x { display:inline-flex; align-items:center; justify-content:center; width:14px; height:14px; border-radius:50%; font-style:normal; font-size:12px; line-height:1; color:var(--brand); opacity:.7; cursor:pointer; }
    .ui-cb-chip .ui-cb-x:hover { opacity:1; background:rgba(27,75,138,.14); }
    .ui-cb-more { display:inline-flex; align-items:center; padding:1px 5px; border-radius:4px; background:var(--surface-2, #f1f5f9); color:var(--fg-2); font-size:11.5px; font-weight:600; flex:none; }
    .ui-cb-arr { position:absolute; right:7px; top:50%; transform:translateY(-50%); display:inline-flex; color:var(--fg-3); pointer-events:none; transition:transform .15s; }
    .ui-cb-arr .ico { width:14px; height:14px; }
    .ui-cb.open .ui-cb-arr { transform:translateY(-50%) rotate(180deg); color:var(--brand); }
    .ui-cb-pop { position:fixed; z-index:12000; background:#fff; border:1px solid var(--line); border-radius:8px; box-shadow:0 12px 32px rgba(15,23,42,.18); min-width:236px; max-width:440px; overflow:hidden; }
    @keyframes uiCbIn { from { opacity:0; transform:translateY(-4px); } to { opacity:1; transform:translateY(0); } }
    .ui-cb-hd { display:flex; align-items:center; gap:6px; padding:8px 10px; border-bottom:1px solid var(--line-2, #eef1f5); background:var(--surface-2, #f8fafc); }
    .ui-cb-hd .ico { width:14px; height:14px; color:var(--fg-3); flex:none; }
    .ui-cb-q { flex:1; min-width:0; border:0; outline:0; background:transparent; font-size:13px; color:var(--fg); }
    .ui-cb-q::placeholder { color:var(--fg-4, #94a3b8); }
    .ui-cb-qclr { border:0; background:transparent; color:var(--fg-3); cursor:pointer; padding:2px; display:inline-flex; }
    .ui-cb-bar { display:flex; align-items:center; justify-content:space-between; gap:8px; padding:6px 10px; border-bottom:1px solid var(--line-2, #eef1f5); font-size:12px; color:var(--fg-3); background:#fff; }
    .ui-cb-bar-acts { display:flex; align-items:center; gap:6px; }
    .ui-cb-mbtn { border:1px solid var(--line); background:#fff; color:var(--fg-2); border-radius:4px; padding:2px 7px; font-size:11.5px; cursor:pointer; line-height:18px; }
    .ui-cb-mbtn:hover { border-color:var(--brand); color:var(--brand); }
    .ui-cb-mbtn.on { background:var(--brand-50, #eff6ff); border-color:var(--brand); color:var(--brand); font-weight:600; }
    .ui-cb-mbtn.pri { background:var(--brand); border-color:var(--brand); color:#fff; }
    .ui-cb-mbtn.pri:hover { opacity:.92; color:#fff; }
    .ui-cb-list { max-height:244px; overflow-y:auto; padding:4px; }
    .ui-cb-opt { display:flex; align-items:center; gap:8px; padding:7px 8px; border-radius:5px; font-size:13px; color:var(--fg); cursor:pointer; line-height:1.35; }
    .ui-cb-opt:hover { background:var(--surface-2, #f1f5f9); }
    .ui-cb-opt.sel { background:var(--brand-50, #eff6ff); color:var(--brand); font-weight:500; }
    .ui-cb-chk { width:15px; height:15px; border-radius:3px; border:1.5px solid var(--line, #cbd5e1); display:inline-flex; align-items:center; justify-content:center; flex:none; background:#fff; transition:all .12s; }
    .ui-cb-opt.sel .ui-cb-chk { background:var(--brand); border-color:var(--brand); color:#fff; }
    .ui-cb-chk .ico { width:11px; height:11px; }
    .ui-cb-lbl { flex:1; min-width:0; word-break:break-word; }
    .ui-cb-lbl mark { background:#fef08a; color:inherit; padding:0 1px; border-radius:2px; }
    .ui-cb-empty { padding:22px 12px; text-align:center; color:var(--fg-4, #94a3b8); font-size:12.5px; }
  `);

  let activePop = null;
  function closeCombo() {
    if (!activePop) return;
    const { pop, box, onDoc, onKey } = activePop;
    pop.remove();
    if (box) box.classList.remove("open");
    document.removeEventListener("mousedown", onDoc, true);
    document.removeEventListener("keydown", onKey, true);
    activePop = null;
  }

  function skipSelect(sel) {
    if (!sel || sel.tagName !== "SELECT") return true;
    if (sel.hasAttribute("data-native") || sel.classList.contains("no-combo")) return true;
    if (sel.hasAttribute("data-size") || sel.hasAttribute("data-persona") || sel.hasAttribute("data-sl") || sel.hasAttribute("data-sd") || sel.hasAttribute("data-sc") || sel.hasAttribute("data-week")) return true;
    if (sel.closest(".mp-shell, .mp-phone, .ck-root")) return true;
    return false;
  }

  function readOpts(sel) {
    const seen = new Set();
    const out = [];
    Array.from(sel.options).forEach(o => {
      if (o.value === "" || seen.has(o.value)) return;
      seen.add(o.value);
      out.push({ value: o.value, label: o.textContent.trim() || o.value });
    });
    return out;
  }

  function getValues(sel) {
    if (!sel) return [];
    if (Array.isArray(sel._cbVals)) return sel._cbVals.filter(v => v !== "");
    if (sel.multiple) return Array.from(sel.selectedOptions).map(o => o.value).filter(v => v !== "");
    return sel.value ? [sel.value] : [];
  }

  function setValues(sel, vals, silent) {
    if (!sel) return;
    const clean = (Array.isArray(vals) ? vals : (vals ? [vals] : [])).map(String).filter(v => v !== "");
    sel._cbVals = clean;
    if (sel.multiple || clean.length > 1) {
      if (clean.length > 1 && !sel.multiple) sel.dataset.cbMultiActive = "1";
      Array.from(sel.options).forEach(o => { o.selected = clean.includes(o.value); });
      if (!sel.multiple) sel.value = clean[0] || "";
    } else {
      Array.from(sel.options).forEach(o => { o.selected = (clean[0] != null && o.value === clean[0]); });
      sel.value = clean[0] || "";
    }
    if (sel._cbRender) sel._cbRender();
    if (!silent) {
      sel._cbEmitting = true;
      sel.dispatchEvent(new Event("change", { bubbles: true }));
      sel._cbEmitting = false;
    }
  }

  function syncCombo(sel) {
    if (!sel || !sel._cbRender) return;
    sel._cbVals = sel.multiple
      ? Array.from(sel.selectedOptions).map(o => o.value).filter(v => v !== "")
      : (sel.value ? [sel.value] : []);
    sel._cbRender();
  }

  function highlight(label, q) {
    if (!q) return esc(label);
    const idx = label.toLowerCase().indexOf(q.toLowerCase());
    if (idx < 0) return esc(label);
    return esc(label.slice(0, idx)) + "<mark>" + esc(label.slice(idx, idx + q.length)) + "</mark>" + esc(label.slice(idx + q.length));
  }

  function enhanceOne(sel) {
    if (sel._cbEnhanced || skipSelect(sel)) return;
    sel._cbEnhanced = true;

    const isCompact = sel.dataset.compact === "1" || !!sel.closest(".filters, .fe-top-filter, .card-hd, .tbl-toolbar, .pc-bar");
    const allowMulti = sel.dataset.singleOnly !== "1";
    let multiMode = sel.multiple || sel.dataset.multi === "1";

    // 初始化当前选中值
    sel._cbVals = sel.multiple
      ? Array.from(sel.selectedOptions).map(o => o.value).filter(v => v !== "")
      : (sel.value ? [sel.value] : []);

    // 读取原始空选项或 data-ph 作为占位文案
    const emptyOpt = Array.from(sel.options).find(o => o.value === "");
    const placeholder = sel.dataset.ph || (emptyOpt ? emptyOpt.textContent.trim() : "") || (multiMode ? "搜索并多选..." : "搜索或选择...");

    const box = document.createElement("div");
    box.className = "ui-cb" + (isCompact ? " compact" : "");
    box.tabIndex = 0;
    if (sel.style.width && !sel.closest(".form .fi")) {
      box.style.minWidth = sel.style.width;
      if (isCompact) box.style.width = sel.style.width;
    }
    sel.classList.add("ui-cb-native");
    sel.insertAdjacentElement("afterend", box);

    const renderTrigger = () => {
      const opts = readOpts(sel);
      const optMap = new Map(opts.map(o => [o.value, o.label]));
      const vals = (sel._cbVals || []).filter(v => optMap.has(v));
      if (vals.length !== (sel._cbVals || []).length) sel._cbVals = vals;

      let inner = "";
      if (!vals.length) {
        inner = `<span class="ui-cb-ph">${esc(placeholder)}</span>`;
      } else if (!multiMode && vals.length === 1) {
        inner = `<span class="ui-cb-val" title="${esc(optMap.get(vals[0]))}">${esc(optMap.get(vals[0]))}</span>`;
      } else if (isCompact) {
        const first = optMap.get(vals[0]) || vals[0];
        inner = `<span class="ui-cb-chip" title="${esc(vals.map(v => optMap.get(v) || v).join("、"))}"><span>${esc(first)}</span><i class="ui-cb-x" data-rm="${esc(vals[0])}">×</i></span>` +
          (vals.length > 1 ? `<span class="ui-cb-more">+${vals.length - 1}</span>` : "");
      } else {
        const maxShow = 6;
        inner = vals.slice(0, maxShow).map(v => `<span class="ui-cb-chip" title="${esc(optMap.get(v) || v)}"><span>${esc(optMap.get(v) || v)}</span><i class="ui-cb-x" data-rm="${esc(v)}">×</i></span>`).join("") +
          (vals.length > maxShow ? `<span class="ui-cb-more">共 ${vals.length} 项</span>` : "");
      }
      box.innerHTML = `${inner}<span class="ui-cb-arr">${icon("arrow-down-s-line")}</span>`;
    };
    sel._cbRender = renderTrigger;
    renderTrigger();

    const openPop = () => {
      if (activePop && activePop.sel === sel) { closeCombo(); return; }
      closeCombo();
      box.classList.add("open");

      const pop = document.createElement("div");
      pop.className = "ui-cb-pop";
      let q = "";

      const positionPop = () => {
        const r = box.getBoundingClientRect();
        const w = Math.max(r.width, 250);
        pop.style.width = Math.min(w, 420) + "px";
        const popH = pop.offsetHeight || 310;
        const spaceBelow = window.innerHeight - r.bottom - 8;
        const top = (spaceBelow >= popH || spaceBelow >= r.top) ? (r.bottom + 4) : Math.max(8, r.top - popH - 4);
        const left = Math.min(Math.max(8, r.left), window.innerWidth - Math.min(w, 420) - 8);
        pop.style.top = top + "px";
        pop.style.left = left + "px";
      };

      const updateBarAndMarks = () => {
        const opts = readOpts(sel);
        const kw = q.trim().toLowerCase();
        const shownN = pop.querySelectorAll(".ui-cb-opt").length;
        const curSet = new Set(sel._cbVals || []);
        const barEl = pop.querySelector(".ui-cb-bar");
        barEl.innerHTML = `<span>${curSet.size ? `已选 <b class="num">${curSet.size}</b> / ${opts.length}` : `共 ${opts.length} 项${kw ? ` · 匹配 ${shownN}` : ""}`}</span>
          <div class="ui-cb-bar-acts">
            ${multiMode ? `<button type="button" class="ui-cb-mbtn" data-all>全选当前</button><button type="button" class="ui-cb-mbtn" data-clr>清空</button><button type="button" class="ui-cb-mbtn pri" data-ok>确定</button>`
              : `${curSet.size && emptyOpt ? `<button type="button" class="ui-cb-mbtn" data-clr>清空</button>` : ""}${allowMulti ? `<button type="button" class="ui-cb-mbtn" data-tog-multi title="开启后可勾选多项">多选</button>` : ""}`}
          </div>`;
        pop.querySelectorAll(".ui-cb-opt").forEach(el => {
          const on = curSet.has(el.dataset.v);
          el.classList.toggle("sel", on);
          const chk = el.querySelector(".ui-cb-chk");
          if (chk) chk.innerHTML = on ? icon("check-line") : "";
        });
        positionPop();
      };

      const renderPop = () => {
        const opts = readOpts(sel);
        const kw = q.trim().toLowerCase();
        const shown = kw ? opts.filter(o => o.label.toLowerCase().includes(kw) || o.value.toLowerCase().includes(kw)) : opts;
        const curSet = new Set(sel._cbVals || []);

        const listEl = pop.querySelector(".ui-cb-list");
        const clrBtn = pop.querySelector(".ui-cb-qclr");
        if (clrBtn) clrBtn.style.display = q ? "inline-flex" : "none";

        listEl.innerHTML = shown.length
          ? shown.map(o => {
            const on = curSet.has(o.value);
            return `<div class="ui-cb-opt ${on ? "sel" : ""}" data-v="${esc(o.value)}">
              ${multiMode ? `<span class="ui-cb-chk">${on ? icon("check-line") : ""}</span>` : ""}
              <span class="ui-cb-lbl">${highlight(o.label, q.trim())}</span>
              ${!multiMode && on ? icon("check-line") : ""}
            </div>`;
          }).join("")
          : `<div class="ui-cb-empty">未找到包含“${esc(q)}”的选项</div>`;
        updateBarAndMarks();
      };

      pop.innerHTML = `
        <div class="ui-cb-hd">${icon("search-line")}<input class="ui-cb-q" placeholder="搜索关键词（姓名 / 学号 / 编号 / 名称）..." autocomplete="off"><button type="button" class="ui-cb-qclr" style="display:none">${icon("close-line")}</button></div>
        <div class="ui-cb-bar"></div>
        <div class="ui-cb-list"></div>`;

      document.body.appendChild(pop);
      renderPop();
      positionPop();
      const inp = pop.querySelector(".ui-cb-q");
      setTimeout(() => inp && inp.focus(), 10);

      inp.addEventListener("input", () => { q = inp.value; renderPop(); positionPop(); });
      pop.addEventListener("click", e => {
        e.stopPropagation();
        if (e.target.closest(".ui-cb-qclr")) { q = ""; inp.value = ""; renderPop(); inp.focus(); return; }
        if (e.target.closest("[data-ok]")) { closeCombo(); return; }
        if (e.target.closest("[data-tog-multi]")) { multiMode = true; renderPop(); renderTrigger(); positionPop(); return; }
        if (e.target.closest("[data-clr]")) { setValues(sel, []); updateBarAndMarks(); return; }
        if (e.target.closest("[data-all]")) {
          const opts = readOpts(sel);
          const kw = q.trim().toLowerCase();
          const shown = kw ? opts.filter(o => o.label.toLowerCase().includes(kw) || o.value.toLowerCase().includes(kw)) : opts;
          const next = new Set(sel._cbVals || []);
          shown.forEach(o => next.add(o.value));
          setValues(sel, Array.from(next));
          updateBarAndMarks();
          return;
        }
        const opt = e.target.closest(".ui-cb-opt");
        if (!opt) return;
        const val = opt.dataset.v;
        if (multiMode) {
          const next = new Set(sel._cbVals || []);
          if (next.has(val)) next.delete(val); else next.add(val);
          setValues(sel, Array.from(next));
          updateBarAndMarks();
        } else {
          setValues(sel, [val]);
          closeCombo();
        }
      });

      const onDoc = e => { if (!pop.contains(e.target) && !box.contains(e.target)) closeCombo(); };
      const onKey = e => { if (e.key === "Escape") closeCombo(); };
      document.addEventListener("mousedown", onDoc, true);
      document.addEventListener("keydown", onKey, true);
      activePop = { pop, box, sel, onDoc, onKey };
    };

    box.addEventListener("click", e => {
      const rm = e.target.closest("[data-rm]");
      if (rm) {
        e.stopPropagation();
        const v = rm.dataset.rm;
        setValues(sel, (sel._cbVals || []).filter(x => x !== v));
        if (activePop && activePop.sel === sel) closeCombo();
        return;
      }
      openPop();
    });
    box.addEventListener("keydown", e => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); openPop(); } });

    // 监听外部脚本修改 select 值或动态重写 option
    sel.addEventListener("change", () => { if (!sel._cbEmitting) syncCombo(sel); });
    const mo = new MutationObserver(() => {
      if (!sel.isConnected) { mo.disconnect(); return; }
      syncCombo(sel);
    });
    mo.observe(sel, { childList: true });
  }

  function enhanceSelects(root = document) {
    if (!root || !root.querySelectorAll) return;
    if (root.tagName === "SELECT") { enhanceOne(root); return; }
    root.querySelectorAll("select.select").forEach(enhanceOne);
  }

  // 全局自动监听动态挂载的新 <select class="select">
  if (typeof MutationObserver !== "undefined") {
    let pending = false;
    const bodyMo = new MutationObserver(muts => {
      if (pending) return;
      for (const m of muts) {
        if (m.addedNodes && m.addedNodes.length) {
          pending = true;
          queueMicrotask(() => { pending = false; enhanceSelects(document); });
          break;
        }
      }
    });
    const startObs = () => { if (document.body) { enhanceSelects(document); bodyMo.observe(document.body, { childList: true, subtree: true }); } };
    if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", startObs);
    else startObs();
  }

  window.UI = { $, $$, esc, icon, emblem, on, toast, drawer, modal, confirm, tag, ext, dot, kpis, steps, timeline, desc, progress, card, empty, tabs, table, ops, form, readForm, chart, style, downloadExcelTemplate, exportExcel, excelImport, getValues, setValues, syncCombo, enhanceSelects, closeCombo };
})();
