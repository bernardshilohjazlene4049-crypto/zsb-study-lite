const SITE_ROOT = new URL("../../../", import.meta.url);

const MINDMAP_ENTRIES = Object.freeze([
  {
    "pageKey": "jsj-index",
    "anchor": "video-4-1",
    "topicId": "cb.excel.41",
    "svg": "assets/mindmaps/cb/cb-4-1.svg",
    "title": "4.1 基础知识"
  },
  {
    "pageKey": "jsj-index",
    "anchor": "video-4-2",
    "topicId": "cb.excel.42",
    "svg": "assets/mindmaps/cb/cb-4-2.svg",
    "title": "4.2 基本操作"
  },
  {
    "pageKey": "jsj-index",
    "anchor": "video-4-3",
    "topicId": "cb.excel.43",
    "svg": "assets/mindmaps/cb/cb-4-3.svg",
    "title": "4.3 数据美化"
  },
  {
    "pageKey": "jsj-index",
    "anchor": "video-4-4",
    "topicId": "cb.excel.44",
    "svg": "assets/mindmaps/cb/cb-4-4.svg",
    "title": "4.4 数据计算"
  },
  {
    "pageKey": "jsj-index",
    "anchor": "video-4-5",
    "topicId": "cb.excel.45",
    "svg": "assets/mindmaps/cb/cb-4-5.svg",
    "title": "4.5 数据管理"
  },
  {
    "pageKey": "jsj-index",
    "anchor": "video-4-6",
    "topicId": "cb.excel.46",
    "svg": "assets/mindmaps/cb/cb-4-6.svg",
    "title": "4.6 图表"
  },
  {
    "pageKey": "jsj-index",
    "anchor": "video-4-7",
    "topicId": "cb.excel.47",
    "svg": "assets/mindmaps/cb/cb-4-7.svg",
    "title": "4.7 页面设置与打印"
  },
  {
    "pageKey": "ppt5",
    "anchor": "chapter-5.1",
    "topicId": "cb.ppt.51",
    "svg": "assets/mindmaps/cb/cb-5-1.svg",
    "title": "5.1 基础知识"
  },
  {
    "pageKey": "ppt5",
    "anchor": "chapter-5.2",
    "topicId": "cb.ppt.52",
    "svg": "assets/mindmaps/cb/cb-5-2.svg",
    "title": "5.2 基本操作"
  },
  {
    "pageKey": "ppt5",
    "anchor": "chapter-5.3",
    "topicId": "cb.ppt.53",
    "svg": "assets/mindmaps/cb/cb-5-3.svg",
    "title": "5.3 幻灯片制作与编辑"
  },
  {
    "pageKey": "ppt5",
    "anchor": "chapter-5.4",
    "topicId": "cb.ppt.54",
    "svg": "assets/mindmaps/cb/cb-5-4.svg",
    "title": "5.4 整体美化"
  },
  {
    "pageKey": "ppt5",
    "anchor": "chapter-5.5",
    "topicId": "cb.ppt.55",
    "svg": "assets/mindmaps/cb/cb-5-5.svg",
    "title": "5.5 交互设计"
  },
  {
    "pageKey": "ppt5",
    "anchor": "chapter-5.6",
    "topicId": "cb.ppt.56",
    "svg": "assets/mindmaps/cb/cb-5-6.svg",
    "title": "5.6 放映与打印"
  }
]);
const STYLE_SELECTOR = 'link[data-cs-basics-mindmap-style="true"]';

function ensureStylesheet(doc) {
  if (!doc.head || doc.querySelector(STYLE_SELECTOR)) return;
  const link = doc.createElement("link");
  link.rel = "stylesheet";
  link.href = new URL("assets/css/cs-basics-mindmaps.css", SITE_ROOT).href;
  link.dataset.csBasicsMindmapStyle = "true";
  doc.head.appendChild(link);
}

function mountPptMindmaps(doc, entries) {
  let mounted = 0;
  for (const entry of entries) {
    const chapter = doc.getElementById(entry.anchor);
    const content = chapter?.querySelector(".chapter-content");
    if (!content || content.querySelector(".cs-basics-mindmap")) continue;

    const figure = doc.createElement("figure");
    figure.className = "cs-basics-mindmap";
    figure.dataset.csBasicsMindmapTopicId = entry.topicId;

    const caption = doc.createElement("figcaption");
    caption.className = "cs-basics-mindmap__caption";
    caption.textContent = `本点思维导图 · ${entry.title}`;

    const link = doc.createElement("a");
    link.className = "cs-basics-mindmap__open";
    link.href = new URL(entry.svg, SITE_ROOT).href;

    const image = doc.createElement("img");
    image.className = "cs-basics-mindmap__image";
    image.src = link.href;
    image.alt = `${entry.title} 思维导图（单独打开）`;
    image.loading = "lazy";
    image.decoding = "async";

    link.appendChild(image);
    figure.append(caption, link);
    content.insertBefore(figure, content.firstChild);
    mounted += 1;
  }
  return mounted;
}

function mountExcelLinks(doc, entries) {
  let mounted = 0;
  for (const entry of entries) {
    const card = doc.getElementById(entry.anchor);
    const body = card?.querySelector(".content-card__body");
    if (!body || body.querySelector(".cs-basics-map-link")) continue;

    const link = doc.createElement("a");
    link.className = "resource-link cs-basics-map-link";
    link.setAttribute("data-cs-basics-map", entry.topicId);
    link.href = new URL(entry.svg, SITE_ROOT).href;
    link.textContent = `${entry.title.split(" ")[0]} 本点导图`;
    body.appendChild(link);
    mounted += 1;
  }
  return mounted;
}

export function mountCsBasicsMindmaps(
  doc = typeof document === "undefined" ? null : document,
  pageKey
) {
  if (!doc) return 0;
  const entries = MINDMAP_ENTRIES.filter((entry) => entry.pageKey === pageKey);
  if (!entries.length) return 0;
  ensureStylesheet(doc);
  if (pageKey === "ppt5") return mountPptMindmaps(doc, entries);
  if (pageKey === "jsj-index") return mountExcelLinks(doc, entries);
  return 0;
}

if (typeof document !== "undefined") {
  const script = document.querySelector('script[src*="cs-basics-mindmaps.js"][data-page]');
  const pageKey = script?.dataset?.page;
  if (pageKey) mountCsBasicsMindmaps(document, pageKey);
}
