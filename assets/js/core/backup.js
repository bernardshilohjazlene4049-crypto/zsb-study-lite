import { SCHEMA_VERSION, UI_KEYS } from "./schema.js";
import { clearAllStores, dumpStores, getAll, put } from "./storage.js";
import { mergeMistake } from "../features/mistake-rules.js";
import { readRecentTopic, RECENT_TOPIC_META_KEY, saveRecentTopic } from "../features/recent-learning.js";

// 这些学习数据仍由旧版互动页保存在 localStorage。只允许学习记录进入备份，
// 不导出 tutor/ocr/sync 地址，避免把外部服务配置带到另一台设备。
export const LOCAL_LEARNING_KEYS = [
  "zsb.exam.07.v1", "zsb.exam.07.practical.v1", "zsb.exam.07.diagnosis.v1", "zsb.exam.07.report.v1",
  "zsb.reader.favorites.v1", "zsb.lesson-checklist.v1", "zsb.atlas.last.v1",
  "zsb.ui.lastTopic", "zsb.ui.lastTopicAt", "zsb.ui.lastTopicLocation", "zsb.ui.optional.digital_electronics",
  "zsb.ui.overviewRange", "zsb.ui.graphColor", "zsb.system.mode.v1", "zsb.daily.goal.v1",
  "zsb.codelab.v1.c", "zsb.codelab.v1.html", "zsb.codelab.v1.sql", "zsb.codelab.v1.c_stdin"
];
const LOCAL_CLEAR_KEYS = [
  "zsb.exam.07.v1", "zsb.exam.07.practical.v1", "zsb.exam.07.diagnosis.v1", "zsb.exam.07.report.v1",
  "zsb.reader.favorites.v1", "zsb.lesson-checklist.v1", "zsb.atlas.last.v1",
  "zsb.ui.lastTopic", "zsb.ui.lastTopicAt", "zsb.ui.lastTopicLocation",
  "zsb.codelab.v1.c", "zsb.codelab.v1.html", "zsb.codelab.v1.sql", "zsb.codelab.v1.c_stdin"
];

export function readLocalLearning(storage = globalThis.localStorage) {
  const values = {};
  for (const key of LOCAL_LEARNING_KEYS) {
    try {
      const value = storage?.getItem(key);
      if (value !== null) values[key] = value;
    } catch { /* 某些浏览器禁止读取单个键时跳过该键 */ }
  }
  return values;
}

function mergeLocalValue(current, incoming, key) {
  if (current === null || current === undefined) return incoming;
  if (key === "zsb.reader.favorites.v1") {
    try {
      const a = JSON.parse(current), b = JSON.parse(incoming);
      if (Array.isArray(a) && Array.isArray(b)) return JSON.stringify([...new Set([...a, ...b])]);
    } catch { /* 保留当前原文 */ }
  }
  if (/^zsb\.(exam\.07\.(?:v1|practical\.v1)|lesson-checklist\.v1)$/.test(key)) {
    try {
      const a = JSON.parse(current), b = JSON.parse(incoming);
      if (a && b && !Array.isArray(a) && !Array.isArray(b)) return JSON.stringify({ ...b, ...a });
    } catch { /* 保留当前原文 */ }
  }
  // 文本编辑器草稿和偏好可能正在编辑，已有值优先，避免导入覆盖当前输入。
  return current;
}

export function restoreLocalLearning(values, storage = globalThis.localStorage) {
  if (!values || typeof values !== "object" || Array.isArray(values)) return [];
  const restored = [];
  for (const key of LOCAL_LEARNING_KEYS) {
    if (typeof values[key] !== "string") continue;
    try {
      const current = storage?.getItem(key);
      storage?.setItem(key, mergeLocalValue(current, values[key], key));
      restored.push(key);
    } catch { /* 单个键失败不阻塞 IndexedDB 记录恢复 */ }
  }
  return restored;
}

export function validateBundle(data) {
  if (!data || typeof data !== "object" || Array.isArray(data)) {
    throw new Error("这份备份无法读取。");
  }
  if (typeof data.schema_version !== "number") {
    throw new Error("这份备份无法读取。");
  }
  if (data.schema_version > SCHEMA_VERSION) {
    throw new Error("这份备份比当前页面新，没有导入。");
  }
  if (!data.stores || typeof data.stores !== "object") {
    throw new Error("这份备份无法读取。");
  }
  return true;
}

export function partitionById(existingIds, records) {
  const seen = new Set(existingIds);
  const accept = [];
  const skip = [];
  for (const record of records || []) {
    if (!record || typeof record !== "object" || !record.id) {
      skip.push({ reason: "missing_id" });
      continue;
    }
    if (seen.has(record.id)) {
      skip.push({ id: record.id, reason: "duplicate" });
      continue;
    }
    seen.add(record.id);
    accept.push(record);
  }
  return { accept, skip };
}

function newer(a, b) {
  return String(a || "") >= String(b || "") ? a : b;
}

export async function exportBundle() {
  const stores = await dumpStores();
  return {
    schema_version: SCHEMA_VERSION,
    exported_at: new Date().toISOString(),
    app: "zsb-study",
    learner_id: "local-guest",
    stores,
    local_storage: readLocalLearning()
  };
}

export async function importBundle(data) {
  validateBundle(data);
  const report = { added: {}, skipped: {}, mergedMistakes: 0 };
  const incoming = data.stores || {};

  const recentTopic = (incoming.meta || []).find((item) => item?.key === RECENT_TOPIC_META_KEY && item.topic_id);
  if (recentTopic) {
    const currentRecent = await readRecentTopic();
    const incomingAt = Date.parse(recentTopic.opened_at || "") || 0;
    const currentAt = Date.parse(currentRecent?.opened_at || "") || 0;
    if (!currentRecent || incomingAt >= currentAt) {
      await saveRecentTopic({
        topicId: recentTopic.topic_id,
        pageUrl: recentTopic.page_url || "",
        anchor: recentTopic.anchor || "",
        title: recentTopic.title || "",
        positionLabel: recentTopic.position_label || "",
        now: recentTopic.opened_at || new Date().toISOString()
      });
    }
  }

  const simpleStores = ["attempts", "review_events", "note_entries", "imported_questions"];
  for (const name of simpleStores) {
    const existing = await getAll(name);
    const { accept, skip } = partitionById(existing.map((item) => item.id), incoming[name] || []);
    for (const record of accept) await put(name, record);
    report.added[name] = accept.length;
    report.skipped[name] = skip.length;
  }

  const existingMistakes = await getAll("mistake_entries");
  const byPair = new Map(existingMistakes.map((item) => [`${item.learner_id}::${item.question_id}`, item]));
  const seenIds = new Set(existingMistakes.map((item) => item.id));
  let merged = 0;
  let addedMistakes = 0;
  let skippedMistakes = 0;
  for (const record of incoming.mistake_entries || []) {
    if (!record?.id || !record.question_id || !record.learner_id) {
      skippedMistakes += 1;
      continue;
    }
    const pairKey = `${record.learner_id}::${record.question_id}`;
    const pair = byPair.get(pairKey);
    if (pair) {
      if (pair.deleted_at && !record.deleted_at) {
        skippedMistakes += 1;
        continue;
      }
      const next = mergeMistake(pair, record);
      await put("mistake_entries", next);
      byPair.set(pairKey, next);
      seenIds.add(record.id);
      merged += 1;
      continue;
    }
    if (seenIds.has(record.id)) {
      skippedMistakes += 1;
      continue;
    }
    await put("mistake_entries", record);
    byPair.set(pairKey, record);
    seenIds.add(record.id);
    addedMistakes += 1;
  }
  report.added.mistake_entries = addedMistakes;
  report.skipped.mistake_entries = skippedMistakes;
  report.mergedMistakes = merged;

  const progressExisting = await getAll("user_topic_progress");
  const progressIds = new Set(progressExisting.map((item) => item.id));
  let progressAdded = 0;
  let progressSkipped = 0;
  for (const record of incoming.user_topic_progress || []) {
    if (!record?.id) {
      progressSkipped += 1;
      continue;
    }
    const current = progressExisting.find((item) => item.id === record.id);
    if (!current) {
      if (progressIds.has(record.id)) {
        progressSkipped += 1;
        continue;
      }
      await put("user_topic_progress", record);
      progressIds.add(record.id);
      progressAdded += 1;
      continue;
    }
    const evidence = [...new Set([...(current.evidence_attempt_ids || []), ...(record.evidence_attempt_ids || [])])];
    const keepCurrent = newer(current.updated_at, record.updated_at) === current.updated_at;
    const base = keepCurrent ? current : record;
    await put("user_topic_progress", {
      ...base,
      id: current.id,
      created_at: current.created_at || record.created_at,
      evidence_attempt_ids: evidence,
      independent_correct_count: Math.max(current.independent_correct_count || 0, record.independent_correct_count || 0)
    });
    progressSkipped += 1;
  }
  report.added.user_topic_progress = progressAdded;
  report.skipped.user_topic_progress = progressSkipped;

  for (const name of ["drafts", "playback", "marks"]) {
    const existing = await getAll(name);
    const map = new Map(existing.map((item) => [item.id, item]));
    let addCount = 0;
    let skipCount = 0;
    for (const record of incoming[name] || []) {
      if (!record?.id) {
        skipCount += 1;
        continue;
      }
      const current = map.get(record.id);
      if (!current) {
        await put(name, record);
        map.set(record.id, record);
        addCount += 1;
        continue;
      }
      const winner = newer(current.updated_at, record.updated_at) === record.updated_at ? record : current;
      if (winner !== current) await put(name, winner);
      skipCount += 1;
    }
    report.added[name] = addCount;
    report.skipped[name] = skipCount;
  }

  report.local_storage = restoreLocalLearning(data.local_storage);
  return report;
}

export async function wipeLocalLearningData() {
  await clearAllStores();
  try {
    for (const key of LOCAL_CLEAR_KEYS) localStorage.removeItem(key);
  } catch {
    // 浏览器禁止 localStorage 时，IndexedDB 中的对应记录已随其他学习记录清空。
  }
}
