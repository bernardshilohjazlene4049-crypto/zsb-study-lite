// 科目首页：真实章节目录、学习地图和本章概览；讲义原文保留在学习资料中。
import { continueLocation, inlineTopicId, loadModel, topicHref } from "./model.js";
import { el, icon, bar, shortSubjectName, statusDot } from "./ui.js";
import { hydrateIcons } from "./common.js";
import { saveRecentTopic } from "../features/recent-learning.js";

const SUBJECT_BY_PAGE = { "gs/index.html": "math", "yy/index.html": "english", "jsj/index.html": "computer_basics", "c/index.html": "c_language", "wy/index.html": "web_design", "wl/index.html": "network" };
const PRACTICE = {
  math: "gs/practice.html",
  english: "yy/yy5.html#quiz-4",
  computer_basics: "jsj/jsj1.html#mind-1.1",
  c_language: "c/notes.html#practice-1",
  web_design: "wy/html/quiz.html",
  network: "notes/network-review.html#topics"
};

export function splitChapterTitle(title) {
  const m = /^(第\s*[0-9一二三四五六七八九十百]+\s*[章节]|专题[一二三四五六七八九十]+)\s*(.*)$/.exec(String(title || ""));
  return m ? { no: m[1].replace(/\s+/g, " "), name: m[2] } : { no: "", name: String(title || "") };
}

// 继续学习必须命中本科目的实际知识点；否则沿用第一个未学完章，再选章内未学项。
export function selectCurrentTopic(nodes, subjectId, continuation, topicStatus) {
  const continued = continuation?.subject?.id === subjectId
    ? nodes.flatMap((node) => node.topics).find((t) => t.id === continuation.topic?.id) : null;
  const chapter = (continued && nodes.find((node) => node.topics.some((t) => t.id === continued.id)))
    || nodes.find((node) => node.topics.some((t) => topicStatus(t.id) === "none"))
    || nodes.find((node) => node.topics.length) || null;
  const topic = continued || chapter?.topics.find((t) => topicStatus(t.id) === "none") || chapter?.topics[0] || null;
  return { chapter, topic };
}

// sections 是章内小标题；章直属的知识点仍保留，且不重复列出分节知识点。
export function groupChapterTopics(node) {
  const included = new Set();
  const groups = (node.sections || []).map((section) => ({
    chapter: section.chapter,
    topics: section.topics.filter((t) => {
      if (included.has(t.id) || !node.topics.some((item) => item.id === t.id)) return false;
      included.add(t.id);
      return true;
    })
  }));
  const direct = node.topics.filter((t) => !included.has(t.id));
  if (direct.length) groups.push({ chapter: null, topics: direct });
  return groups;
}

export function chapterVideos(resources, chapterId) {
  return (resources || []).filter((r) => r.kind === "video" && r.chapter_id === chapterId && r.page_url);
}

export function chapterVideoRow(resource, base) {
  return el("a", { class: "chapter-video", href: base + resource.page_url }, [
    resource.poster ? el("img", { src: base + resource.poster, loading: "lazy", width: "160", height: "90", alt: "" }) : icon("play", 24),
    el("strong", { text: resource.title }),
    el("span", { text: resource.duration_label || "" })
  ]);
}

function firstHref(node, base) {
  const pick = node.topics.find((t) => topicHref(t, base));
  if (pick) return topicHref(pick, base);
  const ref = node.chapter.source_ref;
  return /\.html(#|$)/.test(ref || "") ? base + ref : "";
}

function setExpanded(button, panel, expanded) {
  button.setAttribute("aria-expanded", String(expanded));
  panel.hidden = !expanded;
}

export async function mount(shell) {
  const subjectId = SUBJECT_BY_PAGE[shell.rel];
  const main = document.querySelector("main.site-main") || document.querySelector("main");
  if (!subjectId || !main) return;
  const base = shell.base;
  const courseEntry = main.querySelector(":scope > .course-entry");
  const materialsHost = main.querySelector(":scope > .site-container");
  const fallbackMap = materialsHost?.querySelector("[data-subject-map-fallback]");
  const mapTitle = fallbackMap?.querySelector("h2")?.textContent || "学习地图";
  document.body.classList.add("shell-page", "shell-subject");
  const hero = main.querySelector(".page-hero");
  if (hero) {
    hero.classList.add("subj-old-hero");
    hero.querySelector("#page-title")?.removeAttribute("id");
  }

  const model = await loadModel();
  const subject = model.subjectById.get(subjectId);
  const name = { web_design:"网页设计与制作", computer_basics:"计算机应用基础", c_language:"C 语言" }[subjectId] || shortSubjectName(subject);
  const art = { math:"math", english:"english", web_design:"web", computer_basics:"basic", network:"network", c_language:"code" }[subjectId];
  const group = ["math","english","computer_basics"].includes(subjectId) ? "公共课" : subjectId === "web_design" ? "技能考核" : "专业综合课";
  const nodes = model.chaptersOf(subjectId);
  const progress = model.subjectProgress(subjectId);
  const continued = model.continueItem();
  const { chapter: current, topic: currentTopic } = selectCurrentTopic(nodes, subjectId, continued, model.topicStatus);
  const resume = currentTopic && continued?.topic.id === currentTopic.id ? continueLocation(continued, base) : null;
  const currentHref = resume?.href || (currentTopic && topicHref(currentTopic, base)) || (current && firstHref(current, base));
  const allTopics = nodes.flatMap((node) => node.topics);
  const rootPath = new URL(shell.root).pathname;
  const relativePage = (address) => {
    const path = address.pathname.slice(rootPath.length);
    return path.endsWith("/") ? `${path}index.html` : path;
  };
  const remember = (topic, address = location, positionLabel = "") => {
    if (!topic) return;
    void saveRecentTopic({
      topicId: topic.id,
      pageUrl: relativePage(address),
      anchor: address.hash.slice(1),
      title: topic.title,
      positionLabel
    }).catch(() => {
      // 记录失败不影响科目目录与讲义跳转。
    });
  };
  const topicForCurrentHash = () => location.hash && allTopics.find((topic) => {
    const href = topicHref(topic, base);
    if (!href) return false;
    const target = new URL(href, location.href);
    return relativePage(target) === shell.rel && (target.hash === location.hash || location.hash === `#${inlineTopicId(topic)}`);
  });
  remember(topicForCurrentHash());
  addEventListener("hashchange", () => remember(topicForCurrentHash()));

  function subjectCard() {
    const button = currentHref && el("a", {
      class:"v9-primary subj-head__resume", href:currentHref,
      onclick:(event) => remember(currentTopic, event.currentTarget, resume?.label)
    }, [resume || progress.hasRecords ? "继续学习" : "开始学习", icon("chevron", 16)]);
    return el("header", {class:"v9-course"}, [
      el("img", {src:base+"assets/visuals/atlas/"+art+".svg", alt:"", width:130, height:130}),
      el("small", {text:group}), el("h1", {id:"page-title", text:name}),
      el("p", {text:currentTopic ? "讲义　"+currentTopic.title.replace(/^\d+(\.\d+)+\s*/, "") : current?.chapter.title || mapTitle}),
      button
    ]);
  }

  function topicList(node, prefix) {
    return el("div", { class: "subj-topics", id: prefix }, [
      ...chapterVideos(model.site.resources, node.chapter.id).map((r) => chapterVideoRow(r, base)),
      ...groupChapterTopics(node).flatMap((group) => [
      group.chapter ? el("h3", { class: "subj-topics__section", text: group.chapter.title }) : null,
      el("ol", { class: "subj-topics__list" }, group.topics.map((topic) => {
        const isCurrent = topic.id === currentTopic?.id;
        const href = topicHref(topic, base);
        const topicLink = el(href ? "a" : "div", {
          class: `subj-topic${isCurrent ? " is-current" : ""}`, href: href || null, "aria-current": isCurrent ? "true" : null
        }, [
          statusDot(isCurrent ? "current" : model.topicStatus(topic.id)),
          Number.isFinite(topic.order) ? el("span", { class: "subj-topic__no", text: String(topic.order) }) : null,
          el("span", { class: "subj-topic__title", text: topic.title }),
          href ? icon("chevron", 14, "subj-topic__chev") : null
        ]);
        if (href) topicLink.addEventListener("click", (event) => remember(topic, event.currentTarget));
        return el("li", {}, [topicLink]);
      }))
    ])]);
  }

  function chapterList(prefix, expandCurrent) {
    return el("ol", { class: "subj-chapters" }, nodes.map((node, index) => {
      const panel = topicList(node, `${prefix}-${index}`);
      const label = splitChapterTitle(node.chapter.title.replace(/^第[一二三四五六七八九十]+(?:板块|模块)\s*/, ""));
      const button = el("button", {
        type:"button", class:"ch-line", "aria-controls":panel.id,
        onclick:()=>setExpanded(button, panel, panel.hidden)
      }, [
        el("small",{text:String(index+1).padStart(2,"0")}),
        el("strong",{text:label.name || node.chapter.title}),
        icon("chevron",16,"ch-arrow")
      ]);
      setExpanded(button, panel, expandCurrent && node === current);
      return el("li", { class: `subj-chapter${node === current ? " is-current" : ""}` }, [button, panel]);
    }));
  }

  const collections = Array.from(materialsHost?.querySelectorAll(":scope > section:not(.page-hero)") || []);
  const hasMaterials = collections.length > 0;
  // 目录只列入口。保留各节原节点和事件，旧收藏、搜索结果和浏览器返回能直接打开对应一节。
  for (const section of collections) {
    const label = section.querySelector("h2")?.textContent.trim() ||
      (section.matches(".chapter-entry") ? "从句与句型讲义" : "配套资料");
    const group = el("details", {class:"v9-material v9-extra"}, [el("summary",{text:label})]);
    section.before(group);
    group.append(section);
  }
  function openMaterial() {
    let id;
    try { id = decodeURIComponent(location.hash.slice(1)); } catch { return; }
    const target = id && document.getElementById(id);
    if (!target || !main.contains(target)) return;
    const parent = target.closest("details.v9-extra");
    if (!parent) return;
    for (let node = parent; node; node = node.parentElement) {
      if (node.matches("details.v9-extra")) node.open = true;
    }
    // 只展开资料外层，不揭开题目答案。
    if (target.closest("details:not([open])")) return;
    requestAnimationFrame(() => target.scrollIntoView({block:"start", behavior:"instant"}));
  }
  window.addEventListener("hashchange", openMaterial);
  const route = base + "study/exam.html#/course/" + subjectId;
  const tabs = el("nav", {class:"v9-menu", "aria-label":name+"内容"}, [
    el("a", {href:"#shell-map", "aria-current":"page", text:"章节"}),
    el("a", {href:route+"/read", text:"互动讲义"}),
    el("a", {href:route+"/drill", text:"专项练习"})
  ]);
  const mapPanel = el("div", {id:"shell-map-panel"}, [chapterList("shell-map-chapter", false)]);
  const quick = el("div", {id:"shell-toc-map", class:"v9-list", hidden:true}, nodes.map((node,index) => {
    const ref = node.chapter.source_ref;
    const href = /\.html(#|$)/.test(ref || "") ? base + ref : firstHref(node,base);
    return el(href?"a":"div", {href:href || null}, [
      el("span",{class:"v9-name"}, [
        el("strong",{text:node.chapter.title}),
        el("small",{text:node.topics.length+" 个知识点"})
      ]), href ? icon("chevron",16) : null
    ]);
  }));
  function setQuick(on) {
    mapPanel.hidden = on;
    quick.hidden = !on;
    choose.textContent = on ? "展开目录" : "按章直达";
    choose.setAttribute("aria-pressed",String(on));
  }
  const choose = el("button", {type:"button","aria-controls":"shell-map-panel shell-toc-map",onclick:()=>setQuick(quick.hidden)});
  setQuick(false);
  const map = el("section", {id:"shell-map","aria-labelledby":"shell-map-title"}, [
    el("div", {class:"v9-title"}, [
      el("h2",{id:"shell-map-title",text:"课程目录"}), choose
    ]), mapPanel, quick
  ]);

  let overview = null;
  if (current) {
    const stats = current.topics.map((t) => model.topicStats(t.id));
    const t = splitChapterTitle(current.chapter.title);
    const rows = [
      ["list", "知识点", `${current.topics.length} 个`],
      ["check", "已学", stats.some((s) => s.touched) ? `${stats.filter((s) => s.touched).length} 个` : "—"],
      ["pencil", "练习", stats.some((s) => s.answered) ? `${stats.reduce((n, s) => n + s.answered, 0)} 题` : "—"],
      ["book", "错题", stats.some((s) => s.mistakes) ? `${stats.reduce((n, s) => n + s.mistakes, 0)} 道` : "—"]
    ];
    overview = el("aside", { class: "subj-overview sh-card", "aria-labelledby": "shell-ov-title" }, [
      el("h2", { class: "subj-section-title", id: "shell-ov-title" }, ["本章概览", el("small", { text: `（${t.no || t.name}）` })]),
      el("dl", { class: "subj-overview__rows" }, rows.flatMap(([ico, k, v]) => [el("dt", {}, [icon(ico, 16), k]), el("dd", { text: v })]))
    ]);
  }

  const side = el("div", {class:"v9-related"});
  const links = el("div", {class:"v9-list"});
  const related = (label,href,desc="") => {
    links.append(el("a",{href},[
      el("span",{class:"v9-name"},[el("strong",{text:label}),desc ? el("small",{text:desc}) : null]),
      icon("chevron",16)
    ]));
  };
  if (courseEntry) {
    const description = courseEntry.querySelector("p")?.textContent;
    [...courseEntry.querySelectorAll("a")].forEach((a,i) => related(a.textContent, a.getAttribute("href"), i===0 ? description : ""));
    courseEntry.remove();
  }
  if (subjectId==="c_language") {
    related("第 1–9 章系统讲义",base+"c/notes.html","27 节 · 54 题");
    related("全书总览与导图",base+"c/notes.html#overview");
    related("在线运行 C 代码",base+"study/lab.html?lang=c");
  }
  if (subjectId==="computer_basics") related("办公技能实操",base+"study/exam.html#/course/office");
  if (!courseEntry || subjectId==="web_design") related("随堂练习",base+PRACTICE[subjectId]);
  if (hasMaterials) related("学习资料","#shell-materials");
  related("讲义错题与复习",base+"study/index.html#/mistakes");
  side.append(el("div",{class:"v9-title"},[el("h2",{text:"相关内容"})]),links);
  const summary = el("div",{class:"v9-study-progress"},[
    el("span",{text:nodes.length+" 章 · "+progress.total+" 个知识点"}),
    progress.hasRecords && el("span",{text:"已学 "+progress.done+" / "+progress.total}),
    progress.hasRecords && bar(progress.pct, name+"学习进度")
  ]);
  const top = el("div",{class:"subj-shell v9-syllabus"},[
    el("div",{class:"v9-brief"},[subjectCard(),side]),
    el("div",{class:"v9-contents"},[tabs,map,summary,overview])
  ]);
  const extras = el("div",{class:"v9-reference"});
  main.insertBefore(top,materialsHost);
  top.after(extras);
  if (hasMaterials) main.insertBefore(el("div",{class:"v9-title",id:"shell-materials"},[
    el("h2",{text:"学习资料"})
  ]),materialsHost);
  fallbackMap?.remove();
  openMaterial();
  for (const link of main.querySelectorAll('a[href="#shell-map"]')) link.addEventListener("click",()=>setQuick(false));
  hydrateIcons(main);
  if (location.hash==="#shell-map" || location.hash==="#page-title" || location.hash==="#shell-materials") document.getElementById(location.hash.slice(1))?.scrollIntoView();

  import("./system-study.js")
    .then((m) => m.enhanceSubjectPage({ shell, model, subjectId }))
    .then(() => {
      const link = main.querySelector(".subj-head__resume");
      const card = currentTopic && document.getElementById(inlineTopicId(currentTopic));
      if (link && card && relativePage(link) === shell.rel && (!link.hash || link.hash === "#yyvideos")) {
        link.hash = card.id;
      }
      const target = topicForCurrentHash();
      if (target && location.hash === `#${inlineTopicId(target)}`) {
        document.getElementById(inlineTopicId(target))?.scrollIntoView({ block: "start" });
      }
    })
    .then(openMaterial)
    .then(() => import("../features/topic-kit-e2.js"))
    .then((m) => m.mountSubjectTopicKitE2({ doc: document, rel: shell.rel, root: shell.root }))
    .catch(() => {});
}
