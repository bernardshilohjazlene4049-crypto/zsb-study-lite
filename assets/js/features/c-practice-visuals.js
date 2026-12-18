// 仅为已有 C 语言随堂题挂载静态图解，不新增题卡、打卡点或视频。
import { C_PRACTICE_VISUAL_IDS } from "./c-practice-visual-ids.js";
const SITE_ROOT = new URL("../../../", import.meta.url);
const PRACTICE_IDS = new Set(C_PRACTICE_VISUAL_IDS);

export function cPracticeVisualHref(id) {
  if (!PRACTICE_IDS.has(id)) return null;
  return `assets/visuals/c/${id}.svg`;
}

export function mountCPracticeVisuals(doc = typeof document === "undefined" ? null : document) {
  if (!doc) return 0;
  const cards = doc.querySelectorAll("article.question-card.practice-card");
  let mounted = 0;
  for (const card of cards) {
    const id = card.querySelector("span.practice-id")?.textContent.trim();
    const href = cPracticeVisualHref(id);
    if (!href || card.querySelector("[data-c-practice-visual]")) continue;
    const figure = doc.createElement("figure");
    figure.className = "c-practice-visual";
    figure.dataset.cPracticeVisual = id;
    const caption = doc.createElement("figcaption");
    caption.textContent = `${id} · 分步图解（逐字取自本页）`;
    const link = doc.createElement("a");
    link.href = new URL(href, SITE_ROOT).href;
    link.target = "_blank";
    link.rel = "noopener noreferrer";
    const img = doc.createElement("img");
    img.src = link.href;
    img.alt = `${id} 的题目、分步解答与答案（逐字取自本页）`;
    img.loading = "lazy";
    img.decoding = "async";
    link.appendChild(img);
    const hint = doc.createElement("span");
    hint.className = "c-practice-visual__hint";
    hint.textContent = "点击图片查看完整大图";
    link.appendChild(hint);
    figure.appendChild(caption);
    figure.appendChild(link);
    const solution = card.querySelector("details.practice-solution");
    if (solution) solution.insertAdjacentElement("afterend", figure);
    else card.appendChild(figure);
    mounted += 1;
  }
  if (mounted && doc.head && !doc.querySelector('link[data-c-practice-visual-style="true"]')) {
    const css = doc.createElement("link");
    css.rel = "stylesheet";
    css.href = new URL("assets/css/c-practice-visuals.css", SITE_ROOT).href;
    css.dataset.cPracticeVisualStyle = "true";
    doc.head.appendChild(css);
  }
  return mounted;
}
