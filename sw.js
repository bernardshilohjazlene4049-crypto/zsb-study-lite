/* 离线缓存。
 * - 页面、脚本、样式、数据：网络优先，联网时总是取最新版本（向服务器重新校验），断网时用缓存。
 * - 图片与字体：先用缓存，后台更新。
 * - 视频（mp4/webm）与分段请求：不经过缓存。
 * VERSION 与 PRECACHE 由 .github/scripts/sw-build.mjs 在构建时写入（版本号 = commit SHA）。
 */
const VERSION = "zsb-lite-269";
const PRECACHE = ["./","index.html","offline.html","manifest.webmanifest","assets/css/site-unify.css","assets/css/site-shell.css","assets/css/linen-cobalt.css","assets/css/lesson-upgrade.css","assets/js/site-shell.js","assets/js/sw-register.js","assets/js/shell/home.js","assets/js/shell/model.js","assets/js/shell/ui.js","assets/js/shell/common.js","assets/js/shell/lesson-upgrade.js","assets/js/core/storage.js","assets/js/core/paths.js","assets/js/core/schema.js","assets/js/core/ids.js","assets/js/core/events.js","assets/js/features/records.js","assets/js/features/review-topic-compat.js","assets/js/features/page-attempts.js","assets/js/features/topic-progress.js","assets/js/features/recent-learning.js","assets/js/features/mistake-rules.js","assets/js/features/fsrs.js","assets/js/features/review-config.js","assets/js/features/topic-index.js","assets/js/features/topic-merges.js","data/subjects.json","data/topics.json","data/dependencies.json","data/resources.json","data/page-questions.json","data/lesson-guides.json","search.html","data/search-index.json","assets/css/site-search.css","assets/js/site-search.js","assets/js/site-search-format.js","assets/js/site-search-topics.js","notes/data/topic-links.json","notes/data/network-sources.json","notes/data/web-sources.json","notes/network-review.html","notes/web-review.html","assets/css/classroom-notes.css","assets/js/course-review.js","notes/assets/review/packet-forwarding.webp","notes/assets/review/structure-style-form.webp"];
const CACHE = "zsb-study-lite-shell-" + VERSION;
const PRIMARY_ORIGIN = "https://bernardshilohjazlene4049-crypto.github.io/zsb-study-home";
const FRESH = /\.(html?|js|mjs|css|json|vtt|webmanifest|pf_[a-z]+)$|\/$/i;
const MEDIA = /\.(mp4|webm|m4v|mov|mp3|m4a)$/i;

self.addEventListener("install", (event) => {
  event.waitUntil((async () => {
    const cache = await caches.open(CACHE);
    await Promise.allSettled(PRECACHE.map((url) => cache.add(new Request(url, { cache: "reload" }))));
    await self.skipWaiting();
  })());
});

// 接管时仅保存这一页使用过、且不在固定清单内的本地静态资源。
self.addEventListener("message", (event) => {
  if (event.data?.type !== "cache-view" || !Array.isArray(event.data.resources)) return;
  const root = new URL("assets/", self.registration.scope).href;
  event.waitUntil((async () => {
    const cache = await caches.open(CACHE);
    const files = new Set(event.data.resources.filter((s) =>
      typeof s === "string" && s.startsWith(root) && /^[a-z0-9_./-]+\.(css|js|json|svg)$/i.test(s.slice(root.length)) &&
      !s.includes("..") && !PRECACHE.includes(s.slice(self.registration.scope.length))
    ).slice(0,60));
    await Promise.allSettled([...files].map(async url => {
      if (!await cache.match(url)) await cache.add(new Request(url, {cache:"force-cache"}));
    }));
  })());
});

self.addEventListener("activate", (event) => {
  event.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(keys.filter((key) => key.startsWith("zsb-study-shell-") && key !== CACHE).map((key) => caches.delete(key)));
    await self.clients.claim();
  })());
});

async function networkFirst(request) {
  const cache = await caches.open(CACHE);
  try {
    const response = await fetch(request, { cache: "no-cache" });
    if (response.ok && response.type === "basic") cache.put(request, response.clone());
    return response;
  } catch (error) {
    const url = new URL(request.url);
    const hit = await cache.match(request, { ignoreSearch: true })
      || (url.pathname.endsWith("/") && await cache.match(url.pathname + "index.html", { ignoreSearch: true }));
    if (hit) return hit;
    if (request.mode === "navigate") {
      const offline = await cache.match("offline.html");
      if (offline) return offline;
    }
    throw error;
  }
}

async function cacheFirst(request) {
  const cache = await caches.open(CACHE);
  const hit = await cache.match(request, { ignoreSearch: true });
  const update = fetch(request).then((response) => {
    if (response.ok && response.type === "basic") cache.put(request, response.clone());
    return response;
  });
  if (hit) { update.catch(() => {}); return hit; }
  return update;
}

self.addEventListener("fetch", (event) => {
  const { request } = event;
  const url = new URL(request.url);
  if (url.origin === self.location.origin && MEDIA.test(url.pathname)) {
    const target = new URL(url.pathname + url.search, PRIMARY_ORIGIN);
    event.respondWith(fetch(new Request(target.href, { method: request.method, headers: request.headers, mode: "cors", credentials: "omit", cache: "no-store" })).catch(() => Response.error()));
    return;
  }
  if (request.method !== "GET") return;
  if (url.origin !== self.location.origin) return;
  if (request.mode === "navigate" || FRESH.test(url.pathname)) event.respondWith(networkFirst(request));
  else event.respondWith(cacheFirst(request));
});
