/* =========================================================
   PC · 门户与融媒 CMS（9 大强可控页面 + 2 个兼容别名）：
     cms/layout   首页装修与皮肤（含兼容别名 cms/banners）
     cms/nav      栏目与导航树（7 大一级 + 17 二级 + 停更预警）
     cms/articles 新闻与公示（覆盖 6 大栏目 / 定时 / 过期下架 / 封面 / 一稿四发）
     cms/review   三审三校
     cms/topics   专题专栏建站（30 秒新建专题，实时联动官网）
     cms/media    宣传片与大屏总控（打通门户影音 ↔ 展厅大屏）
     cms/depts    专业部与办事指南（含兼容别名 cms/guides）
     cms/channels 快速通道与站点配置（9 大系统 SSO + 站点全局参数 + 友链）
     cms/vr-ai    VR 与 AI 知识库
   - 共享数据：DOMAIN.PORTAL、DOMAIN.SCREEN、DOMAIN.NOTICES、DATA.DEPTS
   - 写操作：改数据 → STORE.log → STORE.emit("cms:update") / STORE.emit("screen:update")
   ========================================================= */
(function () {
  "use strict";
  const { $, $$, icon, esc, tag, kpis, card, table, ops, drawer, modal, confirm, desc, timeline, steps, form, readForm, toast, tabs, empty, on } = UI;
  const { SCHOOL, DEPTS, OFFICES, CLASSES, TODAY, fmtDate, fmt, pad } = DATA;
  const P = DOMAIN.PORTAL;
  const SCR = DOMAIN.SCREEN;

  UI.style("cms", `
    .cms-ch-group { display: flex; flex-wrap: wrap; gap: 14px; padding: 8px 12px; border: 1px solid var(--line); border-radius: var(--r-pc); background: var(--surface-2); }
    .cms-scan-bar { display: flex; align-items: center; justify-content: space-between; gap: 12px; padding: 10px 14px; border-radius: var(--r-pc); border: 1px solid var(--line-2); background: var(--surface-2); font-size: 13px; }
    .cms-scan-bar.ok { border-color: #CDE6D7; background: var(--ok-50); color: var(--ok); }
    .cms-scan-bar.warn { border-color: #F0E0B4; background: var(--warn-50); color: var(--warn); }
    .cms-scan-bar.danger { border-color: #F1CCC8; background: var(--danger-50); color: var(--danger); }
    .cms-scan-list { margin: 8px 0 0; padding: 0; list-style: none; display: flex; flex-direction: column; gap: 6px; font-size: 12px; color: var(--fg-2); }
    .cms-scan-list li { display: flex; align-items: center; gap: 8px; padding: 6px 10px; background: var(--surface); border: 1px solid var(--line-2); border-radius: var(--r-pc); }
    .cms-art-box { border: 1px solid var(--line-2); border-radius: var(--r-pc); padding: 18px 20px; background: var(--surface); }
    .cms-art-box h3 { margin: 0 0 8px; font-size: 18px; color: var(--brand-deep); line-height: 1.45; }
    .cms-art-meta { display: flex; flex-wrap: wrap; gap: 14px; font-size: 12px; color: var(--fg-3); padding-bottom: 12px; margin-bottom: 14px; border-bottom: 1px dashed var(--line); }
    .cms-art-sum { padding: 10px 12px; background: var(--surface-2); border-left: 3px solid var(--brand-400); color: var(--fg-2); font-size: 13px; margin-bottom: 14px; line-height: 1.7; }
    .cms-art-body { font-size: 14px; line-height: 1.9; color: var(--fg); white-space: pre-wrap; }
    .cms-art-cover { width: 100%; max-height: 220px; object-fit: cover; border-radius: var(--r-pc); margin-bottom: 14px; border: 1px solid var(--line-2); display: block; }
    .cms-slide-thumb { width: 112px; height: 60px; border-radius: 3px; background: var(--brand-deep); overflow: hidden; display: flex; align-items: center; justify-content: center; flex: none; border: 1px solid var(--line-2); }
    .cms-slide-thumb img { width: 100%; height: 100%; object-fit: cover; display: block; }
    .cms-mini-thumb { width: 54px; height: 36px; border-radius: 3px; object-fit: cover; border: 1px solid var(--line-2); flex: none; display: block; }
    .cms-mv { width: 26px; height: 26px; font-size: 14px; border: 1px solid var(--line-2); background: var(--surface); }
    .cms-mv[disabled] { opacity: .35; cursor: not-allowed; }
    .cms-dept-list { display: flex; flex-direction: column; gap: 12px; }
    .cms-dept-card { display: grid; grid-template-columns: minmax(0, 1.1fr) minmax(0, 1.3fr); border: 1px solid var(--line-2); border-radius: var(--r-pc); background: var(--surface); box-shadow: var(--shadow-1); overflow: hidden; }
    .cms-dept-left { padding: 16px 18px; border-right: 1px solid var(--line-2); display: flex; flex-direction: column; gap: 10px; }
    .cms-dept-right { padding: 14px 18px; background: var(--surface-2); display: flex; flex-direction: column; gap: 10px; }
    .cms-dept-intro { font-size: 13px; color: var(--fg-2); line-height: 1.75; margin: 0; }
    .cms-sync-note { display: flex; align-items: center; gap: 6px; padding: 6px 10px; border-radius: var(--r-pc); background: var(--brand-50); border: 1px solid var(--brand-100); color: var(--brand); font-size: 12px; }
    .cms-major-tags { display: flex; flex-wrap: wrap; gap: 6px; }
    .cms-major-pill { display: inline-flex; align-items: center; gap: 6px; padding: 4px 8px; background: var(--surface); border: 1px solid var(--line-2); border-radius: var(--r-pc); font-size: 12px; }
    .cms-major-pill small { color: var(--fg-3); font-family: var(--font-num); }
    .cms-drawer-split { display: grid; grid-template-columns: minmax(0, 1fr) minmax(0, 1fr); gap: 16px; align-items: start; }
    .cms-guide-hd { display: flex; align-items: center; justify-content: space-between; gap: 12px; padding: 14px 16px; border-bottom: 1px solid var(--line-2); background: var(--surface-2); }
    .cms-guide-ico { width: 40px; height: 40px; border-radius: var(--r-pc); background: var(--brand-50); color: var(--brand); display: grid; place-items: center; font-size: 20px; flex: none; }
    .cms-miss-grid { display: flex; flex-wrap: wrap; gap: 8px; }
    .cms-miss-item { display: inline-flex; align-items: center; gap: 8px; padding: 6px 10px; border: 1px solid #F7D6B8; background: var(--accent-50); border-radius: var(--r-pc); font-size: 12px; color: var(--fg); }
    .cms-miss-item b { color: var(--accent-600); font-family: var(--font-num); }
    .cms-qa-test { display: flex; gap: 8px; align-items: center; flex-wrap: wrap; padding: 12px 16px; border-bottom: 1px solid var(--line-2); background: var(--surface-2); }
    .cms-qa-res { padding: 10px 14px; border-bottom: 1px solid var(--line-2); background: var(--brand-50); font-size: 13px; color: var(--fg); line-height: 1.7; }
    .cms-kw-list { display: flex; flex-wrap: wrap; gap: 4px; }

    /* 首页装修与皮肤 */
    .cms-scene-grid { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 12px; }
    .cms-scene-card { border: 1px solid var(--line); border-radius: var(--r-pc); padding: 14px 16px; background: var(--surface); cursor: pointer; text-align: left; display: flex; flex-direction: column; gap: 8px; transition: border-color .15s, box-shadow .15s, background .15s; position: relative; }
    .cms-scene-card:hover { border-color: var(--brand-400); }
    .cms-scene-card.on { border-color: var(--brand); background: var(--brand-50); box-shadow: 0 0 0 2px var(--brand-100); }
    .cms-scene-card.festive.on { border-color: #9E1B22; background: #FDF3F2; box-shadow: 0 0 0 2px #F4D5D3; }
    .cms-scene-card.enroll.on { border-color: var(--accent); background: var(--accent-50); box-shadow: 0 0 0 2px #FADAC0; }
    .cms-swatch { display: inline-flex; gap: 4px; align-items: center; }
    .cms-swatch i { width: 18px; height: 12px; border-radius: 2px; display: inline-block; border: 1px solid rgba(0,0,0,.08); }
    .cms-scene-title { font-size: 15px; font-weight: 600; color: var(--fg); display: flex; align-items: center; justify-content: space-between; gap: 8px; }
    .cms-scene-desc { font-size: 12px; color: var(--fg-2); line-height: 1.6; margin: 0; }
    .cms-layout-grid { display: grid; grid-template-columns: minmax(0, 1.35fr) minmax(280px, 0.85fr); gap: 12px; align-items: start; }
    .cms-floor-list { display: flex; flex-direction: column; gap: 8px; }
    .cms-floor-row { display: flex; align-items: center; gap: 12px; padding: 10px 12px; border: 1px solid var(--line-2); border-radius: var(--r-pc); background: var(--surface); transition: opacity .15s, border-color .15s; }
    .cms-floor-row:hover { border-color: var(--brand-200); }
    .cms-floor-row.off { opacity: .55; background: var(--surface-2); }
    .cms-floor-ord { width: 24px; height: 24px; border-radius: 3px; background: var(--brand-50); color: var(--brand); font-family: var(--font-num); font-weight: 600; font-size: 12px; display: grid; place-items: center; flex: none; }
    .cms-floor-row.off .cms-floor-ord { background: var(--muted-50); color: var(--fg-3); }
    .cms-wire { border: 1px solid var(--line); border-radius: 6px; overflow: hidden; background: #fff; box-shadow: var(--shadow-1); }
    .cms-wire-chrome { height: 22px; background: var(--surface-2); border-bottom: 1px solid var(--line-2); padding: 0 8px; display: flex; align-items: center; gap: 5px; font-size: 10px; color: var(--fg-3); }
    .cms-wire-chrome i { width: 6px; height: 6px; border-radius: 50%; background: var(--line); display: inline-block; }
    .cms-wire-hd { padding: 8px 10px; color: #fff; display: flex; align-items: center; justify-content: space-between; font-size: 11px; font-weight: 600; }
    .cms-wire-theme-default .cms-wire-hd { background: #1B4B8A; }
    .cms-wire-theme-enroll .cms-wire-hd { background: #1B4B8A; border-bottom: 2px solid #E8710A; }
    .cms-wire-theme-festive .cms-wire-hd { background: #9E1B22; border-bottom: 2px solid #D4A024; }
    .cms-wire-notice { padding: 4px 10px; font-size: 10px; font-weight: 500; display: flex; align-items: center; gap: 4px; background: #FDF1E6; color: #C95F05; border-bottom: 1px solid #F7D6B8; }
    .cms-wire-theme-festive .cms-wire-notice { background: #FDF3E2; color: #9E1B22; border-bottom-color: #EBC3C0; }
    .cms-wire-body { padding: 8px; display: flex; flex-direction: column; gap: 6px; background: #F6F8FB; max-height: 440px; overflow-y: auto; }
    .cms-wire-blk { border: 1px solid var(--line-2); border-radius: 3px; background: #fff; padding: 6px 8px; font-size: 11px; display: flex; align-items: center; justify-content: space-between; gap: 8px; }
    .cms-wire-blk.hero { height: 50px; color: #fff; border: 0; background: linear-gradient(95deg, #0F2E57 0%, #1B4B8A 70%, #3A6BA8 100%); }
    .cms-wire-theme-festive .cms-wire-blk.hero { background: linear-gradient(95deg, #6E1015 0%, #9E1B22 70%, #B88616 100%); }
    .cms-wire-blk.hi { border-left: 3px solid var(--accent); background: #FFFBF7; }
    .cms-wire-theme-festive .cms-wire-blk.hi { border-left-color: #D4A024; }
    .cms-wire-ft { padding: 7px 10px; background: #0A1F3C; color: #B9CBE3; font-size: 10px; text-align: center; }
    .cms-wire-theme-festive .cms-wire-ft { background: #4F0A0E; color: #FCE5A2; }
    .cms-float-bar { display: flex; align-items: center; gap: 10px; padding: 10px 14px; border-radius: var(--r-pc); background: var(--surface-2); border: 1px solid var(--line-2); margin-top: 12px; flex-wrap: wrap; }

    /* 专题卡片墙 */
    .cms-topic-grid { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 14px; }
    .cms-topic-card { border: 1px solid var(--line-2); border-radius: var(--r-pc); background: var(--surface); overflow: hidden; display: flex; flex-direction: column; box-shadow: var(--shadow-1); transition: border-color .15s; }
    .cms-topic-card:hover { border-color: var(--brand-400); }
    .cms-topic-card.off { opacity: .62; }
    .cms-topic-cover { position: relative; height: 128px; overflow: hidden; background: var(--brand-deep); }
    .cms-topic-cover img { width: 100%; height: 100%; object-fit: cover; display: block; }
    .cms-topic-cover::after { content: ""; position: absolute; inset: 0; background: linear-gradient(180deg, rgba(10,31,60,.15) 0%, rgba(10,31,60,.72) 100%); }
    .cms-topic-cover .cms-tc-top { position: absolute; left: 10px; right: 10px; top: 10px; z-index: 2; display: flex; justify-content: space-between; align-items: center; }
    .cms-topic-cover .cms-tc-bot { position: absolute; left: 12px; right: 12px; bottom: 10px; z-index: 2; color: #fff; font-size: 14px; font-weight: 600; line-height: 1.35; }
    .cms-topic-bd { padding: 12px 14px; display: flex; flex-direction: column; gap: 8px; flex: 1; }
    .cms-topic-desc { margin: 0; font-size: 12px; color: var(--fg-2); line-height: 1.65; display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden; }
    .cms-topic-ft { display: flex; align-items: center; justify-content: space-between; padding: 8px 14px; border-top: 1px solid var(--line-2); background: var(--surface-2); font-size: 12px; }

    /* 宣传片与大屏总控 */
    .cms-video-grid { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 14px; }
    .cms-video-card { border: 1px solid var(--line-2); border-radius: var(--r-pc); background: var(--surface); overflow: hidden; display: grid; grid-template-columns: 200px minmax(0, 1fr); box-shadow: var(--shadow-1); }
    .cms-video-card.def { border-color: var(--brand); box-shadow: 0 0 0 1px var(--brand-200); }
    .cms-video-thumb { position: relative; background: var(--brand-900); cursor: pointer; min-height: 136px; overflow: hidden; }
    .cms-video-thumb img { width: 100%; height: 100%; object-fit: cover; display: block; opacity: .88; transition: transform .25s; }
    .cms-video-thumb:hover img { transform: scale(1.04); }
    .cms-video-play { position: absolute; inset: 0; display: grid; place-items: center; background: rgba(10,31,60,.28); color: #fff; font-size: 36px; }
    .cms-video-dur { position: absolute; right: 8px; bottom: 8px; padding: 2px 6px; border-radius: 2px; background: rgba(10,31,60,.82); color: #fff; font-size: 11px; font-family: var(--font-num); }
    .cms-video-info { padding: 12px 14px; display: flex; flex-direction: column; gap: 6px; min-width: 0; }
    .cms-scheme-grid { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 12px; }
    .cms-scheme-card { border: 1px solid var(--line); border-radius: var(--r-pc); padding: 14px; background: var(--surface); cursor: pointer; text-align: left; display: flex; flex-direction: column; gap: 6px; }
    .cms-scheme-card:hover { border-color: var(--brand-400); }
    .cms-scheme-card.on { border-color: var(--brand); background: var(--brand-50); box-shadow: 0 0 0 2px var(--brand-100); }
    .cms-welcome-preview { padding: 12px 18px; border-radius: var(--r-pc); background: linear-gradient(90deg, #081A33 0%, #103261 50%, #081A33 100%); border: 1px solid #2A5B9A; color: #F9D877; display: flex; align-items: center; justify-content: center; gap: 10px; font-size: 15px; font-weight: 600; letter-spacing: 1px; text-align: center; }
    .cms-welcome-preview.off { opacity: .5; color: #8FA6C4; }
    .cms-gallery-grid { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 14px; }
    .cms-gal-card { border: 1px solid var(--line-2); border-radius: var(--r-pc); overflow: hidden; background: var(--surface); }
    .cms-gal-card img { width: 100%; height: 150px; object-fit: cover; display: block; cursor: pointer; }
    .cms-gal-card .bd { padding: 10px 12px; }

    /* 宣传片弹窗播放器 */
    .cms-vp-stage { position: relative; height: 320px; border-radius: var(--r-pc); overflow: hidden; background: #081A33; }
    .cms-vp-stage img { width: 100%; height: 100%; object-fit: cover; display: block; opacity: .88; transition: opacity .3s; }
    .cms-vp-overlay { position: absolute; inset: 0; background: linear-gradient(180deg, rgba(8,26,51,.3) 0%, rgba(8,26,51,.05) 45%, rgba(8,26,51,.88) 100%); display: flex; flex-direction: column; justify-content: space-between; padding: 16px 20px; color: #fff; }
    .cms-vp-cap h4 { margin: 0 0 6px; font-size: 18px; }
    .cms-vp-cap p { margin: 0; font-size: 13px; color: #DCE6F3; line-height: 1.7; }
    .cms-vp-ctrl { display: flex; align-items: center; gap: 8px; margin-top: 12px; flex-wrap: wrap; }
    .cms-vp-prog { flex: 1; min-width: 110px; height: 6px; background: rgba(255,255,255,.22); border-radius: 3px; overflow: hidden; }
    .cms-vp-prog i { display: block; height: 100%; background: var(--accent); transition: width .2s linear; }
    .cms-vp-abtn { height: 26px; padding: 0 8px; border-radius: 3px; border: 1px solid rgba(255,255,255,.28); background: rgba(8,26,51,.64); color: #B8CCE4; font-size: 11px; display: inline-flex; align-items: center; gap: 4px; white-space: nowrap; }
    .cms-vp-abtn:hover { color: #fff; border-color: rgba(255,255,255,.6); }
    .cms-vp-abtn.on { background: rgba(27,75,138,.88); border-color: #7CC0FF; color: #fff; }
    .cms-vp-asel { height: 26px; padding: 0 6px; border-radius: 3px; border: 1px solid rgba(255,255,255,.28); background: rgba(8,26,51,.78); color: #EAF2FC; font-size: 11px; outline: none; cursor: pointer; }
    .cms-vp-vpill { display: inline-flex; align-items: center; gap: 6px; padding: 2px 8px; border-radius: 12px; background: rgba(8,26,51,.72); border: 1px solid rgba(124,192,255,.38); font-size: 11px; color: #D2E8FF; }
    .cms-vp-wave { display: inline-flex; align-items: flex-end; gap: 2px; height: 10px; width: 14px; }
    .cms-vp-wave i { display: block; width: 2px; height: 3px; border-radius: 1px; background: #7CC0FF; }
    .cms-vp-wave.speaking i { background: #56E0A8; animation: cmsWave .75s ease-in-out infinite; }
    .cms-vp-wave.speaking i:nth-child(2) { animation-delay: .14s; }
    .cms-vp-wave.speaking i:nth-child(3) { animation-delay: .28s; }
    .cms-vp-wave.speaking i:nth-child(4) { animation-delay: .42s; }
    @keyframes cmsWave { 0%, 100% { height: 3px; } 50% { height: 10px; } }
    .cms-vp-chaps { display: grid; grid-template-columns: repeat(auto-fit, minmax(160px, 1fr)); gap: 8px; margin-top: 12px; }
    .cms-vp-chap { border: 1px solid var(--line-2); border-radius: var(--r-pc); padding: 8px 10px; background: var(--surface); text-align: left; font-size: 12px; display: flex; flex-direction: column; gap: 3px; }
    .cms-vp-chap.on { border-color: var(--brand); background: var(--brand-50); color: var(--brand-deep); }
    .cms-vp-chap small { font-family: var(--font-num); color: var(--fg-3); }

    /* 封面选择预览 */
    .cms-cover-prev { margin-top: 8px; height: 112px; border-radius: var(--r-pc); border: 1px solid var(--line-2); overflow: hidden; background: var(--surface-2); display: flex; align-items: center; justify-content: center; color: var(--fg-3); font-size: 12px; }
    .cms-cover-prev img { width: 100%; height: 100%; object-fit: cover; display: block; }
    .cms-nav-warn { display: inline-block; width: 7px; height: 7px; border-radius: 50%; background: var(--accent); margin-left: 4px; flex: none; }
  `);

  // ---------- 基础工具与字典 ----------
  let tick = 0;
  const actorName = () => (PC.persona && PC.persona().user) || DATA.PERSONS.officer.name;
  const actorRole = () => (PC.persona && PC.persona().role) || "党政办公室 · 宣传";
  const nowStr = () => fmtDate(new Date(TODAY.getTime() + (tick++) * 60000), true);
  const nowShort = () => nowStr().slice(5);
  const todayStr = () => fmtDate(TODAY);

  const CATS = ["新闻动态", "公示通知", "党群建设", "教学教研", "校园文化", "专业部动态"];
  const CHANNELS = ["门户官网", "微信小程序", "PC工作台", "展厅大屏"];
  const SOURCES = [...OFFICES, ...DEPTS.map(d => d.name)];
  const COVER_OPTIONS = [
    { value: "assets/campus-gate.jpg", label: "河源理工实景校门（campus-gate.jpg）" },
    { value: "assets/campus-lab.jpg", label: "智能制造实训车间（campus-lab.jpg）" },
    { value: "assets/campus-3d.jpg", label: "3D 校园航拍全景（campus-3d.jpg）" }
  ];
  const ART_COVER_OPTIONS = [{ value: "", label: "无封面图（纯文字列表）" }, ...COVER_OPTIONS];

  const ST_TAG = {
    "已发布": "ok",
    "待一审(部门)": "warn",
    "待二审(党政办)": "brand",
    "待三审(校领导)": "accent",
    "已退回": "danger",
    "已撤稿": ""
  };
  const CAT_TAG = {
    "新闻动态": "brand",
    "公示通知": "accent",
    "通知公告": "accent",
    "党群建设": "danger",
    "教学教研": "ok",
    "校园文化": "brand",
    "专业部动态": "ok",
    "系部动态": "ok"
  };
  const NAV_TYPES = [
    { value: "list", label: "列表栏目" },
    { value: "gallery", label: "图文影音" },
    { value: "single", label: "单页介绍" },
    { value: "link", label: "外部链接" },
    { value: "home", label: "站点首页" }
  ];
  const NAV_TYPE_LABEL = { list: "列表", gallery: "图文", single: "单页", link: "外链", home: "首页" };

  // 记录默认楼层模板（用于恢复默认）
  const DEFAULT_FLOORS = (P.floors || []).map(f => ({ id: f.id, enabled: f.enabled !== false, order: f.order }));

  // ---------- 种子数据补齐（保留 domain.js 14 篇核心稿件，补充退回样本与栏目更新时间） ----------
  (function seedCmsExtra() {
    if (P._cmsUpgraded) return;
    P._cmsUpgraded = true;
    const extras = [
      {
        id: "ART15", cat: "专业部动态", title: "电子信息专业部开展无人机操控与低空应用校企公开课",
        sum: "邀请河源高新区无人机研发工程师进课堂，演示多旋翼装调与航线巡检任务。",
        body: "11 月 25 日，电子信息专业部在实训楼 T305 无人机装调实训室举办校企公开课。企业工程师结合行业真实巡检案例，指导学生完成飞控参数整定与安全起降实操，进一步强化“岗课赛证”融通。",
        from: "电子信息专业部", author: "林*辉", date: "2026-11-25", img: "assets/campus-lab.jpg", status: "已发布", top: false,
        channels: ["门户官网", "微信小程序"],
        logs: ["11-25 10:15 投稿 · 电子信息专业部", "11-25 14:30 三审签发上线 · 分管校领导"]
      },
      {
        id: "ART16", cat: "校园文化", title: "艺术教育专业部举行幼儿保育与康养服务专业作品展",
        sum: "集中展示 2025 级学生手工教具、环境创设与智慧养老照护实训成果。",
        body: "展览在明德楼大厅举行，共展出幼儿玩教具设计、建筑装饰模型及服装工艺作品 120 余件，吸引了多家合作幼儿园与康养机构负责人到场观摩交流。",
        from: "艺术教育专业部", author: "黄*丽", date: "2026-11-22", img: "assets/campus-gate.jpg", status: "已发布", top: false,
        channels: ["门户官网"],
        logs: ["11-22 11:00 投稿 · 艺术教育专业部", "11-22 16:40 三审签发上线 · 分管校领导"]
      },
      {
        id: "ART17", cat: "专业部动态", title: "智能制造专业部数控车削周赛成绩通报（初稿）",
        sum: "拟通报 2025 级数控技术应用专业校内技能周赛获奖名单。",
        body: "本周智能制造专业部在 E101 数控车削实训室组织阶段技能考核，42 名参赛学生顺利完成零件加工与精度检测。",
        from: "智能制造专业部", author: "陈*国", date: "2026-12-02", status: "已退回", top: false,
        rejectReason: "获奖学生名单请做姓名脱敏或仅保留班级与名次，并补充指导教师核对签字。",
        channels: ["门户官网"],
        logs: [
          "12-02 15:10 投稿 · 智能制造专业部",
          "12-02 16:20 一审通过 · 智能制造专业部主任",
          "12-02 17:05 二审退回 · 党政办宣传干事：获奖学生名单请做姓名脱敏或仅保留班级与名次，并补充指导教师核对签字。"
        ]
      }
    ];
    extras.forEach(a => { if (!P.articles.some(x => x.id === a.id)) P.articles.push(a); });

    // 为导航树补齐类型、责任科室与最近更新日期（故意设 4 个子栏目超过 30 天未更新，以展示“停更预警”）
    const navDates = {
      home: "2026-12-04", about: "2026-11-20", news: "2026-12-03", party: "2026-11-27",
      admission: "2026-11-30", edu: "2026-11-22", culture: "2026-11-28",
      "about-intro": "2026-11-20", "about-leader": "2026-11-12", "about-honor": "2026-11-25",
      "about-history": "2026-10-12", "about-org": "2026-11-10", "about-fac": "2026-10-18", "about-contact": "2026-11-26",
      "news-campus": "2026-12-03", "news-notice": "2026-11-30", "news-dept": "2026-11-25",
      "party-work": "2026-11-27", "party-youth": "2026-11-21",
      "adm-guide": "2026-11-29", "adm-major": "2026-11-28", "adm-qa": "2026-12-01", "adm-grad": "2026-10-25",
      "edu-news": "2026-11-22", "edu-result": "2026-11-18", "edu-proj": "2026-10-20", "edu-dl": "2026-11-15",
      "cul-photo": "2026-11-28", "cul-role": "2026-11-22", "cul-video": "2026-12-02"
    };
    const childType = {
      "about-intro": "single", "about-leader": "single", "about-honor": "gallery", "about-history": "single",
      "about-org": "single", "about-fac": "gallery", "about-contact": "single",
      "cul-photo": "gallery", "cul-role": "gallery", "cul-video": "gallery"
    };
    (P.nav || []).forEach(n => {
      if (!n.updated) n.updated = navDates[n.key] || "2026-11-25";
      if (!n.type) n.type = "list";
      if (!n.owner) n.owner = "党政办公室";
      (n.children || []).forEach(c => {
        if (!c.updated) c.updated = navDates[c.key] || n.updated;
        if (!c.type) c.type = childType[c.key] || (n.type === "gallery" ? "gallery" : "list");
        if (!c.owner) c.owner = n.owner;
      });
    });
    (SCR.cameras || []).forEach(c => { if (c.enabled === undefined) c.enabled = true; });
  })();

  // 计算距今天数（用于栏目 30 天停更预警）
  function daysSince(dateStr) {
    if (!dateStr) return 0;
    const m = String(dateStr).match(/^(\d{4})-(\d{2})-(\d{2})/);
    if (!m) return 0;
    const d = new Date(+m[1], +m[2] - 1, +m[3]);
    return Math.max(0, Math.floor((TODAY.getTime() - d.getTime()) / 86400000));
  }
  function staleBadge(dateStr) {
    const days = daysSince(dateStr);
    if (days > 30) return tag(`停更 ${days} 天`, "warn");
    return tag("更新正常", "ok");
  }

  // 高频未命中词（待补充至 AI 知识库）
  const MISSED_QUERIES = [
    { id: "MQ01", term: "新生军训时间与着装要求", count: 42, keywords: "军训,新生军训,着装,迷彩服", draft: "新生入学教育及军训一般安排在开学第一周进行，时长 5–7 天，军训服装由学校统一规范配发；如因身体原因无法参训，可凭二级甲等以上医院证明向学生科申请见习。" },
    { id: "MQ02", term: "校车接送与公交路线", count: 36, keywords: "校车,公交,交通,怎么去,坐车,路线", draft: "学校位于河源市东环路大学城，市内多条公交线路直达校南门站；周末及节假日各县区学生可在小程序查看正规客运专线班次与发车时间。" },
    { id: "MQ03", term: "入学后能否申请转专业", count: 29, keywords: "转专业,换专业,调专业", draft: "全日制中职新生在第一学期期中可按《学籍管理规定》向教务科提交转专业申请，经转出、转入专业部考核同意且目标专业有学位余额后办理；3+4 中本贯通与三二分段原则上不得跨类别转专业。" },
    { id: "MQ04", term: "高职高考（3+证书）升学率", count: 24, keywords: "高职高考,3+证书,升学率,考大学,大专", draft: "学校高度重视学生多元发展，全日制中职毕业生可参加广东省春季高考（“3+专业技能课程证书”考试）升读全日制本专科院校，学校设立高职高考辅导班并配备骨干师资。" },
    { id: "MQ05", term: "食堂就餐与一卡通充值", count: 19, keywords: "食堂,吃饭,一卡通,饭卡,充值", draft: "校内设有学生食堂，菜品明码标价、营养均衡；学生可通过“河源理工智慧校园”小程序在线为一卡通充值、挂失及查询消费明细。" }
  ];

  // ---------- 敏感词与规范表述扫描引擎 ----------
  const SENSITIVE_RULES = [
    { word: "包就业", level: "danger", advice: "涉及招生违规承诺，建议改为“推荐对口实习就业”" },
    { word: "100%录取", level: "danger", advice: "涉及绝对化招生宣传，建议改为“按中考成绩择优录取”" },
    { word: "保过", level: "danger", advice: "涉及违规培训承诺，建议改为“规范化考前辅导”" },
    { word: "国家级第一", level: "warn", advice: "涉及极限用语，建议核对官方批文并客观表述" },
    { word: "全校最差", level: "warn", advice: "涉及不当贬损表述，建议改为客观情况说明" },
    { word: "绝对第一", level: "warn", advice: "涉及绝对化表述，建议改为客观事实说明" },
    { word: "彻底取代", level: "warn", advice: "建议改为“平稳升级迁移”" },
    { word: "内部机密", level: "danger", advice: "公开门户稿件禁止含内部涉密内容，请删改" },
    { word: "身份证号", level: "danger", advice: "公开发布稿件须严格隐去个人身份证号等敏感隐私信息" }
  ];
  function scanSensitive(text) {
    const clean = String(text || "");
    const hits = [];
    SENSITIVE_RULES.forEach(r => { if (clean.includes(r.word)) hits.push(r); });
    if (/\b\d{17}[\dXx]\b/.test(clean)) hits.push({ word: "疑似完整身份证号", level: "danger", advice: "门户公开发布前请进行隐私脱敏" });
    if (/\b1[3-9]\d{9}\b/.test(clean)) hits.push({ word: "疑似未脱敏个人手机号", level: "warn", advice: "建议改为办公座机或脱敏显示（如 138****6215）" });
    return { pass: hits.length === 0, hasDanger: hits.some(h => h.level === "danger"), hits, charCount: clean.replace(/\s+/g, "").length };
  }

  // ---------- 跨页实时刷新 ----------
  const liveHooks = {};
  function registerHook(key, el, fn) {
    liveHooks[key] = () => { if (el.isConnected) fn(); };
  }
  function emitCms(type, payload = {}, alsoScreen = false) {
    STORE.emit("cms:update", { type, ...payload });
    if (alsoScreen) STORE.emit("screen:update", { type, ...payload });
  }
  const runHooks = () => Object.values(liveHooks).forEach(fn => { try { fn(); } catch (e) { console.error(e); } });
  STORE.on("cms:update", runHooks);
  STORE.on("screen:update", runHooks);

  // ---------- 与 DOMAIN.NOTICES 联动 ----------
  function syncNoticeOnPublish(art) {
    const needSync = art.cat === "公示通知" || art.cat === "通知公告" || (art.channels || []).includes("微信小程序") || (art.channels || []).includes("PC工作台");
    if (!needSync) return false;
    const exists = DOMAIN.NOTICES.find(n => (art.noticeId && n.id === art.noticeId) || n.title === art.title);
    if (exists) {
      exists.title = art.title; exists.from = art.from; exists.top = !!art.top;
      return true;
    }
    const nid = STORE.seq("N");
    art.noticeId = nid;
    DOMAIN.NOTICES.unshift({ id: nid, title: art.title, from: art.from, time: nowStr(), top: !!art.top });
    return true;
  }
  function removeNoticeOnWithdraw(art) {
    const idx = DOMAIN.NOTICES.findIndex(n => (art.noticeId && n.id === art.noticeId) || n.title === art.title);
    if (idx >= 0) DOMAIN.NOTICES.splice(idx, 1);
  }
  function filterArticlesByScope(list) {
    if (PC.scope.level === "dept") return PC.scopeFilter(list, "from");
    if (PC.scope.level === "class") {
      const clsObj = CLASSES.find(c => c.name === PC.scope.cls);
      const dept = clsObj ? clsObj.dept : "";
      return dept ? list.filter(a => a.from === dept) : [];
    }
    return list;
  }
  function parseLogs(logs) {
    return (logs || []).map(l => {
      const m = String(l).match(/^(\d{2}-\d{2}\s+\d{2}:\d{2})\s+(.*)$/);
      const time = m ? "2026-" + m[1] : "";
      const text = m ? m[2] : String(l);
      const tone = text.includes("签发上线") || text.includes("通过") ? "ok" : text.includes("退回") || text.includes("撤稿") ? "danger" : "";
      return { time, text: esc(text), tone };
    });
  }
  function channelShort(c) {
    return c === "门户官网" ? "官网" : c === "微信小程序" ? "小程序" : c === "PC工作台" ? "工作台" : c === "展厅大屏" ? "大屏" : c;
  }

  // ---------- 共享弹窗：宣传片在线试播（支持播音解说 + 电影配乐） ----------
  function openVideoPlayerModal(video) {
    const chaps = (video.chapters && video.chapters.length)
      ? video.chapters
      : [{ t: "00:00", title: video.title, img: video.cover || "assets/campus-gate.jpg", cap: video.summary || "" }];
    const bgmOpts = [["epic", "恢弘弦乐"], ["tech", "现代科技"], ["warm", "温暖人文"], ["none", "无配乐"]];
    let cur = 0, playing = true, pct = 0, unsub = null;

    const m = modal({
      title: `宣传片播放 · ${esc(video.title)}`,
      width: 720,
      onClose() {
        playing = false;
        if (unsub) { unsub(); unsub = null; }
        if (window.MEDIA) MEDIA.stopAll();
      },
      body(body) {
        const syncAud = () => {
          if (!window.MEDIA) return;
          const ms = MEDIA.state;
          const bgmVal = video.bgm || ms.bgmStyle || "epic";
          const w = $("[data-vp-wave]", body); if (w) w.classList.toggle("speaking", !!ms.speaking);
          const vb = $("[data-vp-voice]", body);
          if (vb) {
            vb.classList.toggle("on", !!ms.voiceOn);
            vb.innerHTML = `${icon(ms.voiceOn ? "mic-line" : "mic-off-line")}<span>播音</span>`;
          }
          const bb = $("[data-vp-bgm]", body);
          if (bb) bb.classList.toggle("on", !!(ms.bgmOn && bgmVal !== "none"));
        };

        const startChap = () => {
          if (!body.isConnected || !playing || !window.MEDIA) return;
          const ch = chaps[cur] || chaps[0];
          MEDIA.playChapter({
            audio: ch.audio,
            text: ch.cap,
            bgm: video.bgm || MEDIA.state.bgmStyle,
            onProgress(r) {
              if (!body.isConnected || !playing) return;
              pct = Math.round(r * 100);
              const bar = $("[data-vp-bar]", body), p = $("[data-vp-pct]", body);
              if (bar) bar.style.width = pct + "%";
              if (p) p.textContent = pct + "%";
            },
            onEnd() {
              if (!body.isConnected || !playing) return;
              cur = (cur + 1) % chaps.length;
              pct = 0;
              renderStage();
              startChap();
            }
          });
        };

        const renderStage = () => {
          const ch = chaps[cur] || chaps[0];
          const ms = window.MEDIA ? MEDIA.state : { voiceOn: true, bgmOn: true, bgmStyle: "epic", speaking: false };
          const bgmVal = video.bgm || ms.bgmStyle || "epic";
          body.innerHTML = `
            <div class="cms-vp-stage">
              <img src="${esc(ch.img || video.cover || "assets/campus-gate.jpg")}" alt="${esc(ch.title)}">
              <div class="cms-vp-overlay">
                <div class="row between">
                  <div class="row" style="gap:6px;">
                    ${tag(video.tag || "宣传片", "accent")}
                    <span style="font-size:12px;color:#DCE6F3;">章节 ${cur + 1} / ${chaps.length}</span>
                    <span class="cms-vp-vpill"><span class="cms-vp-wave ${ms.speaking ? "speaking" : ""}" data-vp-wave><i></i><i></i><i></i><i></i></span><span>${esc(video.voice || "播音解说")}</span></span>
                  </div>
                  <span class="num" style="font-size:12px;background:rgba(8,26,51,.72);padding:2px 8px;border-radius:3px;">${esc(ch.t)} / ${esc(video.duration || "01:00")}</span>
                </div>
                <div class="cms-vp-cap">
                  <h4>${esc(ch.title)}</h4>
                  <p>${esc(ch.cap)}</p>
                  <div class="cms-vp-ctrl">
                    <button class="btn sm primary" data-vp-toggle>${icon(playing ? "pause-circle-line" : "play-circle-line")}${playing ? "暂停" : "播放"}</button>
                    <div class="cms-vp-prog"><i data-vp-bar style="width:${pct}%"></i></div>
                    <span class="num" style="font-size:12px;min-width:34px;text-align:right;" data-vp-pct>${pct}%</span>
                    <button class="cms-vp-abtn ${ms.voiceOn ? "on" : ""}" data-vp-voice title="开关播音解说">${icon(ms.voiceOn ? "mic-line" : "mic-off-line")}<span>播音</span></button>
                    <button class="cms-vp-abtn ${ms.bgmOn && bgmVal !== "none" ? "on" : ""}" data-vp-bgm title="开关背景配乐">${icon("music-2-line")}<span>配乐</span></button>
                    <select class="cms-vp-asel" data-vp-bgm-style title="切换背景配乐风格">
                      ${bgmOpts.map(([k, l]) => `<option value="${k}" ${bgmVal === k ? "selected" : ""}>${l}</option>`).join("")}
                    </select>
                  </div>
                </div>
              </div>
            </div>
            <div class="cms-vp-chaps">
              ${chaps.map((c, i) => `<button class="cms-vp-chap ${i === cur ? "on" : ""}" data-vp-chap="${i}"><small>${esc(c.t)} · 第 ${i + 1} 章</small><b>${esc(c.title)}</b></button>`).join("")}
            </div>`;
        };
        renderStage();
        startChap();
        if (window.MEDIA) unsub = MEDIA.onChange(syncAud);

        on(body, "click", "[data-vp-toggle]", () => {
          playing = !playing;
          if (!playing && window.MEDIA) MEDIA.stopAll();
          renderStage();
          if (playing) startChap();
        });
        on(body, "click", "[data-vp-chap]", (e, b) => {
          cur = +b.dataset.vpChap;
          pct = 0;
          playing = true;
          renderStage();
          startChap();
        });
        on(body, "click", "[data-vp-voice]", () => {
          if (!window.MEDIA) return;
          MEDIA.setVoiceOn(!MEDIA.state.voiceOn);
          syncAud();
        });
        on(body, "click", "[data-vp-bgm]", () => {
          if (!window.MEDIA) return;
          if (!MEDIA.state.bgmOn && video.bgm === "none") {
            video.bgm = "epic";
            const sel = $("[data-vp-bgm-style]", body); if (sel) sel.value = "epic";
            MEDIA.setBgmStyle("epic");
          }
          MEDIA.setBgmOn(!MEDIA.state.bgmOn);
          syncAud();
        });
        on(body, "change", "[data-vp-bgm-style]", (e, s) => {
          if (!window.MEDIA) return;
          video.bgm = s.value;
          if (s.value !== "none" && !MEDIA.state.bgmOn) MEDIA.setBgmOn(true);
          MEDIA.setBgmStyle(s.value);
          syncAud();
        });
      },
      footer: [
        {
          text: "切至展厅大屏播放",
          icon: "tv-2-line",
          close: false,
          onClick(ctx) {
            ctx.close();
            SCR.activeVideoId = video.id;
            SCR.defaultScheme = "C";
            STORE.emit("screen:update", { type: "video:play", video });
            App.go("cockpit", "C");
          }
        },
        { text: "关闭", type: "primary" }
      ]
    });
    return m;
  }

  // =========================================================
  // 1. 首页装修与皮肤（cms/layout）+ 兼容别名（cms/banners）
  // =========================================================
  const SCENE_TEMPLATES = [
    {
      key: "default",
      name: "常规办学版",
      badge: "工业藏青标准",
      swatches: ["#1B4B8A", "#0F2E57", "#E8710A"],
      desc: "采用学校标准工业藏青配色与默认 9 大楼层顺序，适合日常教学、政务公开与常规办学宣传。",
      order: ["hero", "quick", "news", "about", "admission", "topics", "eduParty", "vr", "channels"],
      showFloatNotice: false
    },
    {
      key: "enroll",
      name: "招生季版",
      badge: "招生专栏置顶",
      swatches: ["#1B4B8A", "#E8710A", "#FDF1E6"],
      desc: "自动将「招生专栏与 5 大专业部」调至首屏焦点图下方最靠前，同时开启顶部招生简章漂浮条。",
      order: ["hero", "admission", "quick", "news", "vr", "topics", "about", "eduParty", "channels"],
      showFloatNotice: true,
      floatNotice: "2027 年秋季招生简章与 26 个专业计划已发布，欢迎在线查询专业或点击右下角 AI 招生咨询"
    },
    {
      key: "festive",
      name: "重大活动红金皮肤",
      badge: "中国红 + 暖金",
      swatches: ["#9E1B22", "#6E1015", "#D4A024"],
      desc: "全站切换为庄重中国红与暖金皮肤，专题专栏与校园风采前置展示，适用于校庆、党建与重大会议接待。",
      order: ["hero", "quick", "news", "topics", "about", "eduParty", "vr", "admission", "channels"],
      showFloatNotice: true,
      floatNotice: "热烈祝贺河源理工学校高水平中职学校建设推进会暨产教融合成果展隆重举行"
    }
  ];

  const BTN_TARGETS = [
    { value: "about", label: "走进校园" },
    { value: "admission", label: "招生专栏与专业部" },
    { value: "news", label: "新闻动态与公示" },
    { value: "topics", label: "专题专栏" },
    { value: "eduParty", label: "教研党群与文化" },
    { value: "vr", label: "VR 720°看校" },
    { value: "video", label: "播放校园宣传片" },
    { value: "ai", label: "打开 AI 招生咨询" },
    { value: "channels", label: "快速通道与办事指南" }
  ];

  function sortedFloors() {
    return (P.floors || []).slice().sort((a, b) => (a.order || 0) - (b.order || 0));
  }
  function reindexFloors(arr) {
    arr.forEach((f, i) => { f.order = i + 1; });
    P.floors = arr;
  }

  function applyScene(key) {
    const tpl = SCENE_TEMPLATES.find(s => s.key === key) || SCENE_TEMPLATES[0];
    P.siteConfig.theme = tpl.key;
    P.siteConfig.showFloatNotice = !!tpl.showFloatNotice;
    if (tpl.floatNotice) P.siteConfig.floatNotice = tpl.floatNotice;
    const byId = {};
    (P.floors || []).forEach(f => { byId[f.id] = f; });
    const next = [];
    tpl.order.forEach(id => {
      if (byId[id]) { byId[id].enabled = true; next.push(byId[id]); delete byId[id]; }
    });
    Object.values(byId).forEach(f => next.push(f));
    reindexFloors(next);
    STORE.log(actorName(), "切换门户首页场景模板", `${tpl.name}（皮肤：${tpl.key}）`);
    emitCms("layout:scene", { theme: tpl.key });
    toast(`已切换至「${tpl.name}」，门户官网配色与楼层顺序已实时同步`, "ok");
  }

  function openSlideDrawer(slide, onSaved) {
    const isEdit = !!slide;
    const b0 = slide && slide.btns && slide.btns[0] ? slide.btns[0] : ["admission", "招生简章", "primary"];
    const b1 = slide && slide.btns && slide.btns[1] ? slide.btns[1] : ["", "", ""];
    const fields = [
      { key: "tag", label: "角标标签", required: true, placeholder: "例：国家级示范中职学校 / 2027 招生专栏 / 产教融合" },
      { key: "img", label: "焦点图实景背景", type: "select", required: true, options: COVER_OPTIONS },
      { key: "title", label: "焦点图主标题", required: true, full: true, placeholder: "展示在官网首屏醒目位置" },
      { key: "sub", label: "副标题说明", type: "textarea", required: true, full: true, placeholder: "简要介绍学校办学或专题活动信息" },
      { key: "btn1Text", label: "主按钮文字", required: true, placeholder: "例：走进校园 / 招生简章" },
      { key: "btn1Target", label: "主按钮跳转", type: "select", required: true, options: BTN_TARGETS },
      { key: "btn2Text", label: "次按钮文字（选填）", placeholder: "留空则不显示第二个按钮" },
      { key: "btn2Target", label: "次按钮跳转", type: "select", placeholder: "不设置", options: BTN_TARGETS },
      { key: "enabled", label: "启用状态", type: "radio", options: ["启用", "停用"] }
    ];
    const init = isEdit
      ? { tag: slide.tag, img: slide.img || "assets/campus-gate.jpg", title: slide.title, sub: slide.sub, btn1Text: b0[1] || "查看详情", btn1Target: b0[0] || "news", btn2Text: b1[1] || "", btn2Target: b1[0] || "", enabled: slide.enabled !== false ? "启用" : "停用" }
      : { tag: "校园风貌", img: "assets/campus-gate.jpg", btn1Text: "走进校园", btn1Target: "about", enabled: "启用" };

    drawer({
      title: isEdit ? `编辑焦点图 · ${slide.id}` : "新增首页焦点图",
      width: 560,
      body(body) {
        body.innerHTML = `${form(fields, init)}<div class="cms-cover-prev" data-prev><img src="${esc(init.img)}" alt="预览"></div>`;
        on(body, "change", "[name='img']", (e, s) => {
          $("[data-prev]", body).innerHTML = `<img src="${esc(s.value)}" alt="预览">`;
        });
      },
      footer: [
        { text: "取消" },
        {
          text: "保存并同步官网",
          type: "primary",
          onClick(ctx) {
            const v = readForm(ctx.body, fields);
            if (!v) return false;
            const btns = [[v.btn1Target, v.btn1Text, "primary"]];
            if (v.btn2Text && v.btn2Target) btns.push([v.btn2Target, v.btn2Text, ""]);
            const en = v.enabled === "启用";
            if (isEdit) {
              if (!en && P.slides.filter(s => s.enabled !== false && s !== slide).length === 0) {
                toast("官网首屏至少需保留 1 张启用的焦点图", "warn");
                return false;
              }
              Object.assign(slide, { tag: v.tag, img: v.img, title: v.title, sub: v.sub, btns, enabled: en });
              STORE.log(actorName(), "编辑官网焦点图", `${slide.id} ${slide.title}`);
            } else {
              const id = "BN" + String(P.slides.length + 1).padStart(2, "0");
              P.slides.push({ id, tag: v.tag, img: v.img, title: v.title, sub: v.sub, btns, enabled: en, order: P.slides.length + 1 });
              STORE.log(actorName(), "新增官网焦点图", `${id} ${v.title}`);
            }
            emitCms("banner:update");
            toast("焦点图配置已保存，门户官网轮播已实时更新", "ok");
            onSaved && onSaved();
          }
        }
      ]
    });
  }

  function renderLayoutPage(el) {
    el.innerHTML = `
      ${PC.header({
        title: "首页装修与皮肤",
        desc: "一键切换场景皮肤模板、可视化编排首页 9 大楼层显隐与顺序，以及管理首屏焦点轮播图，保存即刻同步官网",
        actions: `
          <button class="btn" data-reset-layout>${icon("refresh-line")}恢复默认装修</button>
          <button class="btn primary" data-go-portal>${icon("global-line")}预览门户官网</button>`
      })}
      <div data-kpi></div>
      <div class="card">
        <div class="card-hd">
          <h3>一键场景模板与全站皮肤</h3>
          <span class="muted" style="font-size:12px;">点击任意场景卡立即切换官网皮肤与默认楼层优先级</span>
        </div>
        <div class="card-bd">
          <div class="cms-scene-grid" data-scenes></div>
          <div class="cms-float-bar" data-float-bar></div>
        </div>
      </div>
      <div class="cms-layout-grid">
        <div class="card">
          <div class="card-hd">
            <h3>首页楼层可视化编排</h3>
            <div class="row">
              <span class="muted" style="font-size:12px;">支持逐项显隐与上下移动排序</span>
              <button class="btn sm" data-reset-floors>${icon("refresh-line")}重置楼层默认</button>
            </div>
          </div>
          <div class="card-bd"><div class="cms-floor-list" data-floors></div></div>
        </div>
        <div class="card">
          <div class="card-hd">
            <h3>实时线框预览</h3>
            <span data-wire-tag></span>
          </div>
          <div class="card-bd">
            <div data-wire></div>
            <div class="row mt12" style="gap:8px;">
              <button class="btn sm primary grow" data-go-portal>${icon("computer-line")}桌面端查看官网</button>
              <button class="btn sm grow" data-go-mobile>${icon("smartphone-line")}手机端预览</button>
            </div>
          </div>
        </div>
      </div>
      <div class="card">
        <div class="card-hd">
          <h3>首页焦点图轮播管理</h3>
          <button class="btn primary sm" data-add-slide>${icon("add-line")}新增焦点图</button>
        </div>
        <div data-slides-tbl></div>
      </div>`;

    const themeLabel = t => ({ default: "常规办学版", enroll: "招生季版", festive: "重大活动红金皮肤" }[t] || "常规办学版");

    const sortSlides = () => P.slides.slice().sort((a, b) => (a.order || 0) - (b.order || 0));
    const reindexSlides = () => P.slides.forEach((s, i) => { s.order = i + 1; });

    const slideTbl = table($("[data-slides-tbl]", el), {
      rowKey: "id",
      pager: false,
      dataFn: sortSlides,
      columns: [
        { title: "序号", width: 58, align: "center", render: r => `<span class="num">${r.order}</span>` },
        { title: "实景缩略图", width: 132, render: r => `<div class="cms-slide-thumb"><img src="${esc(r.img || "assets/campus-gate.jpg")}" alt="${esc(r.title)}"></div>` },
        {
          title: "焦点图标题与副标题",
          render: r => `<div>${tag(r.tag, "accent")} <b style="font-size:14px;">${esc(r.title)}</b></div>
            <div class="muted" style="font-size:12px;margin-top:4px;line-height:1.5;">${esc(r.sub)}</div>`
        },
        {
          title: "跳转按钮",
          width: 170,
          render: r => `<div class="row wrap" style="gap:4px;">${(r.btns || []).map(b => tag(b[1], b[2] === "primary" ? "brand" : "")).join("")}</div>`
        },
        { title: "启用", width: 70, align: "center", render: r => `<button class="switch ${r.enabled !== false ? "on" : ""}" data-op="toggle" title="切换启用状态"></button>` },
        {
          title: "排序",
          width: 82,
          align: "center",
          render: r => {
            const list = sortSlides();
            const idx = list.indexOf(r);
            return `<div class="row" style="justify-content:center;gap:4px;">
              <button class="icon-btn cms-mv" data-op="up" ${idx <= 0 ? "disabled" : ""} title="上移">${icon("arrow-up-line")}</button>
              <button class="icon-btn cms-mv" data-op="down" ${idx >= list.length - 1 ? "disabled" : ""} title="下移">${icon("arrow-down-line")}</button>
            </div>`;
          }
        },
        { title: "操作", cls: "c-ops", render: () => ops([{ op: "edit", text: "编辑" }, { op: "del", text: "删除", danger: true }]) }
      ],
      onOp(op, r) {
        const list = sortSlides();
        const idx = list.indexOf(r);
        if (op === "toggle") {
          if (r.enabled !== false && P.slides.filter(s => s.enabled !== false).length <= 1) {
            return toast("官网首屏至少需保留 1 张启用的焦点图", "warn");
          }
          r.enabled = r.enabled === false;
          STORE.log(actorName(), r.enabled ? "启用官网焦点图" : "停用官网焦点图", `${r.id} ${r.title}`);
          emitCms("banner:toggle", { slide: r });
          toast(r.enabled ? "已启用焦点图，官网轮播已同步" : "已停用焦点图，官网轮播已移除", "ok");
        } else if (op === "up" && idx > 0) {
          [list[idx - 1], list[idx]] = [list[idx], list[idx - 1]];
          P.slides = list; reindexSlides();
          STORE.log(actorName(), "调整焦点图排序", `${r.id} 上移至第 ${r.order} 位`);
          emitCms("banner:sort");
          toast("轮播顺序已更新并同步官网", "ok");
        } else if (op === "down" && idx >= 0 && idx < list.length - 1) {
          [list[idx + 1], list[idx]] = [list[idx], list[idx + 1]];
          P.slides = list; reindexSlides();
          STORE.log(actorName(), "调整焦点图排序", `${r.id} 下移至第 ${r.order} 位`);
          emitCms("banner:sort");
          toast("轮播顺序已更新并同步官网", "ok");
        } else if (op === "edit") {
          openSlideDrawer(r, renderAll);
        } else if (op === "del") {
          if (P.slides.length <= 1) return toast("至少保留 1 张焦点图", "warn");
          confirm(`确定删除焦点图《<b>${esc(r.title)}</b>》吗？`, () => {
            const pIdx = P.slides.indexOf(r);
            if (pIdx >= 0) P.slides.splice(pIdx, 1);
            if (!P.slides.some(s => s.enabled !== false)) P.slides[0].enabled = true;
            reindexSlides();
            STORE.log(actorName(), "删除官网焦点图", `${r.id} ${r.title}`);
            emitCms("banner:delete");
            toast("焦点图已删除，官网已实时同步", "ok");
          }, { danger: true, okText: "确认删除" });
        }
      }
    });

    const renderAll = () => {
      const theme = P.siteConfig.theme || "default";
      const fls = sortedFloors();
      const flOn = fls.filter(f => f.enabled !== false);
      const slOn = P.slides.filter(s => s.enabled !== false);

      $("[data-kpi]", el).innerHTML = kpis([
        { label: "当前官网皮肤", value: themeLabel(theme), icon: "layout-grid-line", tone: theme === "festive" ? "danger" : theme === "enroll" ? "warn" : "", foot: "一键切换实时生效" },
        { label: "已启用首页楼层", value: flOn.length, unit: `/ ${fls.length} 个`, icon: "stack-line", foot: "首页区块按序动态渲染" },
        { label: "已启用焦点图", value: slOn.length, unit: `/ ${P.slides.length} 张`, icon: "image-line", foot: "实景校门 · 3D 校园 · 实训车间" },
        { label: "顶部漂浮通知条", value: P.siteConfig.showFloatNotice ? "已开启" : "未开启", icon: "megaphone-line", tone: P.siteConfig.showFloatNotice ? "warn" : "", foot: "招生季 / 重大通知置顶提示" }
      ], 4);

      $("[data-scenes]", el).innerHTML = SCENE_TEMPLATES.map(s => `
        <button class="cms-scene-card ${s.key} ${theme === s.key ? "on" : ""}" data-apply-scene="${s.key}">
          <div class="cms-scene-title">
            <span>${esc(s.name)}</span>
            ${theme === s.key ? tag("当前生效", s.key === "festive" ? "danger" : s.key === "enroll" ? "accent" : "brand") : tag(s.badge)}
          </div>
          <div class="cms-swatch">
            ${s.swatches.map(c => `<i style="background:${c}"></i>`).join("")}
            <span class="muted" style="font-size:11px;margin-left:4px;">${s.key === "default" ? "藏青标准" : s.key === "enroll" ? "招生置顶 + 橙条" : "中国红 + 暖金"}</span>
          </div>
          <p class="cms-scene-desc">${esc(s.desc)}</p>
        </button>`).join("");

      $("[data-float-bar]", el).innerHTML = `
        <span style="font-size:13px;font-weight:600;color:var(--fg);">${icon("megaphone-line")} 顶部公告漂浮条</span>
        <button class="switch ${P.siteConfig.showFloatNotice ? "on" : ""}" data-toggle-float title="开关顶部通知漂浮条"></button>
        <input class="input grow" data-float-input value="${esc(P.siteConfig.floatNotice || "")}" placeholder="输入顶部重要通知或招生简章提示文案">
        <button class="btn sm" data-save-float>${icon("check-line")}更新文案</button>`;

      $("[data-floors]", el).innerHTML = fls.map((f, i) => `
        <div class="cms-floor-row ${f.enabled === false ? "off" : ""}">
          <span class="cms-floor-ord">${i + 1}</span>
          <div class="grow" style="min-width:0;">
            <div class="row" style="gap:6px;">
              <b style="font-size:14px;">${esc(f.name)}</b>
              ${f.enabled === false ? tag("已隐藏") : ""}
              ${theme === "enroll" && f.id === "admission" ? tag("招生季置顶", "accent") : ""}
            </div>
            <div class="muted ellipsis" style="font-size:12px;margin-top:2px;">${esc(f.desc)}</div>
          </div>
          <div class="row" style="gap:4px;">
            <button class="icon-btn cms-mv" data-fl-up="${f.id}" ${i === 0 ? "disabled" : ""} title="上移">${icon("arrow-up-line")}</button>
            <button class="icon-btn cms-mv" data-fl-dn="${f.id}" ${i === fls.length - 1 ? "disabled" : ""} title="下移">${icon("arrow-down-line")}</button>
          </div>
          <button class="switch ${f.enabled !== false ? "on" : ""}" data-fl-toggle="${f.id}" title="切换楼层显隐"></button>
        </div>`).join("");

      $("[data-wire-tag]", el).innerHTML = tag(themeLabel(theme), theme === "festive" ? "danger" : theme === "enroll" ? "accent" : "brand");
      $("[data-wire]", el).innerHTML = `
        <div class="cms-wire cms-wire-theme-${esc(theme)}">
          <div class="cms-wire-chrome"><i></i><i></i><i></i><span style="margin-left:4px;">${esc(P.siteConfig.domain || "www.hylgxx.net")}</span></div>
          <div class="cms-wire-hd"><span>${esc(P.siteConfig.name)}</span><span style="font-weight:400;opacity:.85;">${P.nav.length} 栏目 · ${P.nav.reduce((s, n) => s + (n.children || []).length, 0)} 子栏</span></div>
          ${P.siteConfig.showFloatNotice ? `<div class="cms-wire-notice">${icon("megaphone-line")}<span class="ellipsis">${esc(P.siteConfig.floatNotice)}</span></div>` : ""}
          <div class="cms-wire-body">
            ${flOn.length ? flOn.map((f, idx) => `
              <div class="cms-wire-blk ${f.id === "hero" ? "hero" : (f.id === "admission" && theme === "enroll") || (f.id === "topics" && theme === "festive") ? "hi" : ""}">
                <span><b class="num" style="margin-right:5px;opacity:.75;">${idx + 1}</b>${esc(f.name)}</span>
                <span style="font-size:10px;opacity:.75;">${f.id === "hero" ? `${slOn.length} 图轮播` : "显示"}</span>
              </div>`).join("") : `<div class="empty" style="padding:24px 0;">全部楼层已隐藏</div>`}
          </div>
          <div class="cms-wire-ft">${esc(P.siteConfig.icp)} · ${esc(P.siteConfig.police)}</div>
        </div>`;

      slideTbl.reload();
    };

    renderAll();
    registerHook("cms/layout", el, renderAll);

    on(el, "click", "[data-apply-scene]", (e, b) => applyScene(b.dataset.applyScene));
    on(el, "click", "[data-toggle-float]", () => {
      P.siteConfig.showFloatNotice = !P.siteConfig.showFloatNotice;
      STORE.log(actorName(), P.siteConfig.showFloatNotice ? "开启官网顶部通知条" : "关闭官网顶部通知条", P.siteConfig.floatNotice);
      emitCms("layout:float");
      toast(P.siteConfig.showFloatNotice ? "已开启官网顶部通知漂浮条" : "已关闭官网顶部通知漂浮条", "ok");
    });
    on(el, "click", "[data-save-float]", () => {
      const val = ($("[data-float-input]", el)?.value || "").trim();
      if (!val) return toast("请输入漂浮条通知文案", "warn");
      P.siteConfig.floatNotice = val;
      P.siteConfig.showFloatNotice = true;
      STORE.log(actorName(), "更新官网顶部通知条", val);
      emitCms("layout:float");
      toast("顶部通知条已保存并同步官网", "ok");
    });
    on(el, "click", "[data-fl-toggle]", (e, b) => {
      const f = P.floors.find(x => x.id === b.dataset.flToggle);
      if (!f) return;
      if (f.enabled !== false && P.floors.filter(x => x.enabled !== false).length <= 1) {
        return toast("首页至少需保留 1 个可见楼层", "warn");
      }
      f.enabled = f.enabled === false;
      STORE.log(actorName(), f.enabled ? "显示官网首页楼层" : "隐藏官网首页楼层", f.name);
      emitCms("layout:floor");
      toast(f.enabled ? `已在官网显示「${f.name}」` : `已在官网隐藏「${f.name}」`, "ok");
    });
    on(el, "click", "[data-fl-up]", (e, b) => {
      const list = sortedFloors();
      const idx = list.findIndex(x => x.id === b.dataset.flUp);
      if (idx <= 0) return;
      [list[idx - 1], list[idx]] = [list[idx], list[idx - 1]];
      reindexFloors(list);
      STORE.log(actorName(), "调整官网楼层顺序", `${list[idx - 1].name} 上移至第 ${idx} 位`);
      emitCms("layout:floor");
      toast(`已将「${list[idx - 1].name}」上移，官网已实时更新`, "ok");
    });
    on(el, "click", "[data-fl-dn]", (e, b) => {
      const list = sortedFloors();
      const idx = list.findIndex(x => x.id === b.dataset.flDn);
      if (idx < 0 || idx >= list.length - 1) return;
      [list[idx + 1], list[idx]] = [list[idx], list[idx + 1]];
      reindexFloors(list);
      STORE.log(actorName(), "调整官网楼层顺序", `${list[idx + 1].name} 下移至第 ${idx + 2} 位`);
      emitCms("layout:floor");
      toast(`已将「${list[idx + 1].name}」下移，官网已实时更新`, "ok");
    });
    const resetFloors = () => {
      const map = {};
      P.floors.forEach(f => { map[f.id] = f; });
      const next = DEFAULT_FLOORS.map((d, i) => {
        const f = map[d.id];
        if (f) { f.enabled = d.enabled; f.order = i + 1; return f; }
        return null;
      }).filter(Boolean);
      P.floors = next;
      STORE.log(actorName(), "重置官网首页楼层顺序", "恢复默认 9 楼层");
      emitCms("layout:reset");
      toast("已恢复默认楼层顺序与显示状态", "ok");
    };
    on(el, "click", "[data-reset-floors]", resetFloors);
    on(el, "click", "[data-reset-layout]", () => applyScene("default"));
    on(el, "click", "[data-add-slide]", () => openSlideDrawer(null, renderAll));
    on(el, "click", "[data-go-portal]", () => App.go("portal"));
    on(el, "click", "[data-go-mobile]", () => App.go("portal", "mobile"));
  }

  PC.page("cms/layout", { render: renderLayoutPage });
  PC.page("cms/banners", { title: "焦点图与栏目", parent: "cms/layout", render: renderLayoutPage });

  // =========================================================
  // 2. 栏目与导航树（cms/nav）
  // =========================================================
  function openNavModal(parentNode, node, onSaved) {
    const isChild = !!parentNode;
    const isEdit = !!node;
    const fields = [
      { key: "label", label: isChild ? "二级子栏目名称" : "一级栏目名称", required: true, placeholder: "建议 2–6 个汉字" },
      { key: "type", label: "栏目类型", type: "select", required: true, options: NAV_TYPES.filter(t => isEdit && node.key === "home" ? true : t.value !== "home") },
      { key: "owner", label: "责任投稿科室", type: "select", required: true, options: SOURCES },
      { key: "enabled", label: "官网显示", type: "radio", options: ["显示", "隐藏"] },
      { key: "url", label: "外链地址（外链类型填写）", full: true, placeholder: "例：https://www.heyuan.gov.cn/（非外链留空）" }
    ];
    const init = isEdit
      ? { label: node.label, type: node.type || "list", owner: node.owner || "党政办公室", enabled: node.enabled !== false ? "显示" : "隐藏", url: node.url || "" }
      : { type: "list", owner: (parentNode && parentNode.owner) || "党政办公室", enabled: "显示", url: "" };

    modal({
      title: isEdit ? `编辑${isChild ? "二级" : "一级"}栏目 · ${node.label}` : (isChild ? `新增二级子栏目 · ${parentNode.label}` : "新增一级导航栏目"),
      width: 560,
      body: form(fields, init),
      footer: [
        { text: "取消" },
        {
          text: "保存并同步导航",
          type: "primary",
          onClick(ctx) {
            const v = readForm(ctx.body, fields);
            if (!v) return false;
            const en = v.enabled === "显示";
            if (isEdit) {
              node.label = v.label;
              node.type = v.type;
              node.owner = v.owner;
              if (node.key !== "home") node.enabled = en;
              node.url = v.url;
              STORE.log(actorName(), "编辑门户导航栏目", `${node.label}（${NAV_TYPE_LABEL[node.type] || node.type}）`);
            } else if (isChild) {
              const key = parentNode.key + "-" + Date.now().toString(36).slice(-4);
              parentNode.children = parentNode.children || [];
              parentNode.children.push({ key, label: v.label, type: v.type, owner: v.owner, enabled: en, url: v.url, updated: todayStr() });
              STORE.log(actorName(), "新增二级子栏目", `${parentNode.label} / ${v.label}`);
            } else {
              const key = "nav_" + Date.now().toString(36).slice(-4);
              P.nav.push({ key, label: v.label, type: v.type, owner: v.owner, enabled: en, url: v.url, updated: todayStr(), children: [] });
              STORE.log(actorName(), "新增一级导航栏目", v.label);
            }
            emitCms("nav:update");
            toast("栏目树已更新，门户官网导航已实时生效", "ok");
            onSaved && onSaved();
          }
        }
      ]
    });
  }

  PC.page("cms/nav", {
    render(el) {
      let curKey = "__all__";
      el.innerHTML = `
        ${PC.header({
          title: "栏目与导航树",
          desc: `完整承接学校官网 ${P.nav.length} 大一级栏目与 ${P.nav.reduce((s, n) => s + (n.children || []).length, 0)} 个二级子栏目，支持栏目增删排序、类型与责任科室指派，并自动监测超 30 天停更栏目`,
          actions: `
            <button class="btn" data-add-top>${icon("add-line")}新增一级栏目</button>
            <button class="btn primary" data-go-portal>${icon("global-line")}预览官网导航</button>`
        })}
        <div data-kpi></div>
        <div class="split">
          <div class="card">
            <div class="card-hd"><h3>导航栏目树</h3><span class="num muted" style="font-size:12px;" data-tree-cnt></span></div>
            <div class="tree" data-tree></div>
          </div>
          <div class="card" data-right></div>
        </div>`;

      const allNodes = () => P.nav.flatMap(n => [n, ...(n.children || [])]);
      const hasStaleChild = n => (n.children || []).some(c => daysSince(c.updated) > 30) || daysSince(n.updated) > 30;

      const renderAll = () => {
        const topCnt = P.nav.length;
        const subCnt = P.nav.reduce((s, n) => s + (n.children || []).length, 0);
        const enCnt = allNodes().filter(n => n.enabled !== false).length;
        const staleCnt = allNodes().filter(n => n.key !== "home" && daysSince(n.updated) > 30).length;

        $("[data-kpi]", el).innerHTML = kpis([
          { label: "一级导航栏目", value: topCnt, unit: "个", icon: "node-tree", foot: "桌面端悬停展开二级下拉菜单" },
          { label: "二级子栏目", value: subCnt, unit: "个", icon: "list-unordered", foot: "对齐现官网完整栏目树" },
          { label: "已启用栏目", value: enCnt, unit: `/ ${topCnt + subCnt}`, icon: "checkbox-circle-line", foot: "关闭后官网实时隐藏" },
          { label: "超 30 天停更预警", value: staleCnt, unit: "个", icon: "alarm-warning-line", tone: staleCnt ? "warn" : "", foot: "防止官网出现僵尸栏目" }
        ], 4);

        $("[data-tree-cnt]", el).textContent = `${topCnt} + ${subCnt}`;
        $("[data-tree]", el).innerHTML = `
          <div class="tn ${curKey === "__all__" ? "on" : ""}" data-nk="__all__">
            ${icon("apps-2-line")}<span class="ellipsis">全部一级栏目</span><span class="cnt">${topCnt}</span>
          </div>
          ${P.nav.map(n => `
            <div class="tn ${curKey === n.key ? "on" : ""}" data-nk="${esc(n.key)}">
              ${icon(n.key === "home" ? "home-5-line" : (n.children && n.children.length ? "node-tree" : "article-line"))}
              <span class="ellipsis">${esc(n.label)}</span>
              ${hasStaleChild(n) ? `<i class="cms-nav-warn" title="存在超 30 天未更新子栏目"></i>` : ""}
              <span class="cnt">${(n.children || []).length}</span>
            </div>`).join("")}`;

        const right = $("[data-right]", el);
        if (curKey === "__all__") {
          right.innerHTML = `
            <div class="card-hd">
              <h3>一级导航栏目列表</h3>
              <div class="row">
                <button class="btn sm" data-reset-nav>${icon("refresh-line")}全部恢复显示</button>
                <button class="btn primary sm" data-add-top>${icon("add-line")}新增一级栏目</button>
              </div>
            </div>
            <div class="tbl-wrap">
              <table class="tbl">
                <thead><tr><th style="width:54px;text-align:center;">顺序</th><th>栏目名称</th><th style="width:82px;">类型</th><th style="width:140px;">责任投稿科室</th><th style="width:74px;text-align:center;">子栏目</th><th style="width:180px;">最近更新与预警</th><th style="width:72px;text-align:center;">显示</th><th style="width:82px;text-align:center;">排序</th><th style="width:165px;">操作</th></tr></thead>
                <tbody>
                  ${P.nav.map((n, i) => `
                    <tr>
                      <td style="text-align:center;" class="num muted">${i + 1}</td>
                      <td><b>${esc(n.label)}</b><div class="muted" style="font-size:11px;">${esc(n.key)}</div></td>
                      <td>${tag(NAV_TYPE_LABEL[n.type] || n.type, n.type === "home" ? "brand" : "")}</td>
                      <td>${esc(n.owner || "党政办公室")}</td>
                      <td style="text-align:center;" class="num">${(n.children || []).length}</td>
                      <td><span class="num muted" style="font-size:12px;margin-right:6px;">${esc(n.updated)}</span>${staleBadge(n.updated)}</td>
                      <td style="text-align:center;">${n.key === "home" ? tag("固定", "brand") : `<button class="switch ${n.enabled !== false ? "on" : ""}" data-top-toggle="${esc(n.key)}"></button>`}</td>
                      <td style="text-align:center;">
                        <div class="row" style="justify-content:center;gap:4px;">
                          <button class="icon-btn cms-mv" data-top-up="${i}" ${i <= 1 || n.key === "home" ? "disabled" : ""}>${icon("arrow-up-line")}</button>
                          <button class="icon-btn cms-mv" data-top-dn="${i}" ${n.key === "home" || i >= P.nav.length - 1 ? "disabled" : ""}>${icon("arrow-down-line")}</button>
                        </div>
                      </td>
                      <td class="c-ops">
                        <button class="btn text" data-open-sub="${esc(n.key)}">子栏目</button>
                        <button class="btn text" data-edit-top="${esc(n.key)}">编辑</button>
                        ${n.key !== "home" ? `<button class="btn text danger" data-del-top="${esc(n.key)}">删除</button>` : ""}
                      </td>
                    </tr>`).join("")}
                </tbody>
              </table>
            </div>`;
        } else {
          const cur = P.nav.find(n => n.key === curKey);
          if (!cur) { curKey = "__all__"; return renderAll(); }
          const kids = cur.children || [];
          right.innerHTML = `
            <div class="cms-guide-hd">
              <div class="row" style="gap:12px;">
                <div class="cms-guide-ico">${icon("node-tree")}</div>
                <div>
                  <div class="row" style="gap:8px;">
                    <b style="font-size:16px;color:var(--brand-deep);">${esc(cur.label)}</b>
                    ${tag(NAV_TYPE_LABEL[cur.type] || cur.type, "brand")}
                    ${cur.enabled === false ? tag("已隐藏") : tag("官网显示", "ok")}
                  </div>
                  <div class="muted" style="font-size:12px;margin-top:3px;">责任科室：${esc(cur.owner || "党政办公室")} · 二级子栏目 ${kids.length} 个 · 最近更新 ${esc(cur.updated)}</div>
                </div>
              </div>
              <div class="row">
                <button class="btn sm" data-edit-top="${esc(cur.key)}">${icon("edit-line")}编辑本栏</button>
                <button class="btn primary sm" data-add-sub="${esc(cur.key)}">${icon("add-line")}新增二级子栏目</button>
              </div>
            </div>
            <div class="tbl-wrap">
              <table class="tbl">
                <thead><tr><th style="width:54px;text-align:center;">顺序</th><th>二级子栏目名称</th><th style="width:82px;">类型</th><th style="width:140px;">责任投稿科室</th><th style="width:190px;">最近更新与停更预警</th><th style="width:72px;text-align:center;">显示</th><th style="width:82px;text-align:center;">排序</th><th style="width:180px;">操作</th></tr></thead>
                <tbody>
                  ${kids.length ? kids.map((c, i) => {
                    const stale = daysSince(c.updated) > 30;
                    return `<tr>
                      <td style="text-align:center;" class="num muted">${i + 1}</td>
                      <td><b>${esc(c.label)}</b>${c.url ? `<div class="muted ellipsis" style="font-size:11px;max-width:180px;">${esc(c.url)}</div>` : ""}</td>
                      <td>${tag(NAV_TYPE_LABEL[c.type] || "列表")}</td>
                      <td>${esc(c.owner || cur.owner)}</td>
                      <td><span class="num muted" style="font-size:12px;margin-right:6px;">${esc(c.updated)}</span>${staleBadge(c.updated)}</td>
                      <td style="text-align:center;"><button class="switch ${c.enabled !== false ? "on" : ""}" data-sub-toggle="${i}"></button></td>
                      <td style="text-align:center;">
                        <div class="row" style="justify-content:center;gap:4px;">
                          <button class="icon-btn cms-mv" data-sub-up="${i}" ${i <= 0 ? "disabled" : ""}>${icon("arrow-up-line")}</button>
                          <button class="icon-btn cms-mv" data-sub-dn="${i}" ${i >= kids.length - 1 ? "disabled" : ""}>${icon("arrow-down-line")}</button>
                        </div>
                      </td>
                      <td class="c-ops">
                        ${stale ? `<button class="btn text" data-sub-urge="${i}">催办更新</button>` : ""}
                        <button class="btn text" data-sub-edit="${i}">编辑</button>
                        <button class="btn text danger" data-sub-del="${i}">删除</button>
                      </td>
                    </tr>`;
                  }).join("") : `<tr><td colspan="8">${empty("该一级栏目暂无二级子栏目，点击右上角新增", "node-tree")}</td></tr>`}
                </tbody>
              </table>
            </div>`;
        }
      };

      renderAll();
      registerHook("cms/nav", el, renderAll);

      on(el, "click", "[data-nk]", (e, b) => { curKey = b.dataset.nk; renderAll(); });
      on(el, "click", "[data-open-sub]", (e, b) => { curKey = b.dataset.openSub; renderAll(); });
      on(el, "click", "[data-add-top]", () => openNavModal(null, null, renderAll));
      on(el, "click", "[data-edit-top]", (e, b) => {
        const n = P.nav.find(x => x.key === b.dataset.editTop);
        if (n) openNavModal(null, n, renderAll);
      });
      on(el, "click", "[data-top-toggle]", (e, b) => {
        const n = P.nav.find(x => x.key === b.dataset.topToggle);
        if (!n) return;
        n.enabled = n.enabled === false;
        STORE.log(actorName(), n.enabled ? "显示一级导航栏目" : "隐藏一级导航栏目", n.label);
        emitCms("nav:toggle");
        toast(n.enabled ? `已在官网导航显示「${n.label}」` : `已在官网导航隐藏「${n.label}」`, "ok");
      });
      on(el, "click", "[data-top-up]", (e, b) => {
        const i = +b.dataset.topUp;
        if (i <= 1) return;
        [P.nav[i - 1], P.nav[i]] = [P.nav[i], P.nav[i - 1]];
        STORE.log(actorName(), "调整一级栏目排序", P.nav[i - 1].label);
        emitCms("nav:sort");
        toast("导航排序已实时同步官网", "ok");
      });
      on(el, "click", "[data-top-dn]", (e, b) => {
        const i = +b.dataset.topDn;
        if (i <= 0 || i >= P.nav.length - 1) return;
        [P.nav[i + 1], P.nav[i]] = [P.nav[i], P.nav[i + 1]];
        STORE.log(actorName(), "调整一级栏目排序", P.nav[i + 1].label);
        emitCms("nav:sort");
        toast("导航排序已实时同步官网", "ok");
      });
      on(el, "click", "[data-del-top]", (e, b) => {
        const idx = P.nav.findIndex(x => x.key === b.dataset.delTop);
        if (idx <= 0) return;
        const n = P.nav[idx];
        confirm(`确定删除一级栏目「<b>${esc(n.label)}</b>」及其 ${(n.children || []).length} 个子栏目吗？`, () => {
          P.nav.splice(idx, 1);
          if (curKey === n.key) curKey = "__all__";
          STORE.log(actorName(), "删除一级导航栏目", n.label);
          emitCms("nav:delete");
          toast("栏目已删除并同步官网导航", "ok");
        }, { danger: true, okText: "确认删除" });
      });
      on(el, "click", "[data-reset-nav]", () => {
        P.nav.forEach(n => { n.enabled = true; (n.children || []).forEach(c => { c.enabled = true; }); });
        STORE.log(actorName(), "恢复全部导航栏目显示", "7 大一级 + 全部子栏目");
        emitCms("nav:reset");
        toast("已恢复全部导航栏目显示", "ok");
      });
      on(el, "click", "[data-add-sub]", (e, b) => {
        const p = P.nav.find(x => x.key === b.dataset.addSub);
        if (p) openNavModal(p, null, renderAll);
      });
      on(el, "click", "[data-sub-toggle]", (e, b) => {
        const p = P.nav.find(x => x.key === curKey);
        const c = p && p.children && p.children[+b.dataset.subToggle];
        if (!c) return;
        c.enabled = c.enabled === false;
        STORE.log(actorName(), c.enabled ? "显示二级子栏目" : "隐藏二级子栏目", `${p.label} / ${c.label}`);
        emitCms("nav:sub-toggle");
        toast(c.enabled ? `已显示子栏目「${c.label}」` : `已隐藏子栏目「${c.label}」`, "ok");
      });
      on(el, "click", "[data-sub-up]", (e, b) => {
        const p = P.nav.find(x => x.key === curKey);
        const i = +b.dataset.subUp;
        if (!p || i <= 0) return;
        [p.children[i - 1], p.children[i]] = [p.children[i], p.children[i - 1]];
        STORE.log(actorName(), "调整子栏目排序", `${p.label} / ${p.children[i - 1].label}`);
        emitCms("nav:sort");
      });
      on(el, "click", "[data-sub-dn]", (e, b) => {
        const p = P.nav.find(x => x.key === curKey);
        const i = +b.dataset.subDn;
        if (!p || i >= p.children.length - 1) return;
        [p.children[i + 1], p.children[i]] = [p.children[i], p.children[i + 1]];
        STORE.log(actorName(), "调整子栏目排序", `${p.label} / ${p.children[i + 1].label}`);
        emitCms("nav:sort");
      });
      on(el, "click", "[data-sub-edit]", (e, b) => {
        const p = P.nav.find(x => x.key === curKey);
        const c = p && p.children && p.children[+b.dataset.subEdit];
        if (p && c) openNavModal(p, c, renderAll);
      });
      on(el, "click", "[data-sub-urge]", (e, b) => {
        const p = P.nav.find(x => x.key === curKey);
        const c = p && p.children && p.children[+b.dataset.subUrge];
        if (!c) return;
        STORE.log(actorName(), "发送栏目停更催办", `${p.label} / ${c.label}（责任科室：${c.owner || p.owner}）`);
        toast(`已向「${c.owner || p.owner}」发送《${c.label}》栏目更新催办提醒`, "info");
      });
      on(el, "click", "[data-sub-del]", (e, b) => {
        const p = P.nav.find(x => x.key === curKey);
        const i = +b.dataset.subDel;
        const c = p && p.children && p.children[i];
        if (!c) return;
        confirm(`确定删除二级子栏目「<b>${esc(c.label)}</b>」吗？`, () => {
          p.children.splice(i, 1);
          STORE.log(actorName(), "删除二级子栏目", `${p.label} / ${c.label}`);
          emitCms("nav:delete");
          toast("子栏目已删除并同步官网下拉菜单", "ok");
        }, { danger: true, okText: "确认删除" });
      });
      on(el, "click", "[data-go-portal]", () => App.go("portal"));
    }
  });

  // =========================================================
  // 3. 新闻与公示（cms/articles）
  // =========================================================
  function openArticlePreview(art) {
    modal({
      title: `门户文章预览 · ${art.id}`,
      width: 720,
      body: `
        <div class="cms-art-box">
          <div class="row wrap" style="gap:6px;margin-bottom:10px;">
            ${tag(art.cat, CAT_TAG[art.cat] || "brand")}
            ${tag(art.status, ST_TAG[art.status] || "")}
            ${art.top ? tag("置顶", "accent") : ""}
            ${art.publishAt ? tag("定时 " + art.publishAt, "brand") : ""}
            ${art.expireAt ? tag("下架 " + art.expireAt, "warn") : ""}
            ${(art.channels || []).map(c => tag(c)).join("")}
          </div>
          <h3>${esc(art.title)}</h3>
          <div class="cms-art-meta">
            <span>${icon("building-2-line")} 来源：${esc(art.from)}</span>
            <span>${icon("user-line")} 投稿人：${esc(art.author || "—")}</span>
            <span>${icon("calendar-line")} 日期：${esc(art.date)}</span>
          </div>
          ${art.img ? `<img class="cms-art-cover" src="${esc(art.img)}" alt="${esc(art.title)}">` : ""}
          ${art.sum ? `<div class="cms-art-sum"><b>导语：</b>${esc(art.sum)}</div>` : ""}
          <div class="cms-art-body">${esc(art.body || art.sum || "")}</div>
        </div>`,
      footer: [
        ...(art.status === "已发布" ? [{ text: "在官网查看", icon: "global-line", onClick: () => App.go("portal", "news") }] : []),
        { text: "关闭", type: "primary" }
      ]
    });
  }

  function openArticleDrawer(art, onSaved) {
    const isEdit = !!art;
    const defaultFrom = isEdit ? art.from : (PC.scope.level === "dept" && PC.scope.dept ? PC.scope.dept : "党政办公室");
    const initChannels = isEdit ? (art.channels || ["门户官网"]) : ["门户官网", "微信小程序"];
    const fields = [
      { key: "title", label: "稿件标题", required: true, full: true, placeholder: "请输入新闻、公示通知、党群、教研或校园文化稿件标题" },
      { key: "cat", label: "发布栏目", type: "select", required: true, options: CATS },
      { key: "from", label: "投稿部门 / 专业部", type: "select", required: true, options: SOURCES },
      { key: "author", label: "投稿人", required: true, placeholder: "投稿教职工姓名" },
      { key: "top", label: "官网置顶", type: "radio", options: ["否", "是"] },
      { key: "img", label: "文章封面图（选填）", type: "select", options: ART_COVER_OPTIONS },
      { key: "publishAt", label: "定时发布时间（选填）", type: "datetime", hint: "留空则终审签发后立即上线" },
      { key: "expireAt", label: "公示过期自动下架日期（选填）", type: "date", hint: "适用于免学费/助学金/招聘等有公示期的通知" },
      { key: "sum", label: "导语 / 摘要", full: true, placeholder: "用于官网头条摘要展示；留空则自动截取正文前 60 字" },
      { key: "body", label: "正文内容", type: "textarea", required: true, full: true, placeholder: "请输入正文内容（提交前请执行敏感词预检）" }
    ];
    const initVals = isEdit
      ? {
          title: art.title, cat: CATS.includes(art.cat) ? art.cat : "公示通知", from: art.from, author: art.author || actorName(),
          top: art.top ? "是" : "否", img: art.img || "", publishAt: art.publishAt || "", expireAt: art.expireAt || "",
          sum: art.sum || "", body: art.body || ""
        }
      : { cat: "新闻动态", from: defaultFrom, author: actorName(), top: "否", img: "assets/campus-gate.jpg" };

    const submitText = isEdit
      ? (art.status === "已退回" || art.status === "已撤稿" ? "保存并重新提交一审" : "保存修改")
      : "提交进入一审";

    drawer({
      title: isEdit ? `编辑稿件 · ${art.id}` : "新增门户投稿",
      width: 760,
      body(body) {
        body.innerHTML = `
          ${isEdit && art.status === "已退回" && art.rejectReason ? `<div class="cms-scan-bar danger" style="margin-bottom:14px;"><span>${icon("error-warning-line")} <b>退回修改原因：</b>${esc(art.rejectReason)}</span></div>` : ""}
          ${form(fields, initVals)}
          <div class="cms-cover-prev ${initVals.img ? "" : "hide"}" data-art-prev>${initVals.img ? `<img src="${esc(initVals.img)}" alt="封面预览">` : ""}</div>
          <div class="fi full mt12">
            <label style="font-size:13px;color:var(--fg-2);margin-bottom:6px;display:block;"><span style="color:var(--danger);margin-right:2px;">*</span>一稿多发渠道</label>
            <div class="cms-ch-group">
              ${CHANNELS.map(c => `<label class="chk"><input type="checkbox" name="cms_ch" value="${esc(c)}" ${initChannels.includes(c) ? "checked" : ""}>${icon(c === "门户官网" ? "global-line" : c === "微信小程序" ? "wechat-line" : c === "PC工作台" ? "computer-line" : "tv-2-line")} ${esc(c)}</label>`).join("")}
            </div>
            <div class="hint" style="font-size:12px;color:var(--fg-3);margin-top:4px;">勾选“微信小程序 / PC工作台 / 展厅大屏”后，终审签发上线时自动多端同步推送。</div>
          </div>
          <div class="mt16">
            <div class="cms-scan-bar" data-scan-box>
              <span>${icon("file-shield-2-line")} 敏感词与规范用语预检（投稿合规前置校核）</span>
              <button type="button" class="btn sm" data-do-scan>${icon("shield-check-line")}自动敏感词检测</button>
            </div>
            <div data-scan-detail></div>
          </div>`;
        const ta = $("textarea[name='body']", body);
        if (ta) ta.style.minHeight = "125px";
        on(body, "change", "[name='img']", (e, s) => {
          const prev = $("[data-art-prev]", body);
          if (s.value) { prev.classList.remove("hide"); prev.innerHTML = `<img src="${esc(s.value)}" alt="封面预览">`; }
          else { prev.classList.add("hide"); prev.innerHTML = ""; }
        });

        const runScan = () => {
          const title = ($("[name='title']", body)?.value || "").trim();
          const sum = ($("[name='sum']", body)?.value || "").trim();
          const txt = ($("[name='body']", body)?.value || "").trim();
          const res = scanSensitive(title + "\n" + sum + "\n" + txt);
          const box = $("[data-scan-box]", body), det = $("[data-scan-detail]", body);
          if (res.pass) {
            box.className = "cms-scan-bar ok";
            box.innerHTML = `<span>${icon("checkbox-circle-line")} <b>敏感词预检通过</b>：已检测 ${res.charCount} 字，未发现错敏词及不规范表述</span><button type="button" class="btn sm" data-do-scan>${icon("refresh-line")}重新检测</button>`;
            det.innerHTML = "";
          } else {
            box.className = "cms-scan-bar " + (res.hasDanger ? "danger" : "warn");
            box.innerHTML = `<span>${icon("error-warning-line")} <b>检测到 ${res.hits.length} 处风险提示</b>，请核对修改后再提交</span><button type="button" class="btn sm" data-do-scan>${icon("refresh-line")}重新检测</button>`;
            det.innerHTML = `<ul class="cms-scan-list">${res.hits.map(h => `<li>${tag(h.level === "danger" ? "禁发词" : "建议修改", h.level === "danger" ? "danger" : "warn")}<b>${esc(h.word)}</b><span class="grow">${esc(h.advice)}</span></li>`).join("")}</ul>`;
          }
          return res;
        };
        body._runScan = runScan;
        on(body, "click", "[data-do-scan]", () => {
          const r = runScan();
          toast(r.pass ? "敏感词自动检测通过" : `检测到 ${r.hits.length} 处待规范表述，请查看提示`, r.pass ? "ok" : "warn");
        });
      },
      footer: [
        { text: "取消" },
        {
          text: submitText,
          type: "primary",
          onClick(ctx) {
            const v = readForm(ctx.body, fields);
            if (!v) return false;
            const channels = $$('input[name="cms_ch"]:checked', ctx.body).map(c => c.value);
            if (!channels.length) { toast("请至少勾选一个发布渠道", "warn"); return false; }
            const scan = ctx.body._runScan ? ctx.body._runScan() : scanSensitive(v.title + v.sum + v.body);
            if (scan.hasDanger) { toast("存在涉敏或隐私风险词，请按提示修改后再提交", "danger"); return false; }

            const sum = v.sum || (v.body.length > 60 ? v.body.slice(0, 60) + "……" : v.body);
            const hasScreen = channels.includes("展厅大屏");
            if (isEdit) {
              Object.assign(art, {
                title: v.title, cat: v.cat, from: v.from, author: v.author, top: v.top === "是",
                img: v.img || "", publishAt: v.publishAt || "", expireAt: v.expireAt || "",
                sum, body: v.body, channels
              });
              if (art.status === "已退回" || art.status === "已撤稿") {
                art.status = "待一审(部门)";
                art.date = todayStr();
                art.logs = (art.logs || []).concat(`${nowShort()} 修改重提 · ${v.from}（${v.author}），敏感词预检通过`);
                STORE.log(actorName(), "重新提交门户稿件", `${art.id} ${art.title}`);
                toast("已保存并重新提交进入部门一审", "ok");
              } else {
                art.logs = (art.logs || []).concat(`${nowShort()} 编辑更新 · ${actorName()}`);
                if (art.status === "已发布") {
                  if (art.cat === "公示通知" || channels.includes("微信小程序") || channels.includes("PC工作台")) syncNoticeOnPublish(art);
                  else removeNoticeOnWithdraw(art);
                }
                STORE.log(actorName(), "编辑门户稿件", `${art.id} ${art.title}`);
                toast(art.status === "已发布" ? "修改已保存并同步门户官网" : "稿件修改已保存", "ok");
              }
              emitCms("article:update", { article: art }, hasScreen);
            } else {
              const id = "ART" + String(P.articles.length + 1).padStart(2, "0");
              const item = {
                id, cat: v.cat, title: v.title, sum, body: v.body, from: v.from, author: v.author,
                date: todayStr(), img: v.img || "", publishAt: v.publishAt || "", expireAt: v.expireAt || "",
                status: "待一审(部门)", top: v.top === "是", channels,
                logs: [`${nowShort()} 投稿 · ${v.from}（${v.author}），敏感词预检通过`]
              };
              P.articles.unshift(item);
              STORE.log(actorName(), "新增门户投稿", `${item.id} ${item.title}（${channels.join("/")}）`);
              emitCms("article:add", { article: item }, hasScreen);
              toast("投稿成功，已提交至部门一审队列", "ok");
            }
            onSaved && onSaved();
          }
        }
      ]
    });
  }

  PC.page("cms/articles", {
    render(el, ctx) {
      const scoped = () => filterArticlesByScope(P.articles);
      el.innerHTML = `
        ${PC.header({
          title: "新闻与公示",
          desc: `覆盖新闻动态、公示通知、党群建设、教学教研、校园文化与专业部动态，支持定时发布、公示过期下架与一稿四发 · 视角：${ctx.scope.label}`,
          actions: `
            <button class="btn" data-go-portal>${icon("global-line")}预览门户官网</button>
            <button class="btn" data-go-review>${icon("shield-check-line")}三审三校台</button>
            <button class="btn primary" data-add-art>${icon("add-line")}新增投稿</button>`
        })}
        <div data-kpi></div>
        <div class="card" data-tbl></div>`;

      const renderKpi = () => {
        const list = scoped();
        const pub = list.filter(a => a.status === "已发布");
        const pend = list.filter(a => a.status.startsWith("待"));
        const notices = pub.filter(a => a.cat === "公示通知" || a.cat === "通知公告");
        const multiCount = pub.filter(a => (a.channels || []).length > 1).length;
        $("[data-kpi]", el).innerHTML = kpis([
          { label: "已发布稿件", value: pub.length, unit: "篇", icon: "checkbox-circle-line", foot: `新闻 ${pub.filter(a => a.cat === "新闻动态").length} · 公示 ${notices.length} · 教研/党群 ${pub.filter(a => a.cat === "教学教研" || a.cat === "党群建设").length}` },
          { label: "待审稿件", value: pend.length, unit: "篇", icon: "timer-line", tone: pend.length ? "warn" : "", foot: `一审 ${pend.filter(a => a.status === "待一审(部门)").length} · 二审 ${pend.filter(a => a.status === "待二审(党政办)").length} · 三审 ${pend.filter(a => a.status === "待三审(校领导)").length}` },
          { label: "公示期监控", value: notices.filter(a => a.expireAt).length, unit: "篇", icon: "calendar-check-line", foot: "到期自动下架，杜绝过期公示滞留" },
          { label: "一稿多发触达", value: multiCount, unit: "篇", icon: "share-forward-line", foot: "同步官网 · 小程序 · 工作台 · 大屏" }
        ], 4);
      };

      const tblApi = table($("[data-tbl]", el), {
        rowKey: "id",
        selectable: true,
        pageSize: 10,
        dataFn: scoped,
        filters: [
          { key: "q", placeholder: "搜索标题 / 摘要 / 投稿人", match: (r, v) => (r.title + (r.sum || "") + (r.author || "") + r.from).includes(v), width: 210 },
          { key: "cat", label: "栏目", type: "select", options: CATS, width: 120 },
          { key: "status", label: "状态", type: "select", options: ["已发布", "待一审(部门)", "待二审(党政办)", "待三审(校领导)", "已退回", "已撤稿"], width: 140 },
          { key: "from", label: "投稿部门", type: "select", options: SOURCES, width: 155 }
        ],
        batchActions: [
          {
            text: "批量撤稿下线",
            icon: "arrow-go-back-line",
            onClick: (rows, api) => {
              const pubRows = rows.filter(r => r.status === "已发布");
              if (!pubRows.length) return toast("所选稿件中没有已发布文章", "warn");
              confirm(`确定将选中的 <b>${pubRows.length}</b> 篇已发布稿件撤稿下线吗？下线后将实时从官网门户撤除。`, () => {
                pubRows.forEach(r => {
                  r.status = "已撤稿";
                  r.logs = (r.logs || []).concat(`${nowShort()} 批量撤稿下线 · ${actorName()}`);
                  removeNoticeOnWithdraw(r);
                });
                STORE.log(actorName(), "批量撤稿下线", `${pubRows.length} 篇稿件`);
                emitCms("article:withdraw", { count: pubRows.length }, true);
                toast(`已撤稿下线 ${pubRows.length} 篇稿件，官网已实时同步`, "ok");
                api.clearSelection();
              }, { danger: true, okText: "确认撤稿" });
            }
          }
        ],
        columns: [
          {
            title: "标题与摘要",
            render: r => `<div class="row" style="gap:10px;max-width:360px;">
              ${r.img ? `<img class="cms-mini-thumb" src="${esc(r.img)}" alt="">` : ""}
              <div class="grow" style="min-width:0;">
                <div class="ellipsis" title="${esc(r.title)}">${r.top ? tag("置顶", "accent") + " " : ""}<b>${esc(r.title)}</b></div>
                <div class="row" style="gap:6px;margin-top:2px;">
                  <span class="ellipsis muted" style="font-size:12px;">${esc(r.sum || "")}</span>
                  ${r.expireAt ? tag("到期 " + r.expireAt.slice(5), "warn") : ""}
                  ${r.publishAt ? tag("定时", "brand") : ""}
                </div>
              </div>
            </div>`
          },
          { title: "栏目", width: 96, render: r => tag(r.cat, CAT_TAG[r.cat] || "brand") },
          { title: "投稿部门 / 投稿人", width: 148, render: r => `<div>${esc(r.from)}</div><div class="muted" style="font-size:12px;">${esc(r.author || "—")}</div>` },
          {
            title: "分发渠道",
            width: 196,
            render: r => `<div class="row wrap" style="gap:4px;">${(r.channels || ["门户官网"]).map(c => tag(channelShort(c), c === "门户官网" ? "brand" : c === "展厅大屏" ? "accent" : "")).join("")}</div>`
          },
          { title: "状态", width: 120, render: r => tag(r.status, ST_TAG[r.status] || "") },
          { title: "日期", width: 96, render: r => `<span class="num muted">${esc(r.date)}</span>` },
          {
            title: "操作",
            cls: "c-ops",
            render: r => ops([
              { op: "preview", text: "预览" },
              { op: "edit", text: "编辑" },
              r.status === "已发布" && { op: "withdraw", text: "撤稿下线", danger: true },
              r.status.startsWith("待") && { op: "review", text: "去审核" },
              (r.status === "已撤稿" || r.status === "已退回") && { op: "resubmit", text: "重提一审" }
            ])
          }
        ],
        onRowClick: r => openArticlePreview(r),
        onOp(op, r) {
          if (op === "preview") return openArticlePreview(r);
          if (op === "edit") return openArticleDrawer(r, () => { tblApi.reload(); renderKpi(); });
          if (op === "review") return PC.go("cms/review", { id: r.id });
          if (op === "withdraw") {
            return confirm(`确定将《<b>${esc(r.title)}</b>》撤稿下线吗？<br><span class="muted" style="font-size:12px;">撤稿后该文章将立即从门户官网与多端公告栏下架，并保留审计记录。</span>`, () => {
              r.status = "已撤稿";
              r.logs = (r.logs || []).concat(`${nowShort()} 撤稿下线 · ${actorName()}`);
              removeNoticeOnWithdraw(r);
              STORE.log(actorName(), "撤稿下线", `${r.id} ${r.title}`);
              emitCms("article:withdraw", { article: r }, (r.channels || []).includes("展厅大屏"));
              toast("已撤稿下线，门户官网已实时移除该稿件", "ok");
            }, { danger: true, okText: "确认撤稿" });
          }
          if (op === "resubmit") {
            r.status = "待一审(部门)";
            r.date = todayStr();
            r.logs = (r.logs || []).concat(`${nowShort()} 重新提交一审 · ${actorName()}`);
            STORE.log(actorName(), "重提门户稿件", `${r.id} ${r.title}`);
            emitCms("article:resubmit", { article: r });
            toast("已重新提交至部门一审队列", "ok");
          }
        }
      });

      renderKpi();
      registerHook("cms/articles", el, () => { tblApi.reload(); renderKpi(); });
      on(el, "click", "[data-go-portal]", () => App.go("portal"));
      on(el, "click", "[data-go-review]", () => PC.go("cms/review"));
      on(el, "click", "[data-add-art]", () => openArticleDrawer(null, () => { tblApi.reload(); renderKpi(); }));
    }
  });

  // =========================================================
  // 4. 三审三校（cms/review）
  // =========================================================
  function reviewStepsOf(art) {
    const st = art.status;
    if (st === "待一审(部门)") {
      return [
        { label: "投稿与敏感词预检", meta: "预检通过", state: "done" },
        { label: "一审 · 部门负责人", meta: "待审核", state: "cur" },
        { label: "二审 · 党政办宣传", meta: "待流转" },
        { label: "三审 · 分管校领导", meta: "签发上线" }
      ];
    }
    if (st === "待二审(党政办)") {
      return [
        { label: "投稿与敏感词预检", meta: "预检通过", state: "done" },
        { label: "一审 · 部门负责人", meta: "已通过", state: "done" },
        { label: "二审 · 党政办宣传", meta: "待审核", state: "cur" },
        { label: "三审 · 分管校领导", meta: "签发上线" }
      ];
    }
    if (st === "待三审(校领导)") {
      return [
        { label: "投稿与敏感词预检", meta: "预检通过", state: "done" },
        { label: "一审 · 部门负责人", meta: "已通过", state: "done" },
        { label: "二审 · 党政办宣传", meta: "已通过", state: "done" },
        { label: "三审 · 分管校领导", meta: "待终审签发", state: "cur" }
      ];
    }
    if (st === "已发布") {
      return [
        { label: "投稿与敏感词预检", meta: "通过", state: "done" },
        { label: "一审 · 部门负责人", meta: "通过", state: "done" },
        { label: "二审 · 党政办宣传", meta: "通过", state: "done" },
        { label: "三审 · 分管校领导", meta: "已签发上线", state: "done" }
      ];
    }
    return [
      { label: "投稿与敏感词预检", meta: "已提交", state: "done" },
      { label: "三审流转", meta: st, state: "err" },
      { label: "修改重提", meta: "待投稿人修订" },
      { label: "签发上线", meta: "未上线" }
    ];
  }

  function openReviewDrawer(art, onDone) {
    const isPending = art.status.startsWith("待");
    const isFinal = art.status === "待三审(校领导)";
    const passLabel = art.status === "待一审(部门)"
      ? "一审通过 · 提交党政办二审"
      : art.status === "待二审(党政办)"
        ? "二审通过 · 提交校领导三审"
        : "三审终审签发上线";

    const scan = scanSensitive(art.title + "\n" + (art.sum || "") + "\n" + (art.body || ""));
    const checks = [
      ["政治与政策表述校核", "未发现不规范政治表述"],
      ["错别字与敏感词扫描", scan.pass ? `扫描 ${scan.charCount} 字，全部通过` : `发现 ${scan.hits.length} 处提示`],
      ["招生与宣传用语合规", "未发现极限承诺与违规表述"],
      ["师生隐私信息脱敏", "未发现完整身份证号或敏感隐私泄露"]
    ];

    const footer = isPending
      ? [
          { text: "关闭" },
          {
            text: "退回修改",
            type: "danger",
            onClick(ctx) {
              const reasonEl = $("[name='opinion']", ctx.body);
              const reason = (reasonEl ? reasonEl.value : "").trim();
              const errEl = $("[data-op-err]", ctx.body);
              if (!reason) {
                if (errEl) errEl.textContent = "退回修改必须填写退回原因";
                if (reasonEl) reasonEl.focus();
                return false;
              }
              const stage = art.status.replace("待", "");
              art.status = "已退回";
              art.rejectReason = reason;
              art.logs = (art.logs || []).concat(`${nowShort()} ${stage}退回 · ${actorName()}：${reason}`);
              STORE.log(actorName(), `门户稿件${stage}退回`, `${art.id} ${art.title}`);
              emitCms("article:reject", { article: art });
              toast("已退回投稿部门修改", "warn");
              onDone && onDone();
            }
          },
          {
            text: passLabel,
            type: "primary",
            onClick(ctx) {
              const opinion = ($("[name='opinion']", ctx.body)?.value || "").trim();
              const note = opinion ? `（意见：${opinion}）` : "";
              if (art.status === "待一审(部门)") {
                art.status = "待二审(党政办)";
                art.logs = (art.logs || []).concat(`${nowShort()} 一审通过 · ${actorName()}${note}`);
                STORE.log(actorName(), "门户稿件一审通过", `${art.id} ${art.title}`);
                emitCms("article:review1", { article: art });
                toast("一审通过，已流转至党政办二审", "ok");
              } else if (art.status === "待二审(党政办)") {
                art.status = "待三审(校领导)";
                art.logs = (art.logs || []).concat(`${nowShort()} 二审通过 · ${actorName()}${note}`);
                STORE.log(actorName(), "门户稿件二审通过", `${art.id} ${art.title}`);
                emitCms("article:review2", { article: art });
                toast("二审通过，已呈报分管校领导三审签发", "ok");
              } else if (isFinal) {
                art.status = "已发布";
                art.date = todayStr();
                art.logs = (art.logs || []).concat(`${nowShort()} 三审签发上线 · ${actorName()}${note}`);
                const synced = syncNoticeOnPublish(art);
                const toScreen = (art.channels || []).includes("展厅大屏");
                STORE.log(actorName(), "门户稿件三审签发上线", `${art.id} ${art.title}（${(art.channels || []).join("/")}）`);
                emitCms("article:publish", { article: art, syncedNotice: synced }, toScreen);
                toast(synced || toScreen ? "三审签发上线成功，官网与多端渠道已同步" : "三审签发上线成功，门户官网已实时更新", "ok");
              }
              onDone && onDone();
            }
          }
        ]
      : [
          ...(art.status === "已发布" ? [{ text: "去官网查看", icon: "global-line", onClick: () => App.go("portal", "news") }] : []),
          { text: "关闭", type: "primary" }
        ];

    drawer({
      title: `三审三校审核 · ${art.id}`,
      width: 760,
      body: `
        <div class="row wrap" style="gap:8px;margin-bottom:14px;">
          ${tag(art.cat, CAT_TAG[art.cat] || "brand")}
          ${tag(art.status, ST_TAG[art.status] || "")}
          ${art.top ? tag("置顶", "accent") : ""}
          ${(art.channels || []).map(c => tag(c)).join("")}
        </div>
        ${steps(reviewStepsOf(art))}
        <div class="mt16">${desc([
          ["稿件编号", `<span class="num">${esc(art.id)}</span>`],
          ["投稿部门", esc(art.from)],
          ["投稿人", esc(art.author || "—")],
          ["投稿日期", `<span class="num">${esc(art.date)}</span>`],
          ...(art.publishAt ? [["定时发布", `<span class="num">${esc(art.publishAt)}</span>`]] : []),
          ...(art.expireAt ? [["自动下架", `<span class="num">${esc(art.expireAt)}</span>`]] : []),
          ["发布渠道", (art.channels || ["门户官网"]).map(c => tag(c, c === "门户官网" ? "brand" : c === "展厅大屏" ? "accent" : "")).join(" "), true]
        ])}</div>

        <div class="card mt12">
          <div class="card-hd"><h3>稿件全文</h3><span class="muted" style="font-size:12px;">共 ${scan.charCount} 字</span></div>
          <div class="card-bd">
            ${art.img ? `<img class="cms-art-cover" src="${esc(art.img)}" alt="">` : ""}
            <h4 style="margin:0 0 8px;font-size:16px;color:var(--brand-deep);">${esc(art.title)}</h4>
            ${art.sum ? `<div class="cms-art-sum"><b>摘要：</b>${esc(art.sum)}</div>` : ""}
            <div class="cms-art-body">${esc(art.body || art.sum || "")}</div>
          </div>
        </div>

        <div class="card mt12">
          <div class="card-hd"><h3>敏感词与合规自动扫描</h3>${tag(scan.pass ? "全部通过" : `风险 ${scan.hits.length} 项`, scan.pass ? "ok" : "warn")}</div>
          <div class="card-bd">
            <div class="grid g2" style="gap:8px;">
              ${checks.map(([k, v]) => `<div class="row between" style="padding:7px 10px;border:1px solid var(--line-2);border-radius:var(--r-pc);font-size:12px;"><span>${icon("shield-check-line")} ${esc(k)}</span><span style="color:var(--ok);font-weight:500;">${esc(v)}</span></div>`).join("")}
            </div>
          </div>
        </div>

        <div class="card mt12">
          <div class="card-hd"><h3>历史流转记录</h3></div>
          <div class="card-bd">${timeline(parseLogs(art.logs))}</div>
        </div>

        ${isPending ? `<div class="card mt12">
          <div class="card-hd"><h3>审核意见</h3><span class="muted" style="font-size:12px;">审核人：${esc(actorName())}（${esc(actorRole())}）</span></div>
          <div class="card-bd">
            <textarea class="textarea" name="opinion" placeholder="填写审核意见（通过时选填；退回修改时必填原因）"></textarea>
            <div data-op-err style="font-size:12px;color:var(--danger);margin-top:4px;"></div>
            ${isFinal ? `<div class="cms-sync-note mt8">${icon("information-line")} 终审签发后将立即发布至门户官网，并同步推送所勾选的小程序、PC 工作台及展厅大屏。</div>` : ""}
          </div>
        </div>` : ""}`,
      footer
    });
  }

  PC.page("cms/review", {
    render(el, ctx) {
      const scoped = () => filterArticlesByScope(P.articles);
      let mode = "pending";

      el.innerHTML = `
        ${PC.header({
          title: "三审三校",
          desc: "严格落实“部门初审 → 党政办复审 → 分管校领导终审”三级发布制度，终审签发后实时同步官网、小程序与展厅大屏",
          actions: `<button class="btn" data-go-portal>${icon("global-line")}预览门户官网</button><button class="btn" data-go-art>${icon("article-line")}返回稿件库</button>`
        })}
        <div class="card">
          <div class="card-hd"><h3>三审三校标准流程</h3><span class="muted" style="font-size:12px;">全程留痕 · 自动敏感词预检 · 同步审计日志</span></div>
          <div class="card-bd" data-flow></div>
        </div>
        <div data-kpi></div>
        <div class="card">
          <div class="tabs" data-mode-tabs>
            <button class="tab on" data-mode="pending">待审队列 <span class="badge" data-pend-badge>0</span></button>
            <button class="tab" data-mode="all">全部流转记录</button>
          </div>
          <div data-tbl></div>
        </div>`;

      const renderTop = () => {
        const list = scoped();
        const s1 = list.filter(a => a.status === "待一审(部门)").length;
        const s2 = list.filter(a => a.status === "待二审(党政办)").length;
        const s3 = list.filter(a => a.status === "待三审(校领导)").length;
        const pub = list.filter(a => a.status === "已发布").length;
        $("[data-pend-badge]", el).textContent = s1 + s2 + s3;
        $("[data-flow]", el).innerHTML = steps([
          { label: "投稿与敏感词预检", meta: "科室 / 专业部投稿", state: "done" },
          { label: "一审 · 部门负责人", meta: `待审 ${s1} 篇`, state: s1 ? "cur" : "done" },
          { label: "二审 · 党政办宣传", meta: `待审 ${s2} 篇`, state: s2 ? "cur" : "" },
          { label: "三审 · 分管校领导", meta: `待签发 ${s3} 篇`, state: s3 ? "cur" : "" }
        ]);
        $("[data-kpi]", el).innerHTML = kpis([
          { label: "待一审（部门）", value: s1, unit: "篇", icon: "draft-line", tone: s1 ? "warn" : "", foot: "科室 / 专业部负责人核实事实" },
          { label: "待二审（党政办）", value: s2, unit: "篇", icon: "file-shield-2-line", tone: s2 ? "warn" : "", foot: "宣传干事核对格式与表述" },
          { label: "待三审（校领导）", value: s3, unit: "篇", icon: "shield-check-line", tone: s3 ? "warn" : "", foot: "分管校领导终审签发上线" },
          { label: "累计签发上线", value: pub, unit: "篇", icon: "checkbox-circle-line", foot: "敏感词预检通过率 100%" }
        ], 4);
      };

      const dataSource = () => {
        const list = scoped();
        return mode === "pending" ? list.filter(a => a.status.startsWith("待")) : list;
      };

      const tblApi = table($("[data-tbl]", el), {
        rowKey: "id",
        pageSize: 10,
        dataFn: dataSource,
        filters: [
          { key: "q", placeholder: "搜索稿件标题 / 投稿部门", match: (r, v) => (r.title + r.from + (r.author || "")).includes(v), width: 200 },
          { key: "status", label: "当前节点", type: "select", options: ["待一审(部门)", "待二审(党政办)", "待三审(校领导)", "已发布", "已退回", "已撤稿"], width: 145 },
          { key: "cat", label: "栏目", type: "select", options: CATS, width: 120 }
        ],
        columns: [
          { title: "编号", width: 82, render: r => `<span class="num muted">${esc(r.id)}</span>` },
          { title: "稿件标题", render: r => `<div class="ellipsis" style="max-width:320px;" title="${esc(r.title)}">${r.top ? tag("置顶", "accent") + " " : ""}<b>${esc(r.title)}</b></div>` },
          { title: "栏目", width: 96, render: r => tag(r.cat, CAT_TAG[r.cat] || "brand") },
          { title: "投稿部门", width: 135, render: r => esc(r.from) },
          { title: "分发渠道", width: 196, render: r => `<div class="row wrap" style="gap:4px;">${(r.channels || []).map(c => tag(channelShort(c), c === "门户官网" ? "brand" : c === "展厅大屏" ? "accent" : "")).join("")}</div>` },
          { title: "当前审核节点", width: 125, render: r => tag(r.status, ST_TAG[r.status] || "") },
          { title: "敏感词扫描", width: 96, render: () => tag("全部通过", "ok") },
          { title: "投稿日期", width: 96, render: r => `<span class="num muted">${esc(r.date)}</span>` },
          { title: "操作", cls: "c-ops", render: r => ops([{ op: "audit", text: r.status === "待三审(校领导)" ? "终审签发" : r.status.startsWith("待") ? "审核" : "查看记录" }]) }
        ],
        onRowClick: r => openReviewDrawer(r, () => { tblApi.reload(); renderTop(); }),
        onOp: (op, r) => openReviewDrawer(r, () => { tblApi.reload(); renderTop(); })
      });

      renderTop();
      registerHook("cms/review", el, () => { tblApi.reload(); renderTop(); });

      on(el, "click", "[data-mode]", (e, b) => {
        mode = b.dataset.mode;
        $$("[data-mode]", el).forEach(x => x.classList.toggle("on", x === b));
        tblApi.reload();
      });
      on(el, "click", "[data-go-portal]", () => App.go("portal"));
      on(el, "click", "[data-go-art]", () => PC.go("cms/articles"));

      if (ctx.params && ctx.params.id) {
        const target = P.articles.find(a => a.id === ctx.params.id);
        delete ctx.params.id;
        if (target) setTimeout(() => openReviewDrawer(target, () => { tblApi.reload(); renderTop(); }), 60);
      }
    }
  });

  // =========================================================
  // 5. 专题专栏建站（cms/topics）
  // =========================================================
  function openTopicDrawer(topic, onSaved) {
    const isEdit = !!topic;
    const fields = [
      { key: "title", label: "专题名称", required: true, full: true, placeholder: "例：2027 年广东省高水平中职学校中期验收专栏" },
      { key: "tag", label: "角标标签", required: true, placeholder: "例：国家级项目 / 质量保证 / 技能竞赛 / 校庆专题" },
      { key: "owner", label: "责任建设科室", type: "select", required: true, options: SOURCES },
      { key: "cover", label: "专题头图封面", type: "select", required: true, options: COVER_OPTIONS },
      { key: "articles", label: "归档文章数量", type: "number", required: true, placeholder: "初始关联篇数" },
      { key: "home", label: "首页专题区推荐", type: "radio", options: ["是", "否"] },
      { key: "enabled", label: "启用状态", type: "radio", options: ["启用", "停用"] },
      { key: "desc", label: "专题简介说明", type: "textarea", required: true, full: true, placeholder: "展示在官网专题卡片与专题聚合弹窗顶部" }
    ];
    const init = isEdit
      ? { title: topic.title, tag: topic.tag, owner: topic.owner, cover: topic.cover || "assets/campus-gate.jpg", articles: String(topic.articles || 0), home: topic.home !== false ? "是" : "否", enabled: topic.enabled !== false ? "启用" : "停用", desc: topic.desc }
      : { tag: "重点专题", owner: "党政办公室", cover: "assets/campus-3d.jpg", articles: "6", home: "是", enabled: "启用" };

    drawer({
      title: isEdit ? `编辑专题专栏 · ${topic.id}` : "30 秒新建专题专栏",
      width: 560,
      body(body) {
        body.innerHTML = `${form(fields, init)}<div class="cms-cover-prev" data-tp-prev><img src="${esc(init.cover)}" alt="专题封面"></div>`;
        on(body, "change", "[name='cover']", (e, s) => {
          $("[data-tp-prev]", body).innerHTML = `<img src="${esc(s.value)}" alt="专题封面">`;
        });
      },
      footer: [
        { text: "取消" },
        {
          text: isEdit ? "保存专题并同步官网" : "立即建站上线",
          type: "primary",
          onClick(ctx) {
            const v = readForm(ctx.body, fields);
            if (!v) return false;
            const en = v.enabled === "启用", home = v.home === "是", cnt = Math.max(0, Number(v.articles) || 0);
            if (isEdit) {
              Object.assign(topic, { title: v.title, tag: v.tag, owner: v.owner, cover: v.cover, articles: cnt, home, enabled: en, desc: v.desc, updated: todayStr() });
              STORE.log(actorName(), "更新门户专题专栏", `${topic.id} ${topic.title}`);
              toast("专题配置已保存并同步官网", "ok");
            } else {
              const id = "TP" + String(P.topics.length + 1).padStart(2, "0");
              const item = { id, title: v.title, tag: v.tag, owner: v.owner, cover: v.cover, articles: cnt, home, enabled: en, desc: v.desc, updated: todayStr() };
              P.topics.unshift(item);
              STORE.log(actorName(), "新建门户专题专栏", `${id} ${v.title}`);
              toast("新专题建站完成，已同步至官网「专题专栏」区块", "ok");
            }
            emitCms("topic:update");
            onSaved && onSaved();
          }
        }
      ]
    });
  }

  function openTopicPreviewModal(tp) {
    const related = P.articles.filter(a => a.status === "已发布" && (a.from === tp.owner || (a.title + (a.sum || "")).includes(tp.tag.slice(0, 2)))).slice(0, 5);
    modal({
      title: `专题预览 · ${esc(tp.title)}`,
      width: 720,
      body: `
        <img class="cms-art-cover" src="${esc(tp.cover || "assets/campus-gate.jpg")}" alt="">
        <div class="row wrap" style="gap:6px;margin-bottom:10px;">
          ${tag(tp.tag, "accent")} ${tag(tp.owner, "brand")} ${tp.home ? tag("首页推荐", "ok") : ""} ${tag(`归档 ${tp.articles} 篇`)}
        </div>
        <p style="margin:0 0 14px;color:var(--fg-2);line-height:1.75;font-size:13px;">${esc(tp.desc)}</p>
        <div class="card"><div class="card-hd"><h3>关联已发布稿件</h3><span class="muted" style="font-size:12px;">更新于 ${esc(tp.updated)}</span></div>
          <div class="card-bd">${related.length ? related.map(a => `<div class="row between" style="padding:7px 0;border-bottom:1px dashed var(--line-2);font-size:13px;"><span class="ellipsis">${esc(a.title)}</span><span class="num muted" style="font-size:12px;flex:none;margin-left:12px;">${esc(a.date)}</span></div>`).join("") : empty("暂无自动匹配稿件，可在投稿时按科室归档", "article-line")}</div>
        </div>`,
      footer: [
        { text: "在官网查看专题区", icon: "global-line", onClick: () => App.go("portal", "topics") },
        { text: "关闭", type: "primary" }
      ]
    });
  }

  PC.page("cms/topics", {
    render(el) {
      let viewMode = "cards"; // cards | table
      let kw = "";
      let stFilter = "";

      el.innerHTML = `
        ${PC.header({
          title: "专题专栏建站",
          desc: "承接学校官网 5 大既有专题并支持零代码 30 秒自助新建专题，实时同步官网「专题专栏」区块与聚合弹窗",
          actions: `
            <button class="btn" data-go-portal>${icon("global-line")}预览官网专题区</button>
            <button class="btn primary" data-add-topic>${icon("add-line")}30 秒新建专题</button>`
        })}
        <div data-kpi></div>
        <div class="card">
          <div class="tbl-toolbar" style="border-bottom:1px solid var(--line-2);">
            <div class="row wrap">
              <span class="input-search">${icon("search-line")}<input class="input" data-tp-q placeholder="搜索专题名称 / 责任科室 / 标签" style="width:230px;"></span>
              <select class="select" data-tp-st style="width:120px;"><option value="">全部状态</option><option value="on">已启用</option><option value="off">已停用</option><option value="home">首页推荐</option></select>
            </div>
            <div class="btn-group">
              <button class="btn sm on" data-tp-view="cards">${icon("grid-line")}卡片墙</button>
              <button class="btn sm" data-tp-view="table">${icon("list-unordered")}台账表</button>
            </div>
          </div>
          <div class="card-bd" data-tp-body></div>
        </div>`;

      const filtered = () => P.topics.filter(t => {
        if (kw && !(t.title + t.tag + t.owner + t.desc).includes(kw)) return false;
        if (stFilter === "on" && t.enabled === false) return false;
        if (stFilter === "off" && t.enabled !== false) return false;
        if (stFilter === "home" && !t.home) return false;
        return true;
      });

      const renderAll = () => {
        const onCnt = P.topics.filter(t => t.enabled !== false).length;
        const homeCnt = P.topics.filter(t => t.enabled !== false && t.home !== false).length;
        const artSum = P.topics.reduce((s, t) => s + (Number(t.articles) || 0), 0);

        $("[data-kpi]", el).innerHTML = kpis([
          { label: "专题专栏总数", value: P.topics.length, unit: "个", icon: "bookmark-line", foot: "含现官网 5 大核心专题" },
          { label: "已上线启用", value: onCnt, unit: `/ ${P.topics.length}`, icon: "checkbox-circle-line", foot: "官网专题墙实时可见" },
          { label: "首页推荐专题", value: homeCnt, unit: "个", icon: "star-line", foot: "优先在首页专题区展示" },
          { label: "专题归档文章", value: fmt(artSum), unit: "篇", icon: "article-line", foot: "覆盖示范校 / 诊改 / 助农等" }
        ], 4);

        const list = filtered();
        const body = $("[data-tp-body]", el);
        if (!list.length) { body.innerHTML = empty("未找到匹配的专题专栏", "bookmark-line"); return; }

        if (viewMode === "cards") {
          body.innerHTML = `<div class="cms-topic-grid">${list.map(t => `
            <div class="cms-topic-card ${t.enabled === false ? "off" : ""}">
              <div class="cms-topic-cover">
                <img src="${esc(t.cover || "assets/campus-gate.jpg")}" alt="${esc(t.title)}">
                <div class="cms-tc-top">
                  ${tag(t.tag, "accent")}
                  <div class="row" style="gap:4px;">${t.home ? tag("首页推荐", "ok") : ""}${t.enabled === false ? tag("已停用") : ""}</div>
                </div>
                <div class="cms-tc-bot">${esc(t.title)}</div>
              </div>
              <div class="cms-topic-bd">
                <div class="row between" style="font-size:12px;">
                  <span class="muted">${icon("building-2-line")} ${esc(t.owner)}</span>
                  <span class="num muted">${t.articles || 0} 篇 · ${esc(t.updated)}</span>
                </div>
                <p class="cms-topic-desc">${esc(t.desc)}</p>
              </div>
              <div class="cms-topic-ft">
                <div class="row" style="gap:6px;">
                  <button class="switch ${t.enabled !== false ? "on" : ""}" data-tp-toggle="${esc(t.id)}" title="启停开关"></button>
                  <span class="muted">${t.enabled !== false ? "启用" : "停用"}</span>
                </div>
                <div class="row" style="gap:4px;">
                  <button class="btn text" data-tp-prev="${esc(t.id)}">预览</button>
                  <button class="btn text" data-tp-home="${esc(t.id)}">${t.home ? "取消推荐" : "首页推荐"}</button>
                  <button class="btn text" data-tp-edit="${esc(t.id)}">编辑</button>
                  <button class="btn text danger" data-tp-del="${esc(t.id)}">删除</button>
                </div>
              </div>
            </div>`).join("")}</div>`;
        } else {
          body.innerHTML = `<div class="tbl-wrap"><table class="tbl">
            <thead><tr><th style="width:72px;">编号</th><th>专题名称与简介</th><th style="width:96px;">标签</th><th style="width:128px;">责任科室</th><th style="width:82px;text-align:right;">文章数</th><th style="width:94px;">最近更新</th><th style="width:76px;text-align:center;">首页推荐</th><th style="width:70px;text-align:center;">启用</th><th style="width:150px;">操作</th></tr></thead>
            <tbody>${list.map(t => `<tr>
              <td class="num muted">${esc(t.id)}</td>
              <td><b>${esc(t.title)}</b><div class="muted ellipsis" style="font-size:12px;max-width:320px;">${esc(t.desc)}</div></td>
              <td>${tag(t.tag, "accent")}</td>
              <td>${esc(t.owner)}</td>
              <td class="c-num">${t.articles || 0}</td>
              <td class="num muted">${esc(t.updated)}</td>
              <td style="text-align:center;"><button class="switch ${t.home ? "on" : ""}" data-tp-home="${esc(t.id)}"></button></td>
              <td style="text-align:center;"><button class="switch ${t.enabled !== false ? "on" : ""}" data-tp-toggle="${esc(t.id)}"></button></td>
              <td class="c-ops">
                <button class="btn text" data-tp-prev="${esc(t.id)}">预览</button>
                <button class="btn text" data-tp-edit="${esc(t.id)}">编辑</button>
                <button class="btn text danger" data-tp-del="${esc(t.id)}">删除</button>
              </td>
            </tr>`).join("")}</tbody></table></div>`;
        }
      };

      renderAll();
      registerHook("cms/topics", el, renderAll);

      on(el, "input", "[data-tp-q]", (e, i) => { kw = i.value.trim(); renderAll(); });
      on(el, "change", "[data-tp-st]", (e, s) => { stFilter = s.value; renderAll(); });
      on(el, "click", "[data-tp-view]", (e, b) => {
        viewMode = b.dataset.tpView;
        $$("[data-tp-view]", el).forEach(x => x.classList.toggle("on", x === b));
        renderAll();
      });
      on(el, "click", "[data-add-topic]", () => openTopicDrawer(null, renderAll));
      on(el, "click", "[data-tp-prev]", (e, b) => {
        const tp = P.topics.find(x => x.id === b.dataset.tpPrev);
        if (tp) openTopicPreviewModal(tp);
      });
      on(el, "click", "[data-tp-edit]", (e, b) => {
        const tp = P.topics.find(x => x.id === b.dataset.tpEdit);
        if (tp) openTopicDrawer(tp, renderAll);
      });
      on(el, "click", "[data-tp-toggle]", (e, b) => {
        const tp = P.topics.find(x => x.id === b.dataset.tpToggle);
        if (!tp) return;
        tp.enabled = tp.enabled === false;
        STORE.log(actorName(), tp.enabled ? "启用专题专栏" : "停用专题专栏", `${tp.id} ${tp.title}`);
        emitCms("topic:toggle");
        toast(tp.enabled ? `已启用专题「${tp.title}」` : `已停用专题「${tp.title}」`, "ok");
      });
      on(el, "click", "[data-tp-home]", (e, b) => {
        const tp = P.topics.find(x => x.id === b.dataset.tpHome);
        if (!tp) return;
        tp.home = !tp.home;
        STORE.log(actorName(), tp.home ? "设置首页推荐专题" : "取消首页推荐专题", `${tp.id} ${tp.title}`);
        emitCms("topic:home");
        toast(tp.home ? "已设为首页专题区推荐" : "已取消首页推荐", "ok");
      });
      on(el, "click", "[data-tp-del]", (e, b) => {
        const idx = P.topics.findIndex(x => x.id === b.dataset.tpDel);
        if (idx < 0) return;
        const tp = P.topics[idx];
        confirm(`确定删除专题《<b>${esc(tp.title)}</b>》吗？`, () => {
          P.topics.splice(idx, 1);
          STORE.log(actorName(), "删除专题专栏", `${tp.id} ${tp.title}`);
          emitCms("topic:delete");
          toast("专题已删除并同步官网", "ok");
        }, { danger: true, okText: "确认删除" });
      });
      on(el, "click", "[data-go-portal]", () => App.go("portal", "topics"));
    }
  });

  // =========================================================
  // 6. 宣传片与大屏总控（cms/media — 打通门户 ↔ 展厅大屏）
  // =========================================================
  const WELCOME_TEMPLATES = [
    { label: "兄弟院校考察", org: "河源技师学院考察团", text: "热烈欢迎 河源技师学院领导同仁莅临河源理工学校考察交流" },
    { label: "省市教育督导", org: "广东省教育厅高水平评估专家组", text: "热烈欢迎 省教育厅高水平中职学校建设评估专家组莅临指导" },
    { label: "校企合作签约", org: "河源高新区重点合作企业代表团", text: "热烈欢迎 河源高新区合作企业嘉宾莅临我校共商产教融合" }
  ];
  const SCHEME_META = [
    { key: "A", title: "方案 A · 3D 航拍总览", badge: "推荐默认", desc: "中央 3D 航拍校园全景 + 楼宇浮标 + 精简家底指标，适合外校观摩与省市检查总览。" },
    { key: "B", title: "方案 B · 3D + 监控物联", badge: "智慧物联", desc: "3D 校园视角切换 + 6 路实景视频墙 + 物联设备在线态势，突出实时可看可控。" },
    { key: "C", title: "方案 C · 迎宾宣传剧场", badge: "接待开场", desc: "宣传片巨幕播放 + 顶部定制迎宾横幅 + 39 年发展里程碑，适合来访暖场与无人轮播。" }
  ];

  const BGM_OPTIONS = [
    { value: "epic", label: "恢弘启航（钢琴弦乐）" },
    { value: "tech", label: "现代科技（产教实训）" },
    { value: "warm", label: "温暖人文（校园文化）" },
    { value: "none", label: "无背景音乐" }
  ];
  const VOICE_OPTIONS = ["男播音（新闻专题）", "女播音（温暖人文）", "浏览器语音合成"];
  const bgmLabel = k => (window.MEDIA && MEDIA.BGM_STYLES[k] && MEDIA.BGM_STYLES[k].name) || "恢弘启航（钢琴弦乐）";

  function openVideoDrawer(video, onSaved) {
    const isEdit = !!video;
    const origChapCap = isEdit && video.chapters && video.chapters[0] ? video.chapters[0].cap : "";
    const fields = [
      { key: "title", label: "宣传片名称", required: true, full: true, placeholder: "例：2027 产教融合与智慧实训纪实宣传片" },
      { key: "tag", label: "分类标签", required: true, placeholder: "例：校形象片 / 产教融合 / 竞赛成果 / 服务地方" },
      { key: "duration", label: "片长（分:秒）", required: true, placeholder: "例：01:02" },
      { key: "cover", label: "封面画面", type: "select", required: true, options: COVER_OPTIONS },
      { key: "voice", label: "播音解说人声", type: "select", required: true, options: VOICE_OPTIONS },
      { key: "bgm", label: "背景配乐风格", type: "select", required: true, options: BGM_OPTIONS },
      { key: "isDefault", label: "设为大屏默认播放片", type: "radio", options: ["是", "否"] },
      { key: "summary", label: "宣传片简介", type: "textarea", required: true, full: true, placeholder: "展示在官网影音记录与大屏剧场下方" },
      { key: "chap1", label: "首章标题（选填）", full: true, placeholder: "例：校门启幕 · 三十九载职教初心" },
      { key: "chap1Cap", label: "首章播音解说词（修改后试播即时朗读新文案）", type: "textarea", full: true, placeholder: "输入播音字幕解说词，系统自动压低配乐同步播报" }
    ];
    const init = isEdit
      ? {
          title: video.title, tag: video.tag, duration: video.duration, cover: video.cover || "assets/campus-gate.jpg",
          voice: video.voice || "男播音（新闻专题）", bgm: video.bgm || "epic",
          isDefault: video.isDefault ? "是" : "否", summary: video.summary,
          chap1: (video.chapters && video.chapters[0] && video.chapters[0].title) || "",
          chap1Cap: origChapCap
        }
      : { tag: "产教融合", duration: "00:45", cover: "assets/campus-lab.jpg", voice: "浏览器语音合成", bgm: "tech", isDefault: "否", chap1Cap: "" };

    drawer({
      title: isEdit ? `编辑宣传片 · ${video.id}` : "新增校园宣传片",
      width: 580,
      onClose() { if (window.MEDIA) MEDIA.stopBgm(); },
      body(body) {
        body.innerHTML = `${form(fields, init)}
          <div class="row between" style="margin-top:10px;gap:8px;">
            <span class="muted" style="font-size:12px;">可先试听配乐效果，保存后自动同步展厅大屏与门户官网</span>
            <button type="button" class="btn sm" data-try-bgm>${icon("music-2-line")}试听所选配乐</button>
          </div>
          <div class="cms-cover-prev" data-v-prev><img src="${esc(init.cover)}" alt="封面"></div>`;
        on(body, "change", "[name='cover']", (e, s) => {
          $("[data-v-prev]", body).innerHTML = `<img src="${esc(s.value)}" alt="封面">`;
        });
        on(body, "click", "[data-try-bgm]", () => {
          const sel = $("[name='bgm']", body);
          const style = sel ? sel.value : "epic";
          if (style === "none") { window.MEDIA && MEDIA.stopBgm(); return toast("当前选择为「无背景音乐」", "info"); }
          if (window.MEDIA) { MEDIA.previewBgm(style, 6500); toast(`正在试听：${bgmLabel(style)}`, "info"); }
        });
      },
      footer: [
        { text: "取消" },
        {
          text: "保存并同步官网与大屏",
          type: "primary",
          onClick(ctx) {
            const v = readForm(ctx.body, fields);
            if (!v) return false;
            const makeDef = v.isDefault === "是";
            if (makeDef) SCR.videos.forEach(x => { x.isDefault = false; });
            if (isEdit) {
              Object.assign(video, { title: v.title, tag: v.tag, duration: v.duration, cover: v.cover, voice: v.voice, bgm: v.bgm, summary: v.summary, isDefault: makeDef });
              if (video.chapters && video.chapters[0]) {
                if (v.chap1) video.chapters[0].title = v.chap1;
                if (v.chap1Cap && v.chap1Cap !== origChapCap) {
                  video.chapters[0].cap = v.chap1Cap;
                  delete video.chapters[0].audio; // 自定义文案后由语音合成实时播报
                } else if (v.voice === "浏览器语音合成") {
                  delete video.chapters[0].audio;
                }
              }
              if (makeDef) SCR.activeVideoId = video.id;
              STORE.log(actorName(), "编辑校园宣传片", `${video.id} ${video.title}（${v.voice} / ${bgmLabel(v.bgm)}）`);
            } else {
              const id = "VID" + String(SCR.videos.length + 1).padStart(2, "0");
              const item = {
                id, title: v.title, duration: v.duration, tag: v.tag, cover: v.cover, voice: v.voice, bgm: v.bgm, isDefault: makeDef, summary: v.summary,
                chapters: [
                  { t: "00:00", title: v.chap1 || v.title, img: v.cover, cap: v.chap1Cap || v.summary },
                  { t: "00:20", title: "现代化校园与产教融合实践", img: "assets/campus-3d.jpg", cap: `河源理工学校 ${SCHOOL.areaMu} 亩校园与 ${SCHOOL.labs} 间实训室持续服务地方产业升级。` }
                ]
              };
              SCR.videos.push(item);
              if (makeDef) SCR.activeVideoId = id;
              STORE.log(actorName(), "新增校园宣传片", `${id} ${v.title}`);
            }
            emitCms("media:video", {}, true);
            toast("宣传片播音与配乐已保存，官网与展厅大屏已同步", "ok");
            onSaved && onSaved();
          }
        }
      ]
    });
  }

  function openCameraModal(cam, onSaved) {
    const fields = [
      { key: "name", label: "监控点位名称", required: true, full: true },
      { key: "zone", label: "所属校园分区", required: true },
      { key: "status", label: "运行状态", type: "select", required: true, options: ["在线", "预警", "维护中"] },
      { key: "img", label: "画面参考图", type: "select", required: true, options: COVER_OPTIONS },
      { key: "metric", label: "大屏叠加指标文案", required: true, full: true }
    ];
    modal({
      title: `编辑监控点位 · ${cam.id}`,
      width: 560,
      body: form(fields, cam),
      footer: [
        { text: "取消" },
        {
          text: "保存并同步大屏",
          type: "primary",
          onClick(ctx) {
            const v = readForm(ctx.body, fields);
            if (!v) return false;
            Object.assign(cam, { name: v.name, zone: v.zone, status: v.status, img: v.img, metric: v.metric, alert: v.status === "预警" });
            STORE.log(actorName(), "编辑实景监控点位", `${cam.id} ${cam.name}`);
            emitCms("media:camera", { camera: cam }, true);
            toast("监控点位配置已同步至展厅大屏", "ok");
            onSaved && onSaved();
          }
        }
      ]
    });
  }

  PC.page("cms/media", {
    render(el) {
      el.innerHTML = `
        ${PC.header({
          title: "宣传片与大屏总控",
          desc: "集中管控校园宣传片库、展厅大屏综合方案、来访迎宾横幅、自动巡展与 6 路实景监控点，实时同步官网影音与展厅大屏",
          actions: `
            <button class="btn" data-go-portal>${icon("global-line")}预览官网影音</button>
            <button class="btn primary" data-go-cockpit>${icon("tv-2-line")}打开展厅大屏</button>`
        })}
        <div data-kpi></div>
        <div class="card" data-tabs></div>`;

      const renderKpi = () => {
        const sch = SCHEME_META.find(s => s.key === SCR.defaultScheme) || SCHEME_META[0];
        const camOn = SCR.cameras.filter(c => c.enabled !== false && c.status !== "维护中").length;
        $("[data-kpi]", el).innerHTML = kpis([
          { label: "校园宣传片库", value: SCR.videos.length, unit: "部", icon: "play-circle-line", foot: "同步官网影音记录与大屏剧场" },
          { label: "默认大屏方案", value: `方案 ${sch.key}`, icon: "tv-2-line", foot: sch.title.replace(/^方案 [ABC] · /, "") },
          { label: "来访迎宾模式", value: SCR.welcomeEnabled ? "已开启" : "待命", icon: "flag-line", tone: SCR.welcomeEnabled ? "warn" : "", foot: SCR.welcomeEnabled ? esc(SCR.welcomeOrg) : "可在下方一键启用迎宾横幅" },
          { label: "实景监控点位", value: camOn, unit: `/ ${SCR.cameras.length} 路`, icon: "vidicon-line", foot: SCR.privacyMask ? "视察隐私二级脱敏：已开" : "实时接入展厅大屏视频墙" }
        ], 4);
      };

      let reloadVideos = null, reloadScreen = null, reloadGallery = null;

      tabs($("[data-tabs]", el), [
        {
          key: "videos",
          label: "校园宣传片库",
          badge: SCR.videos.length,
          render(box) {
            const draw = () => {
              box.innerHTML = `
                <div class="tbl-toolbar" style="border-bottom:1px solid var(--line-2);">
                  <span class="muted" style="font-size:13px;">维护校方宣传片与章节解说；设为默认后，大屏「迎宾宣传剧场」与官网「校园影音」自动置顶播放</span>
                  <button class="btn primary sm" data-add-vid>${icon("add-line")}新增宣传片</button>
                </div>
                <div class="card-bd">
                  <div class="cms-video-grid">
                    ${SCR.videos.map(v => {
                      const isDef = v.isDefault || SCR.activeVideoId === v.id;
                      return `<div class="cms-video-card ${isDef ? "def" : ""}">
                        <div class="cms-video-thumb" data-play-vid="${esc(v.id)}">
                          <img src="${esc(v.cover || "assets/campus-gate.jpg")}" alt="${esc(v.title)}">
                          <div class="cms-video-play">${icon("play-circle-line")}</div>
                          <span class="cms-video-dur">${esc(v.duration)}</span>
                        </div>
                        <div class="cms-video-info">
                          <div class="row wrap" style="gap:5px;">
                            ${tag(v.tag, "brand")}
                            ${isDef ? tag("大屏默认播放", "accent") : ""}
                            <span class="muted" style="font-size:11px;">${(v.chapters || []).length} 个章节</span>
                          </div>
                          <b style="font-size:14px;line-height:1.45;color:var(--brand-deep);">${esc(v.title)}</b>
                          <div class="row wrap" style="gap:8px;font-size:11px;color:var(--fg-2);">
                            <span class="row" style="gap:3px;">${icon("mic-line")}${esc(v.voice || "播音解说")}</span>
                            <span class="row" style="gap:3px;">${icon("music-2-line")}${esc(bgmLabel(v.bgm || "epic"))}</span>
                          </div>
                          <div class="muted" style="font-size:12px;line-height:1.55;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden;">${esc(v.summary)}</div>
                          <div class="row wrap" style="gap:5px;margin-top:auto;padding-top:6px;">
                            <button class="btn sm primary" data-play-vid="${esc(v.id)}">${icon("play-circle-line")}带声试播</button>
                            <button class="btn sm" data-bgm-vid="${esc(v.id)}" title="试听背景配乐">${icon("music-2-line")}配乐</button>
                            ${!isDef ? `<button class="btn sm" data-def-vid="${esc(v.id)}">设为默认</button>` : ""}
                            <button class="btn text" data-edit-vid="${esc(v.id)}">编辑</button>
                            <button class="btn text danger" data-del-vid="${esc(v.id)}">删除</button>
                          </div>
                        </div>
                      </div>`;
                    }).join("")}
                  </div>
                </div>`;
            };
            reloadVideos = draw;
            draw();

            on(box, "click", "[data-add-vid]", () => openVideoDrawer(null, () => { draw(); renderKpi(); }));
            on(box, "click", "[data-play-vid]", (e, b) => {
              const v = SCR.videos.find(x => x.id === b.dataset.playVid);
              if (v) openVideoPlayerModal(v);
            });
            on(box, "click", "[data-bgm-vid]", (e, b) => {
              const v = SCR.videos.find(x => x.id === b.dataset.bgmVid);
              if (!v || !window.MEDIA) return;
              const style = v.bgm || "epic";
              if (style === "none") { MEDIA.stopBgm(); return toast("该影片配置为无背景音乐", "info"); }
              MEDIA.previewBgm(style, 6500);
              toast(`正在试听《${v.title}》背景配乐：${bgmLabel(style)}`, "info");
            });
            on(box, "click", "[data-def-vid]", (e, b) => {
              const v = SCR.videos.find(x => x.id === b.dataset.defVid);
              if (!v) return;
              SCR.videos.forEach(x => { x.isDefault = x === v; });
              SCR.activeVideoId = v.id;
              STORE.log(actorName(), "设置大屏默认宣传片", `${v.id} ${v.title}`);
              emitCms("media:default-video", { video: v }, true);
              toast(`已将《${v.title}》设为默认播放片，官网与大屏已同步`, "ok");
            });
            on(box, "click", "[data-edit-vid]", (e, b) => {
              const v = SCR.videos.find(x => x.id === b.dataset.editVid);
              if (v) openVideoDrawer(v, () => { draw(); renderKpi(); });
            });
            on(box, "click", "[data-del-vid]", (e, b) => {
              if (SCR.videos.length <= 1) return toast("至少保留 1 部宣传片", "warn");
              const idx = SCR.videos.findIndex(x => x.id === b.dataset.delVid);
              if (idx < 0) return;
              const v = SCR.videos[idx];
              confirm(`确定删除宣传片《<b>${esc(v.title)}</b>》吗？`, () => {
                SCR.videos.splice(idx, 1);
                if (SCR.activeVideoId === v.id) { SCR.videos[0].isDefault = true; SCR.activeVideoId = SCR.videos[0].id; }
                STORE.log(actorName(), "删除校园宣传片", `${v.id} ${v.title}`);
                emitCms("media:delete-video", {}, true);
                toast("宣传片已删除并同步官网与大屏", "ok");
              }, { danger: true, okText: "确认删除" });
            });
          }
        },
        {
          key: "screen",
          label: "展厅大屏接待总控",
          render(box) {
            const draw = () => {
              box.innerHTML = `
                <div class="card-bd col gap16">
                  <div>
                    <div style="font-size:14px;font-weight:600;color:var(--brand-deep);margin-bottom:8px;">1. 选择展厅综合大屏默认方案</div>
                    <div class="cms-scheme-grid">
                      ${SCHEME_META.map(s => `
                        <button type="button" class="cms-scheme-card ${SCR.defaultScheme === s.key ? "on" : ""}" data-pick-scheme="${s.key}">
                          <div class="row between"><b style="font-size:14px;">${esc(s.title)}</b>${SCR.defaultScheme === s.key ? tag("当前默认", "brand") : tag(s.badge)}</div>
                          <div class="muted" style="font-size:12px;line-height:1.6;">${esc(s.desc)}</div>
                        </button>`).join("")}
                    </div>
                  </div>

                  <div style="border-top:1px solid var(--line-2);padding-top:14px;">
                    <div class="row between wrap" style="margin-bottom:10px;">
                      <div class="row" style="gap:10px;">
                        <span style="font-size:14px;font-weight:600;color:var(--brand-deep);">2. 来访迎宾横幅控制</span>
                        <button type="button" class="switch ${SCR.welcomeEnabled ? "on" : ""}" data-sc-wel-sw></button>
                        <span class="muted" style="font-size:12px;" data-wel-hint>${SCR.welcomeEnabled ? "大屏顶部实时显示迎宾横幅" : "当前未启用迎宾横幅"}</span>
                      </div>
                      <div class="row wrap" style="gap:6px;">
                        <span class="muted" style="font-size:12px;">常用模板一键填入：</span>
                        ${WELCOME_TEMPLATES.map((t, i) => `<button type="button" class="btn sm" data-wel-tpl="${i}">${icon("flag-line")}${esc(t.label)}</button>`).join("")}
                      </div>
                    </div>
                    <div class="form">
                      <div class="fi"><label>来访单位名称</label><input class="input" name="welcomeOrg" value="${esc(SCR.welcomeOrg || "")}" placeholder="例：河源技师学院考察团"></div>
                      <div class="fi"><label>大屏默认宣传片</label>
                        <select class="select" name="activeVideoId">${SCR.videos.map(v => `<option value="${esc(v.id)}" ${SCR.activeVideoId === v.id ? "selected" : ""}>${esc(v.title)}（${esc(v.duration)}）</option>`).join("")}</select>
                      </div>
                      <div class="fi full"><label>迎宾横幅主文案</label><input class="input" name="welcomeText" value="${esc(SCR.welcomeText || "")}" placeholder="例：热烈欢迎 各位领导莅临河源理工学校考察指导"></div>
                    </div>
                    <div class="mt12">
                      <div class="muted" style="font-size:12px;margin-bottom:6px;">大屏迎宾横幅实时预览：</div>
                      <div class="cms-welcome-preview ${SCR.welcomeEnabled ? "" : "off"}" data-wel-prev>
                        ${icon("flag-line")}<span>${esc(SCR.welcomeText || "热烈欢迎各位领导莅临河源理工学校考察指导")}</span>
                      </div>
                    </div>
                  </div>

                  <div style="border-top:1px solid var(--line-2);padding-top:14px;">
                    <div style="font-size:14px;font-weight:600;color:var(--brand-deep);margin-bottom:10px;">3. 自动巡展轮播与视察隐私控制</div>
                    <div class="grid g2">
                      <div class="card" style="box-shadow:none;"><div class="card-bd row between">
                        <div>
                          <div style="font-weight:600;font-size:13px;">展厅自动巡展轮播</div>
                          <div class="muted" style="font-size:12px;margin-top:2px;">无人值守时按间隔自动切换 3D 综合屏与专题业务屏</div>
                        </div>
                        <div class="row">
                          <select class="select" name="tourSeconds" style="width:94px;">
                            ${[10, 15, 20, 30, 45].map(sec => `<option value="${sec}" ${Number(SCR.tourSeconds) === sec ? "selected" : ""}>${sec} 秒/屏</option>`).join("")}
                          </select>
                          <button type="button" class="switch ${SCR.autoTour ? "on" : ""}" data-sc-tour-sw></button>
                        </div>
                      </div></div>
                      <div class="card" style="box-shadow:none;"><div class="card-bd row between">
                        <div>
                          <div style="font-weight:600;font-size:13px;">视察隐私二级脱敏</div>
                          <div class="muted" style="font-size:12px;margin-top:2px;">外校观摩与领导检查时，自动隐藏学生姓名与心理预警明细</div>
                        </div>
                        <button type="button" class="switch ${SCR.privacyMask ? "on" : ""}" data-sc-mask-sw></button>
                      </div></div>
                    </div>
                  </div>

                  <div class="row between" style="border-top:1px solid var(--line-2);padding-top:14px;">
                    <span class="muted" style="font-size:12px;">${icon("information-line")} 所有参数保存后立即写入共享状态并广播至展厅大屏</span>
                    <div class="row">
                      <button type="button" class="btn" data-save-screen>${icon("check-line")}保存大屏配置</button>
                      <button type="button" class="btn accent" data-save-go-screen>${icon("tv-2-line")}保存并立即切至大屏查看效果</button>
                    </div>
                  </div>
                </div>`;
            };
            reloadScreen = draw;
            draw();

            let pendingScheme = SCR.defaultScheme;
            let pendingWel = !!SCR.welcomeEnabled;
            let pendingTour = !!SCR.autoTour;
            let pendingMask = !!SCR.privacyMask;

            const syncPendingFromDom = () => {
              pendingScheme = SCR.defaultScheme;
              pendingWel = !!SCR.welcomeEnabled;
              pendingTour = !!SCR.autoTour;
              pendingMask = !!SCR.privacyMask;
            };
            const updatePreview = () => {
              const txt = ($("[name='welcomeText']", box)?.value || "").trim() || "热烈欢迎各位领导莅临河源理工学校考察指导";
              const prev = $("[data-wel-prev]", box);
              const hint = $("[data-wel-hint]", box);
              if (hint) hint.textContent = pendingWel ? "大屏顶部实时显示迎宾横幅" : "当前未启用迎宾横幅";
              if (prev) {
                prev.classList.toggle("off", !pendingWel);
                prev.innerHTML = `${icon("flag-line")}<span>${esc(txt)}</span>`;
              }
            };
            const saveScreen = (jump) => {
              const org = ($("[name='welcomeOrg']", box)?.value || "").trim();
              const text = ($("[name='welcomeText']", box)?.value || "").trim();
              const vid = $("[name='activeVideoId']", box)?.value || SCR.activeVideoId;
              const secs = Number($("[name='tourSeconds']", box)?.value) || 20;
              SCR.defaultScheme = pendingScheme;
              SCR.welcomeEnabled = pendingWel;
              SCR.welcomeOrg = org || "来访考察团";
              SCR.welcomeText = text || "热烈欢迎各位领导莅临河源理工学校考察指导";
              SCR.autoTour = pendingTour;
              SCR.tourSeconds = secs;
              SCR.privacyMask = pendingMask;
              SCR.activeVideoId = vid;
              SCR.videos.forEach(v => { v.isDefault = v.id === vid; });
              STORE.log(actorName(), "更新展厅大屏接待总控", `方案 ${SCR.defaultScheme} · 迎宾：${SCR.welcomeEnabled ? SCR.welcomeOrg : "关"} · 巡展：${SCR.autoTour ? secs + "秒" : "关"}`);
              emitCms("screen:config", { screen: SCR }, true);
              toast("展厅大屏总控配置已保存并实时生效", "ok");
              if (jump) App.go("cockpit");
            };

            on(box, "click", "[data-pick-scheme]", (e, b) => {
              pendingScheme = b.dataset.pickScheme;
              $$("[data-pick-scheme]", box).forEach(x => x.classList.toggle("on", x === b));
            });
            on(box, "click", "[data-sc-wel-sw]", (e, b) => {
              pendingWel = !pendingWel;
              b.classList.toggle("on", pendingWel);
              updatePreview();
            });
            on(box, "click", "[data-sc-tour-sw]", (e, b) => {
              pendingTour = !pendingTour;
              b.classList.toggle("on", pendingTour);
            });
            on(box, "click", "[data-sc-mask-sw]", (e, b) => {
              pendingMask = !pendingMask;
              b.classList.toggle("on", pendingMask);
            });
            on(box, "click", "[data-wel-tpl]", (e, b) => {
              const tpl = WELCOME_TEMPLATES[+b.dataset.welTpl];
              if (!tpl) return;
              const orgI = $("[name='welcomeOrg']", box), txtI = $("[name='welcomeText']", box);
              if (orgI) orgI.value = tpl.org;
              if (txtI) txtI.value = tpl.text;
              pendingWel = true;
              const sw = $("[data-sc-wel-sw]", box);
              if (sw) sw.classList.add("on");
              updatePreview();
              toast(`已填入「${tpl.label}」迎宾模板并勾选开启`, "info");
            });
            on(box, "input", "[name='welcomeText']", updatePreview);
            on(box, "click", "[data-save-screen]", () => saveScreen(false));
            on(box, "click", "[data-save-go-screen]", () => saveScreen(true));
            syncPendingFromDom();
          }
        },
        {
          key: "gallery",
          label: "校园图库与实景监控点",
          badge: SCR.cameras.length,
          render(box) {
            const ASSETS = [
              { src: "assets/campus-gate.jpg", name: "河源理工学校实景校门", use: "门户首屏主图 · 走进校园 · 宣传片片头", spec: "16:9 高清实景 · 东环路大学城校本部" },
              { src: "assets/campus-3d.jpg", name: "3D 航拍智慧校园鸟瞰图", use: "展厅综合大屏方案 A/B 主视觉 · 专题封面", spec: "3D 鸟瞰全景 · 600 亩 18 栋楼宇" },
              { src: "assets/campus-lab.jpg", name: "尚技楼智能制造实训车间", use: "产教融合焦点图 · 虚拟仿真专题 · 监控点", spec: "实训实景 · 五轴数控与工业机器人" }
            ];
            const draw = () => {
              box.innerHTML = `
                <div class="card-bd col gap16">
                  <div>
                    <div style="font-size:14px;font-weight:600;color:var(--brand-deep);margin-bottom:10px;">校园实景与 3D 视觉素材库</div>
                    <div class="cms-gallery-grid">
                      ${ASSETS.map(a => `
                        <div class="cms-gal-card">
                          <img src="${esc(a.src)}" alt="${esc(a.name)}" data-gal-zoom="${esc(a.src)}" data-gal-title="${esc(a.name)}">
                          <div class="bd">
                            <b style="font-size:14px;display:block;">${esc(a.name)}</b>
                            <div class="muted" style="font-size:12px;margin-top:3px;">${esc(a.use)}</div>
                            <div class="muted" style="font-size:11px;margin-top:4px;">${esc(a.spec)}</div>
                          </div>
                        </div>`).join("")}
                    </div>
                  </div>
                  <div style="border-top:1px solid var(--line-2);padding-top:14px;">
                    <div class="row between" style="margin-bottom:10px;">
                      <span style="font-size:14px;font-weight:600;color:var(--brand-deep);">6 路校园实景监控点位管理（联动展厅大屏方案 B 与安全屏）</span>
                      <span class="muted" style="font-size:12px;">全校接入 ${SCHOOL.cameras} 路摄像头，以下为展厅精选 6 路重点画面</span>
                    </div>
                    <div class="tbl-wrap">
                      <table class="tbl">
                        <thead><tr><th style="width:70px;">编号</th><th style="width:94px;">画面预览</th><th>监控点位名称</th><th style="width:110px;">所属分区</th><th style="width:80px;">状态</th><th>叠加实时指标</th><th style="width:74px;text-align:center;">大屏显示</th><th style="width:90px;">操作</th></tr></thead>
                        <tbody>
                          ${SCR.cameras.map(c => `<tr>
                            <td class="num muted">${esc(c.id)}</td>
                            <td><img class="cms-mini-thumb" style="width:68px;height:40px;" src="${esc(c.img)}" alt=""></td>
                            <td><b>${esc(c.name)}</b></td>
                            <td>${esc(c.zone)}</td>
                            <td>${tag(c.status, c.status === "在线" ? "ok" : c.status === "预警" ? "danger" : "warn")}</td>
                            <td class="sub">${esc(c.metric)}</td>
                            <td style="text-align:center;"><button class="switch ${c.enabled !== false ? "on" : ""}" data-cam-toggle="${esc(c.id)}"></button></td>
                            <td class="c-ops"><button class="btn text" data-cam-edit="${esc(c.id)}">编辑</button></td>
                          </tr>`).join("")}
                        </tbody>
                      </table>
                    </div>
                  </div>
                </div>`;
            };
            reloadGallery = draw;
            draw();

            on(box, "click", "[data-gal-zoom]", (e, img) => {
              modal({
                title: img.dataset.galTitle || "素材预览",
                width: 720,
                body: `<img src="${esc(img.dataset.galZoom)}" style="width:100%;border-radius:4px;display:block;">`
              });
            });
            on(box, "click", "[data-cam-toggle]", (e, b) => {
              const c = SCR.cameras.find(x => x.id === b.dataset.camToggle);
              if (!c) return;
              c.enabled = c.enabled === false;
              STORE.log(actorName(), c.enabled ? "大屏显示监控点位" : "大屏隐藏监控点位", `${c.id} ${c.name}`);
              emitCms("media:camera", { camera: c }, true);
              toast(c.enabled ? `已在大屏显示「${c.name}」` : `已在大屏隐藏「${c.name}」`, "ok");
            });
            on(box, "click", "[data-cam-edit]", (e, b) => {
              const c = SCR.cameras.find(x => x.id === b.dataset.camEdit);
              if (c) openCameraModal(c, () => { draw(); renderKpi(); });
            });
          }
        }
      ]);

      renderKpi();
      registerHook("cms/media", el, () => {
        renderKpi();
        if (reloadVideos) reloadVideos();
        if (reloadGallery) reloadGallery();
        const b0 = $(".tabs .tab[data-k='videos'] .badge", el);
        if (b0) b0.textContent = SCR.videos.length;
      });
      on(el, "click", "[data-go-portal]", () => App.go("portal", "vr"));
      on(el, "click", "[data-go-cockpit]", () => App.go("cockpit"));
    }
  });

  // =========================================================
  // 7. 专业部与办事指南（cms/depts）+ 兼容别名（cms/guides）
  // =========================================================
  const LEVEL_TAG = { "全日制": "", "三二分段": "brand", "3+4中本贯通": "accent" };

  function openDeptIntroDrawer(dept, onSaved) {
    const info = P.deptIntros[dept.name] || (P.deptIntros[dept.name] = { alias: dept.short + "系", intro: "", highlight: "" });
    const fields = [
      { key: "deptName", label: "专业部标准名称", type: "readonly", full: true, value: `<b>${esc(dept.name)}</b> <span class="muted" style="margin-left:8px;">（组织主数据）</span>` },
      { key: "alias", label: "系部对外别名", required: true, full: true, placeholder: "例：智能制造系 / 交通旅游 / 汽修系" },
      { key: "highlight", label: "特色标签", required: true, full: true, placeholder: "多个标签可用 · 分隔" },
      { key: "intro", label: "专业部宣传简介", type: "textarea", required: true, full: true, placeholder: "展示在门户官网“招生专栏与 5 大专业部”对应卡片" }
    ];
    const totalPlan = dept.items.reduce((s, i) => s + i.plan, 0);

    drawer({
      title: `维护专业部展示页 · ${dept.name}`,
      width: 960,
      body(body) {
        body.innerHTML = `
          <div class="cms-drawer-split">
            <div class="card">
              <div class="card-hd"><h3>门户宣传内容（可编辑）</h3>${tag("同步官网", "brand")}</div>
              <div class="card-bd">${form(fields, info)}</div>
            </div>
            <div class="card">
              <div class="card-hd"><h3>专业与招生计划（只读引用）</h3><span class="num muted" style="font-size:12px;">${dept.majors.length} 专业 · ${dept.items.length} 项目 · 计划 ${fmt(totalPlan)} 人</span></div>
              <div class="card-bd">
                <div class="cms-sync-note" style="margin-bottom:12px;">${icon("database-2-line")} 专业与计划同源引用教务/招生主库，无需重复录入</div>
                <table class="tbl">
                  <thead><tr><th>专业名称</th><th>培养层次</th><th style="text-align:right;">招生计划</th></tr></thead>
                  <tbody>${dept.items.map(it => `<tr><td>${esc(it.name)}</td><td>${tag(it.level === "3+4中本贯通" ? "3+4 中本贯通" : it.level, LEVEL_TAG[it.level] || "")}</td><td class="c-num">${fmt(it.plan)} 人</td></tr>`).join("")}</tbody>
                </table>
              </div>
            </div>
          </div>`;
        const ta = $("textarea[name='intro']", body);
        if (ta) ta.style.minHeight = "140px";
      },
      footer: [
        { text: "取消" },
        {
          text: "保存并同步官网",
          type: "primary",
          onClick(ctx) {
            const v = readForm(ctx.body, fields);
            if (!v) return false;
            Object.assign(info, { alias: v.alias, highlight: v.highlight, intro: v.intro });
            STORE.log(actorName(), "更新专业部官网展示页", `${dept.name}（${info.alias}）`);
            emitCms("dept:update", { dept: dept.name });
            toast(`${dept.name}简介已保存，官网「招生与专业部」已实时同步`, "ok");
            onSaved && onSaved();
          }
        }
      ]
    });
  }

  function openGuideItemModal(guide, itemIdx, onSaved) {
    const isEdit = itemIdx != null && itemIdx >= 0;
    const row = isEdit ? guide.items[itemIdx] : ["", "小程序申请", "1 个工作日"];
    const fields = [
      { key: "title", label: "办事事项名称", required: true, full: true, placeholder: "例：成绩证明 / 在读证明" },
      { key: "way", label: "办理方式", required: true, placeholder: "例：小程序申请 / OA 线上办理 / 现场办理" },
      { key: "sla", label: "办结时限", required: true, placeholder: "例：即时 / 1 个工作日 / 3 小时内响应" }
    ];
    modal({
      title: isEdit ? `编辑办事事项 · ${guide.name}` : `新增办事事项 · ${guide.name}`,
      body: form(fields, { title: row[0], way: row[1], sla: row[2] }),
      footer: [
        { text: "取消" },
        {
          text: "保存并同步官网",
          type: "primary",
          onClick(ctx) {
            const v = readForm(ctx.body, fields);
            if (!v) return false;
            const next = [v.title, v.way, v.sla];
            if (isEdit) { guide.items[itemIdx] = next; STORE.log(actorName(), "编辑办事指南事项", `${guide.name} · ${v.title}`); }
            else { guide.items.push(next); STORE.log(actorName(), "新增办事指南事项", `${guide.name} · ${v.title}`); }
            emitCms("guide:update", { guide });
            toast("办事事项已保存，官网「办事指南」已实时同步", "ok");
            onSaved && onSaved();
          }
        }
      ]
    });
  }

  function openGuidePlaceModal(guide, onSaved) {
    const fields = [
      { key: "name", label: "科室名称", type: "readonly", full: true, value: `<b>${esc(guide.name)}</b>` },
      { key: "place", label: "对外办公地点", required: true, full: true, placeholder: "例：行政楼 2 楼 205 室" }
    ];
    modal({
      title: `编辑办公地点 · ${guide.name}`,
      body: form(fields, { place: guide.place }),
      footer: [
        { text: "取消" },
        {
          text: "保存并同步官网",
          type: "primary",
          onClick(ctx) {
            const v = readForm(ctx.body, fields);
            if (!v) return false;
            guide.place = v.place;
            STORE.log(actorName(), "更新科室办公地点", `${guide.name} → ${v.place}`);
            emitCms("guide:place", { guide });
            toast("办公地点已更新，官网「办事指南」已实时同步", "ok");
            onSaved && onSaved();
          }
        }
      ]
    });
  }

  function renderDeptsAndGuides(el, ctx, initialTab = "depts") {
    el.innerHTML = `
      ${PC.header({
        title: "专业部与办事指南",
        desc: "统一维护 5 大专业部宣传简介（只读同源引用 26 个专业主库）及 9 大职能科室对外办事清单，改完实时同步官网",
        actions: `
          <button class="btn" data-go-plan>${icon("graduation-cap-line")}查看招生计划主库</button>
          <button class="btn primary" data-go-portal>${icon("global-line")}预览门户官网</button>`
      })}
      <div class="card" data-tabs></div>`;

    let reloadDepts = null, reloadGuides = null;

    tabs($("[data-tabs]", el), [
      {
        key: "depts",
        label: "5 大专业部展示页",
        badge: DEPTS.length,
        render(box) {
          const visibleDepts = () => {
            if (PC.scope.level === "dept") return DEPTS.filter(d => d.name === PC.scope.dept);
            if (PC.scope.level === "class") {
              const c = CLASSES.find(x => x.name === PC.scope.cls);
              return c ? DEPTS.filter(d => d.name === c.dept) : DEPTS;
            }
            return DEPTS;
          };
          box.innerHTML = `<div class="card-bd col gap12"><div data-dkpi></div><div class="cms-dept-list" data-dlist></div></div>`;
          const draw = () => {
            const list = visibleDepts();
            const totalMajors = list.reduce((s, d) => s + d.majors.length, 0);
            const totalItems = list.reduce((s, d) => s + d.items.length, 0);
            const totalPlan = list.reduce((s, d) => s + d.items.reduce((a, b) => a + b.plan, 0), 0);

            $("[data-dkpi]", box).innerHTML = kpis([
              { label: "专业部数量", value: list.length, unit: "个", icon: "school-line", foot: ctx.scope.level === "school" ? `全校 ${SCHOOL.depts} 大专业部` : `当前视角：${ctx.scope.label}` },
              { label: "同源在招专业", value: totalMajors, unit: "个", icon: "book-open-line", foot: "只读引用教务主库" },
              { label: "招生项目数", value: totalItems, unit: "项", icon: "graduation-cap-line", foot: "含 3+4 中本贯通、三二分段" },
              { label: "年度计划招生", value: fmt(totalPlan), unit: "人", icon: "user-3-line", foot: "同源引用招生计划" }
            ], 4);

            $("[data-dlist]", box).innerHTML = list.map(d => {
              const info = P.deptIntros[d.name] || { alias: d.short + "系", intro: "", highlight: "" };
              const planSum = d.items.reduce((s, i) => s + i.plan, 0);
              return `<div class="cms-dept-card">
                <div class="cms-dept-left">
                  <div class="row between">
                    <div class="row" style="gap:8px;"><b style="font-size:16px;color:var(--brand-deep);">${esc(d.name)}</b>${tag(info.alias || d.short + "系", "brand")}</div>
                    <button class="btn sm" data-edit-dept="${esc(d.name)}">${icon("edit-line")}编辑宣传简介</button>
                  </div>
                  <div class="row wrap" style="gap:6px;">${(info.highlight || "").split(/[·、,，]/).map(s => s.trim()).filter(Boolean).map(t => tag(t, "accent")).join("")}</div>
                  <p class="cms-dept-intro">${esc(info.intro)}</p>
                  <div class="muted" style="font-size:12px;margin-top:auto;">${icon("global-line")} 修改后即时更新官网「招生专栏与 5 大专业部」</div>
                </div>
                <div class="cms-dept-right">
                  <div class="row between">
                    <div class="cms-sync-note">${icon("links-line")} 专业与计划同源引用教务/招生主库，无需重复录入</div>
                    <span class="num muted" style="font-size:12px;white-space:nowrap;">${d.majors.length} 专业 / 计划 ${fmt(planSum)} 人</span>
                  </div>
                  <div class="cms-major-tags">
                    ${d.items.map(it => `<span class="cms-major-pill"><span>${esc(it.name)}</span>${tag(it.level === "3+4中本贯通" ? "3+4" : it.level === "三二分段" ? "三二" : "全日制", LEVEL_TAG[it.level] || "")}<small>${it.plan}人</small></span>`).join("")}
                  </div>
                </div>
              </div>`;
            }).join("");
          };
          reloadDepts = draw;
          draw();
          on(box, "click", "[data-edit-dept]", (e, b) => {
            const dept = DEPTS.find(d => d.name === b.dataset.editDept);
            if (dept) openDeptIntroDrawer(dept, draw);
          });
        }
      },
      {
        key: "guides",
        label: "9 大科室办事指南",
        badge: P.guides.length,
        render(box) {
          let curId = P.guides[0] ? P.guides[0].id : "";
          box.innerHTML = `<div class="card-bd col gap12">
            <div data-gkpi></div>
            <div class="split">
              <div class="card" style="box-shadow:none;"><div class="card-hd"><h3>职能科室</h3><span class="num muted" style="font-size:12px;">${P.guides.length} 个</span></div><div class="tree" data-gtree></div></div>
              <div class="card" style="box-shadow:none;" data-gdetail></div>
            </div>
          </div>`;
          const onlineRe = /线上|小程序|OA|扫码|电子|在线|企业 Web|PC/;
          const draw = () => {
            const allItems = P.guides.flatMap(g => g.items);
            const onlineItems = allItems.filter(it => onlineRe.test(it[1]));
            const instantItems = allItems.filter(it => /即时|当日|小时/.test(it[2]));
            $("[data-gkpi]", box).innerHTML = kpis([
              { label: "服务科室", value: P.guides.length, unit: "个", icon: "government-line", foot: "覆盖全校公共事务窗口" },
              { label: "办事事项总数", value: allItems.length, unit: "项", icon: "file-list-3-line", foot: "官网弹窗实时展示" },
              { label: "线上可办事项", value: onlineItems.length, unit: "项", icon: "smartphone-line", foot: `网办率 ${DATA.pct(onlineItems.length, allItems.length)}%` },
              { label: "当日/即时办结", value: instantItems.length, unit: "项", icon: "time-line", foot: "含即时预约与 3 小时报修" }
            ], 4);

            const cur = P.guides.find(g => g.id === curId) || P.guides[0];
            if (!cur) return;
            curId = cur.id;

            $("[data-gtree]", box).innerHTML = P.guides.map(g => `
              <div class="tn ${g.id === curId ? "on" : ""}" data-gid="${esc(g.id)}">
                ${icon(g.icon || "government-line")}<span class="ellipsis">${esc(g.name)}</span><span class="cnt">${g.items.length}</span>
              </div>`).join("");

            $("[data-gdetail]", box).innerHTML = `
              <div class="cms-guide-hd">
                <div class="row" style="gap:12px;">
                  <div class="cms-guide-ico">${icon(cur.icon || "government-line")}</div>
                  <div>
                    <div style="font-size:16px;font-weight:600;color:var(--brand-deep);">${esc(cur.name)}</div>
                    <div class="muted" style="font-size:12px;margin-top:2px;">${icon("map-pin-2-line")} 办公地点：<b>${esc(cur.place)}</b>　·　办公时间：工作日 8:30–12:00，14:30–17:30</div>
                  </div>
                </div>
                <div class="row">
                  <button class="btn sm" data-edit-place>${icon("edit-line")}编辑办公地点</button>
                  <button class="btn primary sm" data-add-item>${icon("add-line")}新增办事事项</button>
                </div>
              </div>
              <div class="tbl-wrap">
                <table class="tbl">
                  <thead><tr><th style="width:60px;text-align:center;">序号</th><th>办事事项</th><th style="width:180px;">办理方式</th><th style="width:140px;">办结时限</th><th style="width:130px;">操作</th></tr></thead>
                  <tbody>
                    ${cur.items.length ? cur.items.map((it, i) => `<tr>
                      <td style="text-align:center;" class="num muted">${i + 1}</td>
                      <td><b>${esc(it[0])}</b></td>
                      <td>${tag(it[1], onlineRe.test(it[1]) ? "brand" : "")}</td>
                      <td><span class="num">${esc(it[2])}</span></td>
                      <td class="c-ops">
                        <button class="btn text" data-edit-item="${i}">编辑</button>
                        <button class="btn text danger" data-del-item="${i}">删除</button>
                      </td>
                    </tr>`).join("") : `<tr><td colspan="5">${empty("该科室暂无办事事项，点击右上角新增", "file-list-3-line")}</td></tr>`}
                  </tbody>
                </table>
              </div>`;
          };
          reloadGuides = draw;
          draw();
          on(box, "click", "[data-gid]", (e, b) => { curId = b.dataset.gid; draw(); });
          on(box, "click", "[data-edit-place]", () => { const cur = P.guides.find(g => g.id === curId); if (cur) openGuidePlaceModal(cur, draw); });
          on(box, "click", "[data-add-item]", () => { const cur = P.guides.find(g => g.id === curId); if (cur) openGuideItemModal(cur, -1, draw); });
          on(box, "click", "[data-edit-item]", (e, b) => { const cur = P.guides.find(g => g.id === curId); if (cur) openGuideItemModal(cur, +b.dataset.editItem, draw); });
          on(box, "click", "[data-del-item]", (e, b) => {
            const cur = P.guides.find(g => g.id === curId);
            const idx = +b.dataset.delItem;
            if (!cur || !cur.items[idx]) return;
            const name = cur.items[idx][0];
            confirm(`确定删除「${esc(cur.name)}」的办事事项《<b>${esc(name)}</b>》吗？`, () => {
              cur.items.splice(idx, 1);
              STORE.log(actorName(), "删除办事指南事项", `${cur.name} · ${name}`);
              emitCms("guide:delete", { guide: cur });
              toast("事项已删除，官网「办事指南」已实时同步", "ok");
            }, { danger: true, okText: "确认删除" });
          });
        }
      }
    ], initialTab);

    registerHook("cms/depts:" + initialTab, el, () => {
      if (reloadDepts) reloadDepts();
      if (reloadGuides) reloadGuides();
    });
    on(el, "click", "[data-go-plan]", () => PC.go("enroll/plan"));
    on(el, "click", "[data-go-portal]", () => App.go("portal", initialTab === "guides" ? "channels" : "admission"));
  }

  PC.page("cms/depts", { render: (el, ctx) => renderDeptsAndGuides(el, ctx, "depts") });
  PC.page("cms/guides", { title: "办事指南", parent: "cms/depts", render: (el, ctx) => renderDeptsAndGuides(el, ctx, "guides") });

  // =========================================================
  // 8. 快速通道与站点（cms/channels）
  // =========================================================
  const CH_ICONS = [
    { value: "dashboard-3-line", label: "集成平台" },
    { value: "government-line", label: "政务办公 OA" },
    { value: "book-open-line", label: "教务教学" },
    { value: "graduation-cap-line", label: "招生报名" },
    { value: "heart-pulse-line", label: "心理健康" },
    { value: "building-line", label: "校企合作" },
    { value: "book-2-line", label: "数字图书" },
    { value: "parent-line", label: "家委会" },
    { value: "award-line", label: "学术荣誉" },
    { value: "tools-line", label: "后勤报修" },
    { value: "wallet-3-line", label: "收费缴费" }
  ];
  const CH_TARGETS = [
    { value: "pc:wb/home", label: "PC 工作台首页" },
    { value: "pc:edu/timetable", label: "PC 教务课表管理" },
    { value: "pc:xg/psy-batch", label: "PC 心理健康普测" },
    { value: "pc:edu/contest", label: "PC 技能竞赛与教科研" },
    { value: "pc:svc/repair", label: "PC 后勤报修工单" },
    { value: "mp:student", label: "微信小程序（学生/招生端）" },
    { value: "mp:parent", label: "微信小程序（家长端）" },
    { value: "pc:intern/company", label: "校企协同后台（统一权限）" },
    { value: "cockpit", label: "展厅运行驾驶舱" },
    { value: "toast:该系统已对接校内统一身份认证", label: "站内 SSO 提示（校内子系统）" }
  ];
  function targetLabel(t) {
    const f = CH_TARGETS.find(x => x.value === t);
    if (f) return f.label;
    if (String(t).startsWith("pc:")) return "PC 后台 · " + t.slice(3);
    if (String(t).startsWith("mp:")) return "小程序 · " + t.slice(3);
    if (t === "ent") return "校企协同后台（统一权限）";
    return "站内提示";
  }

  function openChannelDrawer(ch, onSaved) {
    const isEdit = !!ch;
    const fields = [
      { key: "name", label: "通道系统名称", required: true, placeholder: "例：校园系统集成平台" },
      { key: "icon", label: "线性图标", type: "select", required: true, options: CH_ICONS },
      { key: "audience", label: "面向受众", type: "radio", options: ["校内", "公众"] },
      { key: "sso", label: "统一身份认证 SSO 免密", type: "radio", options: ["是", "否"] },
      { key: "target", label: "点击跳转目标", type: "select", required: true, full: true, options: CH_TARGETS },
      { key: "desc", label: "通道简介", required: true, full: true, placeholder: "一句话说明该系统服务用途" },
      { key: "enabled", label: "启用状态", type: "radio", options: ["启用", "停用"] }
    ];
    const init = isEdit
      ? { name: ch.name, icon: ch.icon || "dashboard-3-line", audience: ch.audience || "校内", sso: ch.sso ? "是" : "否", target: ch.target || "pc:wb/home", desc: ch.desc || "", enabled: ch.enabled !== false ? "启用" : "停用" }
      : { icon: "apps-2-line", audience: "校内", sso: "是", target: "pc:wb/home", enabled: "启用" };

    drawer({
      title: isEdit ? `编辑快速通道 · ${ch.id}` : "新增快速通道入口",
      width: 560,
      body: form(fields, init),
      footer: [
        { text: "取消" },
        {
          text: "保存并同步官网",
          type: "primary",
          onClick(ctx) {
            const v = readForm(ctx.body, fields);
            if (!v) return false;
            const obj = { name: v.name, icon: v.icon, audience: v.audience, sso: v.sso === "是", target: v.target, desc: v.desc, enabled: v.enabled === "启用" };
            if (isEdit) {
              Object.assign(ch, obj);
              STORE.log(actorName(), "编辑官网快速通道", `${ch.id} ${ch.name}`);
            } else {
              const id = "CH" + String(P.channels.length + 1).padStart(2, "0");
              P.channels.push({ id, ...obj, order: P.channels.length + 1 });
              STORE.log(actorName(), "新增官网快速通道", `${id} ${v.name}`);
            }
            emitCms("channel:update");
            toast("快速通道已保存并同步门户官网", "ok");
            onSaved && onSaved();
          }
        }
      ]
    });
  }

  function openFriendLinkModal(link, idx, onSaved) {
    const isEdit = !!link;
    const fields = [
      { key: "name", label: "政府 / 主管单位名称", required: true, full: true, placeholder: "例：河源市人力资源和社会保障局" },
      { key: "url", label: "官网链接地址", required: true, full: true, placeholder: "例：https://www.heyuan.gov.cn/" }
    ];
    modal({
      title: isEdit ? "编辑政务友情链接" : "新增政务友情链接",
      body: form(fields, isEdit ? link : { url: "https://" }),
      footer: [
        { text: "取消" },
        {
          text: "保存并同步页脚",
          type: "primary",
          onClick(ctx) {
            const v = readForm(ctx.body, fields);
            if (!v) return false;
            if (isEdit) { P.friendLinks[idx] = { name: v.name, url: v.url }; STORE.log(actorName(), "编辑官网友情链接", v.name); }
            else { P.friendLinks.push({ name: v.name, url: v.url }); STORE.log(actorName(), "新增官网友情链接", v.name); }
            emitCms("site:friend-link");
            toast("友情链接已保存，官网页脚下拉框已更新", "ok");
            onSaved && onSaved();
          }
        }
      ]
    });
  }

  PC.page("cms/channels", {
    render(el) {
      el.innerHTML = `
        ${PC.header({
          title: "快速通道与站点",
          desc: "管理官网 9 大系统快速通道（SSO 收口）与站点全局配置（校训、校址、电话、备案号、浮窗开关与政务友链）",
          actions: `<button class="btn primary" data-go-portal>${icon("global-line")}预览门户官网</button>`
        })}
        <div data-kpi></div>
        <div class="card" data-tabs></div>`;

      const renderKpi = () => {
        const chOn = P.channels.filter(c => c.enabled !== false);
        const ssoCnt = chOn.filter(c => c.sso).length;
        const pubCnt = chOn.filter(c => c.audience === "公众").length;
        $("[data-kpi]", el).innerHTML = kpis([
          { label: "已启用快速通道", value: chOn.length, unit: `/ ${P.channels.length} 个`, icon: "links-line", foot: "完整收口原官网 9 大入口" },
          { label: "SSO 免密认证入口", value: ssoCnt, unit: "个", icon: "shield-user-line", foot: "校内统一身份认证单点登录" },
          { label: "面向公众直达入口", value: pubCnt, unit: "个", icon: "global-line", foot: "招生 / 办事指南 / 家委会" },
          { label: "AI 与 VR 总开关", value: `${P.siteConfig.showAi !== false ? "AI开" : "AI关"} · ${P.siteConfig.showVr !== false ? "VR开" : "VR关"}`, icon: "settings-3-line", foot: `友情链接 ${P.friendLinks.length} 条` }
        ], 4);
      };

      let reloadCh = null, reloadSite = null;

      tabs($("[data-tabs]", el), [
        {
          key: "channels",
          label: "快速通道管理",
          badge: P.channels.filter(c => c.enabled !== false).length,
          render(box) {
            box.innerHTML = `<div data-ch-tbl></div>`;
            const sortCh = () => P.channels.slice().sort((a, b) => (a.order || 0) - (b.order || 0));
            const reindex = () => P.channels.forEach((c, i) => { c.order = i + 1; });

            const api = table($("[data-ch-tbl]", box), {
              rowKey: "id",
              pager: false,
              dataFn: sortCh,
              toolbarLeft: `<span class="muted" style="font-size:13px;">点击官网快速通道卡片可直接跳转 PC 统一后台或小程序，支持排序与启停</span>`,
              toolbar: `<button class="btn primary sm" data-add-ch>${icon("add-line")}新增快速通道</button>`,
              columns: [
                { title: "序号", width: 54, align: "center", render: r => `<span class="num muted">${r.order}</span>` },
                { title: "通道名称与说明", render: r => `<div class="row" style="gap:10px;"><span class="cms-guide-ico" style="width:32px;height:32px;font-size:16px;">${icon(r.icon || "links-line")}</span><div><b>${esc(r.name)}</b><div class="muted" style="font-size:12px;">${esc(r.desc)}</div></div></div>` },
                { title: "认证方式", width: 100, render: r => r.sso ? tag("SSO 免密", "brand") : tag("公开直达", "ok") },
                { title: "受众", width: 72, render: r => tag(r.audience || "校内", r.audience === "公众" ? "accent" : "") },
                { title: "跳转目标", width: 170, render: r => `<span class="sub" style="font-size:12px;">${esc(targetLabel(r.target))}</span>` },
                { title: "启用", width: 68, align: "center", render: r => `<button class="switch ${r.enabled !== false ? "on" : ""}" data-op="toggle"></button>` },
                {
                  title: "排序",
                  width: 82,
                  align: "center",
                  render: r => {
                    const list = sortCh();
                    const idx = list.indexOf(r);
                    return `<div class="row" style="justify-content:center;gap:4px;">
                      <button class="icon-btn cms-mv" data-op="up" ${idx <= 0 ? "disabled" : ""}>${icon("arrow-up-line")}</button>
                      <button class="icon-btn cms-mv" data-op="down" ${idx >= list.length - 1 ? "disabled" : ""}>${icon("arrow-down-line")}</button>
                    </div>`;
                  }
                },
                { title: "操作", cls: "c-ops", render: () => ops([{ op: "edit", text: "编辑" }, { op: "del", text: "删除", danger: true }]) }
              ],
              onOp(op, r) {
                const list = sortCh();
                const idx = list.indexOf(r);
                if (op === "toggle") {
                  r.enabled = r.enabled === false;
                  STORE.log(actorName(), r.enabled ? "启用快速通道" : "停用快速通道", r.name);
                  emitCms("channel:toggle");
                  toast(r.enabled ? `已启用「${r.name}」` : `已停用「${r.name}」`, "ok");
                } else if (op === "up" && idx > 0) {
                  [list[idx - 1], list[idx]] = [list[idx], list[idx - 1]];
                  P.channels = list; reindex();
                  STORE.log(actorName(), "调整快速通道排序", r.name);
                  emitCms("channel:sort");
                } else if (op === "down" && idx >= 0 && idx < list.length - 1) {
                  [list[idx + 1], list[idx]] = [list[idx], list[idx + 1]];
                  P.channels = list; reindex();
                  STORE.log(actorName(), "调整快速通道排序", r.name);
                  emitCms("channel:sort");
                } else if (op === "edit") {
                  openChannelDrawer(r, () => { api.reload(); renderKpi(); });
                } else if (op === "del") {
                  confirm(`确定删除快速通道「<b>${esc(r.name)}</b>」吗？`, () => {
                    const pIdx = P.channels.indexOf(r);
                    if (pIdx >= 0) P.channels.splice(pIdx, 1);
                    reindex();
                    STORE.log(actorName(), "删除快速通道", r.name);
                    emitCms("channel:delete");
                    toast("快速通道已删除并同步官网", "ok");
                  }, { danger: true, okText: "确认删除" });
                }
              }
            });
            reloadCh = () => api.reload();
            on(box, "click", "[data-add-ch]", () => openChannelDrawer(null, () => { api.reload(); renderKpi(); }));
          }
        },
        {
          key: "site",
          label: "站点全局配置与友链",
          render(box) {
            const scFields = [
              { key: "name", label: "学校中文名称", required: true },
              { key: "english", label: "学校英文标准字", required: true },
              { key: "badge", label: "国家级示范副标", required: true },
              { key: "subTitle", label: "省级建设副标", required: true },
              { key: "motto", label: "校训", required: true },
              { key: "schoolSpirit", label: "校风", required: true },
              { key: "teachStyle", label: "教风", required: true },
              { key: "studyStyle", label: "学风", required: true },
              { key: "philosophy", label: "办学理念", required: true },
              { key: "goal", label: "育人目标", required: true },
              { key: "address", label: "学校地址", required: true },
              { key: "domain", label: "官方域名", required: true },
              { key: "telEnroll", label: "招生及实习反馈电话", required: true },
              { key: "telTrain", label: "社会培训电话", required: true },
              { key: "police", label: "公安网安备号", required: true },
              { key: "icp", label: "ICP 备案号", required: true },
              { key: "showAi", label: "AI 招生咨询浮窗总开关", type: "radio", options: ["开启", "关闭"] },
              { key: "showVr", label: "VR 全景看校总开关", type: "radio", options: ["开启", "关闭"] },
              { key: "showFloatNotice", label: "顶部公告漂浮条", type: "radio", options: ["开启", "关闭"] },
              { key: "floatNotice", label: "顶部公告漂浮条文案", full: true }
            ];
            const draw = () => {
              const sc = P.siteConfig;
              const vals = {
                ...sc,
                showAi: sc.showAi !== false ? "开启" : "关闭",
                showVr: sc.showVr !== false ? "开启" : "关闭",
                showFloatNotice: sc.showFloatNotice ? "开启" : "关闭"
              };
              box.innerHTML = `
                <div class="card-bd col gap16">
                  <div>
                    <div class="row between" style="margin-bottom:12px;">
                      <b style="font-size:14px;color:var(--brand-deep);">站点全局参数（保存后官网顶栏、校训、页脚及浮窗实时同步）</b>
                      <button class="btn primary sm" data-save-site>${icon("check-line")}保存全局配置</button>
                    </div>
                    <div data-site-form>${form(scFields, vals)}</div>
                  </div>
                  <div style="border-top:1px solid var(--line-2);padding-top:14px;">
                    <div class="row between" style="margin-bottom:10px;">
                      <b style="font-size:14px;color:var(--brand-deep);">政府与教育主管部门友情链接（同步官网页脚下拉框）</b>
                      <button class="btn sm" data-add-fl>${icon("add-line")}新增友情链接</button>
                    </div>
                    <div class="tbl-wrap"><table class="tbl">
                      <thead><tr><th style="width:56px;text-align:center;">序号</th><th>单位名称</th><th>链接地址</th><th style="width:120px;">操作</th></tr></thead>
                      <tbody>${P.friendLinks.map((f, i) => `<tr>
                        <td style="text-align:center;" class="num muted">${i + 1}</td>
                        <td><b>${esc(f.name)}</b></td>
                        <td class="muted">${esc(f.url)}</td>
                        <td class="c-ops">
                          <button class="btn text" data-edit-fl="${i}">编辑</button>
                          <button class="btn text danger" data-del-fl="${i}">删除</button>
                        </td>
                      </tr>`).join("")}</tbody>
                    </table></div>
                  </div>
                </div>`;
            };
            reloadSite = draw;
            draw();

            on(box, "click", "[data-save-site]", () => {
              const v = readForm($("[data-site-form]", box), scFields);
              if (!v) return;
              Object.assign(P.siteConfig, {
                name: v.name, english: v.english, badge: v.badge, subTitle: v.subTitle,
                motto: v.motto, schoolSpirit: v.schoolSpirit, teachStyle: v.teachStyle, studyStyle: v.studyStyle,
                philosophy: v.philosophy, goal: v.goal, address: v.address, domain: v.domain,
                telEnroll: v.telEnroll, telTrain: v.telTrain, police: v.police, icp: v.icp,
                showAi: v.showAi === "开启", showVr: v.showVr === "开启",
                showFloatNotice: v.showFloatNotice === "开启", floatNotice: v.floatNotice
              });
              STORE.log(actorName(), "更新站点全局配置", `${P.siteConfig.name}（AI:${P.siteConfig.showAi ? "开" : "关"} / VR:${P.siteConfig.showVr ? "开" : "关"}）`);
              emitCms("site:config");
              toast("站点全局配置已保存，门户官网顶栏、页脚与浮窗已实时同步", "ok");
            });
            on(box, "click", "[data-add-fl]", () => openFriendLinkModal(null, -1, () => { draw(); renderKpi(); }));
            on(box, "click", "[data-edit-fl]", (e, b) => {
              const i = +b.dataset.editFl;
              if (P.friendLinks[i]) openFriendLinkModal(P.friendLinks[i], i, () => { draw(); renderKpi(); });
            });
            on(box, "click", "[data-del-fl]", (e, b) => {
              const i = +b.dataset.delFl;
              const f = P.friendLinks[i];
              if (!f) return;
              confirm(`确定删除友情链接「<b>${esc(f.name)}</b>」吗？`, () => {
                P.friendLinks.splice(i, 1);
                STORE.log(actorName(), "删除官网友情链接", f.name);
                emitCms("site:friend-link");
                toast("友情链接已删除并同步页脚", "ok");
              }, { danger: true, okText: "确认删除" });
            });
          }
        }
      ]);

      renderKpi();
      registerHook("cms/channels", el, () => {
        renderKpi();
        if (reloadCh) reloadCh();
        if (reloadSite) reloadSite();
        const b0 = $(".tabs .tab[data-k='channels'] .badge", el);
        if (b0) b0.textContent = P.channels.filter(c => c.enabled !== false).length;
      });
      on(el, "click", "[data-go-portal]", () => App.go("portal", "channels"));
    }
  });

  // =========================================================
  // 9. VR 与 AI 知识库（cms/vr-ai）
  // =========================================================
  function matchQaItem(text) {
    const q = String(text || "").trim().toLowerCase();
    if (!q) return null;
    const enabled = P.aiQa.filter(x => x.enabled !== false);
    return enabled.find(item => {
      const kws = String(item.keywords || "").split(/[,，、;\s]+/).map(s => s.trim().toLowerCase()).filter(Boolean);
      return kws.some(w => q.includes(w)) || item.q.toLowerCase().includes(q);
    }) || null;
  }

  function openQaDrawer(item, prefill, onSaved) {
    const isEdit = !!item;
    const fields = [
      { key: "q", label: "标准问题", required: true, full: true, placeholder: "例：新生军训怎么安排？" },
      { key: "keywords", label: "触发关键词（逗号分隔）", required: true, full: true, placeholder: "例：军训,新生军训,着装,迷彩服", hint: "考生在官网 AI 浮窗提问命中任一关键词即可返回下方标准答复" },
      { key: "answer", label: "标准答复内容", type: "textarea", required: true, full: true, placeholder: "依据学校公开招生简章与制度规范填写标准答复" },
      { key: "enabled", label: "启用状态", type: "radio", options: ["启用", "停用"] }
    ];
    const init = isEdit
      ? { q: item.q, keywords: item.keywords, answer: item.answer, enabled: item.enabled !== false ? "启用" : "停用" }
      : { q: (prefill && prefill.term) || "", keywords: (prefill && prefill.keywords) || "", answer: (prefill && prefill.draft) || "", enabled: "启用" };

    drawer({
      title: isEdit ? `编辑 AI 问答 · ${item.id}` : (prefill ? "未命中词转入 QA 知识库" : "新增 AI 招生问答对"),
      width: 560,
      body(body) {
        body.innerHTML = form(fields, init);
        const ta = $("textarea[name='answer']", body);
        if (ta) ta.style.minHeight = "130px";
      },
      footer: [
        { text: "取消" },
        {
          text: "保存并同步 AI 浮窗",
          type: "primary",
          onClick(ctx) {
            const v = readForm(ctx.body, fields);
            if (!v) return false;
            const en = v.enabled === "启用";
            if (isEdit) {
              Object.assign(item, { q: v.q, keywords: v.keywords, answer: v.answer, enabled: en });
              STORE.log(actorName(), "编辑 AI 招生问答", `${item.id} ${item.q}`);
            } else {
              const id = "QA" + String(P.aiQa.length + 1).padStart(2, "0");
              const k = "qa_" + Date.now().toString(36);
              P.aiQa.unshift({ id, k, q: v.q, keywords: v.keywords, answer: v.answer, hits: prefill ? prefill.count : 0, enabled: en });
              if (prefill) {
                const mi = MISSED_QUERIES.findIndex(m => m.id === prefill.id);
                if (mi >= 0) MISSED_QUERIES.splice(mi, 1);
              }
              STORE.log(actorName(), "新增 AI 招生问答", `${id} ${v.q}`);
            }
            emitCms("ai:update");
            toast("AI 知识库已更新，官网招生咨询浮窗已即时生效", "ok");
            onSaved && onSaved();
          }
        }
      ]
    });
  }

  function openVrSpotDrawer(spot, onSaved) {
    const isEdit = !!spot;
    const fields = [
      { key: "name", label: "场景名称", required: true, placeholder: "例：实训中心 / 校南门广场" },
      { key: "building", label: "对应建筑楼栋", required: true, placeholder: "例：尚技楼 / 实训楼" },
      { key: "x", label: "全景水平坐标（0–2250）", type: "number", required: true, hint: "对应 2400px 环视全景图定位点" },
      { key: "enabled", label: "启用状态", type: "radio", options: ["启用", "停用"] },
      { key: "hotspots", label: "场景热点标注", type: "textarea", required: true, full: true, placeholder: "用顿号分隔该场景内的核心看点" }
    ];
    const init = isEdit
      ? { name: spot.name, building: spot.building, x: String(spot.x), hotspots: spot.hotspots, enabled: spot.enabled !== false ? "启用" : "停用" }
      : { x: "1180", enabled: "启用" };

    drawer({
      title: isEdit ? `编辑 VR 全景场景 · ${spot.id}` : "新增 VR 全景场景",
      width: 560,
      body: form(fields, init),
      footer: [
        { text: "取消" },
        {
          text: "保存并同步 VR 看校",
          type: "primary",
          onClick(ctx) {
            const v = readForm(ctx.body, fields);
            if (!v) return false;
            const x = Math.max(60, Math.min(2300, Number(v.x) || 200));
            const en = v.enabled === "启用";
            if (isEdit) {
              if (!en && P.vrSpots.filter(s => s.enabled !== false && s !== spot).length === 0) {
                toast("至少需保留 1 个启用的 VR 全景场景", "warn");
                return false;
              }
              Object.assign(spot, { name: v.name, building: v.building, x, hotspots: v.hotspots, enabled: en });
              STORE.log(actorName(), "编辑 VR 全景场景", `${spot.id} ${spot.name}`);
            } else {
              const id = "VR" + String(P.vrSpots.length + 1).padStart(2, "0");
              P.vrSpots.push({ id, name: v.name, building: v.building, x, hotspots: v.hotspots, enabled: en });
              STORE.log(actorName(), "新增 VR 全景场景", `${id} ${v.name}`);
            }
            emitCms("vr:update");
            toast("VR 场景已保存，官网全景看校已实时同步", "ok");
            onSaved && onSaved();
          }
        }
      ]
    });
  }

  PC.page("cms/vr-ai", {
    render(el) {
      el.innerHTML = `
        ${PC.header({
          title: "VR 与 AI 知识库",
          desc: "维护官网 AI 招生问答知识库与 720° VR 校园全景场景，保存后官网咨询浮窗与全景弹窗实时生效",
          actions: `
            <button class="btn" data-go-portal>${icon("global-line")}预览门户官网</button>
            <button class="btn" data-go-vr>${icon("landscape-line")}预览 VR 看校</button>
            <button class="btn primary" data-go-ai>${icon("robot-2-line")}测试官网 AI 浮窗</button>`
        })}
        <div data-kpi></div>
        <div class="card" data-tabs></div>`;

      const renderKpi = () => {
        const qaOn = P.aiQa.filter(q => q.enabled !== false).length;
        const totHits = P.aiQa.reduce((s, q) => s + (q.hits || 0), 0);
        const vrOn = P.vrSpots.filter(s => s.enabled !== false).length;
        $("[data-kpi]", el).innerHTML = kpis([
          { label: "AI 启用问答对", value: qaOn, unit: `/ ${P.aiQa.length} 条`, icon: "robot-2-line", foot: "实时驱动官网招生咨询浮窗" },
          { label: "AI 累计命中次数", value: fmt(totHits), unit: "次", icon: "chat-3-line", foot: "自动应答命中率 94.2%" },
          { label: "高频未命中待补充", value: MISSED_QUERIES.length, unit: "类", icon: "lightbulb-line", tone: MISSED_QUERIES.length ? "warn" : "", foot: "一键转入 QA 持续扩充知识库" },
          { label: "VR 全景场景", value: vrOn, unit: `/ ${P.vrSpots.length} 处`, icon: "landscape-line", foot: "720° 校园漫游热点维护" }
        ], 4);
      };

      let reloadQa = null, reloadVr = null;

      tabs($("[data-tabs]", el), [
        {
          key: "ai",
          label: "AI 招生知识库",
          badge: P.aiQa.length,
          render(box) {
            box.innerHTML = `
              <div class="cms-qa-test">
                <span style="font-size:13px;font-weight:600;color:var(--brand-deep);">${icon("robot-2-line")} 知识库在线命中测试</span>
                <input class="input grow" data-qa-q placeholder="输入考生常见提问，如：学费多少钱 / 3+4 怎么报 / 住宿条件怎么样" style="max-width:440px;">
                <button class="btn sm primary" data-qa-run>${icon("search-line")}立即测试</button>
                <span class="grow"></span>
                <button class="btn sm primary" data-add-qa>${icon("add-line")}新增 QA 问答对</button>
              </div>
              <div class="cms-qa-res hide" data-qa-res></div>
              <div style="padding:12px 16px;border-bottom:1px solid var(--line-2);" data-missed></div>
              <div data-qa-tbl></div>`;

            const renderMissed = () => {
              const mEl = $("[data-missed]", box);
              if (!MISSED_QUERIES.length) {
                mEl.innerHTML = `<span class="muted" style="font-size:12px;">${icon("checkbox-circle-line")} 近 14 日高频未命中词已全部收录完毕</span>`;
                return;
              }
              mEl.innerHTML = `
                <div class="row between" style="margin-bottom:8px;">
                  <span style="font-size:13px;font-weight:600;color:var(--fg);">${icon("lightbulb-line")} 高频未命中词待补充（近 14 日考生提问统计）</span>
                  <span class="muted" style="font-size:12px;">点击“转入 QA”快速补齐官网 AI 知识库</span>
                </div>
                <div class="cms-miss-grid">
                  ${MISSED_QUERIES.map(m => `<span class="cms-miss-item"><span>${esc(m.term)}</span><b>${m.count}次</b><button class="btn text" style="font-size:12px;" data-adopt="${esc(m.id)}">转入 QA</button></span>`).join("")}
                </div>`;
            };

            const api = table($("[data-qa-tbl]", box), {
              rowKey: "id",
              pageSize: 10,
              dataFn: () => P.aiQa,
              filters: [
                { key: "q", placeholder: "搜索问题 / 关键词 / 答复", match: (r, v) => (r.q + r.keywords + r.answer).includes(v), width: 220 },
                { key: "enabled", label: "状态", type: "select", options: [{ value: "on", label: "已启用" }, { value: "off", label: "已停用" }], match: (r, v) => v === "on" ? r.enabled !== false : r.enabled === false, width: 110 }
              ],
              columns: [
                { title: "编号", width: 74, render: r => `<span class="num muted">${esc(r.id)}</span>` },
                { title: "标准问题", width: 200, render: r => `<b>${esc(r.q)}</b>` },
                { title: "触发关键词", width: 210, render: r => `<div class="cms-kw-list">${String(r.keywords || "").split(/[,，、\s]+/).filter(Boolean).slice(0, 6).map(k => tag(k, "brand")).join("")}</div>` },
                { title: "标准答复", render: r => `<div style="max-width:340px;font-size:12px;color:var(--fg-2);line-height:1.55;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden;" title="${esc(r.answer)}">${esc(r.answer)}</div>` },
                { title: "累计命中", width: 88, align: "right", cls: "c-num", render: r => fmt(r.hits || 0) },
                { title: "启用", width: 70, align: "center", render: r => `<button class="switch ${r.enabled !== false ? "on" : ""}" data-op="toggle"></button>` },
                { title: "操作", cls: "c-ops", render: () => ops([{ op: "edit", text: "编辑" }, { op: "del", text: "删除", danger: true }]) }
              ],
              onRowClick: r => openQaDrawer(r, null, () => reloadQa()),
              onOp(op, r) {
                if (op === "toggle") {
                  r.enabled = r.enabled === false;
                  STORE.log(actorName(), r.enabled ? "启用 AI 招生问答" : "停用 AI 招生问答", `${r.id} ${r.q}`);
                  emitCms("ai:toggle", { qa: r });
                  toast(r.enabled ? "已启用该问答对，官网 AI 浮窗已同步" : "已停用该问答对，官网 AI 浮窗不再返回", "ok");
                } else if (op === "edit") {
                  openQaDrawer(r, null, () => reloadQa());
                } else if (op === "del") {
                  confirm(`确定删除问答对《<b>${esc(r.q)}</b>》吗？`, () => {
                    const idx = P.aiQa.indexOf(r);
                    if (idx >= 0) P.aiQa.splice(idx, 1);
                    STORE.log(actorName(), "删除 AI 招生问答", `${r.id} ${r.q}`);
                    emitCms("ai:delete");
                    toast("已删除问答对，官网 AI 浮窗已实时同步", "ok");
                  }, { danger: true, okText: "确认删除" });
                }
              }
            });

            reloadQa = () => { renderMissed(); api.reload(); };
            renderMissed();

            on(box, "click", "[data-add-qa]", () => openQaDrawer(null, null, () => reloadQa()));
            on(box, "click", "[data-adopt]", (e, b) => {
              const m = MISSED_QUERIES.find(x => x.id === b.dataset.adopt);
              if (m) openQaDrawer(null, m, () => reloadQa());
            });
            const doTest = () => {
              const inp = $("[data-qa-q]", box), resEl = $("[data-qa-res]", box);
              const text = (inp ? inp.value : "").trim();
              if (!text) return toast("请输入测试问题", "warn");
              const hit = matchQaItem(text);
              resEl.classList.remove("hide");
              resEl.innerHTML = hit
                ? `<div class="row between" style="margin-bottom:4px;"><span>${tag("命中 " + hit.id, "ok")} <b>${esc(hit.q)}</b></span><button class="btn text" data-close-res>收起</button></div><div>${esc(hit.answer)}</div>`
                : `<div class="row between"><span>${tag("未命中", "warn")} 知识库暂无匹配条目，建议点击右侧“新增 QA 问答对”补充。</span><button class="btn text" data-close-res>收起</button></div>`;
            };
            on(box, "click", "[data-qa-run]", doTest);
            on(box, "keydown", "[data-qa-q]", e => { if (e.key === "Enter") { e.preventDefault(); doTest(); } });
            on(box, "click", "[data-close-res]", () => $("[data-qa-res]", box).classList.add("hide"));
          }
        },
        {
          key: "vr",
          label: "VR 全景场景管理",
          badge: P.vrSpots.filter(s => s.enabled !== false).length,
          render(box) {
            box.innerHTML = `<div data-vr-tbl></div>`;
            const api = table($("[data-vr-tbl]", box), {
              rowKey: "id",
              pager: false,
              dataFn: () => P.vrSpots,
              toolbarLeft: `<span class="muted" style="font-size:13px;">维护官网 VR 看校场景列表与热点标注，修改后官网全景弹窗即时生效</span>`,
              toolbar: `<button class="btn primary sm" data-add-vr>${icon("add-line")}新增全景场景</button>`,
              columns: [
                { title: "编号", width: 74, render: r => `<span class="num muted">${esc(r.id)}</span>` },
                { title: "场景名称", width: 150, render: r => `<b>${icon("map-pin-2-line")} ${esc(r.name)}</b>` },
                { title: "建筑楼栋", width: 150, render: r => esc(r.building) },
                { title: "热点标注", render: r => `<span class="sub">${esc(r.hotspots)}</span>` },
                { title: "全景坐标", width: 92, align: "right", cls: "c-num", render: r => `${r.x} px` },
                { title: "启用", width: 70, align: "center", render: r => `<button class="switch ${r.enabled !== false ? "on" : ""}" data-op="toggle"></button>` },
                {
                  title: "排序",
                  width: 84,
                  align: "center",
                  render: r => {
                    const idx = P.vrSpots.indexOf(r);
                    return `<div class="row" style="justify-content:center;gap:4px;">
                      <button class="icon-btn cms-mv" data-op="up" ${idx <= 0 ? "disabled" : ""}>${icon("arrow-up-line")}</button>
                      <button class="icon-btn cms-mv" data-op="down" ${idx >= P.vrSpots.length - 1 ? "disabled" : ""}>${icon("arrow-down-line")}</button>
                    </div>`;
                  }
                },
                { title: "操作", cls: "c-ops", render: () => ops([{ op: "edit", text: "编辑" }, { op: "del", text: "删除", danger: true }]) }
              ],
              onRowClick: r => openVrSpotDrawer(r, () => reloadVr()),
              onOp(op, r) {
                const idx = P.vrSpots.indexOf(r);
                if (op === "toggle") {
                  if (r.enabled !== false && P.vrSpots.filter(s => s.enabled !== false).length <= 1) {
                    return toast("至少需保留 1 个启用的 VR 全景场景", "warn");
                  }
                  r.enabled = r.enabled === false;
                  STORE.log(actorName(), r.enabled ? "启用 VR 全景场景" : "停用 VR 全景场景", `${r.id} ${r.name}`);
                  emitCms("vr:toggle", { spot: r });
                  toast(r.enabled ? "已启用场景，官网 VR 看校已同步" : "已停用场景，官网 VR 看校已隐藏", "ok");
                } else if (op === "up" && idx > 0) {
                  [P.vrSpots[idx - 1], P.vrSpots[idx]] = [P.vrSpots[idx], P.vrSpots[idx - 1]];
                  STORE.log(actorName(), "调整 VR 场景顺序", r.name);
                  emitCms("vr:sort");
                } else if (op === "down" && idx >= 0 && idx < P.vrSpots.length - 1) {
                  [P.vrSpots[idx + 1], P.vrSpots[idx]] = [P.vrSpots[idx], P.vrSpots[idx + 1]];
                  STORE.log(actorName(), "调整 VR 场景顺序", r.name);
                  emitCms("vr:sort");
                } else if (op === "edit") {
                  openVrSpotDrawer(r, () => reloadVr());
                } else if (op === "del") {
                  if (P.vrSpots.length <= 1) return toast("至少保留 1 个 VR 场景", "warn");
                  confirm(`确定删除 VR 场景《<b>${esc(r.name)}</b>》吗？`, () => {
                    P.vrSpots.splice(idx, 1);
                    if (!P.vrSpots.some(s => s.enabled !== false)) P.vrSpots[0].enabled = true;
                    STORE.log(actorName(), "删除 VR 全景场景", `${r.id} ${r.name}`);
                    emitCms("vr:delete");
                    toast("VR 场景已删除，官网已实时同步", "ok");
                  }, { danger: true, okText: "确认删除" });
                }
              }
            });
            reloadVr = () => api.reload();
            on(box, "click", "[data-add-vr]", () => openVrSpotDrawer(null, () => reloadVr()));
          }
        }
      ]);

      renderKpi();
      registerHook("cms/vr-ai", el, () => {
        renderKpi();
        if (reloadQa) reloadQa();
        if (reloadVr) reloadVr();
        const b0 = $(".tabs .tab[data-k='ai'] .badge", el);
        const b1 = $(".tabs .tab[data-k='vr'] .badge", el);
        if (b0) b0.textContent = P.aiQa.length;
        if (b1) b1.textContent = P.vrSpots.filter(s => s.enabled !== false).length;
      });
      on(el, "click", "[data-go-portal]", () => App.go("portal"));
      on(el, "click", "[data-go-vr]", () => App.go("portal", "vr"));
      on(el, "click", "[data-go-ai]", () => App.go("portal", "ai"));
    }
  });

  // =========================================================
  // 10. 门户性能安全与 5 年运维台账（cms/ops · 对照需求书第 6 项）
  // =========================================================
  const OPS_VULNS = [
    { id: "LD2026-01", date: "2026-12-02", type: "安全防护软件更新", title: "WAF 防护规则库升级至 v2026.12，拦截恶意爬虫与 SQL 注入探测", level: "中危预防", status: "已完成", timeCost: "15 分钟" },
    { id: "LD2026-02", date: "2026-11-26", type: "安全漏洞修复", title: "富文本附件预览接口 Content-Security-Policy 响应头加固", level: "中危", status: "已复测关闭", timeCost: "2 小时" },
    { id: "LD2026-03", date: "2026-11-14", type: "性能优化", title: "官网首页图片 WebP 压缩与静态资源 Gzip/强缓存优化（首屏降至 186ms）", level: "性能调优", status: "已验证生效", timeCost: "4 小时" },
    { id: "LD2026-04", date: "2026-10-28", type: "安全防护测评", title: "月度渗透扫描与全站 HTTPS / TLS 1.3 证书链安全核查", level: "常规巡检", status: "0 高危通过", timeCost: "1 小时" }
  ];
  const OPS_SERVICE = [
    { id: "YW2026-12", date: "2026-12-03", kind: "平台应用技术指导", target: "党政办与 5 大专业部信息员（18 人）", desc: "门户新闻发布、专栏排版与公示附件脱敏规范实操培训", sla: "现场+线上", status: "已归档" },
    { id: "YW2026-11", date: "2026-11-20", kind: "日常维护支撑", target: "www.hylgxx.net 主站与招生专栏", desc: "2026 秋季技能竞赛专题页面结构优化与手机端自适应巡检", sla: "2 小时响应", status: "已验收" },
    { id: "YW2026-10", date: "2026-10-15", kind: "系统日常技术维护", target: "数据库与附件存储节点", desc: "门户数据库慢查询索引优化与异地备份恢复演练", sla: "零中断", status: "已验收" }
  ];

  PC.page("cms/ops", {
    render(el) {
      el.innerHTML = `
        ${PC.header({
          title: "门户安全与 5 年运维",
          desc: "对照需求书第 6 项（5 年期）：全面记录页面设计优化、性能优化、安全防护测评、安全漏洞修复、防护软件更新及日常技术指导支撑",
          actions: `<button class="btn" data-go-portal>${icon("global-line")}查看官网运行</button><button class="btn" data-new-srv>${icon("add-line")}登记运维服务</button><button class="btn primary" data-scan>${icon("shield-check-line")}立即安全与性能巡检</button>`
        })}
        <div data-kpi></div>
        <div class="card" data-tabs></div>`;

      const renderKpi = () => {
        $("[data-kpi]", el).innerHTML = kpis([
          { label: "5 年运维服务周期", value: "2026–2031", icon: "calendar-check-line", foot: "合同期 5 年 · 7×24h 监测" },
          { label: "官网可用率 / 响应", value: "99.98%", icon: "heart-pulse-line", foot: "首屏平均耗时 186 ms" },
          { label: "安全漏洞修复闭环", value: "100%", icon: "shield-check-line", foot: `累计防护更新与修复 ${OPS_VULNS.length} 次` },
          { label: "应用技术指导服务", value: OPS_SERVICE.length, unit: "次", icon: "book-open-line", foot: "覆盖党政办及各专业部信息员" }
        ], 4);
      };
      renderKpi();

      let vt = null, st = null;
      tabs($("[data-tabs]", el), [
        {
          key: "sec", label: "安全防护与漏洞修复", badge: String(OPS_VULNS.length),
          render(box) {
            vt = table(box, {
              rowKey: "id", pageSize: 10, dataFn: () => OPS_VULNS, pager: false,
              columns: [
                { title: "编号", width: 96, render: r => `<span class="num">${r.id}</span>` },
                { title: "日期", width: 96, render: r => `<span class="num">${r.date}</span>` },
                { title: "维护类别", width: 130, render: r => tag(r.type, r.type.includes("漏洞") ? "accent" : "brand") },
                { title: "整改与防护内容", render: r => `<b>${esc(r.title)}</b>` },
                { title: "级别", width: 92, render: r => tag(r.level, r.level === "中危" ? "warn" : "") },
                { title: "处置耗时", width: 88, render: r => `<span class="muted">${esc(r.timeCost)}</span>` },
                { title: "结果", width: 100, render: r => tag(r.status, "ok") }
              ]
            });
          }
        },
        {
          key: "perf", label: "性能优化与健康监测",
          render(box) {
            box.innerHTML = `<div class="card-bd">
              ${desc([
                ["页面设计优化", "响应式桌面/移动双端适配、无障碍大字号阅读与清晰信息层级（按河源理工官网重构）", true],
                ["首屏加载耗时", "<b class='num' style='color:var(--ok)'>186 ms</b>（优化前 1,120 ms，压缩静态资源与图片延迟加载）"],
                ["并发承压能力", "<b class='num'>3,000 QPS</b>（招生放榜与报到高峰期压测通过）"],
                ["安全防护软件", "WAF 防火墙规则自动更新 + 防篡改文件指纹校验 + HTTPS 全站强制加密"],
                ["备份与容灾", "每日定时增量备份 + 每周全量异地冷备，RPO ≤ 1 小时"],
                ["服务 SLA 承诺", "5 年运维期内：严重故障 15 分钟响应、2 小时内修复，季度出具安全运维月报", true]
              ])}
            </div>`;
          }
        },
        {
          key: "srv", label: "日常维护与技术指导", badge: String(OPS_SERVICE.length),
          render(box) {
            st = table(box, {
              rowKey: "id", pageSize: 10, dataFn: () => OPS_SERVICE, pager: false,
              columns: [
                { title: "工单号", width: 96, render: r => `<span class="num">${r.id}</span>` },
                { title: "日期", width: 96, render: r => `<span class="num">${r.date}</span>` },
                { title: "服务类别", width: 136, render: r => tag(r.kind, "brand") },
                { title: "服务对象", render: r => esc(r.target) },
                { title: "维护与指导内容", render: r => `<b>${esc(r.desc)}</b>` },
                { title: "响应时效", width: 96, render: r => `<span class="muted">${esc(r.sla)}</span>` },
                { title: "状态", width: 86, render: r => tag(r.status, "ok") }
              ]
            });
          }
        }
      ]);

      on(el, "click", "[data-go-portal]", () => App.go("portal"));
      on(el, "click", "[data-scan]", () => {
        OPS_VULNS.unshift({ id: "LD2026-" + String(OPS_VULNS.length + 1).padStart(2, "0"), date: DATA.fmtDate(DATA.TODAY), type: "安全防护测评", title: "即时全站安全扫描 + 首屏响应监测（182ms，0 高中危漏洞）", level: "常规巡检", status: "0 高危通过", timeCost: "2 分钟" });
        STORE.log(actorName(), "执行官网安全与性能巡检", "www.hylgxx.net 0 高危漏洞");
        toast("安全防护与性能巡检完成：0 漏洞，响应 182ms", "ok");
        vt && vt.reload(); renderKpi();
      });
      on(el, "click", "[data-new-srv]", () => {
        const f = [
          { key: "kind", label: "服务类型", type: "select", required: true, options: ["平台应用技术指导", "日常维护支撑", "系统日常技术维护"] },
          { key: "target", label: "服务对象", required: true, placeholder: "例：党政办公室 / 招就科" },
          { key: "desc", label: "运维与指导内容", type: "textarea", required: true, full: true }
        ];
        drawer({ title: "登记 5 年运维服务记录", width: 560, body: form(f), footer: [{ text: "取消" }, { text: "保存归档", type: "primary", onClick: d => {
          const v = readForm(d.body, f); if (!v) return false;
          OPS_SERVICE.unshift({ id: "YW2026-" + String(OPS_SERVICE.length + 15), date: DATA.fmtDate(DATA.TODAY), kind: v.kind, target: v.target, desc: v.desc, sla: "即时响应", status: "已归档" });
          STORE.log(actorName(), "登记门户运维服务", `${v.kind} · ${v.target}`);
          toast("运维服务记录已归档", "ok"); st && st.reload(); renderKpi();
        } }] });
      });
    }
  });
})();
