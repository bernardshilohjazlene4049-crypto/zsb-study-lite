// 仅为 gs45 已收录的 practice-card 挂载静态讲解，不新增题卡、打卡点或视频。
// 源稿存疑且未收录：36-7（题首遮挡）、38-2（第二式是否含 z）、46-5（区域并集未明确）、补-5（必要条件口径）；只留说明。
const SITE_ROOT = new URL("../../../", import.meta.url);
export const MATH_CH45_PRACTICE_IDS = Object.freeze([
  "36-1", "36-2", "36-3", "36-4", "36-5", "36-6", "36-8", "36-9", "36-10", "36-11", "36-12", "36-13", "36-14", "36-15", "36-16", "36-17", "36-18",
  "37-1", "37-2", "37-3", "37-4", "37-5", "37-6", "37-7", "37-8",
  "38-1", "38-3", "38-4", "38-5", "38-6", "38-7", "38-8", "38-9", "38-10", "38-11",
  "39-1", "39-2",
  "40-1", "40-2", "40-3", "40-4", "40-5",
  "41-1", "41-2", "41-3", "41-4",
  "42-1", "42-2", "42-3", "42-4", "42-5",
  "43-1", "43-2",
  "44-1",
  "45-1", "45-2", "45-3", "45-4",
  "46-1", "46-2", "46-3", "46-4", "46-6", "46-7", "46-8",
  "47-1", "47-2", "47-3", "47-4", "47-5", "47-6",
  "48-1", "48-2", "48-3", "48-4", "48-5", "48-6",
  "补-1", "补-2", "补-3", "补-4", "补-6", "补-7", "补-8", "补-9",
]);
const PRACTICE_IDS = new Set(MATH_CH45_PRACTICE_IDS);

export function mathCh45VisualHref(id) {
  if (!PRACTICE_IDS.has(id)) return null;
  return `assets/mindmaps/math/ch45/${id.replace("补", "extra")}.svg`;
}

export function mountMathCh45Visuals(doc = typeof document === "undefined" ? null : document) {
  if (!doc) return 0;
  const cards = doc.querySelectorAll("article.question-card.practice-card");
  let mounted = 0;
  for (const card of cards) {
    const id = card.querySelector("span.practice-id")?.textContent.trim();
    const href = mathCh45VisualHref(id);
    if (!href || card.querySelector("[data-math-ch45-visual]")) continue;
    const figure = doc.createElement("figure");
    figure.className = "math-ch45-visual";
    figure.dataset.mathCh45Visual = id;
    const caption = doc.createElement("figcaption");
    caption.textContent = `${id} · 图形与分步讲解（原稿）`;
    const link = doc.createElement("a");
    link.href = new URL(href, SITE_ROOT).href;
    link.target = "_blank";
    link.rel = "noopener noreferrer";
    const img = doc.createElement("img");
    img.src = link.href;
    img.alt = `${id} 的题干、图示、解题过程及源稿答案`;
    img.loading = "lazy";
    img.decoding = "async";
    link.appendChild(img);
    const hint = doc.createElement("span");
    hint.className = "math-ch45-visual__hint";
    hint.textContent = "点击图片查看完整大图";
    link.appendChild(hint);
    figure.appendChild(caption);
    figure.appendChild(link);
    const solution = card.querySelector("details.practice-solution");
    if (solution) solution.insertAdjacentElement("afterend", figure);
    else card.appendChild(figure);
    mounted += 1;
  }
  if (mounted && doc.head && !doc.querySelector('link[data-math-ch45-visual-style="true"]')) {
    const css = doc.createElement("link");
    css.rel = "stylesheet";
    css.href = new URL("assets/css/math-ch45-visuals.css", SITE_ROOT).href;
    css.dataset.mathCh45VisualStyle = "true";
    doc.head.appendChild(css);
  }
  return mounted;
}
