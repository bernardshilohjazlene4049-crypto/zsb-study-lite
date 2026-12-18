import { h } from "../core/dom.js";
import { SCHEMA_VERSION, UI_KEYS } from "../core/schema.js";
import { exportBundle, importBundle, wipeLocalLearningData } from "../core/backup.js";
import { getAll, put } from "../core/storage.js";
import { validateImportedQuestion } from "./catalog.js";

export function renderSettings(ctx) {
  const report = h("div", { class: "notice", role: "status" });
  let lastExport = "";
  try { lastExport = localStorage.getItem(UI_KEYS.lastExportAt) || ""; } catch { /* ignore */ }
  const lastExportDate = lastExport ? new Date(lastExport) : null;
  const lastExportLabel = lastExportDate && !Number.isNaN(lastExportDate.getTime())
    ? lastExportDate.toLocaleString("zh-CN", { hour12: false })
    : "还没有导出过备份";
  const optional = h("input", { type: "checkbox" });
  optional.checked = ctx.optionalOn;
  optional.addEventListener("change", () => {
    try { localStorage.setItem(UI_KEYS.optionalSubject, optional.checked ? "1" : "0"); } catch { /* ignore */ }
    ctx.render();
  });
  const appearance = h("div", {class:"v9-menu",role:"group","aria-label":"外观"}, [
    ...[["auto","跟随系统"],["light","浅色"],["dark","深色"]].map(([value,label]) =>
      h("button", {type:"button","data-look":value,
        "aria-pressed":String(value===(document.documentElement.dataset.preference || "auto")),
        onclick:()=>{
          window.ZSBShell?.setAppearance(value);
          for (const button of appearance.children) button.setAttribute("aria-pressed",String(button.dataset.look===value));
        }
      },label))
  ]);
  return h("div", { class: "stack v9-settings" }, [
    h("header", { class: "page-head" }, [
      h("h1", {}, "记录与备份")
    ]),
    report,
    h("section", { class: "panel stack" }, [
      h("h2", {}, "学习偏好"),
      appearance,
      h("p", {class:"muted"},"外观在当前标签页生效。"),
      h("label", { class: "choice" }, [optional, h("span", {}, "显示数字电子技术（不计入七科）")])
    ]),
    h("section", { class: "panel stack" }, [
      h("h2", {}, "保存方式"),
      h("p", { class: "sh-note", role: "note" }, "记录仅保存在当前浏览器。换设备或清理网页数据前，请先导出备份。"),
      h("p", { class: "muted" }, `备份状态：${lastExportLabel}`)
    ]),
    h("section", { class: "panel stack" }, [
      h("h2", {}, "导出与恢复"),
      h("p", { class: "muted" }, "可恢复讲义作答、错题、复习、笔记、自建题目、专项练习、实操和收藏。导出后可在另一站点或设备导入，原记录会合并，不会覆盖较新的本机记录。"),
      h("div", { class: "row" }, [
        h("button", { class: "btn btn-primary", type: "button", onclick: () => downloadBackup(ctx, report) }, "导出备份"),
        h("label", { class: "btn" }, ["导入学习备份", h("input", { class: "file-input", type: "file", accept: "application/json", onchange: (event) => importLearning(ctx, event, report) })])
      ])
    ]),
    h("section", { class: "panel stack" }, [
      h("h2", {}, "导入题目"),
      h("label", { class: "btn" }, ["导入题目", h("input", { class: "file-input", type: "file", accept: "application/json", onchange: (event) => importQuestions(ctx, event, report) })])
    ]),
    h("section", { class: "panel stack" }, [
      h("h2", {}, "清空本机学习记录"),
      h("p",{class:"muted"},"仅清空本机学习记录和导入题目。导出备份不会被删除，清空前请先保存文件。"),
      h("button", {
        class: "btn",
        type: "button",
        onclick: async (event) => {
          const button = event.currentTarget;
          if (button.dataset.armed !== "yes") {
            button.dataset.armed = "yes";
            button.textContent = "再次点击确认清空";
            return;
          }
          if (!ctx.dbOk) {
            report.textContent = "现在不能清空。";
            return;
          }
          await wipeLocalLearningData();
          await ctx.reload();
          ctx.setNotice("本机学习记录已清空。");
          ctx.render();
        }
      }, "清空本机学习记录")
    ])
  ]);
}

async function downloadBackup(ctx, report) {
  if (!ctx.dbOk) {
    report.textContent = "现在不能导出。";
    return;
  }
  const bundle = await exportBundle();
  const blob = new Blob([JSON.stringify(bundle, null, 2)], { type: "application/json" });
  const url = URL.createObjectURL(blob);
  const link = h("a", { href: url, download: "zsb-study-backup.json" });
  document.body.append(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
  try { localStorage.setItem(UI_KEYS.lastExportAt, bundle.exported_at); } catch { /* ignore */ }
    report.textContent = `已导出。作答 ${bundle.stores.attempts?.length || 0} 条，错题档案 ${bundle.stores.mistake_entries?.length || 0} 份，实操与收藏 ${Object.keys(bundle.local_storage || {}).length} 项。`;
}

async function importLearning(ctx, event, report) {
  const file = event.currentTarget.files?.[0];
  event.currentTarget.value = "";
  if (!file || !ctx.dbOk || ctx.readOnly) {
    report.textContent = "现在不能导入。";
    return;
  }
  try {
    const data = JSON.parse(await file.text());
    const result = await importBundle(data);
    await ctx.reload();
    ctx.setNotice(`导入完成。新增作答 ${result.added.attempts || 0} 条，跳过重复作答 ${result.skipped.attempts || 0} 条，合并错题档案 ${result.mergedMistakes} 份，恢复本机学习设置 ${result.local_storage?.length || 0} 项。`);
    ctx.render();
  } catch (error) {
    report.textContent = error.message || "导入失败。";
  }
}

async function importQuestions(ctx, event, report) {
  const file = event.currentTarget.files?.[0];
  event.currentTarget.value = "";
  if (!file || !ctx.dbOk || ctx.readOnly) {
    report.textContent = "现在不能导入题目。";
    return;
  }
  try {
    const data = JSON.parse(await file.text());
    const list = Array.isArray(data) ? data : data.questions;
    if (!Array.isArray(list)) throw new Error("这份题目文件无法读取。");
    const existing = new Set((await getAll("imported_questions")).map((item) => item.id));
    let added = 0;
    let skipped = 0;
    const problems = [];
    for (const question of list) {
      const errors = validateImportedQuestion(question);
      if (errors.length) {
        problems.push(`${question?.id || "（无 id）"}：${errors.join("、")}`);
        skipped += 1;
        continue;
      }
      if (existing.has(question.id) || ctx.catalog.question(question.id)) {
        skipped += 1;
        continue;
      }
      await put("imported_questions", { ...question, schema_version: question.schema_version || SCHEMA_VERSION });
      existing.add(question.id);
      added += 1;
    }
    await ctx.reload();
    ctx.setNotice(`题目导入 ${added} 道，跳过 ${skipped} 道。${problems.slice(0, 3).join(" ")}`);
    ctx.render();
  } catch (error) {
    report.textContent = error.message || "题目文件无法解析。";
  }
}
