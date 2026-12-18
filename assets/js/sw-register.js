/* 注册离线缓存；不弹安装提示。 */
(function () {
  if (!("serviceWorker" in navigator) || location.protocol === "file:") return;
  window.addEventListener("beforeinstallprompt", function (event) { event.preventDefault(); });
  var script = document.currentScript;
  var root = new URL("../../", script ? script.src : location.href);
  function registerOffline() {
    navigator.serviceWorker.register(new URL("sw.js", root).href, {
      scope: root.pathname,
      updateViaCache: "none"
    }).then(function (reg) {
      // 新装或更新时，接管前已经请求的本地资源不会经过 fetch 事件。
      // 仅补齐当前已成功载入的资源，保留原 51 项安装清单，禁止预取课程和媒体。
      let warmedBy = null;
      const warmCurrentView = function () {
        const controller = navigator.serviceWorker.controller;
        if (!controller || controller === warmedBy) return;
        warmedBy = controller;
        const entries = performance.getEntriesByType("resource");
        const pending = new Set();
        for (const item of entries) {
          const url = new URL(item.name);
          if (url.origin !== root.origin || !url.pathname.startsWith(root.pathname) ||
              url.search || !/\.(?:css|js|svg|json)$/.test(url.pathname) ||
              !url.pathname.startsWith(root.pathname+"assets/") || url.pathname.endsWith("/sw-register.js")) continue;
          pending.add(item.name);
        }
        controller.postMessage({ type:"cache-view", resources:Array.from(pending) });
      };
      navigator.serviceWorker.addEventListener("controllerchange",warmCurrentView,{once:true});
      if (!navigator.serviceWorker.controller) navigator.serviceWorker.ready.then(warmCurrentView);
      reg.update().catch(function () {});
    }).catch(function () {});
  }
  if (document.readyState === "complete") registerOffline();
  else window.addEventListener("load",registerOffline,{once:true});
})();
