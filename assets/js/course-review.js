import { findReviewTopics } from "./site-search-topics.js";

function mount() {
  const main = document.querySelector(".course-review main");
  const navigation = main?.querySelector(".review-navigation");
  if (!navigation) return;

  navigation.querySelector(".review-toc-toggle")?.remove();
  const toc = navigation.querySelector(".notes-toc");
  if (!toc) return;

  const list = toc.querySelector(".notes-toc__list");
  const links = list.querySelectorAll('a[href^="#"]');
  const filter = toc.querySelector(".review-toc-filter");
  const empty = toc.querySelector(".review-toc-empty");
  const subject = document.querySelector('link[rel="canonical"]')?.href.endsWith("/network-review.html") ? "network" : "web_design";
  function centerTopic() {
    const row = list.querySelector('[aria-current="location"]');
    if (!row || toc.scrollHeight <= toc.clientHeight) return;
    const delta = row.getBoundingClientRect().top - toc.getBoundingClientRect().top;
    if (delta<0 || delta + row.offsetHeight > toc.clientHeight) toc.scrollTop += delta - (toc.clientHeight - row.offsetHeight) / 2;
  }

  function markCurrent() {
    for (const link of links) {
      if (link.hash === location.hash || link.hash + "-title" === location.hash || link.hash.slice(1) === current?.id) link.setAttribute("aria-current", "location");
      else link.removeAttribute("aria-current");
    }
  }

  filter.addEventListener("input", () => {
    const results = new Set(findReviewTopics(filter.value, subject).map((topic) => "#"+topic.href.split("#")[1]));
    for (const link of links) link.closest("li").hidden = !results.has(link.hash);
    empty.hidden = results.size > 0;
  });

  const dateTopics = new Map();
  for (const topic of main.querySelectorAll(".review-topic[id]")) {
    const dates = new Set(Array.from(topic.querySelectorAll('.question__source a[href^="#date-"]'), (link) => link.hash));
    for (const date of dates) {
      if (!dateTopics.has(date)) dateTopics.set(date, []);
      dateTopics.get(date).push(topic);
    }
  }
  for (const [hash, topics] of dateTopics) {
    const date = document.getElementById(hash.slice(1));
    if (!date) continue;
    const row = document.createElement("div");
    row.className = "review-date-topics";
    for (const topic of topics) {
      const link = document.createElement("a");
      link.href = "#" + topic.id;
      const directoryLink = Array.from(links).find((entry) => entry.hash === link.getAttribute("href"));
      link.textContent = directoryLink?.lastChild.textContent.trim() || topic.querySelector("h3").textContent;
      row.append(link);
    }
    date.append(row);
  }

  // 原文留在页面里。每个知识点和每个日期沿用原 ID，搜索、书签、前进后退都可直达。
  const topics = [...main.querySelectorAll(".review-topic[id]")];
  const catalog = main.querySelector("#topics");
  const schedule = main.querySelector("#timeline");
  const host = main.querySelector(".review-content");
  const hero = main.querySelector(".notes-hero");
  const net = subject === "network";
  const name = net ? "计算机网络" : "网页制作";
  const lastKey = "zsb.classroom.last."+subject;
  const make = (tag, cls="", label="")=>{
    const el = document.createElement(tag);
    if(cls)el.className=cls;
    if(label)el.textContent=label;
    return el;
  };
  const link = (href,label,cls="")=>{
    const anchor=make("a",cls,label);
    anchor.href=href;
    return anchor;
  };
  const labelOf = (topic) => [...links].find(a=>a.hash==="#"+topic.id)?.lastChild.textContent.trim() || topic.querySelector("h3").textContent;
  const head=hero.querySelector("h1");
  head.textContent=name+"课堂";
  hero.prepend(hero.querySelector(".notes-stats"));
  const menu=make("nav","v9-menu");
  menu.setAttribute("aria-label","课堂视图");
  const byTopic=link("#topics","按知识点");
  const byDate=link("#timeline","按日期");
  menu.append(byTopic,byDate);
  const actions=hero.querySelector(".notes-actions");
  actions.querySelector('[href="#topics"]')?.remove();
  actions.querySelector('[href="#timeline"]')?.remove();
  const extra=make("details","v9-class-tools");
  const extras=make("div","review-lead");
  extra.append(make("summary","","学习工具与课程介绍"),hero.querySelector(".notes-lead"),extras,actions);
  hero.after(menu);
  host.append(extra);
  // 进入单节后主视图切换器会收起。桌面目录仍提供回到全部章节和日期表的入口。
  const paths=make("nav","v9-class-paths");
  paths.setAttribute("aria-label","课堂目录与日期");
  paths.append(link("#topics","‹ 全部章节"), link("#timeline","按日期查看"));
  navigation.prepend(paths);
  const start = make("section","v9-last-class");
  start.append(make("h2","","上次看到"));
  const resume = make("div","v9-list");
  start.append(resume);
  navigation.prepend(start);
  toc.querySelector(".notes-toc__title").textContent="共 "+topics.length+" 节";
  const dock=make("nav","v9-class-bottom");
  dock.setAttribute("aria-label","本节操作");
  const directory=link("#topics","目录");
  if(window.ZSBShell) directory.insertAdjacentHTML("afterbegin",window.ZSBShell.svg("list",18));
  const drill=link("#","随堂自测","v9-primary");
  const next=link("#","下一节");
  dock.append(directory,next,drill);
  document.body.append(dock);
  main.classList.add("v9-class");
  const back = document.querySelector(".v9-back");
  const getTitle = () => document.querySelector(".v9-caption");
  function populateResume(){
    let previous;
    try { previous=topics.find(t=>t.id===localStorage.getItem(lastKey)); }catch{}
    start.hidden=!previous;
    if(previous)resume.replaceChildren(link("#"+previous.id,labelOf(previous)+"　›"));
  }
  // 时间线按最近日期在前。原图编号和日期依据保持一一对应。
  const dates = schedule.querySelector(".review-dates");
  const ordered=[...dates.querySelectorAll("li[id]")].sort((a,b)=>b.id.localeCompare(a.id));
  for(const date of ordered) {
    dates.append(date);
    const time=date.querySelector("time");
    const [,month,day]=(time?.dateTime||"").split("-");
    if(time && day) time.textContent=Number(month)+" 月 "+Number(day)+" 日";
    const detail=date.querySelector(":scope>span:not(.review-date-count)");
    if(detail) {
      const info=make("details","v9-date-origin");
      info.append(make("summary","","查看图号"),detail);
      date.append(info);
    }
  }
  topics.forEach((topic,i)=>{
    const h=topic.querySelector("h3");
    const video=topic.querySelector(":scope > .v1-videos");
    if(video)topic.querySelector(".question__source")?.after(video);
    const q=topic.querySelector(".question");
    if(q && !q.id)q.id=topic.id+"-check";
    const summary=make("div","v9-place",name+"　/　第 "+(i+1)+" 节　/　共 "+topics.length+" 节");
    topic.prepend(summary);
    const switches=make("nav","v9-prev-next");
    switches.setAttribute("aria-label","知识点切换");
    switches.append(link(i>0?"#"+topics[i-1].id:"#topics",i>0?"‹ 上一节":"回到目录"),link(i<topics.length-1?"#"+topics[i+1].id:"#topics",i<topics.length-1?"下一节 ›":"回到目录"));
    topic.append(switches);
    h.setAttribute("tabindex","-1");
  });
  let current = null;
  function render(select=false) {
    const target=document.getElementById(location.hash.slice(1));
    current=target?.closest(".review-topic") || null;
    const timeline=Boolean(target?.closest("#timeline"));
    const index=topics.indexOf(current);
    main.dataset.classView=current?"reading":timeline?"date":"topics";
    main.dataset.subject=subject;
    document.body.classList.toggle("v9-class-reading", Boolean(current));
    if (getTitle())getTitle().textContent=current?name+"课堂":"课堂资料";
    const up=back || document.querySelector(".v9-back");
    if(up)up.href=current?"#topics":"index.html";
    catalog.hidden=!current;
    catalog.querySelector(".notes-section-title").hidden=true;
    schedule.hidden=!timeline;
    navigation.hidden=timeline;
    for(const [button,on] of [[byTopic,!timeline],[byDate,timeline]]) {
      if(on)button.setAttribute("aria-current","page");
      else button.removeAttribute("aria-current");
    }
    headerState();
    function headerState(){
      paths.hidden=!current;
      hero.hidden=Boolean(current);
      menu.hidden=Boolean(current);
      dock.hidden=!current;
      start.hidden=true;
      extra.open=false;
      for(const t of topics)t.hidden=t!==current;
    }
    if(current){
      try { localStorage.setItem(lastKey,current.id); }catch{}
      const q=current.querySelector(".question");
      drill.href=q?"#"+q.id:"../study/exam.html#/course/"+subject+"/drill";
      drill.textContent=q?"随堂自测　→":"专项练习　→";
      next.href=topics[index+1]?"#"+topics[index+1].id:"#topics";
      next.textContent=topics[index+1]?"下一节":"回顾目录";
      const focusLink=[...links].find(l=>l.hash==="#"+current.id);
      if(focusLink?.closest("li").hidden) {
        filter.value="";
        filter.dispatchEvent(new Event("input"));
      }
    }else if(!timeline)populateResume();
    markCurrent();
    if(select) {
      const focusTarget=current?.querySelector("h3") || (timeline ? schedule.querySelector("h2") : head);
      focusTarget.tabIndex=-1;
      focusTarget.focus({preventScroll:true});
    }
    const fine = target && !target.matches("#main, #topics-title, #timeline-title") && target !== current && target !== catalog && target !== schedule && target !== current?.querySelector("h3");
    const align=()=>{
      if(current)centerTopic();
      if (fine) {
        for(let n=target.parentElement;n;n=n.parentElement)if(n.matches("details"))n.open=true;
        target.scrollIntoView({block:"start",behavior:"instant"});
      }else window.scrollTo({top:0,behavior:"instant"});
    };
    // 等原生锚点定位完成之后再对齐，避免展开时间线时顶端统计被遮住。
    requestAnimationFrame(() => requestAnimationFrame(align));
  }
  function finishClass(){
    for(const topic of topics){
      const switches=topic.querySelector(".v9-prev-next");
      if(switches)topic.append(switches);
      const kit=topic.querySelector(".e2-topic-kit");
      if(!kit || kit.closest(".v9-class-kit"))continue;
      const wrap=make("details","v9-class-kit");
      kit.before(wrap);
      wrap.append(make("summary","","导图、视频与练习"),kit);
      if(!location.hash || !wrap.contains(document.getElementById(location.hash.slice(1))))continue;
      wrap.open=true;
    }
  }
  drill.addEventListener("click",event=>{
    const quiz=current?.querySelector(".question");
    if(!quiz || event.ctrlKey || event.metaKey)return;
    event.preventDefault();
    const ask=quiz.querySelector("summary");
    ask.focus({preventScroll:true});
    ask.scrollIntoView({block:"center",behavior:"instant"});
  });
  render();
  if (document.readyState !== "complete") window.addEventListener("load", () => {
    if (location.hash === "#timeline" || location.hash === "#topics") window.scrollTo({top:0, behavior:"instant"});
  }, {once:true});
  window.addEventListener("hashchange",()=>render(true));
  document.addEventListener("zsb:chrome",()=>{
    const up=document.querySelector(".v9-back");
    if(up && current)up.href="#topics";
    if(getTitle())getTitle().textContent=current?name+"课堂":"课堂资料";
  });
  main.addEventListener("click", event => {
    if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    const link = event.target.closest('a[href^="#"]');
    if (link?.hash && link.hash === location.hash) render(true);
  });
  filter.hidden = false;
  navigation.dataset.enhanced = "";
  markCurrent();
  if (window.ZSBShell) {
    import("./shell/system-study.js")
      .then((m) => m.enhanceReviewPage({ shell: window.ZSBShell }))
      .then(() => import("./features/topic-kit-e2.js"))
      .then((m) => m.mountReviewTopicKitE2({
        doc: document,
        rel: subject === "network" ? "notes/network-review.html" : "notes/web-review.html",
        root: window.ZSBShell.root
      }))
      .then(finishClass)
      .catch(() => {});
  }
}

mount();
