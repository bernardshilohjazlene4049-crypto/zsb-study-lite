// 讲义 / 知识点页外壳：桌面三栏（本章目录 | 讲义正文 | 学习路径 + 学习状态），手机上目录收进抽屉、学习路径放到正文后面。
// 正文节点原样搬进中栏，不改动其中任何文字。
import { loadModel, topicHref, lectureTopicUrl, pagePath, anchorOf, cnNumber } from "./model.js";
import { el, icon, bar, statusDot, shortSubjectName, formatDay, STATUS_LABEL } from "./ui.js";
import { splitChapterTitle } from "./subject.js";
import { saveRecentTopic } from "../features/recent-learning.js";
import { initReader } from "./atlas-reader.js";
import { enhanceLesson } from "./lesson-upgrade.js";

const WY = { subject: "web_design", wrap: ".wy-layout", hide: [".wy-side", ".mobile-toc-btn"] };
const WY_POINTS = { chapters: ["web.ch1", "web.ch2"], index: /^wy\/ch[12]\/index\.html$/ };
const WL = { subject: "network", wrap: ".wy-layout", hide: [".wy-side", ".mobile-toc-btn"], plain: true };
const WL_POINTS = { chapters: [1, 2, 3, 4, 5, 6].map((n) => `net.ch${n}`), index: /^wl\/ch[1-6]\/index\.html$/ };
const pointsOf = (chapterPoints) => (chapterPoints === true ? WY_POINTS : chapterPoints);
const PAGES = {
  "gs/gs1.html": { subject: "math", wrap: ".study-layout", hide: [".study-index"], hero: ".page-hero", nav: ".study-index a[href^='#']", panels: ".study-content > section", sections: true },
  "gs/gs45.html": { subject: "math", wrap: ".study-layout", hide: [".study-index"], hero: ".page-hero", before: [".route-panel"], nav: ".study-index a[href^='#']", panels: ".route-panel, .study-content > section", sections: true },
  "yy/yy5.html": { subject: "english", children: "main .site-container", panels: ":scope > section", sections: true },
  "jsj/jsj1.html": { subject: "computer_basics", wrap: "main.learn-main", hero: ".hero-area", hide: [".map-index"], panels: ".map-stage > article", sections: true, proxy: (id) => document.querySelector(`.map-index__item[data-chapter="${id.replace(/^mind-/, "")}"]`) },
  "jsj/ppt5.html": { subject: "computer_basics", wrap: "main.learn-main", hero: ".hero-area", panels: ".ppt-card-stack > article", sections: true, anchor: (t) => /^(\d\.\d)/.test(t.title) ? `chapter-${t.title.slice(0, 3)}` : "" },
  "c/notes.html": { subject: "c_language", wrap: ".study-layout", hide: [".study-index"], hero: ".page-hero", nav: ".study-index a[href^='#']", panels: ".study-content > section", sections: true, plain: true }
};

function configFor(rel) {
  if (PAGES[rel]) return PAGES[rel];
  if (/^wy\/ch[12]\/[^/]+\.html$/.test(rel)) return { ...WY, chapterPoints: WY_POINTS };
  if (/^wl\/ch[1-6]\/[^/]+\.html$/.test(rel)) return { ...WL, chapterPoints: WL_POINTS };
  if (/^wy\//.test(rel)) return WY;
  return null;
}

export function directoryTopics(topics, chapterPoints = false) {
  return chapterPoints ? topics.filter((t) => !pointsOf(chapterPoints).index.test(pagePath(t.legacy_url))) : topics;
}

// 章节页本身不在知识点顺序里：上一节 = 上一章最后一个知识点，下一节 = 本章第一个知识点。
export function chapterPageNeighbors(model, order, chapterId) {
  const k = order.findIndex((t) => model.topLevel(t.chapter_id)?.id === chapterId);
  if (k < 0) return { prev: null, next: null };
  return { prev: k > 0 ? order[k - 1] : null, next: order[k] };
}

export function lectureChapterIds(model, onPage, all, explicit = "") {
  if (explicit && model.topLevel(explicit)) return [model.topLevel(explicit).id];
  return [...new Set((onPage.length ? onPage : all.slice(0, 1)).map((t) => model.topLevel(t.chapter_id)?.id).filter(Boolean))];
}

function q(sel) { return sel ? document.querySelector(sel) : null; }

function hashTarget() {
  let id = location.hash.slice(1);
  try { id = decodeURIComponent(id); } catch { /* 保留原始 id。 */ }
  return id ? document.getElementById(id) : null;
}

const RESUME_QUESTION = ".question-card[id], [data-resume-question][id]";

function positionLabel(target) {
  const question = target?.closest(RESUME_QUESTION);
  if (question) {
    const number = /^q-(?:\d+-)?(\d+)$/.exec(question.id)?.[1];
    return question.dataset.resumeQuestion || (number ? `第 ${number} 题` : "");
  }
  const heading = "h2, h3, h4, summary";
  const label = target?.matches(heading) ? target : target?.querySelector(":scope > :is(h2, h3, h4, summary), :scope > .wy-entry-top h3");
  return label?.textContent.trim().replace(/\s+/g, " ").slice(0, 72) || "";
}

// 纯数据接口也供 node:test 使用；anchors 包含分区内全部原始 id。
export function pointTabLabel(id, original = "") {
  const numbered = /^(point|topic)-(\d+)$/.exec(id);
  if (numbered) {
    const label = (numbered[1] === "point" ? "考点" : "专题") + cnNumber(Number(numbered[2]));
    const title = original.startsWith(label) ? original.slice(label.length).replace(/^[\s:：、·.．-]+/, "") : original;
    return title.trim() || label;
  }
  const chapter = /^chapter-(\d+(?:\.\d+)+)$/.exec(id);
  return chapter ? chapter[1] : original;
}

export function panelForHash(panels, hash) {
  let id = String(hash || "").replace(/^#/, "");
  try { id = decodeURIComponent(id); } catch { /* 保留不完整的 URL 编码。 */ }
  if (!id) return null;
  return panels.find((panel) => panel.id === id || panel.anchors?.includes(id)) || null;
}

export function pointNeighbors(panels, index, order, rel) {
  if (index < 0 || index >= panels.length) return { previous: null, next: null };
  const pageIndices = order.map((topic, i) => pagePath(lectureTopicUrl(topic)) === rel ? i : -1).filter((i) => i >= 0);
  const first = pageIndices[0], last = pageIndices.at(-1);
  return {
    previous: index > 0 ? panels[index - 1] : (first > 0 ? order[first - 1] : null),
    next: index + 1 < panels.length ? panels[index + 1] : (last !== undefined ? order[last + 1] || null : null)
  };
}

function labelPrefix(topic, anchor) {
  let m = /^point-(\d+)$/.exec(anchor);
  if (m) return String(m[1]).padStart(2, "0");
  m = /^topic-(\d+)$/.exec(anchor);
  if (m) return `专题${cnNumber(Number(m[1]))}`;
  return "";
}

export function buildSkeleton(cfg) {
  let host, anchorNode, moving = [];
  if (cfg.children) {
    host = q(cfg.children);
    if (!host) return null;
    moving = [...host.children];
    anchorNode = null;
  } else {
    const wrap = q(cfg.wrap);
    if (!wrap) return null;
    host = wrap.parentElement;
    anchorNode = wrap;
    const hero = q(cfg.hero);
    moving = [hero, ...(cfg.before || []).map(q), wrap].filter(Boolean);
  }
  for (const sel of cfg.hide || []) for (const n of document.querySelectorAll(sel)) n.classList.add("lx-hidden");
  const toc = el("aside", { class: "lx-toc", id: "lx-toc", "aria-label": "本章目录" });
  const bar = el("div", { class: "lx-bar" });
  const body = el("div", { class: "lx-body" });
  const side = el("aside", { class: "lx-side", "aria-label": "学习路径与学习状态" });
  const center = el("div", { class: "lx-main" }, [bar, body]);
  const grid = el("div", { class: "lx" }, [toc, center, side]);
  if (anchorNode) host.insertBefore(grid, anchorNode);
  else host.prepend(grid);
  for (const n of moving) body.append(n);
  host.classList.add("lx-host");
  if (host.matches(".site-container") === false && host.closest(".site-container")) host.closest(".site-container").classList.add("lx-host");
  document.body.classList.add("shell-lecture");
  return { grid, toc, bar, body, side };
}

function tocItem(model, t, base, rel, cfg, current) {
  const anchor = (cfg.anchor && cfg.anchor(t)) || anchorOf(lectureTopicUrl(t));
  const samePage = pagePath(lectureTopicUrl(t)) === rel;
  const href = samePage && anchor ? `#${anchor}` : topicHref(t, base);
  const prefix = samePage ? labelPrefix(t, anchor) : "";
  const status = model.topicStatus(t.id);
  const a = el(href ? "a" : "span", { class: "lx-toc__item", href: href || null, "data-topic": t.id, "data-anchor": samePage ? anchor : null }, [
    statusDot(status, STATUS_LABEL[status]),
    prefix ? el("span", { class: "lx-toc__no", text: prefix }) : null,
    el("span", { class: "lx-toc__text", text: t.title })
  ]);
  if (t.id === current) { a.classList.add("is-current"); a.setAttribute("aria-current", "page"); }
  return el("li", {}, [a]);
}

export function tocChapterIds(chapterIds, chapterPoints = false) {
  return chapterPoints ? pointsOf(chapterPoints).chapters : chapterIds;
}

export function renderToc(model, { toc, subjectId, chapterIds, rel, base, cfg = {}, current, extras = { before: [], after: [] }, onPick }) {
  const subject = model.subjectById.get(subjectId);
  const nodes = model.chaptersOf(subjectId);
  const visibleChapterIds = tocChapterIds(chapterIds, cfg.chapterPoints);
  const mine = nodes.filter((n) => visibleChapterIds.includes(n.chapter.id)).map((n) => ({ ...n, topics: directoryTopics(n.topics, cfg.chapterPoints) }));
  const totalTopics = mine.reduce((sum, n) => sum + n.topics.length, 0);
  const subLabel = mine.length >= 3 ? `共 ${mine.length} 章 · ${totalTopics} 个知识点` : mine.map((n) => n.chapter.title).join(" · ");
  const head = el("div", { class: "lx-toc__subject" }, [
    el("a", { class: "lx-toc__subject-link", href: subject?.homeUrl ? base + subject.homeUrl : null }, [
      el("span", { class: "lx-toc__subject-icon" }, [icon("book", 18)]),
      el("span", {}, [el("strong", { text: shortSubjectName(subject) }), el("small", { text: subLabel })])
    ])
  ]);
  const p = model.progressOf(mine.flatMap((n) => n.topics));
  const prog = p.hasRecords
    ? el("div", { class: "lx-toc__progress" }, [el("div", {}, [el("span", { text: "本章进度" }), el("span", { text: `${p.pct}%` })]), bar(p.pct, "本章进度")])
    : null;

  const tabs = el("div", { class: "lx-toc__tabs", role: "tablist" });
  const panelToc = el("div", { class: "lx-toc__panel", role: "tabpanel", id: "lx-panel-toc" });
  const panelMap = el("div", { class: "lx-toc__panel", role: "tabpanel", id: "lx-panel-map", hidden: true });
  const mkTab = (label, panel, on) => {
    const b = el("button", { type: "button", class: `lx-toc__tab${on ? " is-on" : ""}`, role: "tab", "aria-selected": on ? "true" : "false", "aria-controls": panel.id, text: label });
    b.addEventListener("click", () => {
      for (const x of tabs.children) { x.classList.toggle("is-on", x === b); x.setAttribute("aria-selected", x === b ? "true" : "false"); }
      panelToc.hidden = panel !== panelToc;
      panelMap.hidden = panel !== panelMap;
    });
    return b;
  };
  tabs.append(mkTab("本章目录", panelToc, true), mkTab("学习地图", panelMap, false));

  const extraList = (items, cls) => items.length ? el("ul", { class: `lx-toc__list lx-toc__list--extra ${cls}` }, items.map((x) =>
    el("li", {}, [el("a", { class: "lx-toc__item lx-toc__item--extra", href: x.href, "data-anchor": x.href.slice(1) }, [el("span", { class: "lx-toc__no", text: x.no }), el("span", { class: "lx-toc__text", text: x.text })])]))) : null;

  panelToc.append(extraList(extras.before, "is-before") || "");
  const collapsible = mine.length >= 3 && !cfg.chapterPoints;
  const expandAll = toc.dataset.expandAll === "1";
  const groupRefs = [];
  if (collapsible) {
    const foldBtn = el("button", {
      type: "button",
      class: "lx-toc__fold-btn",
      text: expandAll ? "收起其他章" : "全部展开"
    });
    foldBtn.addEventListener("click", () => {
      const next = toc.dataset.expandAll !== "1";
      toc.dataset.expandAll = next ? "1" : "0";
      foldBtn.textContent = next ? "收起其他章" : "全部展开";
      for (const g of groupRefs) {
        const open = next || g.hasCurrent();
        g.btn.setAttribute("aria-expanded", String(open));
        g.body.hidden = !open;
      }
    });
    panelToc.append(el("div", { class: "lx-toc__fold-bar" }, [
      el("span", { text: "章节目录" }),
      foldBtn
    ]));
  }
  for (const node of mine) {
    const listWrap = el("div", { class: "lx-toc__group-body" });
    if (node.sections.length) {
      for (const sec of node.sections) {
        if (!sec.topics.length) continue;
        listWrap.append(el("h4", { class: "lx-toc__section", text: sec.chapter.title }), el("ul", { class: "lx-toc__list" }, sec.topics.map((t) => tocItem(model, t, base, rel, cfg, current))));
      }
    } else {
      listWrap.append(el("ul", { class: "lx-toc__list" }, node.topics.map((t) => tocItem(model, t, base, rel, cfg, current))));
    }
    if (collapsible) {
      const chProg = model.progressOf(node.topics);
      const isActiveCh = node.topics.some((t) => t.id === current);
      const isOpen = expandAll || isActiveCh || (!current && node === mine[0]);
      listWrap.hidden = !isOpen;
      const badgeText = chProg.hasRecords ? `${chProg.done}/${chProg.total}` : `${chProg.total}节`;
      const btn = el("button", {
        type: "button",
        class: `lx-toc__ch-btn${isActiveCh ? " is-active-ch" : ""}`,
        "aria-expanded": String(isOpen)
      }, [
        icon("chevron", 14, "lx-toc__ch-chev"),
        el("span", { class: "lx-toc__ch-name", text: node.chapter.title }),
        el("span", { class: `lx-toc__ch-badge${chProg.done === chProg.total && chProg.total > 0 ? " is-done" : ""}`, text: badgeText })
      ]);
      btn.addEventListener("click", () => {
        const nextOpen = listWrap.hidden;
        listWrap.hidden = !nextOpen;
        btn.setAttribute("aria-expanded", String(nextOpen));
      });
      const group = el("section", { class: "lx-toc__group lx-toc__group--fold", "data-chapter-id": node.chapter.id }, [btn, listWrap]);
      groupRefs.push({ btn, body: listWrap, hasCurrent: () => Boolean(listWrap.querySelector(".lx-toc__item.is-current")) });
      panelToc.append(group);
    } else {
      const heading = cfg.chapterPoints
        ? el("h3", { class: "lx-toc__chapter" }, [el("a", { href: base + node.chapter.source_ref, text: node.chapter.title })])
        : el("h3", { class: "lx-toc__chapter", text: node.chapter.title });
      const group = el("section", { class: "lx-toc__group" }, [heading, listWrap]);
      panelToc.append(group);
    }
  }
  panelToc.append(extraList(extras.after, "is-after") || "");

  panelMap.append(el("ul", { class: "lx-toc__list" }, nodes.map((node) => {
    const pp = model.progressOf(node.topics);
    const first = node.topics.map((t) => topicHref(t, base)).find(Boolean);
    const st = !pp.done ? "none" : pp.mastered === pp.total ? "mastered" : "learning";
    return el("li", {}, [el(first ? "a" : "span", { class: `lx-toc__item${chapterIds.includes(node.chapter.id) ? " is-current" : ""}`, href: first || null }, [
      statusDot(st), el("span", { class: "lx-toc__text", text: node.chapter.title }), pp.hasRecords ? el("span", { class: "lx-toc__pct", text: `${pp.pct}%` }) : null
    ])]);
  })));

  const close = el("button", { type: "button", class: "lx-toc__close", "aria-label": "关闭目录" }, [icon("close", 18)]);
  if (cfg.chapterPoints) {
    panelToc.removeAttribute("role");
    toc.replaceChildren(close, head, prog || "", panelToc);
  } else toc.replaceChildren(close, head, prog || "", tabs, panelToc, panelMap);
  toc.addEventListener("click", (e) => {
    const a = e.target.closest("a.lx-toc__item");
    if (a && onPick) onPick(a, e);
  });
  return { close };
}

export function pathCard(model, topicId, base, { compact = false } = {}) {
  const pre = model.prereqs(topicId).filter((e) => e.topic);
  const post = model.successors(topicId).filter((e) => e.topic);
  const chip = (e, dir) => {
    const href = topicHref(e.topic, base);
    return el(href ? "a" : "span", { class: `sh-chip${e.strength === "soft" && dir === "pre" ? " sh-chip--soft" : ""}`, href: href || null, "data-topic": e.topic.id, title: dir === "pre" ? (e.strength === "hard" ? "硬先修" : "软先修") : "后续" }, [el("span", { text: e.topic.title }), icon("chevron", 14)]);
  };
  const row = (label, list, dir) => el("div", { class: "lx-path__row" }, [
    el("span", { class: "lx-path__label", text: label }),
    el("div", { class: "lx-path__chips" }, list.length ? list.map((e) => chip(e, dir)) : [el("span", { class: "lx-path__none", text: dir === "pre" ? "暂无先修" : "暂无后续" })])
  ]);
  const card = el("section", { class: `sh-card lx-path${compact ? " lx-path--inline" : ""}`, "aria-label": "学习路径" }, [
    el("header", { class: "sh-card__head" }, [
      el("h2", { class: "sh-card__title" }, [icon("graph", 18), el("span", { text: "学习路径" })]),
      el("a", { class: "lx-path__graph", href: `${base}study/graph.html?topic=${encodeURIComponent(topicId)}` }, [el("span", { text: "关系图" }), icon("chevron", 14)])
    ]),
    row("先修", pre, "pre"),
    row("后续", post, "post")
  ]);
  return card;
}

export function statusCard(model, topicId, base) {
  const s = model.topicStats(topicId);
  const check = (on, text) => el("li", { class: `lx-status__item${on ? " is-on" : ""}` }, [
    el("span", { class: "lx-status__box", "aria-hidden": "true" }, on ? [icon("check", 13)] : []),
    el("span", { text }), el("span", { class: "sh-sr", text: on ? "（是）" : "（否）" })
  ]);
  const list = el("ul", { class: "lx-status__list" }, [
    check(s.answered > 0, s.total ? `已练习（${s.answered} / ${s.total} 题）` : (s.answered ? `已练习（${s.answered} 题）` : "已练习")),
    check(s.correct > 0, "有答对的题"),
    check(s.reviews > 0, s.reviews ? `已加入复习（${s.reviews} 道）` : "已加入复习"),
    check(s.mastery === "independent_once" && !s.mistakes, "已独立做对")
  ]);
  const foot = s.nextReview ? el("p", { class: "lx-status__foot" }, [icon("clock", 15), el("span", { text: `下次复习 ${formatDay(s.nextReview)}` })]) : null;
  return el("section", { class: "sh-card lx-status", "aria-label": "学习状态" }, [
    el("header", { class: "sh-card__head" }, [el("h2", { class: "sh-card__title" }, [icon("chart", 18), el("span", { text: "学习状态" })]),
      s.mistakes ? el("a", { class: "lx-path__graph", href: `${base}study/index.html#/mistakes` }, [el("span", { text: `错题 ${s.mistakes}` }), icon("chevron", 14)]) : null]),
    s.touched || s.reviews ? null : el("p", { class: "lx-status__empty", text: "还没有学习记录" }),
    list, foot
  ]);
}

export function crumbs(model, topic, base, subjectId, chapterId = "") {
  const subject = model.subjectById.get(subjectId);
  const chapter = model.topLevel(topic?.chapter_id || chapterId);
  const nav = el("nav", { class: "lx-crumbs", "aria-label": "当前位置" }, [
    el("a", { href: `${base}index.html`, class: "lx-crumbs__home", "aria-label": "首页" }, [icon("home", 15)]),
    icon("chevron", 13, "lx-crumbs__sep"),
    el("a", { href: subject?.homeUrl ? base + subject.homeUrl : null, text: shortSubjectName(subject) }),
    chapter ? icon("chevron", 13, "lx-crumbs__sep") : null,
    chapter ? el("span", { text: chapter.title }) : null,
    topic ? icon("chevron", 13, "lx-crumbs__sep") : null,
    topic ? el("span", { class: "lx-crumbs__current", "aria-current": "location", text: topic.title }) : null
  ]);
  return nav;
}

function mountPointTabs({ sk, cfg, model, tracked, anchorFor, order, rel, linkFor, openToc, closeToc, onCurrent }) {
  const panels = [...sk.body.querySelectorAll(cfg.panels)].map((node, i) => {
    if (!node.id) node.id = `lx-point-panel-${i + 1}`;
    const topic = tracked.find((t) => node.id === anchorFor(t) || node.contains(document.getElementById(anchorFor(t))));
    const originalLink = [...document.querySelectorAll(cfg.nav || "nav a[href^='#']")].find((a) => a.getAttribute("href") === `#${node.id}`);
    const original = originalLink?.querySelector(".index-label, .index-tile__name")?.textContent.trim()
      || originalLink?.querySelector(":scope > span:last-child")?.textContent.trim()
      || originalLink?.textContent.trim()
      || node.querySelector("h2, h3")?.textContent.trim() || "";
    return { id: node.id, node, topic, anchors: [...node.querySelectorAll("[id]")].map((n) => n.id), label: pointTabLabel(node.id, original) };
  });
  if (panels.length < 2) return null;
  document.body.classList.add("lx-point-mode");
  const strip = el("div", { class: "lx-point-switch" });
  const list = el("div", { class: "lx-point-tabs", role: "tablist", "aria-label": "考点切换", "aria-orientation": "horizontal" });
  const arrow = (previous) => el("button", { type: "button", class: "lx-point-arrow", "aria-label": previous ? "上一个考点" : "下一个考点", hidden: true }, [icon(previous ? "chevronLeft" : "chevron", 16)]);
  const left = arrow(true), right = arrow(false);
  const drawer = el("button", { type: "button", class: "lx-point-directory", "aria-label": "本章目录", "aria-controls": "lx-toc", "aria-expanded": "false" }, [icon("chevronDown", 18)]);
  drawer.addEventListener("click", openToc);
  strip.append(el("strong", { class: "lx-point-switch__label", text: "考点切换" }), left, list, right, drawer);
  // 手机端以系统选择器列出全部考点，宽屏保留原有可键盘切换的标签栏。
  const chapterLabel = el("span", {class:"v9-point-chapter","aria-hidden":"true"});
  const counter = el("span", {class:"v9-point-count","aria-hidden":"true"});
  const select = el("select", {class:"v9-point-select","aria-label":"跳转到本章考点"});
  for (const p of panels) select.append(el("option",{value:p.id,text:p.topic?.title || p.label}));
  const picker = el("label", {class:"v9-point-picker"}, [chapterLabel,counter,icon("chevronDown",16),select]);
  select.addEventListener("change",()=>{
    const choice=panels.find(p=>p.id===select.value);
    if(choice)activate(choice,{historyMode:"replaceState",revealBar:true});
  });
  strip.append(picker);
  // 整条放在 hero 之后；多章长页（≥3章）额外增加「章节速切」条，1 秒定位任意章。
  const hero = sk.body.querySelector(cfg.hero || ".page-hero");
  const chapterEntries = [];
  const seenCh = new Set();
  for (const p of panels) {
    const ch = p.topic && model ? model.topLevel(p.topic.chapter_id) : null;
    if (ch && !seenCh.has(ch.id)) {
      seenCh.add(ch.id);
      const sp = splitChapterTitle(ch.title);
      const segs = (sp.name || ch.title).split(/[、，,与和]/).map((s) => s.trim()).filter(Boolean);
      const shortName = ((segs[0] || "").length <= 2 && segs[1] ? `${segs[0]}${segs[1]}` : (segs[0] || ch.title)).slice(0, 4);
      const numOnly = (sp.no.match(/[0-9一二三四五六七八九十]+/) || [""])[0];
      chapterEntries.push({
        id: ch.id,
        label: numOnly ? `${numOnly}·${shortName}` : shortName,
        title: ch.title,
        firstPanel: p
      });
    }
  }
  let chPills = [];
  let chStrip = null;
  if (chapterEntries.length >= 3) {
    const overviewPanel = panels.find((p) => !p.topic) || null;
    const items = [];
    if (overviewPanel) {
      const ovBtn = el("button", { type: "button", class: "lx-ch-pill", "data-ch-id": "__overview", title: overviewPanel.label, text: "★ 总览" });
      ovBtn.addEventListener("click", () => activate(overviewPanel, { historyMode: "replaceState", revealBar: true }));
      items.push(ovBtn);
      chPills.push(ovBtn);
    }
    for (const ce of chapterEntries) {
      const b = el("button", { type: "button", class: "lx-ch-pill", "data-ch-id": ce.id, title: ce.title, text: ce.label });
      b.addEventListener("click", () => activate(ce.firstPanel, { historyMode: "replaceState", revealBar: true }));
      items.push(b);
      chPills.push(b);
    }
    chStrip = el("div", { class: "lx-ch-strip", role: "navigation", "aria-label": "按章节快速切换" }, [
      el("span", { class: "lx-ch-strip__label", text: "章节速切" }),
      el("div", { class: "lx-ch-strip__list" }, items)
    ]);
  }
  if (hero) {
    if (chStrip) { hero.after(chStrip); chStrip.after(strip); }
    else hero.after(strip);
  } else {
    if (chStrip) { sk.body.prepend(strip); sk.body.prepend(chStrip); }
    else sk.body.prepend(strip);
  }
  let active = null, printing = false, proxyObserver = null;
  let alignFrame = 0, routeFrame = 0, alignTimer = 0, layoutObserver = null;
  const alignmentCleanups = [];
  const pagers = new Map();
  const hashFor = (panel) => `#${encodeURIComponent(panel.id)}`;
  const headerBottom = () => document.querySelector(".shell-header")?.getBoundingClientRect().bottom || 0;

  function stopAlignment() {
    cancelAnimationFrame(alignFrame);
    clearTimeout(alignTimer);
    layoutObserver?.disconnect();
    layoutObserver = null;
    while (alignmentCleanups.length) alignmentCleanups.pop()();
  }
  // 一次布局帧内合并定位；图片/字体完成时仅在用户尚未滚动的短窗口内校正。
  function alignTarget(target, focus = false) {
    stopAlignment();
    let settling = true;
    const align = () => {
      cancelAnimationFrame(alignFrame);
      alignFrame = requestAnimationFrame(() => {
        if (!settling || !target.isConnected) return;
        const top = Math.min(document.documentElement.scrollHeight - innerHeight, Math.max(0, scrollY + target.getBoundingClientRect().top - headerBottom() - 16));
        if (Math.abs(scrollY - top) > 1) scrollTo({ top, behavior: "instant" });
        if (focus) {
          if (!target.hasAttribute("tabindex")) target.setAttribute("tabindex", "-1");
          target.focus({ preventScroll: true });
          focus = false;
        }
      });
    };
    const stop = () => { settling = false; stopAlignment(); };
    // stopAlignment 也取消旧目标的异步字体回调。
    const observer = new ResizeObserver(align);
    layoutObserver = observer;
    observer.observe(active?.node || target);
    // 目录与自测异步插入时，整栏的偏移也可能改变，单独观察题卡高度会遗漏这一类跳动。
    observer.observe(sk.body);
    if (target !== active?.node) observer.observe(target);
    // 浏览器首次加载/恢复历史时的原生锚点滚动可能晚于分区折叠。
    addEventListener("scroll", align, { passive: true });
    addEventListener("load", align, { once: true });
    alignmentCleanups.push(() => { removeEventListener("scroll", align); removeEventListener("load", align); });
    align();
    document.fonts?.ready.then(() => { if (layoutObserver === observer) align(); });
    alignTimer = setTimeout(stop, 4000);
  }
  for (const event of ["wheel", "touchmove", "pointerdown", "keydown"]) addEventListener(event, stopAlignment, { passive: true, capture: true });

  function showTab(panel) {
    const tab = panel.tab;
    if (!list.clientWidth) return;
    if (tab.offsetLeft < list.scrollLeft) list.scrollLeft = tab.offsetLeft;
    else if (tab.offsetLeft + tab.offsetWidth > list.scrollLeft + list.clientWidth) list.scrollLeft = tab.offsetLeft + tab.offsetWidth - list.clientWidth;
    updateOverflow();
  }
  function updateOverflow() {
    const overflow = list.scrollWidth > list.clientWidth + 1;
    left.hidden = right.hidden = !overflow;
    left.disabled = list.scrollLeft <= 1;
    right.disabled = list.scrollLeft + list.clientWidth >= list.scrollWidth - 1;
  }
  function paintPager(host, panel = active) {
    const neighbors = pointNeighbors(panels, panels.indexOf(panel), order, rel);
    host.replaceChildren(...[neighbors.previous, neighbors.next].map((item, i) => {
      const href = item ? (item.node ? hashFor(item) : linkFor(item)) : null;
      return el(href ? "a" : "button", { type: href ? null : "button", class: `sh-btn lx-pager__btn${href ? "" : " is-off"}`, href, disabled: !href, "aria-disabled": href ? null : "true" }, i === 0
        ? [icon("chevronLeft", 15), el("span", { text: "上一个考点" })]
        : [el("span", { text: "下一个考点" }), icon("chevron", 15)]);
    }));
  }
  function observeProxy() {
    if (proxyObserver) for (const panel of panels) proxyObserver.observe(panel.node, { attributes: true, attributeFilter: ["hidden"] });
  }
  function activate(panel, { proxy = true, historyMode = null, revealBar = false, focus = false, position = panel?.node } = {}) {
    if (!panel || printing) return;
    stopAlignment();
    const bounds = strip.getBoundingClientRect();
    const outOfView = bounds.top < headerBottom() || bounds.bottom > innerHeight;
    proxyObserver?.disconnect();
    if (cfg.proxy && proxy) cfg.proxy(panel.id)?.click();
    active = panel;
    select.value=panel.id;
    const currentChapter=panel.topic && model?.topLevel(panel.topic.chapter_id);
    chapterLabel.textContent=(currentChapter?.title || (chapterEntries.length>1?"章节总览":chapterEntries[0]?.title || "章节目录"))
      .replace("PowerPoint 演示文稿设计与交互","PowerPoint 演示文稿");
    counter.textContent=(panels.indexOf(panel)+1)+" / "+panels.length;
    for (const entry of panels) {
      const selected = entry === panel;
      if (selected) entry.node.removeAttribute("hidden");
      else entry.node.setAttribute("hidden", "until-found");
      entry.tab.setAttribute("aria-selected", String(selected));
      entry.tab.tabIndex = selected ? 0 : -1;
    }
    observeProxy();
    if (historyMode) history[historyMode](null, "", hashFor(panel));
    if (chPills.length) {
      const activeChId = panel.topic && model ? model.topLevel(panel.topic.chapter_id)?.id : "__overview";
      for (const pill of chPills) {
        const isOn = pill.dataset.chId === activeChId;
        pill.classList.toggle("is-on", isOn);
        if (isOn) pill.setAttribute("aria-current", "true"); else pill.removeAttribute("aria-current");
      }
    }
    onCurrent(panel.topic?.id, position);
    for (const [entry, hosts] of pagers) for (const host of hosts) paintPager(host, entry);
    showTab(panel);
    if (focus) panel.tab.focus({ preventScroll: true });
    if (revealBar && outOfView) alignTarget(strip);
  }

  panels.forEach((panel, i) => {
    // 在首次按锚点定位前，键盘已能进入横向考点栏。定位后由 activate 移交焦点。
    const tab = el("button", { type: "button", class: "lx-point-tab", id: `lx-point-tab-${i + 1}`, role: "tab", "aria-selected": "false", "aria-controls": panel.id, tabindex: i === 0 ? "0" : "-1", title: panel.topic?.title || panel.label, text: panel.label });
    panel.tab = tab;
    panel.node.classList.add("lx-point-panel");
    panel.node.setAttribute("role", "tabpanel");
    panel.node.setAttribute("aria-labelledby", tab.id);
    panel.node.setAttribute("tabindex", "0");
    list.append(tab);
    tab.addEventListener("click", () => activate(panel, { historyMode: "replaceState", revealBar: true }));
    tab.addEventListener("keydown", (event) => {
      let index = i;
      if (event.key === "ArrowLeft") index = (i + panels.length - 1) % panels.length;
      else if (event.key === "ArrowRight") index = (i + 1) % panels.length;
      else if (event.key === "Home") index = 0;
      else if (event.key === "End") index = panels.length - 1;
      else if (event.key !== "Enter" && event.key !== " ") return;
      event.preventDefault();
      activate(panels[index], { historyMode: "replaceState", revealBar: true, focus: true });
    });
    panel.node.addEventListener("beforematch", () => {
      const historyMode = panelForHash(panels, location.hash) === panel ? null : "replaceState";
      activate(panel, { historyMode });
    });
    let head = panel.node.querySelector(":scope > .topic-header, :scope > .chapter-heading, :scope > .chapter-top, :scope > .mind-head, :scope > .route-heading, :scope > .reference-heading, :scope > .index-head");
    if (!head) {
      const title = panel.node.querySelector("h2, h3");
      head = el("div");
      if (title) { title.before(head); head.append(title); } else panel.node.prepend(head);
    }
    head.classList.add("lx-point-heading");
    const top = el("div", { class: "lx-pager lx-point-pager lx-point-pager--top" });
    const bottom = el("div", { class: "lx-pager lx-point-pager lx-point-pager--bottom" });
    head.append(top);
    panel.node.append(bottom);
    pagers.set(panel, [top, bottom]);
  });
  const slide = (direction) => list.scrollBy({ left: direction * list.clientWidth * .75, behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "instant" : "smooth" });
  left.addEventListener("click", () => slide(-1));
  right.addEventListener("click", () => slide(1));
  list.addEventListener("scroll", updateOverflow, { passive: true });
  new ResizeObserver(() => { if (active) showTab(active); else updateOverflow(); }).observe(list);

  function navigateHash({ focus = false, revealContent = false } = {}) {
    cancelAnimationFrame(routeFrame);
    routeFrame = requestAnimationFrame(() => {
      const target = hashTarget();
      const panel = panelForHash(panels, location.hash) || (target && panels.find((p) => p.node.contains(target)));
      if (panel) activate(panel, { position: target || panel.node });
      else if (!active || !location.hash) activate(panels.find((p) => p.topic) || panels[0]);
      if (target) {
        for (let ancestor = target.parentElement; ancestor && ancestor !== panel?.node; ancestor = ancestor.parentElement) {
          if (ancestor.tagName === "DETAILS") ancestor.open = true;
        }
        if (revealContent) {
          const material = target.querySelector("[data-gs-source]") || target;
          if (!material.getClientRects().length) {
            sk.body.querySelector('[data-view-mode="all"][aria-pressed="false"]')?.click();
          }
        }
        // 打开整节时保留考点栏、标题和提要。题号、例题和视频仍按原锚点精确定位。
        if (target === panel?.node && panel.topic) {
          alignTarget(strip, false);
          if(focus) {
            const control = select.offsetWidth ? select : panel.tab;
            control.focus({preventScroll:true});
          }
        } else alignTarget(target, focus);
      }
    });
  }
  document.addEventListener("click", (event) => {
    const a = event.target.closest("a[href]");
    if (!a || event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || a.hasAttribute("download") || (a.target && a.target !== "_self")) return;
    const url = new URL(a.href, location.href);
    if (url.origin !== location.origin || url.pathname !== location.pathname || url.search !== location.search || !url.hash) return;
    let id = url.hash.slice(1);
    try { id = decodeURIComponent(id); } catch { /* 原始 id */ }
    if (!document.getElementById(id)) return;
    event.preventDefault();
    // 旧讲义的平滑滚动处理不能在分区切换前抢先定位。
    event.stopPropagation();
    if (sk.toc.classList.contains("is-open")) closeToc({ restoreFocus: false });
    history.pushState(null, "", url.hash);
    navigateHash({ focus: true, revealContent: Boolean(a.closest(".gs1-hero-links, .gs1-point-jumps")) });
  }, true);
  // hash-scroll 将既有校正窗口交给标签控制器，避免两个定位器互相拉动。
  globalThis.zsbHashScroll?.setNavigator(navigateHash);
  addEventListener("hashchange", navigateHash);
  addEventListener("popstate", navigateHash);

  if (cfg.proxy) {
    proxyObserver = new MutationObserver(() => {
      if (printing) return;
      const visible = panels.find((p) => !p.node.hasAttribute("hidden"));
      if (visible && visible !== active) activate(visible, { proxy: false, historyMode: "replaceState" });
    });
  }
  let printHidden = null;
  addEventListener("beforeprint", () => {
    if (printing) return;
    printing = true;
    stopAlignment();
    proxyObserver?.disconnect();
    printHidden = panels.map((p) => p.node.getAttribute("hidden"));
    for (const panel of panels) panel.node.removeAttribute("hidden");
  });
  addEventListener("afterprint", () => {
    if (!printing) return;
    panels.forEach((p, i) => { if (printHidden[i] === null) p.node.removeAttribute("hidden"); else p.node.setAttribute("hidden", printHidden[i]); });
    printing = false;
    observeProxy();
  });
  navigateHash();
  return { paintPager };
}

export async function mount(shell) {
  const cfg = configFor(shell.rel);
  if (!cfg) return;
  const sk = buildSkeleton(cfg);
  if (!sk) return;
  const base = shell.base;
  const rel = shell.rel;
  const model = await loadModel();
  const subjectId = cfg.subject;
  const all = model.topicsOfSubject(subjectId);
  const onPage = all.filter((t) => pagePath(lectureTopicUrl(t)) === rel);
  const anchorFor = (t) => (cfg.anchor && cfg.anchor(t)) || anchorOf(lectureTopicUrl(t));
  const sectionTopics = cfg.sections ? onPage.filter((t) => anchorFor(t) && document.getElementById(anchorFor(t))) : [];
  // 同一锚点只保留第一个知识点（例如五专题讲义的总入口与专题共用页面）。
  const seenAnchor = new Set();
  const tracked = sectionTopics.filter((t) => { const a = anchorFor(t); if (seenAnchor.has(a)) return false; seenAnchor.add(a); return true; });
  let current = (tracked[0] || onPage[0] || null)?.id || null;
  const explicitChapter = cfg.chapterPoints ? q(cfg.wrap)?.dataset.chapter || "" : "";
  const chapterIds = lectureChapterIds(model, onPage, all, explicitChapter);
  const remember = (topicId, target) => {
    const topic = topicId ? model.topicById.get(topicId) : null;
    if (!topic) return;
    const anchor = target?.id || anchorFor(topic);
    void saveRecentTopic({
      topicId: topic.id,
      pageUrl: rel,
      anchor,
      title: topic.title,
      positionLabel: anchor !== anchorFor(topic) ? positionLabel(target) : ""
    }).catch(() => {
      // 最近学习不影响讲义正文与现有答题记录。
    });
  };

  // 原页面目录里不是知识点的条目（如总流程、方法索引、思维导图）。
  const topicAnchors = new Set(onPage.map(anchorFor).filter(Boolean));
  const extras = { before: [], after: [] };
  if (cfg.nav) {
    let seenTopic = false;
    for (const a of document.querySelectorAll(cfg.nav)) {
      const h = a.getAttribute("href");
      if (topicAnchors.has(h.slice(1))) { seenTopic = true; continue; }
      const no = a.querySelector("span")?.textContent.trim() || "";
      let text = a.textContent.replace(/\s+/g, " ").trim();
      if (no && text.startsWith(no)) text = text.slice(no.length).trim();
      (seenTopic ? extras.after : extras.before).push({ href: h, no, text });
    }
  }

  const drawer = sk.toc;
  const backdrop = el("div", { class: "lx-backdrop", hidden: true });
  document.body.append(backdrop);
  let lastFocus = null;
  const openToc = (event) => {
    lastFocus = event.currentTarget;
    // Put both fixed elements above the lecture layout's stacking contexts.
    backdrop.after(drawer);
    drawer.classList.add("is-open");
    backdrop.hidden = false;
    document.documentElement.classList.add("lx-lock");
    drawer.setAttribute("role","dialog");
    drawer.setAttribute("aria-modal","true");
    for (const node of document.body.children) {
      if(node===backdrop || node===drawer || node.inert || node.matches("script,link,style")) continue;
      node.inert=true; node.dataset.readerInactive="";
    }
    lastFocus.setAttribute("aria-expanded", "true");
    drawer.querySelector(".lx-toc__close")?.focus();
  };
  const closeToc = ({ restoreFocus = true } = {}) => {
    if (!drawer.classList.contains("is-open")) return;
    drawer.classList.remove("is-open");
    backdrop.hidden = true;
    document.documentElement.classList.remove("lx-lock");
    for (const node of document.querySelectorAll("[data-reader-inactive]")) { node.inert=false; delete node.dataset.readerInactive; }
    drawer.removeAttribute("aria-modal");
    drawer.removeAttribute("role");
    sk.grid.prepend(drawer);
    lastFocus?.setAttribute("aria-expanded", "false");
    if (restoreFocus) lastFocus?.focus({ preventScroll: true });
  };
  matchMedia("(max-width: 820px)").addEventListener("change", (event) => {
    if (!event.matches) closeToc({ restoreFocus: false });
  });
  backdrop.addEventListener("click", closeToc);
  document.addEventListener("keydown", (e) => { if (e.key === "Escape" && drawer.classList.contains("is-open")) closeToc(); });

  const pick = (a, e) => {
    const anchor = a.dataset.anchor;
    if (anchor && cfg.proxy) {
      const target = document.getElementById(anchor);
      const btn = cfg.proxy(anchor);
      if (target && target.hidden && btn) { e.preventDefault(); btn.click(); target.scrollIntoView({ block: "start" }); history.replaceState(null, "", `#${anchor}`); }
    }
    if (drawer.classList.contains("is-open")) closeToc();
  };
  const { close } = renderToc(model, { toc: sk.toc, subjectId, chapterIds, rel, base, cfg, current, extras, onPick: pick });
  close.addEventListener("click", closeToc);

  const tocBtn = el("button", { type: "button", class: "sh-btn lx-bar__toc", "aria-controls": "lx-toc", "aria-expanded": "false" }, [icon("list", 16), el("span", { text: "本章目录" })]);
  tocBtn.addEventListener("click", openToc);
  const pager = el("div", { class: "lx-pager" });
  const crumbSlot = el("div", { class: "lx-bar__crumbs" });
  sk.bar.replaceChildren(crumbSlot, el("div", { class: "lx-bar__actions" }, [tocBtn, pager]));
  const reader=el("div",{class:"read-tools","aria-label":"讲义工具",role:"group"});
  const toggle=el("button",{type:"button","aria-pressed":"false",text:"舒适阅读"});
  const font=el("button",{type:"button","aria-pressed":"false",title:"放大讲义正文",text:"大字"});
  const setView=(button,cls,on)=>{
    document.body.classList.toggle(cls,on);
    button.setAttribute("aria-pressed",String(on));
  };
  for(const [button,cls] of [[toggle,"focus-reading"],[font,"large-reading"]]){
    try{setView(button,cls,localStorage.getItem("zsb."+cls)==="1");}catch{}
    button.onclick=()=>{
      const on=!document.body.classList.contains(cls);
      setView(button,cls,on);
      try{localStorage.setItem("zsb."+cls,on?"1":"0");}catch{}
    };
  }
  reader.append(toggle,font,el("a",{href:base+"study/exam.html#/course/"+subjectId,text:"本课讲练　›"}));
  const examples = {
    math: [["wave","定积分"],["tangent","切线斜率"],["limit","极限与连续"],["partial","偏导数"]],
    c_language: [["offset","指针步长"],["loop","循环跟踪"],["divide","类型转换"],["array","指针偏移"]],
    english: [["relative","关系词"],["clause","定语从句"],["reading","阅读定位"],["notice","通知写作"]],
    computer_basics: [["unsigned","位权"],["bits","二进制"],["system","快捷方式"],["word","打印范围"]],
    network: [["prefix","地址块"],["subnet","子网划分"],["layers","协议分层"],["protocol","访问网站"]],
    web_design: [["flex","弹性布局"],["box","盒模型"],["paths","相对路径"],["form","表单"]]
  }[subjectId];
  const atlas = initReader({sk,shell,reader,examples,pager,tocBtn,subjectId});
  const pagerActions=sk.bar.querySelector(".lx-bar__actions");
  if (pagerActions) {
    const settings = el("button",{type:"button",class:"v9-lx-tune","aria-label":"阅读设置",html:shell.svg("sliders",18),
      onclick:()=>document.querySelector(".v9-preferences")?.click()});
    pagerActions.append(settings);
  }

  const order = directoryTopics(all.filter((t) => topicHref(t, base)), cfg.chapterPoints);
  const linkFor = (t) => {
    const a = anchorFor(t);
    return pagePath(lectureTopicUrl(t)) === rel && a ? `#${a}` : topicHref(t, base);
  };
  let pointTabs = null;
  function paint() {
    const topic = current ? model.topicById.get(current) : null;
    crumbSlot.replaceChildren(crumbs(model, topic, base, subjectId, explicitChapter));
    const i = topic ? order.findIndex((t) => t.id === topic.id) : -1;
    const { prev, next } = i < 0 && explicitChapter ? chapterPageNeighbors(model, order, explicitChapter)
      : { prev: i > 0 ? order[i - 1] : null, next: i >= 0 && i < order.length - 1 ? order[i + 1] : null };
    if (pointTabs) pointTabs.paintPager(pager);
    else pager.replaceChildren(
      el(prev ? "a" : "span", { class: `sh-btn lx-pager__btn${prev ? "" : " is-off"}`, href: prev ? linkFor(prev) : null, "aria-disabled": prev ? null : "true", title: prev?.title || null }, [icon("chevronLeft", 15), el("span", { text: "上一节" })]),
      el(next ? "a" : "span", { class: `sh-btn lx-pager__btn${next ? "" : " is-off"}`, href: next ? linkFor(next) : null, "aria-disabled": next ? null : "true", title: next?.title || null }, [el("span", { text: "下一节" }), icon("chevron", 15)])
    );
    const memo = sk.side.querySelector(".lesson-side-card");
    sk.side.replaceChildren(...(topic ? [pathCard(model, topic.id, base), statusCard(model, topic.id, base)] : []));
    if (memo) sk.side.append(memo);
    if (cfg.chapterPoints) {
      const targets = [...sk.body.querySelectorAll(".wy-entry, #extension, #mindmap, #video, #practice")];
      if (targets.length) sk.side.append(el("section", { class: "sh-card wy-page-toc" }, [
        el("h2", { class: "sh-card__title", text: "本页内容" }),
        el("nav", { "aria-label": "本页内容" }, targets.map((n) => el("a", { href: `#${n.id}`, text: n.querySelector("h2")?.textContent || "" })))
      ]));
    }
    for (const a of sk.toc.querySelectorAll(".lx-toc__item[data-topic]")) {
      const on = a.dataset.topic === current;
      a.classList.toggle("is-current", on);
      if (on) a.setAttribute("aria-current", "true"); else a.removeAttribute("aria-current");
    }
    const activeItem = sk.toc.querySelector(".lx-toc__item.is-current");
    const activeGroup = activeItem?.closest(".lx-toc__group--fold");
    if (activeGroup) {
      const body = activeGroup.querySelector(".lx-toc__group-body");
      const btn = activeGroup.querySelector(".lx-toc__ch-btn");
      if (body && body.hidden) {
        body.hidden = false;
        btn?.setAttribute("aria-expanded", "true");
      }
      for (const b of sk.toc.querySelectorAll(".lx-toc__ch-btn")) {
        b.classList.toggle("is-active-ch", b === btn);
      }
    }
  }
  paint();

  let sysController = null;
  let activeTopicId = current;
  if (tracked.length > 1) {
    pointTabs = mountPointTabs({ sk, cfg, model, tracked, anchorFor, order, rel, linkFor, openToc, closeToc,
      onCurrent: (id, position) => {
        activeTopicId = id || null;
        if (id) {
          current = id;
          remember(id, position);
        }
        paint();
        sysController?.refreshCard?.();
        atlas.sync();
      } });
    paint();
  }
  if (!pointTabs) {
    document.body.classList.add("lx-single");
    const rememberHash = () => {
      const target = hashTarget();
      const topic = onPage.find((t) => anchorFor(t) === target?.id);
      activeTopicId = topic?.id || current;
      remember(activeTopicId, target && sk.body.contains(target) ? target : null);
    };
    rememberHash();
    addEventListener("hashchange", rememberHash);
  }
  sk.body.addEventListener("click", (event) => {
    const question = event.target.closest(RESUME_QUESTION);
    if (question) remember(activeTopicId, question);
  }, true);
  if (!cfg.plain) await enhanceLesson({ shell, sk, current });
  atlas.prepare();
  document.addEventListener("zsb:learning-updated", async () => {
    const fresh = await loadModel();
    Object.assign(model, fresh);
    const { close: nextClose } = renderToc(model, { toc: sk.toc, subjectId, chapterIds, rel, base, cfg, current, extras, onPick: pick });
    nextClose.addEventListener("click", closeToc);
    paint();
  });
  import("./system-study.js")
    .then((m) => m.enhanceLecturePage({ shell, sk, model, subjectId, order, getCurrent: () => activeTopicId, isMultiTab: tracked.length > 1 }))
    .then((ctrl) => {
      sysController = ctrl;
      atlas.sync();
      const target = hashTarget();
      if (target && sk.body.contains(target) && !target.getClientRects().length) {
        const allView = sk.body.querySelector('[data-view-mode="all"][aria-pressed="false"]');
        if (allView) {
          allView.click();
          if (target.getClientRects().length) target.scrollIntoView({ block: "start" });
        }
      }
      void import("../features/topic-kit-e2.js")
        .then(({ mountLectureTopicKitE2 }) => mountLectureTopicKitE2({ doc: document, rel, root: shell.root }))
        .then(atlas.prepare)
        .catch(() => {});
    })
    .catch(() => {});
}
