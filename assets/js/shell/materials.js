// 旧讲义保留全部原文和链接，增强层只管理目录、练习入口与阅读位置。
import { el, icon } from "./ui.js";

const labs = {
  n41: ["认识单元格地址", "matrix"], n42: ["试试自动填充", "fill"],
  n44: ["练习条件求和", "sum"], n45: ["练习多条件排序", "sort"]
};

function shortcuts(id, number, fromMap = false) {
  const items = [fromMap ? ["读笔记", "excel-notes.html#" + id] : ["看视频", "index.html#video-4-" + number]];
  if (labs[id]) items.push([labs[id][0], "../study/exam.html#/task/" + labs[id][1]]);
  return el("div", { class: "v9-note-links" }, items.map(([text, href]) =>
    el("a", { href }, [text, icon("chevron", 14)])));
}

function notes(main) {
  const sections = [...main.querySelectorAll(".excel-note")];
  const list = el("div", { class: "v9-notes" });
  const nav = el("nav", { class: "v9-note-index", "aria-label":"笔记目录" });
  const layout = el("div", { class:"v9-note-layout" }, [nav, list]);
  sections[0].before(layout);
  const groups = sections.map((section, i) => {
    const heading = section.querySelector("h2");
    const id = section.id;
    const link = el("a", { href:"#"+id, text:heading.textContent });
    const summary = el("summary", {}, [heading, icon("chevron", 17)]);
    const details = el("details", { class:"v9-note-group" }, [summary, section]);
    section.prepend(shortcuts(id, i + 1));
    nav.append(link);
    list.append(details);
    return { details, summary, link, id };
  });
  const wide = matchMedia("(min-width: 850px)");
  function activate(target, jump) {
    for (const g of groups) {
      g.details.open = g === target;
      if (g === target) g.link.setAttribute("aria-current","location");
      else g.link.removeAttribute("aria-current");
    }
    if (target && jump) {
      if (document.activeElement?.matches(".v9-note-index a")) target.summary.focus({ preventScroll: true });
      target.details.scrollIntoView({ block:"start", behavior:"instant" });
    }
  }
  function route(jump) {
    const match = groups.find(g => "#" + g.id === location.hash);
    activate(match || (wide.matches ? groups[0] : null), !!match && jump);
  }
  for (const g of groups) {
    const pick = event => {
      if (event.ctrlKey || event.altKey || event.shiftKey || event.metaKey) return;
      event.preventDefault();
      const close = event.currentTarget === g.summary && g.details.open && !wide.matches;
      if (!close && location.hash !== "#" + g.id) history.pushState(null, "", "#" + g.id);
      if (close) history.replaceState(null, "", location.pathname + location.search);
      activate(close ? null : g, !close);
    };
    g.summary.addEventListener("click", pick);
    g.link.addEventListener("click", pick);
  }
  window.addEventListener("hashchange", () => route(true));
  wide.addEventListener("change", () => route(false));
  let printState;
  window.addEventListener("beforeprint", () => {
    printState = groups.map(g => g.details.open);
    groups.forEach(g => {g.details.open = true;});
  });
  window.addEventListener("afterprint", () => {
    if (printState) groups.forEach((g, i) => {g.details.open = printState[i];});
  });
  route(true);
}

function mathMap(main) {
  for (const row of main.querySelectorAll('[role="tablist"]')) {
    const tabs = [...row.querySelectorAll('[role="tab"]')];
    tabs.forEach(tab => {
      tab.setAttribute("aria-controls", tab.dataset.chapterTab || tab.dataset.firstTab);
      tab.tabIndex = tab.getAttribute("aria-selected") === "true" ? 0 : -1;
      tab.addEventListener("click", () => tabs.forEach(t => {t.tabIndex = t === tab ? 0 : -1;}));
    });
    row.addEventListener("keydown", e => {
      const i = tabs.indexOf(e.target);
      if (i < 0 || !["ArrowRight","ArrowLeft","Home","End"].includes(e.key)) return;
      e.preventDefault();
      const next = e.key === "Home" ? 0 : e.key === "End" ? tabs.length - 1 :
        (i + (e.key === "ArrowRight" ? 1 : -1) + tabs.length) % tabs.length;
      tabs[next].click();
      tabs[next].focus();
    });
  }
}

export function mount({ rel }) {
  const main = document.querySelector("main");
  if (rel === "jsj/excel-notes.html") notes(main);
  if (rel === "jsj/mm.html") {
    main.querySelectorAll(".mm-stage .col .c").forEach((block, i) => block.append(shortcuts("n4" + (i + 1), i + 1, true)));
  }
  if (rel === "gs/mindmap.html") mathMap(main);
  if (rel === "gs/practice.html") {
    for (const article of main.querySelectorAll(".practice-card")) {
      const links = [...article.querySelectorAll(".practice-link__count")];
      const total = links.reduce((sum, tag) => sum + parseInt(tag.textContent, 10), 0);
      article.querySelector("h2").append(el("small", { text:total + " 题" }));
    }
  }
}
