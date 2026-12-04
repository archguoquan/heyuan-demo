/* =========================================================
   PC · 教学教务：课表管理 / 成绩管理 / 教学评价 / 1+X 证书 / 技能竞赛
   ========================================================= */
(function () {
  "use strict";
  const { icon, esc, tag, kpis, card, table, ops, drawer, modal, desc, timeline, steps, form, readForm, toast, chart, confirm } = UI;
  const { SCHOOL, PERSONS, CLASSES, STUDENTS, TEACHERS, DEPTS, makeRng, genName, maskName, fmt, pad, fmtDate, daysAgo } = DATA;
  const ME = PERSONS.officer.name;
  const JW = "教务科 · 钟*";
  const nowStr = () => { const d = new Date(); return `${fmtDate(DATA.TODAY)} ${pad(d.getHours())}:${pad(d.getMinutes())}`; };
  const hash = s => { let h = 2166136261; for (const c of String(s)) { h ^= c.charCodeAt(0); h = Math.imul(h, 16777619); } return h >>> 0; };
  const exp = name => { STORE.log(ME, "导出", name, "成功", "学生姓名已脱敏"); toast(`已导出《${name}.xlsx》`, "ok"); };
  const scopedClasses = () => PC.scopeFilter(CLASSES, "dept", "name");
  const clsDept = n => (CLASSES.find(c => c.name === n) || {}).dept || "";
  const deptOpts = DEPTS.map(d => d.name);
  const goProfile = (root, d) => UI.on(root, "click", "[data-profile]", (e, b) => { d && d.close(); PC.go("stu/profile", { no: b.dataset.profile }); });

  UI.style("edu", `
    .page-root .grid.g5 { grid-template-columns:repeat(5,minmax(0,1fr)); }
    .ed-tt { display:grid; grid-template-columns:96px repeat(5,minmax(0,1fr)); border:1px solid var(--line-2); border-radius:var(--r-pc); overflow:hidden; font-size:12px; }
    .ed-tt > div { border-right:1px solid var(--line-2); border-bottom:1px solid var(--line-2); min-height:64px; padding:6px; }
    .ed-tt .th { background:var(--surface-2); text-align:center; font-weight:600; color:var(--fg-2); min-height:auto; padding:8px 4px; }
    .ed-tt .tl { background:var(--surface-2); color:var(--fg-3); display:flex; flex-direction:column; align-items:center; justify-content:center; text-align:center; }
    .ed-tt .tl b { color:var(--fg-2); font-weight:600; }
    .ed-c { height:100%; border-radius:2px; padding:5px 7px; background:var(--brand-50); border-left:3px solid var(--brand); cursor:pointer; line-height:1.45; }
    .ed-c:hover { background:var(--brand-100); }
    .ed-c.pub { background:var(--surface-2); border-left-color:var(--brand-200); }
    .ed-c.lab { background:var(--accent-50); border-left-color:var(--accent); }
    .ed-c.chg { outline:1px dashed var(--accent); }
    .ed-c b { display:block; color:var(--fg); font-size:13px; }
    .ed-c span { color:var(--fg-3); display:block; }
    .ed-blank { color:var(--fg-4); display:flex; align-items:center; justify-content:center; height:100%; cursor:pointer; }
    .ed-blank:hover { color:var(--brand); background:var(--surface-2); }
    .ed-in { width:64px; height:26px; border:1px solid var(--line); border-radius:var(--r-pc); padding:0 6px; font-family:var(--font-num); }
    .ed-fail { color:var(--danger); font-weight:600; }
    .ed-q { display:flex; gap:12px; align-items:flex-start; padding:12px 0; border-bottom:1px dashed var(--line-2); font-size:13px; }
    .ed-q:last-child { border-bottom:0; }
    .ed-q .qn { width:26px; height:26px; flex:none; border-radius:var(--r-pc); background:var(--brand-50); color:var(--brand); display:grid; place-items:center; font-family:var(--font-num); font-weight:600; }
    .ed-link { color:var(--brand); cursor:pointer; } .ed-link:hover { text-decoration:underline; }
  `);

  // ---------- 课程字典 ----------
  const PUBLIC = ["语文", "数学", "英语", "思想政治", "体育与健康", "历史", "信息技术", "艺术"];
  const MAJOR = {
    "智能制造专业部": ["机械制图", "数控车削编程与加工", "数控铣削编程与加工", "CAD/CAM 应用", "钳工实训", "电工电子技术"],
    "电子信息专业部": ["电子电路基础", "单片机应用技术", "网络设备配置与管理", "物联网技术应用", "C 语言程序设计", "传感器技术"],
    "交通旅游专业部": ["汽车发动机构造与维修", "汽车底盘构造与维修", "汽车电气设备", "新能源汽车动力电池", "汽车维护", "中式烹调技艺"],
    "商务管理专业部": ["电子商务基础", "网店运营", "直播营销实务", "基础会计", "物流基础", "市场营销"],
    "艺术教育专业部": ["幼儿卫生保健", "幼儿心理学", "乐理与视唱", "美术基础", "手工制作", "服装结构制图"]
  };
  const PRACTICE = /实训|加工|维修|维护|调|技艺|配置|手工|应用/;
  const BLOCKS = [["第 1-2 节", "08:00-09:30"], ["第 3-4 节", "09:50-11:20"], ["第 5-6 节", "14:00-15:30"], ["第 7-8 节", "15:50-17:20"], ["晚自习", "19:00-20:30"]];
  const DAYS = ["周一", "周二", "周三", "周四", "周五"];
  const tname = (rng) => maskName(genName(rng));

  // ---------- 教师名册与课程自动关联引擎（课程管理 ↔ 教师管理 ↔ 课表管理双向同步） ----------
  const CORE_EDU_TEACHERS = [
    { no: PERSONS.headTeacher.no, name: PERSONS.headTeacher.name, gender: "男", dept: "智能制造专业部", title: "高级讲师", post: "班主任", phone: PERSONS.headTeacher.phone, dual: true },
    { no: "T2020041", name: "陈*强", gender: "男", dept: "智能制造专业部", title: "讲师", post: "专任教师", phone: "138****5509", dual: true },
    { no: "T2017016", name: "李*文", gender: "男", dept: "智能制造专业部", title: "高级讲师", post: "专任教师", phone: "138****4129", dual: true },
    { no: "T2015019", name: "罗*辉", gender: "男", dept: "智能制造专业部", title: "高级实习指导教师", post: "专任教师", phone: "138****7452", dual: true },
    { no: "T2014027", name: "钟*明", gender: "男", dept: "实训中心", title: "高级实习指导教师", post: "专任教师", phone: "136****5198", dual: true },
    { no: "T2018065", name: "王*健", gender: "男", dept: "智能制造专业部", title: "工程师", post: "专任教师", phone: "139****3816", dual: true },
    { no: "T2018032", name: "黄*婷", gender: "女", dept: "教务科", title: "讲师", post: "专任教师", phone: "137****6603", dual: false },
    { no: "T2016044", name: "邓*", gender: "男", dept: "教务科", title: "高级讲师", post: "专任教师", phone: "139****2084", dual: false },
    { no: "T2019051", name: "谢*雅", gender: "女", dept: "教务科", title: "讲师", post: "专任教师", phone: "135****9317", dual: false },
    { no: "T2016078", name: "曾*强", gender: "男", dept: "学生科", title: "讲师", post: "专任教师", phone: "137****8540", dual: false },
    { no: "T2017083", name: "何*平", gender: "男", dept: "党政办公室", title: "讲师", post: "专任教师", phone: "138****1162", dual: false },
    { no: "T2019092", name: "温*", gender: "男", dept: "电子信息专业部", title: "讲师", post: "专任教师", phone: "135****6471", dual: true }
  ];

  const TEACHER_ROWS = (() => {
    const rng = makeRng(1602);
    const out = [];
    const seen = new Set();
    CORE_EDU_TEACHERS.forEach((t, i) => {
      seen.add(t.name);
      const td = deptOpts.includes(t.dept) ? t.dept : "智能制造专业部";
      out.push({
        id: t.no, no: t.no, name: t.name, gender: t.gender, dept: t.dept,
        teachDept: td, title: t.title, post: t.post, phone: t.phone,
        dual: t.dual, courses: "", cls: t.name === PERSONS.headTeacher.name ? PERSONS.headTeacher.cls : "",
        evalScore: +(93.2 + (i % 5) * 1.1).toFixed(1), weekHours: 14 + (i % 4), status: "在岗"
      });
    });
    TEACHERS.forEach((t, i) => {
      if (seen.has(t.name)) return;
      seen.add(t.name);
      const dept = deptOpts.includes(t.org) ? t.org : rng.pick(deptOpts);
      const cls = (CLASSES.find(c => c.dept === dept && c.headTeacher === t.name) || {}).name || "";
      const dual = t.title.includes("实习") || i % 3 === 0;
      out.push({
        id: t.no, no: t.no, name: t.name, gender: t.gender, dept: t.org,
        teachDept: dept, title: t.title, post: t.post, phone: t.phone,
        dual, courses: "", cls, evalScore: +(91.2 + rng.next() * 7.8).toFixed(1),
        weekHours: t.post === "行政" ? rng.int(4, 8) : rng.int(12, 18), status: "在岗"
      });
    });
    return out;
  })();

  const PINNED_COURSE_TEACHERS = {
    "语文": ["黄*婷", PERSONS.headTeacher.name],
    "数学": ["邓*"],
    "英语": ["谢*雅"],
    "艺术": ["黄*婷", "李*文"],
    "思想政治": ["何*平"],
    "体育与健康": ["曾*强"],
    "机械制图": ["李*文", "陈*强"],
    "数控车削编程与加工": [PERSONS.headTeacher.name, "陈*强", "罗*辉"],
    "数控铣削编程与加工": ["钟*明", "王*健"],
    "CAD/CAM 应用": ["罗*辉", "陈*强"],
    "电工电子技术": ["温*", "陈*强"]
  };

  function autoMatchTeachers(courseName, dept, count = 2) {
    const pinned = PINNED_COURSE_TEACHERS[courseName] ? PINNED_COURSE_TEACHERS[courseName].slice() : [];
    const pool = dept === "全校公共"
      ? TEACHER_ROWS.filter(t => t.post !== "后勤")
      : TEACHER_ROWS.filter(t => t.dept === dept || t.teachDept === dept);
    const list = pool.length ? pool : TEACHER_ROWS;
    const rng = makeRng(hash(`${courseName}|${dept}`));
    const result = [...pinned];
    const start = list.length ? rng.int(0, list.length - 1) : 0;
    for (let k = 0; k < list.length && result.length < Math.max(count, pinned.length); k++) {
      const cand = list[(start + k * 3) % list.length];
      if (cand && !result.includes(cand.name)) result.push(cand.name);
    }
    return result.slice(0, Math.max(count, pinned.length, 2));
  }

  const COURSES = (() => {
    const out = [];
    let seq = 1;
    PUBLIC.forEach((name, i) => out.push({
      id: "KC" + pad(seq++), name, cat: "公共基础课", dept: "全校公共", hours: i < 3 ? 72 : 36, credit: i < 3 ? 4 : 2,
      term: "2026–2027 第一学期", book: `中等职业学校《${name}》（高等教育出版社）`, status: "开课中",
      teachers: autoMatchTeachers(name, "全校公共", 2)
    }));
    Object.entries(MAJOR).forEach(([dept, list]) => {
      list.forEach((name, i) => {
        const isLab = PRACTICE.test(name);
        out.push({
          id: "KC" + pad(seq++), name, cat: isLab ? "专业实训课" : "专业核心课", dept,
          hours: isLab ? 96 : 64, credit: isLab ? 5 : 4, term: "2026–2027 第一学期",
          book: `国家规划教材《${name}》`, status: i === list.length - 1 ? "待排课" : "开课中",
          teachers: autoMatchTeachers(name, dept, isLab ? 3 : 2)
        });
      });
    });
    return out;
  })();

  function courseTeachers(courseName) {
    const c = COURSES.find(x => x.name === courseName);
    if (c && Array.isArray(c.teachers) && c.teachers.length) return c.teachers.slice();
    return autoMatchTeachers(courseName, "全校公共", 1);
  }

  function teacherOptions() {
    return TEACHER_ROWS.map(t => ({ value: t.name, label: `${t.name} · ${t.dept} · ${t.title}` }));
  }

  function syncCoursesToTeachers() {
    const map = new Map();
    COURSES.forEach(c => {
      (c.teachers || []).forEach(tn => {
        if (!map.has(tn)) map.set(tn, []);
        if (!map.get(tn).includes(c.name)) map.get(tn).push(c.name);
      });
    });
    TEACHER_ROWS.forEach(t => {
      const assigned = map.get(t.name);
      if (assigned && assigned.length) {
        t.courses = assigned.join("、");
      } else if (!t.courses) {
        t.courses = (MAJOR[t.teachDept] || PUBLIC).slice(0, 2).join("、");
      }
    });
  }
  function syncTeacherToCourses(teacherName, coursesStr) {
    String(coursesStr || "").split(/[、,，;；\s]+/).map(s => s.trim()).filter(Boolean).forEach(cn => {
      const c = COURSES.find(x => x.name === cn || x.name.includes(cn));
      if (c) {
        c.teachers = c.teachers || [];
        if (!c.teachers.includes(teacherName)) c.teachers.push(teacherName);
      }
    });
    syncCoursesToTeachers();
  }
  function removeTeacherFromCourses(teacherName) {
    if (!teacherName) return;
    COURSES.forEach(c => {
      if (Array.isArray(c.teachers)) c.teachers = c.teachers.filter(n => n !== teacherName);
    });
  }
  function replaceTeacherCourses(oldName, newName, coursesStr) {
    removeTeacherFromCourses(oldName);
    if (newName && newName !== oldName) removeTeacherFromCourses(newName);
    syncTeacherToCourses(newName || oldName, coursesStr);
  }
  syncCoursesToTeachers();
  DOMAIN.COURSES = COURSES;
  DOMAIN.courseTeachers = courseTeachers;

  // ---------- 上课地点与课程联动选单工具（课程 → 授课教师 → 代课教师 → 上课地点智能收敛） ----------
  const ROOM_ST = { "可用": "ok", "维护中": "warn", "停用": "danger" };
  const SHARED_ROOM_TYPES = ["多媒体教室", "智慧教室", "专业机房", "专业技能教室", "阶梯教室", "体育场馆"];
  const ROOM_TYPES = ["班级固定课室", ...SHARED_ROOM_TYPES];
  const ROOM_BUILDINGS = ["崇德楼", "明德楼", "尚技楼", "信息楼", "运动场馆"];
  function classroomList() { return DOMAIN.CLASSROOMS || []; }
  function smartRoomOptions(clsName, opts = {}) {
    if (DOMAIN.ROOMS && DOMAIN.ROOMS.optionsForClass) {
      return DOMAIN.ROOMS.optionsForClass(clsName, opts);
    }
    const rows = classroomList().filter(r => r.status === "可用");
    const options = rows.map(r => ({ value: r.name, label: `${r.name} · ${r.type} · ${r.capacity}座` }));
    return { options, defaultRoom: options[0] ? options[0].value : "崇德楼 204", homeroom: null, hrWarn: "", hiddenHomeroomCount: 0 };
  }
  function bindSmartRoomField(container, roomSel, getState) {
    if (!container || !roomSel) return { rebuild: () => {} };
    const fld = roomSel.closest(".fi") || roomSel.closest(".field") || roomSel.parentElement;
    if (!fld) return { rebuild: () => {} };
    const hintEl = fld.querySelector(".hint");
    const warnEl = document.createElement("div");
    warnEl.setAttribute("data-hr-warn", "1");
    warnEl.style.cssText = "display:none;margin-top:6px;padding:6px 10px;border-radius:6px;background:var(--warn-50,#fffbeb);border:1px solid var(--warn-200,#fde68a);color:#92400e;font-size:12px;line-height:1.5;";
    const toggleWrap = document.createElement("label");
    toggleWrap.className = "chk";
    toggleWrap.style.cssText = "margin-top:6px;display:inline-flex;align-items:center;gap:6px;font-size:12px;color:var(--fg-2);cursor:pointer;user-select:none;";
    toggleWrap.innerHTML = `<input type="checkbox" data-borrow-toggle> <span data-borrow-txt></span>`;
    fld.appendChild(warnEl);
    fld.appendChild(toggleWrap);
    const cb = toggleWrap.querySelector("[data-borrow-toggle]");
    const txt = toggleWrap.querySelector("[data-borrow-txt]");

    const rebuild = (keepCurrent = false) => {
      const st = getState();
      const inc = !!(cb && cb.checked);
      const res = smartRoomOptions(st.cls, { courseName: st.course, includeOtherHomerooms: inc, extraRoom: st.extraRoom || "" });
      const curVal = UI.getValues(roomSel)[0] || "";
      const nextVal = (keepCurrent && curVal && res.options.some(o => o.value === curVal)) ? curVal : res.defaultRoom;
      setSelectOptions(roomSel, res.options, nextVal);
      if (hintEl) {
        hintEl.textContent = inc
          ? `已展开本班课室 + 公用场地 + 他班空闲可借用课室（当前共 ${res.options.length} 间，可输入房号/班名搜索）`
          : `智能精选 ${res.options.length} 间（本班固定课室 + 可用公用教学场地，已自动隐藏 ${res.hiddenHomeroomCount} 间他班课室）`;
      }
      if (txt) {
        txt.textContent = inc
          ? "已显示其他班空闲可借用课室（取消勾选恢复精简列表）"
          : `借用其他班空闲课室（默认隐藏 ${res.hiddenHomeroomCount} 间他班课室，勾选后按需检索）`;
      }
      if (res.hrWarn) {
        warnEl.style.display = "block";
        warnEl.innerHTML = `${icon("alarm-warning-line")} ${esc(res.hrWarn)}`;
      } else {
        warnEl.style.display = "none";
      }
      return res;
    };
    cb.addEventListener("change", () => rebuild(true));
    rebuild(true);
    return { rebuild, cb };
  }
  function courseSelectOptions(dept) {
    const list = COURSES.slice().sort((a, b) => {
      const sa = (!dept || a.dept === dept) ? 0 : a.dept === "全校公共" ? 1 : 2;
      const sb = (!dept || b.dept === dept) ? 0 : b.dept === "全校公共" ? 1 : 2;
      return sa - sb;
    });
    return list.map(c => ({
      value: c.name,
      label: `${c.name} · ${c.dept === "全校公共" ? "公共课" : c.dept.replace("专业部", "")}（师：${(c.teachers || []).slice(0, 3).join("、")}）`
    }));
  }
  function teacherMetaOf(name) {
    return TEACHER_ROWS.find(t => t.name === name);
  }
  function courseBoundTeacherOptions(courseName, extraTeacher = "") {
    const bound = courseTeachers(courseName);
    const names = [...bound];
    if (extraTeacher && !names.includes(extraTeacher)) names.unshift(extraTeacher);
    return names.map(n => {
      const t = teacherMetaOf(n);
      const badge = bound.includes(n) ? "【本课授课】" : "【当前教师】";
      return { value: n, label: `${badge}${n}${t ? ` · ${t.dept} · ${t.title}` : ""}` };
    });
  }
  function subTeacherOptionsForCourse(courseName, excludeTeacher = "") {
    const bound = courseTeachers(courseName).filter(n => n !== excludeTeacher);
    const cObj = COURSES.find(x => x.name === courseName);
    const cDept = cObj ? cObj.dept : "";
    const out = [{ value: "", label: "无（非代课）" }];
    const added = new Set([excludeTeacher]);
    bound.forEach(n => {
      added.add(n);
      const t = teacherMetaOf(n);
      out.push({ value: n, label: `【同课程推荐】${n}${t ? ` · ${t.dept} · ${t.title}` : ""}` });
    });
    TEACHER_ROWS.filter(t => !added.has(t.name) && (cDept === "全校公共" || t.dept === cDept || t.teachDept === cDept)).forEach(t => {
      added.add(t.name);
      out.push({ value: t.name, label: `【同专业部】${t.name} · ${t.dept} · ${t.title}` });
    });
    TEACHER_ROWS.filter(t => !added.has(t.name)).forEach(t => {
      added.add(t.name);
      out.push({ value: t.name, label: `${t.name} · ${t.dept} · ${t.title}` });
    });
    return out;
  }
  function setSelectOptions(sel, opts, values) {
    if (!sel) return;
    sel.innerHTML = opts.map(op => {
      const v = typeof op === "object" ? op.value : op;
      const l = typeof op === "object" ? op.label : op;
      return `<option value="${esc(v)}">${esc(l)}</option>`;
    }).join("");
    const vals = Array.isArray(values) ? values : (values != null && values !== "" ? [values] : []);
    UI.setValues(sel, vals, true);
    if (UI.syncCombo) UI.syncCombo(sel);
  }

  // ---------- 课表 ----------
  const TT_CACHE = {}, TT_OVERRIDE = {};
  STORE.on("room:update", e => {
    if (e && e.cls) delete TT_CACHE[e.cls];
    else Object.keys(TT_CACHE).forEach(k => delete TT_CACHE[k]);
  });
  function timetable(cls) {
    if (TT_CACHE[cls]) return TT_CACHE[cls];
    const dept = clsDept(cls) || "智能制造专业部";
    const rng = makeRng(hash(cls));
    const hr = DOMAIN.ROOMS && DOMAIN.ROOMS.ofClass(cls);
    const hrName = (hr && hr.name) || "崇德楼 204";
    const sharedAvail = (DOMAIN.ROOMS ? DOMAIN.ROOMS.shared() : []).filter(r => r.status === "可用");
    const deptShared = sharedAvail.filter(r => r.openScope === dept);
    const sportsShared = sharedAvail.filter(r => r.type === "体育场馆");
    const hallShared = sharedAvail.filter(r => r.openScope === "全校共用" && r.type !== "体育场馆");
    const labShared = sharedAvail.filter(r => r.type === "专业机房");
    const teachers = {};
    const tOf = c => teachers[c] || (teachers[c] = (() => {
      const list = courseTeachers(c);
      if (c === "语文" && cls === PERSONS.student.cls) return "黄*婷";
      if (c === "数控车削编程与加工" && cls === PERSONS.student.cls) return PERSONS.headTeacher.name;
      return list.length ? list[hash(cls + c) % list.length] : tname(rng);
    })());
    const majors = MAJOR[dept];
    const grid = DAYS.map((d, di) => BLOCKS.map((b, bi) => {
      if (bi === 4) return { course: "晚自习", teacher: "值班教师", room: hrName, kind: "pub" };
      if (di === 3 && bi === 3) return { course: "班会", teacher: CLASSES.find(c => c.name === cls)?.headTeacher || "班主任", room: hrName, kind: "pub" };
      if (cls === PERSONS.student.cls) {
        if (di === 1 && bi === 0) return { course: "艺术", teacher: "黄*婷", room: hrName, kind: "pub" };
        if (di === 3 && bi === 0) return { course: "英语", teacher: "谢*雅", room: hrName, kind: "pub" };
        if (di === 4 && bi === 3) return null; // 预留空节用于演示「调至空节」
      }
      if (di === 4 && bi === 3) return rng.chance(.5) ? null : { course: "社团活动", teacher: "团委", room: hallShared[0] ? hallShared[0].name : hrName, kind: "pub" };
      const isMajor = bi >= 2 ? rng.chance(.75) : rng.chance(.35);
      const course = isMajor ? rng.pick(majors) : rng.pick(PUBLIC);
      const isLab = (isMajor && PRACTICE.test(course)) || course === "信息技术";
      let room = hrName;
      if (course === "体育与健康" && sportsShared.length) room = rng.pick(sportsShared).name;
      else if (course === "信息技术" && labShared.length) room = rng.pick(labShared).name;
      else if (isLab && deptShared.length) room = rng.pick(deptShared).name;
      else if (course === "思想政治" && hallShared.length && rng.chance(.3)) room = rng.pick(hallShared).name;
      return { course, teacher: tOf(course), room, kind: isLab ? "lab" : isMajor ? "" : "pub" };
    }));
    return (TT_CACHE[cls] = grid);
  }
  const cellOf = (cls, week, d, b) => TT_OVERRIDE[`${cls}|${week}|${d}|${b}`] || timetable(cls)[d][b];
  DOMAIN.getTimetableCell = (cls, week, d, b) => cellOf(cls, week || SCHOOL.week, d, b);
  const IMPORTS = (() => { const rng = makeRng(611); const out = []; for (let i = 0; i < 14; i++) out.push({ id: "DR" + (2026120 - i), time: fmtDate(daysAgo(i * 7 + rng.int(0, 3), 9, rng.int(0, 59)), true), source: i % 4 === 3 ? "Excel 模板" : "正方教务系统", term: i < 12 ? SCHOOL.term : "2025–2026 学年第二学期", classes: i % 4 === 3 ? rng.int(3, 12) : SCHOOL.classes, lessons: i % 4 === 3 ? rng.int(60, 200) : rng.int(3260, 3340), conflict: rng.weighted([[0, 6], [1, 2], [3, 1]]), by: JW, status: "成功" }); return out; })();

  // ---------- 调停课共享数据引擎（对调 / 调至空节 / 同科代授 / 跨科替课 / 停课，PC ↔ 小程序双向联动） ----------
  const ADJ_TYPES = ["对调", "调至空节", "代课", "停课"];
  const ADJ_TYPE_TONE = { "对调": "brand", "调至空节": "accent", "调课": "accent", "代课": "ok", "停课": "danger" };
  const ADJ_ST = {
    dept_pending: ["待专业部审核", "warn"],
    edu_pending: ["待教务科审核", "accent"],
    approved: ["已通过", "ok"],
    rejected: ["已驳回", "danger"],
    cancelled: ["已撤回", ""]
  };
  function adjustTypeLabel(a) {
    if (a.type === "代课") return a.subMode === "cross" ? "代课·跨科替课" : "代课·同科代授";
    return a.type;
  }
  function adjustList() { return DOMAIN.ADJUSTS || []; }
  function courseKind(cn) { return PUBLIC.includes(cn) ? "pub" : PRACTICE.test(cn) ? "lab" : ""; }
  function applyAdjustToTimetable(a) {
    if (!a || a.status !== "approved" || !a.cls || a.day == null || a.block == null) return;
    const baseGrid = timetable(a.cls);
    const orig = baseGrid[a.day] && baseGrid[a.day][a.block];
    const fallbackRoom = (DOMAIN.ROOMS && DOMAIN.ROOMS.ofClass(a.cls)?.name) || "崇德楼 305 智慧录播室";
    const tWk = a.toWeek || a.week;
    const tDay = a.toDay != null ? a.toDay : a.day;
    const tBlk = a.toBlock != null ? a.toBlock : a.block;
    if (a.type === "停课") {
      TT_OVERRIDE[`${a.cls}|${a.week}|${a.day}|${a.block}`] = { course: `${a.course}（停课）`, teacher: a.teacher, room: a.makeupPlan ? "待补课" : "—", kind: "pub", type: "停课" };
    } else if (a.type === "代课") {
      // 代课/跨科替课：只替换当前这 1 个节次，绝不改动替课教师原有的其他节次（如周二 1-2 艺术课照常上）
      if (a.subMode === "cross" && a.subCourse && a.subCourse !== a.course) {
        TT_OVERRIDE[`${a.cls}|${a.week}|${a.day}|${a.block}`] = {
          course: `${a.subCourse}（替${a.course}）`,
          teacher: `${a.subTeacher || a.teacher}（替）`,
          room: a.toRoom || (orig && orig.room) || fallbackRoom,
          kind: courseKind(a.subCourse), type: "替课"
        };
      } else {
        TT_OVERRIDE[`${a.cls}|${a.week}|${a.day}|${a.block}`] = {
          course: a.course,
          teacher: `${a.subTeacher || a.teacher}（代）`,
          room: a.toRoom || (orig && orig.room) || fallbackRoom,
          kind: (orig && orig.kind) || courseKind(a.course), type: "代课"
        };
      }
    } else if (a.type === "对调") {
      // 常规两节互换对调：原节次与目标节次双方课程与教师双向互换
      const tgtOrig = (a.swapCourse ? { course: a.swapCourse, teacher: a.swapTeacher || "对方教师", room: a.swapRoom || fallbackRoom } : (baseGrid[tDay] && baseGrid[tDay][tBlk]));
      if (tgtOrig) {
        TT_OVERRIDE[`${a.cls}|${a.week}|${a.day}|${a.block}`] = {
          course: tgtOrig.course, teacher: tgtOrig.teacher,
          room: a.swapRoom || tgtOrig.room || fallbackRoom,
          kind: courseKind(tgtOrig.course), type: "对调"
        };
      } else {
        TT_OVERRIDE[`${a.cls}|${a.week}|${a.day}|${a.block}`] = { course: `${a.course}（已调出）`, teacher: a.teacher, room: "已调出", kind: "pub", type: "对调" };
      }
      if (tDay != null && tBlk != null) {
        TT_OVERRIDE[`${a.cls}|${tWk}|${tDay}|${tBlk}`] = {
          course: a.course, teacher: a.teacher,
          room: a.toRoom || (orig && orig.room) || fallbackRoom,
          kind: courseKind(a.course), type: "对调"
        };
      }
    } else {
      // 调至空节（单向移课）
      TT_OVERRIDE[`${a.cls}|${a.week}|${a.day}|${a.block}`] = { course: `${a.course}（已调出）`, teacher: a.teacher, room: "已移至空节", kind: "pub", type: "调出" };
      if (tDay != null && tBlk != null) {
        TT_OVERRIDE[`${a.cls}|${tWk}|${tDay}|${tBlk}`] = {
          course: a.course, teacher: a.teacher,
          room: a.toRoom || (orig && orig.room) || fallbackRoom,
          kind: courseKind(a.course), type: "调入"
        };
      }
    }
  }
  adjustList().filter(a => a.status === "approved").forEach(applyAdjustToTimetable);

  function checkAdjustConflict(a) {
    const notes = [];
    const tWk = a.toWeek || a.week;
    const tDay = a.toDay != null ? a.toDay : a.day;
    const tBlk = a.toBlock != null ? a.toBlock : a.block;
    const isSameSlot = tWk === a.week && tDay === a.day && tBlk === a.block;

    if (a.type === "对调" && a.cls) {
      if (isSameSlot) notes.push("对调的原节次与目标节次相同，请选择不同的对调节次");
      const target = timetable(a.cls)[tDay] && timetable(a.cls)[tDay][tBlk];
      const swCourse = a.swapCourse || (target && target.course);
      const swTeacher = a.swapTeacher || (target && target.teacher);
      if (!swCourse) {
        notes.push(`目标节次（第 ${tWk} 周 ${DAYS[tDay]} ${BLOCKS[tBlk][0]}）当前为空节，无需对调，建议改为「调至空节」`);
      } else {
        if (!a.peerConfirmed) notes.push(`对调涉及对方课程「${swCourse}（${swTeacher}）」，终审前须确认对方教师已知情同意两边互换`);
        // 核验本方教师在目标节次是否在其他班有课
        const myBusy = CLASSES.slice(0, 24).find(c => c.name !== a.cls && cellOf(c.name, tWk, tDay, tBlk)?.teacher === a.teacher);
        if (myBusy) notes.push(`本方教师「${a.teacher}」在目标节次（${DAYS[tDay]} ${BLOCKS[tBlk][0]}）已排有 ${myBusy.name} 的课，存在教师冲突`);
        // 核验对方教师在原节次是否在其他班有课
        if (swTeacher && swTeacher !== a.teacher) {
          const peerBusy = CLASSES.slice(0, 24).find(c => c.name !== a.cls && cellOf(c.name, a.week, a.day, a.block)?.teacher === swTeacher);
          if (peerBusy) notes.push(`对方教师「${swTeacher}」在原节次（${DAYS[a.day]} ${BLOCKS[a.block][0]}）已排有 ${peerBusy.name} 的课，存在双向时间冲突`);
        }
      }
    }
    if ((a.type === "调至空节" || a.type === "调课") && a.cls && tDay != null && tBlk != null) {
      if (isSameSlot) notes.push("调课原节次与目标节次相同，请重新选择目标节次");
      const target = timetable(a.cls)[tDay] && timetable(a.cls)[tDay][tBlk];
      if (target && !isSameSlot) {
        notes.push(`目标节次（第 ${tWk} 周 ${DAYS[tDay]} ${BLOCKS[tBlk][0]}）原排有「${target.course}（${target.teacher}）」，不可直接覆盖！常规调课应改为「对调」两边互换，或另选空节`);
      }
    }
    if (a.type === "代课" && a.subTeacher) {
      const busyAdj = adjustList().find(x => x.id !== a.id && x.status === "approved" && x.week === a.week && x.day === a.day && x.block === a.block && (x.teacher === a.subTeacher || x.subTeacher === a.subTeacher));
      if (busyAdj) notes.push(`代/替课教师「${a.subTeacher}」同节次存在其他调代课记录（${busyAdj.cls}）`);
      const busyCls = CLASSES.slice(0, 24).find(c => c.name !== a.cls && cellOf(c.name, a.week, a.day, a.block)?.teacher === a.subTeacher);
      if (busyCls) notes.push(`代/替课教师「${a.subTeacher}」在第 ${a.week} 周 ${DAYS[a.day]} ${BLOCKS[a.block][0]} 原排有 ${busyCls.name} 的课，请注意核实`);
    }
    if (a.type === "停课" && !a.makeupPlan) {
      notes.push("停课申请尚未填写补课计划，建议提醒教师补充补课时间或改为同科代授 / 跨科替课");
    }
    if (a.toRoom && a.type !== "停课") {
      const rm = classroomList().find(r => r.name === a.toRoom);
      const checkDay = a.type === "代课" ? a.day : tDay;
      const checkBlk = a.type === "代课" ? a.block : tBlk;
      const checkWk = a.type === "代课" ? a.week : tWk;
      if (rm && rm.status !== "可用") {
        notes.push(`目标上课地点「${rm.name}」当前状态为【${rm.status}】${rm.note ? `（${rm.note}）` : ""}，请更换其他可用地点`);
      } else if (rm && rm.usageMode === "shared" && checkDay != null && checkBlk != null) {
        const occCls = [];
        CLASSES.slice(0, 24).forEach(c => {
          if (c.name === a.cls) return;
          const cell = cellOf(c.name, checkWk, checkDay, checkBlk);
          if (cell && cell.room === rm.name) occCls.push(c.name);
        });
        adjustList().forEach(x => {
          if (x.id !== a.id && x.status === "approved" && x.type !== "停课" && x.toRoom === rm.name && (x.toWeek || x.week) === checkWk && (x.toDay != null ? x.toDay : x.day) === checkDay && (x.toBlock != null ? x.toBlock : x.block) === checkBlk && !occCls.includes(x.cls)) {
            occCls.push(x.cls);
          }
        });
        const cap = rm.maxParallel || 1;
        if (occCls.length >= cap) {
          notes.push(`公用场地「${rm.name}」同节次已有 ${occCls.length} 个班占用（${occCls.slice(0, 2).join("、")}），已达最大并行班数上限（${cap} 班）`);
        }
      } else if (rm && rm.usageMode === "homeroom" && rm.boundClass && rm.boundClass !== a.cls) {
        if (!rm.allowBorrow) {
          notes.push(`「${rm.name}」为「${rm.boundClass}」固定课室且已设为禁止借用，请改选本班课室或可用公用场地`);
        } else if (checkDay != null && checkBlk != null) {
          const ownerCell = cellOf(rm.boundClass, checkWk, checkDay, checkBlk);
          if (ownerCell && ownerCell.room === rm.name) {
            notes.push(`借用他班课室冲突：「${rm.name}」目标节次正由原归属班级「${rm.boundClass}」使用（${ownerCell.course}）`);
          }
        }
      }
    }
    return notes;
  }

  function approveAdjust(a, note, onDone) {
    const actor = (PC.persona && PC.persona().user) || ME;
    const roleLabel = (PC.persona && PC.persona().role) || "教务科";
    const isFinal = PC.perm.canFinalApproveAdjust();
    a.logs = a.logs || [];
    if (a.status === "dept_pending" && !isFinal) {
      a.status = "edu_pending";
      a.deptReviewer = `${actor}（${roleLabel}）`;
      a.deptAt = nowStr();
      a.logs.push({ time: a.deptAt, text: `${actor} 初审通过${note ? "：" + note : "，转教务科终审"}`, tone: "ok" });
      STORE.log(actor, "调停课专业部初审通过", `${a.id} ${a.cls} ${a.course}`);
      STORE.emit("course:adjust", { adjust: a, action: "dept_approved", actor });
      toast(`已初审通过 ${a.id}，已转教务科终审`, "ok");
    } else {
      if (!a.deptReviewer) { a.deptReviewer = `${actor}（直审）`; a.deptAt = nowStr(); }
      a.status = "approved";
      a.eduReviewer = `${actor}（${roleLabel}）`;
      a.eduAt = nowStr();
      a.rejectReason = "";
      a.logs.push({ time: a.eduAt, text: `${actor} 终审通过${note ? "：" + note : ""}，课表已自动更新并推送师生通知`, tone: "ok" });
      applyAdjustToTimetable(a);
      STORE.log(actor, "调停课终审通过", `${a.id} ${a.cls} ${a.course}（${a.type}）`);
      STORE.emit("course:adjust", { adjust: a, action: "approved", actor });
      STORE.emit("timetable:update", { cls: a.cls, week: a.week, adjustId: a.id });
      toast(`已批准 ${a.id}（${a.type}），课表已自动更新并同步通知师生`, "ok");
    }
    onDone && onDone();
  }

  function rejectAdjust(a, reason, onDone) {
    const actor = (PC.persona && PC.persona().user) || ME;
    const roleLabel = (PC.persona && PC.persona().role) || "教务科";
    a.status = "rejected";
    a.rejectReason = reason;
    a.eduReviewer = `${actor}（${roleLabel}）`;
    a.eduAt = nowStr();
    a.logs = a.logs || [];
    a.logs.push({ time: a.eduAt, text: `${actor} 驳回申请：${reason}`, tone: "danger" });
    STORE.log(actor, "驳回调停课申请", `${a.id} ${a.cls} ${a.course}：${reason}`);
    STORE.emit("course:adjust", { adjust: a, action: "rejected", actor, reason });
    toast(`已驳回调停课申请 ${a.id}，已通知申请人`, "warn");
    onDone && onDone();
  }

  function openAdjustDrawer(a, onDone) {
    const canApp = PC.perm.canApproveAdjust(a);
    const isFinal = PC.perm.canFinalApproveAdjust();
    const curUser = (PC.persona && PC.persona().user) || ME;
    const canWithdraw = (a.status === "dept_pending" || a.status === "edu_pending") && (a.applicant === curUser || PC.perm.isTeacher() || PC.perm.isHeadTeacher());
    const flow = [
      { label: "提交申请", meta: `${esc(a.applicant || a.teacher)} · ${(a.time || "").slice(5)}`, state: "done" },
      { label: "专业部初审", meta: a.deptReviewer ? esc(a.deptReviewer.split("（")[0]) : (a.status === "dept_pending" ? "审核中" : ""), state: a.status === "dept_pending" ? "cur" : a.status === "cancelled" ? "" : "done" },
      { label: "教务科终审", meta: a.eduReviewer ? esc(a.eduReviewer.split("（")[0]) : (a.status === "edu_pending" ? "待终审" : ""), state: a.status === "edu_pending" ? "cur" : a.status === "approved" ? "done" : a.status === "rejected" ? "cur" : "" },
      { label: "课表同步与通知", meta: a.status === "approved" ? "已更新课表" : a.status === "rejected" ? "已驳回" : "", state: a.status === "approved" ? "done" : "" }
    ];
    const conflicts = checkAdjustConflict(a);
    const conflictBox = conflicts.length
      ? `<div class="mt12" style="padding:10px 12px;border-radius:6px;background:var(--warn-50,#fffbeb);border:1px solid var(--warn-200,#fde68a);font-size:12.5px;color:#92400e;line-height:1.6;"><b>${icon("alarm-warning-line")} 排课核验提示：</b><ul style="margin:4px 0 0 18px;padding:0;">${conflicts.map(c => `<li>${esc(c)}</li>`).join("")}</ul></div>`
      : `<div class="mt12" style="padding:9px 12px;border-radius:6px;background:var(--ok-50,#ecfdf5);border:1px solid var(--ok-200,#a7f3d0);font-size:12.5px;color:#065f46;display:flex;align-items:center;gap:6px;">${icon("checkbox-circle-line")}<span><b>冲突检测通过：</b>目标节次与授课教师时间无冲突，审核通过后将自动更新师生课表。</span></div>`;
    const auditFields = [{ key: "note", label: "审核意见（驳回时必填原因）", type: "textarea", full: true, placeholder: "例：同意调课，已核对教室空闲 / 停课需补充补课安排" }];
    const stInfo = ADJ_ST[a.status] || [a.status, ""];
    const footer = [{ text: "关闭" }];
    if (canWithdraw && !canApp) {
      footer.push({ text: "撤回申请", type: "danger", onClick: d => {
        a.status = "cancelled";
        a.logs = a.logs || [];
        a.logs.push({ time: nowStr(), text: `${curUser} 主动撤回调停课申请` });
        STORE.log(curUser, "撤回调停课申请", a.id);
        STORE.emit("course:adjust", { adjust: a, action: "cancelled", actor: curUser });
        toast(`已撤回申请 ${a.id}`, "info");
        d.close(); onDone && onDone();
      } });
    }
    if (canApp) {
      footer.push({ text: "驳回申请", type: "danger", onClick: d => {
        const noteEl = d.el.querySelector("textarea[name='note']");
        const reason = (noteEl && noteEl.value.trim()) || "";
        if (!reason) { toast("请先在上方审核意见中填写驳回理由", "warn"); noteEl && noteEl.focus(); return false; }
        rejectAdjust(a, reason, () => { d.close(); onDone && onDone(); });
      } });
      footer.push({ text: (a.status === "dept_pending" && !isFinal) ? "专业部初审通过" : "终审通过并更新课表", type: "primary", onClick: d => {
        const noteEl = d.el.querySelector("textarea[name='note']");
        const note = (noteEl && noteEl.value.trim()) || "";
        approveAdjust(a, note, () => { d.close(); onDone && onDone(); });
      } });
    }
    const d = drawer({
      title: `调停课详情 · ${a.id}`, width: 760,
      body: `
        <div class="row wrap" style="gap:8px;margin-bottom:14px;">
          ${tag(adjustTypeLabel(a), ADJ_TYPE_TONE[a.type] || "accent")}
          ${tag(stInfo[0], stInfo[1])}
          ${tag(a.source || "PC 课表", a.source === "微信小程序" ? "ok" : "")}
          <b style="font-size:15px;">${esc(a.cls)} · ${esc(a.course)}</b>
        </div>
        ${steps(flow)}
        ${conflictBox}
        <div class="mt12">${desc([
          ["申请单号", `<span class="num">${esc(a.id)}</span>`],
          ["调整方式", tag(adjustTypeLabel(a), ADJ_TYPE_TONE[a.type] || "accent")],
          ["所属专业部", esc(a.dept || clsDept(a.cls))],
          ["涉及班级", `${esc(a.cls)} <button class="btn text" data-go-tt="${esc(a.cls)}">查看班级课表</button>`],
          ["原授课教师", esc(a.teacher)],
          ["原上课节次", esc(a.from || `第 ${a.week} 周 ${DAYS[a.day]} ${BLOCKS[a.block][0]}`)],
          ["调整后安排", esc(a.to || "—"), true],
          ...(a.type === "对调" ? [
            ["对调对象课程", esc(a.swapCourse ? `${a.swapCourse}（${a.swapTeacher || "对方教师"}）` : "—")],
            ["对方教师确认", a.peerConfirmed ? tag("已确认同意互换", "ok") : tag("待对方确认", "warn")]
          ] : []),
          ...(a.type === "代课" ? [
            ["代 / 替课方式", a.subMode === "cross" ? tag("跨科替课（仅改本节，不动其他节次）", "brand") : tag("同科代授", "ok")],
            ["实际代/替上课程", esc(a.subCourse || a.course)],
            ["代 / 替课教师", esc(a.subTeacher || "—")],
            ["上课地点", esc(a.toRoom || "—")]
          ] : a.type !== "停课" ? [["目标上课地点", esc(a.toRoom || "—")]] : []),
          ...(a.type === "停课" ? [["补课计划", esc(a.makeupPlan || "—")]] : []),
          ["申请来源", esc(a.source || "PC 课表")],
          ["提交时间", `<span class="num">${esc(a.time || "")}</span>`],
          ["调整原因", esc(a.reason), true],
          ...(a.rejectReason ? [["驳回理由", `<span style="color:var(--danger);font-weight:500;">${esc(a.rejectReason)}</span>`, true]] : [])
        ])}</div>
        ${canApp ? `<div class="card mt12"><div class="card-hd"><h3>审核意见</h3></div><div class="card-bd">${form(auditFields)}</div></div>` : ""}
        <div class="card mt12"><div class="card-hd"><h3>审批流转日志</h3></div><div class="card-bd">${timeline(a.logs || [{ time: a.time, text: `${esc(a.applicant || a.teacher)} 提交申请` }])}</div></div>`,
      footer
    });
    UI.on(d.el, "click", "[data-go-tt]", (e, b) => { d.close(); PC.go("edu/timetable", { cls: b.dataset.goTt }); });
  }

  function openAdjustModal(preset = {}, onDone) {
    const allowCls = PC.perm.allowedClasses().map(c => c.name);
    const initCls = (preset.cls && allowCls.includes(preset.cls)) ? preset.cls : (allowCls[0] || CLASSES[0].name);
    const curDept = clsDept(initCls);
    const cOpts = courseSelectOptions(curDept);
    const initDayIdx = preset.day != null ? preset.day : 1; // 默认周二（演示艺术 ⇄ 英语对调）
    const initBlkIdx = preset.block != null ? preset.block : 0; // 第 1-2 节
    const initWk = preset.week || SCHOOL.week;
    const origCell = cellOf(initCls, initWk, initDayIdx, initBlkIdx);
    const initCourse = (preset.course && COURSES.some(c => c.name === preset.course))
      ? preset.course
      : (origCell && COURSES.some(c => c.name === origCell.course) ? origCell.course : (cOpts[0] ? cOpts[0].value : "艺术"));
    if (preset.course && !cOpts.some(o => o.value === preset.course)) cOpts.unshift({ value: preset.course, label: preset.course });
    const boundTeachers = courseTeachers(initCourse);
    const initTeacher = (preset.teacher && boundTeachers.includes(preset.teacher))
      ? preset.teacher
      : (origCell && origCell.course === initCourse && origCell.teacher ? origCell.teacher.replace(/（.*?）/g, "") : (boundTeachers[0] || preset.teacher || PERSONS.headTeacher.name));
    const initTeacherOpts = courseBoundTeacherOptions(initCourse, initTeacher);
    const initSubCourse = COURSES.some(c => c.name === "艺术") ? "艺术" : (cOpts[0] ? cOpts[0].value : "语文");
    const initSubOpts = subTeacherOptionsForCourse(initCourse, initTeacher);
    const initSmartRoom = smartRoomOptions(initCls, { courseName: initCourse, includeOtherHomerooms: false, extraRoom: preset.room || "" });
    const roomOpts = initSmartRoom.options;
    const initRoom = (preset.room && roomOpts.some(o => o.value === preset.room)) ? preset.room : initSmartRoom.defaultRoom;
    const isFinal = PC.perm.canFinalApproveAdjust();
    const actor = (PC.persona && PC.persona().user) || ME;
    const weekOpts = [...Array(20)].map((_, i) => ({ value: String(i + 1), label: `第 ${i + 1} 周` }));
    const initType = ADJ_TYPES.includes(preset.type) ? preset.type : "对调";
    const initToDay = preset.toDay != null ? DAYS[preset.toDay] : (initDayIdx === 1 ? "周四" : DAYS[(initDayIdx + 2) % 5]);
    const initToBlk = preset.toBlock != null ? BLOCKS[preset.toBlock][0] : BLOCKS[initBlkIdx][0];

    const f = [
      { key: "type", label: "调整方式（对调=两节互换 · 代课含跨科替课且不动他节）", type: "radio", full: true, required: true, options: ADJ_TYPES, value: initType },
      { key: "cls", label: "涉及班级", type: "select", required: true, options: allowCls, value: initCls },
      { key: "week", label: "周次", type: "select", required: true, options: weekOpts, value: String(initWk) },
      { key: "day", label: "原星期", type: "select", required: true, options: DAYS, value: DAYS[initDayIdx] },
      { key: "block", label: "原节次（切换自动读取本节排课）", type: "select", required: true, options: BLOCKS.map(b => b[0]), value: BLOCKS[initBlkIdx][0] },
      { key: "course", label: "原课程（支持搜索 · 自动筛选授课教师）", type: "select", required: true, options: cOpts, value: initCourse },
      { key: "teacher", label: "原授课教师（按课程自动联动）", type: "select", required: true, options: initTeacherOpts, value: initTeacher, hint: `已关联「${initCourse}」的 ${boundTeachers.length} 位授课教师` },
      { key: "toDay", label: "目标星期（对调 / 调至空节）", type: "select", options: DAYS, value: initToDay },
      { key: "toBlock", label: "目标节次（自动读取该节原排课）", type: "select", options: BLOCKS.map(b => b[0]), value: initToBlk },
      { key: "subMode", label: "代课方式（不改动替课教师其他节次）", type: "radio", full: true, options: ["同科代授", "跨科替课"], value: "同科代授" },
      { key: "subCourse", label: "替上课程（跨科替课必填，如英语课换上艺术课）", type: "select", options: cOpts, value: initSubCourse },
      { key: "subTeacher", label: "代 / 替课教师（按所选课程自动推荐）", type: "select", options: initSubOpts, value: "" },
      { key: "toRoom", label: "上课地点（智能置顶本班课室 + 公用场地）", type: "select", options: roomOpts, value: initRoom, hint: `智能精选 ${roomOpts.length} 间（本班课室 + 可用公用场地，已隐藏 ${initSmartRoom.hiddenHomeroomCount} 间他班课室）` },
      { key: "makeupPlan", label: "补课计划（停课建议填写）", type: "input", placeholder: "例：第 15 周周三 7-8 节在崇德楼 204 补课" },
      ...(isFinal ? [{ key: "mode", label: "登记方式", type: "radio", options: ["教务直接生效", "提交审批流转"], value: "教务直接生效" }] : []),
      { key: "reason", label: "调停课 / 替课原因", type: "textarea", full: true, required: true, placeholder: "请填写外出教研、竞赛指导、协商对调或跨科替课的具体说明" }
    ];
    const mRef = modal({
      title: isFinal ? "教务调停课登记 / 发起申请" : "发起调停课 / 代替课申请",
      width: 800,
      body: `<div data-adj-preview style="margin-bottom:12px;"></div>${form(f)}`,
      footer: [{ text: "取消" }, { text: isFinal ? "提交保存" : "提交审核", type: "primary", onClick: m => {
        const v = readForm(m.body, f); if (!v) return false;
        const ce = PC.perm.allowClass(v.cls); if (ce) { toast(ce, "danger"); return false; }
        const di = DAYS.indexOf(v.day);
        const bi = BLOCKS.findIndex(b => b[0] === v.block);
        const toDi = DAYS.indexOf(v.toDay);
        const toBi = BLOCKS.findIndex(b => b[0] === v.toBlock);
        const wk = +v.week || SCHOOL.week;
        const isSameSlot = di === toDi && bi === toBi;
        const tgtCell = cellOf(v.cls, wk, toDi, toBi);

        if (v.type === "对调") {
          if (isSameSlot) { toast("对调的原节次与目标节次不能相同", "warn"); return false; }
          if (!tgtCell) { toast("目标节次当前为空节，请切换为「调至空节」或选择已有课程的对调节次", "warn"); return false; }
        }
        if (v.type === "调至空节") {
          if (isSameSlot) { toast("目标节次不能与原节次相同", "warn"); return false; }
          if (tgtCell) { toast(`目标节次原排有「${tgtCell.course}（${tgtCell.teacher}）」，常规两节课应改为「对调」互换`, "warn"); return false; }
        }
        const isCrossSub = v.type === "代课" && v.subMode === "跨科替课";
        if (v.type === "代课" && !v.subTeacher) { toast("请选择代 / 替课教师", "warn"); return false; }
        if (isCrossSub && !v.subCourse) { toast("跨科替课请选择替上的课程", "warn"); return false; }
        const rmCheck = classroomList().find(r => r.name === v.toRoom);
        if (v.type !== "停课" && rmCheck && rmCheck.status !== "可用") {
          toast(`上课地点「${rmCheck.name}」当前${rmCheck.status}，请重新选择可用场地`, "warn");
          return false;
        }

        const directOk = isFinal && v.mode === "教务直接生效";
        const isDeptHead = PC.persona && PC.persona().key && PC.persona().key.startsWith("dept_");
        const status = directOk ? "approved" : isDeptHead ? "edu_pending" : "dept_pending";
        const swapCourse = v.type === "对调" && tgtCell ? tgtCell.course.replace(/（.*?）/g, "") : "";
        const swapTeacher = v.type === "对调" && tgtCell ? tgtCell.teacher.replace(/（.*?）/g, "") : "";
        const swapRoom = v.type === "对调" && tgtCell ? tgtCell.room : "";
        const realSubCourse = v.type === "代课" ? (isCrossSub ? v.subCourse : v.course) : "";
        const toTxt = v.type === "停课"
          ? `停课${v.makeupPlan ? `（${v.makeupPlan}）` : ""}`
          : v.type === "对调"
            ? `双向对调 ⇄ 第 ${wk} 周 ${v.toDay} ${v.toBlock} · ${swapCourse}（${swapTeacher}）`
            : v.type === "代课"
              ? (isCrossSub
                ? `跨科替课：由 ${v.subTeacher} 替上「${realSubCourse}」 · ${v.toRoom}（不动其他节次）`
                : `同科代授：由 ${v.subTeacher} 代授「${v.course}」 · ${v.toRoom}`)
              : `移至空节 → 第 ${wk} 周 ${v.toDay} ${v.toBlock} · ${v.toRoom}`;
        const tNow = nowStr();
        const rec = {
          id: STORE.seq("TK2026"),
          type: v.type, subMode: v.type === "代课" ? (isCrossSub ? "cross" : "same") : "",
          cls: v.cls, dept: clsDept(v.cls),
          course: v.course, teacher: v.teacher, applicant: actor,
          week: wk, day: di, block: bi,
          from: `第 ${wk} 周 ${v.day} ${v.block} · ${v.course}（${v.teacher}）`,
          toWeek: wk, toDay: v.type === "代课" ? di : toDi, toBlock: v.type === "代课" ? bi : toBi,
          toRoom: v.type === "停课" ? "" : (v.toRoom || ""),
          swapCourse, swapTeacher, swapRoom, peerConfirmed: v.type === "对调" || v.type === "代课",
          subTeacher: v.type === "代课" ? (v.subTeacher || "") : "",
          subCourse: realSubCourse,
          to: toTxt, reason: v.reason, makeupPlan: v.type === "停课" ? (v.makeupPlan || "") : "",
          source: preset.source || (directOk ? "教务登记" : "PC 申请"),
          status,
          deptReviewer: directOk ? `${actor}（教务直登）` : isDeptHead ? `${actor}（专业部）` : "",
          deptAt: (directOk || isDeptHead) ? tNow : "",
          eduReviewer: directOk ? `${actor}（教务科）` : "",
          eduAt: directOk ? tNow : "",
          rejectReason: "", time: tNow,
          logs: directOk
            ? [{ time: tNow, text: `${actor} 教务登记【${adjustTypeLabel({ type: v.type, subMode: isCrossSub ? "cross" : "same" })}】并直接生效：${toTxt}`, tone: "ok" }]
            : isDeptHead
              ? [{ time: tNow, text: `${actor} 发起【${v.type}】申请（专业部已确认），转教务科终审` }]
              : [{ time: tNow, text: `${actor} 提交【${v.type}】申请（${v.cls} · ${v.course}），待专业部审核` }]
        };
        adjustList().unshift(rec);
        if (directOk) applyAdjustToTimetable(rec);
        STORE.log(actor, directOk ? `登记${v.type}` : `申请${v.type}`, `${rec.id} ${rec.cls} ${rec.course}`);
        STORE.emit("course:adjust", { adjust: rec, action: directOk ? "approved" : "submit", actor });
        if (directOk) STORE.emit("timetable:update", { cls: rec.cls, week: rec.week, adjustId: rec.id });
        toast(directOk ? `已登记「${adjustTypeLabel(rec)}」并同步更新课表` : `已提交「${adjustTypeLabel(rec)}」申请（${rec.id}），已推送审核`, "ok");
        onDone && onDone(rec);
      } }]
    });

    const body = mRef.body;
    const prevBox = body.querySelector("[data-adj-preview]");
    const clsSel = body.querySelector("select[name='cls']");
    const wkSel = body.querySelector("select[name='week']");
    const daySel = body.querySelector("select[name='day']");
    const blkSel = body.querySelector("select[name='block']");
    const cSel = body.querySelector("select[name='course']");
    const tSel = body.querySelector("select[name='teacher']");
    const toDaySel = body.querySelector("select[name='toDay']");
    const toBlkSel = body.querySelector("select[name='toBlock']");
    const subCourseSel = body.querySelector("select[name='subCourse']");
    const subSel = body.querySelector("select[name='subTeacher']");
    const roomSel = body.querySelector("select[name='toRoom']");
    const tHint = tSel && (tSel.closest(".fi") || tSel.parentElement) && (tSel.closest(".fi") || tSel.parentElement).querySelector(".hint");

    const curType = () => (body.querySelector("input[name='type']:checked") || {}).value || "对调";
    const curSubMode = () => (body.querySelector("input[name='subMode']:checked") || {}).value || "同科代授";
    const fiOf = key => body.querySelector(`.fi[data-k="${key}"]`);
    const setShow = (key, visible) => { const el = fiOf(key); if (el) el.style.display = visible ? "" : "none"; };

    const smartRoom = bindSmartRoomField(body, roomSel, () => ({
      cls: (clsSel && clsSel.value) || initCls,
      course: (curType() === "代课" && curSubMode() === "跨科替课" && subCourseSel) ? subCourseSel.value : ((cSel && cSel.value) || initCourse),
      extraRoom: preset.room || ""
    }));

    const syncSubTeachers = () => {
      if (!subSel) return;
      const isCross = curType() === "代课" && curSubMode() === "跨科替课";
      const targetCourse = isCross && subCourseSel ? subCourseSel.value : (cSel ? cSel.value : initCourse);
      const excludeT = isCross ? "" : (tSel ? tSel.value : "");
      const opts = isCross
        ? [{ value: "", label: "请选择替课教师" }, ...courseBoundTeacherOptions(targetCourse)]
        : subTeacherOptionsForCourse(targetCourse, excludeT);
      const defaultPick = isCross ? (courseTeachers(targetCourse)[0] || "") : "";
      setSelectOptions(subSel, opts, defaultPick);
    };

    const syncOrigFromTimetable = () => {
      if (!clsSel || !daySel || !blkSel || !cSel || !tSel) return;
      const di = DAYS.indexOf(daySel.value);
      const bi = BLOCKS.findIndex(b => b[0] === blkSel.value);
      const wk = +(wkSel && wkSel.value) || SCHOOL.week;
      const cell = cellOf(clsSel.value, wk, di, bi);
      if (cell && cell.course) {
        const cleanC = cell.course.replace(/（.*?）/g, "");
        const cleanT = (cell.teacher || "").replace(/（.*?）/g, "");
        if (COURSES.some(c => c.name === cleanC)) {
          setSelectOptions(cSel, courseSelectOptions(clsDept(clsSel.value)), cleanC);
          const linked = courseTeachers(cleanC);
          const pickT = linked.includes(cleanT) ? cleanT : (linked[0] || cleanT);
          setSelectOptions(tSel, courseBoundTeacherOptions(cleanC, pickT), pickT);
          if (tHint) tHint.textContent = `已自动读取本节排课「${cleanC}」并筛选 ${linked.length} 位授课教师`;
        }
      }
    };

    const updateModeAndPreview = () => {
      const tp = curType();
      const sm = curSubMode();
      const isSub = tp === "代课";
      const isCross = isSub && sm === "跨科替课";
      const isSwapOrEmpty = tp === "对调" || tp === "调至空节";
      setShow("toDay", isSwapOrEmpty);
      setShow("toBlock", isSwapOrEmpty);
      setShow("subMode", isSub);
      setShow("subCourse", isCross);
      setShow("subTeacher", isSub);
      setShow("toRoom", tp !== "停课");
      setShow("makeupPlan", tp === "停课");

      const clsName = (clsSel && clsSel.value) || initCls;
      const wk = +(wkSel && wkSel.value) || SCHOOL.week;
      const di = DAYS.indexOf(daySel.value), bi = BLOCKS.findIndex(b => b[0] === blkSel.value);
      const toDi = DAYS.indexOf(toDaySel.value), toBi = BLOCKS.findIndex(b => b[0] === toBlkSel.value);
      const cn = cSel.value, tn = tSel.value;
      const tgt = cellOf(clsName, wk, toDi, toBi);

      if (tp === "对调") {
        if (di === toDi && bi === toBi) {
          prevBox.innerHTML = `<div style="padding:10px 12px;border-radius:6px;background:var(--warn-50,#fffbeb);border:1px solid var(--warn-200,#fde68a);font-size:12.5px;color:#92400e;">${icon("alarm-warning-line")} <b>原节次与目标节次相同</b>，请选择需要两边互换的目标星期与节次。</div>`;
        } else if (tgt) {
          prevBox.innerHTML = `<div style="padding:10px 12px;border-radius:6px;background:var(--brand-50,#eff6ff);border:1px solid var(--brand-200,#bfdbfe);font-size:12.5px;color:var(--fg);line-height:1.65;">
            <div style="font-weight:600;color:var(--brand);display:flex;align-items:center;gap:6px;">${icon("exchange-line")} 双向对调预览（生效后两边课程自动互换）</div>
            <div style="margin-top:4px;"><b>${esc(daySel.value)} ${esc(blkSel.value)}</b>：${esc(cn)}（${esc(tn)}） &nbsp;<b style="color:var(--brand);">⇄</b>&nbsp; <b>${esc(toDaySel.value)} ${esc(toBlkSel.value)}</b>：${esc(tgt.course)}（${esc(tgt.teacher)} · ${esc(tgt.room)}）</div>
            <div style="font-size:12px;color:var(--fg-2);margin-top:2px;">互换结果：${esc(daySel.value)} ${esc(blkSel.value)} 改上 <b>${esc(tgt.course)}（${esc(tgt.teacher)}）</b>，${esc(toDaySel.value)} ${esc(toBlkSel.value)} 改上 <b>${esc(cn)}（${esc(tn)}）</b>。</div>
          </div>`;
        } else {
          prevBox.innerHTML = `<div style="padding:10px 12px;border-radius:6px;background:var(--warn-50,#fffbeb);border:1px solid var(--warn-200,#fde68a);font-size:12.5px;color:#92400e;display:flex;align-items:center;justify-content:space-between;gap:10px;">
            <span>${icon("information-line")} <b>${esc(toDaySel.value)} ${esc(toBlkSel.value)} 当前为空节无排课</b>，无需与对方对调，建议直接走「调至空节」。</span>
            <button type="button" class="btn sm primary" data-sw-type="调至空节">切换为「调至空节」</button>
          </div>`;
        }
      } else if (tp === "调至空节") {
        if (tgt && !(di === toDi && bi === toBi)) {
          prevBox.innerHTML = `<div style="padding:10px 12px;border-radius:6px;background:var(--warn-50,#fffbeb);border:1px solid var(--warn-200,#fde68a);font-size:12.5px;color:#92400e;display:flex;align-items:center;justify-content:space-between;gap:10px;">
            <span>${icon("alarm-warning-line")} <b>冲突拦截：</b>${esc(toDaySel.value)} ${esc(toBlkSel.value)} 原排有「<b>${esc(tgt.course)}（${esc(tgt.teacher)}）</b>」，不可直接覆盖！常规调课应改为两边「对调」。</span>
            <button type="button" class="btn sm primary" data-sw-type="对调">一键转为「对调」</button>
          </div>`;
        } else {
          prevBox.innerHTML = `<div style="padding:10px 12px;border-radius:6px;background:var(--ok-50,#ecfdf5);border:1px solid var(--ok-200,#a7f3d0);font-size:12.5px;color:#065f46;">${icon("checkbox-circle-line")} <b>空节校验通过：</b>${esc(toDaySel.value)} ${esc(toBlkSel.value)} 当前无课，单向移入后原 ${esc(daySel.value)} ${esc(blkSel.value)} 置空。</div>`;
        }
      } else if (tp === "代课") {
        const subT = (subSel && subSel.value) || "待选教师";
        const subC = isCross && subCourseSel ? subCourseSel.value : cn;
        prevBox.innerHTML = isCross
          ? `<div style="padding:10px 12px;border-radius:6px;background:var(--ok-50,#ecfdf5);border:1px solid var(--ok-200,#a7f3d0);font-size:12.5px;color:#065f46;line-height:1.6;">
              <div>${icon("swap-line")} <b>跨科替课（不调课）：</b>仅将 <b>${esc(daySel.value)} ${esc(blkSel.value)}</b> 的「${esc(cn)}（${esc(tn)}）」替换为 <b>${esc(subT)}</b> 替上「<b>${esc(subC)}</b>」。</div>
              <div style="font-size:12px;margin-top:2px;">说明：${esc(subT)} 老师原定其他节次（如周二 1-2 节${esc(subC)}）保持照常上课，不做对调！</div>
            </div>`
          : `<div style="padding:10px 12px;border-radius:6px;background:var(--brand-50,#eff6ff);border:1px solid var(--brand-200,#bfdbfe);font-size:12.5px;color:var(--fg);">${icon("user-follow-line")} <b>同科代授：</b>${esc(daySel.value)} ${esc(blkSel.value)}「${esc(cn)}」由 <b>${esc(subT)}</b> 代上，课程与其它节次均不变。</div>`;
      } else {
        prevBox.innerHTML = `<div style="padding:10px 12px;border-radius:6px;background:var(--surface-2);border:1px solid var(--line-2);font-size:12.5px;color:var(--fg-2);">${icon("information-line")} <b>停课安排：</b>暂停 ${esc(daySel.value)} ${esc(blkSel.value)}「${esc(cn)}」，建议填写拟补课计划，或改用「代课（含跨科替课）」。</div>`;
      }
    };

    UI.on(body, "click", "[data-sw-type]", (e, b) => {
      const targetRadio = body.querySelector(`input[name='type'][value='${b.dataset.swType}']`);
      if (targetRadio) { targetRadio.checked = true; updateModeAndPreview(); }
    });
    body.querySelectorAll("input[name='type']").forEach(r => r.addEventListener("change", () => {
      if (curType() === "代课") syncSubTeachers();
      smartRoom.rebuild(false);
      updateModeAndPreview();
    }));
    body.querySelectorAll("input[name='subMode']").forEach(r => r.addEventListener("change", () => {
      syncSubTeachers();
      smartRoom.rebuild(false);
      updateModeAndPreview();
    }));
    if (clsSel) clsSel.addEventListener("change", () => { syncOrigFromTimetable(); smartRoom.rebuild(false); updateModeAndPreview(); });
    if (daySel) daySel.addEventListener("change", () => { syncOrigFromTimetable(); updateModeAndPreview(); });
    if (blkSel) blkSel.addEventListener("change", () => { syncOrigFromTimetable(); updateModeAndPreview(); });
    if (wkSel) wkSel.addEventListener("change", updateModeAndPreview);
    if (toDaySel) toDaySel.addEventListener("change", updateModeAndPreview);
    if (toBlkSel) toBlkSel.addEventListener("change", updateModeAndPreview);
    if (subCourseSel) subCourseSel.addEventListener("change", () => {
      syncSubTeachers();
      smartRoom.rebuild(false);
      updateModeAndPreview();
    });
    if (subSel) subSel.addEventListener("change", updateModeAndPreview);
    if (cSel && tSel) {
      cSel.addEventListener("change", () => {
        const cn = cSel.value;
        const linked = courseTeachers(cn);
        const pickT = linked[0] || "";
        setSelectOptions(tSel, courseBoundTeacherOptions(cn), pickT);
        if (tHint) tHint.textContent = `已按「${cn}」自动筛选 ${linked.length} 位对应授课教师`;
        if (curType() === "代课" && curSubMode() === "同科代授") syncSubTeachers();
        smartRoom.rebuild(false);
        updateModeAndPreview();
      });
      tSel.addEventListener("change", () => {
        if (curType() === "代课" && curSubMode() === "同科代授") syncSubTeachers();
        updateModeAndPreview();
      });
    }
    updateModeAndPreview();
  }
  PC.openAdjustModal = openAdjustModal;

  PC.page("edu/timetable", {
    render(el, ctx) {
      const classes = scopedClasses();
      const canEdit = PC.perm.canEditTimetable();
      const isTeacher = PC.perm.isTeacher();
      const isHT = PC.perm.isHeadTeacher();
      const st = { cls: (ctx.params.cls && classes.find(c => c.name === ctx.params.cls) ? ctx.params.cls : (classes.find(c => c.name === PERSONS.student.cls) || classes[0] || {}).name), week: SCHOOL.week };
      const roleTip = isTeacher
        ? `<div style="margin:0 0 12px;padding:10px 14px;border-radius:8px;background:var(--brand-50,#eff6ff);border:1px solid var(--brand-200,#bfdbfe);font-size:12.5px;color:var(--fg-2);display:flex;align-items:center;gap:8px;">${icon("information-line")}<span><b>普通任课教师视角：</b>可查看本人任教班级周课表，点击任意已排课程格发起<b>调课 / 代课 / 停课申请</b>（流转至「调停课管理」由专业部与教务科审核）；整班排课由教务科、专业部或班主任负责。</span></div>`
        : isHT
          ? `<div style="margin:0 0 12px;padding:10px 14px;border-radius:8px;background:var(--brand-50,#eff6ff);border:1px solid var(--brand-200,#bfdbfe);font-size:12.5px;color:var(--fg-2);display:flex;align-items:center;gap:8px;">${icon("shield-check-line")}<span><b>班主任课表入口（权限锁定：${esc(PC.scope.cls)}）：</b>支持点击「排入本班课程」或空白格直接录入本班课程，也可点击「导入本班课表」按 Excel 模板批量导入（跨班数据将自动拦截）。</span></div>`
          : "";
      const pendAdjCnt = PC.scopeFilter(adjustList()).filter(a => a.status === "dept_pending" || a.status === "edu_pending").length;
      el.innerHTML = `${PC.header({
        title: "课表管理",
        desc: `${SCHOOL.term} · 班级课程录入统一在课表按班级排入（关联课程标准库），支持正方教务 / Excel 导入及调停课审批联动`,
        actions: `<button class="btn" data-go-adj>${icon("exchange-line")}调停课管理${pendAdjCnt ? ` (${pendAdjCnt} 待审)` : ""}</button><button class="btn" data-exp>${icon("download-2-line")}导出课表</button><button class="btn" data-print>${icon("printer-line")}打印</button>${canEdit ? `<button class="btn" data-add-lesson>${icon("add-line")}${isHT ? "排入本班课程" : "排入班级课程"}</button><button class="btn primary" data-import>${icon("file-upload-line")}${isHT ? "导入本班课表" : "导入教务课表"}</button>` : ""}`
      })}
        ${roleTip}
        <div data-kpi></div>
        <div class="card"><div class="card-hd"><h3 data-ttl></h3><div class="row">
          <select class="select" data-dept data-single-only="1" style="width:155px;"><option value="">全部专业部</option>${[...new Set(classes.map(c => c.dept))].map(d => `<option>${d}</option>`).join("")}</select>
          <select class="select" data-cls data-single-only="1" style="width:145px;"></select>
          <button class="btn sm" data-wk="-1">${icon("arrow-left-s-line")}</button><select class="select" data-week style="width:100px;">${[...Array(20)].map((_, i) => `<option value="${i + 1}" ${i + 1 === st.week ? "selected" : ""}>第 ${i + 1} 周</option>`).join("")}</select><button class="btn sm" data-wk="1">${icon("arrow-right-s-line")}</button>
        </div></div><div class="card-bd"><div class="ed-tt" data-grid></div>
        <div class="row mt12" style="gap:16px;font-size:12px;color:var(--fg-3);"><span><i class="dot" style="background:var(--brand)"></i> 专业课</span><span><i class="dot" style="background:var(--accent)"></i> 实训课（占用实训室）</span><span><i class="dot" style="background:var(--brand-200)"></i> 公共基础课</span><span>${isTeacher ? "点击已排课程格可发起调课 / 代课 / 停课申请" : "点击空白「+」格可直接排入本班课程；点击已有课程格可发起或登记调停课"}</span></div></div></div>
        <div class="card" data-tabs style="padding:0 16px 12px;"></div>`;
      const renderKpi = () => el.querySelector("[data-kpi]").innerHTML = kpis([
        { label: "开课班级", value: PC.scopeNum(SCHOOL.classes, 1), unit: "个", icon: "team-line", foot: "含实习年级跟岗课" },
        { label: "本周课时", value: fmt(PC.scopeNum(3296, 28)), unit: "节", icon: "calendar-schedule-line", foot: `第 ${SCHOOL.week} 周` },
        { label: "实训课占比", value: "46.2", unit: "%", icon: "settings-5-line", foot: "与实训室排期联动" },
        { label: "本周调停课", value: PC.scopeFilter(adjustList()).filter(a => a.week === SCHOOL.week).length, unit: "次", icon: "exchange-line", tone: "warn", foot: `待审核 ${PC.scopeFilter(adjustList()).filter(a => a.status === "dept_pending" || a.status === "edu_pending").length} 条` },
        { label: "最近导入", value: IMPORTS[0].time.slice(5, 10), icon: "file-upload-line", foot: `${IMPORTS[0].source} · 冲突 ${IMPORTS[0].conflict} 处` }
      ], 5);
      renderKpi();
      const fillCls = () => { const d = el.querySelector("[data-dept]").value; const list = classes.filter(c => !d || c.dept === d); if (!list.some(c => c.name === st.cls)) st.cls = (list[0] || {}).name; el.querySelector("[data-cls]").innerHTML = list.map(c => `<option ${c.name === st.cls ? "selected" : ""}>${c.name}</option>`).join(""); };
      const draw = () => {
        if (!st.cls) { el.querySelector("[data-grid]").outerHTML = UI.empty("当前视角下无班级"); return; }
        const c = CLASSES.find(x => x.name === st.cls) || {};
        el.querySelector("[data-ttl]").innerHTML = `${esc(st.cls)} 周课表 <span class="muted" style="font-weight:400;font-size:12px;">${esc(c.dept || "")} · 班主任 ${esc(c.headTeacher || "")} · 第 ${st.week} 周</span>`;
        const mon = new Date(2026, 10, 30 + (st.week - SCHOOL.week) * 7);
        el.querySelector("[data-grid]").innerHTML = `<div class="th">节次</div>${DAYS.map((d, i) => { const x = new Date(mon); x.setDate(x.getDate() + i); return `<div class="th">${d}<div class="muted" style="font-weight:400;">${pad(x.getMonth() + 1)}-${pad(x.getDate())}</div></div>`; }).join("")}` +
          BLOCKS.map((b, bi) => `<div class="tl"><b>${b[0]}</b>${b[1]}</div>${DAYS.map((_, di) => { const x = cellOf(st.cls, st.week, di, bi); const chg = TT_OVERRIDE[`${st.cls}|${st.week}|${di}|${bi}`]; return `<div>${x ? `<div class="ed-c ${x.kind || ""} ${chg ? "chg" : ""}" data-cell="${di}-${bi}"><b>${esc(x.course)}</b><span>${esc(x.teacher)}</span><span>${esc(x.room)}</span>${chg ? tag(chg.type, "accent") : ""}</div>` : `<div class="ed-blank" data-cell="${di}-${bi}" title="${canEdit ? "点击排入本班课程" : "空节次"}">${canEdit ? icon("add-line") : `<span class="muted">—</span>`}</div>`}</div>`; }).join("")}`).join("");
      };
      fillCls(); draw();
      function openScheduleModal(presetDi, presetBi) {
        if (!canEdit) { toast("普通任课教师仅可查看课表与发起调代课申请，无权直接修改班级课表", "warn"); return; }
        const allowCls = PC.perm.allowedClasses().map(c => c.name);
        const curDept = clsDept(st.cls);
        const courseOpts = [...new Set(COURSES.filter(c => c.dept === "全校公共" || !curDept || c.dept === curDept).map(c => c.name))];
        const tOpts = teacherOptions();
        const defCourse = courseOpts[0] || "语文";
        const defTeachers = courseTeachers(defCourse);
        const initClsVal = allowCls.includes(st.cls) ? st.cls : allowCls[0];
        const initSmart = smartRoomOptions(initClsVal, { courseName: defCourse });
        const f = [
          { key: "cls", label: "排课班级", type: "select", multiple: true, required: true, options: allowCls, value: [initClsVal], placeholder: "搜索班级（支持合班多选）" },
          { key: "day", label: "星期", type: "select", required: true, options: DAYS, value: presetDi != null ? DAYS[presetDi] : "周一" },
          { key: "block", label: "节次", type: "select", required: true, options: BLOCKS.map(b => b[0]), value: presetBi != null ? BLOCKS[presetBi][0] : BLOCKS[0][0] },
          { key: "course", label: "课程（选课自动带出关联授课教师）", type: "select", required: true, options: courseSelectOptions(curDept), value: defCourse },
          { key: "teacher", label: "授课教师（自动关联 · 可调整）", type: "select", multiple: true, joinSep: "、", required: true, options: tOpts, value: defTeachers, placeholder: "搜索教师姓名 / 部门（支持多选双师）" },
          { key: "room", label: "上课地点（智能置顶本班课室 + 公用场地）", type: "select", required: true, options: initSmart.options, value: initSmart.defaultRoom, hint: `智能精选 ${initSmart.options.length} 间` }
        ];
        const mRef = modal({ title: `排入班级课程 · ${st.cls}`, width: 700, body: form(f), footer: [{ text: "取消" }, { text: "保存排课", type: "primary", onClick: m => {
          const v = readForm(m.body, f); if (!v) return false;
          const clsList = Array.isArray(v.cls) ? v.cls : [v.cls];
          for (const cName of clsList) { const ce = PC.perm.allowClass(cName); if (ce) { toast(ce, "danger"); return false; } }
          const di = DAYS.indexOf(v.day);
          const bi = BLOCKS.findIndex(b => b[0] === v.block);
          if (di < 0 || bi < 0) return false;
          const kind = PUBLIC.includes(v.course) ? "pub" : PRACTICE.test(v.course) ? "lab" : "";
          clsList.forEach(cName => {
            const grid = timetable(cName);
            grid[di][bi] = { course: v.course, teacher: v.teacher, room: v.room, kind };
            delete TT_OVERRIDE[`${cName}|${st.week}|${di}|${bi}`];
          });
          st.cls = clsList[0];
          const clsSel = el.querySelector("[data-cls]"); if (clsSel) UI.setValues(clsSel, [clsList[0]], true);
          STORE.log(PC.persona().user || ME, "排入班级课程", `${clsList.join("、")} ${v.day} ${v.block} ${v.course}（${v.teacher}）`);
          STORE.emit("timetable:update", { cls: clsList[0], week: st.week });
          toast(`已将「${v.course}」排入 ${clsList.join("、")} ${v.day} ${v.block}`, "ok");
          draw(); renderKpi();
        } }] });
        const clsSelM = mRef.body.querySelector("select[name='cls']");
        const cSel = mRef.body.querySelector("select[name='course']");
        const tSel = mRef.body.querySelector("select[name='teacher']");
        const rSel = mRef.body.querySelector("select[name='room']");
        const smartRm = bindSmartRoomField(mRef.body, rSel, () => ({
          cls: (clsSelM && UI.getValues(clsSelM)[0]) || initClsVal,
          course: (cSel && cSel.value) || defCourse
        }));
        if (clsSelM) clsSelM.addEventListener("change", () => smartRm.rebuild(false));
        if (cSel && tSel) {
          cSel.addEventListener("change", () => {
            const linked = courseTeachers(cSel.value);
            UI.setValues(tSel, linked, false);
            smartRm.rebuild(false);
            toast(`已自动关联「${cSel.value}」授课教师：${linked.join("、")}`, "info");
          });
        }
      }
      UI.on(el, "change", "[data-dept]", () => { fillCls(); draw(); });
      UI.on(el, "change", "[data-cls]", (e, s) => { st.cls = s.value; draw(); });
      UI.on(el, "change", "[data-week]", (e, s) => { st.week = +s.value; draw(); });
      UI.on(el, "click", "[data-wk]", (e, b) => { st.week = Math.min(20, Math.max(1, st.week + +b.dataset.wk)); el.querySelector("[data-week]").value = st.week; draw(); });
      UI.on(el, "click", "[data-go-adj]", () => PC.go("edu/adjust"));
      UI.on(el, "click", "[data-add-lesson]", () => openScheduleModal());
      UI.on(el, "click", "[data-cell]", (e, b) => {
        const [di, bi] = b.dataset.cell.split("-").map(Number); const cur = cellOf(st.cls, st.week, di, bi);
        if (!cur) {
          if (canEdit) openScheduleModal(di, bi);
          else toast("空白节次无法发起调停课申请", "info");
          return;
        }
        openAdjustModal({ cls: st.cls, week: st.week, day: di, block: bi, course: cur.course.replace(/（.*?）/g, ""), teacher: cur.teacher.replace(/（.*?）/g, ""), room: cur.room, source: "PC 课表" }, () => {
          draw(); renderKpi(); tabs.show("adj");
        });
      });
      const tabs = UI.tabs(el.querySelector("[data-tabs]"), [
        { key: "imp", label: "导入记录", render: bd => table(bd, { rowKey: "id", data: IMPORTS, pageSize: 5, columns: [
          { title: "批次", render: r => `<span class="num">${r.id}</span>` }, { title: "导入时间", render: r => `<span class="num">${r.time}</span>` }, { title: "数据来源", key: "source" }, { title: "学期", key: "term" },
          { title: "班级数", align: "center", render: r => `<span class="num">${r.classes}</span>` }, { title: "课时条目", align: "center", render: r => `<span class="num">${fmt(r.lessons)}</span>` },
          { title: "冲突", align: "center", render: r => r.conflict ? `<span class="num" style="color:var(--accent)">${r.conflict}</span>` : `<span class="muted">0</span>` }, { title: "操作人", key: "by" }, { title: "结果", render: r => tag(r.status, "ok") }] }) },
        { key: "adj", label: "调停课记录（实时同步调停课管理）", render: bd => table(bd, { rowKey: "id", dataFn: () => PC.scopeFilter(adjustList()), pageSize: 6, filters: [{ key: "type", label: "方式", type: "select", options: ADJ_TYPES, width: 105 }, { key: "status", label: "状态", type: "select", options: Object.entries(ADJ_ST).map(([v, [l]]) => ({ value: v, label: l })), width: 130 }, { key: "q", placeholder: "班级 / 课程 / 教师", match: (r, v) => (r.cls + r.course + r.teacher).includes(v), width: 150 }], columns: [
          { title: "单号", width: 120, render: r => `<span class="num">${esc(r.id)}</span>` },
          { title: "班级 / 课程", render: r => `<b>${esc(r.cls)}</b> · ${esc(r.course)}` },
          { title: "原时间", render: r => esc(r.from || `第 ${r.week} 周 ${DAYS[r.day]} ${BLOCKS[r.block][0]}`) },
          { title: "方式", width: 105, render: r => tag(adjustTypeLabel(r), ADJ_TYPE_TONE[r.type] || "accent") },
          { title: "审批状态", width: 112, render: r => { const stI = ADJ_ST[r.status] || [r.status, ""]; return tag(stI[0], stI[1]); } },
          { title: "来源", width: 96, render: r => tag(r.source || "PC 课表", r.source === "微信小程序" ? "ok" : "") },
          { title: "操作", width: 96, render: r => ops([{ op: "view", text: PC.perm.canApproveAdjust(r) ? "审批" : "详情" }]) }
        ], onOp: (op, r) => openAdjustDrawer(r, () => { draw(); renderKpi(); tabs.show("adj"); }) }) }
      ]);
      UI.on(el, "click", "[data-import]", () => {
        const cls0 = scopedClasses()[0] ? scopedClasses()[0].name : CLASSES[0].name;
        const cols = [
          { key: "cls", label: "班级", required: true, width: 120, note: "须与系统班级名称一致，如：" + cls0, example: cls0 },
          { key: "day", label: "星期", required: true, width: 70, note: "周一 / 周二 / 周三 / 周四 / 周五", example: "周一" },
          { key: "block", label: "节次", required: true, width: 90, note: "第1-2节 / 第3-4节 / 第5-6节 / 第7-8节", example: "第1-2节" },
          { key: "course", label: "课程名称", required: true, width: 150, note: "对应课程库中的课程名称", example: "数控车削编程与加工" },
          { key: "teacher", label: "任课教师", required: true, width: 90, note: "授课教师姓名", example: "陈*国" },
          { key: "room", label: "授课地点", required: true, width: 120, note: "教学楼教室或实训室", example: "数控实训室 201" },
          { key: "weeks", label: "周次", width: 90, note: "如 1-16周，默认1-18周", example: "1-18周" }
        ];
        UI.excelImport({
          title: isHT ? `Excel 导入本班课表（${cls0}）` : "Excel 导入教务课表",
          fileName: isHT ? `${cls0}_课表导入模板` : "教务课表导入模板",
          desc: isHT ? `当前班主任仅可导入管理班级（${cls0}）的课程安排，跨班记录将被自动拦截。` : "支持从正方教务导出或按标准模板整理后批量导入课表；自动检测同教师/同场地时间冲突。",
          columns: cols,
          templateSamples: [
            { cls: cls0, day: "周一", block: "第1-2节", course: "数控车削编程与加工", teacher: "陈*国", room: "数控实训室 201", weeks: "1-18周" },
            { cls: cls0, day: "周二", block: "第3-4节", course: "机械制图", teacher: "吴*平", room: "崇德楼 305", weeks: "1-18周" }
          ],
          demoFileName: isHT ? `${cls0}_本班周课表.xlsx` : `${SCHOOL.term.slice(0, 9)}_全校课表导入.xlsx`,
          demoRows: () => {
            const outCls = CLASSES.find(c => PC.perm.allowClass(c.name));
            return [
              { cls: cls0, day: "周一", block: "第1-2节", course: "数控车削编程与加工", teacher: "陈*国", room: "数控实训室 201", weeks: "1-18周" },
              { cls: cls0, day: "周一", block: "第3-4节", course: "CAD/CAM 应用", teacher: "李*华", room: "信息实训 402", weeks: "1-18周" },
              { cls: cls0, day: "周二", block: "第1-2节", course: "语文", teacher: PERSONS.headTeacher.name, room: "崇德楼 204", weeks: "1-18周" },
              { cls: cls0, day: "周三", block: "第5-6节", course: "机械基础", teacher: "吴*平", room: "崇德楼 305", weeks: "1-18周" },
              { cls: outCls ? outCls.name : "26不存在班", day: "周四", block: "第1-2节", course: "数学", teacher: "周*强", room: "崇德楼 201", weeks: "1-18周" }
            ];
          },
          validate(r) {
            const errs = [];
            if (r.cls) { const ce = PC.perm.allowClass(r.cls); if (ce) errs.push(ce); }
            if (r.day && !DAYS.includes(r.day)) errs.push("星期须为周一至周五");
            return errs;
          },
          onTemplateDownload: fn => STORE.log(ME, "下载课表导入模板", fn),
          onCommit(validRows, { fileName, badCount }) {
            const clsSet = new Set(validRows.map(r => r.cls));
            validRows.forEach(r => {
              const di = DAYS.indexOf(r.day);
              const bi = /1-2/.test(r.block) ? 0 : /3-4/.test(r.block) ? 1 : /5-6/.test(r.block) ? 2 : /7-8/.test(r.block) ? 3 : 4;
              if (di >= 0 && r.cls) {
                const grid = timetable(r.cls);
                const kind = PUBLIC.includes(r.course) ? "pub" : PRACTICE.test(r.course) ? "lab" : "";
                grid[di][bi] = { course: r.course, teacher: r.teacher, room: r.room, kind };
                delete TT_OVERRIDE[`${r.cls}|${st.week}|${di}|${bi}`];
              }
            });
            const actor = (PC.persona && PC.persona().user) || ME;
            const rec = { id: STORE.seq("DR"), time: nowStr(), source: "Excel 模板", term: SCHOOL.term, classes: clsSet.size, lessons: validRows.length, conflict: badCount, by: actor, status: "成功" };
            IMPORTS.unshift(rec);
            STORE.log(actor, "Excel 导入教务课表", `${fileName} ${clsSet.size} 个班 ${validRows.length} 条`);
            STORE.emit("timetable:update", { import: rec });
            draw(); renderKpi(); tabs.show("imp");
            return `已导入 ${clsSet.size} 个班共 ${validRows.length} 条课时记录`;
          }
        });
      });
      UI.on(el, "click", "[data-exp]", () => exp(`${st.cls} 第${st.week}周课表`));
      UI.on(el, "click", "[data-print]", () => { STORE.log(ME, "打印课表", st.cls); toast("已发送至打印队列", "info"); });
    }
  });

  // ---------- 调停课管理（两级审批 · 冲突核验 · 课表自动回写 · 跨端同步小程序） ----------
  PC.page("edu/adjust", {
    render(el, ctx) {
      const canBatchApp = PC.perm.canApproveAdjust();
      const isFinal = PC.perm.canFinalApproveAdjust();
      const isTeacher = PC.perm.isTeacher();
      const isHT = PC.perm.isHeadTeacher();
      const pKey = (PC.persona && PC.persona().key) || "all";
      const curUser = (PC.persona && PC.persona().user) || ME;

      const scopedRows = () => {
        const list = PC.scopeFilter(adjustList());
        return list;
      };

      const roleTip = isTeacher
        ? `<div style="margin:0 0 12px;padding:10px 14px;border-radius:8px;background:var(--brand-50,#eff6ff);border:1px solid var(--brand-200,#bfdbfe);font-size:12.5px;color:var(--fg-2);display:flex;align-items:center;gap:8px;">${icon("information-line")}<span><b>普通任课教师视角：</b>可在此或微信小程序发起<b>调课 / 代课 / 停课申请</b>、追踪专业部与教务科审批进度，未审结前支持随时撤回。</span></div>`
        : isHT
          ? `<div style="margin:0 0 12px;padding:10px 14px;border-radius:8px;background:var(--brand-50,#eff6ff);border:1px solid var(--brand-200,#bfdbfe);font-size:12.5px;color:var(--fg-2);display:flex;align-items:center;gap:8px;">${icon("shield-check-line")}<span><b>班主任视角（${esc(PC.scope.cls)}）：</b>实时查看本班所有调停课审批动态，支持代本班发起调停课申请；审批由专业部主任与教务科执行。</span></div>`
          : pKey.startsWith("dept_")
            ? `<div style="margin:0 0 12px;padding:10px 14px;border-radius:8px;background:var(--brand-50,#eff6ff);border:1px solid var(--brand-200,#bfdbfe);font-size:12.5px;color:var(--fg-2);display:flex;align-items:center;gap:8px;">${icon("shield-check-line")}<span><b>专业部初审视角（${esc(PC.scope.dept)}）：</b>可审核本专业部教师通过小程序或 PC 提交的「待专业部审核」申请，初审通过后流转至教务科终审生效。</span></div>`
            : "";

      el.innerHTML = `${PC.header({
        title: "调停课管理",
        desc: "打通微信小程序教师端与 PC 教务端：选课自动联动授课教师 → 可选管理上课地点 → 专业部初审 / 教务科终审 → 自动回写课表",
        actions: `<button class="btn" data-go-rooms>${icon("building-2-line")}上课地点管理</button><button class="btn" data-go-tt>${icon("calendar-schedule-line")}查看课表</button><button class="btn" data-exp>${icon("download-2-line")}导出台账</button><button class="btn primary" data-new>${icon("add-line")}${isFinal ? "登记 / 发起调停课" : "发起调停课申请"}</button>`
      })}
        ${roleTip}
        <div data-kpi></div>
        <div class="card" data-tabs style="padding:0 16px 12px;"></div>`;

      const renderKpi = () => {
        const rows = scopedRows();
        const pendAll = rows.filter(a => a.status === "dept_pending" || a.status === "edu_pending");
        const pendEdu = rows.filter(a => a.status === "edu_pending");
        const weekOk = rows.filter(a => a.status === "approved" && a.week === SCHOOL.week);
        const mpCnt = rows.filter(a => a.source === "微信小程序").length;
        const cSwap = rows.filter(a => a.type === "对调").length;
        const cEmpty = rows.filter(a => a.type === "调至空节" || a.type === "调课").length;
        const cDai = rows.filter(a => a.type === "代课").length;
        const cTing = rows.filter(a => a.type === "停课").length;
        el.querySelector("[data-kpi]").innerHTML = kpis([
          { label: "待审核申请", value: pendAll.length, unit: "条", icon: "time-line", tone: pendAll.length ? "warn" : "", foot: `专业部待审 ${rows.filter(a => a.status === "dept_pending").length} · 教务待终审 ${pendEdu.length}` },
          { label: "待教务科终审", value: pendEdu.length, unit: "条", icon: "file-list-3-line", tone: pendEdu.length ? "brand" : "", foot: "终审通过双向自动回写课表" },
          { label: "本周已生效调停课", value: weekOk.length, unit: "次", icon: "checkbox-circle-line", foot: `第 ${SCHOOL.week} 周 · 已通知师生` },
          { label: "对调 / 空节 / 代替 / 停", value: rows.length, unit: "条", icon: "exchange-line", foot: `对调 ${cSwap} · 空节 ${cEmpty} · 代/替 ${cDai} · 停 ${cTing}` },
          { label: "小程序前端提交", value: mpCnt, unit: "条", icon: "smartphone-line", foot: "与微信小程序实时互通" }
        ], 5);
      };
      renderKpi();

      let tblApi = null;
      const refreshAll = () => {
        renderKpi();
        if (tblApi) tblApi.reload();
      };

      const renderListTab = bd => {
        tblApi = table(bd, {
          rowKey: "id",
          dataFn: scopedRows,
          pageSize: 10,
          selectable: canBatchApp,
          batchActions: canBatchApp ? [
            {
              text: isFinal ? "批量终审通过" : "批量初审通过",
              type: "primary",
              icon: "checkbox-circle-line",
              onClick: (rows, api) => {
                const eligible = rows.filter(r => PC.perm.canApproveAdjust(r));
                if (!eligible.length) { toast("所选记录中没有当前角色可审批的待办项", "warn"); return; }
                eligible.forEach(r => approveAdjust(r, "批量审核通过"));
                api.clearSelection();
                refreshAll();
              }
            }
          ] : [],
          filters: [
            { key: "status", label: "审批状态", type: "select", options: Object.entries(ADJ_ST).map(([v, [l]]) => ({ value: v, label: l })), width: 140 },
            { key: "type", label: "方式", type: "select", options: ADJ_TYPES, width: 112 },
            ...(PC.scope.level === "school" ? [{ key: "dept", label: "专业部", type: "select", options: deptOpts, width: 150 }] : []),
            { key: "source", label: "来源", type: "select", options: ["微信小程序", "PC 课表", "PC 申请", "教务登记"], width: 120 },
            { key: "q", placeholder: "单号 / 班级 / 课程 / 教师 / 原因", match: (r, v) => (r.id + r.cls + r.course + r.teacher + (r.subTeacher || "") + (r.swapCourse || "") + (r.subCourse || "") + r.reason).includes(v), width: 210 }
          ],
          columns: [
            { title: "申请单号 / 来源", width: 116, render: r => `<div class="num" style="font-weight:600;font-size:12px;">${esc(r.id)}</div><div class="mt4">${tag(r.source || "PC 课表", r.source === "微信小程序" ? "ok" : "")}</div>` },
            { title: "方式", width: 98, render: r => tag(adjustTypeLabel(r), ADJ_TYPE_TONE[r.type] || "accent") },
            { title: "班级与课程", width: 162, render: r => `<b>${esc(r.cls)}</b> · ${esc(r.course)}<div class="muted" style="font-size:12px;">${esc(r.dept.replace("专业部", ""))} · ${esc(r.teacher)}</div>` },
            { title: "原时间 → 调整后安排", render: r => `<div style="font-size:12px;">${esc(r.from || `第 ${r.week} 周 ${DAYS[r.day]} ${BLOCKS[r.block][0]}`)}</div><div style="font-size:12px;color:var(--brand);margin-top:2px;">→ ${esc(r.to || "—")}</div>` },
            { title: "原因说明", render: r => `<div class="ellipsis" style="max-width:148px;" title="${esc(r.reason)}">${esc(r.reason)}</div><div class="muted num" style="font-size:11.5px;">${esc(r.applicant || r.teacher)} · ${(r.time || "").slice(5)}</div>` },
            { title: "审批状态", width: 108, render: r => { const s = ADJ_ST[r.status] || [r.status, ""]; return `${tag(s[0], s[1])}${r.rejectReason ? `<div style="font-size:11px;color:var(--danger);margin-top:2px;max-width:96px;" class="ellipsis" title="${esc(r.rejectReason)}">${esc(r.rejectReason)}</div>` : ""}`; } },
            { title: "操作", width: 132, render: r => {
              const list = [{ op: "view", text: "详情" }];
              if (PC.perm.canApproveAdjust(r)) {
                list.push({ op: "ok", text: (r.status === "dept_pending" && !isFinal) ? "初审" : "通过" });
                list.push({ op: "no", text: "驳回", danger: true });
              } else if ((r.status === "dept_pending" || r.status === "edu_pending") && (r.applicant === curUser || isTeacher || isHT)) {
                list.push({ op: "cancel", text: "撤回" });
              }
              return `<div class="row" style="gap:2px;white-space:nowrap;">${ops(list)}</div>`;
            } }
          ],
          onRowClick: r => openAdjustDrawer(r, refreshAll),
          onOp: (op, r) => {
            if (op === "view") return openAdjustDrawer(r, refreshAll);
            if (op === "ok") return approveAdjust(r, "", refreshAll);
            if (op === "no") {
              const rf = [{ key: "reason", label: "驳回理由", type: "textarea", full: true, required: true, placeholder: "例：停课须附补课计划 / 目标教室已被占用" }];
              modal({ title: `驳回调停课申请 · ${r.id}`, width: 520, body: form(rf), footer: [{ text: "取消" }, { text: "确认驳回", type: "danger", onClick: m => {
                const v = readForm(m.body, rf); if (!v) return false;
                rejectAdjust(r, v.reason, refreshAll);
              } }] });
              return;
            }
            if (op === "cancel") {
              r.status = "cancelled";
              r.logs = r.logs || [];
              r.logs.push({ time: nowStr(), text: `${curUser} 撤回调停课申请` });
              STORE.log(curUser, "撤回调停课申请", r.id);
              STORE.emit("course:adjust", { adjust: r, action: "cancelled", actor: curUser });
              toast(`已撤回申请 ${r.id}`, "info");
              refreshAll();
            }
          }
        });
      };

      const renderStatTab = bd => {
        const rows = scopedRows();
        const deptNames = DEPTS.map(d => d.short);
        const byDept = tp => DEPTS.map(d => rows.filter(r => r.dept === d.name && r.type === tp).length);
        const typeItems = [
          { label: "对调", value: rows.filter(r => r.type === "对调").length, color: "#1B4B8A" },
          { label: "调至空节", value: rows.filter(r => r.type === "调至空节" || r.type === "调课").length, color: "#4EA8FF" },
          { label: "代课/替课", value: rows.filter(r => r.type === "代课").length, color: "#3AD1C5" },
          { label: "停课", value: rows.filter(r => r.type === "停课").length, color: "#E8710A" }
        ].filter(x => x.value > 0);
        const statusItems = Object.entries(ADJ_ST).map(([k, [lb]], i) => ({
          label: lb, value: rows.filter(r => r.status === k).length,
          color: ["#E89A14", "#1B4B8A", "#2F8F5B", "#C23B30", "#8A94A6"][i]
        })).filter(x => x.value > 0);
        bd.innerHTML = `<div class="grid g2 mt12">
          ${card("各专业部对调 / 空节 / 代替课 / 停课分布（柱形图）", `
            ${chart.bar({ labels: deptNames, height: 220, showVal: true, series: [
              { name: "对调", data: byDept("对调"), color: "#1B4B8A" },
              { name: "调至空节", data: byDept("调至空节"), color: "#4EA8FF" },
              { name: "代/替课", data: byDept("代课"), color: "#3AD1C5" },
              { name: "停课", data: byDept("停课"), color: "#E8710A" }
            ] })}
            ${chart.legend([{ label: "对调", color: "#1B4B8A" }, { label: "调至空节", color: "#4EA8FF" }, { label: "代/替课", color: "#3AD1C5" }, { label: "停课", color: "#E8710A" }])}`)}
          ${card("调整方式与审批状态结构（扇形图）", `
            <div class="grid g2" style="align-items:center;gap:16px;padding:10px 0;">
              <div class="col" style="align-items:center;gap:10px;">
                <div style="font-size:12.5px;color:var(--fg-2);font-weight:600;">按调整方式占比</div>
                ${chart.pie({ items: typeItems, size: 150 })}
                ${chart.legend(typeItems)}
              </div>
              <div class="col" style="align-items:center;gap:10px;">
                <div style="font-size:12.5px;color:var(--fg-2);font-weight:600;">按审批状态占比</div>
                ${chart.pie({ items: statusItems, size: 150 })}
                ${chart.legend(statusItems)}
              </div>
            </div>`)}
        </div>`;
      };

      const tabs = UI.tabs(el.querySelector("[data-tabs]"), [
        { key: "list", label: "调停课审批台账", render: renderListTab },
        { key: "stat", label: "统计分析", render: renderStatTab }
      ]);

      UI.on(el, "click", "[data-go-rooms]", () => PC.go("edu/rooms"));
      UI.on(el, "click", "[data-go-tt]", () => PC.go("edu/timetable"));
      UI.on(el, "click", "[data-exp]", () => exp("调停课审批台账"));
      UI.on(el, "click", "[data-new]", () => openAdjustModal({}, () => { tabs.show("list"); refreshAll(); }));

      if (ctx.params && ctx.params.id) {
        const hit = adjustList().find(x => x.id === ctx.params.id);
        if (hit) setTimeout(() => openAdjustDrawer(hit, refreshAll), 60);
      }

      const offAdj = STORE.on("course:adjust", () => {
        if (el.isConnected) refreshAll();
      });
      if (ctx.onDestroy) ctx.onDestroy(offAdj);
    }
  });

  // ---------- 上课地点管理（公用教学场地 / 班级固定课室 分治管理 + 周占用矩阵 + 统计） ----------
  PC.page("edu/rooms", {
    render(el, ctx) {
      const canManageAny = PC.perm.canManageClassrooms();
      const isTeacher = PC.perm.isTeacher();
      const isHT = PC.perm.isHeadTeacher();
      const pKey = (PC.persona && PC.persona().key) || "all";
      const actor = (PC.persona && PC.persona().user) || ME;

      const sharedList = () => DOMAIN.ROOMS ? DOMAIN.ROOMS.shared() : classroomList().filter(r => r.usageMode === "shared");
      const homeroomList = () => DOMAIN.ROOMS ? DOMAIN.ROOMS.homerooms() : classroomList().filter(r => r.usageMode === "homeroom");

      const roleTip = (isTeacher || isHT)
        ? `<div style="margin:0 0 12px;padding:10px 14px;border-radius:8px;background:var(--brand-50,#eff6ff);border:1px solid var(--brand-200,#bfdbfe);font-size:12.5px;color:var(--fg-2);display:flex;align-items:center;gap:8px;">${icon("information-line")}<span><b>只读查询视角：</b>可按楼栋、楼层与公用场地占用矩阵快速查找空教室；发起调停课时系统会自动置顶「本班固定课室」并仅展示可用公用场地，避免在 120 间课室中盲选。</span></div>`
        : pKey.startsWith("dept_")
          ? `<div style="margin:0 0 12px;padding:10px 14px;border-radius:8px;background:var(--brand-50,#eff6ff);border:1px solid var(--brand-200,#bfdbfe);font-size:12.5px;color:var(--fg-2);display:flex;align-items:center;gap:8px;">${icon("shield-check-line")}<span><b>专业部视角（${esc(PC.scope.dept)}）：</b>可查看全校公用场地与各楼层班级课室，并维护归属本专业部的场地与班级课室绑定关系。</span></div>`
          : "";

      el.innerHTML = `${PC.header({
        title: "上课地点管理",
        desc: "按「公用教学场地」与「班级固定课室（120间）」分治管理：与「班级管理」1对1双向同步绑定，教师调停课选单自动收敛为本班课室 + 可用公用场地",
        actions: `<button class="btn" data-go-adj>${icon("exchange-line")}调停课管理</button><button class="btn" data-go-cls>${icon("team-line")}班级管理</button>${canManageAny ? `<button class="btn" data-batch-bind>${icon("file-excel-2-line")}批量绑定班级课室</button>` : ""}<button class="btn" data-exp>${icon("download-2-line")}导出场地台账</button>${canManageAny ? `<button class="btn primary" data-add>${icon("add-line")}新增上课地点</button>` : ""}`
      })}
        ${roleTip}
        <div data-kpi></div>
        <div class="card" data-tabs style="padding:0 16px 12px;"></div>`;

      // 统计每个上课地点在指定周次的排课占用
      function roomUsageMap(week) {
        const map = new Map();
        const addSlot = (roomName, di, bi, info) => {
          if (!roomName) return;
          if (!map.has(roomName)) map.set(roomName, {});
          const slotKey = `${di}-${bi}`;
          const prev = map.get(roomName)[slotKey];
          if (prev) {
            prev.count = (prev.count || 1) + 1;
            if (!prev.cls.includes(info.cls)) prev.cls = `${prev.cls} 等${prev.count}班`;
          } else {
            map.get(roomName)[slotKey] = { ...info, count: 1 };
          }
        };
        CLASSES.slice(0, 36).forEach(c => {
          for (let di = 0; di < 5; di++) {
            for (let bi = 0; bi < 4; bi++) {
              const cell = cellOf(c.name, week, di, bi);
              if (cell && cell.room) {
                const matched = classroomList().find(r => r.name === cell.room);
                if (matched) addSlot(matched.name, di, bi, { cls: c.name, course: cell.course, teacher: cell.teacher });
              }
            }
          }
        });
        adjustList().filter(a => a.status === "approved" && a.type !== "停课" && a.toRoom && (a.toWeek || a.week) === week).forEach(a => {
          addSlot(a.toRoom, a.toDay != null ? a.toDay : a.day, a.toBlock != null ? a.toBlock : a.block, { cls: a.cls, course: `${a.course}（${a.type}）`, teacher: a.subTeacher || a.teacher, adj: true });
        });
        return map;
      }

      const renderKpi = () => {
        const rows = classroomList();
        const sh = sharedList();
        const hr = homeroomList();
        const shAvail = sh.filter(r => r.status === "可用");
        const boundCnt = hr.filter(r => !!r.boundClass).length;
        const freeCnt = hr.length - boundCnt;
        const maint = rows.filter(r => r.status !== "可用");
        const shSeats = sh.reduce((s, r) => s + (+r.capacity || 0), 0);
        const hrSeats = hr.reduce((s, r) => s + (+r.capacity || 0), 0);
        const uMap = roomUsageMap(SCHOOL.week);
        let usedSlots = 0;
        shAvail.forEach(r => { usedSlots += Object.keys(uMap.get(r.name) || {}).length; });
        const utilPct = shAvail.length ? ((usedSlots / (shAvail.length * 20)) * 100).toFixed(1) : "0.0";
        el.querySelector("[data-kpi]").innerHTML = kpis([
          { label: "公用教学场地", value: sh.length, unit: "间", icon: "building-2-line", foot: `可用 ${shAvail.length} 间 · 维护 ${sh.length - shAvail.length} 间` },
          { label: "班级固定课室", value: hr.length, unit: "间", icon: "door-open-line", foot: `已绑 ${boundCnt} 班 · 空闲备用 ${freeCnt} 间` },
          { label: "维护 / 停用中", value: maint.length, unit: "间", icon: "tools-line", tone: maint.length ? "warn" : "", foot: "自动拦截不可用地点排课" },
          { label: "累计可容纳座位", value: fmt(shSeats + hrSeats), unit: "座", icon: "team-line", foot: `公用 ${fmt(shSeats)} · 班级课室 ${fmt(hrSeats)}` },
          { label: "公用场地周占用率", value: utilPct, unit: "%", icon: "calendar-schedule-line", foot: `第 ${SCHOOL.week} 周 · 公用场地 ${usedSlots} 节次` }
        ], 5);
      };
      renderKpi();

      let sharedTblApi = null;
      let hrTblApi = null;
      let refreshPills = null;
      let curTab = "shared";
      const refreshAll = () => {
        renderKpi();
        if (sharedTblApi) sharedTblApi.reload();
        if (hrTblApi) hrTblApi.reload();
        if (refreshPills) refreshPills();
        // 同步更新标签栏上的实时数量
        const tabBtns = el.querySelectorAll("[data-tabs] .tab");
        if (tabBtns[0]) tabBtns[0].textContent = `公用教学场地（${sharedList().length}）`;
        if (tabBtns[1]) tabBtns[1].textContent = `班级固定课室（${homeroomList().length}）`;
      };

      function openBindClassModal(room) {
        if (!PC.perm.canManageClassrooms(room)) { toast("当前角色无权调整该课室绑定关系", "warn"); return; }
        const unboundCls = CLASSES.filter(c => !DOMAIN.ROOMS || !DOMAIN.ROOMS.ofClass(c.name)).map(c => c.name);
        const clsOpts = [
          { value: "", label: "不绑定（置为空闲待分配课室）" },
          ...unboundCls.map(n => ({ value: n, label: `【暂无固定课室】${n}` })),
          ...CLASSES.filter(c => !unboundCls.includes(c.name)).map(c => {
            const curR = DOMAIN.ROOMS && DOMAIN.ROOMS.ofClass(c.name);
            const suf = curR ? (curR.id === room.id ? "（当前已绑定）" : `（现绑 ${curR.name}，换绑将自动解绑原课室）`) : "";
            return { value: c.name, label: `${c.name} · ${c.deptShort}${suf}` };
          })
        ];
        const f = [
          { key: "cls", label: "绑定行政班（支持搜索，1 对 1 唯一绑定）", type: "select", options: clsOpts, value: room.boundClass || "" },
          { key: "allowBorrow", label: "本班外出实训 / 体育课时是否允许他班借用", type: "radio", required: true, options: ["允许空闲借用", "仅限本班"], value: room.allowBorrow ? "允许空闲借用" : "仅限本班" }
        ];
        modal({
          title: `班级固定课室换绑 · ${room.name}`,
          width: 580,
          body: `${desc([
            ["课室名称", `<b>${esc(room.name)}</b>（${esc(room.code)}）`],
            ["所在楼栋", `${esc(room.building)} ${esc(room.floor)} · ${room.capacity} 座`],
            ["当前绑定班级", room.boundClass ? tag(room.boundClass, "brand") : tag("空闲待分配", "warn")]
          ])}<div class="mt12">${form(f)}</div>`,
          footer: [
            { text: "取消" },
            ...(room.boundClass ? [{ text: "解除绑定", type: "danger", onClick: m => {
              DOMAIN.ROOMS.unbindClass(room.id, actor);
              toast(`已解除「${room.name}」的班级绑定，现为空闲待分配课室`, "info");
              refreshAll();
            } }] : []),
            { text: "确认保存", type: "primary", onClick: m => {
              const v = readForm(m.body, f); if (!v) return false;
              room.allowBorrow = v.allowBorrow === "允许空闲借用";
              if (!v.cls) {
                if (room.boundClass) DOMAIN.ROOMS.unbindClass(room.id, actor);
                else STORE.emit("room:update", { room, action: "edit" });
                toast(`已更新「${room.name}」为未绑定状态`, "ok");
              } else {
                // 若选中的目标课室已被其他班占用（不会发生，因为就是当前 room），如换绑不同班则先解绑当前 room 再绑定新班
                if (room.boundClass && room.boundClass !== v.cls) {
                  DOMAIN.ROOMS.unbindClass(room.id, actor);
                }
                const res = DOMAIN.ROOMS.bindClass(room.id, v.cls, actor);
                if (!res.ok) { toast(res.msg, "warn"); return false; }
                toast(`已绑定「${v.cls} ↔ ${room.name}」，班级管理、课表与调停课选单已同步`, "ok");
              }
              refreshAll();
            } }
          ]
        });
      }

      function openBatchBindImport() {
        const freeRooms = homeroomList().filter(r => !r.boundClass);
        const sampleFree1 = freeRooms[0] ? freeRooms[0].name : "崇德楼 516";
        const sampleFree2 = freeRooms[1] ? freeRooms[1].name : "崇德楼 517";
        UI.excelImport({
          title: "Excel 批量绑定 / 学年一键换绑班级课室",
          fileName: "班级固定课室批量绑定模板",
          desc: "支持新学年班级搬迁、升年级换教室一键批量导入：自动校验班级与课室是否存在，遵循 1 对 1 绑定规则并自动解绑原旧课室，实时同步至「班级管理」与教师调停课选单。",
          columns: [
            { key: "cls", label: "行政班名称", required: true, width: 130, note: "须与班级管理中班级名一致", example: "24数控1班" },
            { key: "room", label: "固定课室名称", required: true, width: 140, note: "须为已建档的班级固定课室", example: sampleFree1 },
            { key: "allowBorrow", label: "允许空闲借用", width: 110, note: "是 / 否（默认是）", example: "是" }
          ],
          templateSamples: [
            { cls: "24数控1班", room: sampleFree1, allowBorrow: "是" },
            { cls: "25数控1班", room: sampleFree2, allowBorrow: "否" }
          ],
          demoFileName: "2026学年_班级固定课室换绑表.xlsx",
          demoRows: () => [
            { cls: "24数控1班", room: sampleFree1, allowBorrow: "是" },
            { cls: "25数控1班", room: sampleFree2, allowBorrow: "是" },
            { cls: "25电商1班", room: "明德楼 515", allowBorrow: "否" },
            { cls: "24数控1班", room: "崇德楼 999不存在", allowBorrow: "是" }
          ],
          validate(r) {
            const errs = [];
            if (r.cls && !CLASSES.some(c => c.name === r.cls)) errs.push(`未找到班级「${r.cls}」`);
            const rm = classroomList().find(x => x.name === r.room);
            if (r.room && !rm) errs.push(`未找到课室「${r.room}」`);
            else if (rm && rm.usageMode !== "homeroom") errs.push(`「${r.room}」为公用教学场地，不可绑定为班级固定课室`);
            return errs;
          },
          onTemplateDownload: fn => STORE.log(actor, "下载班级课室批量绑定模板", fn),
          onCommit(validRows, { fileName }) {
            let okCnt = 0;
            validRows.forEach(r => {
              const rm = classroomList().find(x => x.name === r.room);
              if (!rm) return;
              if (rm.boundClass && rm.boundClass !== r.cls) DOMAIN.ROOMS.unbindClass(rm.id, actor);
              const res = DOMAIN.ROOMS.bindClass(rm.id, r.cls, actor);
              if (res.ok) {
                rm.allowBorrow = r.allowBorrow !== "否";
                okCnt++;
              }
            });
            STORE.log(actor, "批量绑定班级课室", `${fileName} 共更新 ${okCnt} 间`);
            refreshAll();
            return `已成功完成 ${okCnt} 个班级的固定课室换绑并同步班级管理与课表`;
          }
        });
      }

      function openRoomModal(r, defaultMode) {
        if (!PC.perm.canManageClassrooms(r)) { toast("当前角色仅可维护归属本专业部的上课地点", "warn"); return; }
        const isEdit = !!r;
        const initMode = isEdit ? (r.usageMode || "shared") : (defaultMode || (curTab === "homeroom" ? "homeroom" : "shared"));
        const allowDepts = pKey.startsWith("dept_") ? [PC.scope.dept] : ["全校公共", ...deptOpts];
        const facOpts = (DOMAIN.CLASSROOM_FACILITIES || ["智慧黑板", "投影仪", "空调", "扩音设备", "录播终端", "学生电脑", "实验操作台", "千兆网络"]);
        const unboundCls = CLASSES.filter(c => !DOMAIN.ROOMS || !DOMAIN.ROOMS.ofClass(c.name) || (isEdit && c.name === r.boundClass));
        const clsBindOpts = [{ value: "", label: "暂不绑定（空闲备用）" }, ...unboundCls.map(c => ({ value: c.name, label: `${c.name} · ${c.deptShort}` }))];
        const initModeLabel = initMode === "homeroom" ? "班级固定课室" : "公用教学场地";
        const f = [
          { key: "usageMode", label: "场地使用性质", type: "radio", required: true, options: ["公用教学场地", "班级固定课室"], value: initModeLabel },
          { key: "code", label: "场地编号", type: "input", required: true, value: isEdit ? r.code : (initMode === "homeroom" ? `CD-${518 + classroomList().length % 20}` : `GY-${17 + sharedList().length}`), placeholder: "例：CD-518 / GY-17" },
          { key: "name", label: "上课地点名称", type: "input", required: true, value: isEdit ? r.name : "", placeholder: "例：崇德楼 518 / 信息楼 501 机房" },
          { key: "building", label: "所在楼栋 / 区域", type: "select", required: true, options: ROOM_BUILDINGS, value: isEdit ? r.building : "崇德楼" },
          { key: "floor", label: "楼层", type: "input", required: true, value: isEdit ? r.floor : "3F", placeholder: "例：3F / 室外" },
          { key: "type", label: "场地类型", type: "select", required: true, options: ROOM_TYPES, value: isEdit ? r.type : (initMode === "homeroom" ? "班级固定课室" : "专业技能教室") },
          { key: "openScope", label: "公用开放范围（公用场地必填）", type: "select", options: ["全校共用", ...deptOpts], value: isEdit ? (r.usageMode === "shared" ? (r.openScope || "全校共用") : "全校共用") : "全校共用" },
          { key: "boundClass", label: "绑定行政班（班级固定课室选填）", type: "select", options: clsBindOpts, value: isEdit ? (r.boundClass || "") : "" },
          { key: "dept", label: "归属管理部门", type: "select", required: true, options: allowDepts, value: isEdit ? r.dept : allowDepts[0] },
          { key: "capacity", label: "容纳座位数", type: "number", required: true, value: isEdit ? r.capacity : 52 },
          { key: "maxParallel", label: "最大同时上课班数（操场/大馆可大于1）", type: "number", required: true, value: isEdit ? (r.maxParallel || 1) : 1 },
          { key: "allowBorrow", label: "空闲时段借用策略", type: "radio", required: true, options: ["允许空闲借用", "仅限本班"], value: isEdit ? (r.allowBorrow === false ? "仅限本班" : "允许空闲借用") : "允许空闲借用" },
          { key: "status", label: "当前状态", type: "radio", required: true, options: ["可用", "维护中", "停用"], value: isEdit ? r.status : "可用" },
          { key: "facilities", label: "配套教学设施（可搜索多选）", type: "select", multiple: true, options: facOpts, value: isEdit ? (r.facilities || []) : ["智慧黑板", "投影仪", "空调"] },
          { key: "manager", label: "场地负责人", type: "select", required: true, options: [{ value: "教务科 · 钟*", label: "教务科 · 钟*" }, { value: "总务科 · 张师傅", label: "总务科 · 张师傅" }, ...teacherOptions()], value: isEdit ? r.manager : "教务科 · 钟*" },
          { key: "note", label: "备注说明", type: "textarea", full: true, value: isEdit ? (r.note || "") : "", placeholder: "例：支持合班公开课 / 机动备用课室" }
        ];
        modal({
          title: isEdit ? `编辑上课地点 · ${r.name}` : "新增上课地点",
          width: 760,
          body: form(f),
          footer: [{ text: "取消" }, { text: isEdit ? "保存修改" : "确认新增", type: "primary", onClick: m => {
            const v = readForm(m.body, f); if (!v) return false;
            const dup = classroomList().find(x => x.name === v.name.trim() && (!isEdit || x.id !== r.id));
            if (dup) { toast(`上课地点「${v.name}」已存在，请勿重复添加`, "warn"); return false; }
            const facs = Array.isArray(v.facilities) ? v.facilities : (v.facilities ? [v.facilities] : []);
            const isHr = v.usageMode === "班级固定课室" || v.usageMode === "homeroom";
            const allowB = v.allowBorrow === "允许空闲借用";
            const maxP = Math.max(1, Math.min(8, +v.maxParallel || 1));
            const payload = {
              code: v.code.trim(), name: v.name.trim(), building: v.building, floor: v.floor.trim(),
              type: isHr ? "班级固定课室" : (v.type === "班级固定课室" ? "多媒体教室" : v.type),
              usageMode: isHr ? "homeroom" : "shared", openScope: isHr ? (v.boundClass ? `${v.boundClass}专属` : "空闲待分配") : (v.openScope || "全校共用"),
              dept: v.dept, capacity: Math.max(10, +v.capacity || 50), maxParallel: isHr ? 1 : maxP,
              allowBorrow: allowB, status: v.status, facilities: facs, manager: v.manager, note: v.note || ""
            };
            if (isEdit) {
              const prevCls = r.boundClass || "";
              Object.assign(r, payload);
              if (isHr) {
                if (v.boundClass && v.boundClass !== prevCls) {
                  if (prevCls) DOMAIN.ROOMS.unbindClass(r.id, actor);
                  DOMAIN.ROOMS.bindClass(r.id, v.boundClass, actor);
                } else if (!v.boundClass && prevCls) {
                  DOMAIN.ROOMS.unbindClass(r.id, actor);
                }
              } else if (prevCls) {
                r.boundClass = "";
                const cObj = CLASSES.find(c => c.name === prevCls);
                if (cObj && cObj.homeroom === r.name) cObj.homeroom = "";
              }
              STORE.log(actor, "编辑上课地点", `${r.code} ${r.name}（${isHr ? "班级固定课室" : "公用场地"} · ${r.status}）`);
              STORE.emit("room:update", { room: r, cls: r.boundClass || prevCls, action: "edit" });
              toast(`已更新上课地点「${r.name}」，调停课与课表选单已同步`, "ok");
            } else {
              const nr = { id: STORE.seq(isHr ? "KS" : "GY"), boundClass: "", ...payload };
              classroomList().unshift(nr);
              if (isHr && v.boundClass) DOMAIN.ROOMS.bindClass(nr.id, v.boundClass, actor);
              STORE.log(actor, "新增上课地点", `${nr.code} ${nr.name}（${isHr ? "班级固定课室" : "公用场地"} · ${nr.capacity}座）`);
              STORE.emit("room:update", { room: nr, cls: nr.boundClass, action: "add" });
              toast(`已新增${isHr ? "班级固定课室" : "公用教学场地"}「${nr.name}」`, "ok");
            }
            refreshAll();
          } }]
        });
      }

      function openRoomDrawer(r) {
        const uMap = roomUsageMap(SCHOOL.week);
        const slots = uMap.get(r.name) || {};
        const usedCnt = Object.keys(slots).length;
        const canEditThis = PC.perm.canManageClassrooms(r);
        const isHr = r.usageMode === "homeroom";
        const gridHtml = `<div class="ed-tt mt8" style="font-size:11.5px;">
          <div class="th">节次</div>${DAYS.map(d => `<div class="th">${d}</div>`).join("")}
          ${BLOCKS.slice(0, 4).map((b, bi) => `<div class="tl"><b>${b[0]}</b></div>${DAYS.map((_, di) => {
            const occ = slots[`${di}-${bi}`];
            return `<div>${occ ? `<div class="ed-c ${occ.adj ? "chg" : ""}" style="cursor:default;"><b>${esc(occ.cls)}</b><span>${esc(occ.course)}</span><span>${esc(occ.teacher)}</span></div>` : `<div class="ed-blank" style="cursor:default;"><span class="muted">空闲</span></div>`}</div>`;
          }).join("")}`).join("")}
        </div>`;
        const footer = [{ text: "关闭" }];
        if (isHr && canEditThis) {
          footer.push({ text: "换绑班级", onClick: d => { d.close(); openBindClassModal(r); } });
        }
        if (r.status === "可用") {
          footer.push({ text: "用此地点发起调停课", onClick: d => { d.close(); openAdjustModal({ cls: r.boundClass || undefined, room: r.name, source: "PC 申请" }, () => PC.go("edu/adjust")); } });
        }
        if (canEditThis) {
          footer.push({ text: "编辑场地", type: "primary", onClick: d => { d.close(); openRoomModal(r); } });
        }
        const dRef = drawer({
          title: `上课地点详情 · ${r.name}`, width: 760,
          body: `
            <div class="row wrap" style="gap:8px;margin-bottom:12px;">
              ${tag(isHr ? "班级固定课室" : "公用教学场地", isHr ? "brand" : "accent")}
              ${tag(r.status, ROOM_ST[r.status] || "")}
              ${tag(r.type, "")}
              <span class="muted num">${esc(r.code)} · ${esc(r.building)} ${esc(r.floor)} · ${r.capacity} 座${!isHr && r.maxParallel > 1 ? ` · 可并 ${r.maxParallel} 班` : ""}</span>
            </div>
            ${desc([
              ["场地名称", `<b>${esc(r.name)}</b>`],
              [isHr ? "绑定行政班" : "开放范围", isHr ? (r.boundClass ? `${tag(r.boundClass, "brand")} <button class="btn text" data-go-cls>去班级管理</button>` : tag("空闲待分配", "warn")) : esc(r.openScope || "全校共用")],
              ["归属部门", esc(r.dept)],
              ["空闲借用策略", isHr ? (r.allowBorrow ? tag("允许空闲时段他班借用", "ok") : tag("仅限本班使用", "")) : tag(`公用排期（最多并行 ${r.maxParallel || 1} 班）`, "brand")],
              ["管理员 / 班主任", esc(r.manager)],
              ["本周占用", `<span class="num">${usedCnt} / 20 节</span>`],
              ["配套设施", (r.facilities || []).map(x => tag(x)).join(" ") || "—"],
              ["备注说明", esc(r.note || "—")]
            ])}
            <div class="card mt12"><div class="card-hd"><h3>第 ${SCHOOL.week} 周排课占用情况</h3></div><div class="card-bd">${gridHtml}</div></div>`,
          footer
        });
        UI.on(dRef.el, "click", "[data-go-cls]", () => { dRef.close(); PC.go("stu/class"); });
      }

      const handleCommonOp = (op, r) => {
        if (op === "view") return openRoomDrawer(r);
        if (op === "bind") return openBindClassModal(r);
        if (op === "edit") return openRoomModal(r);
        if (op === "toggle") {
          r.status = r.status === "可用" ? "维护中" : "可用";
          STORE.log(actor, "切换上课地点状态", `${r.name} → ${r.status}`);
          STORE.emit("room:update", { room: r, cls: r.boundClass, action: "status" });
          toast(`「${r.name}」已切换为【${r.status}】${r.usageMode === "homeroom" && r.status !== "可用" && r.boundClass ? `，${r.boundClass} 调停课时将自动预警并推荐公用场地` : ""}`, r.status === "可用" ? "ok" : "warn");
          refreshAll();
          return;
        }
        if (op === "del") {
          if (r.boundClass) { toast(`「${r.name}」正绑定给「${r.boundClass}」，请先解绑班级后再删除`, "warn"); return; }
          const inUse = adjustList().some(a => a.status !== "rejected" && a.status !== "cancelled" && a.toRoom === r.name);
          if (inUse) { toast(`「${r.name}」存在关联调停课记录，建议改为「停用」而非删除`, "warn"); return; }
          confirm(`确认删除「${r.name}（${r.code}）」？删除后调停课与课表排课将不再显示该地点。`, () => {
            const idx = classroomList().findIndex(x => x.id === r.id);
            if (idx >= 0) classroomList().splice(idx, 1);
            STORE.log(actor, "删除上课地点", `${r.code} ${r.name}`);
            STORE.emit("room:update", { room: r, action: "delete" });
            toast(`已删除上课地点「${r.name}」`, "ok");
            refreshAll();
          }, { title: "删除上课地点", danger: true });
        }
      };

      const renderSharedTab = bd => {
        curTab = "shared";
        bd.innerHTML = `<div style="margin:10px 0 8px;padding:8px 12px;border-radius:6px;background:var(--surface-2);font-size:12px;color:var(--fg-2);display:flex;align-items:center;justify-content:space-between;gap:10px;">
            <span>${icon("building-2-line")} <b>公用教学场地池：</b>包含全校与各专业部共享的专业机房、实训技能教室、阶梯教室、智慧录播室与运动场馆，<b>直接出现在教师调停课默认选单中</b>。</span>
            ${canManageAny ? `<button class="btn sm primary" data-add-shared>${icon("add-line")}新增公用场地</button>` : ""}
          </div>
          <div data-shared-tbl></div>`;
        UI.on(bd, "click", "[data-add-shared]", () => openRoomModal(null, "shared"));
        sharedTblApi = table(bd.querySelector("[data-shared-tbl]"), {
          rowKey: "id",
          dataFn: sharedList,
          pageSize: 10,
          filters: [
            { key: "building", label: "楼栋", type: "select", options: ROOM_BUILDINGS, width: 115 },
            { key: "type", label: "类型", type: "select", options: SHARED_ROOM_TYPES, width: 128 },
            { key: "openScope", label: "开放范围", type: "select", options: ["全校共用", ...deptOpts], width: 145 },
            { key: "status", label: "状态", type: "select", options: ["可用", "维护中", "停用"], width: 100 },
            { key: "q", placeholder: "编号 / 名称 / 设施 / 负责人", match: (r, v) => (r.code + r.name + r.building + r.type + r.openScope + r.manager + (r.facilities || []).join("") + (r.note || "")).includes(v), width: 190 }
          ],
          columns: [
            { title: "编号与地点名称", width: 185, render: r => `<b>${esc(r.name)}</b><div class="muted num" style="font-size:12px;">${esc(r.code)} · ${esc(r.building)} ${esc(r.floor)}</div>` },
            { title: "场地类型", width: 104, render: r => tag(r.type, r.type === "智慧教室" ? "brand" : r.type === "专业技能教室" || r.type === "专业机房" ? "accent" : "") },
            { title: "开放范围", width: 126, render: r => r.openScope === "全校共用" ? tag("全校共用", "ok") : esc(r.openScope) },
            { title: "容量 / 并行", width: 96, align: "center", render: r => `<div class="num">${r.capacity} 座</div>${r.maxParallel > 1 ? `<div class="mt4">${tag(`可并${r.maxParallel}班`, "brand")}</div>` : ""}` },
            { title: "配套设施", render: r => `<div class="row wrap" style="gap:4px;">${(r.facilities || []).slice(0, 3).map(x => tag(x)).join("")}${(r.facilities || []).length > 3 ? `<span class="muted" style="font-size:11px;">+${r.facilities.length - 3}</span>` : ""}</div>` },
            { title: "负责人", width: 98, key: "manager" },
            { title: "状态", width: 72, render: r => tag(r.status, ROOM_ST[r.status] || "") },
            { title: "操作", width: 152, render: r => {
              const canEdit = PC.perm.canManageClassrooms(r);
              const list = [{ op: "view", text: "排期" }];
              if (canEdit) {
                list.push({ op: "edit", text: "编辑" });
                list.push({ op: "toggle", text: r.status === "可用" ? "维护" : "启用" });
                list.push({ op: "del", text: "删除", danger: true });
              }
              return `<div class="row" style="gap:2px;white-space:nowrap;">${ops(list)}</div>`;
            } }
          ],
          onRowClick: r => openRoomDrawer(r),
          onOp: handleCommonOp
        });
      };

      const renderHomeroomTab = bd => {
        curTab = "homeroom";
        const qf = { key: "all", building: "", floor: "", onlyFree: false };
        const pills = [
          { key: "all", label: "全部课室" },
          { key: "cd-2", label: "崇德楼 2F", building: "崇德楼", floor: "2F" },
          { key: "cd-3", label: "崇德楼 3F", building: "崇德楼", floor: "3F" },
          { key: "cd-4", label: "崇德楼 4F", building: "崇德楼", floor: "4F" },
          { key: "cd-5", label: "崇德楼 5F", building: "崇德楼", floor: "5F" },
          { key: "md-1", label: "明德楼 1-2F", building: "明德楼", floor: "12F" },
          { key: "md-3", label: "明德楼 3-5F", building: "明德楼", floor: "345F" },
          { key: "free", label: "仅看空闲待分配", onlyFree: true }
        ];
        const drawPills = () => {
          const allHr = homeroomList();
          const bar = bd.querySelector("[data-floor-pills]");
          if (!bar) return;
          bar.innerHTML = pills.map(p => {
            let cnt = allHr.length;
            if (p.onlyFree) cnt = allHr.filter(r => !r.boundClass).length;
            else if (p.building) {
              cnt = allHr.filter(r => r.building === p.building && (p.floor === "12F" ? ["1F", "2F"].includes(r.floor) : p.floor === "345F" ? ["3F", "4F", "5F"].includes(r.floor) : r.floor === p.floor)).length;
            }
            const on = qf.key === p.key;
            return `<button type="button" class="btn sm ${on ? "primary" : ""}" data-qf="${p.key}">${p.label}（${cnt}）</button>`;
          }).join("");
        };
        bd.innerHTML = `<div style="margin:10px 0 8px;padding:8px 12px;border-radius:6px;background:var(--surface-2);font-size:12px;color:var(--fg-2);display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap;">
            <span>${icon("door-open-line")} <b>班级固定课室池（支持 100+ 间分级筛选）：</b>与「班级管理」1对1双向同步；在教师调停课选单中默认<b>仅自动置顶所选班级的 1 间本班课室</b>，其余百间课室按需勾选或搜索借用。</span>
            <div class="row" style="gap:6px;">
              ${canManageAny ? `<button class="btn sm" data-batch-bind-in>${icon("file-excel-2-line")}学年批量换绑</button><button class="btn sm primary" data-add-hr>${icon("add-line")}新增固定课室</button>` : ""}
            </div>
          </div>
          <div class="row wrap" data-floor-pills style="gap:6px;margin-bottom:8px;"></div>
          <div data-hr-tbl></div>`;
        drawPills();
        refreshPills = drawPills;
        UI.on(bd, "click", "[data-batch-bind-in]", () => openBatchBindImport());
        UI.on(bd, "click", "[data-add-hr]", () => openRoomModal(null, "homeroom"));
        UI.on(bd, "click", "[data-qf]", (e, b) => {
          const hit = pills.find(x => x.key === b.dataset.qf) || pills[0];
          qf.key = hit.key; qf.building = hit.building || ""; qf.floor = hit.floor || ""; qf.onlyFree = !!hit.onlyFree;
          drawPills();
          if (hrTblApi) hrTblApi.reload();
        });
        UI.on(bd, "click", "[data-go-cls-link]", (e, b) => { e.stopPropagation(); PC.go("stu/class"); });

        const hrDataFn = () => homeroomList().filter(r => {
          if (qf.onlyFree && r.boundClass) return false;
          if (qf.building && r.building !== qf.building) return false;
          if (qf.floor) {
            if (qf.floor === "12F" && !["1F", "2F"].includes(r.floor)) return false;
            else if (qf.floor === "345F" && !["3F", "4F", "5F"].includes(r.floor)) return false;
            else if (qf.floor !== "12F" && qf.floor !== "345F" && r.floor !== qf.floor) return false;
          }
          return true;
        });

        hrTblApi = table(bd.querySelector("[data-hr-tbl]"), {
          rowKey: "id",
          dataFn: hrDataFn,
          pageSize: 12,
          filters: [
            { key: "building", label: "楼栋", type: "select", options: ["崇德楼", "明德楼"], width: 105 },
            { key: "floor", label: "楼层", type: "select", options: ["1F", "2F", "3F", "4F", "5F"], width: 92 },
            { key: "dept", label: "专业部", type: "select", options: [...deptOpts, "全校公共"], width: 145 },
            { key: "bindSt", label: "绑定状态", type: "select", options: ["已绑定", "空闲待分配"], match: (r, v) => (v === "已绑定" ? !!r.boundClass : !r.boundClass), width: 112 },
            { key: "borrowSt", label: "借用策略", type: "select", options: ["允许空闲借用", "仅限本班"], match: (r, v) => (v === "允许空闲借用" ? !!r.allowBorrow : !r.allowBorrow), width: 116 },
            { key: "q", placeholder: "房号 / 绑定班级 / 班主任", match: (r, v) => (r.code + r.name + r.boundClass + r.dept + r.manager).includes(v), width: 185 }
          ],
          columns: [
            { title: "课室编号与名称", width: 158, render: r => `<b>${esc(r.name)}</b><div class="muted num" style="font-size:12px;">${esc(r.code)} · ${esc(r.building)} ${esc(r.floor)}</div>` },
            { title: "绑定行政班（双向同步）", width: 175, render: r => r.boundClass
              ? `<b class="ed-link" data-go-cls-link="${esc(r.boundClass)}">${esc(r.boundClass)}</b><div class="muted" style="font-size:11.5px;">${esc(r.dept)}</div>`
              : `${tag("空闲待分配", "warn")}<div class="muted" style="font-size:11.5px;">机动备用</div>` },
            { title: "容量", width: 68, align: "center", render: r => `<span class="num">${r.capacity} 座</span>` },
            { title: "空闲借用策略", width: 116, render: r => r.allowBorrow ? tag("允许空闲借用", "ok") : tag("仅限本班", "") },
            { title: "班主任 / 负责人", width: 110, key: "manager" },
            { title: "状态", width: 72, render: r => tag(r.status, ROOM_ST[r.status] || "") },
            { title: "操作", width: 162, render: r => {
              const canEdit = PC.perm.canManageClassrooms(r);
              const list = [{ op: "view", text: "排期" }];
              if (canEdit) {
                list.push({ op: "bind", text: r.boundClass ? "换绑" : "绑定" });
                list.push({ op: "edit", text: "编辑" });
                list.push({ op: "toggle", text: r.status === "可用" ? "维护" : "启用" });
              }
              return `<div class="row" style="gap:2px;white-space:nowrap;">${ops(list)}</div>`;
            } }
          ],
          onRowClick: r => openRoomDrawer(r),
          onOp: handleCommonOp
        });
      };

      const renderMatrixTab = bd => {
        curTab = "matrix";
        let selWeek = SCHOOL.week, selScope = "shared", selBld = "";
        const scopeOpts = [
          ["shared", "公用教学场地（推荐 · 16 间高频共享场地）"],
          ["cd-2F", "崇德楼 2F 班级课室"],
          ["cd-3F", "崇德楼 3F 班级课室"],
          ["cd-4F", "崇德楼 4F 班级课室"],
          ["cd-5F", "崇德楼 5F 班级课室"],
          ["md-12F", "明德楼 1F–2F 班级课室"],
          ["md-345F", "明德楼 3F–5F 班级课室"]
        ];
        const drawMatrix = () => {
          const uMap = roomUsageMap(selWeek);
          let list = [];
          if (selScope === "shared") {
            list = sharedList().filter(r => !selBld || r.building === selBld);
          } else if (selScope.startsWith("cd-")) {
            const fl = selScope.slice(3);
            list = homeroomList().filter(r => r.building === "崇德楼" && r.floor === fl);
          } else if (selScope === "md-12F") {
            list = homeroomList().filter(r => r.building === "明德楼" && ["1F", "2F"].includes(r.floor));
          } else {
            list = homeroomList().filter(r => r.building === "明德楼" && ["3F", "4F", "5F"].includes(r.floor));
          }
          bd.innerHTML = `
            <div class="row between mt12 wrap" style="margin-bottom:10px;gap:8px;">
              <div class="row wrap" style="gap:8px;">
                <select class="select" data-m-scope data-single-only="1" style="width:270px;">${scopeOpts.map(([v, l]) => `<option value="${v}" ${v === selScope ? "selected" : ""}>${l}</option>`).join("")}</select>
                ${selScope === "shared" ? `<select class="select" data-m-bld data-single-only="1" style="width:128px;"><option value="">全部楼栋</option>${ROOM_BUILDINGS.map(b => `<option ${b === selBld ? "selected" : ""}>${b}</option>`).join("")}</select>` : ""}
                <select class="select" data-m-wk data-single-only="1" style="width:105px;">${[...Array(20)].map((_, i) => `<option value="${i + 1}" ${i + 1 === selWeek ? "selected" : ""}>第 ${i + 1} 周</option>`).join("")}</select>
                <span class="muted" style="font-size:12px;">当前显示 ${list.length} 间</span>
              </div>
              <div class="row" style="gap:12px;font-size:12px;color:var(--fg-3);">
                <span><i class="dot" style="background:var(--brand)"></i> 已排课</span>
                <span><i class="dot" style="background:var(--accent)"></i> 调停课占用</span>
                <span><i class="dot" style="background:#cbd5e1"></i> 空闲可选</span>
              </div>
            </div>
            <div class="tbl-wrap"><table class="tbl"><thead><tr><th style="width:185px;">上课地点</th><th style="width:74px;">状态</th>${DAYS.map(d => `<th style="text-align:center;">${d}（1–8节）</th>`).join("")}</tr></thead><tbody>
              ${list.map(r => {
                const slots = uMap.get(r.name) || {};
                const subInfo = r.usageMode === "homeroom"
                  ? (r.boundClass ? `${r.boundClass} · ${r.capacity}座` : `空闲备用 · ${r.capacity}座`)
                  : `${r.type} · ${r.capacity}座${r.maxParallel > 1 ? ` · 可并${r.maxParallel}班` : ""}`;
                return `<tr>
                  <td><b class="ed-link" data-rm-open="${esc(r.id)}">${esc(r.name)}</b><div class="muted" style="font-size:11.5px;">${esc(subInfo)}</div></td>
                  <td>${tag(r.status, ROOM_ST[r.status] || "")}</td>
                  ${DAYS.map((_, di) => `<td style="padding:6px;"><div style="display:grid;grid-template-columns:repeat(4,1fr);gap:4px;">${[0, 1, 2, 3].map(bi => {
                    const occ = slots[`${di}-${bi}`];
                    const bg = r.status !== "可用" ? "#fee2e2" : occ ? (occ.adj ? "var(--accent-50,#fff7ed)" : "var(--brand-50,#eff6ff)") : "#f8fafc";
                    const bdC = r.status !== "可用" ? "#fca5a5" : occ ? (occ.adj ? "var(--accent)" : "var(--brand)") : "#e2e8f0";
                    const tip = r.status !== "可用" ? `${r.name} ${r.status}` : occ ? `${DAYS[di]} ${BLOCKS[bi][0]}：${occ.cls} ${occ.course}（${occ.teacher}）` : `${DAYS[di]} ${BLOCKS[bi][0]} 空闲`;
                    return `<div title="${esc(tip)}" style="height:24px;border-radius:3px;background:${bg};border:1px solid ${bdC};display:grid;place-items:center;font-size:10.5px;color:${occ ? "var(--fg)" : "var(--fg-4)"};">${occ ? (bi * 2 + 1) + "-" + (bi * 2 + 2) : "空"}</div>`;
                  }).join("")}</div></td>`).join("")}
                </tr>`;
              }).join("")}
            </tbody></table></div>`;
        };
        drawMatrix();
        UI.on(bd, "change", "[data-m-scope]", (e, s) => { selScope = s.value; selBld = ""; drawMatrix(); });
        UI.on(bd, "change", "[data-m-bld]", (e, s) => { selBld = s.value; drawMatrix(); });
        UI.on(bd, "change", "[data-m-wk]", (e, s) => { selWeek = +s.value; drawMatrix(); });
        UI.on(bd, "click", "[data-rm-open]", (e, b) => {
          const hit = classroomList().find(x => x.id === b.dataset.rmOpen);
          if (hit) openRoomDrawer(hit);
        });
      };

      const renderStatTab = bd => {
        curTab = "stat";
        const sh = sharedList();
        const hr = homeroomList();
        const bldShared = ROOM_BUILDINGS.map(b => sh.filter(r => r.building === b).length);
        const bldHr = ROOM_BUILDINGS.map(b => hr.filter(r => r.building === b).length);
        const modeItems = [
          { label: "已绑班级固定课室", value: hr.filter(r => !!r.boundClass).length, color: "#1B4B8A" },
          { label: "公用教学场地", value: sh.length, color: "#3AD1C5" },
          { label: "空闲备用课室", value: hr.filter(r => !r.boundClass).length, color: "#E89A14" }
        ].filter(x => x.value > 0);
        const typeColors = ["#1B4B8A", "#4EA8FF", "#3AD1C5", "#E8710A", "#2F8F5B", "#F0B94A"];
        const sharedTypeItems = SHARED_ROOM_TYPES.map((tp, i) => ({
          label: tp, value: sh.filter(r => r.type === tp).length, color: typeColors[i % typeColors.length]
        })).filter(x => x.value > 0);
        bd.innerHTML = `<div class="grid g2 mt12">
          ${card("各教学楼栋「公用场地 vs 班级固定课室」分布（柱形图）", `
            ${chart.bar({ labels: ROOM_BUILDINGS, height: 220, showVal: true, series: [
              { name: "班级固定课室", data: bldHr, color: "#1B4B8A" },
              { name: "公用教学场地", data: bldShared, color: "#3AD1C5" }
            ] })}
            ${chart.legend([{ label: "班级固定课室（按楼栋分层管理）", color: "#1B4B8A" }, { label: "公用教学场地（共享排期池）", color: "#3AD1C5" }])}`)}
          ${card("场地使用性质与公用场地类型占比（扇形图）", `
            <div class="grid g2" style="align-items:center;gap:16px;padding:10px 0;">
              <div class="col" style="align-items:center;gap:10px;">
                <div style="font-size:12.5px;color:var(--fg-2);font-weight:600;">全校 136 间场地使用性质</div>
                ${chart.pie({ items: modeItems, size: 150 })}
                ${chart.legend(modeItems)}
              </div>
              <div class="col" style="align-items:center;gap:10px;">
                <div style="font-size:12.5px;color:var(--fg-2);font-weight:600;">公用场地类型分布</div>
                ${chart.pie({ items: sharedTypeItems, size: 150 })}
                ${chart.legend(sharedTypeItems)}
              </div>
            </div>`)}
        </div>`;
      };

      const tabs = UI.tabs(el.querySelector("[data-tabs]"), [
        { key: "shared", label: `公用教学场地（${sharedList().length}）`, render: renderSharedTab },
        { key: "homeroom", label: `班级固定课室（${homeroomList().length}）`, render: renderHomeroomTab },
        { key: "matrix", label: "公用场地周占用矩阵", render: renderMatrixTab },
        { key: "stat", label: "场地统计分析", render: renderStatTab }
      ]);

      UI.on(el, "click", "[data-go-adj]", () => PC.go("edu/adjust"));
      UI.on(el, "click", "[data-go-cls]", () => PC.go("stu/class"));
      UI.on(el, "click", "[data-batch-bind]", () => openBatchBindImport());
      UI.on(el, "click", "[data-exp]", () => exp("全校上课地点档案表（公用场地与班级固定课室）"));
      UI.on(el, "click", "[data-add]", () => openRoomModal(null));

      const offRm = STORE.on("room:update", () => {
        if (el.isConnected) refreshAll();
      });
      if (ctx && ctx.onDestroy) ctx.onDestroy(offRm);
    }
  });

  // ---------- 成绩管理 ----------
  const SC_ST = { draft: ["录入中", ""], review: ["待审核", "accent"], approved: ["待发布", "brand"], published: ["已发布", "ok"], returned: ["已退回", "danger"] };
  const EXAMS = ["期中考试", "期末考试", "学业水平测试", "实训考核"];
  let SHEETS = null; const MAKEUP = [];
  function sheetStudents(sh) {
    if (sh.students) return sh.students;
    const rng = makeRng(hash(sh.id));
    const n = Math.min(sh.size, 46);
    const real = STUDENTS.filter(s => s.cls === sh.cls);
    sh.students = [...Array(n)].map((_, i) => {
      const s = real[i];
      const daily = rng.int(60, 98), exam = rng.weighted([[rng.int(30, 59), 1], [rng.int(60, 99), 9]]);
      return { no: s ? s.no : `20${sh.cls.slice(0, 2)}${pad(DEPTS.findIndex(d => d.name === sh.dept) + 1)}${String(1000 + i * 37 + rng.int(0, 30))}`, name: s ? s.name : maskName(genName(rng)), daily, exam: sh.status === "draft" && i > n * 0.6 ? "" : exam };
    });
    return sh.students;
  }
  const total = s => s.exam === "" ? "" : Math.round(s.daily * 0.3 + s.exam * 0.7);
  function sheetStat(sh) { const st = sheetStudents(sh).filter(s => s.exam !== ""); const t = st.map(total); return { done: st.length, avg: t.length ? (t.reduce((a, b) => a + b, 0) / t.length).toFixed(1) : "—", pass: t.length ? DATA.pct(t.filter(x => x >= 60).length, t.length) : "—", fail: t.filter(x => x < 60).length }; }
  function sheetData() {
    if (SHEETS) return SHEETS;
    const rng = makeRng(7171); SHEETS = [];
    const pool = [CLASSES.find(c => c.name === PERSONS.student.cls), CLASSES.find(c => c.name === PERSONS.alertStudent.cls)].concat(rng.shuffle(CLASSES).slice(0, 18)).filter(Boolean);
    pool.forEach((c, i) => {
      [0, 1].forEach(k => {
        const major = k === 0 && rng.chance(.6);
        const course = major ? rng.pick(MAJOR[c.dept]) : rng.pick(["语文", "数学", "英语", "思想政治", "信息技术"]);
        const exam = major && PRACTICE.test(course) ? "实训考核" : !major && rng.chance(.3) ? "学业水平测试" : "期中考试";
        const status = rng.weighted([["published", 5], ["review", 2], ["approved", 1], ["draft", 2], ["returned", .5]]);
        SHEETS.push({ id: `CJ${2026}${pad(i)}${k}`, cls: c.name, dept: c.dept, size: c.size, course, exam, teacher: courseTeachers(course)[0] || tname(rng), deadline: fmtDate(daysAgo(-rng.int(1, 7))), status, logs: [{ time: fmtDate(daysAgo(rng.int(5, 12), 9, 0), true), text: `${JW} 下发录入任务` }] });
      });
    });
    SHEETS.forEach(sh => { if (sh.status !== "draft") sh.logs.push({ time: fmtDate(daysAgo(3, 16, 20), true), text: `${esc(sh.teacher)} 提交审核` }); if (sh.status === "returned") sh.logs.push({ time: fmtDate(daysAgo(2, 10, 0), true), text: "教研组长退回：第 12 号学生期末成绩与试卷不符，请核对", tone: "danger" }); if (["approved", "published"].includes(sh.status)) sh.logs.push({ time: fmtDate(daysAgo(2, 11, 0), true), text: "教研组长审核通过", tone: "ok" }); if (sh.status === "published") { sh.logs.push({ time: fmtDate(daysAgo(1, 9, 0), true), text: `${JW} 发布成绩，学生 / 家长端可查`, tone: "ok" }); pushMakeup(sh); } });
    return SHEETS;
  }
  function pushMakeup(sh) {
    sheetStudents(sh).forEach(s => { const t = total(s); if (t !== "" && t < 60 && !MAKEUP.some(m => m.sheet === sh.id && m.no === s.no)) MAKEUP.push({ id: `BK${sh.id}${s.no.slice(-3)}`, sheet: sh.id, no: s.no, name: s.name, cls: sh.cls, dept: sh.dept, course: sh.course, exam: sh.exam, score: t, date: "2027-03-02", retake: "", status: "待补考" }); });
  }
  PC.page("edu/score", {
    render(el, ctx) {
      const all = () => PC.scopeFilter(sheetData());
      const canAudit = PC.perm.canAuditScore();
      const isTeacher = PC.perm.isTeacher();
      el.innerHTML = `${PC.header({ title: "成绩管理", desc: "支持任课教师在线录入与 Excel 批量导入 → 教研组长审核 → 教务科发布；总评 = 平时 30% + 考试 70%，不及格自动进入补考名单", actions: `<button class="btn" data-import>${icon("file-excel-2-line")}Excel 导入成绩</button><button class="btn" data-exp>${icon("download-2-line")}导出</button>${canAudit ? `<button class="btn primary" data-new>${icon("add-line")}下发录入任务</button>` : ""}` })}${isTeacher ? `<div style="margin:0 0 12px;padding:10px 14px;border-radius:8px;background:var(--brand-50,#eff6ff);border:1px solid var(--brand-200,#bfdbfe);font-size:12.5px;color:var(--fg-2);display:flex;align-items:center;gap:8px;">${icon("information-line")}<span><b>普通任课教师权限边界：</b>支持在线录入或 Excel 导入本人任教课程成绩并提交审核；成绩审核与正式发布须由教研组长与教务科完成。</span></div>` : ""}<div data-kpi></div><div class="card" data-tabs style="padding:0 16px 12px;"></div>`;
      const renderKpi = () => { const a = all(); el.querySelector("[data-kpi]").innerHTML = kpis([
        { label: "成绩单", value: a.length, unit: "份", icon: "file-list-3-line", foot: SCHOOL.term },
        { label: "录入中", value: a.filter(s => ["draft", "returned"].includes(s.status)).length, unit: "份", icon: "edit-line" },
        { label: "待审核 / 发布", value: a.filter(s => ["review", "approved"].includes(s.status)).length, unit: "份", icon: "time-line", tone: "warn" },
        { label: "已发布", value: a.filter(s => s.status === "published").length, unit: "份", icon: "checkbox-circle-line" },
        { label: "待补考", value: PC.scopeFilter(MAKEUP).filter(m => m.status === "待补考").length, unit: "人次", icon: "alarm-warning-line", tone: "danger" }
      ], 5); };
      sheetData(); renderKpi();
      let t, mt;
      const reload = () => { t && t.reload(); mt && mt.reload(); renderKpi(); };
      const flow = (sh, to, text, tone) => { sh.status = to; sh.logs.push({ time: nowStr(), text, tone }); if (to === "published") { pushMakeup(sh); STORE.emit("score:publish", { sheet: sh }); } STORE.log(ME, "成绩" + SC_ST[to][0].replace("待", "提交"), `${sh.cls} ${sh.course} ${sh.exam}`); reload(); };
      const open = sh => {
        const editable = ["draft", "returned"].includes(sh.status);
        const idx = { draft: 0, returned: 0, review: 1, approved: 2, published: 3 }[sh.status];
        const st = sheetStat(sh);
        const d = drawer({
          title: `${sh.cls} · ${sh.course} · ${sh.exam}`, width: 960,
          body: el2 => {
            el2.innerHTML = `${steps([{ label: "任课教师录入", meta: esc(sh.teacher), state: idx > 0 ? "done" : sh.status === "returned" ? "err" : "cur" }, { label: "教研组长审核", state: idx > 1 ? "done" : idx === 1 ? "cur" : "" }, { label: "教务科发布", state: idx > 2 ? "done" : idx === 2 ? "cur" : "" }, { label: "学生 / 家长可查", state: idx === 3 ? "done" : "" }])}
              <div class="mt16">${desc([["班级", esc(sh.cls)], ["课程", esc(sh.course)], ["考试类型", sh.exam], ["任课教师", esc(sh.teacher)], ["已录入", `${st.done} / ${sheetStudents(sh).length}`], ["平均分 / 及格率", `${st.avg} / ${st.pass}%`], ["录入截止", sh.deadline], ["状态", tag(SC_ST[sh.status][0], SC_ST[sh.status][1])]], 2)}</div><div class="mt12" data-t></div>`;
            UI.tabs(el2.querySelector("[data-t]"), [
              { key: "s", label: "学生成绩", render: bd => {
                const renderGrid = () => {
                  bd.innerHTML = `${editable ? `<div class="row between mb8"><span class="muted" style="font-size:12px;">可直接单元格修改，或下载本班预填名单模板批量导入</span><button class="btn sm" data-sh-imp>${icon("file-excel-2-line")}Excel 导入本班成绩</button></div>` : ""}
                    <div class="tbl-wrap" style="max-height:480px;"><table class="tbl"><thead><tr><th>序号</th><th>学号</th><th>姓名</th><th>平时（30%）</th><th>考试（70%）</th><th>总评</th><th>备注</th></tr></thead><tbody>${sheetStudents(sh).map((s, i) => { const tt = total(s); return `<tr><td class="num">${i + 1}</td><td class="num">${s.no}</td><td><span class="ed-link" data-profile="${s.no}">${esc(s.name)}</span></td><td>${editable ? `<input class="ed-in" data-i="${i}" data-k="daily" value="${s.daily}">` : `<span class="num">${s.daily}</span>`}</td><td>${editable ? `<input class="ed-in" data-i="${i}" data-k="exam" value="${s.exam}" placeholder="未录">` : `<span class="num">${s.exam}</span>`}</td><td class="num ${tt !== "" && tt < 60 ? "ed-fail" : ""}">${tt}</td><td>${tt !== "" && tt < 60 ? tag("补考", "danger") : ""}</td></tr>`; }).join("")}</tbody></table></div>`;
                };
                renderGrid();
                UI.on(bd, "change", ".ed-in", (e, inp) => { const v = inp.value.trim(); const s = sheetStudents(sh)[+inp.dataset.i]; if (v !== "" && (isNaN(+v) || +v < 0 || +v > 100)) { toast("成绩应为 0~100 的数字", "warn"); inp.value = s[inp.dataset.k]; return; } s[inp.dataset.k] = v === "" ? "" : +v; const tt = total(s); const td = inp.closest("tr").children[5]; td.textContent = tt; td.classList.toggle("ed-fail", tt !== "" && tt < 60); });
                UI.on(bd, "click", "[data-sh-imp]", () => {
                  const stuList = sheetStudents(sh);
                  UI.excelImport({
                    title: `Excel 导入本班成绩 · ${sh.cls} ${sh.course}`,
                    fileName: `${sh.cls}_${sh.course}_${sh.exam}_成绩导入模板`,
                    desc: "下载的模板已自动预填本班学号与姓名，填写平时成绩与考试成绩后直接上传即可覆盖写入。",
                    columns: [
                      { key: "no", label: "学号", required: true, width: 120, note: "本班学生学号" },
                      { key: "name", label: "姓名", required: true, width: 90, note: "学生姓名" },
                      { key: "daily", label: "平时成绩", required: true, width: 90, note: "0-100数字（占30%）", aliases: ["平时", "平时成绩30"] },
                      { key: "exam", label: "考试成绩", required: true, width: 90, note: "0-100数字（占70%）", aliases: ["考试", "卷面成绩", "期末成绩"] }
                    ],
                    templateSamples: stuList.slice(0, 5).map(s => ({ no: s.no, name: s.name, daily: s.daily || 85, exam: s.exam === "" ? 82 : s.exam })),
                    demoFileName: `${sh.cls}_${sh.course}_成绩单.xlsx`,
                    demoRows: () => stuList.slice(0, 8).map((s, i) => ({ no: s.no, name: s.name, daily: 78 + (i * 3) % 20, exam: i === 5 ? 108 : (54 + (i * 7) % 42) })),
                    validate(r) {
                      const errs = [];
                      if (r.no && !stuList.some(x => x.no === r.no)) errs.push("该学号不在本班名单中");
                      if (r.daily !== "" && (isNaN(+r.daily) || +r.daily < 0 || +r.daily > 100)) errs.push("平时成绩须为 0-100");
                      if (r.exam !== "" && (isNaN(+r.exam) || +r.exam < 0 || +r.exam > 100)) errs.push("考试成绩须为 0-100");
                      return errs;
                    },
                    onTemplateDownload: fn => STORE.log(ME, "下载本班成绩模板", fn),
                    onCommit(validRows, { fileName }) {
                      validRows.forEach(r => {
                        const tStu = stuList.find(x => x.no === r.no);
                        if (tStu) { tStu.daily = +r.daily; tStu.exam = +r.exam; }
                      });
                      sh.logs.push({ time: nowStr(), text: `${ME} 通过 Excel 导入本班成绩 ${validRows.length} 人` });
                      STORE.log(ME, "Excel 导入本班成绩", `${sh.cls} ${sh.course} ${validRows.length} 人（${fileName}）`);
                      renderGrid(); reload();
                      return `已更新 ${sh.cls} ${validRows.length} 名学生的成绩`;
                    }
                  });
                });
              } },
              { key: "d", label: "分数段分布", render: bd => { const t2 = sheetStudents(sh).map(total).filter(x => x !== ""); const seg = [[0, 59], [60, 69], [70, 79], [80, 89], [90, 100]]; bd.innerHTML = chart.bar({ labels: ["<60", "60-69", "70-79", "80-89", "90+"], series: [{ name: "人数", data: seg.map(([a, b]) => t2.filter(x => x >= a && x <= b).length) }], height: 220, unit: " 人" }); } },
              { key: "l", label: "流转记录", render: bd => (bd.innerHTML = timeline(sh.logs)) }
            ]);
          },
          footer: editable ? [{ text: "取消" }, { text: "保存草稿", onClick: () => { STORE.log(ME, "保存成绩草稿", `${sh.cls} ${sh.course}`); toast("已保存草稿", "ok"); reload(); } }, { text: "提交审核", type: "primary", onClick: () => { const miss = sheetStudents(sh).filter(s => s.exam === "").length; if (miss) { toast(`还有 ${miss} 名学生未录入考试成绩`, "warn"); return false; } flow(sh, "review", `${esc(sh.teacher)} 提交审核`); toast("已提交教研组长审核", "ok"); } }]
            : (canAudit && sh.status === "review") ? [{ text: "取消" }, { text: "退回", onClick: () => { flow(sh, "returned", `${ME} 退回：请核对异常分数`, "danger"); toast("已退回任课教师", "warn"); } }, { text: "审核通过", type: "primary", onClick: () => { flow(sh, "approved", `${ME} 审核通过`, "ok"); toast("审核通过，待教务科发布", "ok"); } }]
            : (canAudit && sh.status === "approved") ? [{ text: "取消" }, { text: "发布成绩", type: "primary", onClick: () => { flow(sh, "published", `${ME} 发布成绩，学生 / 家长端可查`, "ok"); toast(`已发布，${sheetStat(sh).fail} 人进入补考名单`, "ok"); } }]
            : [{ text: "关闭" }]
        });
        goProfile(d.el, d);
      };
      UI.tabs(el.querySelector("[data-tabs]"), [
        { key: "sheet", label: "成绩单", render: bd => {
          t = table(bd, { rowKey: "id", dataFn: all, selectable: canAudit,
            filters: [
              { key: "q", placeholder: "班级 / 课程 / 教师", match: (r, v) => (r.cls + r.course + r.teacher).includes(v), width: 160 },
              { key: "exam", label: "考试", type: "select", options: EXAMS, width: 120 },
              { key: "status", label: "状态", type: "select", options: Object.keys(SC_ST).map(k => ({ value: k, label: SC_ST[k][0] })), width: 100 },
              { key: "dept", label: "专业部", type: "select", options: deptOpts, width: 140 }
            ],
            batchActions: canAudit ? [{ text: "批量审核通过", icon: "checkbox-multiple-line", onClick: (rows, api) => { const x = rows.filter(r => r.status === "review"); x.forEach(r => flow(r, "approved", `${ME} 批量审核通过`, "ok")); toast(`已审核 ${x.length} 份`, "ok"); api.clearSelection(); } }, { text: "批量发布", icon: "send-plane-line", onClick: (rows, api) => { const x = rows.filter(r => r.status === "approved"); x.forEach(r => flow(r, "published", `${ME} 批量发布`, "ok")); toast(`已发布 ${x.length} 份`, "ok"); api.clearSelection(); } }] : [],
            columns: [
              { title: "班级", render: r => `<b>${esc(r.cls)}</b>` }, { title: "课程", key: "course" }, { title: "考试", key: "exam" }, { title: "任课教师", key: "teacher" },
              { title: "录入进度", width: 150, render: r => { const s = sheetStat(r); return UI.progress(Math.round(s.done / sheetStudents(r).length * 100)); } },
              { title: "平均分", align: "center", render: r => `<span class="num">${sheetStat(r).avg}</span>` },
              { title: "及格率", align: "center", render: r => `<span class="num">${sheetStat(r).pass}${sheetStat(r).pass === "—" ? "" : "%"}</span>` },
              { title: "状态", render: r => tag(SC_ST[r.status][0], SC_ST[r.status][1]) },
              { title: "操作", cls: "c-ops", render: r => ops([{ op: "v", text: { draft: "录入", returned: "修改", review: canAudit ? "审核" : "查看", approved: canAudit ? "发布" : "查看", published: "查看" }[r.status] }]) }
            ], onRowClick: open, onOp: (op, r) => open(r) });
        } },
        { key: "mk", label: "补考名单", render: bd => {
          mt = table(bd, { rowKey: "id", dataFn: () => PC.scopeFilter(MAKEUP),
            filters: [{ key: "q", placeholder: "姓名 / 班级 / 课程", match: (r, v) => (r.name + r.cls + r.course).includes(v), width: 160 }, { key: "status", label: "状态", type: "select", options: ["待补考", "补考通过", "需重修"], width: 110 }],
            columns: [
              { title: "学生", render: r => `<span class="ed-link" data-profile="${r.no}">${esc(r.name)}</span>` }, { title: "班级", key: "cls" }, { title: "课程", key: "course" }, { title: "考试", key: "exam" },
              { title: "原总评", align: "center", render: r => `<span class="num ed-fail">${r.score}</span>` }, { title: "补考时间", render: r => `<span class="num">${r.date}</span>` },
              { title: "补考成绩", align: "center", render: r => r.retake === "" ? `<span class="muted">—</span>` : `<span class="num">${r.retake}</span>` },
              { title: "状态", render: r => tag(r.status, r.status === "待补考" ? "accent" : r.status === "补考通过" ? "ok" : "danger") },
              { title: "操作", cls: "c-ops", render: r => r.status === "待补考" ? ops([{ op: "in", text: "录入补考成绩" }]) : "" }
            ],
            onOp: (op, r) => { const f = [{ key: "s", label: "补考成绩", type: "number", required: true }]; modal({ title: `录入补考成绩 · ${r.name} · ${r.course}`, body: form(f), footer: [{ text: "取消" }, { text: "保存", type: "primary", onClick: m => { const v = readForm(m.body, f); if (!v) return false; r.retake = +v.s; r.status = r.retake >= 60 ? "补考通过" : "需重修"; STORE.log(ME, "录入补考成绩", `${r.name} ${r.course} ${r.retake}`); toast(r.status === "补考通过" ? "补考通过，成绩记 60 分" : "补考未通过，已列入重修名单", r.status === "补考通过" ? "ok" : "warn"); reload(); } }] }); } });
          goProfile(bd);
        } }
      ]);
      const defScCourse = COURSES[0] ? COURSES[0].name : "语文";
      const f = [
        { key: "cls", label: "班级", type: "select", multiple: true, required: true, options: scopedClasses().map(c => c.name), placeholder: "搜索并选择班级（支持多选批量下发）" },
        { key: "course", label: "课程（选课自动带出授课教师）", type: "select", required: true, options: COURSES.map(c => c.name), value: defScCourse, placeholder: "搜索选择课程" },
        { key: "exam", label: "考试类型", type: "select", options: EXAMS, value: "期末考试" },
        { key: "teacher", label: "任课教师（自动关联）", type: "select", multiple: true, joinSep: "、", required: true, options: teacherOptions(), value: courseTeachers(defScCourse), placeholder: "搜索并选择任课教师（支持多选）" },
        { key: "deadline", label: "录入截止", type: "date", required: true, value: "2026-12-18" }
      ];
      UI.on(el, "click", "[data-new]", () => {
        const dr = drawer({ title: "下发成绩录入任务", width: 580, body: form(f), footer: [{ text: "取消" }, { text: "下发", type: "primary", onClick: dd => { const v = readForm(dd.body, f); if (!v) return false; const clsList = Array.isArray(v.cls) ? v.cls : [v.cls]; clsList.forEach(cName => { const c = CLASSES.find(x => x.name === cName); if (!c) return; const sh = { id: STORE.seq("CJ2026"), cls: cName, dept: c.dept, size: c.size, course: v.course, exam: v.exam, teacher: v.teacher, deadline: v.deadline, status: "draft", logs: [{ time: nowStr(), text: `${ME} 下发录入任务` }] }; sheetStudents(sh).forEach(s => (s.exam = "")); sheetData().unshift(sh); }); STORE.log(ME, "下发成绩录入任务", `${clsList.join("、")} ${v.course}`); toast(`已向 ${clsList.length} 个班下发录入任务，${v.teacher} 将收到提醒`, "ok"); reload(); } }] });
        const cs = dr.body.querySelector("select[name='course']");
        const ts = dr.body.querySelector("select[name='teacher']");
        if (cs && ts) cs.addEventListener("change", () => UI.setValues(ts, courseTeachers(cs.value), false));
      });
      UI.on(el, "click", "[data-import]", () => {
        const cls0 = (scopedClasses().find(c => c.name === PERSONS.student.cls) || scopedClasses()[0] || CLASSES[0]);
        const realStu = STUDENTS.filter(s => s.cls === cls0.name).slice(0, 6);
        const course0 = (MAJOR[cls0.dept] || PUBLIC)[0];
        const cols = [
          { key: "cls", label: "班级", required: true, width: 115, note: "须与系统班级名称一致，如：" + cls0.name, example: cls0.name },
          { key: "course", label: "课程", required: true, width: 150, note: "课程名称", example: course0 },
          { key: "exam", label: "考试类型", required: true, width: 100, note: EXAMS.join(" / "), example: "期末考试" },
          { key: "no", label: "学号", required: true, width: 120, note: "学生学籍学号", example: realStu[0] ? realStu[0].no : PERSONS.student.no },
          { key: "name", label: "姓名", required: true, width: 85, note: "学生姓名", example: realStu[0] ? realStu[0].name : PERSONS.student.name },
          { key: "daily", label: "平时成绩", required: true, width: 85, note: "0-100分（占30%）", example: "88" },
          { key: "examScore", label: "考试成绩", required: true, width: 85, note: "0-100分（占70%）", example: "84", aliases: ["卷面成绩", "期末成绩"] },
          { key: "teacher", label: "任课教师", width: 90, note: "选填，默认当前操作人", example: PERSONS.headTeacher.name }
        ];
        UI.excelImport({
          title: "Excel 批量导入学生成绩",
          fileName: "学生成绩导入模板",
          desc: "支持按班级、课程与考试类型批量导入学生平时及考试成绩；自动按 30%+70% 计算总评并生成/更新成绩单，不及格成绩发布后自动转入补考名单。",
          columns: cols,
          templateSamples: (realStu.length ? realStu : [PERSONS.student]).slice(0, 2).map((s, i) => ({
            cls: cls0.name, course: course0, exam: "期末考试", no: s.no, name: s.name,
            daily: 88 - i * 4, examScore: 84 - i * 5, teacher: PERSONS.headTeacher.name
          })),
          demoFileName: `${cls0.name}_${course0}_期末成绩导入表.xlsx`,
          demoRows: () => {
            const list = (realStu.length >= 4 ? realStu : STUDENTS.slice(0, 6)).slice(0, 7);
            const outCls = CLASSES.find(c => PC.perm.allowClass(c.name));
            return list.map((s, i) => ({
              cls: (i === 5 && outCls) ? outCls.name : cls0.name, course: course0, exam: "期末考试", no: s.no, name: s.name,
              daily: 76 + (i * 4) % 22,
              examScore: i === 4 ? "115" : (i === 5 ? "52" : String(68 + (i * 7) % 28)),
              teacher: PERSONS.headTeacher.name
            }));
          },
          validate(r) {
            const errs = [];
            if (r.cls) { const ce = PC.perm.allowClass(r.cls); if (ce) errs.push(ce); }
            if (r.exam && !EXAMS.includes(r.exam)) errs.push(`考试类型须为：${EXAMS.join("/")}`);
            if (r.daily !== "" && (isNaN(+r.daily) || +r.daily < 0 || +r.daily > 100)) errs.push("平时成绩须在 0~100 之间");
            if (r.examScore !== "" && (isNaN(+r.examScore) || +r.examScore < 0 || +r.examScore > 100)) errs.push("考试成绩须在 0~100 之间");
            return errs;
          },
          onTemplateDownload: fn => STORE.log(ME, "下载学生成绩导入模板", fn),
          onCommit(validRows, { fileName, badCount }) {
            const groups = new Map();
            validRows.forEach(r => {
              const k = `${r.cls}||${r.course}||${r.exam}`;
              if (!groups.has(k)) groups.set(k, []);
              groups.get(k).push(r);
            });
            let sheetCount = 0;
            groups.forEach((rows, k) => {
              const [clsName, course, exam] = k.split("||");
              const c = CLASSES.find(x => x.name === clsName) || CLASSES[0];
              let sh = sheetData().find(x => x.cls === clsName && x.course === course && x.exam === exam);
              if (!sh) {
                sh = {
                  id: STORE.seq("CJ2026"), cls: clsName, dept: c.dept, size: Math.max(c.size, rows.length),
                  course, exam, teacher: rows[0].teacher || ME, deadline: fmtDate(daysAgo(-5)),
                  status: "review",
                  students: rows.map(r => ({ no: r.no, name: maskName(r.name), daily: +r.daily, exam: +r.examScore })),
                  logs: [{ time: nowStr(), text: `${ME} 通过 Excel 批量导入成绩 ${rows.length} 人（${fileName}）`, tone: "ok" }]
                };
                sheetData().unshift(sh);
              } else {
                const stus = sheetStudents(sh);
                rows.forEach(r => {
                  const found = stus.find(x => x.no === r.no);
                  if (found) { found.daily = +r.daily; found.exam = +r.examScore; }
                  else stus.unshift({ no: r.no, name: maskName(r.name), daily: +r.daily, exam: +r.examScore });
                });
                sh.logs.push({ time: nowStr(), text: `${ME} 通过 Excel 追加导入成绩 ${rows.length} 人`, tone: "ok" });
              }
              sheetCount++;
            });
            STORE.log(ME, "Excel 批量导入学生成绩", `${sheetCount} 份成绩单 / ${validRows.length} 条（${fileName}）`);
            reload();
            return `已导入 ${validRows.length} 条成绩（更新/生成 ${sheetCount} 份成绩单）${badCount ? `，跳过 ${badCount} 条异常` : ""}`;
          }
        });
      });
      UI.on(el, "click", "[data-exp]", () => exp("成绩汇总表"));
    }
  });

  // ---------- 教学评价 ----------
  const QUESTIONS = [
    ["教学态度", "教师按时上下课，不随意调课、停课", "五级量表", 10], ["教学态度", "教师备课充分，讲解认真，对学生耐心", "五级量表", 10],
    ["教学内容", "教学内容与岗位需求结合紧密，案例贴近企业实际", "五级量表", 10], ["教学内容", "能及时引入新技术、新工艺、新规范", "五级量表", 10],
    ["教学方法", "采用项目教学、任务驱动等方式，课堂互动充分", "五级量表", 10], ["教学方法", "合理使用信息化教学资源与平台", "五级量表", 10],
    ["实训指导", "实训前进行安全交底，操作规范示范到位", "五级量表", 10], ["实训指导", "实训过程中巡回指导，及时纠正错误操作", "五级量表", 10],
    ["教学效果", "通过本课程学习，掌握了相应的职业技能", "五级量表", 20], ["意见建议", "你对本课程或任课教师还有哪些意见和建议", "文本题", 0]
  ].map(([dim, text, type, w], i) => ({ id: "Q" + (i + 1), dim, text, type, w }));
  const EV_ST = { wait: ["未开始", ""], doing: ["进行中", "brand"], done: ["已结束", "ok"] };
  const EV_TASKS = (() => { const rng = makeRng(818); const out = []; const kinds = ["学生评教", "同行评教", "督导评教"]; for (let i = 0; i < 14; i++) { const kind = i < 6 ? "学生评教" : rng.pick(kinds); const dept = i % 6 === 5 ? "全校" : DEPTS[i % 5].name; const should = kind === "学生评教" ? (dept === "全校" ? SCHOOL.students : rng.int(900, 1200)) : rng.int(30, 80); const st = i < 6 ? "doing" : i < 8 ? "wait" : "done"; out.push({ id: "PJ" + (202612 - i), name: `${i < 8 ? "2026 秋季" : "2026 春季"}${kind === "学生评教" ? (i % 2 ? "期中" : "期末") : ""}${kind} · ${dept === "全校" ? "全校" : dept.replace("专业部", "")}`, kind, dept, start: fmtDate(daysAgo(i < 8 ? rng.int(1, 6) : 180 + i)), end: fmtDate(daysAgo(i < 8 ? -rng.int(3, 9) : 170 + i)), paper: kind === "学生评教" ? "学生评教问卷 V3" : kind === "同行评教" ? "同行听课评价表" : "督导听课评价表", should, actual: st === "wait" ? 0 : st === "done" ? Math.round(should * rng.int(92, 99) / 100) : Math.round(should * rng.int(55, 85) / 100), status: st, remind: 0 }); } return out; })();
  const EV_RESULTS = (() => { const rng = makeRng(819); return TEACHERS.filter(t => DEPTS.some(d => d.name === t.org)).slice(0, 22).map((t, i) => { const dims = ["教学态度", "教学内容", "教学方法", "实训指导", "教学效果"].map(() => +(rng.int(840, 990) / 10).toFixed(1)); const score = +(dims.reduce((a, b) => a + b, 0) / 5).toFixed(1); return { id: t.no, name: t.name, dept: t.org, title: t.title, course: rng.pick(MAJOR[t.org].concat(PUBLIC.slice(0, 3))), cls: rng.pick(CLASSES.filter(c => c.dept === t.org)).name, n: rng.int(38, 140), dims, score, comments: rng.shuffle(["讲解清晰，实操示范到位", "希望增加实训课时", "老师很有耐心，答疑及时", "课堂节奏稍快，部分同学跟不上", "案例贴近企业，收获很大", "建议多用仿真软件预习"]).slice(0, 3) }; }).sort((a, b) => b.score - a.score).map((r, i) => ({ ...r, rank: i + 1, level: r.score >= 93 ? "优秀" : r.score >= 88 ? "良好" : "合格" })); })();
  PC.page("edu/eval", {
    render(el) {
      el.innerHTML = `${PC.header({ title: "教学评价", desc: "学生评教、同行评教、督导评教统一发布，学生在小程序匿名作答，结果按维度统计并纳入教师年度考核", actions: `<button class="btn" data-exp>${icon("download-2-line")}导出结果</button><button class="btn primary" data-new>${icon("add-line")}发布评教任务</button>` })}<div data-kpi></div><div class="card" data-tabs style="padding:0 16px 12px;"></div>`;
      const tasks = () => EV_TASKS.filter(x => x.dept === "全校" || PC.scopeFilter([x]).length);
      const renderKpi = () => { const doing = tasks().filter(x => x.status === "doing"); const res = PC.scopeFilter(EV_RESULTS); el.querySelector("[data-kpi]").innerHTML = kpis([
        { label: "进行中任务", value: doing.length, unit: "个", icon: "survey-line" },
        { label: "参评率", value: doing.length ? DATA.pct(doing.reduce((a, b) => a + b.actual, 0), doing.reduce((a, b) => a + b.should, 0)) : "—", unit: "%", icon: "user-follow-line", foot: "进行中任务合计" },
        { label: "问卷题目", value: QUESTIONS.length, unit: "题", icon: "list-check", foot: `${new Set(QUESTIONS.map(q => q.dim)).size} 个维度` },
        { label: "教师平均分", value: res.length ? (res.reduce((a, b) => a + b.score, 0) / res.length).toFixed(1) : "—", unit: "分", icon: "star-line", foot: "2026 春季学期" },
        { label: "优秀率", value: res.length ? DATA.pct(res.filter(r => r.level === "优秀").length, res.length) : "—", unit: "%", icon: "award-line" }
      ], 5); };
      renderKpi();
      let tt;
      const openTask = x => { const rng = makeRng(hash(x.id)); const cls = CLASSES.filter(c => x.dept === "全校" || c.dept === x.dept).slice(0, 8); drawer({ title: x.name, width: 760,
        body: `<div class="row" style="gap:8px;margin-bottom:12px;">${tag(x.kind, "brand")}${tag(EV_ST[x.status][0], EV_ST[x.status][1])}</div>${desc([["评价范围", esc(x.dept)], ["使用问卷", esc(x.paper)], ["开始日期", x.start], ["截止日期", x.end], ["应评人数", fmt(x.should)], ["已评人数", fmt(x.actual)], ["参评率", UI.progress(+DATA.pct(x.actual, x.should)), true]])}
          <div class="mt12">${card("各班参评进度", cls.length ? chart.hbar({ items: cls.map(c => { const v = x.status === "wait" ? 0 : x.status === "done" ? rng.int(92, 100) : rng.int(40, 98); return { label: c.name, value: v, display: v + "%", tone: v < 60 ? "warn" : "" }; }), max: 100 }) : UI.empty())}</div>
          ${x.remind ? `<div class="mt12">${card("催评记录", timeline([...Array(x.remind)].map((_, i) => ({ time: nowStr(), text: `${ME} 向未参评学生推送小程序提醒（第 ${x.remind - i} 次）` }))))}</div>` : ""}`,
        footer: x.status === "doing" ? [{ text: "关闭" }, { text: "结束任务", onClick: () => { x.status = "done"; STORE.log(ME, "结束评教任务", x.name); toast("任务已结束，结果进入统计", "ok"); tt.reload(); renderKpi(); } }, { text: "一键催评", type: "primary", onClick: () => { x.remind++; x.actual = Math.min(x.should, x.actual + Math.round((x.should - x.actual) * 0.3)); STORE.log(ME, "评教催评", x.name); toast(`已向 ${fmt(x.should - x.actual)} 名未参评人员推送提醒`, "ok"); tt.reload(); renderKpi(); } }]
          : x.status === "wait" ? [{ text: "关闭" }, { text: "立即开始", type: "primary", onClick: () => { x.status = "doing"; STORE.log(ME, "开始评教任务", x.name); toast("任务已开始，学生小程序已推送评教入口", "ok"); tt.reload(); renderKpi(); } }] : [{ text: "关闭" }] }); };
      const tabs = UI.tabs(el.querySelector("[data-tabs]"), [
        { key: "task", label: "评教任务", render: bd => { tt = table(bd, { rowKey: "id", dataFn: tasks,
          filters: [{ key: "q", placeholder: "任务名称", match: (r, v) => r.name.includes(v), width: 160 }, { key: "kind", label: "类型", type: "select", options: ["学生评教", "同行评教", "督导评教"], width: 110 }, { key: "status", label: "状态", type: "select", options: Object.keys(EV_ST).map(k => ({ value: k, label: EV_ST[k][0] })), width: 100 }],
          columns: [{ title: "任务名称", render: r => `<b>${esc(r.name)}</b>` }, { title: "类型", render: r => tag(r.kind, "brand") }, { title: "问卷", key: "paper" }, { title: "起止日期", render: r => `<span class="num">${r.start.slice(5)} ~ ${r.end.slice(5)}</span>` },
            { title: "参评进度", width: 170, render: r => UI.progress(+DATA.pct(r.actual, r.should)) }, { title: "状态", render: r => tag(EV_ST[r.status][0], EV_ST[r.status][1]) }, { title: "操作", cls: "c-ops", render: r => ops([{ op: "v", text: "详情" }]) }],
          onRowClick: openTask, onOp: (o, r) => openTask(r) }); } },
        { key: "paper", label: "问卷配置", render: bd => {
          const draw = () => { bd.innerHTML = `<div class="row between" style="padding:12px 0;"><div><b>学生评教问卷 V3</b> <span class="muted" style="font-size:12px;">共 ${QUESTIONS.length} 题 · 量表题权重合计 ${QUESTIONS.reduce((a, q) => a + q.w, 0)}</span></div><div class="row"><button class="btn" data-preview>${icon("eye-line")}预览</button><button class="btn primary" data-addq>${icon("add-line")}新增题目</button></div></div>${QUESTIONS.map((q, i) => `<div class="ed-q"><span class="qn">${i + 1}</span><div class="grow"><div>${esc(q.text)}</div><div class="row" style="gap:6px;margin-top:6px;">${tag(q.dim, "brand")}${tag(q.type)}${q.w ? `<span class="muted" style="font-size:12px;">权重 ${q.w}</span>` : ""}</div></div><div class="row" style="gap:0;"><button class="btn text" data-up="${i}" ${i ? "" : "disabled"}>上移</button><button class="btn text" data-edit="${i}">编辑</button><button class="btn text danger" data-del="${i}">删除</button></div></div>`).join("")}`; };
          const edit = i => { const q = QUESTIONS[i] || { dim: "教学效果", text: "", type: "五级量表", w: 10 }; const f = [{ key: "dim", label: "评价维度", type: "select", options: ["教学态度", "教学内容", "教学方法", "实训指导", "教学效果", "意见建议"], value: q.dim }, { key: "type", label: "题型", type: "select", options: ["五级量表", "单选题", "文本题"], value: q.type }, { key: "w", label: "权重", type: "number", value: q.w }, { key: "text", label: "题目内容", type: "textarea", required: true, full: true, value: q.text }];
            modal({ title: i == null ? "新增题目" : `编辑第 ${i + 1} 题`, body: form(f), footer: [{ text: "取消" }, { text: "保存", type: "primary", onClick: m => { const v = readForm(m.body, f); if (!v) return false; const nq = { id: q.id || STORE.seq("Q"), dim: v.dim, type: v.type, w: +v.w || 0, text: v.text }; if (i == null) QUESTIONS.push(nq); else QUESTIONS[i] = nq; STORE.log(ME, i == null ? "新增评教题目" : "编辑评教题目", v.text.slice(0, 20)); toast("问卷已保存，进行中的任务不受影响，下次发布生效", "ok"); draw(); renderKpi(); } }] }); };
          draw();
          UI.on(bd, "click", "[data-addq]", () => edit(null));
          UI.on(bd, "click", "[data-edit]", (e, b) => edit(+b.dataset.edit));
          UI.on(bd, "click", "[data-up]", (e, b) => { const i = +b.dataset.up; [QUESTIONS[i - 1], QUESTIONS[i]] = [QUESTIONS[i], QUESTIONS[i - 1]]; STORE.log(ME, "调整评教题目顺序", `第 ${i + 1} 题上移`); draw(); });
          UI.on(bd, "click", "[data-del]", (e, b) => { const i = +b.dataset.del; confirm(`确定删除第 ${i + 1} 题「${esc(QUESTIONS[i].text)}」？`, () => { const q = QUESTIONS.splice(i, 1)[0]; STORE.log(ME, "删除评教题目", q.text.slice(0, 20)); toast("已删除", "ok"); draw(); renderKpi(); }, { danger: true, okText: "删除" }); });
          UI.on(bd, "click", "[data-preview]", () => modal({ title: "问卷预览 · 学生端", body: QUESTIONS.map((q, i) => `<div style="padding:8px 0;border-bottom:1px dashed var(--line-2);font-size:13px;"><div>${i + 1}. ${esc(q.text)}</div><div class="row mt8" style="gap:14px;color:var(--fg-2);">${q.type === "文本题" ? `<div class="textarea" style="height:48px;width:100%;"></div>` : ["非常同意", "同意", "一般", "不同意", "非常不同意"].map(o => `<label class="chk"><input type="radio" name="p${i}">${o}</label>`).join("")}</div></div>`).join("") }));
        } },
        { key: "res", label: "结果统计", render: bd => {
          const res = () => PC.scopeFilter(EV_RESULTS);
          const byDept = DEPTS.map(d => { const x = EV_RESULTS.filter(r => r.dept === d.name); return x.length ? +(x.reduce((a, b) => a + b.score, 0) / x.length).toFixed(1) : 0; });
          bd.innerHTML = `<div class="grid g2 mt12">${card("各专业部平均分", chart.bar({ labels: DEPTS.map(d => d.short), series: [{ name: "平均分", data: byDept }], height: 180 }))}${card("等级分布", `<div class="row" style="gap:24px;justify-content:center;">${chart.donut({ items: ["优秀", "良好", "合格"].map((l, i) => ({ label: l, value: res().filter(r => r.level === l).length, color: ["#1B4B8A", "#8BA7CC", "#C98A06"][i] })), center: [res().length, "参评教师"] })}${chart.legend(["优秀", "良好", "合格"].map((l, i) => ({ label: l, value: res().filter(r => r.level === l).length, color: ["#1B4B8A", "#8BA7CC", "#C98A06"][i] })))}</div>`)}</div><div class="mt12" data-rt></div>`;
          table(bd.querySelector("[data-rt]"), { rowKey: "id", dataFn: res,
            filters: [{ key: "q", placeholder: "教师 / 课程", match: (r, v) => (r.name + r.course).includes(v), width: 150 }, { key: "dept", label: "专业部", type: "select", options: deptOpts, width: 140 }, { key: "level", label: "等级", type: "select", options: ["优秀", "良好", "合格"], width: 90 }],
            columns: [{ title: "排名", align: "center", width: 60, render: r => `<b class="num">${r.rank}</b>` }, { title: "教师", key: "name" }, { title: "职称", key: "title" }, { title: "专业部", key: "dept" }, { title: "课程", key: "course" }, { title: "参评人数", align: "center", render: r => `<span class="num">${r.n}</span>` }, { title: "综合得分", align: "center", render: r => `<b class="num">${r.score}</b>` }, { title: "等级", render: r => tag(r.level, r.level === "优秀" ? "ok" : r.level === "良好" ? "brand" : "warn") }],
            onRowClick: r => drawer({ title: `评教结果 · ${r.name}`, width: 760, body: `${desc([["教师", esc(r.name)], ["职称", esc(r.title)], ["专业部", esc(r.dept)], ["课程 / 班级", `${esc(r.course)} · ${esc(r.cls)}`], ["综合得分", `<b class="num">${r.score}</b>`], ["全校排名", `${r.rank} / ${EV_RESULTS.length}`]])}<div class="mt12">${card("分维度得分", chart.hbar({ items: ["教学态度", "教学内容", "教学方法", "实训指导", "教学效果"].map((k, i) => ({ label: k, value: r.dims[i] })), max: 100 }))}</div><div class="mt12">${card("学生意见（已匿名）", r.comments.map(c => `<div style="padding:6px 0;border-bottom:1px dashed var(--line-2);font-size:13px;">${esc(c)}</div>`).join(""))}</div>`, footer: [{ text: "关闭" }, { text: "发送反馈", type: "primary", onClick: () => { STORE.log(ME, "发送评教反馈", r.name); toast(`已将评教报告推送给 ${r.name}`, "ok"); } }] })
          });
        } }
      ]);
      const f = [{ key: "kind", label: "评价类型", type: "select", options: ["学生评教", "同行评教", "督导评教"] }, { key: "dept", label: "评价范围", type: "select", options: ["全校"].concat(deptOpts) }, { key: "paper", label: "使用问卷", type: "select", options: ["学生评教问卷 V3", "同行听课评价表", "督导听课评价表"] }, { key: "start", label: "开始日期", type: "date", required: true, value: "2026-12-07" }, { key: "end", label: "截止日期", type: "date", required: true, value: "2026-12-18" }, { key: "anon", label: "匿名作答", type: "radio", options: ["是", "否"], value: "是" }];
      UI.on(el, "click", "[data-new]", () => drawer({ title: "发布评教任务", width: 560, body: form(f), footer: [{ text: "取消" }, { text: "发布", type: "primary", onClick: dd => { const v = readForm(dd.body, f); if (!v) return false; const x = { id: STORE.seq("PJ"), name: `2026 秋季${v.kind} · ${v.dept.replace("专业部", "")}`, kind: v.kind, dept: v.dept, start: v.start, end: v.end, paper: v.paper, should: v.kind === "学生评教" ? (v.dept === "全校" ? SCHOOL.students : 1060) : 48, actual: 0, status: "wait", remind: 0 }; EV_TASKS.unshift(x); STORE.log(ME, "发布评教任务", x.name); toast("评教任务已创建，到开始日期自动推送", "ok"); renderKpi(); tabs.show("task"); } }] }));
      UI.on(el, "click", "[data-exp]", () => exp("教学评价结果"));
    }
  });

  // ---------- 1+X 证书 ----------
  const CERTS = [
    ["数控车铣加工", "中级", "武汉华中数控股份有限公司", "智能制造专业部"], ["工业机器人操作与运维", "初级", "北京新奥时代科技有限责任公司", "智能制造专业部"], ["机械产品三维模型设计", "中级", "北京卓创至诚技术有限公司", "智能制造专业部"],
    ["网络系统建设与运维", "初级", "华为技术有限公司", "电子信息专业部"], ["传感网应用开发", "初级", "北京新大陆时代教育科技有限公司", "电子信息专业部"], ["无人机驾驶", "初级", "中航金城无人系统有限公司", "电子信息专业部"],
    ["汽车运用与维修（含智能新能源汽车）", "初级", "北京中车行高新技术有限公司", "交通旅游专业部"], ["智能新能源汽车", "中级", "北京中车行高新技术有限公司", "交通旅游专业部"], ["中式烹调", "初级", "广东省职业技能鉴定指导中心", "交通旅游专业部"],
    ["网店运营推广", "中级", "中联企业管理集团有限公司", "商务管理专业部"], ["直播电商", "初级", "浙江遥望网络科技有限公司", "商务管理专业部"], ["业财一体信息化应用", "初级", "新道科技股份有限公司", "商务管理专业部"],
    ["幼儿照护", "初级", "湖南金职伟业母婴护理有限公司", "艺术教育专业部"], ["老年照护", "初级", "北京中福长者文化科技有限公司", "艺术教育专业部"]
  ].map(([name, level, org, dept], i) => ({ id: "ZS" + pad(i + 1), name, level, org, dept, holders: 40 + ((i * 53) % 160), sites: 1 + (i % 3) }));
  const CT_ST = { pending: ["待审核", "accent"], approved: ["已通过", "ok"], rejected: ["已驳回", "danger"] };
  const APPS = (() => { const rng = makeRng(1100); const out = []; const pool = STUDENTS.filter(s => s.grade !== "2026级").slice(0, 60); for (let i = 0; i < 26; i++) { const s = i === 0 ? STUDENTS[0] : rng.pick(pool); const cs = CERTS.filter(c => c.dept === s.dept); const c = i === 0 ? CERTS[0] : rng.pick(cs.length ? cs : CERTS); const st = i < 8 ? "pending" : rng.weighted([["approved", 9], ["rejected", 1]]); out.push({ id: "XZ" + (20261204 - i * 2), no: s.no, name: s.name, cls: s.cls, dept: s.dept, cert: c.name, level: c.level, org: c.org, certNo: `${rng.int(1, 9)}${String(rng.int(10000000, 99999999))}${String(rng.int(1000, 9999))}`, examDate: fmtDate(daysAgo(rng.int(20, 90))), score: rng.int(68, 96), submit: fmtDate(daysAgo(Math.floor(i / 2), 10, rng.int(0, 59)), true), status: st, reason: st === "rejected" ? "证书扫描件不清晰，请重新上传" : "" }); } return out; })();
  PC.page("edu/cert", {
    render(el) {
      const all = () => PC.scopeFilter(APPS);
      el.innerHTML = `${PC.header({ title: "1+X 证书", desc: "学生在小程序上传职业技能等级证书，班主任初审、教务科复核后写入一人一档与电子简历，并按德育细则加分", actions: `<button class="btn" data-exp>${icon("download-2-line")}导出</button><button class="btn primary" data-new>${icon("add-line")}登记证书</button>` })}<div data-kpi></div><div class="card" data-tabs style="padding:0 16px 12px;"></div>`;
      const renderKpi = () => { const a = all(); el.querySelector("[data-kpi]").innerHTML = kpis([
        { label: "持证率", value: SCHOOL.certRate, unit: "%", icon: "award-line", foot: "毕业年级 1+X / 职业技能证书" },
        { label: "本学期通过", value: a.filter(x => x.status === "approved").length, unit: "本", icon: "checkbox-circle-line" },
        { label: "待审核", value: a.filter(x => x.status === "pending").length, unit: "本", icon: "time-line", tone: "warn" },
        { label: "证书种类", value: CERTS.length, unit: "种", icon: "medal-line", foot: "覆盖 5 个专业部" }
      ], 4); };
      renderKpi();
      let t;
      const decide = (rows, ok, reason) => { rows.forEach(r => { r.status = ok ? "approved" : "rejected"; r.reason = reason || ""; if (ok) { const m = { id: STORE.seq("DY2026"), no: r.no, name: r.name, cls: r.cls, dept: r.dept, ruleId: "R13", cat: "奖励", item: `取得 1+X 证书：${r.cert}（${r.level}）`, points: 5, by: "教务科", time: nowStr(), evidence: true }; DOMAIN.MORAL_RECORDS.unshift(m); STORE.emit("moral:add", { record: m }); } STORE.emit("cert:update", { app: r }); }); STORE.log(ME, ok ? "审核通过 1+X 证书" : "驳回 1+X 证书", rows.map(r => r.name + " " + r.cert).join("；").slice(0, 60)); renderKpi(); t && t.reload(); };
      const open = r => { const rf = [{ key: "reason", label: "驳回原因", type: "textarea", full: true, placeholder: "驳回时必填" }]; const d = drawer({ title: `证书审核 · ${r.name}`, width: 760,
        body: `<div class="row" style="gap:8px;margin-bottom:12px;">${tag(CT_ST[r.status][0], CT_ST[r.status][1])}<b>${esc(r.cert)}</b>${tag(r.level, "brand")}</div>
          ${desc([["学生", `<span class="ed-link" data-profile="${r.no}">${esc(r.name)}</span>（${r.no}）`], ["班级", esc(r.cls)], ["证书名称", esc(r.cert)], ["等级", r.level], ["评价组织", esc(r.org)], ["证书编号", `<span class="num">${r.certNo}</span>`], ["考核日期", r.examDate], ["考核成绩", r.score], ["提交时间", r.submit], ["驳回原因", esc(r.reason || "—")]])}
          <div class="mt12">${card("证书扫描件", `<div class="row" style="gap:12px;"><div style="width:240px;height:160px;border:1px solid var(--line-2);background:var(--surface-2);display:grid;place-items:center;color:var(--fg-3);font-size:12px;"><div style="text-align:center;"><span style="font-size:32px;color:var(--brand-400);">${icon("file-shield-2-line")}</span><div class="mt8">职业技能等级证书.pdf</div></div></div><div class="col" style="gap:8px;font-size:13px;"><div>${icon("shield-check-line")} 编号格式校验：${tag("通过", "ok")}</div><div>${icon("search-line")} 职业技能等级证书信息管理服务平台查验：${tag(r.status === "rejected" ? "待重新查验" : "一致", r.status === "rejected" ? "warn" : "ok")}</div><div>${icon("user-3-line")} 班主任初审：${tag("已确认", "ok")}</div></div></div>`)}</div>
          ${r.status === "pending" ? `<div class="mt12">${form(rf)}</div>` : ""}`,
        footer: r.status === "pending" ? [{ text: "取消" }, { text: "驳回", onClick: dd => { const v = readForm(dd.body, rf); if (!v.reason) { toast("请填写驳回原因", "warn"); return false; } decide([r], false, v.reason); toast("已驳回，学生将收到小程序通知", "warn"); } }, { text: "审核通过", type: "primary", onClick: () => { decide([r], true); toast("已通过，写入一人一档并按德育细则加 5 分", "ok"); } }] : [{ text: "关闭" }] }); goProfile(d.el, d); };
      UI.tabs(el.querySelector("[data-tabs]"), [
        { key: "a", label: "证书审核", render: bd => { t = table(bd, { rowKey: "id", dataFn: all, selectable: true,
          filters: [{ key: "q", placeholder: "姓名 / 班级 / 证书", match: (r, v) => (r.name + r.cls + r.cert).includes(v), width: 160 }, { key: "cert", label: "证书", type: "select", options: CERTS.map(c => c.name), width: 160 }, { key: "status", label: "状态", type: "select", options: Object.keys(CT_ST).map(k => ({ value: k, label: CT_ST[k][0] })), width: 100 }, { key: "dept", label: "专业部", type: "select", options: deptOpts, width: 140 }],
          batchActions: [{ text: "批量通过", icon: "checkbox-multiple-line", onClick: (rows, api) => { const x = rows.filter(r => r.status === "pending"); decide(x, true); toast(`已通过 ${x.length} 本`, "ok"); api.clearSelection(); } }],
          columns: [{ title: "学生", render: r => `<b>${esc(r.name)}</b><div class="muted" style="font-size:12px;">${esc(r.cls)}</div>` }, { title: "证书名称", render: r => esc(r.cert) }, { title: "等级", render: r => tag(r.level, "brand") }, { title: "评价组织", render: r => `<div class="ellipsis muted" style="max-width:200px;">${esc(r.org)}</div>` }, { title: "考核日期", render: r => `<span class="num">${r.examDate}</span>` }, { title: "提交时间", render: r => `<span class="num">${r.submit.slice(5)}</span>` }, { title: "状态", render: r => tag(CT_ST[r.status][0], CT_ST[r.status][1]) }, { title: "操作", cls: "c-ops", render: r => ops([{ op: "v", text: r.status === "pending" ? "审核" : "查看" }]) }],
          onRowClick: open, onOp: (o, r) => open(r) }); } },
        { key: "c", label: "证书目录", render: bd => { bd.innerHTML = `<div class="grid" style="grid-template-columns:minmax(0,2fr) minmax(0,1fr);align-items:start;margin-top:12px;"><div data-ct></div>${card("各专业部持证率", chart.hbar({ items: DEPTS.map((d, i) => { const v = +(SCHOOL.certRate + [4.1, 1.8, -2.6, 0.9, -3.4][i]).toFixed(1); return { label: d.short, value: v, display: v + "%" }; }), max: 100 }))}</div>`;
          table(bd.querySelector("[data-ct]"), { rowKey: "id", data: PC.scopeFilter(CERTS), pageSize: 10, columns: [{ title: "证书名称", render: r => `<b>${esc(r.name)}</b>` }, { title: "等级", render: r => tag(r.level, "brand") }, { title: "评价组织", render: r => `<span class="muted">${esc(r.org)}</span>` }, { title: "试点专业部", key: "dept" }, { title: "校内考核站点", align: "center", render: r => `<span class="num">${r.sites}</span>` }, { title: "累计持证", align: "center", render: r => `<span class="num">${r.holders}</span>` }] }); } }
      ]);
      const f = [{ key: "students", label: "获证学生", type: "select", multiple: true, full: true, required: true, options: PC.scopeFilter(STUDENTS).map(s => ({ value: s.no, label: `${s.name} · ${s.no} · ${s.cls}` })), placeholder: "搜索姓名 / 学号 / 班级，可多选学生批量登记" }, { key: "cert", label: "证书", type: "select", required: true, options: CERTS.map(c => `${c.name}（${c.level}）`) }, { key: "certNo", label: "证书编号前缀", type: "input", required: true, value: "2026441600" }, { key: "examDate", label: "考核日期", type: "date", required: true, value: fmtDate(DATA.TODAY) }, { key: "file", label: "证书扫描件", type: "upload", full: true }];
      UI.on(el, "click", "[data-new]", () => drawer({ title: "登记 1+X 证书（支持多选学生）", width: 760, body: form(f), footer: [{ text: "取消" }, { text: "提交", type: "primary", onClick: dd => { const v = readForm(dd.body, f); if (!v) return false; const c = CERTS.find(x => v.cert.startsWith(x.name)) || CERTS[0]; const nos = Array.isArray(v.students) ? v.students : [v.students]; nos.forEach((no, idx) => { const s = STUDENTS.find(x => x.no === no); if (!s) return; APPS.unshift({ id: STORE.seq("XZ2026"), no: s.no, name: s.name, cls: s.cls, dept: s.dept, cert: c.name, level: c.level, org: c.org, certNo: nos.length > 1 ? `${v.certNo}${pad(idx + 1)}` : v.certNo, examDate: v.examDate, score: "", submit: nowStr(), status: "pending", reason: "" }); }); STORE.log(ME, "登记 1+X 证书", `${nos.length} 人 · ${c.name}`); toast(`已登记 ${nos.length} 名学生证书，进入待审核`, "ok"); renderKpi(); t && t.reload(); } }] }));
      UI.on(el, "click", "[data-exp]", () => exp("1+X 证书台账"));
    }
  });

  // ---------- 技能竞赛 ----------
  const LV_TONE = { "国赛": "accent", "省赛": "brand", "市赛": "", "校赛": "" };
  const CONTESTS = (() => { const rng = makeRng(1300); return [
    ["数控车加工", "智能制造专业部"], ["工业机器人系统集成", "智能制造专业部"], ["机电一体化设备组装与调试", "智能制造专业部"], ["网络建设与运维", "电子信息专业部"], ["电子产品设计及制作", "电子信息专业部"], ["无人机组装与调试", "电子信息专业部"], ["汽车机电维修", "交通旅游专业部"], ["新能源汽车维修", "交通旅游专业部"], ["中餐烹饪", "交通旅游专业部"], ["电子商务运营", "商务管理专业部"], ["直播电商", "商务管理专业部"], ["会计技能", "商务管理专业部"], ["幼儿教育技能", "艺术教育专业部"], ["服装设计与工艺", "艺术教育专业部"]
  ].map(([name, dept], i) => { const level = rng.weighted([["省赛", 5], ["市赛", 4], ["国赛", 1]]); const st = i < 5 ? "备赛中" : i < 7 ? "报名中" : "已结束"; return { id: "JS" + pad(i + 1), name, dept, level, organizer: level === "国赛" ? "教育部等" : level === "省赛" ? "广东省教育厅" : "河源市教育局", date: st === "已结束" ? fmtDate(daysAgo(rng.int(20, 200))) : fmtDate(daysAgo(-rng.int(10, 120))), coach: tname(rng), team: rng.int(2, 6), status: st, result: st === "已结束" ? rng.pick(["一等奖", "二等奖", "三等奖", "优胜奖"]) : "" }; }); })();
  const TEAMS = CONTESTS.map((c, i) => { const rng = makeRng(1400 + i); const lab = DOMAIN.LABS.find(l => l.dept === c.dept) || DOMAIN.LABS[0]; return { id: "XL" + pad(i + 1), name: `${c.name}训练队`, contest: c.name, dept: c.dept, coach: c.coach, members: [...Array(c.team + rng.int(1, 3))].map(() => ({ name: maskName(genName(rng)), cls: rng.pick(CLASSES.filter(x => x.dept === c.dept)).name })), lab: `${lab.code} ${lab.name}`, hours: rng.int(8, 20), status: c.status === "已结束" ? "常规训练" : "集训中", logs: [...Array(4)].map((_, k) => ({ time: fmtDate(daysAgo(k * 3 + 1, 19, 0), true), text: rng.pick(["完成模拟赛一轮，平均用时缩短 6 分钟", "企业工程师入校指导", "专项训练：工艺卡编制与质检", "安全规范考核，全员通过", "阶段测评，排名前 3 进入正式队"]) })) }; });
  if (TEAMS[0]) TEAMS[0].members.unshift({ name: "陈*豪", cls: PERSONS.student.cls });
  const AWARDS = (() => { const rng = makeRng(1500); const out = []; for (let i = 0; i < 18; i++) { const c = rng.pick(CONTESTS); const level = i < 2 ? "省赛" : rng.pick(["省赛", "市赛", "市赛", "国赛", "校赛"]); out.push({ id: "HJ" + (2026120 - i), contest: c.name, dept: c.dept, level, award: rng.pick(["一等奖", "二等奖", "二等奖", "三等奖", "三等奖"]), students: [...Array(rng.int(1, 3))].map(() => maskName(genName(rng))).join("、"), cls: rng.pick(CLASSES.filter(x => x.dept === c.dept)).name, coach: c.coach, date: fmtDate(daysAgo(rng.int(10, 300))), moral: level !== "校赛" }); } return out.sort((a, b) => b.date.localeCompare(a.date)); })();
  PC.page("edu/contest", {
    render(el) {
      el.innerHTML = `${PC.header({ title: "技能竞赛", desc: "统筹赛项报名、训练队集训与获奖登记；市级及以上获奖按德育细则加分并写入一人一档", actions: `<button class="btn" data-exp>${icon("download-2-line")}导出</button><button class="btn primary" data-award>${icon("trophy-line")}登记获奖</button>` })}<div data-kpi></div><div class="card" data-tabs style="padding:0 16px 12px;"></div>`;
      const renderKpi = () => { const aw = PC.scopeFilter(AWARDS); el.querySelector("[data-kpi]").innerHTML = kpis([
        { label: "本学年赛项", value: PC.scopeFilter(CONTESTS).length, unit: "项", icon: "flag-line" },
        { label: "集训中队伍", value: PC.scopeFilter(TEAMS).filter(t => t.status === "集训中").length, unit: "支", icon: "team-line" },
        { label: "获奖总数", value: aw.length, unit: "项", icon: "trophy-line" },
        { label: "省级及以上", value: aw.filter(a => ["省赛", "国赛"].includes(a.level)).length, unit: "项", icon: "award-line", tone: "warn" }
      ], 4); };
      renderKpi();
      let ct, tt, at;
      const tabs = UI.tabs(el.querySelector("[data-tabs]"), [
        { key: "c", label: "赛项", render: bd => { ct = table(bd, { rowKey: "id", dataFn: () => PC.scopeFilter(CONTESTS),
          filters: [{ key: "q", placeholder: "赛项名称", match: (r, v) => r.name.includes(v), width: 150 }, { key: "level", label: "级别", type: "select", options: ["国赛", "省赛", "市赛"], width: 90 }, { key: "status", label: "状态", type: "select", options: ["报名中", "备赛中", "已结束"], width: 100 }, { key: "dept", label: "专业部", type: "select", options: deptOpts, width: 140 }],
          columns: [{ title: "赛项", render: r => `<b>${esc(r.name)}</b>` }, { title: "级别", render: r => tag(r.level, LV_TONE[r.level]) }, { title: "主办", key: "organizer" }, { title: "专业部", key: "dept" }, { title: "比赛日期", render: r => `<span class="num">${r.date}</span>` }, { title: "指导教师", key: "coach" }, { title: "参赛人数", align: "center", render: r => `<span class="num">${r.team}</span>` }, { title: "状态", render: r => tag(r.status, r.status === "已结束" ? "" : r.status === "备赛中" ? "brand" : "accent") }, { title: "成绩", render: r => r.result ? tag(r.result, r.result === "一等奖" ? "accent" : "ok") : `<span class="muted">—</span>` }],
          onRowClick: r => { const tm = TEAMS.find(x => x.contest === r.name); drawer({ title: `赛项 · ${r.name}`, width: 760, body: `${desc([["级别", tag(r.level, LV_TONE[r.level])], ["主办单位", esc(r.organizer)], ["比赛日期", r.date], ["专业部", esc(r.dept)], ["指导教师", esc(r.coach)], ["状态", esc(r.status)]])}<div class="mt12">${card("参赛队员", tm ? `<table class="tbl"><thead><tr><th>姓名</th><th>班级</th><th>角色</th></tr></thead><tbody>${tm.members.map((m, i) => `<tr><td>${esc(m.name)}</td><td>${esc(m.cls)}</td><td>${i < r.team ? "正式队员" : "替补"}</td></tr>`).join("")}</tbody></table>` : UI.empty(), "", true)}</div><div class="mt12">${card("训练记录", tm ? timeline(tm.logs) : UI.empty())}</div>`, footer: r.status === "报名中" ? [{ text: "关闭" }, { text: "提交报名", type: "primary", onClick: () => { r.status = "备赛中"; STORE.log(ME, "提交竞赛报名", r.name); toast("已提交报名，状态转为备赛中", "ok"); ct.reload(); renderKpi(); } }] : [{ text: "关闭" }] }); } }); } },
        { key: "t", label: "训练队", render: bd => { tt = table(bd, { rowKey: "id", dataFn: () => PC.scopeFilter(TEAMS),
          filters: [{ key: "q", placeholder: "队伍 / 教练", match: (r, v) => (r.name + r.coach).includes(v), width: 150 }, { key: "dept", label: "专业部", type: "select", options: deptOpts, width: 140 }],
          columns: [{ title: "训练队", render: r => `<b>${esc(r.name)}</b>` }, { title: "教练", key: "coach" }, { title: "队员", align: "center", render: r => `<span class="num">${r.members.length}</span>` }, { title: "训练场地", key: "lab" }, { title: "周训练时长", align: "center", render: r => `<span class="num">${r.hours} h</span>` }, { title: "状态", render: r => tag(r.status, r.status === "集训中" ? "brand" : "") }, { title: "操作", cls: "c-ops", render: r => ops([{ op: "log", text: "记训练" }]) }],
          onRowClick: r => drawer({ title: r.name, width: 760, body: `${desc([["对应赛项", esc(r.contest)], ["教练", esc(r.coach)], ["训练场地", esc(r.lab)], ["周训练时长", r.hours + " 小时"]])}<div class="mt12">${card("队员", `<div class="row wrap" style="gap:10px;">${r.members.map(m => tag(`${m.name} · ${m.cls}`)).join("")}</div>`)}</div><div class="mt12">${card("训练记录", timeline(r.logs))}</div>` }),
          onOp: (o, r) => { const f = [{ key: "text", label: "训练内容", type: "textarea", required: true, full: true }]; modal({ title: `登记训练 · ${r.name}`, body: form(f), footer: [{ text: "取消" }, { text: "保存", type: "primary", onClick: m => { const v = readForm(m.body, f); if (!v) return false; r.logs.unshift({ time: nowStr(), text: esc(v.text) }); STORE.log(ME, "登记竞赛训练", r.name); toast("已登记训练记录", "ok"); } }] }); } }); } },
        { key: "a", label: "获奖登记", render: bd => { at = table(bd, { rowKey: "id", dataFn: () => PC.scopeFilter(AWARDS),
          filters: [{ key: "q", placeholder: "学生 / 赛项", match: (r, v) => (r.students + r.contest).includes(v), width: 150 }, { key: "level", label: "级别", type: "select", options: ["国赛", "省赛", "市赛", "校赛"], width: 90 }, { key: "award", label: "奖项", type: "select", options: ["一等奖", "二等奖", "三等奖"], width: 100 }],
          columns: [{ title: "获奖学生", render: r => `<b>${esc(r.students)}</b>` }, { title: "班级", key: "cls" }, { title: "赛项", key: "contest" }, { title: "级别", render: r => tag(r.level, LV_TONE[r.level]) }, { title: "奖项", render: r => tag(r.award, r.award === "一等奖" ? "accent" : "ok") }, { title: "指导教师", key: "coach" }, { title: "获奖日期", render: r => `<span class="num">${r.date}</span>` }, { title: "德育加分", render: r => r.moral ? tag("已同步 +10", "ok") : `<span class="muted">—</span>` }] }); } }
      ]);
      const f = [{ key: "students", label: "获奖学生", type: "select", multiple: true, full: true, required: true, options: PC.scopeFilter(STUDENTS).map(s => ({ value: s.no, label: `${s.name} · ${s.no} · ${s.cls}` })), placeholder: "搜索姓名 / 学号 / 班级，可多选团队参赛学生" }, { key: "coach", label: "指导教师", type: "select", multiple: true, joinSep: "、", required: true, full: true, options: TEACHERS.map(t => ({ value: t.name, label: `${t.name} · ${t.org} · ${t.post}` })), placeholder: "搜索并多选指导教师" }, { key: "contest", label: "赛项", type: "select", required: true, options: CONTESTS.map(c => c.name) }, { key: "level", label: "级别", type: "select", options: ["国赛", "省赛", "市赛", "校赛"], value: "市赛" }, { key: "award", label: "奖项", type: "select", options: ["一等奖", "二等奖", "三等奖", "优胜奖"] }, { key: "date", label: "获奖日期", type: "date", required: true, value: fmtDate(DATA.TODAY) }, { key: "file", label: "获奖证书", type: "upload", full: true }];
      UI.on(el, "click", "[data-award]", () => drawer({ title: "登记获奖（支持搜索多选学生与指导教师）", width: 760, body: form(f), footer: [{ text: "取消" }, { text: "保存", type: "primary", onClick: dd => { const v = readForm(dd.body, f); if (!v) return false; const nos = Array.isArray(v.students) ? v.students : [v.students]; const stus = nos.map(no => STUDENTS.find(x => x.no === no)).filter(Boolean); const firstCls = stus[0] ? stus[0].cls : (scopedClasses()[0] ? scopedClasses()[0].name : CLASSES[0].name); const names = stus.map(s => s.name).join("、"); const r = { id: STORE.seq("HJ"), contest: v.contest, dept: clsDept(firstCls), level: v.level, award: v.award, students: names, cls: firstCls, coach: v.coach, date: v.date, moral: v.level !== "校赛" }; AWARDS.unshift(r); STORE.log(ME, "登记竞赛获奖", `${names} ${v.contest} ${v.level}${v.award}`); if (r.moral) { stus.forEach(s => { const m = { id: STORE.seq("DY2026"), no: s.no, name: s.name, cls: s.cls, dept: s.dept, ruleId: "R11", cat: "奖励", item: `${v.level}${v.contest}${v.award}`, points: 10, by: "教务科", time: nowStr(), evidence: true }; DOMAIN.MORAL_RECORDS.unshift(m); STORE.emit("moral:add", { record: m }); }); } toast(r.moral ? `已为 ${stus.length} 名学生登记获奖并按德育细则加 10 分` : "已登记获奖", "ok"); renderKpi(); tabs.show("a"); } }] }));
      UI.on(el, "click", "[data-exp]", () => exp("技能竞赛获奖台账"));
    }
  });

  // =========================================================
  // 课程管理（对照需求书第 1 项：课程管理模块 — 自动关联授课教师并与课表/教师档案双向同步）
  // =========================================================
  PC.page("edu/course", {
    render(el) {
      const scopedCourses = () => PC.scope.level === "dept"
        ? COURSES.filter(c => c.dept === PC.scope.dept || c.dept === "全校公共")
        : COURSES;
      el.innerHTML = `${PC.header({ title: "课程管理", desc: `${SCHOOL.term} · 维护课程标准库并自动关联每门课程的授课教师团队（与教师档案、班级排课及成绩任务双向同步）`, actions: `<button class="btn" data-go-tt>${icon("calendar-schedule-line")}去班级课表排课</button><button class="btn" data-import>${icon("file-excel-2-line")}Excel 导入</button><button class="btn" data-exp>${icon("download-2-line")}导出课程库</button><button class="btn primary" data-add>${icon("add-line")}新增课程</button>` })}<div data-kpi></div><div class="card" data-tbl></div>`;
      const renderKpi = () => {
        const L = scopedCourses();
        const linkedCourses = L.filter(c => c.teachers && c.teachers.length).length;
        const uniqTeachers = new Set(L.flatMap(c => c.teachers || [])).size;
        el.querySelector("[data-kpi]").innerHTML = kpis([
          { label: "开设课程总数", value: L.length, unit: "门", icon: "book-open-line", foot: `开课中 ${L.filter(c => c.status === "开课中").length} 门` },
          { label: "已关联授课老师", value: `${linkedCourses}/${L.length}`, unit: "门", icon: "user-star-line", foot: `覆盖授课教师 ${uniqTeachers} 位（100% 关联）` },
          { label: "专业核心课", value: L.filter(c => c.cat === "专业核心课").length, unit: "门", icon: "bookmark-line", foot: `公共基础课 ${L.filter(c => c.cat === "公共基础课").length} 门` },
          { label: "专业实训课", value: L.filter(c => c.cat === "专业实训课").length, unit: "门", icon: "settings-5-line", foot: "与实训教学排期衔接" }
        ], 4);
      };
      renderKpi();
      const t = table(el.querySelector("[data-tbl]"), {
        rowKey: "id", pageSize: 12, dataFn: scopedCourses,
        filters: [
          { key: "q", placeholder: "课程编码 / 名称 / 授课老师 / 教材", width: 220, match: (r, v) => (r.id + r.name + (r.teachers || []).join("、") + r.book).includes(v) },
          { key: "teacher", label: "授课老师", type: "select", options: [...new Set(scopedCourses().flatMap(c => c.teachers || []))], width: 130, match: (r, v) => (r.teachers || []).includes(v) },
          { key: "cat", label: "类别", type: "select", options: ["公共基础课", "专业核心课", "专业实训课"], width: 120 },
          { key: "dept", label: "开课部门", type: "select", options: ["全校公共"].concat(deptOpts), width: 145 }
        ],
        columns: [
          { title: "课程编码", width: 82, render: r => `<span class="num">${r.id}</span>` },
          { title: "课程名称", render: r => `<b>${esc(r.name)}</b>` },
          { title: "类别", width: 98, render: r => tag(r.cat, r.cat === "专业实训课" ? "accent" : r.cat === "专业核心课" ? "brand" : "") },
          { title: "归属专业部", width: 128, render: r => esc(r.dept) },
          {
            title: "关联授课老师", width: 210,
            render: r => {
              const list = r.teachers && r.teachers.length ? r.teachers : autoMatchTeachers(r.name, r.dept, 2);
              return `<div style="display:flex;flex-wrap:wrap;gap:4px;align-items:center;">${list.map((tn, idx) => tag(idx === 0 ? `${tn}·主讲` : tn, idx === 0 ? "brand" : "")).join("")}</div>`;
            }
          },
          { title: "学时 / 学分", width: 88, align: "right", render: r => `<span class="num">${r.hours} / ${r.credit}</span>` },
          { title: "选用教材", render: r => `<span class="muted ellipsis" style="max-width:170px;display:inline-block;">${esc(r.book)}</span>` },
          { title: "状态", width: 76, render: r => tag(r.status, r.status === "开课中" ? "ok" : "warn") },
          { title: "操作", cls: "c-ops", render: () => ops([{ op: "edit", text: "编辑/配师" }, { op: "tt", text: "看课表" }]) }
        ],
        onRowClick: r => openCourse(r),
        onOp: (op, r) => op === "tt" ? PC.go("edu/timetable") : openCourse(r)
      });
      function openCourse(r) {
        const allowD = PC.scope.level === "school" ? ["全校公共"].concat(deptOpts) : PC.perm.allowedDepts().map(d => d.name);
        const initDept = r ? r.dept : allowD[0];
        const initTeachers = r && r.teachers && r.teachers.length ? r.teachers : autoMatchTeachers(r ? r.name : "", initDept, 2);
        const fs = [
          { key: "name", label: "课程名称", required: true, value: r ? r.name : "" },
          { key: "cat", label: "课程类别", type: "select", required: true, options: ["公共基础课", "专业核心课", "专业实训课"], value: r ? r.cat : "专业核心课" },
          { key: "dept", label: "归属专业部（切换自动推荐教师）", type: "select", required: true, options: allowD, value: initDept },
          { key: "status", label: "开课状态", type: "select", options: ["开课中", "待排课", "已停开"], value: r ? r.status : "开课中" },
          { key: "hours", label: "总学时", type: "number", required: true, value: r ? r.hours : 64 },
          { key: "credit", label: "学分", type: "number", required: true, value: r ? r.credit : 4 },
          { key: "teachers", label: "关联授课老师（可搜索多选，首位为主讲教师）", type: "select", multiple: true, required: true, full: true, options: teacherOptions(), value: initTeachers, placeholder: "搜索姓名或专业部，多选本课程授课教师团队" },
          { key: "book", label: "选用教材", full: true, value: r ? r.book : "" }
        ];
        const dr = drawer({
          title: r ? `编辑课程与关联教师 · ${r.id}` : "新增课程（自动关联授课教师）", width: 660,
          body: `<div style="margin-bottom:12px;padding:9px 12px;border-radius:6px;background:var(--brand-50);border:1px solid var(--brand-100);font-size:12.5px;color:var(--brand-deep);display:flex;align-items:center;justify-content:space-between;gap:8px;">
            <span>${icon("user-star-line")} 每门课程自动关联本专业部授课教师（首位为主讲），保存后实时同步至「教师管理」与「班级排课」默认教师。</span>
            <button type="button" class="btn sm" data-auto-match>按专业部重新匹配</button>
          </div>${form(fs)}`,
          footer: [{ text: "取消" }, { text: "保存", type: "primary", onClick: d => {
            const v = readForm(d.body, fs); if (!v) return false;
            if (PC.scope.level !== "school") { const de = PC.perm.allowDept(v.dept); if (de) { toast(de, "danger"); return false; } }
            v.hours = +v.hours; v.credit = +v.credit;
            v.teachers = Array.isArray(v.teachers) && v.teachers.length ? v.teachers : autoMatchTeachers(v.name, v.dept, 2);
            if (r) {
              Object.assign(r, v);
              STORE.log(ME, "编辑课程及授课教师", `${r.id} ${r.name}（${r.teachers.join("、")}）`);
            } else {
              const id = "KC" + pad(COURSES.length + 1);
              COURSES.unshift({ id, term: SCHOOL.term, ...v });
              STORE.log(ME, "新增课程并关联教师", `${id} ${v.name}（${v.teachers.join("、")}）`);
            }
            syncCoursesToTeachers();
            toast(`课程已保存，已关联授课老师：${v.teachers.join("、")}`, "ok");
            t.reload(); renderKpi();
          } }]
        });
        const deptSel = dr.body.querySelector("select[name='dept']");
        const nameIn = dr.body.querySelector("input[name='name']");
        const tSel = dr.body.querySelector("select[name='teachers']");
        const rematch = () => {
          if (!deptSel || !tSel) return;
          const picked = autoMatchTeachers(nameIn ? nameIn.value.trim() : "", deptSel.value, 2);
          UI.setValues(tSel, picked, false);
          toast(`已按「${deptSel.value}」自动关联教师：${picked.join("、")}`, "info");
        };
        if (!r && deptSel) deptSel.addEventListener("change", rematch);
        const autoBtn = dr.body.querySelector("[data-auto-match]");
        if (autoBtn) autoBtn.onclick = rematch;
      }
      UI.on(el, "click", "[data-go-tt]", () => PC.go("edu/timetable"));
      UI.on(el, "click", "[data-add]", () => openCourse(null));
      UI.on(el, "click", "[data-import]", () => {
        const CATS = ["公共基础课", "专业核心课", "专业实训课"];
        const deptsAll = ["全校公共"].concat(deptOpts);
        const allowD = PC.scope.level === "school" ? deptsAll : PC.perm.allowedDepts().map(d => d.name);
        const myDept = allowD[0] || deptOpts[0];
        const outDept = deptOpts.find(d => d !== myDept);
        const cols = [
          { key: "name", label: "课程名称", required: true, width: 155, note: "课程全称，不可重复", example: "智能制造检测技术" },
          { key: "cat", label: "课程类别", required: true, width: 105, note: CATS.join(" / "), example: "专业核心课" },
          { key: "dept", label: "归属专业部", required: true, width: 135, note: allowD.join(" / "), example: myDept },
          { key: "teachers", label: "授课老师（留空自动匹配）", width: 145, note: "多人用顿号隔开；留空将按归属专业部自动关联", example: "陈*华、陈*强" },
          { key: "hours", label: "总学时", required: true, width: 75, note: "正整数，如 64", example: "64" },
          { key: "credit", label: "学分", required: true, width: 65, note: "数字，如 4", example: "4" },
          { key: "book", label: "选用教材", width: 170, note: "国家规划教材或校本教材名称", example: "国家规划教材《智能制造检测技术》" },
          { key: "status", label: "开课状态", width: 85, note: "开课中 / 待排课 / 已停开，默认开课中", example: "开课中" }
        ];
        UI.excelImport({
          title: "Excel 批量导入课程标准（自动关联授课老师）",
          fileName: "课程标准导入模板",
          scopeSubject: "课程目录",
          desc: "支持批量导入课程目录；若「授课老师」列未填写，系统将按归属专业部自动匹配关联授课教师。",
          columns: cols,
          templateSamples: [
            { name: "智能制造检测技术", cat: "专业核心课", dept: myDept, teachers: "陈*华、李*文", hours: "64", credit: "4", book: "国家规划教材《智能制造检测技术》", status: "开课中" },
            { name: "专业综合岗位实训", cat: "专业实训课", dept: myDept, teachers: "", hours: "96", credit: "5", book: "校企共建活页教材《专业综合岗位实训》", status: "待排课" }
          ],
          demoFileName: "2026秋_新增专业课程目录.xlsx",
          demoRows: () => [
            { name: "智能制造检测技术", cat: "专业核心课", dept: myDept, teachers: "陈*华、李*文", hours: "64", credit: "4", book: "国家规划教材《智能制造检测技术》", status: "开课中" },
            { name: "专业综合岗位实训", cat: "专业实训课", dept: myDept, teachers: "", hours: "96", credit: "5", book: "校企共建教材《专业综合岗位实训》", status: "待排课" },
            { name: "跨境电商实务", cat: "专业核心课", dept: PC.scope.level === "school" ? "商务管理专业部" : (outDept || myDept), teachers: "", hours: "64", credit: "4", book: "国家规划教材《跨境电商实务》", status: "开课中" },
            { name: "AI 办公应用基础", cat: "公共基础课", dept: PC.scope.level === "school" ? "全校公共" : myDept, teachers: "", hours: "36", credit: "2", book: "校本教材《AI 办公应用基础》", status: "开课中" },
            { name: "异常课时测试课", cat: "未知分类", dept: myDept, teachers: "", hours: "-10", credit: "3", book: "", status: "开课中" }
          ],
          validate(r, { seen }) {
            const errs = [];
            if (r.name) {
              if (COURSES.some(c => c.name === r.name)) errs.push("课程名称已存在");
              else if (seen.has(r.name)) errs.push("表内课程名称重复");
              else seen.add(r.name);
            }
            if (r.cat && !CATS.includes(r.cat)) errs.push(`类别须为：${CATS.join("/")}`);
            if (r.dept) {
              if (!deptsAll.includes(r.dept)) errs.push("归属专业部不在组织目录中");
              else if (PC.scope.level !== "school") { const de = PC.perm.allowDept(r.dept); if (de) errs.push(de); }
            }
            if (r.hours && (isNaN(+r.hours) || +r.hours <= 0)) errs.push("总学时须为正数");
            if (r.credit && (isNaN(+r.credit) || +r.credit <= 0)) errs.push("学分须为正数");
            return errs;
          },
          onTemplateDownload: fn => STORE.log(ME, "下载课程导入模板", fn),
          onCommit(validRows, { fileName, badCount }) {
            validRows.forEach(r => {
              const id = "KC" + pad(COURSES.length + 1);
              const parsedT = String(r.teachers || "").split(/[、,，;；]+/).map(s => s.trim()).filter(Boolean);
              const teachers = parsedT.length ? parsedT : autoMatchTeachers(r.name, r.dept, 2);
              COURSES.unshift({ id, name: r.name, cat: r.cat, dept: r.dept, teachers, hours: +r.hours, credit: +r.credit, term: SCHOOL.term, book: r.book || `校本教材《${r.name}》`, status: ["开课中", "待排课", "已停开"].includes(r.status) ? r.status : "开课中" });
            });
            syncCoursesToTeachers();
            STORE.log(ME, "Excel 批量导入课程", `${validRows.length} 门（${fileName}，已自动关联授课教师）`);
            t.reload(); renderKpi();
            return `已导入 ${validRows.length} 门课程并自动关联授课老师${badCount ? `，跳过 ${badCount} 条异常` : ""}`;
          }
        });
      });
      UI.on(el, "click", "[data-exp]", () => exp("课程标准与授课教师关联目录"));
    }
  });

  // =========================================================
  // 教师管理（对照需求书第 1 项：教师管理模块 — 与课程管理双向同步）
  // =========================================================

  PC.page("edu/teacher", {
    render(el) {
      const TITLES = ["高级讲师", "讲师", "助理讲师", "高级实习指导教师", "高级工程师"];
      const POSTS = ["任课教师", "班主任", "行政"];
      const T_STATUS = ["在岗", "外派研修", "请假", "离职"];
      const T_ST_TONE = { "在岗": "ok", "外派研修": "brand", "请假": "warn", "离职": "danger" };
      const teacherExportCols = [
        { key: "no", label: "工号", width: 100 }, { key: "name", label: "姓名", width: 90 },
        { key: "gender", label: "性别", width: 65 }, { key: "dept", label: "所属科室/专业部", width: 150 },
        { key: "post", label: "岗位", width: 90 }, { key: "title", label: "职称", width: 120 },
        { key: "dual", label: "双师型", width: 80, get: r => r.dual ? "是" : "否" },
        { key: "courses", label: "任教课程", width: 200 }, { key: "weekHours", label: "周课时", width: 75 },
        { key: "evalScore", label: "评教均分", width: 85 }, { key: "phone", label: "联系电话", width: 120 },
        { key: "status", label: "状态", width: 80, get: r => r.status || "在岗" }
      ];
      const scopedTeachers = () => PC.scope.level === "dept"
        ? TEACHER_ROWS.filter(t => t.dept === PC.scope.dept || t.teachDept === PC.scope.dept)
        : TEACHER_ROWS;
      const allowDepts = () => PC.scope.level === "school"
        ? deptOpts.concat(["教务科", "学生科", "招生与就业指导科", "党政办公室", "总务科", "财务科", "信息中心"])
        : PC.perm.allowedDepts().map(d => d.name);

      el.innerHTML = `${PC.header({ title: "教师管理", desc: "统一维护教职工业务档案、职称与双师型认定、任课安排、周课时统计及教学评价汇总；支持单个与批量修改、删除及 Excel 导入导出", actions: `<button class="btn" data-import>${icon("file-excel-2-line")}Excel 导入</button><button class="btn" data-exp>${icon("download-2-line")}导出 Excel</button><button class="btn primary" data-add>${icon("user-add-line")}新增教师</button>` })}<div data-kpi></div><div class="card" data-tbl></div>`;
      const renderKpi = () => {
        const L = scopedTeachers();
        const dualN = L.filter(t => t.dual).length;
        const avgEval = L.length ? (L.reduce((s, t) => s + t.evalScore, 0) / L.length).toFixed(1) : "0.0";
        el.querySelector("[data-kpi]").innerHTML = kpis([
          { label: "教职工总数", value: L.length, unit: "人", icon: "team-line", foot: `全校编制口径 ${PC.scopeNum(SCHOOL.teachers, L.length)} 人` },
          { label: "“双师型”教师占比", value: L.length ? DATA.pct(dualN, L.length) : "0.0", unit: "%", icon: "award-line", foot: `双师型 ${dualN} 人` },
          { label: "班主任岗位", value: L.filter(t => t.post === "班主任").length, unit: "人", icon: "user-star-line", foot: `全校口径 ${PC.scopeNum(SCHOOL.headTeachers, 1)} 人` },
          { label: "平均评教得分", value: avgEval, unit: "分", icon: "star-line", foot: "与教学评价模块联动" }
        ], 4);
      };
      renderKpi();

      function editTeacher(r) {
        const isNew = !r;
        const allowD = allowDepts();
        if (r && !allowD.includes(r.dept)) allowD.unshift(r.dept);
        const curCourses = r ? String(r.courses || "").split(/[、,，;；\s]+/).map(s => s.trim()).filter(Boolean) : [];
        const courseOpts = COURSES.map(c => ({ value: c.name, label: `${c.name} · ${c.dept}` }));
        curCourses.forEach(cn => { if (!courseOpts.some(o => o.value === cn)) courseOpts.unshift({ value: cn, label: cn }); });
        const fs = [
          ...(r ? [{ key: "no", label: "工号", type: "readonly", value: r.no }] : []),
          { key: "name", label: "教师姓名", required: true, value: r ? r.name : "" },
          { key: "gender", label: "性别", type: "radio", options: ["男", "女"], value: r ? (r.gender || "男") : "男" },
          { key: "dept", label: "所属专业部 / 科室", type: "select", required: true, options: allowD, value: r ? r.dept : allowD[0] },
          { key: "title", label: "职称", type: "select", required: true, options: TITLES, value: r ? (TITLES.includes(r.title) ? r.title : TITLES[0]) : TITLES[1] },
          { key: "post", label: "岗位类型", type: "select", required: true, options: POSTS, value: r ? (POSTS.includes(r.post) ? r.post : POSTS[0]) : POSTS[0] },
          { key: "dual", label: "双师型认定", type: "radio", options: ["是", "否"], value: r ? (r.dual ? "是" : "否") : "否" },
          { key: "phone", label: "联系电话", value: r ? (r.phone || "") : "138****" + pad(1000 + TEACHER_ROWS.length) },
          { key: "weekHours", label: "本学期周课时", type: "number", value: r ? r.weekHours : 14 },
          { key: "status", label: "在岗状态", type: "select", options: T_STATUS, value: r ? (r.status || "在岗") : "在岗" },
          { key: "courses", label: "任教课程（可搜索多选，自动联动课程管理）", type: "select", multiple: true, joinSep: "、", full: true, required: true, options: courseOpts, value: curCourses, placeholder: "搜索并多选该教师任教课程" }
        ];
        drawer({
          title: isNew ? "新增教师档案" : `编辑教师档案 · ${esc(r.name)}（${r.no}）`, width: 640, body: form(fs),
          footer: [{ text: "取消" }, {
            text: isNew ? "保存档案" : "保存修改", type: "primary", onClick: d => {
              const v = readForm(d.body, fs); if (!v) return false;
              if (PC.scope.level !== "school") { const de = PC.perm.allowDept(v.dept); if (de) { toast(de, "danger"); return false; } }
              if (isNew) {
                const no = "T2026" + pad(TEACHER_ROWS.length + 10);
                const masked = maskName(v.name);
                TEACHER_ROWS.unshift({
                  id: no, no, name: masked, gender: v.gender || "男", dept: v.dept,
                  teachDept: deptOpts.includes(v.dept) ? v.dept : deptOpts[0], title: v.title, post: v.post,
                  phone: v.phone || ("138****" + pad(1000 + TEACHER_ROWS.length)),
                  dual: v.dual === "是", courses: v.courses, cls: "", evalScore: 94.5,
                  weekHours: Math.max(0, +v.weekHours || 14), status: v.status || "在岗"
                });
                syncTeacherToCourses(masked, v.courses);
                STORE.log(ME, "新增教师档案", `${no} ${v.name}`);
                toast("教师档案已录入并自动关联至对应课程", "ok");
              } else {
                const oldName = r.name;
                const newName = v.name.includes("*") ? v.name : maskName(v.name);
                Object.assign(r, {
                  name: newName, gender: v.gender || r.gender, dept: v.dept,
                  teachDept: deptOpts.includes(v.dept) ? v.dept : r.teachDept,
                  title: v.title, post: v.post, dual: v.dual === "是",
                  phone: v.phone || r.phone, weekHours: Math.max(0, +v.weekHours || 0),
                  status: v.status || "在岗", courses: v.courses
                });
                replaceTeacherCourses(oldName, newName, v.courses);
                STORE.log(ME, "修改教师档案", `${r.no} ${r.name}`);
                toast(`已更新教师「${r.name}」档案并同步课程关联`, "ok");
              }
              t.reload(); renderKpi();
            }
          }]
        });
      }

      function deleteTeachers(rows, api) {
        if (!rows || !rows.length) return;
        if (PC.scope.level !== "school") {
          const bad = rows.find(r => PC.perm.allowDept(r.dept));
          if (bad) { toast(PC.perm.allowDept(bad.dept), "danger"); return; }
        }
        const preview = rows.slice(0, 5).map(r => `${r.name}（${r.no}）`).join("、") + (rows.length > 5 ? ` 等 ${rows.length} 人` : "");
        confirm(
          rows.length === 1
            ? `确定删除教师档案「${esc(preview)}」？删除后将同步解除该教师在课程管理中的授课关联。`
            : `确定批量删除选中的 ${rows.length} 名教师档案（${esc(preview)}）？删除后将同步解除对应课程授课关联。`,
          () => {
            const ids = new Set(rows.map(r => r.id));
            rows.forEach(r => removeTeacherFromCourses(r.name));
            for (let i = TEACHER_ROWS.length - 1; i >= 0; i--) {
              if (ids.has(TEACHER_ROWS[i].id)) TEACHER_ROWS.splice(i, 1);
            }
            STORE.log(ME, rows.length === 1 ? "删除教师档案" : "批量删除教师档案", preview);
            toast(`已删除 ${rows.length} 条教师档案`, "ok");
            api && api.clearSelection();
            t.reload(); renderKpi();
          },
          { danger: true, okText: rows.length === 1 ? "确认删除" : `批量删除（${rows.length}人）` }
        );
      }

      function batchEditTeachers(rows, api) {
        if (!rows || !rows.length) return;
        if (PC.scope.level !== "school") {
          const bad = rows.find(r => PC.perm.allowDept(r.dept));
          if (bad) { toast(PC.perm.allowDept(bad.dept), "danger"); return; }
        }
        const allowD = allowDepts();
        const KEEP = "__KEEP__";
        const fs = [
          { key: "dept", label: "调整所属专业部 / 科室", type: "select", options: [{ value: KEEP, label: "— 保持原部门不变 —" }, ...allowD.map(d => ({ value: d, label: d }))], value: KEEP },
          { key: "title", label: "调整职称", type: "select", options: [{ value: KEEP, label: "— 保持原职称不变 —" }, ...TITLES.map(x => ({ value: x, label: x }))], value: KEEP },
          { key: "post", label: "调整岗位类型", type: "select", options: [{ value: KEEP, label: "— 保持原岗位不变 —" }, ...POSTS.map(x => ({ value: x, label: x }))], value: KEEP },
          { key: "dual", label: "双师型认定", type: "select", options: [{ value: KEEP, label: "— 保持原认定不变 —" }, { value: "1", label: "认定为双师型" }, { value: "0", label: "取消双师型认定" }], value: KEEP },
          { key: "status", label: "调整在岗状态", type: "select", options: [{ value: KEEP, label: "— 保持原状态不变 —" }, ...T_STATUS.map(x => ({ value: x, label: x }))], value: KEEP },
          { key: "addCourses", label: "批量追加任教课程（留空则不追加）", type: "select", multiple: true, joinSep: "、", full: true, options: COURSES.map(c => ({ value: c.name, label: `${c.name} · ${c.dept}` })), placeholder: "可选：为所选教师统一追加授课课程" }
        ];
        modal({
          title: `批量修改教师档案（已选 ${rows.length} 人）`, width: 680,
          body: `<div class="muted" style="font-size:12.5px;margin-bottom:10px;">仅修改你选定的字段，保持「不变」的字段将保留每位教师原有信息。涉及人员：${esc(rows.slice(0, 6).map(r => r.name).join("、"))}${rows.length > 6 ? ` 等 ${rows.length} 人` : ""}</div>${form(fs)}`,
          footer: [{ text: "取消" }, {
            text: `应用至 ${rows.length} 名教师`, type: "primary", onClick: m => {
              const v = readForm(m.body, fs); if (!v) return false;
              const changes = [];
              if (v.dept !== KEEP) changes.push(`部门→${v.dept}`);
              if (v.title !== KEEP) changes.push(`职称→${v.title}`);
              if (v.post !== KEEP) changes.push(`岗位→${v.post}`);
              if (v.dual !== KEEP) changes.push(`双师型→${v.dual === "1" ? "是" : "否"}`);
              if (v.status !== KEEP) changes.push(`状态→${v.status}`);
              if (v.addCourses) changes.push(`追加课程→${v.addCourses}`);
              if (!changes.length) { toast("请至少选择一项需要批量修改的字段", "warn"); return false; }
              rows.forEach(r => {
                if (v.dept !== KEEP) { r.dept = v.dept; if (deptOpts.includes(v.dept)) r.teachDept = v.dept; }
                if (v.title !== KEEP) r.title = v.title;
                if (v.post !== KEEP) r.post = v.post;
                if (v.dual !== KEEP) r.dual = v.dual === "1";
                if (v.status !== KEEP) r.status = v.status;
                if (v.addCourses) {
                  const merged = [...new Set(String(r.courses || "").split(/[、,，;；\s]+/).concat(String(v.addCourses).split(/[、,，;；\s]+/)).map(s => s.trim()).filter(Boolean))].join("、");
                  r.courses = merged;
                  syncTeacherToCourses(r.name, merged);
                }
              });
              STORE.log(ME, "批量修改教师档案", `${rows.length} 人（${changes.join("；")}）`);
              toast(`已批量修改 ${rows.length} 名教师档案（${changes.join("；")}）`, "ok");
              api && api.clearSelection();
              t.reload(); renderKpi();
            }
          }]
        });
      }

      const t = table(el.querySelector("[data-tbl]"), {
        rowKey: "id", pageSize: 10, dataFn: scopedTeachers, selectable: true,
        filters: [
          { key: "q", placeholder: "工号 / 姓名 / 任教课程", width: 200, match: (r, v) => (r.no + r.name + r.courses).includes(v) },
          { key: "dept", label: "所属部门", type: "select", options: [...new Set(TEACHER_ROWS.map(x => x.dept))], width: 150 },
          { key: "dual", label: "双师型", type: "select", options: [{ value: "1", label: "是" }, { value: "0", label: "否" }], width: 90, match: (r, v) => (v === "1") === r.dual },
          { key: "status", label: "状态", type: "select", options: T_STATUS, width: 95, match: (r, v) => (r.status || "在岗") === v }
        ],
        batchActions: [
          { text: "批量修改", icon: "edit-box-line", onClick: (rows, api) => batchEditTeachers(rows, api) },
          { text: "批量删除", icon: "delete-bin-line", danger: true, onClick: (rows, api) => deleteTeachers(rows, api) },
          { text: "导出勾选 Excel", icon: "file-excel-2-line", onClick: (rows, api) => { UI.exportExcel({ fileName: "教职工师资名册（已勾选）", columns: teacherExportCols, rows, onExport: (fn, n) => STORE.log(ME, "Excel 导出教师名册", `${fn}（${n} 条）`) }); api.clearSelection(); } }
        ],
        columns: [
          { title: "工号", width: 92, render: r => `<span class="num">${r.no}</span>` },
          { title: "姓名", render: r => `<b>${esc(r.name)}</b>` },
          { title: "所属科室 / 专业部", render: r => esc(r.dept) },
          { title: "职称 / 岗位", render: r => `${esc(r.title)} <span class="muted">· ${esc(r.post)}</span>` },
          { title: "双师型", render: r => r.dual ? tag("双师型", "ok") : `<span class="muted">常规</span>` },
          { title: "任教课程", render: r => `<span class="ellipsis" style="max-width:170px;display:inline-block;" title="${esc(r.courses)}">${esc(r.courses)}</span>` },
          { title: "周课时", align: "right", render: r => `<span class="num">${r.weekHours} 节</span>` },
          { title: "状态", render: r => tag(r.status || "在岗", T_ST_TONE[r.status || "在岗"] || "ok") },
          { title: "操作", cls: "c-ops", render: () => ops([{ op: "view", text: "档案" }, { op: "edit", text: "编辑" }, { op: "del", text: "删除", danger: true }]) }
        ],
        onRowClick: r => openTeacher(r),
        onOp: (op, r) => op === "edit" ? editTeacher(r) : op === "del" ? deleteTeachers([r]) : openTeacher(r)
      });
      function openTeacher(r) {
        const d = drawer({
          title: `教师业务档案 · ${esc(r.name)}`, width: 660,
          body: `${desc([["工号", r.no], ["姓名", esc(r.name)], ["性别", r.gender], ["所属部门", esc(r.dept)], ["岗位类型", esc(r.post)], ["专业技术职称", esc(r.title)], ["双师型认定", r.dual ? tag("已认定双师型", "ok") : "未认定"], ["在岗状态", tag(r.status || "在岗", T_ST_TONE[r.status || "在岗"] || "ok")], ["联系电话", r.phone], ["任教课程", esc(r.courses), true], ["本学期周课时", r.weekHours + " 节"], ["学生评教均分", r.evalScore + " 分"]])}`,
          footer: [
            { text: "关闭" },
            { text: "删除档案", type: "danger", onClick: () => { d.close(); deleteTeachers([r]); } },
            { text: "编辑档案", onClick: () => { d.close(); editTeacher(r); } },
            { text: "查看评教明细", type: "primary", onClick: () => PC.go("edu/eval") }
          ]
        });
      }
      UI.on(el, "click", "[data-add]", () => editTeacher(null));
      UI.on(el, "click", "[data-import]", () => {
        const myDept = PC.scope.level === "school" ? deptOpts[0] : (PC.perm.allowedDepts()[0] || { name: deptOpts[0] }).name;
        const outDept = deptOpts.find(d => d !== myDept);
        const cols = [
          { key: "no", label: "工号", required: true, width: 100, note: "教职工唯一工号，如 T2026501", example: "T2026501" },
          { key: "name", label: "姓名", required: true, width: 85, note: "教师真实姓名", example: "林建国" },
          { key: "gender", label: "性别", required: true, width: 64, note: "男 / 女", example: "男" },
          { key: "dept", label: "所属部门", required: true, width: 140, note: PC.scope.level === "school" ? "专业部或行政科室名称" : `权限限定：仅限「${myDept}」`, example: myDept },
          { key: "title", label: "职称", required: true, width: 120, note: TITLES.join(" / "), example: "高级讲师" },
          { key: "post", label: "岗位", width: 90, note: "任课教师 / 班主任 / 行政，默认任课教师", example: "任课教师" },
          { key: "dual", label: "是否双师型", width: 85, note: "是 / 否", example: "是" },
          { key: "courses", label: "任教课程", required: true, width: 170, note: "多门课程用顿号隔开", example: "数控车削编程与加工、机械制图" },
          { key: "phone", label: "手机号", width: 115, note: "11位手机号", example: "13829306611" }
        ];
        UI.excelImport({
          title: "Excel 批量导入教师档案",
          fileName: "教师名册导入模板",
          scopeSubject: "教师档案",
          desc: "支持新入职教职工与外聘企业兼职教师批量入库，自动校验证件工号、部门权限与双师型资格。",
          columns: cols,
          templateSamples: [
            { no: "T2026501", name: "林建国", gender: "男", dept: myDept, title: "高级讲师", post: "任课教师", dual: "是", courses: "数控车削编程与加工、机械制图", phone: "13829306611" },
            { no: "T2026502", name: "曾晓琳", gender: "女", dept: myDept, title: "讲师", post: "班主任", dual: "是", courses: "专业核心课程", phone: "13829306612" }
          ],
          demoFileName: "2026秋_新入职教师名册.xlsx",
          demoRows: () => [
            { no: "T20265" + pad(TEACHER_ROWS.length + 1), name: "林建国", gender: "男", dept: myDept, title: "高级讲师", post: "任课教师", dual: "是", courses: "数控车削编程与加工、机械制图", phone: "13829306611" },
            { no: "T20265" + pad(TEACHER_ROWS.length + 2), name: "曾晓琳", gender: "女", dept: myDept, title: "讲师", post: "班主任", dual: "是", courses: "网店运营、电子商务基础", phone: "13829306612" },
            { no: "T20265" + pad(TEACHER_ROWS.length + 3), name: "黄俊杰", gender: "男", dept: PC.scope.level === "school" ? "电子信息专业部" : (outDept || myDept), title: "高级工程师", post: "任课教师", dual: "是", courses: "工业机器人编程、PLC 应用技术", phone: "13829306613" },
            { no: "T20265" + pad(TEACHER_ROWS.length + 4), name: "张校验", gender: "男", dept: myDept, title: "讲师", post: "任课教师", dual: "否", courses: "数学", phone: "138001" }
          ],
          validate(r, { seen }) {
            const errs = [];
            if (r.no) {
              if (TEACHER_ROWS.some(x => x.no === r.no)) errs.push("工号已存在");
              else if (seen.has(r.no)) errs.push("表内工号重复");
              else seen.add(r.no);
            }
            if (r.gender && !["男", "女"].includes(r.gender)) errs.push("性别须为男/女");
            if (r.dept && PC.scope.level !== "school") { const de = PC.perm.allowDept(r.dept); if (de) errs.push(de); }
            if (r.phone && !/^1\d{10}$/.test(r.phone)) errs.push("手机号须为11位数字");
            return errs;
          },
          onTemplateDownload: fn => STORE.log(ME, "下载教师导入模板", fn),
          onCommit(validRows, { fileName, badCount }) {
            validRows.forEach(r => {
              const ph = r.phone ? r.phone.replace(/^(\d{3})\d{4}(\d{4})$/, "$1****$2") : "138****0000";
              const masked = maskName(r.name);
              TEACHER_ROWS.unshift({
                id: r.no, no: r.no, name: masked, gender: r.gender || "男", dept: r.dept,
                teachDept: deptOpts.includes(r.dept) ? r.dept : deptOpts[0], title: r.title,
                post: r.post || "任课教师", phone: ph, dual: r.dual === "是" || r.title.includes("高级"),
                courses: r.courses, cls: "", evalScore: 94.0, weekHours: 14, status: "在岗"
              });
              syncTeacherToCourses(masked, r.courses);
            });
            STORE.log(ME, "Excel 批量导入教师", `${validRows.length} 人（${fileName}）`);
            t.reload(); renderKpi();
            return `已导入 ${validRows.length} 名教师档案${badCount ? `，跳过 ${badCount} 条异常` : ""}`;
          }
        });
      });
      UI.on(el, "click", "[data-exp]", () => UI.exportExcel({
        fileName: "全校教职工师资名册",
        columns: teacherExportCols,
        rows: scopedTeachers(),
        onExport: (fn, n) => STORE.log(ME, "Excel 导出教师名册", `${fn}（${n} 条）`)
      }));
    }
  });
})();
