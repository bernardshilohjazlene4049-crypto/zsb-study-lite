import { loadModel, topicHref } from "./shell/model.js";
import { el, icon, bar } from "./shell/ui.js";
import { buildTowerStats } from "./tower-stats.js";
import { tasks, totals, readTasks } from "./exam-bank.js";

const get = (id) => document.getElementById(id);
const base = "../";
const mistakesHref = "../study/index.html#/mistakes";
const sqlTasks = tasks.filter(task => task.area === "database");
let sql = {};
function readSql() {
  let ok = true;
  try {
    const records = readTasks(localStorage, () => { ok = false; });
    if (ok) return totals(sqlTasks, records);
  } catch { /* 无法读取时保留未知状态。 */ }
  return {done:"—",passed:"—",pending:"—"};
}
const dedicated = floor => floor.no === "03F" && !floor.open;
const state = floor => dedicated(floor) ? (sql.done ? "已练 " + sql.done + " 题" : "专项实操") : floor.state;
const directLinks = [
  ["数据库", "db", "study/exam.html#/course/database"],
  ["办公技能", "monitor", "study/exam.html#/course/office"],
  ["练习中心", "pencil", "study/exam.html#/practice"]
];
let floors = [];
let selected = "07F";
let tower3d = null;

const count = (floor, key, unit = "个") => floor.hasRecords || key === "total" ? `${floor[key]} ${unit}` : "—";
const pct = (floor) => floor.pct === null ? "—" : `${floor.pct}%`;
const badge = (floor) => el("span", { class: "tw-floor-no", text: floor.no });

function floorButton(floor, className, children) {
  return el("button", {
    type: "button", class: className, "data-floor": floor.no,
    "aria-pressed": String(floor.no === selected), "aria-controls": "detailPanel", tabindex: floor.no === selected ? "0" : "-1",
    onclick: () => showFloor(floor.no)
  }, children);
}

function drawList() {
  get("floorList").replaceChildren(...floors.map((floor) => floorButton(floor, "tw-floor", [
    el("span", { class:"tw-slab", "aria-hidden":"true" }), badge(floor), el("span", { class: "tw-floor__name", text: floor.name }),
    !floor.open && !dedicated(floor) ? el("small", { class: "tw-floor__soon", text: "即将开放" }) : icon("chevron", 14, "tw-floor__arrow")
  ])));
}

function drawGlass() {
  // SVG 仅负责玻璃装饰，七个原生按钮提供独立于绘图的键盘与触摸交互。
  const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
  svg.setAttribute("viewBox", "0 0 440 550");
  svg.setAttribute("preserveAspectRatio", "none");
  svg.setAttribute("aria-hidden", "true");
  svg.setAttribute("class", "tw-glass__art");
  svg.innerHTML = `<defs>
    <linearGradient id="glassTop" x1="0" y1="0" x2=".85" y2="1"><stop stop-color="#ffffff" stop-opacity=".86"/><stop offset=".55" stop-color="#dbeafe" stop-opacity=".42"/><stop offset="1" stop-color="#2563eb" stop-opacity=".14"/></linearGradient>
    <linearGradient id="glassSide" x1="0" y1="0" x2="1" y2="1"><stop stop-color="#3b82f6" stop-opacity=".16"/><stop offset=".7" stop-color="#1d4ed8" stop-opacity=".26"/><stop offset="1" stop-color="#dc2626" stop-opacity=".14"/></linearGradient>
    <linearGradient id="glassActive" x1="0" y1="0" x2=".8" y2="1"><stop stop-color="#ffffff" stop-opacity=".92"/><stop offset=".45" stop-color="#60a5fa" stop-opacity=".42"/><stop offset="1" stop-color="#1d4ed8" stop-opacity=".48"/></linearGradient>
  </defs><ellipse cx="220" cy="469" rx="211" ry="57" fill="#dbeafe" opacity=".55"/>
  ${floors.map((floor, i) => `<g class="tw-glass__floor" data-glass-floor="${floor.no}" transform="translate(0 ${i * 54})">
    <path class="tw-glass__side" d="M8 84 220 164 432 84V98L220 178 8 98Z"/>
    <path class="tw-glass__top" d="M220 4 432 84Q435 87 430 89L220 168 10 89Q5 87 8 84Z"/>
    <path class="tw-glass__edge" d="M8 86 220 168 432 86M220 168V178"/>
  </g>`).reverse().join("")}`;
  svg.addEventListener("click", (event) => {
    const floor = event.target.closest("[data-glass-floor]");
    if (floor) showFloor(floor.dataset.glassFloor);
  });
  const buttons = el("div", { class: "tw-decks", role: "group", "aria-label": "七层学习空间" }, floors.map((floor) =>
    floorButton(floor, "tw-deck", [el("span", { class: "tw-deck__label" }, [badge(floor), el("span", { text: floor.name })])])
  ));
  get("glassTower").replaceChildren(svg, buttons);
}

function progress(floor) {
  return el("div", { class: "tw-progress" }, [
    el("div", { class: "tw-progress__row" }, [el("span", { text: "学习进度" }), el("span", { text: pct(floor) })]),
    bar(floor.pct ?? 0, `${floor.name}学习进度`)
  ]);
}

function emptyState(floor) {
  if (floor && dedicated(floor)) {
    return el("div", { class: "tw-sql" }, [
      el("p", { text: "从筛选、分组到多表查询，先读表，再写 SQL 验证结果。" }),
      el("dl", { class: "tw-stat-grid" }, [["已练", sql.done], ["答对", sql.passed], ["待重练", sql.pending]].map(([label, value]) =>
        el("div", {}, [el("dt", { text: label }), el("dd", { text: value })]))),
      el("div", { class: "tw-actions" }, [
        el("a", { class: "tw-enter", href: base + directLinks[0][2], text: "进入数据库课程" }),
        el("a", { class: "sh-btn", href: "../study/exam.html#/task/group", text: "练习分组查询" }),
        el("a", { class: "sh-btn", href: "../study/lab.html?lang=sql", text: "打开 SQL 实验室" })
      ])
    ]);
  }
  return el("span", { class: "tw-empty" }, [icon("folder", 32), el("span", { text: "即将开放" })]);
}

function detailRow(label, value, iconName, href) {
  return el(href ? "a" : "div", { class: "tw-detail-row", href: href || null }, [
    icon(iconName, 18), el("span", { class: "tw-detail-row__label", text: label }),
    el("span", { class: "tw-detail-row__value", text: value, title: value }), href ? icon("chevron", 14) : null
  ]);
}

function drawDetail() {
  const floor = floors.find((f) => f.no === selected);
  const nextHref = topicHref(floor.next, base) || (floor.next ? `../study/index.html#/topic/${encodeURIComponent(floor.next.id)}` : "");
  const actions = floor.overview ? [{ name: floor.name, homeUrl: floor.homeUrl }]
    : floor.subjects.filter((s) => s.open && s.homeUrl);
  get("detailPanel").replaceChildren(
    el("div", { class: "tw-detail-top" }, [el("span", { text: "当前楼层" }), badge(floor)]),
    el("div", { class: "tw-detail-title" }, [el("span", { class: "tw-detail-icon" }, [icon(floor.icon, 27)]), el("h2", { text: floor.name })]),
    ...(!floor.open ? [emptyState(floor)] : [
      progress(floor),
      el("dl", { class: "tw-stat-grid" }, [["已掌握", "mastered", "check"], ["学习中", "learning", "clock"], ["共计", "total", "list"]].map(([label, key, ico]) =>
        el("div", {}, [icon(ico, 18), el("dt", { text: label }), el("dd", { text: count(floor, key) })])
      )),
      el("div", { class: "tw-detail-rows" }, [
        detailRow("今日到期复习", count(floor, "due"), "calendar", mistakesHref),
        detailRow("错题", count(floor, "mistakes", "道"), "alert", mistakesHref),
        detailRow("下一步学习", floor.next?.title || "无学习记录", "play", nextHref)
      ]),
      el("div", { class: "tw-actions" }, [
        ...actions.map((action) => el("a", {
          class: "tw-enter", href: base + action.homeUrl, "aria-label": `进入该科目 ${action.name}`
        }, [actions.length > 1 ? el("span", { class: "tw-enter__subject", text: action.name }) : null, el("span", { text: "进入该科目" }), icon("arrowRight", 17)])),
        floor.no === "05F" ? el("a", { class: "sh-btn", href: base + directLinks[1][2], text: "办公技能实操" }) : null,
        floor.no === "04F" ? el("a", { class: "sh-btn", href: "../study/lab.html?lang=c", text: "打开 C 语言实验室" }) : null,
        floor.no === "02F" ? el("a", { class: "sh-btn", href: "../study/lab.html?lang=html", text: "打开 HTML + CSS 实验室" }) : null
      ])
    ])
  );
}

function cardRow(label, value) {
  return el("span", { class: "tw-card-row" }, [el("span", { text: label }), el("span", { text: value, title: value })]);
}

function drawCards() {
  get("subjectCards").replaceChildren(...floors.map((floor) => floorButton(floor, "tw-subject-card", [
    el("span", { class: "tw-subject-card__head" }, [el("span", { class: "tw-subject-icon" }, [icon(floor.icon, 22)]),
      el("span", { class: "tw-subject-card__title" }, [el("strong", { text: floor.name }), el("span", { class: `tw-status${floor.open ? "" : " tw-status--closed"}`, text: state(floor) })])]),
    ...(dedicated(floor) ? [el("span", { class: "tw-card-rows" }, [
      cardRow("实操题", sqlTasks.length * 2 + " 道"), cardRow("已练", sql.done), cardRow("答对", sql.passed), cardRow("待重练", sql.pending)
    ])] : !floor.open ? [emptyState()] : [el("span", { class: "tw-card-rows" }, [
      cardRow("掌握情况", pct(floor)), cardRow("今日到期复习", count(floor, "due")),
      cardRow("错题数量", count(floor, "mistakes", "道")), cardRow("下一步学习", floor.next?.title || "无学习记录")
    ])])
  ])));
}

function showFloor(no) {
  selectFloor(no);
  const detail = get("detailPanel");
  const box = detail.getBoundingClientRect();
  if (box.top < 56 || box.top > innerHeight * .55) {
    detail.scrollIntoView({ block: "start", behavior: "instant" });
    detail.focus({ preventScroll: true });
  }
}

function selectFloor(no) {
  selected = no;
  // 保留按钮 DOM，确保切换时键盘焦点不丢失。
  for (const group of document.querySelectorAll(".tw-main [role=group]")) {
    for (const button of group.querySelectorAll("button[data-floor]")) {
      const active = button.dataset.floor === no;
      button.setAttribute("aria-pressed", String(active));
      button.tabIndex = active ? 0 : -1;
    }
  }
  for (const glass of document.querySelectorAll("[data-glass-floor]")) glass.classList.toggle("is-active", glass.dataset.glassFloor === no);
  tower3d?.highlightFloor(no);
  drawDetail();
}

function bindKeyboard() {
  for (const group of document.querySelectorAll(".tw-main [role=group]")) {
    group.addEventListener("keydown", (event) => {
      const button = event.target.closest("button[data-floor]");
      if (!button) return;
      const horizontal = group.id === "subjectCards";
      const keys = horizontal ? ["ArrowLeft", "ArrowRight"] : ["ArrowUp", "ArrowDown"];
      let direction = keys.indexOf(event.key);
      if (direction < 0) direction = (horizontal ? ["ArrowUp", "ArrowDown"] : ["ArrowLeft", "ArrowRight"]).indexOf(event.key);
      if (direction < 0 && event.key !== "Home" && event.key !== "End") return;
      event.preventDefault();
      const buttons = [...group.querySelectorAll("button[data-floor]")];
      let index = buttons.indexOf(button);
      index = event.key === "Home" ? 0 : event.key === "End" ? buttons.length - 1 : (index + (direction ? 1 : -1) + buttons.length) % buttons.length;
      const next = buttons[index];
      selectFloor(next.dataset.floor);
      next.focus({ preventScroll: true });
      next.scrollIntoView({ block: "nearest", inline: "nearest" });
    });
  }
}

async function init() {
  get("towerIcon").append(icon("layers", 27));
  try {
    sql = readSql();
    const model = await loadModel();
    const stats = buildTowerStats(model);
    floors = stats.floors;
    const tracked = floors.filter(f => !f.overview && f.open).length;
    get("floorProgress").replaceChildren(
      el("div", { class: "tw-progress__row" }, [el("span", { text: "已开始的讲义楼层" }), el("span", { text: `${stats.activeFloors} / ${tracked}` })]),
      bar(tracked ? stats.activeFloors / tracked * 100 : 0, "已开始的讲义楼层")
    );
    get("towerPractice").replaceChildren(...directLinks.map(([title, ico, link]) =>
      el("a", { href: base + link }, [icon(ico, 21), el("span", { text: title })])));
    drawList();
    drawGlass();
    drawCards();
    selectFloor(selected);
    bindKeyboard();
    import("./motion/scenes-3d.js")
      .then((m) => m.mountTower3D({ glassHost: get("glassTower"), floors, getSelected: () => selected, onSelect: showFloor }))
      .then((h) => { tower3d = h; })
      .catch(() => {});
  } catch (error) {
    get("detailPanel").replaceChildren(el("p", { class: "tw-load-empty", text: "无学习记录" }),
      el("a", { class: "tw-enter", href: "../study/index.html", text: "学习总控" }));
    console.warn("指挥塔", error);
  }
}

addEventListener("pageshow", e => {
  if (!e.persisted || !floors.length) return;
  sql = readSql();
  drawCards();
  drawDetail();
});
init();
