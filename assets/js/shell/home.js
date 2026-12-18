// 首页：继续学习、今日到期复习、科目地图进度。没有本机记录时保持空状态。
import { continueLocation, loadModel, resetLearningCache, topicHref } from "./model.js";
import { el, icon, bar, shortSubjectName } from "./ui.js";

const keywords = {
  english: ["定语从句", "非谓语", "虚拟语气"],
  math: ["等价无穷小", "极限", "定积分"],
  computer_basics: ["操作系统", "PowerPoint", "Excel"],
  c_language: ["指针", "数组", "循环"],
  web_design: ["表单归属", "HTML", "CSS"],
  network: ["RIP", "CRC", "CIDR 地址块"]
};

function recovery() {
  return el("div", { class: "home-start home-start--error" }, [
    el("span", { class: "home-start__art" }, [icon("alert", 24)]),
    el("span", { class: "home-start__copy" }, [
      el("strong", { text: "学习记录暂时打不开" }),
      el("span", { text: "仍可浏览讲义，恢复后会继续记录。" })
    ]),
    el("button", { class: "sh-btn home-start__action", type: "button", onclick: () => location.reload() }, "重试")
  ]);
}

export async function mount(shell) {
  // 首次访问时首屏图片先于服务工作线程加载，接管后交给现有的图片缓存策略。
  const art = document.querySelector(".folio-art img");
  if ("serviceWorker" in navigator && !navigator.serviceWorker.controller) {
    navigator.serviceWorker.addEventListener("controllerchange", () => {
      fetch(art.src, { cache: "force-cache" }).catch(() => {});
    }, { once: true });
  }
  art.onerror = () => { art.parentElement.hidden = true; };
  if (art.complete && !art.naturalWidth) art.parentElement.hidden = true;
  const select = document.querySelector("#home-scope");
  const reset = document.querySelector("#reset-scope");
  const courses = [...document.querySelectorAll(".co-course")];
  const hot = document.querySelector(".co-hot");
  const defaults = [...hot.querySelectorAll("a")].map((a) => a.textContent);
  const start = document.querySelector("#continue .co-empty");
  for (const el of document.querySelectorAll("[data-symbol]:empty")) el.innerHTML=shell.svg(el.dataset.symbol,21);
  let examBank;
  const exams=import("../exam-bank.js").then(m=>{examBank=m;}).catch(()=>{});
  function training(id) {
    const failed=document.getElementById("v9-warning");
    if(!examBank) {
      failed.hidden=false;
      failed.textContent="专项题库暂不可用，请联网后刷新。";
      document.getElementById("training-summary").hidden=true;
      return null;
    }
    const {readTasks,readProgress,readDiagnosis,trainingSummary,duePairs,pendingTasks,areas,pairs,totals}=examBank;
    const bad=()=>{failed.hidden=false;failed.textContent="本机记录暂时无法读取，已保留原数据。";};
    let progress={},practice={},diag;
    failed.hidden=true;
    try {
      progress=readProgress(localStorage,bad);
      practice=readTasks(localStorage,bad);
      diag=readDiagnosis(localStorage);
    }catch{bad();}
    const state=trainingSummary(progress,practice);
    const overview=document.getElementById("training-summary");
    overview.hidden=!failed.hidden;
    for(const el of overview.querySelectorAll("[data-count]")) el.textContent=state[el.dataset.count];
    const ring=overview.querySelector(".v9-ring");
    ring.style.setProperty("--fill",100*state.passed/state.goal+"%");
    ring.setAttribute("aria-label","累计答对 "+state.passed+" / "+state.goal+" 题");
    overview.querySelector("[data-total]").textContent=state.passed;
    overview.querySelector("[data-goal]").textContent=state.goal;
    shell.setCount(state.pending);
    const tag=area=>areas.find(a=>a.id===area)?.name.replace("应用文档与数据处理","办公技能")||"专项练习";
    const wrongs=[
      ...pendingTasks(practice).map(t=>({area:t.area,href:"task/"+t.id,title:practice[t.id].retry?t.other:t.title})),
      ...duePairs(progress).map(t=>({area:t.area,href:t.area+"/"+t.id,title:t.title}))
    ];
    document.querySelector("[data-exam-record]").textContent=wrongs.length?"共 "+wrongs.length+" 项 ›":"错题本 ›";
    document.querySelector("[data-revisit]").replaceChildren(...wrongs.slice(0,3).map(t=>
      el("a",{href:"study/exam.html#/"+t.href,"data-subject":t.area},[
        el("span",{class:"v9-tile",html:shell.svg(t.area==="database"?"db":t.area==="office"?"sheet":"edit",20)}),
        el("span",{},[el("strong",{text:t.title}),el("small",{text:tag(t.area)})]),icon("chevron",16)
      ])
    ));
    for (const entry of document.querySelectorAll("[data-extended]")) {
      const selected=entry.closest("[data-subject]").dataset.subject;
      const summary=totals(pairs.filter(p=>p.area===selected),progress);
      entry.textContent=summary.done?"专项答对 "+summary.passed+" 题":"";
    }
    let item={href:"mixed",label:"入门诊断",title:"先试 8 道题",text:"看看哪两项最值得先练",action:"开始诊断"};
    if(diag) {
      const n=diag.scores.length;
      item={href:"resume",label:"八项诊断",title:n===diag.plan.length?"查看诊断结果":"继续第 "+(n+1)+" 题",text:"已完成 "+n+" / "+diag.plan.length+" 道",action:n===diag.plan.length?"查看结果":"继续诊断"};
    } else if (wrongs.length) {
      const t=wrongs[0];
      item={href:t.href,label:tag(t.area)+"　/　待重练",title:t.title,text:"换个条件，检验是否掌握",action:"开始重练"};
    } else if(state.next){
      item={href:state.next.href.slice(2),label:tag(state.next.area)+"　/　实操",title:state.next.title,text:"练习另一种条件",action:"继续实操"};
    } else if(state.done) {
      const t=pairs.find(p=>progress[p.id]?.solved?.length===1)||pairs.find(p=>!progress[p.id]?.tries);
      if(t)item={href:t.area+"/"+t.id,label:tag(t.area)+"　/　专项",title:t.title,text:"原创题与变式",action:"继续练习"};
    }
    const next=document.getElementById("ex-next-step");
    next.href="study/exam.html#/"+item.href;
    next.querySelector("strong").textContent=item.action+" · "+item.title;
    next.hidden=!!wrongs.length&&!diag;
    if(!wrongs.length&&!diag&&state.done===0)next.querySelector("strong").textContent="答错后，在这里换个条件再练";
    if(id)return null;
    try {
      const last=JSON.parse(localStorage.getItem("zsb.atlas.last.v1")||"null");
      const t=last?.kind==="task"?examBank.tasks.find(t=>t.id===last.id):pairs.find(p=>p.id===last?.id);
      if(t && ["task","lesson","quiz"].includes(last.kind)&&Number.isSafeInteger(last.at)&&last.at<=Date.now()+1000){
        const kind=last.kind;
        const task=kind==="task";
        const row=(task?practice:progress)[t.id];
        const retry=[0,1].includes(row?.retry);
        const title=task&&(retry?row.retry:row?.solved?.length===1?1-row.solved[0]:0)?t.other:t.title;
        if(!diag && (!wrongs.length||retry)) item={
          href:(kind==="quiz"?t.area:kind)+"/"+t.id,label:tag(t.area)+"　/　"+(task?"实操":kind==="lesson"?"讲义":"专项"),
          title,text:retry?"换个条件，检验是否掌握":task?last.topic||"原创实操":kind==="lesson"?"上次阅读的讲义":"原创练习",
          action:task?"继续实操":kind==="lesson"?"继续阅读":"继续练习",at:last.at
        };
      }
    } catch {}
    return item;
  }
  const q = document.querySelector("#home-q");
  document.addEventListener("keydown", (e) => {
    if (e.key === "/" && !e.defaultPrevented && !e.ctrlKey && !e.metaKey && !e.altKey && !document.activeElement?.isContentEditable && !/^(INPUT|TEXTAREA|SELECT)$/.test(document.activeElement?.tagName || "")) {
      e.preventDefault();
      if (q.offsetWidth) q.focus();
      else document.querySelector(".co-find")?.click();
    }
  });
  const base = shell.base;
  const field = q.form;
  const mobile = matchMedia("(max-width: 1023px)");
  const find = document.querySelector(".co-find");
  const closeSearch = () => {
    const opened = field.classList.contains("is-open");
    field.classList.remove("is-open");
    find.setAttribute("aria-expanded", "false");
    if (opened) find.focus({ preventScroll: true });
    else if (field.contains(document.activeElement)) document.activeElement.blur();
  };
  find.setAttribute("aria-controls", field.id);
  find.setAttribute("aria-expanded", "false");
  find.addEventListener("click", (event) => {
    if (!mobile.matches || event.ctrlKey || event.metaKey) return;
    event.preventDefault();
    if (field.classList.contains("is-open")) return closeSearch();
    field.classList.add("is-open");
    find.setAttribute("aria-expanded", "true");
    q.focus();
  });
  field.addEventListener("keydown", (e) => { if (e.key === "Escape") { e.preventDefault(); closeSearch(); } });
  document.addEventListener("pointerdown", (e) => {
    if (field.classList.contains("is-open") && !field.contains(e.target) && !find.contains(e.target)) closeSearch();
  });
  field.addEventListener("focusout", (e) => {
    if (e.relatedTarget && !field.contains(e.relatedTarget) && !find.contains(e.relatedTarget)) {
      field.classList.remove("is-open");
      find.setAttribute("aria-expanded", "false");
    }
  });
  field.addEventListener("formdata", (e) => { if (!select.value) e.formData.delete("subject"); });
  mobile.addEventListener("change", closeSearch);

  const layout = document.querySelector(".co-layout");
  const grid = document.querySelector(".co-courses");
  const compact = matchMedia("(max-width: 739px)");
  function showLayout(choice) {
    const key = compact.matches ? "study.layout.small" : "study.layout.large";
    try {
      if (choice) localStorage.setItem(key, choice);
      else choice = localStorage.getItem(key);
    } catch { /* 受限浏览器仍可切换当前视图 */ }
    if (!["grid", "list"].includes(choice)) choice = compact.matches ? "list" : "grid";
    grid.dataset.view = choice;
    for (const b of layout.querySelectorAll("button")) b.setAttribute("aria-pressed", String(b.dataset.layout === choice));
  }
  layout.addEventListener("click", (e) => {
    const button = e.target.closest("button");
    if (button) showLayout(button.dataset.layout);
  });
  compact.addEventListener("change", () => showLayout());
  showLayout();

  const renderWeek = createWeek(base, select);

  function paint(model) {
    const id = select.value;
    const exam = document.getElementById("exam-start");
    if (exam) {
      exam.href = "study/exam.html#/" + (id || "library");
      exam.querySelector("span").textContent = id ? "本课专项" : "互动讲义";
    }
    const focus = courses.find((node) => node.dataset.subject === id);
    reset.hidden = !focus;
    layout.hidden = !!focus;
    hot.replaceChildren(hot.firstElementChild, ...(keywords[id] || defaults).map((word) => {
      const query = new URLSearchParams({ q: word });
      if (id) query.set("subject", id);
      return el("a", { href: "search.html?" + query, text: word });
    }));
    for (const node of courses) {
      node.hidden = !!focus && node !== focus;
      const meta = node.querySelector("[data-subject-meta]");
      if (!meta) continue;
      const p = model.subjectProgress(node.dataset.subject);
      meta.replaceChildren();
      node.classList.toggle("has-progress", p.hasRecords);
      if (p.hasRecords) {
        meta.append(
          bar(p.pct, `${shortSubjectName(model.subjectById.get(node.dataset.subject))}进度`),
          el("span", { class: "sh-pct", text: `已学 ${p.done}/${p.total} · 已掌握 ${p.mastered}` })
        );
      }
    }

    const cont = model.continueItem(id);
    const slot = document.querySelector('[data-slot="continue"]');
    const resume = cont && continueLocation(cont, base);
    const more=training(id);
    const useRecent=resume?.href && (!more?.at || Date.parse(cont.recent?.opened_at || model.topicStats?.(cont.topic.id)?.last || "")>=more.at);
    const item = useRecent ? {
      title:cont.topic.title, label:shortSubjectName(cont.subject)+"　/　上次学习",
      text:resume.label||cont.chapter?.title||"从上次停留处继续",action:"继续学习",url:resume.href
    } : focus ? {title:focus.querySelector("strong").textContent,label:"我的课程",text:focus.querySelector("p").textContent,action:"开始学习",url:focus.href} :
      more || {title:"从课程开始",label:"我的课程",text:"先选择一门想学的课",action:"选择科目",url:"#subjects"};
    start.querySelector("[data-hero-label]").textContent=item.label;
    start.querySelector("h2").textContent=item.title;
    start.querySelector("p").textContent=item.text;
    const action=start.querySelector(".start");
    action.href=item.url||"study/exam.html#/"+item.href;
    action.querySelector("span").textContent=item.action;
    action.setAttribute("aria-label",item.action+" "+item.title+" "+item.text);
    start.querySelector("p").classList.toggle("home-continue__text",!!useRecent);
    start.classList.toggle("v9-long",item.title.length>11);
    slot.replaceChildren(model.dbOk ? start : recovery());
    slot.setAttribute("aria-busy", "false");
    renderWeek(model);
  }

  let currentModel, midnightTimer;
  async function refresh() {
    if (currentModel) resetLearningCache();
    [currentModel] = await Promise.all([loadModel(),exams]);
    const now = new Date();
    paint(currentModel);
    import("./system-study.js")
      .then((m) => m.enhanceHomeAndOverview({ shell, model: currentModel }))
      .catch(() => {});
    // 跨午夜需要重新计算到期任务和学习目标，后台冻结的标签页在恢复时补算。
    clearTimeout(midnightTimer);
    const tomorrow = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1);
    midnightTimer = setTimeout(() => {
      if (!document.hidden) refresh();
    }, tomorrow - now + 100);
  }

  await refresh();
  window.addEventListener("storage", e=>{if(e.key?.startsWith("zsb."))paint(currentModel);});
  select.addEventListener("change", () => paint(currentModel));
  document.addEventListener("visibilitychange", () => {
    if (!document.hidden && modelDay !== new Date().toDateString()) refresh();
  });
  reset.addEventListener("click", () => {
    select.value = "";
    paint(currentModel);
    courses[0].focus({ preventScroll: true });
  });
  addEventListener("pageshow", (event) => {
    const navigation = performance.getEntriesByType("navigation")[0];
    if (event.persisted || navigation?.type === "back_forward") refresh();
  });
}

// 首页和记录页共用同一自然周，过去、今天和未来的含义完全一致。
export function createWeek(base, select) {
  const dueEmpty = document.querySelector("#due .co-rest");
  const week = document.querySelector(".week");
  const date = document.querySelector(".co-date");
  const heading = document.querySelector("#due-title");
  const dueSlot = document.querySelector('[data-slot="due"]');
  let selectedDay = 0, lastDate;

  // 自然周以本地日期计算。今天包括逾期，过去显示实际答题，未来只列出已排期的复习。
  return function renderWeek(model) {
    const today = new Date();
    if (lastDate !== today.toDateString()) selectedDay = 0;
    lastDate = today.toDateString();
    const weekday = (today.getDay() + 6) % 7;
    const dateAt = (offset) => new Date(today.getFullYear(), today.getMonth(), today.getDate() + offset);
    const dayOf = (timestamp) => new Date(timestamp).toDateString();
    const fmt = (d) => d.toLocaleDateString("zh-CN", { month: "long", day: "numeric" });
    if (date) date.textContent = fmt(today) + "　" + today.toLocaleDateString("zh-CN", { weekday: "long" });
    if (date) date.dateTime = today.toLocaleDateString("sv-SE");
    const subject = select?.value || "";
    const inScope = (t) => t && (!subject || t.subject_id === subject);
    const days = new Map(Array.from({ length: 7 }, (_, i) => [dayOf(dateAt(i - weekday)), new Map()]));
    const register = (at, id, past) => {
      const topic = model.topicById.get(id);
      const target = at && days.get(dayOf(at));
      if (!target || !inScope(topic)) return;
      if (past ? new Date(at) >= dateAt(0) : new Date(at) < dateAt(1)) return;
      target.set(id, { topic, subject: model.subjectById.get(topic.subject_id) });
    };
    for (const attempt of model.learning.attempts) {
      for (const id of attempt.topic_ids || []) register(attempt.submitted_at, id, true);
    }
    for (const row of model.learning.progress) register(row.next_review_at, row.topic_id, false);
    for (const row of model.learning.mistakes) {
      if (!row.status || row.status === "active") for (const id of row.topic_ids || []) register(row.next_review_at, id, false);
    }
    const rows = Array.from(days.values(), (m) => [...m.values()]);
    rows[weekday] = model.dueTopics().filter((r) => inScope(r.topic));
    if (selectedDay + weekday < 0 || selectedDay + weekday > 6) selectedDay = 0;
    const buttons = rows.map((items, i) => {
      const d = dateAt(i - weekday);
      const name = i < weekday ? "答过的知识点" : "复习知识点";
      return el("button", {
        type: "button", class: items.length ? "has-topics" : "",
        "aria-current": i === weekday ? "date" : null,
        "aria-description": fmt(d) + "，星期" + "一二三四五六日"[i] + "，" + name + " " + items.length + " 个",
        onclick: () => showDay(i)
      }, [el("small", { text: "一二三四五六日"[i] }), el("b", { text: d.getDate() })]);
    });
    function showDay(i) {
      selectedDay = i - weekday;
      buttons.forEach((b, n) => b.setAttribute("aria-pressed", String(n === i)));
      const title = !selectedDay ? "复习安排" : fmt(dateAt(selectedDay)) + (selectedDay < 0 ? "练习" : "复习");
      heading.textContent = title;
      const items = rows[i];
      if (!model.dbOk) {
        dueSlot.replaceChildren(el("p", { class: "sh-empty-line", text: "记录恢复后才能查看学习安排。" }));
      } else if (!items.length) {
        dueEmpty.querySelector("strong").textContent = selectedDay < 0 ? "这天没有答题记录" : selectedDay > 0 ? "这天暂无复习安排" : "今天没有到期任务";
        dueEmpty.querySelector("p").textContent = selectedDay < 0 ? "在课程中完成自测后，可以按日期回看。" : "完成自测后，复习内容会在这里显示。";
        dueSlot.replaceChildren(dueEmpty);
      } else {
        dueSlot.replaceChildren(el("ul", { class: "home-due__list", "aria-label": title }, items.map((row) => {
          const href = topicHref(row.topic, base);
          return el("li", {}, [el(href ? "a" : "span", { class: "home-due__item", href: href || null }, [
            el("span", { class: "home-due__title", text: row.topic.title }),
            el("span", { class: "home-due__meta", text: shortSubjectName(row.subject) }),
            icon("chevron", 16, "home-due__chev")
          ])]);
        })));
      }
    }
    week.replaceChildren(...buttons);
    showDay(selectedDay + weekday);
  };
}
