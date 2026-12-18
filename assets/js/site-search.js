// 先匹配结构化知识点与课程目录，再补充全文、例题与原图结果。
import { createSearchMatcher, englishExerciseItems, excerptText, groupResults, knowledgeScore, pageHeading, projectSearchCards, readEnglishExercises, resultHref, sectionHeading } from "./site-search-format.js";
import { findReviewTopics, mergeSearchResults } from "./site-search-topics.js";
import { loadSite, buildModel, topicHref } from "./shell/model.js";
import { el, icon, SUBJECT_ICON, shortSubjectName } from "./shell/ui.js";
import { hydrateIcons } from "./shell/common.js";

const input = document.querySelector("#zsb-search");
const form = document.querySelector("#zsb-search-form");
const status = document.querySelector("#zsb-search-status");
const list = document.querySelector("#zsb-search-results");
const tabs = document.querySelector("#srch-tabs");
const kinds = document.getElementById("search-kinds");
const filters = document.querySelector("#srch-filters");
const filterBtn = document.querySelector("#srch-filter-btn");
const mobileFilters = matchMedia("(max-width: 820px)");
const clearBtn = document.querySelector("#srch-clear");
const params = new URLSearchParams(location.search);
input.value = params.get("q") || "";
hydrateIcons();

const TYPES = [["topic", "知识点", "list"], ["chapter", "章节", "book"], ["source", "课堂原图", "file"], ["example", "例题 / 自测", "list"], ["doc", "讲义 / 资料", "file"]];
const SUBJECT_BY_DIR = { gs: "math", yy: "english", jsj: "computer_basics", c: "c_language", wy: "web_design", wl: "network" };
const ROOT = new URL("../../", import.meta.url);
const MATH_LECTURE = new URL("gs/gs1.html", ROOT);
const ENGLISH_LECTURE = new URL("yy/yy5.html", ROOT);
const DOC_BATCH = 8;
const DOC_MAX = 30;
const OTHER_SUBJECT = "__other";
const state = { query: "", items: [], subject: "", types: new Set(TYPES.map((t) => t[0])), subjects: new Set(), expanded: new Set(), moreDocs: null };
let serial = 0, model = null, modelPromise, pagefindPromise, noteSupportPromise, searchDataPromise, cardsPromise, englishPromise, mathLecturePromise;

function loadSearchData() {
  if (!searchDataPromise) {
    searchDataPromise = fetch(new URL("data/search-index.json", ROOT))
      .then((response) => response.ok ? response.json() : null)
      .catch(() => null);
  }
  return searchDataPromise;
}

function loadUnbuiltCards() {
  if (!cardsPromise) {
    cardsPromise = fetch(new URL("data/topic-cards.json", ROOT))
      .then((response) => response.ok ? response.json() : {})
      .then((data) => projectSearchCards(data.cards))
      .catch(() => ({}));
  }
  return cardsPromise;
}

function renderDiscoveryHub() {
  const groups = [
    ["数据库", ["SQL 分组筛选", "范式", "子查询", "索引"]],
    ["办公技能", ["混合引用", "前导零", "修订", "目录与域"]],
    ["英语", ["非谓语动词", "定语从句", "虚拟语气", "时态"]],
    ["高等数学", ["等价无穷小", "二重积分", "空间平面", "定积分"]],
    ["计算机基础", ["Excel", "SQL", "操作系统", "Word"]],
    ["C 语言", ["指针", "二维数组", "static", "scanf", "switch", "递归"]],
    ["网页设计", ["Flex", "HTML 表单", "盒模型", "选择器", "浮动", "表格"]],
    ["计算机网络", ["CIDR", "子网划分", "IP 分片", "RIP", "以太网", "IPv6"]]
  ];
  list.replaceChildren(
    el("section", { class: "sh-card srch-hub", "aria-label": "常用考点与工具" }, [
      el("div", { class: "srch-hub__head" }, [
        el("div", {}, [
          el("h2", { class: "srch-hub__title", text: "常搜考点" }),
          el("p", { class: "srch-hub__hint", text: "可输入拼音、缩写或符号。" })
        ]),
        el("div", { class: "srch-hub__tools" }, [
          el("a", { class: "sh-btn", href: "./study/lab.html" }, [icon("code", 18), "代码实操"]),
          el("a", { class: "sh-btn", href: "./c/notes.html" }, [icon("book", 18), "C 语言讲义"])
        ])
      ]),
      el("div", { class: "srch-hub__grid" }, groups.map(([cat, words]) =>
        el("div", { class: "srch-hub__cat" }, [
          el("span", { class: "srch-hub__label", text: cat }),
          el("div", { class: "srch-suggestions" }, words.map((w) => el("a", {
            href: `?q=${encodeURIComponent(w)}`,
            onclick: (ev) => {
              if (ev.metaKey || ev.ctrlKey || ev.shiftKey || ev.altKey) return;
              ev.preventDefault();
              input.value = w;
              search(w);
            },
            text: w
          })))
        ])
      ))
    ])
  );
}

function sourceTitle(file) {
  const stem = String(file || "").replace(/\.(png|jpe?g|webp)$/i, "");
  const match = stem.match(/^\d+_(?:p\d+_)?(.+)$/);
  return (match?.[1] || stem).replaceAll("_", " ");
}

function getModel() {
  if (!modelPromise) {
    modelPromise = loadSite().then((site) => {
      model = buildModel(site, { ok: true, attempts: [], mistakes: [], progress: [] });
      return model;
    }).catch((error) => { console.warn("站点目录搜索失败", error); return null; });
  }
  return modelPromise;
}

function loadIndex() {
  if (!pagefindPromise) {
    pagefindPromise = import("../../pagefind/pagefind.js").then(async (engine) => {
      await engine.options({ baseUrl: ROOT.pathname });
      await engine.init();
      return engine;
    });
  }
  return pagefindPromise;
}

function subjectForUrl(url) {
  const root = ROOT.pathname;
  const path = new URL(url, location.href).pathname;
  const rel = path.startsWith(root) ? path.slice(root.length) : path.replace(/^\//, "");
  if (rel === "notes/network.html" || rel === "notes/network-review.html") return "network";
  if (rel === "notes/web.html" || rel === "notes/web-review.html") return "web_design";
  if (rel === "notes/index.html") return "";
  return SUBJECT_BY_DIR[rel.split("/")[0]] || "";
}

function catalogItems(m, matcher, cardsMap = {}) {
  const out = [];
  for (const subject of m?.subjects || []) {
    for (const node of m.chaptersOf(subject.id)) {
      const first = node.topics.map((t) => topicHref(t, "")).find(Boolean);
      if (matcher(node.chapter.title) && first) out.push({ type: "chapter", subject: subject.id, title: node.chapter.title, meta: shortSubjectName(subject), href: first, score: 32 });
      for (const t of node.topics) {
        const card = cardsMap[t.id];
        const extraAliases = card ? [card.summary, ...(card.must_know || []).slice(0, 3)] : [];
        const score = knowledgeScore(t.title, [...(t.aliases || []), ...extraAliases], matcher);
        if (!score) continue;
        const href = topicHref(t, "");
        if (!href) continue;
        const sec = m.sectionOf(t);
        out.push({
          type: "topic",
          subject: subject.id,
          topicId: t.id,
          title: t.title,
          meta: [node.chapter.title, sec?.title].filter(Boolean).join(" · "),
          excerpt: card?.summary || t.blurb || "",
          href,
          score
        });
      }
    }
  }
  return out;
}

async function findDocPages(q, isCurrent) {
  const engine = await loadIndex();
  if (!isCurrent()) return [];
  const result = await engine.search(q.normalize("NFKC"));
  return result.results.slice(0, DOC_MAX);
}

async function docItems(pages) {
  const results = await Promise.allSettled(pages.map((page) => page.data()));
  const raw = results.flatMap((result) => result.status === "fulfilled" ? [result.value] : []);
  if (pages.length && !raw.length) throw results[0].reason;
  const out = [];
  for (const group of groupResults(raw, 4)) {
    const page = pageHeading(group.entry);
    for (const part of group.parts) {
      const url = resultHref(part?.url || group.entry.url);
      out.push({ type: "doc", subject: subjectForUrl(url), title: sectionHeading(part, group.entry) || page || "讲义", meta: page, excerpt: excerptText(part, group.entry), href: url, score: 10 });
    }
  }
  return out;
}

async function unbuiltEnglishItems(matcher, query, catalog, docsPromise) {
  const fromLecture = (item) => item.subject === "english" && new URL(item.href, ROOT).pathname === ENGLISH_LECTURE.pathname;
  const questionReference = /^(?:#?q-|英语\s*)?[4-8]-\d+$/i.test(query.normalize("NFKC"));
  if (!questionReference && !catalog.some((item) => item.subject === "english") && !(await docsPromise.catch(() => [])).some(fromLecture)) return [];
  if (!englishPromise) {
    englishPromise = fetch(ENGLISH_LECTURE).then(async (response) => {
      if (!response.ok) throw new Error(`English lecture ${response.status}`);
      return readEnglishExercises(await response.text());
    }).catch((error) => { englishPromise = null; throw error; });
  }
  return englishExerciseItems(await englishPromise, matcher);
}

function supportItems(matcher) {
  if (!noteSupportPromise) {
    noteSupportPromise = Promise.all([
      fetch(new URL("notes/data/topic-links.json", ROOT)).then((r) => r.json()),
      fetch(new URL("notes/data/network-sources.json", ROOT)).then((r) => r.json()),
      fetch(new URL("notes/data/web-sources.json", ROOT)).then((r) => r.json())
    ]).then(([links, network, web]) => ({ links, sources: [...network.items, ...web.items] }));
  }
  return noteSupportPromise.then(({ links, sources }) => {
    const sourceItems = sources
      .filter((item) => matcher(`${item.id} ${item.file} ${sourceTitle(item.file)} ${item.kind} ${item.readable ? "高清资料" : "待补高清原图"} ${item.note || ""}`))
      .map((item) => ({
        type: "source",
        subject: item.subject,
        title: sourceTitle(item.file),
        meta: `${item.subject === "network" ? "计算机网络" : "网页制作基础"} · ${item.kind}${item.readable ? "" : " · 待补高清"}`,
        excerpt: item.note,
        href: `notes/sources.html?subject=${encodeURIComponent(item.subject)}&source=${encodeURIComponent(item.id)}#source-${item.id}`,
        score: item.readable ? 22 : 20
      }));
    const exampleItems = links.examples
      .filter((item) => matcher(`${item.title} ${item.id}`))
      .map((item) => ({
        type: "example",
        subject: item.subjectId,
        title: item.title,
        meta: `${item.subjectId === "network" ? "计算机网络" : "网页制作基础"} · 关联 ${item.sourceIds.length} 张依据资料`,
        href: `notes/${item.href}`,
        score: 34
      }));
    return [...exampleItems, ...sourceItems];
  });
}

function loadMathLecture() {
  if (!mathLecturePromise) {
    mathLecturePromise = fetch(MATH_LECTURE).then(async (response) => {
      if (!response.ok) throw new Error(`Math lecture ${response.status}`);
      // The existing lecture is the source for its authored exercises and original photos.
      // Template content stays inert and does not request lecture media.
      const template = document.createElement("template");
      template.innerHTML = (await response.text()).replace(/^\s*<!doctype[^>]*>/i, "");
      const lecture = template.content;
      const chapter = lecture.querySelector("title")?.textContent.trim().split(" · ")[0] || "高等数学第一章";
      const context = (node) => {
        const section = node.closest(".topic-section");
        return { point: section?.id, topic: section?.querySelector(":scope > .topic-header .topic-title")?.textContent.trim() };
      };
      const questions = [...lecture.querySelectorAll('article[id^="q-"][data-question]')].flatMap((card) => {
        const stem = card.querySelector(".question-stem");
        if (!stem) return [];
        stem.querySelector(".question-lead")?.remove();
        for (const formula of stem.querySelectorAll("[aria-label]")) formula.textContent = formula.getAttribute("aria-label");
        const text = stem.textContent.replace(/\s+/g, " ").trim();
        return [{ id: card.id, label: card.dataset.question, text, ...context(card) }];
      });
      const photoContexts = new Map();
      for (const button of lecture.querySelectorAll("[data-open-photo][data-photos]")) {
        const info = { ...context(button), entry: button.closest(".wy-entry")?.querySelector("h3")?.textContent.trim() };
        for (const number of button.dataset.photos.split(",")) {
          if (!photoContexts.has(number)) photoContexts.set(number, []);
          photoContexts.get(number).push(info);
        }
      }
      const photos = [...lecture.querySelectorAll("[data-photo-number][data-photo]")].map((button) => ({
        number: Number(button.dataset.photoNumber),
        title: button.textContent.trim(),
        href: new URL(button.dataset.photo, MATH_LECTURE).pathname,
        contexts: photoContexts.get(button.dataset.photoNumber) || []
      }));
      return { chapter, questions, photos };
    }).catch((error) => {
      mathLecturePromise = null;
      console.warn("高数第一章练习与原图索引加载失败", error);
      return null;
    });
  }
  return mathLecturePromise;
}

async function mathLectureItems(m, matcher, query, catalog, docsPromise) {
  const fromLecture = (item) => item.subject === "math" && new URL(item.href, ROOT).pathname === MATH_LECTURE.pathname;
  const normalized = query.normalize("NFKC");
  const exerciseReference = /^(?:#?q-)?(?:[1-9]|1[01]|补)-\d+$/i.test(normalized);
  const photoReference = /^(?:(?:高数|高等数学)[\s·]*)?(?:第一章[\s·]*)?(?:课堂)?原图\s*(\d+)?$/.exec(normalized);
  if (!exerciseReference && !photoReference && !catalog.some(fromLecture) && !(await docsPromise.catch(() => [])).some(fromLecture)) return [];
  const lecture = await loadMathLecture();
  if (!lecture) return [];

  const termsByPoint = new Map();
  for (const topic of (m?.chaptersOf("math") || []).flatMap((node) => node.topics)) {
    const href = topicHref(topic, "");
    if (!href) continue;
    const url = new URL(href, ROOT);
    if (url.pathname !== MATH_LECTURE.pathname || !url.hash) continue;
    const point = url.hash.slice(1);
    const terms = termsByPoint.get(point) || [];
    terms.push(topic.title, ...(topic.aliases || []));
    termsByPoint.set(point, terms);
  }
  const matchesTopic = ({ point, topic, entry }) => [topic, entry, ...(termsByPoint.get(point) || [])].some(matcher);
  const questions = lecture.questions.flatMap((item) => {
    const direct = [item.id, `#${item.id}`, item.label, item.text].some(matcher);
    if (!direct && !matchesTopic(item)) return [];
    return [{
      type: "example", subject: "math",
      title: `${item.topic || "补充练习"} · 第 ${item.label} 题`,
      meta: lecture.chapter,
      excerpt: item.text.length > 180 ? `${item.text.slice(0, 177)}…` : item.text,
      href: `${MATH_LECTURE.pathname}#${encodeURIComponent(item.id)}`,
      score: direct ? 34 : 24
    }];
  });
  const photos = lecture.photos.flatMap((item) => {
    const direct = photoReference && (!photoReference[1] || Number(photoReference[1]) === item.number);
    if (!direct && !matcher(`${lecture.chapter} ${item.title}`) && !item.contexts.some(matchesTopic)) return [];
    const topics = [...new Set(item.contexts.map(({ topic }) => topic).filter(Boolean))];
    return [{
      type: "source", subject: "math", title: item.title,
      meta: lecture.chapter, excerpt: topics.join(" · "), href: item.href, score: 22
    }];
  });
  return [...questions, ...photos];
}

function counts(items, key) {
  const map = new Map();
  for (const it of items) map.set(it[key], (map.get(it[key]) || 0) + 1);
  return map;
}

function matchesSubject(it) {
  return !state.subject || it.subject === (state.subject === OTHER_SUBJECT ? "" : state.subject);
}

const quickKinds = [["", "全部"], ["read", "讲义"], ["work", "实操"], ["quiz", "练习"], ["files", "资料"]];
const resultKind = (item) => {
  if (item.href.includes("exam.html#/task/")) return "work";
  if (item.type === "example") return "quiz";
  if (item.type === "source" || item.href.includes("notes/sources.html")) return "files";
  return "read";
};
function renderKinds() {
  const focused = kinds.contains(document.activeElement);
  kinds.hidden = !state.items.length;
  kinds.replaceChildren(...quickKinds.map(([key, label]) =>
    el("button", {
      type:"button", text:label, "aria-pressed":String((state.kind || "") === key),
      onclick:() => {
        state.kind = key;
        state.expanded.clear();
        paint();
      }
    })
  ));
  if(focused) kinds.querySelector('[aria-pressed="true"]')?.focus({preventScroll:true});
}

function visible() {
  return state.items.filter((it) => state.types.has(it.type)
    && matchesSubject(it)
    && (!state.kind || resultKind(it) === state.kind)
    && (!state.subjects.size || state.subjects.has(it.subject)));
}

function searchableSubjects() {
  const list = [...(model?.subjects || [])];
  for (const [id,name] of [["database","数据库"],["office","办公技能"]]) {
    if (!list.some(s=>s.id===id)) list.push({id,name});
  }
  return list;
}
function subjectName(id) {
  if(id==="office") return "办公技能";
  if(id==="database") return "数据库";
  const s = model?.subjectById.get(id);
  return s ? shortSubjectName(s) : "其他";
}

function renderTabs() {
  const bySubject = counts(state.items.filter((it) => state.types.has(it.type)), "subject");
  const entries = [["", "全部", [...bySubject.values()].reduce((a, b) => a + b, 0)], ...searchableSubjects().filter((s) => bySubject.get(s.id) || s.id === state.subject).map((s) => [s.id, shortSubjectName(s), bySubject.get(s.id) || 0])];
  if (bySubject.get("")) entries.push([OTHER_SUBJECT, "其他", bySubject.get("")]);
  tabs.replaceChildren(...entries.map(([id, label, n]) => {
    const on = state.subject === id;
    const b = el("button", { type: "button", role: "tab", class: `srch-tab${on ? " is-on" : ""}`, "aria-selected": String(on) }, [label, el("span", { class: "srch-tab__n", text: `（${n}）` })]);
    b.addEventListener("click", () => { state.subject = id; state.subjects.clear(); paint(); tabs.querySelector('[aria-selected="true"]')?.focus(); });
    return b;
  }));
  tabs.hidden = !state.items.length;
}

function checkbox(id, label, n, checked, onChange) {
  const box = el("input", { id, type: "checkbox" });
  box.checked = checked;
  box.addEventListener("change", () => onChange(box.checked));
  return el("label", { class: "srch-check" }, [box, el("span", { text: label }), el("span", { class: "srch-check__n", text: `（${n}）` })]);
}

function resetFilters() {
  state.kind = "";
  state.types = new Set(TYPES.map(([id]) => id));
  state.subjects.clear();
  state.subject = "";
}

function renderFilters() {
  const activeId = filters.contains(document.activeElement) ? document.activeElement.id : "";
  const byType = counts(state.items.filter(matchesSubject), "type");
  const bySubject = counts(state.items.filter((it) => state.types.has(it.type)), "subject");
  const head = el("div", { class: "srch-filters__head" }, [el("h2", { text: "筛选" }), el("button", { id: "srch-filter-close", type: "button", class: "lx-toc__close srch-filters__close", "aria-label": "关闭筛选" }, [icon("close", 18)])]);
  head.querySelector("button").addEventListener("click", closeFilters);
  const typeGroup = el("fieldset", { class: "srch-fieldset" }, [el("legend", { text: "结果类型" }), ...TYPES.map(([id, label]) => checkbox(`srch-type-${id}`, label, byType.get(id) || 0, state.types.has(id), (on) => { if (on) state.types.add(id); else state.types.delete(id); paint(); }))]);
  const subjectGroup = el("fieldset", { class: "srch-fieldset" }, [el("legend", { text: "所属科目" }), ...searchableSubjects().filter((s) => bySubject.get(s.id)).map((s) => checkbox(`srch-subject-${s.id}`, shortSubjectName(s), bySubject.get(s.id), state.subjects.has(s.id), (on) => { if (on) state.subjects.add(s.id); else state.subjects.delete(s.id); state.subject = ""; paint(); }))]);
  const reset = el("button", { id: "srch-filter-reset", type: "button", class: "sh-btn", text: "重置" });
  reset.addEventListener("click", () => { resetFilters(); paint(); });
  const apply = el("button", { type: "button", class: "sh-btn sh-btn--primary", text: "应用" });
  apply.addEventListener("click", closeFilters);
  filters.replaceChildren(head, typeGroup, subjectGroup, el("div", { class: "srch-filters__foot" }, [reset, apply]));
  filters.hidden = !state.items.length;
  filterBtn.hidden = !state.items.length;
  if (activeId) document.getElementById(activeId)?.focus();
}

function syncFilterPanel() {
  const open = mobileFilters.matches && filters.classList.contains("is-open");
  filters.inert = mobileFilters.matches && !open;
  filterBtn.setAttribute("aria-expanded", String(open));
  document.documentElement.classList.toggle("lx-lock", open);
  if (open) {
    filters.setAttribute("role", "dialog");
    filters.setAttribute("aria-modal", "true");
    filters.scrollTop=0;
  } else {
    filters.removeAttribute("role");
    filters.removeAttribute("aria-modal");
  }
}

function openFilters() {
  if (!mobileFilters.matches) return;
  filters.classList.add("is-open");
  syncFilterPanel();
  filters.querySelector("button")?.focus();
}

function closeFilters() {
  if (!filters.classList.contains("is-open")) return;
  filters.classList.remove("is-open");
  syncFilterPanel();
  if (mobileFilters.matches) filterBtn.focus();
}

filterBtn.addEventListener("click", openFilters);
tabs.addEventListener("keydown", (event) => {
  const buttons = Array.from(tabs.querySelectorAll("button"));
  const i = buttons.indexOf(document.activeElement);
  if (i < 0 || !["ArrowLeft","ArrowRight","Home","End"].includes(event.key)) return;
  event.preventDefault();
  const next = event.key === "Home" ? 0 : event.key === "End" ? buttons.length-1 :
    (i + (event.key === "ArrowLeft" ? -1 : 1) + buttons.length) % buttons.length;
  buttons[next].click();
});
mobileFilters.addEventListener("change", () => { filters.classList.remove("is-open"); syncFilterPanel(); });
filters.addEventListener("keydown", (event) => {
  if (event.key !== "Tab" || !filters.classList.contains("is-open")) return;
  const controls = [...filters.querySelectorAll("button, input")];
  const first = controls[0];
  const last = controls.at(-1);
  if (event.shiftKey ? document.activeElement === first : document.activeElement === last) {
    event.preventDefault();
    (event.shiftKey ? last : first)?.focus();
  }
});
syncFilterPanel();

function itemNode(it, best = false) {
  const ico = resultKind(it) === "work" ? (it.subject === "database" ? "layers" : "pencil") : it.type === "topic" || it.type === "example" ? "list" : it.type === "chapter" ? "book" : "file";
  return el("a", { class: best ? "srch-item srch-item--best" : "srch-item", href: it.href }, [
    el("span", { class: "srch-item__icon" }, [icon(ico, 16)]),
    el("span", { class: "srch-item__body" }, [
      el("strong", { text: it.title }),
      el("small", { text: [resultKind(it) === "work" ? "原创" : TYPES.find((t) => t[0] === it.type)[1], it.meta].filter(Boolean).join(" · ") }),
      it.excerpt && resultKind(it) !== "work" ? el("span", { class: "srch-item__excerpt", text: it.excerpt }) : null
    ]),
    icon("chevron", 16, "srch-item__chev")
  ]);
}

function paint() {
  // 课程标签与地址保持一致，清除筛选后刷新也不会恢复旧科目。
  const url = new URL(location.href);
  const scope = state.subject === OTHER_SUBJECT ? "" : state.subject;
  if ((url.searchParams.get("subject") || "") !== scope) {
    if (scope) url.searchParams.set("subject", scope);
    else url.searchParams.delete("subject");
    history.replaceState(null, "", url);
  }
  const focusedHref = document.activeElement?.closest(".srch-item")?.getAttribute("href");
  renderTabs();
  renderKinds();
  renderFilters();
  const items = visible();
  const moreDocs = state.moreDocs;
  const ticket = serial;
  const more = moreDocs && state.types.has("doc") ? el("button", {
    type: "button", class: "sh-btn srch-more-docs", text: "查看更多全文结果",
    onclick: async (event) => {
      const button = event.currentTarget;
      button.disabled = true;
      try {
        await moreDocs();
        if (ticket !== serial || button.isConnected) return;
        (list.querySelector(".srch-more-docs") || [...list.querySelectorAll(".srch-item, .srch-more")].at(-1))?.focus();
      } catch (error) {
        if (!button.isConnected) return;
        button.disabled = false;
        status.textContent = "更多全文结果暂不可用，可重试。";
        console.warn("Pagefind excerpts failed", error);
      }
    }
  }) : null;
  if (state.items.length && !items.length) {
    status.textContent = "没有符合筛选条件的结果";
    const clear = el("button", { type: "button", class: "sh-btn sh-btn--primary srch-filter-clear", text: "清除筛选" });
    clear.addEventListener("click", () => {
      resetFilters();
      paint();
      list.querySelector(".srch-item")?.focus();
    });
    list.replaceChildren(el("div", { class: "sh-card sh-empty" }, [clear, more]));
    return;
  }
  const practical = items.filter(it => resultKind(it) === "work");
  const groups = new Map();
  for (const it of items.filter(it => resultKind(it) !== "work")) (groups.get(it.subject) || groups.set(it.subject, []).get(it.subject)).push(it);
  const best = items.find((item) => item.type === "topic");
  const directSubjects = new Set(practical.map(it=>it.subject));
  // 让实操下方紧跟同科讲义和练习。其余科目维持原有相关度顺序。
  const sections = [...groups].sort(([a],[b]) => Number(directSubjects.has(b))-Number(directSubjects.has(a))).map(([id, rows]) => {
    const open = state.expanded.has(id);
    const shown = open ? rows : rows.slice(0, 5);
    const more = rows.length > 5 ? el("button", { type: "button", class: "srch-more", text: open ? "收起" : `查看全部 ${rows.length} 条` }) : null;
    more?.addEventListener("click", () => { if (open) state.expanded.delete(id); else state.expanded.add(id); paint(); });
    return el("section", { class: "srch-group sh-card", "aria-label": subjectName(id) }, [
      el("h2", { class: "srch-group__title" }, [el("span", { class: "srch-group__icon" }, [icon(SUBJECT_ICON[id] || "file", 17)]), el("span", { text: subjectName(id) }), el("small", { text: `· ${rows.length} 条` })]),
      el("div", { class: "srch-group__items" }, shown.map((item) => itemNode(item, item === best))),
      more
    ]);
  });
  if (practical.length) {
    const key = "quick-tasks";
    const all = state.expanded.has(key) || state.kind === "work";
    const shown = all ? practical : practical.slice(0, 3);
    const button = practical.length > 3 && state.kind !== "work" && el("button", {
      type:"button", class:"srch-more", text:all ? "收起实操" : `查看全部 ${practical.length} 项实操`,
      onclick:() => {
        if(all) state.expanded.delete(key); else state.expanded.add(key);
        paint();
        list.querySelector(".v9-practice-results .srch-more")?.focus({preventScroll:true});
      }
    });
    sections.unshift(el("section", {class:"srch-group sh-card v9-practice-results", "aria-label":"直接实操"}, [
      el("h2", {class:"srch-group__title",text:"直接实操"}),
      el("div", {class:"srch-group__items"}, shown.map(item => itemNode(item))),
      button
    ]));
  }
  if (more && (!state.kind || state.kind === "read")) sections.push(more);
  list.replaceChildren(...sections);
  if (focusedHref) [...list.querySelectorAll(".srch-item")].find((link) => link.getAttribute("href") === focusedHref)?.focus({ preventScroll: true });
  if (state.items.length || more) status.textContent = `共 ${items.length} 条结果`;
}

async function search(q, subject = q.trim() && state.subject !== OTHER_SUBJECT ? state.subject : "") {
  const ticket = ++serial;
  const u = new URL(location.href);
  if (q) u.searchParams.set("q", q); else u.searchParams.delete("q");
  if (subject) u.searchParams.set("subject", subject); else u.searchParams.delete("subject");
  history.replaceState(null, "", u);
  clearBtn.hidden = !q;
  const query = q.trim();
  if (query !== state.query) resetFilters();
  if (subject) state.subject = subject;
  state.query = query;
  state.items = []; state.expanded.clear(); state.moreDocs = null;
  list.replaceChildren();
  closeFilters();
  kinds.hidden = true; tabs.hidden = true; filters.hidden = true; filterBtn.hidden = true;
  const matcher = createSearchMatcher(query);
  if (!matcher) { status.textContent = ""; renderDiscoveryHub(); return; }
  status.textContent = "搜索中…";
  const buckets = { catalog: [], exam: [], notes: [], math: [], english: [], docs: [] };
  const modelReady = getModel();
  const dataReady = loadSearchData();
  const reviewTopics = findReviewTopics(query);
  let docError = false;

  async function publish(source, items) {
    await modelReady;
    if (ticket !== serial) return items;
    buckets[source] = items;
    state.items = mergeSearchResults(Object.values(buckets).flat(), ROOT);
    if (state.items.length || state.moreDocs) paint();
    return items;
  }

  function catalog(m, cards = {}) {
    if (ticket !== serial) return [];
    const review = reviewTopics.map((topic) => {
      const anchor = topic.href.split("#")[1];
      return {
        ...topic, type: "topic", review: true, meta: `${subjectName(topic.subject)} · ${topic.chapter}`,
        excerpt: cards[`review:${anchor}`]?.summary || ""
      };
    });
    return publish("catalog", [...review, ...catalogItems(m, matcher, cards)]);
  }

  async function loadDocuments(pages, offset) {
    if (ticket !== serial) return [];
    const end = Math.min(pages.length, offset + DOC_BATCH);
    const docs = await docItems(pages.slice(offset, end));
    if (ticket !== serial) return docs;
    let next;
    state.moreDocs = end < pages.length ? () => next ??= loadDocuments(pages, end).catch((error) => {
      next = null;
      throw error;
    }) : null;
    await publish("docs", [...buckets.docs, ...docs]);
    if (offset && !buckets.math.length) {
      await mathLectureItems(model, matcher, query, [], Promise.resolve(docs)).then((items) => publish("math", items));
    }
    return docs;
  }

  const exam = import("./exam-bank.js").then(({ examMatches,practicalMatches }) => {
    const hits = examMatches(matcher);
    const lessons = hits.map(hit => ({...hit, type:"doc", meta:"考点讲义", excerpt:"查看例题、推导与易错条件",
      href:"study/exam.html#/lesson/"+hit.href.split("/").pop(),score:39}));
    return publish("exam", [...hits.flatMap((hit,i)=>[hit,lessons[i]]), ...practicalMatches(matcher)]);
  });
  const initialCatalog = modelReady.then((m) => catalog(m));
  const cardsReady = dataReady.then((data) => data?.cards ?? loadUnbuiltCards());
  const enrichedCatalog = Promise.all([modelReady, cardsReady]).then(([m, cards]) => catalog(m, cards));
  const firstDocs = findDocPages(query, () => ticket === serial).then((pages) => loadDocuments(pages, 0)).catch((error) => {
    docError = true;
    console.warn("Pagefind search failed", error);
    return [];
  });
  const candidates = Promise.all([enrichedCatalog, firstDocs]).then(([topics, docs]) => [...topics, ...docs]);
  const notes = supportItems(matcher).then((items) => publish("notes", items));
  const math = initialCatalog.then((items) => mathLectureItems(model, matcher, query, items, candidates)).then((items) => publish("math", items));
  const english = dataReady.then(async (data) => data?.english ? englishExerciseItems(data.english, matcher)
    : unbuiltEnglishItems(matcher, query, await initialCatalog, candidates)).then((items) => publish("english", items));
  const supplemental = await Promise.allSettled([notes, math, english, exam]);
  for (const result of supplemental) {
    if (result.status === "rejected") console.warn("搜索补充资料失败", result.reason);
  }
  await candidates;
  if (ticket !== serial) return;
  if (!state.items.length && !state.moreDocs) {
    status.textContent = docError ? "全文搜索暂不可用，请稍后重试" : "没有找到相关内容";
    const suggestions = el("div", { class: "srch-suggestions", "aria-label": "推荐搜索词" },
      ["CIDR", "HTML 表单", "数组", "等价无穷小"].map((word) => el("a", {
        href: `?q=${encodeURIComponent(word)}`,
        text: word
      }))
    );
    list.replaceChildren(el("div", { class: "sh-card" }, [
      el("div", { class: "sh-empty" }, [
        icon("search", 22),
        el("p", { class: "sh-empty__title", text: docError ? "全文搜索暂不可用" : "没有找到相关内容" }),
        el("p", { class: "sh-empty__hint", text: "可以换一个更短的关键词，或试试下面的主题。" }),
        suggestions
      ])
    ]));
    return;
  }
}

let inputTimer = 0;
form.addEventListener("submit", (e) => { e.preventDefault(); clearTimeout(inputTimer); input.blur(); search(input.value); });
clearBtn.addEventListener("click", () => { clearTimeout(inputTimer); input.value = ""; search(""); input.focus(); });
input.addEventListener("input", () => {
  clearBtn.hidden = !input.value;
  clearTimeout(inputTimer);
  inputTimer = setTimeout(() => search(input.value), 180);
});
if (input.value) {
  const scope = params.get("subject");
  search(input.value, [...Object.values(SUBJECT_BY_DIR), "database", "office"].includes(scope) ? scope : "");
}
else renderDiscoveryHub();
document.addEventListener("keydown", (e) => {
  if (e.key === "/" && !e.altKey && !e.ctrlKey && !e.metaKey && !["INPUT", "TEXTAREA"].includes(document.activeElement.tagName) && !document.activeElement.isContentEditable) {
    e.preventDefault();
    input.focus();
  }
  if (e.key === "Escape") { if (filters.classList.contains("is-open")) closeFilters(); else if (document.activeElement === input) input.blur(); }
});
