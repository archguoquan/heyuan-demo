/* =========================================================
   STORE：跨页面共享状态 + 事件总线 + 审计日志
   约定事件名（payload 为对象）：
     scope:change      {level, value}         PC 数据视角切换
     leave:update      {leave}                假条状态变化（小程序 ↔ PC ↔ 驾驶舱）
     alert:update      {alert}                预警状态变化（派发/结案）
     moral:add         {record}               德育加扣分新增（影响文明班排名、一人一档）
     risk:update       {risk}                 实习 AI 风险处置变化
     repair:update     {order}                报修工单变化
     hazard:add        {item}                 随手拍新增
   ========================================================= */
(function () {
  "use strict";
  const listeners = {};
  const STORE = {
    state: {},
    on(evt, fn) { (listeners[evt] = listeners[evt] || []).push(fn); return () => { listeners[evt] = listeners[evt].filter(f => f !== fn); }; },
    emit(evt, payload) { (listeners[evt] || []).forEach(fn => { try { fn(payload); } catch (e) { console.error(e); } }); (listeners["*"] || []).forEach(fn => fn(evt, payload)); },
    // 审计日志：所有“写操作”调用它，系统管理-审计日志页读取
    audit: [],
    log(actor, action, target, result = "成功", masked = "") {
      const d = new Date();
      const t = `${DATA.fmtDate(DATA.TODAY)} ${DATA.pad(d.getHours())}:${DATA.pad(d.getMinutes())}:${DATA.pad(d.getSeconds())}`;
      const rec = { id: "AU" + (100000 + STORE.audit.length + 1), time: t, actor, action, target, result, masked, ip: "10.12.8." + (20 + (STORE.audit.length % 200)) };
      STORE.audit.unshift(rec);
      STORE.emit("audit:add", rec);
      return rec;
    },
    seq(prefix) { STORE._seq = (STORE._seq || 1000) + 1; return prefix + STORE._seq; }
  };
  window.STORE = STORE;
})();
