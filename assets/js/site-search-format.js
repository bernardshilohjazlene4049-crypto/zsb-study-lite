// 搜索结果的标题、分组和状态文案。标题只取页面原文（Pagefind 的 meta.title / 小节 title）。

export function pageHeading(data) {
  return String(data?.meta?.title || "").trim();
}

export function sectionHeading(part, data) {
  const section = String(part?.title || "").trim();
  const page = pageHeading(data);
  if (!section || section === page) return "";
  return section;
}

export function stripHeadingPrefix(excerpt, title) {
  const text = String(excerpt || "").trim();
  const heading = String(title || "").trim();
  if (!text || !heading) return text;
  if (text.startsWith(heading)) {
    return text.slice(heading.length).replace(/^[.。、·\s]+/, "").trim();
  }
  // Pagefind 有时会从标题中间截断摘要；只在后面紧跟分隔符时去掉标题尾巴，避免误伤正文。
  for (let i = 1; i < heading.length; i++) {
    const tail = heading.slice(i);
    if (text.startsWith(tail) && /[.。、\s]/.test(text.charAt(tail.length) || "")) {
      return text.slice(tail.length).replace(/^[.。、·\s]+/, "").trim();
    }
  }
  return text;
}

export function excerptText(part, data) {
  const raw = String(part?.excerpt || data?.plain_excerpt || "").replace(/<[^>]*>/g, "").trim();
  return stripHeadingPrefix(raw, part?.title || "");
}

export function pickSubResults(entry, limit = 3) {
  const subs = [...(entry?.sub_results || [])].sort(
    (a, b) =>
      (b.weighted_locations?.length || b.locations?.length || 0) -
      (a.weighted_locations?.length || a.locations?.length || 0)
  );
  return (subs.length ? subs : [null]).slice(0, limit);
}

export function groupResults(entries, limit = 3) {
  return (entries || []).map((entry) => {
    const parts = pickSubResults(entry, limit);
    return { entry, parts, pageTitle: pageHeading(entry) };
  });
}

export function statusMessage(pageCount, itemCount) {
  if (!itemCount) return "没有找到相关课程";
  if (pageCount === itemCount) return `找到 ${pageCount} 个匹配页面`;
  return `找到 ${pageCount} 个匹配页面，共 ${itemCount} 条结果`;
}

export function resultHref(url) {
  // 构建时补的 “<section id>-h” 标题锚点 → 跳到 section 本身（页面目录用的同一锚点，带顶栏留白）。
  return String(url || "").replace(/#([^#]+)-h$/, "#$1");
}

function normalizeForSearch(value) {
  return String(value || "").normalize("NFKC").toLowerCase()
    .replace(/\s*\/\s*/g, "/").replace(/\s+/g, " ").trim();
}

function compactHanSpacing(value) {
  return value.replace(/(?<=\p{Script=Han}) +| +(?=\p{Script=Han})/gu, "");
}

function phrasePattern(phrase) {
  const literal = phrase.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const before = /^[a-z0-9]/.test(phrase) ? "(?<![a-z0-9])" : "";
  const after = /[a-z0-9]$/.test(phrase) ? "(?![a-z0-9])" : "";
  return new RegExp(`${before}${literal}${after}`);
}

export function createSearchMatcher(query) {
  const normalized = normalizeForSearch(query);
  if (!normalized) return null;
  const phrase = compactHanSpacing(normalized);
  const pattern = phrasePattern(phrase);
  const terms = normalized.split(" ").map(phrasePattern);

  return (value) => {
    const field = normalizeForSearch(value);
    const compact = compactHanSpacing(field);
    if (compact === phrase) return 3;
    if (pattern.test(compact)) return 2;
    return terms.length > 1 && terms.every((term) => term.test(field)) ? 1 : 0;
  };
}

export function knowledgeScore(title, aliases, matcher, review = false) {
  const titleMatch = matcher(title);
  const aliasMatch = Math.max(0, ...aliases.map(matcher));
  if (!titleMatch && !aliasMatch) return 0;
  if (titleMatch === 3) return review ? 120 : 100;
  if (aliasMatch === 3) return review ? 110 : 95;
  if (titleMatch === 2) return review ? 90 : 60;
  if (aliasMatch === 2) return review ? 80 : 50;
  return review ? 70 : 45;
}

export function projectSearchCards(cards = {}) {
  return Object.fromEntries(Object.entries(cards).map(([id, card]) => [id, {
    ...(card.summary ? { summary: card.summary } : {}),
    ...(card.must_know?.length ? { must_know: card.must_know.slice(0, 3) } : {})
  }]).filter(([, card]) => card.summary || card.must_know));
}

function visibleQuizText(html) {
  const entities = { amp: "&", apos: "'", quot: '"', lt: "<", gt: ">", nbsp: " " };
  return html.replace(/<[^>]*>/g, "").replace(/&(amp|apos|quot|lt|gt|nbsp|#\d+|#x[\da-f]+);/gi, (source, entity) => {
    if (entity[0] !== "#") return entities[entity.toLowerCase()] ?? source;
    const hexadecimal = entity[1].toLowerCase() === "x";
    const code = Number.parseInt(entity.slice(hexadecimal ? 2 : 1), hexadecimal ? 16 : 10);
    return code <= 0x10ffff ? String.fromCodePoint(code) : source;
  }).replace(/\s+/g, " ").trim();
}

export function readEnglishExercises(html) {
  const topicTitles = new Map([...html.matchAll(/<h2\b[^>]*\bid="chapter-title-(\d+)"[^>]*>([\s\S]*?)<\/h2>/g)]
    .map(([, number, title]) => [number, visibleQuizText(title)]));
  const cards = html.matchAll(/<article\b([^>]*\bclass="[^"]*\bquiz-question\b[^"]*"[^>]*)>([\s\S]*?)<\/article>/g);
  return [...cards].map(([, attrs, body]) => {
    const id = attrs.match(/\bid="(q-(\d+)-(\d+))"/) || [];
    const question = attrs.match(/\bdata-question="([^"]+)"/)?.[1];
    const prompt = body.match(/<div\b[^>]*\bclass="question-prompt"[^>]*>([\s\S]*?)<\/div>/)?.[1];
    const topic = topicTitles.get(id[2]);
    if (id[1] !== `q-${question}` || !prompt || !topic) throw new Error(`英语练习 ${question} 缺少题目、专题或锚点`);
    return { id: id[1], topic, number: Number(id[3]), prompt: visibleQuizText(prompt) };
  });
}

export function englishExerciseItems(exercises, matcher) {
  return exercises.flatMap((exercise) => {
    const question = exercise.id.slice(2);
    const direct = [exercise.id, `#${exercise.id}`, question, `英语 ${question}`, exercise.prompt].some(matcher);
    if (!direct && !matcher(exercise.topic)) return [];
    return [{
      type: "example", subject: "english", score: direct ? 34 : 24,
      title: `${exercise.topic} · 第 ${exercise.number} 题`, meta: "英语原创练习", excerpt: exercise.prompt,
      href: `yy/yy5.html#${exercise.id}`
    }];
  });
}
