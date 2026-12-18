import { TOPIC_KIT_E2_BY_ID } from "./topic-kit-e2-data.js";

function ensureTopicKitStyles(doc, root) {
  if (doc.querySelector('link[data-e1-topic-kit-style="1"]')) return;
  const link = doc.createElement("link");
  link.rel = "stylesheet";
  link.href = new URL("assets/css/topic-kit.css", root).href;
  link.dataset.e1TopicKitStyle = "1";
  doc.head.appendChild(link);
}

function appendKitLink(doc, container, label, href, root) {
  if (!href) return null;
  const link = doc.createElement("a");
  link.className = "e1-topic-kit__link";
  link.href = new URL(href, root).href;
  link.textContent = label;
  container.appendChild(link);
  return link;
}

function createKitItem(doc, key, label, resource, extraLinks, root) {
  const item = doc.createElement("div");
  item.className = "e1-topic-kit__item";
  item.dataset.e1KitItem = key;

  const heading = doc.createElement("span");
  heading.className = "e1-topic-kit__label";
  heading.textContent = label;
  item.appendChild(heading);

  const links = doc.createElement("div");
  links.className = "e1-topic-kit__links";
  if (resource && resource.href) {
    appendKitLink(doc, links, resource.label || resource.status || "打开", resource.href, root);
  } else {
    const missing = doc.createElement("span");
    missing.className = "e1-topic-kit__value is-missing";
    missing.textContent = resource?.label || resource?.status || "缺";
    links.appendChild(missing);
  }

  (resource?.extraLinks || []).concat(extraLinks || []).forEach((extra) => {
    appendKitLink(doc, links, extra.label, extra.href, root);
  });
  if (resource?.visualHref) appendKitLink(doc, links, "讲解图", resource.visualHref, root);
  if (resource?.hasLab) appendKitLink(doc, links, "交互演示", resource.href, root);
  item.appendChild(links);
  return item;
}

function createCheckinItem(doc, checkin) {
  const item = doc.createElement("div");
  item.className = "e1-topic-kit__item";
  item.dataset.e1KitItem = "checkin";

  const heading = doc.createElement("span");
  heading.className = "e1-topic-kit__label";
  heading.textContent = "打卡状态";
  item.appendChild(heading);

  const links = doc.createElement("div");
  links.className = "e1-topic-kit__links";
  if (checkin?.status !== "有") {
    const missing = doc.createElement("span");
    missing.className = "e1-topic-kit__value is-missing";
    missing.textContent = checkin?.label || checkin?.status || "缺";
    links.appendChild(missing);
  } else {
    const status = doc.createElement("span");
    status.className = "e1-topic-kit__value";
    status.textContent = "读取中…";
    status.setAttribute("role", "status");
    status.setAttribute("aria-live", "polite");
    const detail = doc.createElement("small");
    detail.className = "e1-topic-kit__detail";
    links.append(status, detail);
    item._e2StatusTarget = { checkin, statusNode: status, detailNode: detail };
  }
  item.appendChild(links);
  return item;
}

function refreshCheckinStates(doc, targets) {
  if (!targets.length) return;
  let readToken = 0;
  const stateModulePromise = import("./topic-kit-state.js");
  function refresh() {
    const token = ++readToken;
    stateModulePromise.then((stateModule) => stateModule.readTopicKitStates(
      targets.map((target) => ({
        topicId: target.checkin.stateTopicId,
        questionId: target.checkin.questionId
      }))
    ).then((states) => {
      if (token !== readToken) return;
      states.forEach((state, index) => {
        const target = targets[index];
        if (!target || !target.statusNode) return;
        target.statusNode.textContent = stateModule.describeTopicKitStatus(state);
        target.statusNode.classList.toggle("is-unchecked", target.statusNode.textContent === "未打卡");
        target.detailNode.textContent = stateModule.topicKitStatusDetail(state);
      });
    })).catch(() => {});
  }
  doc.addEventListener("zsb:learning-updated", refresh);
  refresh();
}

export function mountLectureTopicKitE2({ doc = document, rel, root }) {
  if (!doc || !rel || !root) return 0;
  const existing = new Set(Array.from(
    doc.querySelectorAll('.e2-topic-kit[data-e2-topic-kit="1"]')
  ).map((kit) => kit.dataset.topicId));
  const targets = [];
  let mountedCount = 0;

  const entries = Object.entries(TOPIC_KIT_E2_BY_ID).filter(([, entry]) =>
    entry.page === rel && entry.batch === "E2-A"
  );
  if (!entries.length) return 0;

  for (const [topicId, entry] of entries) {
    if (existing.has(topicId)) continue;
    const kit = doc.createElement("div");
    kit.className = "e1-topic-kit e2-topic-kit";
    kit.dataset.e2TopicKit = "1";
    kit.dataset.topicId = topicId;
    kit.setAttribute("role", "group");
    kit.setAttribute("aria-label", `五项学习齐套清单：${topicId}`);

    const mindmap = createKitItem(doc, "mindmap", "思维导图", entry.mindmap, entry.extraLinks, root);
    const video = createKitItem(doc, "video", "讲义视频", entry.video, null, root);
    const lecture = createKitItem(doc, "lecture", "讲义", entry.lecture, null, root);
    const practice = createKitItem(doc, "practice", "练习 / 可视化", entry.practice, null, root);
    const checkin = createCheckinItem(doc, entry.checkin);
    kit.append(mindmap, video, lecture, practice, checkin);

    const slot = doc.querySelector(".sys-lecture-slot");
    if (slot) {
      slot.insertAdjacentElement("afterend", kit);
    } else {
      const main = doc.querySelector("main");
      if (!main) continue;
      main.prepend(kit);
    }
    existing.add(topicId);
    mountedCount += 1;
    if (checkin._e2StatusTarget) targets.push(checkin._e2StatusTarget);
  }

  if (mountedCount) {
    ensureTopicKitStyles(doc, root);
    refreshCheckinStates(doc, targets);
  }
  return mountedCount;
}

function createTopicKitE2(doc, topicId, entry, root) {
  const kit = doc.createElement("div");
  kit.className = "e1-topic-kit e2-topic-kit";
  kit.dataset.e2TopicKit = "1";
  kit.dataset.topicId = topicId;
  kit.setAttribute("role", "group");
  kit.setAttribute("aria-label", `五项学习齐套清单：${topicId}`);

  const mindmap = createKitItem(doc, "mindmap", "思维导图", entry.mindmap, entry.extraLinks, root);
  const video = createKitItem(doc, "video", "讲义视频", entry.video, null, root);
  const lecture = createKitItem(doc, "lecture", "讲义", entry.lecture, null, root);
  const practice = createKitItem(doc, "practice", "练习 / 可视化", entry.practice, null, root);
  const checkin = createCheckinItem(doc, entry.checkin);
  kit.append(mindmap, video, lecture, practice, checkin);
  return { kit, checkin };
}

function mountE2BEntries({ doc, rel, root, findTarget, insert }) {
  if (!doc || !rel || !root) return 0;
  const existing = new Set(Array.from(
    doc.querySelectorAll('.e2-topic-kit[data-e2-topic-kit="1"]')
  ).map((kit) => kit.dataset.topicId));
  const targets = [];
  let mountedCount = 0;

  const entries = Object.entries(TOPIC_KIT_E2_BY_ID).filter(([, entry]) =>
    entry.page === rel && entry.batch === "E2-B"
  );
  for (const [topicId, entry] of entries) {
    if (existing.has(topicId)) continue;
    const target = findTarget(topicId, entry);
    if (!target) continue;
    const { kit, checkin } = createTopicKitE2(doc, topicId, entry, root);
    insert(target, kit);
    existing.add(topicId);
    mountedCount += 1;
    if (checkin._e2StatusTarget) targets.push(checkin._e2StatusTarget);
  }

  if (mountedCount) {
    ensureTopicKitStyles(doc, root);
    refreshCheckinStates(doc, targets);
  }
  return mountedCount;
}

export function mountReviewTopicKitE2({ doc = document, rel, root }) {
  return mountE2BEntries({
    doc,
    rel,
    root,
    findTarget: (_topicId, entry) => doc.getElementById(entry.anchor),
    insert: (section, kit) => {
      const rate = section.querySelector(".sys-review-rate");
      if (rate) rate.insertAdjacentElement("afterend", kit);
      else section.appendChild(kit);
    }
  });
}

export function mountSubjectTopicKitE2({ doc = document, rel, root }) {
  return mountE2BEntries({
    doc,
    rel,
    root,
    findTarget: (topicId) => doc.getElementById(
      `sys-topic-${topicId.replace(/[^0-9A-Za-z_-]/g, "-")}`
    ),
    insert: (wrap, kit) => wrap.appendChild(kit)
  });
}

export function mountNotesTopicKitE2({ doc = document, rel, root }) {
  return mountE2BEntries({
    doc,
    rel,
    root,
    findTarget: (_topicId, entry) => {
      const section = doc.getElementById(entry.anchor);
      return section?.querySelector(".note-section__head") || null;
    },
    insert: (heading, kit) => heading.insertAdjacentElement("afterend", kit)
  });
}
