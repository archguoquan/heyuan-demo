/* =========================================================
   科室独立演示专版（学生科 xg / 招就科 zjc）
   仅由 dept-xg.html 与 dept-zjc.html 加载，不影响标准版与完整版
   左侧：本科室专属角色与高频场景切换；右侧：动态跟随当前页的功能说明 + 功能导览 + 跨端联动
   ========================================================= */
(function () {
  "use strict";
  const MODE = window.__DEPT_MODE__;
  if (MODE !== "xg" && MODE !== "zjc") return;

  const { esc, icon, on, tag } = UI;

  UI.style("dept-mode", `
    body[data-dept] .mp-stage { grid-template-columns: 270px 390px minmax(360px, 460px); gap: 22px; max-width: 1200px; }
    body[data-dept] .mp-side.r { max-height: calc(100vh - var(--topnav-h) - 32px); overflow-y: auto; gap: 12px; }
    .dm-guide { border-top: 3px solid var(--brand); }
    .dm-guide-hd { display: flex; align-items: center; justify-content: space-between; gap: 8px; margin-bottom: 8px; }
    .dm-guide-hd h4 { margin: 0; font-size: 16px; color: var(--brand-deep); font-weight: 600; }
    .dm-guide-sec { margin-top: 10px; }
    .dm-guide-lbl { font-size: 11.5px; font-weight: 600; color: var(--fg-3); margin-bottom: 3px; letter-spacing: .5px; }
    .dm-guide-p { margin: 0; font-size: 13px; color: var(--fg-2); line-height: 1.7; }
    .dm-guide-solve { padding: 8px 10px; background: var(--ok-50); border: 1px solid #C6E6D4; border-radius: var(--r-pc); font-size: 12.5px; color: var(--fg); line-height: 1.65; }
    .dm-guide-rule { padding: 8px 10px; background: var(--brand-50); border: 1px solid var(--brand-100); border-radius: var(--r-pc); font-size: 12.5px; color: var(--fg-2); line-height: 1.65; }
    .dm-guide-ft { margin-top: 12px; padding-top: 10px; border-top: 1px dashed var(--line-2); display: flex; align-items: center; justify-content: space-between; gap: 8px; }
    .dm-list { display: flex; flex-direction: column; gap: 6px; max-height: 280px; overflow-y: auto; padding-right: 2px; }
    .dm-item { display: flex; flex-direction: column; gap: 2px; padding: 8px 10px; border: 1px solid var(--line-2); border-radius: var(--r-pc); background: var(--surface); text-align: left; cursor: pointer; transition: border-color .15s, background .15s; }
    .dm-item:hover { border-color: var(--brand-400); background: var(--brand-50); }
    .dm-item.on { border-color: var(--brand); background: var(--brand-50); box-shadow: inset 3px 0 0 var(--brand); }
    .dm-item-top { display: flex; align-items: center; justify-content: space-between; gap: 6px; }
    .dm-item-top b { font-size: 13px; color: var(--fg); font-weight: 600; }
    .dm-item.on .dm-item-top b { color: var(--brand-deep); }
    .dm-item-s { font-size: 12px; color: var(--fg-2); line-height: 1.5; }
    .dm-quick { display: grid; grid-template-columns: minmax(0, 1fr) minmax(0, 1fr); gap: 6px; }
    .dm-qbtn { display: flex; align-items: center; gap: 5px; padding: 7px 8px; border: 1px solid var(--line); background: var(--surface); border-radius: var(--r-pc); font-size: 12px; color: var(--fg-2); cursor: pointer; text-align: left; min-width: 0; overflow: hidden; }
    .dm-qbtn .ellipsis { min-width: 0; flex: 1; }
    .dm-qbtn:hover { border-color: var(--brand); color: var(--brand); background: var(--brand-50); }
    .dm-qbtn.on { border-color: var(--brand); background: var(--brand); color: #fff; font-weight: 500; }
    .dm-qbtn .ico { font-size: 14px; flex: none; }
    body[data-dept] .mp-logs { max-height: 170px; overflow-y: auto; }
    @media (max-width: 1080px) {
      body[data-dept] .mp-stage { grid-template-columns: 1fr; max-width: 640px; }
      body[data-dept] .mp-side.r { max-height: none; overflow: visible; }
    }
  `);

  const CONFIG = {
    xg: {
      deptName: "学生科",
      roles: ["student", "teacher", "parent"],
      showEnrollBtn: false,
      showLeaveBox: true,
      defaultPc: "xg/leave",
      scenes: [
        {
          id: "s-leave", role: "student", page: "s-leave", match: ["s-leave", "s-leave-new", "leave-detail"],
          roleLabel: "学生端", title: "学生在线请假", icon: "file-list-3-line",
          brief: "手机提交病/事假申请并上传佐证，实时跟踪审批与门禁放行。",
          desc: "学生无需手写纸质假条，可在小程序直接选择请假类型、起止时间并上传请假佐证（如病假医院证明），提交后实时查看家长确认、班主任审批及门禁放行状态。",
          solve: "取代纸质假条，杜绝学生代签家长姓名、请假单丢失与门卫手工核验漏洞。",
          rule: "流程：学生发起 → 家长微信确认 → 班主任审批（超过 3 天自动流转学生科终审） → 自动下发智威一卡通闸机放行。",
          pcPath: "xg/leave", pcLabel: "PC 后端 · 请假审批"
        },
        {
          id: "s-dorm", role: "student", page: "s-dorm", match: ["s-dorm"],
          roleLabel: "学生端", title: "学生德育日常", icon: "medal-line",
          brief: "随时查看个人学期德育加扣分明细与奖惩记录。",
          desc: "学生可随时查看本学期德育基础分、各项加分与扣分明细、记录人与时间，以及个人获得的荣誉表彰和处分记录，做到奖优罚劣公开透明。",
          solve: "解决以往德育分记录在纸质本上、学生到期末才知道被扣分的问题。",
          rule: "德育分由班主任、学生科或团委按学校细则录入，实时同步计算总分。",
          pcPath: "xg/moral", pcLabel: "PC 后端 · 德育量化"
        },
        {
          id: "s-home", role: "student", page: "s-home", match: ["s-home", "msg", "me"],
          roleLabel: "学生端", title: "学生首页与电子身份码", icon: "qr-code-line",
          brief: "展示动态身份码、校园通知公告、个人待办与日常服务。",
          desc: "学生登录后默认呈现今日课表、最新校园通知、个人待办事项及每 60 秒自动刷新的电子身份码，可用于校内门禁、食堂与图书馆身份核验。",
          solve: "统一学生移动端入口，重要校园通知与个人待办及时直达不遗漏。",
          rule: "电子身份码每 60 秒动态刷新，防截图冒用；身份与学籍主数据实时绑定。",
          pcPath: "stu/list", pcLabel: "PC 后端 · 学籍档案"
        },
        {
          id: "t-leave", role: "teacher", page: "t-leave", match: ["t-leave"],
          roleLabel: "班主任端", title: "班主任假条审批", icon: "checkbox-multiple-line",
          brief: "手机端一键审批本班学生假条，自动同步家长与门禁。",
          desc: "班主任仅看到所带班级的待审批假条（且已标明家长是否已确认），可在手机端随时核实请假理由与附件并一键批准或驳回，结果即时反馈学生、家长与门禁系统。",
          solve: "班主任不必守在电脑旁或等学生跑办公室签字，审批效率与安全把控双提升。",
          rule: "≤3 天假条班主任审批即生效；>3 天审批通过后自动流转学生科终审。",
          pcPath: "xg/leave", pcLabel: "PC 后端 · 请假审批"
        },
        {
          id: "t-moral", role: "teacher", page: "t-moral", match: ["t-moral"],
          roleLabel: "班主任端", title: "班主任德育录入", icon: "medal-line",
          brief: "随时按校定细则录入本班学生加扣分，自动算分并通知家长。",
          desc: "班主任在巡班或日常管理中，可直接在手机端选择本班学生和德育加扣分条款，一键完成登记，系统自动更新学生总分与班级统计并可推送家长知悉。",
          solve: "彻底省去纸质登记本和期末手工汇总算分的工作量，德育记录实时留痕。",
          rule: "仅限录入所带班级学生数据；所有加扣分操作记入操作日志并同步学生科统计。",
          pcPath: "xg/moral", pcLabel: "PC 后端 · 德育量化"
        },
        {
          id: "p-leaves", role: "parent", page: "p-leaves", match: ["p-leaves", "p-home"],
          roleLabel: "家长端", title: "家长假条确认", icon: "parent-line",
          brief: "微信查收孩子请假申请，在线核实并点击确认。",
          desc: "孩子提交离校请假后，家长微信即时收到待办提醒，可查看请假事由、起止时间并点击「确认请假」或退回，确保每一次学生离校均经监护人知情同意。",
          solve: "堵住“学生自己冒充家长请假”的安全漏洞，明确家校安全责任边界。",
          rule: "需先完成学号与监护人身份绑定；家长确认后假条才流转至班主任审批。",
          pcPath: "stu/parent", pcLabel: "PC 后端 · 家长绑定"
        },
        {
          id: "p-attend", role: "parent", page: "p-attend", match: ["p-attend"],
          roleLabel: "家长端", title: "家长查看在校考勤", icon: "calendar-check-line",
          brief: "实时掌握孩子每日入校、请假离校闸机通行动态。",
          desc: "对接智威一卡通门禁闸机数据，家长可随时在手机查看孩子当日入校时间、请假离校及返校销假记录，第一时间掌握孩子在校安全动态。",
          solve: "缓解家长对子女是否按时到校、是否安全返校的焦虑，减少频繁电话询问班主任。",
          rule: "闸机通行数据每 5 分钟增量同步，仅向已绑定的监护人展示本人子女数据。",
          pcPath: "xg/leave-stat", pcLabel: "PC 后端 · 请假统计"
        },
        {
          id: "p-moral", role: "parent", page: "p-moral", match: ["p-moral"],
          roleLabel: "家长端", title: "家长查看德育表现", icon: "award-line",
          brief: "同步查看孩子德育加扣分明细与学期表现。",
          desc: "家长可同步查阅孩子在学校的日常德育加分（如志愿服务、荣誉表彰）与扣分记录，及时配合班主任开展家校共育。",
          solve: "让家长及时了解孩子日常行为习惯，改变“出了大问题才通知家长”的被动局面。",
          rule: "与班主任及学生科德育录入实时同步，数据仅对已绑定家长可见。",
          pcPath: "xg/moral-stat", pcLabel: "PC 后端 · 德育统计"
        }
      ]
    },
    zjc: {
      deptName: "招生就业科",
      roles: ["student", "mentor", "parent"],
      showEnrollBtn: true,
      showLeaveBox: false,
      defaultPc: "intern/post",
      scenes: [
        {
          id: "enroll", role: "enroll", page: "enroll", match: ["enroll"],
          roleLabel: "新生免登录", title: "新生在线报名与查录取", icon: "graduation-cap-line",
          brief: "无需账号即可浏览专业计划、填报志愿并查询电子录取结果。",
          desc: "面向应往届初中毕业生及家长开放免登录报名入口：支持查看 26 个专业介绍与招生计划、在线填写报名表与志愿、查询审核进度及电子录取通知书。",
          solve: "替代原平台老旧报名页，避免招生季现场排长队和纸质报名表重复手工录入。",
          rule: "报名提交后自动比对 2,101 条历史黑名单并推送招就科审核；报到后一键转学籍。",
          pcPath: "enroll/apply", pcLabel: "PC 后端 · 报名登记与审核"
        },
        {
          id: "s-intern", role: "student", page: "s-intern", match: ["s-intern", "s-home"],
          roleLabel: "实习学生", title: "实习管理与定位打卡", icon: "map-pin-2-line",
          brief: "在岗期间完成地理围栏签到打卡、查看实习任务与协议进度。",
          desc: "学生顶岗实习期间，在小程序内完成每日/按排班地理围栏定位签到打卡，查看所在实习批次、指导教师、企业导师信息及三方协议签署状态。",
          solve: "解决 1,842 名离校实习生分散在各地难以掌握真实在岗出勤情况的难题。",
          rule: "支持设定企业定位围栏，缺卡/范围外打卡自动记录并纳入月度考勤统计。",
          pcPath: "intern/process", pcLabel: "PC 后端 · 过程与考勤管理"
        },
        {
          id: "s-jobs", role: "student", page: "s-jobs", match: ["s-jobs", "s-resume"],
          roleLabel: "实习学生", title: "岗位双选与电子简历", icon: "briefcase-4-line",
          brief: "浏览已审核合作企业岗位、一键投递电子简历并确认录用。",
          desc: "集中展示经专业部初审与招就科终审上架的合作企业实习岗位，学生完善个人电子简历后即可在线投递、查看面试反馈并一键确认录用通知。",
          solve: "告别微信群零散发岗位、手工收简历、重复统计学生录用意向的低效模式。",
          rule: "仅展示审核通过的合作企业岗位；学生确认录用后自动触发三方协议签署流程。",
          pcPath: "intern/post", pcLabel: "PC 后端 · 岗位与简历录用"
        },
        {
          id: "s-diary", role: "student", page: "s-diary", match: ["s-diary"],
          roleLabel: "实习学生", title: "实习周记提交", icon: "draft-line",
          brief: "按周提交岗位实践心得并查看企业导师与校内教师评语。",
          desc: "学生按周在手机端填写实习工作内容、收获体会与遇到的问题，提交后同步流转至企业导师与校内指导教师批阅打分。",
          solve: "替代纸质实习手册，避免学生返校前突击补写，确保过程材料真实可查。",
          rule: "按实习批次设定提交周期，逾期未交自动提醒学生及指导教师。",
          pcPath: "intern/process", pcLabel: "PC 后端 · 过程与考勤管理"
        },
        {
          id: "s-intern-exam", role: "student", page: "s-intern-exam", match: ["s-intern-exam"],
          roleLabel: "实习学生", title: "实习在线测评", icon: "checkbox-multiple-line",
          brief: "在线完成岗位安全规范与职业素养测评，自动判分留档。",
          desc: "面向在岗及拟上岗实习生发布安全操作规范、劳动权益与职业素养在线测评，手机端作答后系统自动阅卷评分并归入个人实习档案。",
          solve: "满足上级对顶岗实习安全教育留痕核验的要求，免去线下印刷与人工阅卷。",
          rule: "支持设置及格分数线与补测机制，测评达标情况实时同步至招就科后台。",
          pcPath: "intern/exam", pcLabel: "PC 后端 · 实习在线测评"
        },
        {
          id: "s-intern-im", role: "student", page: "s-intern-im", match: ["s-intern-im", "s-contacts"],
          roleLabel: "校企协同", title: "校企即时通讯与通知", icon: "chat-3-line",
          brief: "学生、校内指导教师与企业导师在线沟通及批次通知下发。",
          desc: "内置校企通讯频道，支持按实习批次定向推送学校通知，同时支持学生、校内指导教师与企业导师一对一或群组沟通答疑。",
          solve: "替代杂乱的私人微信群，校企互动与重要通知全程留痕、人员变动不丢记录。",
          rule: "按实习批次自动建组维护成员，支持文字消息、文件通知与已读状态同步。",
          pcPath: "intern/comm", pcLabel: "PC 后端 · 校企通讯与通知"
        },
        {
          id: "m-attend", role: "mentor", page: "m-attend", match: ["m-home", "m-list", "m-attend"],
          roleLabel: "企业导师", title: "在岗名单与考勤核查", icon: "team-line",
          brief: "企业带教导师查看本企业实习生花名册及每日打卡考勤。",
          desc: "企业导师登录小程序即可查看分配至本企业的在岗学生花名册、今日正常出勤/迟到/未打卡名单，并可在遇异常时一键上报学校预警。",
          solve: "让企业带教人员低门槛配合日常点名与考勤核实，无需学习复杂后台系统。",
          rule: "企业导师仅能查看本企业带教实习生数据，跨企业数据严格隔离。",
          pcPath: "intern/company", pcLabel: "PC 后端 · 合作企业"
        },
        {
          id: "m-diary", role: "mentor", page: "m-diary", match: ["m-diary", "m-diary-view", "m-assess", "m-assess-form"],
          roleLabel: "企业导师", title: "周记评阅与考评打分", icon: "star-line",
          brief: "手机批阅实习生周记并完成阶段/期末岗位考评打分。",
          desc: "企业导师可利用碎片时间在小程序查阅实习生每周提交的周记、填写带教评语，并在中期/期末按考核指标完成岗位表现打分。",
          solve: "解决以往纸质鉴定表寄送慢、企业评价难以回收汇总的痛点。",
          rule: "企业导师评分按设定权重自动计入学生实习总评成绩，同步汇总至质量报告。",
          pcPath: "intern/eval", pcLabel: "PC 后端 · 实习考评"
        },
        {
          id: "m-agree", role: "mentor", page: "m-agree", match: ["m-agree", "m-report"],
          roleLabel: "企业导师", title: "三方协议签章与异常上报", icon: "contract-line",
          brief: "在线电子签章确认三方协议，遇未到岗或安全异常一键上报。",
          desc: "企业端可在小程序查看待签三方协议并完成电子签章确认、关联实习责任险保单；若学生出现未到岗或安全异常，可第一时间拍照提交异常上报直通学校预警。",
          solve: "大幅压缩三方协议签署周期，建立企业到学校的分钟级异常预警通道。",
          rule: "企业签章后自动流转招就科备案生效；高危异常同步推送班主任与招就科。",
          pcPath: "intern/agreement", pcLabel: "PC 后端 · 三方协议与在岗"
        },
        {
          id: "p-agree", role: "parent", page: "p-agree", match: ["p-agree", "p-home"],
          roleLabel: "家长端", title: "家长签字确认三方协议", icon: "parent-line",
          brief: "监护人在线阅读实习安全条款并微信签字确认三方协议。",
          desc: "学生确认实习录用后，监护人微信收到三方协议待签提醒，可在手机完整审阅实习单位、岗位、时间及安全保障条款并完成电子签字确认。",
          solve: "解决家长在外务工不便到校签字、纸质三方协议回收率低的实际难题。",
          rule: "签署顺序：学生确认 → 家长微信签字 → 企业盖章传保单 → 招就科备案生效。",
          pcPath: "intern/agreement", pcLabel: "PC 后端 · 三方协议与在岗"
        }
      ]
    }
  };

  const cfg = CONFIG[MODE];
  let bound = false;

  function findScene(role, page) {
    if (page === "enroll") return cfg.scenes.find(s => s.id === "enroll") || cfg.scenes[0];
    return cfg.scenes.find(s => s.match.includes(page) && (s.role === role || s.role === "enroll" || s.id === "s-intern-im"))
      || cfg.scenes.find(s => s.match.includes(page))
      || cfg.scenes.find(s => s.role === role)
      || cfg.scenes[0];
  }

  function renderDeptPanels(ctx) {
    const { role, loginRole, page, sideL, sideR, ROLES, leave, lsteps, leaveStateHtml, leaveMeta, passed } = ctx;
    const activeRole = page === "enroll" ? "enroll" : (role || loginRole);
    const curScene = findScene(activeRole, page);

    // 1. 左侧：本科室专属角色 + 场景直达（+ 学生科保留门禁假条联动）
    const roleBtns = cfg.roles.map(k => {
      const r = ROLES[k];
      if (!r) return "";
      const isOn = activeRole === k;
      const lbl = MODE === "xg" && k === "teacher" ? "班主任" : (MODE === "zjc" && k === "student" ? "实习学生" : r.label);
      return `<button class="mp-role ${isOn ? "on" : ""}" data-dm-role="${k}">
        <span class="mp-role-ic">${icon(r.icon)}</span>
        <span class="grow"><b>${esc(lbl)}</b><small>${esc(r.who)} · ${esc(r.sub)}</small></span>
        ${isOn ? icon("checkbox-circle-fill", "mp-role-ok") : ""}
      </button>`;
    }).join("");

    const enrollBtn = cfg.showEnrollBtn
      ? `<button class="mp-role ${activeRole === "enroll" ? "on" : ""}" data-dm-scene="enroll">
          <span class="mp-role-ic">${icon("graduation-cap-line")}</span>
          <span class="grow"><b>新生报名（免登录）</b><small>考生 / 家长 · 报名与查录取</small></span>
          ${activeRole === "enroll" ? icon("checkbox-circle-fill", "mp-role-ok") : ""}
        </button>`
      : "";

    const quickHtml = cfg.scenes.map(s => `<button class="dm-qbtn ${s.id === curScene.id ? "on" : ""}" data-dm-scene="${esc(s.id)}" title="${esc(s.title)}">${icon(s.icon)}<span class="ellipsis">${esc(s.title.replace(/^(学生|班主任|家长|企业导师|新生)/, ""))}</span></button>`).join("");

    const leavePanel = (cfg.showLeaveBox && leave)
      ? `<div class="mp-panel"><div class="mp-panel-hd"><h3>电子假条门禁联动</h3><span class="num muted">${esc(leave.id)}</span></div>
          <div class="mp-flow-steps">${lsteps}</div>
          <div class="mp-flow-st">${leaveStateHtml}<span class="muted">${leaveMeta}</span></div>
          ${passed && leave.gate !== "back" ? `<div class="mp-gate"><span class="muted">门禁模拟</span><button class="btn sm" data-gate="out" ${leave.gate === "out" ? "disabled" : ""}>闸机出校</button><button class="btn sm" data-gate="back" ${leave.gate !== "out" ? "disabled" : ""}>返校刷闸</button></div>` : ""}</div>`
      : "";

    sideL.innerHTML = `
      <div class="mp-panel">
        <div class="mp-panel-hd"><h3>${esc(cfg.deptName)}前端角色</h3><span class="muted">点击切换</span></div>
        <div class="mp-roles">${enrollBtn}${roleBtns}</div>
      </div>
      <div class="mp-panel">
        <div class="mp-panel-hd"><h3>高频场景直达</h3><span class="muted">${cfg.scenes.length} 项</span></div>
        <div class="dm-quick">${quickHtml}</div>
        <button class="btn primary sm block mt8" data-dm-pc="${esc(cfg.defaultPc)}">${icon("computer-line")}切换到${esc(cfg.deptName)}后端 PC</button>
      </div>
      ${leavePanel}`;

    // 2. 右侧：当前页面功能说明 + 全部功能导览 + 实时联动日志
    let guideBox = sideR.querySelector(".dm-guide");
    if (!guideBox) {
      const logPanel = sideR.querySelector(".grow-panel");
      const permPanel = sideR.querySelector(".mp-perm");
      if (permPanel) permPanel.remove();
      guideBox = document.createElement("div");
      guideBox.className = "mp-panel dm-guide";
      const navBox = document.createElement("div");
      navBox.className = "mp-panel dm-nav-panel";
      sideR.prepend(navBox);
      sideR.prepend(guideBox);
      if (logPanel) logPanel.classList.remove("grow-panel");
    }

    guideBox.innerHTML = `
      <div class="mp-panel-hd"><h3>当前页面功能说明</h3>${tag(curScene.roleLabel, "brand")}</div>
      <div class="dm-guide-hd"><h4>${esc(curScene.title)}</h4></div>
      <div class="dm-guide-sec">
        <div class="dm-guide-lbl">功能介绍</div>
        <p class="dm-guide-p">${esc(curScene.desc)}</p>
      </div>
      <div class="dm-guide-sec">
        <div class="dm-guide-lbl">解决什么问题</div>
        <div class="dm-guide-solve">${esc(curScene.solve)}</div>
      </div>
      <div class="dm-guide-sec">
        <div class="dm-guide-lbl">流转与权限规则</div>
        <div class="dm-guide-rule">${esc(curScene.rule)}</div>
      </div>
      <div class="dm-guide-ft">
        <span class="muted" style="font-size:12px;">对应后端管理模块</span>
        <button class="btn primary sm" data-dm-pc="${esc(curScene.pcPath)}">${icon("computer-line")}${esc(curScene.pcLabel)} →</button>
      </div>`;

    const navBox = sideR.querySelector(".dm-nav-panel");
    if (navBox) {
      navBox.innerHTML = `
        <div class="mp-panel-hd"><h3>${esc(cfg.deptName)}前端功能导览</h3><span class="muted">点击切换手机预览</span></div>
        <div class="dm-list">${cfg.scenes.map(s => `
          <button class="dm-item ${s.id === curScene.id ? "on" : ""}" data-dm-scene="${esc(s.id)}">
            <div class="dm-item-top"><b>${esc(s.title)}</b>${tag(s.roleLabel, s.id === curScene.id ? "brand" : "")}</div>
            <div class="dm-item-s">${esc(s.brief)}</div>
          </button>`).join("")}</div>`;
    }

    if (!bound) {
      bound = true;
      const openScene = id => {
        const s = cfg.scenes.find(x => x.id === id);
        if (!s || !window.MP) return;
        MP.openPage(s.role, s.page);
        if (sideR) sideR.scrollTop = 0;
      };
      const openRole = rk => {
        const s = cfg.scenes.find(x => x.role === rk);
        if (s && window.MP) MP.openPage(s.role, s.page);
        else if (window.MP) MP.login(rk);
      };
      const openPc = path => {
        App.go("pc");
        if (window.PC) PC.open(path);
      };
      on(sideL, "click", "[data-dm-scene]", (e, b) => openScene(b.dataset.dmScene));
      on(sideL, "click", "[data-dm-role]", (e, b) => openRole(b.dataset.dmRole));
      on(sideL, "click", "[data-dm-pc]", (e, b) => openPc(b.dataset.dmPc));
      on(sideR, "click", "[data-dm-scene]", (e, b) => openScene(b.dataset.dmScene));
      on(sideR, "click", "[data-dm-pc]", (e, b) => openPc(b.dataset.dmPc));
    }
  }

  window.DEPT_MP_HOOK = renderDeptPanels;
})();
