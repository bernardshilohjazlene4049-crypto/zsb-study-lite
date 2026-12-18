// 教材页只保留一个阅读区，原题、讲义和视频仍由各页自己的脚本管理。
import { el, icon } from "./ui.js";

const relTopics = {
  math: [[/偏导|多元/,"partial"],[/定积分|面积/,"wave"],[/导数|切线/,"tangent"],[/极限|连续/,"limit"]],
  english: [[/定语从句/,"relative"],[/从句/,"clause"],[/阅读/,"reading"],[/通知/,"notice"]],
  c_language: [[/指针/,"offset"],[/数组/,"array"],[/循环|跳转/,"loop"],[/类型|运算|表达式/,"divide"]],
  network: [[/子网|掩码|广播地址/,"subnet"],[/CIDR|IPv4|IP 地址|前缀|地址块/,"prefix"],[/分层|交换机/,"layers"],[/应用层|运输层/,"protocol"]],
  computer_basics: [[/进制|位权/,"bits"],[/无符号/,"unsigned"],[/操作系统|Windows/,"system"],[/Word|打印/,"word"],[/演示文稿|幻灯片|PowerPoint/,"slides"]],
  web_design: [[/表单/,"form"],[/路径|链接/,"paths"],[/盒|内边距|外边距/,"box"],[/弹性|Flex/i,"flex"]]
};

function fold(node,title) {
  if (!node || node.parentElement.matches(".v9-disclosure")) return;
  const wrap = el("details",{class:"v9-disclosure"},[el("summary",{text:title})]);
  node.before(wrap);
  wrap.append(node);
  return wrap;
}
function reveal(target) {
  if (!target) return;
  for (let node=target;node;node=node.parentElement) if(node.matches?.("details")) node.open=true;
}
function withinPage(hash=location.hash) {
  try { return hash && document.getElementById(decodeURIComponent(hash.slice(1))); }
  catch { return null; }
}

export function initReader({sk,shell,reader,examples,pager,tocBtn,subjectId}) {
  const base = shell.base;
  const root = sk.body;
  const isChapter = !!root.querySelector(".wy-chapter-list");
  const title = root.querySelector("h1")?.textContent.trim() || document.title;
  const context = document.querySelector(".v9-context");
  const caption = document.querySelector(".v9-caption");
  const subject = caption?.textContent || "课程";
  const book = shell.rel.match(/^wy\/(css|html5?|reference|examples)\//)?.[1];
  if (context) context.replaceChildren(
    el("a",{href:base+shell.rel.split("/")[0]+"/index.html"},[icon("chevronLeft",15),subject]),
    el("span",{text:" / "}), el("b",{text:isChapter?"章节目录":book?.toUpperCase() || "课程讲义"})
  );
  if(book && !shell.rel.endsWith("/index.html")) document.querySelector(".v9-back")?.setAttribute("href","index.html");
  if(!isChapter && /\/ch\d\/[^/]+\.html$/.test(shell.rel)) document.querySelector(".v9-back")?.setAttribute("href","index.html");

  const rail = el("div",{class:"v9-reading-actions","aria-label":"阅读操作",role:"group"});
  const next = el("a",{class:"v9-primary"});
  const previous = el("button",{type:"button",class:"v9-prev",title:"上一节","aria-label":"上一节"},[icon("chevronLeft",18)]);
  const forward = el("button",{type:"button",class:"v9-next",title:"下一节","aria-label":"下一节"},[icon("chevron",18)]);
  tocBtn.className="v9-toc-btn";
  tocBtn.replaceChildren(icon("list",19),"目录");
  const tap = (i) => pager.children[i]?.click();
  previous.onclick=()=>tap(0);
  forward.onclick=()=>tap(1);
  rail.append(tocBtn,previous,forward,next);
  document.body.append(rail);
  const close = el("button",{class:"v9-circle",type:"button","aria-label":"关闭阅读设置",text:"×"});
  const settings = el("dialog",{class:"v9-reading-sheet","aria-labelledby":"v9-pref-title"},[
    el("header",{class:"v9-title"},[el("h2",{id:"v9-pref-title",text:"阅读设置"}),close]),
    el("h3",{text:"显示模式"}),
    el("div",{class:"v9-menu","aria-label":"显示模式",role:"group"},
      [["light","浅色"],["dark","深色"],["auto","跟随系统"]].map(([mode,label])=>
        el("button",{type:"button",text:label,"data-theme-value":mode,onclick:()=>{
          shell.setAppearance(mode);
          updateTheme();
        }}))),
    reader,
    el("h3",{text:"本节内容"}),
    el("div",{class:"v9-jumps"}),
    el("h3",{text:"同科互动讲义"}),
    el("nav",{class:"v9-list","aria-label":"同科互动讲义"},(examples||[]).map(([id,text])=>
      el("a",{href:base+"study/exam.html#/lesson/"+id},[el("strong",{text}),icon("chevron",15)]))),
    el("a",{href:base+"search.html",class:"v9-find"},[icon("list",16),"全站搜索"])
  ]);
  document.body.append(settings);
  function updateTheme(){
    settings.querySelectorAll("[data-theme-value]").forEach(b=>
      b.setAttribute("aria-pressed",String(b.dataset.themeValue===document.documentElement.dataset.preference)));
  }
  close.onclick=()=>settings.close();
  settings.addEventListener("click",e=>{
    if(e.target===settings && !settings.contains(document.elementFromPoint(e.clientX,e.clientY)?.closest(".v9-title"))){
      const b=settings.getBoundingClientRect();
      if(e.clientX<b.left || e.clientY<b.top || e.clientX>b.right || e.clientY>b.bottom)settings.close();
    }
  });
  function active() { return root.querySelector(".lx-point-panel:not([hidden])") || root; }
  function getDestination(){
    const panel = active();
    const chapter = root.querySelector(".wy-chapter-row");
    if(chapter) return [chapter.getAttribute("href"),"开始本章"];
    const demo = panel.querySelector(".tryit");
    if(demo) return [demo,"代码预览"];
    const q = panel.querySelector(".practice-section,.quiz-block,.quiz,#practice,.wy-practice,.question-card,[data-question-id],#gs1-1-2,[id^=practice-]");
    if(q) return [q,"随堂练习"];
    if (book && shell.rel.endsWith("/index.html")) {
      const jump = panel.querySelector(".map-grid a,.ex-list a");
      if (jump) return [jump.getAttribute("href"),book==="examples"?"试一个示例":"开始阅读"];
      if(panel.querySelector(".tool-filter input")) return [panel.querySelector(".tool-filter"),"查找标签"];
    }
    const name = panel.querySelector(".lx-point-heading h2")?.textContent || title;
    const related=relTopics[subjectId]?.find(([pattern])=>pattern.test(name))?.[1];
    return [base+"study/exam.html#/"+(related?"lesson/"+related:"course/"+subjectId+"/drill"),related?"互动讲义":"专项练习"];
  }
  function jump(target) {
    reveal(target);
    if(!target.getClientRects().length) root.querySelector('[data-view-mode="all"][aria-pressed="false"]')?.click();
    const focusTarget=target.querySelector(":scope>summary,h2,h3,input[type=search]") || target;
    if(!focusTarget.matches("button,a,input,textarea,summary,[tabindex]")) focusTarget.tabIndex=-1;
    focusTarget.focus({preventScroll:true});
    target.scrollIntoView({block:"start",behavior:"instant"});
  }
  function sync(){
    const [dest,label]=getDestination();
    const head=active().querySelector(".lx-point-heading");
    const name=root.querySelector(".v9-key h1")?.textContent;
    if (head) {
      const normalize=t=>t.replace(/^考点[一二三四五六七八九十百]+[：:]|^\d+\.\d+\s*/, "").replace(/\s/g, "");
      const original=head.querySelector("h2")?.textContent;
      head.classList.toggle("v9-repeated",!!name&&!!original&&normalize(original)===normalize(name));
    }
    previous.disabled=!pager.firstElementChild?.hasAttribute("href");
    forward.disabled=!pager.lastElementChild?.hasAttribute("href");
    next.replaceChildren(label,icon("chevron",17));
    if(typeof dest==="string"){
      next.href=dest;next.onclick=null;
    } else {
      if(!dest.id) dest.id="v9-activity-"+(active()===root ? "main":active().id||"main");
      next.href="#"+encodeURIComponent(dest.id);
      next.onclick=e=>{if(!e.ctrlKey&&!e.metaKey){e.preventDefault();jump(dest);}};
    }
  }
  const opener = el("button",{type:"button",class:"v9-circle v9-preferences","aria-haspopup":"dialog","aria-label":"阅读设置",html:shell.svg("sliders",20)});
  document.querySelector(".v9-head-in")?.append(opener);
  opener.onclick=()=>{
    const list=settings.querySelector(".v9-jumps");
    const panel=active();
    list.replaceChildren();
    const targets=[
      ["本节开头",panel === root ? root.querySelector("h1") : panel],
      ["课程介绍",root.querySelector(".v9-intro")],
      ["考点与笔记",root.querySelector(".v9-memory")],
      ["视频",panel.querySelector(".v1-videos,.pvideo,.chapter-video")],
      ["学习资料",panel.querySelector(".topic-resources,.e2-topic-kit")],
      ["自我评价",panel.querySelector(".zsb-topic-rate")],
      ["学习状态",sk.side.querySelector(".lx-status")]
    ];
    for(const [label,target] of targets){
      if(!target)continue;
      list.append(el("button",{type:"button",text:label,onclick:()=>{settings.close();jump(target);}}));
    }
    updateTheme(); settings.showModal();
  };
  if(isChapter)document.body.classList.add("v9-chapter");
  if(book)document.body.classList.add("v9-web-reader");
  const progress=el("i",{class:"v9-scroll-progress","aria-hidden":"true"});
  document.querySelector(".v9-head")?.append(progress);
  let pending=false;
  function updateProgress(){
    if(pending)return;
    pending=true;requestAnimationFrame(()=>{
      pending=false;
      const size=document.documentElement.scrollHeight-innerHeight;
      progress.style.transform="scaleX("+(size>0?Math.min(1,Math.max(0,scrollY/size)):0)+")";
    });
  }
  addEventListener("scroll",updateProgress,{passive:true});
  new ResizeObserver(updateProgress).observe(root);
  new MutationObserver(sync).observe(pager,{childList:true});
  // 资料按钮就地整理，不能克隆视频控件或丢失原有的锚点和事件。
  function organizeLinks() {
    root.querySelectorAll(".math-ch1-mindmap__caption").forEach(tag=>{
      if (/ · point-\d+$/.test(tag.textContent)) tag.textContent=tag.textContent.replace(/ · point-\d+$/, "");
    });
    for (const head of root.querySelectorAll(".wy-point-head,.lx-point-heading,.wy-article .page-hero")) {
      if (head.querySelector(":scope > .v9-lesson-links")) continue;
      const items = [...head.querySelectorAll(":scope > details.topic-resources, :scope > details.v1-videos")];
      const panel = head.closest(".lx-point-panel");
      if (panel) items.push(...panel.querySelectorAll(":scope > details.v1-videos"));
      if (!items.length) continue;
      const tools = el("div",{class:"v9-lesson-links"});
      const jumps = head.querySelector(":scope > .gs1-point-jumps,:scope > .chapter-jumps");
      head.insertBefore(tools, jumps);
      for (const item of items) {
        const summary=item.querySelector(":scope > summary");
        if (summary && !summary.children.length) {
          const title=summary.textContent.trim();
          summary.textContent=title.replace(/^(?:知识点|新版考点)讲解视频/, "讲解视频").replace("导图、讲义与练习","学习资料");
          summary.setAttribute("title",title);
        }
        item.addEventListener("toggle",()=>{
          if(item.open) items.filter(d=>d!==item).forEach(d=>{d.open=false;});
        });
        tools.append(item);
      }
    }
  }
  // 只将实际可横向滚动的公式段落加入键盘顺序，切换考点和旋转屏幕时重新判定。
  const observedMath = new WeakSet();
  const mathObserver = shell.rel.startsWith("gs/") ? new ResizeObserver(entries=>{
    for (const {target} of entries) {
      const over = target.clientWidth > 0 && target.scrollWidth > target.clientWidth + 1;
      if (over) target.tabIndex = 0;
      else target.removeAttribute("tabindex");
    }
  }) : null;
  function prepare() {
    organizeLinks();
    if (mathObserver) {
      for (const formula of root.querySelectorAll('math[display="block"]')) {
        if (formula.parentElement.classList.contains("gs-mathwrap")) continue;
        const box = el("div", {class:"gs-mathwrap", role:"region", "aria-label":"公式"});
        formula.before(box);
        box.append(formula);
      }
      for (const p of root.querySelectorAll(".gs-pt .wy-source-row > p, .gs-mathwrap")) {
        if (observedMath.has(p)) continue;
        observedMath.add(p);
        mathObserver.observe(p);
      }
    }
    if(root.querySelector(".lx-point-switch")){
      const hero = root.querySelector(":scope > .page-hero, :scope > .hero-area");
      const intro = fold(hero,"课程介绍与资料");
      if(intro){
        intro.classList.add("v9-intro");
        root.append(intro);
        const origTitle = intro.querySelector("h1");
        if(origTitle) origTitle.setAttribute("aria-level","2");
        const strip=root.querySelector(":scope > .lx-ch-strip");
        if(strip)intro.append(strip);
      }
    }
    for (const section of root.querySelectorAll(".lesson-brief")) fold(section,"学习目标与考点提醒");
    if(book){
      const article=root.querySelector(".wy-article");
      if(article && !article.querySelector(".v9-extras")){
        const group=el("div",{class:"v9-extras"});
        for(const entry of article.querySelectorAll(":scope > .lesson-review, :scope > .v9-disclosure:not(.v9-memory,.v9-intro)")) {
          if(!entry.matches(".lesson-review")) group.append(entry);
        }
        const end=article.querySelector(":scope > .lesson-review, :scope > .wy-pager");
        article.insertBefore(group,end);
      }
    }
    for (const kit of root.querySelectorAll(".e2-topic-kit:not(details)")) {
      const wrap=fold(kit,"导图、视频与练习");
      if(wrap && book) root.querySelector(".v9-extras")?.prepend(wrap);
    }
    for (const rating of root.querySelectorAll(".zsb-topic-rate")) {
      const owner=rating.closest(".lx-point-panel,.wy-sheet,.wy-article");
      if(!owner || rating.parentElement.classList.contains("v9-rating"))continue;
      const pack=el("section",{class:"v9-rating"},[el("h3",{text:"这节学得怎么样？"}),rating]);
      const end=owner.querySelector(":scope > .lx-point-pager--bottom,:scope > .lesson-review");
      owner.insertBefore(pack,end);
    }
    reveal(withinPage());
    sync();
  }
  return {sync,prepare};
}
