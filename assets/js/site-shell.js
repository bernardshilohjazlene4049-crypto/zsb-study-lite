/* 全站外壳：透明顶栏和响应式导航轨，并按页面类型挂载首页、科目入口、讲义三栏等模块。
 * 只改外壳、导航和布局；讲义正文不改动。页面在 <head> 同步引入本文件。 */
(function () {
  "use strict";
  var d = document;
  var script = d.currentScript;
  if (!script || d.documentElement.hasAttribute("data-shell")) return;
  d.documentElement.setAttribute("data-shell", "");
  d.documentElement.classList.add("shell-js");
  var themeMeta = d.querySelector('meta[name="theme-color"]');
  if (!themeMeta) {
    themeMeta = d.createElement("meta");
    themeMeta.name = "theme-color";
    d.head.appendChild(themeMeta);
  }
  var html = d.documentElement;
  html.dataset.version = "9";
  var darkQuery = window.matchMedia("(prefers-color-scheme: dark)");
  var appearance = "auto";
  try { appearance = sessionStorage.getItem("zsb.room.appearance.v7") || "auto"; } catch {}
  function paintTheme(value) {
    if (["light", "dark", "auto"].includes(value)) appearance = value;
    html.dataset.scheme = appearance === "auto" ? (darkQuery.matches ? "dark" : "light") : appearance;
    themeMeta.content = html.dataset.scheme === "dark" ? "#101216" : "#f5f6f9";
    html.dataset.preference = appearance;
    if (d.body && d.body.hasAttribute("data-room")) d.body.dataset.appearance = html.dataset.scheme;
  }
  function setAppearance(value) {
    try { sessionStorage.setItem("zsb.room.appearance.v7", value); } catch {}
    paintTheme(value);
  }
  darkQuery.addEventListener("change", function () { paintTheme(); });
  paintTheme();

  var viewport = d.querySelector('meta[name="viewport"]');
  if (viewport && !/viewport-fit/i.test(viewport.content)) viewport.content += ", viewport-fit=cover";
  var ROOT = new URL("../../", script.src);
  var here = new URL(location.href);
  var rel = decodeURIComponent(here.pathname).slice(decodeURIComponent(ROOT.pathname).length);
  if (rel === "" || /\/$/.test(rel)) rel += "index.html";

  var ICONS = {
  "calendar": "<rect x=\"3\" y=\"5\" width=\"18\" height=\"16\" rx=\"3\"/><path d=\"M7 3v4m10-4v4M3 10h18M8 14h.1m4 0h.1m4 0h.1M8 17h.1m4 0h.1\"/>",
  "map": "<path d=\"m3 6 6-3 6 3 6-3v15l-6 3-6-3-6 3ZM9 3v15m6-12v15\"/>",
  "dashboard": "<rect x=\"3\" y=\"3\" width=\"7\" height=\"9\" rx=\"1\"/><rect x=\"14\" y=\"3\" width=\"7\" height=\"5\" rx=\"1\"/><rect x=\"3\" y=\"16\" width=\"7\" height=\"5\" rx=\"1\"/><rect x=\"14\" y=\"12\" width=\"7\" height=\"9\" rx=\"1\"/>",
  "home": "<path d=\"M3.5 10.2 12 3.8l8.5 6.4V20a1 1 0 0 1-1 1h-5v-6.2h-5V21h-5a1 1 0 0 1-1-1z\"/>",
  "layers": "<path d=\"m12 3.5 8.5 4.6L12 12.7 3.5 8.1z\"/><path d=\"m3.5 12 8.5 4.6 8.5-4.6\"/><path d=\"m3.5 15.9 8.5 4.6 8.5-4.6\"/>",
  "tower": "<circle cx=\"12\" cy=\"12\" r=\"2.2\"/><path d=\"M7.8 7.8a6 6 0 0 0 0 8.4M16.2 7.8a6 6 0 0 1 0 8.4M5 5a10 10 0 0 0 0 14M19 5a10 10 0 0 1 0 14\"/>",
  "chart": "<path d=\"M4 20h16\"/><path d=\"M7 16v-4M12 16V7M17 16v-6\"/>",
  "book": "<path d=\"M12 6.5C10.3 5.2 7.9 4.6 4 4.8v13.5c3.9-.2 6.3.4 8 1.7 1.7-1.3 4.1-1.9 8-1.7V4.8c-3.9-.2-6.3.4-8 1.7z\"/><path d=\"M12 6.5V20\"/>",
  "code": "<path d=\"m8 7-5 5 5 5\"/><path d=\"m16 7 5 5-5 5\"/><path d=\"m14 5-4 14\"/>",
  "search": "<circle cx=\"10.8\" cy=\"10.8\" r=\"6.3\"/><path d=\"m15.6 15.6 4.9 4.9\"/>",
  "mark": "<path d=\"M5.5 5a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v16L12 16.5 5.5 21Z\"/>",
  "edit": "<path d=\"M10 4H6a3 3 0 0 0-3 3v11a3 3 0 0 0 3 3h11a3 3 0 0 0 3-3v-4\"/><path d=\"m9 12 9-9q1.1-1 2 0l1 1q1 1 0 2l-9 9-4 1z\"/>",
  "folder": "<path d=\"M2.5 18V6a2 2 0 0 1 2-2H9l2.5 2.5h8a2 2 0 0 1 2 2V18a2 2 0 0 1-2 2h-15a2 2 0 0 1-2-2Z\"/><path d=\"M3 10h18\"/>",
  "tune": "<path d=\"M3 8h5m4 0h9M3 16h9m4 0h5\"/><circle cx=\"10\" cy=\"8\" r=\"2.3\"/><circle cx=\"14\" cy=\"16\" r=\"2.3\"/>",
  "chev": "<path d=\"m9 5 7 7-7 7\"/>",
  "back": "<path d=\"m15 4-8 8 8 8\"/>",
  "db": "<ellipse cx=\"12\" cy=\"5.5\" rx=\"8\" ry=\"3.3\"/><path d=\"M4 5.5v13c0 1.7 3.6 3.2 8 3.2s8-1.5 8-3.2v-13M4 12c0 1.8 3.6 3.3 8 3.3s8-1.5 8-3.3\"/>",
  "sheet": "<rect x=\"3\" y=\"3\" width=\"18\" height=\"18\" rx=\"3\"/><path d=\"M3 9h18M3 15h18M10 9v12M16 9v12\"/>",
  "clock": "<circle cx=\"12\" cy=\"12\" r=\"9\"/><path d=\"M12 6v6l4 2\"/>",
  "list": "<path d=\"M9 6h12M9 12h12M9 18h12M3.5 6H4m-.5 6H4m-.5 6H4\"/>",
  "trail": "<circle cx=\"6\" cy=\"6\" r=\"3\"/><circle cx=\"18\" cy=\"18\" r=\"3\"/><path d=\"M9 6h7a3 3 0 0 1 0 6H8a3 3 0 0 0 0 6h7\"/>",
  "star": "<path d=\"m12 2 3 6 7 1-5 5 1.2 7L12 18l-6 3 1-7-5-5 7-1Z\"/>",
  "dots": "<path stroke-width=\"3.4\" d=\"M4.7 12h.1M12 12h.1m7.2 0h.1\"/>",
  "sliders": "<path d=\"M4 5h16M7 12h10m-7 7h4\"/>"
};
  function svg(name, size) {
    return '<svg width="' + (size || 18) + '" height="' + (size || 18) + '" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">' + ICONS[name] + "</svg>";
  }

  var subjects = {
    gs:["math","高等数学"],yy:["english","英语"],jsj:["computer_basics","计算机应用基础"],
    c:["c_language","C 语言"],wl:["network","计算机网络"],wy:["web_design","网页设计与制作"]
  };
  var section = rel.split("/")[0];
  var subject = subjects[section];
  if (subject) html.dataset.course = subject[0];
  var NAV = [
    ["home","今天","index.html","home"],
    ["subjects","课程","study/exam.html#/catalog","layers"],
    ["lab","练习中心","study/exam.html#/practice","edit","练习"],
    ["book","错题本","study/exam.html#/book","book","错题"],
    ["review","学习记录","study/overview.html","chart","记录"],
    ["library","互动讲义","study/exam.html#/library","list"],
    ["notes","课堂资料","notes/index.html","folder"],
    ["map","学习地图","notes/map.html","map"],
    ["code","代码实操台","study/lab.html","code"],
    ["saved","我的收藏","study/exam.html#/saved","mark"],
    ["settings","设置与备份","study/index.html#/settings","tune"]
  ];
  function activeKey() {
    var hash = location.hash.replace(/^#\/?/,"").split("/")[0];
    if (rel === "index.html") return hash === "subjects" ? "subjects" : "home";
    if (rel === "search.html") return "search";
    if (rel === "study/lab.html") return "code";
    if (rel === "study/exam.html") {
      if (["library","lesson"].includes(hash)) return "library";
      if (["book","review"].includes(hash)) return "book";
      if (hash === "saved") return "saved";
      return ["catalog","course"].includes(hash) ? "subjects" : "lab";
    }
    if (rel === "study/index.html") return ({mistakes:"book",settings:"settings",practice:"lab",quiz:"lab",subjects:"subjects",topic:"subjects",subject:"subjects"})[hash] || "review";
    if (rel === "notes/map.html" || rel === "study/graph.html" || section === "tower") return "map";
    if (section === "notes") return "notes";
    return subject ? "subjects" : "review";
  }

  // 站点根的相对路径（例如 "../"），保证本地和 /zsb-study-lite/ 下都能用。
  function base() {
    var depth = rel.split("/").length - 1;
    var out = "";
    for (var i = 0; i < depth; i++) out += "../";
    return out;
  }

  function markActive() {
    var key = activeKey();
    html.dataset.active = key;
    var mobileKey = ({library:"subjects",notes:"subjects",map:"subjects",code:"lab",saved:"review",settings:"review"})[key] || key;
    d.querySelectorAll("[data-shell-nav]").forEach(function (node) {
      var current = node.dataset.shellNav === (node.closest(".v9-tabs") ? mobileKey : key);
      if (current) node.setAttribute("aria-current","page");
      else node.removeAttribute("aria-current");
    });
  }
  function brand() {
    return '<a href="'+base()+'index.html" class="v9-brand"><img src="'+base()+'assets/visuals/atlas/logo.svg" width="28" height="28" alt="">辽宁专升本</a>';
  }
  function buildHeader() {
    var header = d.createElement("header");
    header.className = "shell-header v9-head";
    var info = subject ? [section+"/index.html",subject[1]] :
      section === "notes" ? ["notes/index.html","课堂资料"] :
      rel === "study/lab.html" ? ["study/exam.html#/practice","代码实操台"] :
      rel === "study/overview.html" ? ["index.html","学习记录"] :
      rel === "search.html" ? ["index.html","搜索"] :
      rel === "study/index.html" ? ["study/overview.html","学习工具"] :
      ["index.html",section === "tower" ? "指挥塔" : "学习地图"];
    if (KIND === "subject") info = ["study/exam.html#/catalog","课程"];
    if (rel === "notes/index.html") info[0]="index.html";
    var home = rel === "index.html";
    var search = d.getElementById("home-search");
    header.innerHTML =
      '<div class="v9-head-in">' +
      '<span class="v9-context">2027 届　<em>/</em>　计算机组　<em>/</em>　英语</span>' +
      (home ? brand() : '<a class="v9-circle v9-back" href="'+base()+info[0]+'" aria-label="返回上级">'+svg("back",20)+'</a><strong class="v9-caption">'+info[1]+'</strong>') +
      '<a class="v9-circle co-find" href="'+base()+'search.html" aria-label="全站搜索">'+svg("search",21)+'</a>' +
      (home ? '<a class="v9-circle v9-saved" href="'+base()+'study/exam.html#/saved" aria-label="我的收藏">'+svg("mark",21)+'</a>' : '') +
      '</div>';
    var find = header.querySelector(".co-find");
    if (search) find.before(search);
    else if (rel !== "search.html") {
      find.insertAdjacentHTML("beforebegin", '<form class="co-search" role="search" action="' + base() + 'search.html">' +
        svg("search", 18) + '<input type="search" aria-label="全站搜索" placeholder="搜索考点、讲义或练习" name="q" autocomplete="off" required><kbd aria-hidden="true">/</kbd></form>');
    } else {
      find.outerHTML = '<a class="v9-circle" href="'+base()+'study/exam.html#/catalog" aria-label="浏览课程">'+svg("layers",20)+'</a>';
    }
    return header;
  }
  function buildRail() {
    function link(i,short) {
      var a=NAV[i];
      return '<a data-shell-nav="'+a[0]+'" href="'+base()+a[2]+'">'+svg(a[3],short?22:20)+
        '<span>'+(short&&a[4]||a[1])+'</span>'+(i===3?'<b data-retry-count hidden></b>':'')+'</a>';
    }
    var wrap = d.createDocumentFragment();
    var rail = d.createElement("nav");
    rail.className = "v9-side";
    rail.setAttribute("aria-label","全站导航");
    rail.innerHTML = brand()+[0,1,5,2,3,4].map(function(i){return link(i);}).join("")+
      '<small>资料与工具</small>'+[6,7,8,9,10].map(function(i){return link(i);}).join("");
    var tabs = d.createElement("nav");
    tabs.className = rel === "study/index.html" ? "v9-tabs bottom-nav" : "v9-tabs";
    tabs.setAttribute("aria-label","全站导航");
    tabs.innerHTML = NAV.slice(0,5).map(function(_,i){return link(i,true);}).join("");
    rail.setAttribute("data-pagefind-ignore","");
    tabs.setAttribute("data-pagefind-ignore","");
    wrap.append(rail,tabs);
    return wrap;
  }
  function mountChrome() {
    var old = d.querySelector(".site-header:not(.shell-header)") || d.querySelector("header.topbar");
    var header = buildHeader();
    if (old) {
      // 顶栏里的阅读进度条等非导航部件保留下来。
      var keep = old.querySelectorAll(":scope > .reading-progress");
      for (var i = 0; i < keep.length; i++) header.appendChild(keep[i]);
      old.replaceWith(header);
    } else {
      var shell = d.querySelector(".site-shell");
      (shell || d.body).insertBefore(header, (shell || d.body).firstChild);
    }
    var extra = d.querySelectorAll(".site-header:not(.shell-header)");
    for (var j = 0; j < extra.length; j++) extra[j].remove();
    header.after(buildRail());
    d.dispatchEvent(new CustomEvent("zsb:chrome"));
    header.setAttribute("data-pagefind-ignore","");
    if (!d.querySelector(".skip-link")) {
      var main = d.querySelector("main") || d.querySelector("[role=main]");
      if (main) {
        if (!main.id) main.id="main";
        var jump=d.createElement("a");
        jump.className="v9-skip";
        jump.href="#"+main.id;
        jump.textContent="跳到正文";
        jump.addEventListener("click",function(e) {
          e.preventDefault();
          var target=d.getElementById("work") || d.querySelector(".lx-main,main") || main;
          target.setAttribute("tabindex","-1");target.focus({preventScroll:true});
          target.scrollIntoView({block:"start"});
        });
        d.body.prepend(jump);
      }
    }
    if (rel!=="index.html" && rel!=="study/exam.html") {
      var badge=function(){
        try {
          var n=["zsb.exam.07.v1","zsb.exam.07.practical.v1"].reduce(function(total,key) {
            var entries=JSON.parse(localStorage.getItem(key)||"{}");
            return total+Object.values(entries).filter(function(t){return t && [0,1].includes(t.retry);}).length;
          },0);
          setCount(n);
        } catch {}
      };
      badge();
      window.addEventListener("pageshow",badge);
      window.addEventListener("storage",badge);
    }
    var footer = d.querySelector("footer.site-footer");
    if (footer && !footer.textContent.trim()) {
      footer.innerHTML = '<div class="site-footer__inner"><span>辽宁专升本 · 计算机类学习站</span></div>';
    }
    markActive();
    window.addEventListener("hashchange", markActive);

    // 悬浮液态玻璃“↑ 顶部”胶囊（长讲义/复习页滚动超过 480px 自动浮现）
    var topFab = d.createElement("button");
    topFab.type = "button";
    topFab.className = "lg-top-fab";
    topFab.setAttribute("aria-label", "↑ 顶部，回到页面顶部");
    topFab.innerHTML = '<span class="lg-top-fab__text"><span class="lg-top-fab__icon" aria-hidden="true">↑</span> <span class="lg-top-fab__label">顶部</span></span>';
    topFab.addEventListener("click", function () {
      var prefersReducedMotion = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      window.scrollTo({ top: 0, behavior: prefersReducedMotion ? "auto" : "smooth" });
    });
    d.body.appendChild(topFab);
    header.classList.toggle("co-scrolled", window.scrollY > 12);
    var ticking = false;
    var lastScrollY = window.scrollY || 0;
    window.addEventListener("scroll", function () {
      if (ticking) return;
      ticking = true;
      requestAnimationFrame(function () {
        var currentScrollY = window.scrollY || 0;
        header.classList.toggle("co-scrolled", currentScrollY > 12);
        var isNarrowViewport = window.matchMedia && window.matchMedia("(max-width: 820px)").matches;
        var scrollingUp = currentScrollY < lastScrollY;
        topFab.classList.toggle("is-shown", currentScrollY > 480 && (!isNarrowViewport || scrollingUp));
        lastScrollY = currentScrollY;
        ticking = false;
      });
    }, { passive: true });

    // 全站按 / 键快速进入搜索页（search.html 自身已有聚焦逻辑）
    if (rel !== "search.html" && rel !== "index.html") {
      d.addEventListener("keydown", function (e) {
        if (e.defaultPrevented || e.key !== "/" || e.ctrlKey || e.metaKey || e.altKey) return;
        var tag = (d.activeElement && d.activeElement.tagName) || "";
        if (/^(INPUT|TEXTAREA|SELECT)$/.test(tag) || (d.activeElement && d.activeElement.isContentEditable)) return;
        if (d.querySelector("dialog[open]")) return;
        e.preventDefault();
        var field = header.querySelector(".co-search input");
        if (field && field.offsetWidth) field.focus();
        else location.href = base() + "search.html";
      });
    }
  }

  function setCount(n) {
    d.querySelectorAll("[data-retry-count]").forEach(function(b){
      b.hidden=!n;
      b.textContent=n>99?"99+":String(n);
      b.setAttribute("aria-label",n+" 项待重练");
    });
  }
  var KIND = (function () {
    if (rel === "index.html") return "home";
    if (/^(gs|yy|jsj|c|wy|wl)\/index\.html$/.test(rel)) return "subject";
    if (/^(gs\/gs1|gs\/gs45|yy\/yy5|jsj\/jsj1|jsj\/ppt5|c\/notes)\.html$/.test(rel)) return "lecture";
    if (/^wy\/(html|html5|css)\/[^/]+\.html$/.test(rel) && !/\/index\.html$/.test(rel)) return "lecture";
    if (/^wy\/ch[12]\/[^/]+\.html$/.test(rel)) return "lecture";
    if (/^wl\/ch[1-6]\/[^/]+\.html$/.test(rel)) return "lecture";
    if (/^wy\/(html|html5|css|examples|reference)\/index\.html$/.test(rel)) return "lecture";
    if (/^(gs\/(mindmap|practice)|jsj\/(mm|excel-notes))\.html$/.test(rel)) return "materials";
    if (rel === "study/graph.html") return "graph";
    if (rel === "study/overview.html") return "overview";
    return "";
  })();
  d.documentElement.setAttribute("data-shell-kind", KIND || "plain");
  d.documentElement.setAttribute("data-shell-page", rel);

  window.ZSBShell = { root: ROOT.href, rel: rel, base: base(), kind: KIND, svg: svg, setAppearance: setAppearance, setCount: setCount };

  function appendStudyStyle(name) {
    var link = d.querySelector('link[data-shell-style="' + name + '"]');
    if (!link) {
      link = d.createElement("link");
      link.rel = "stylesheet";
      link.href = new URL("assets/css/" + name + ".css", ROOT).href;
      link.setAttribute("data-shell-style", name);
      // 旧讲义保留原文件。同步头脚本加载的布局样式也应参与首次绘制。
      if (name.indexOf("atlas") === 0) link.setAttribute("blocking","render");
    }
    d.head.appendChild(link);
  }

  function mountTheme() {
    appendStudyStyle("motion-studio");
    appendStudyStyle("linen-cobalt");
    appendStudyStyle("study-layout");
    appendStudyStyle("atlas");
    if (rel === "study/exam.html") {
      appendStudyStyle("atlas-training");
      appendStudyStyle("atlas-room");
    } else {
      appendStudyStyle(KIND === "home" ? "atlas-today" :
        KIND === "subject" || KIND === "lecture" ? "atlas-reader" :
        KIND === "materials" ? "atlas-materials" : "atlas-tools");
    }
    appendStudyStyle("atlas-night");
  }
  mountTheme();

  function mountLessonStyles() {
    if (KIND !== "lecture" || !/^(wy|gs)\//.test(rel)) return;
    if (d.querySelector('link[data-shell-style="lesson-upgrade"]')) return;
    var link = d.createElement("link");
    link.rel = "stylesheet";
    link.href = new URL("assets/css/lesson-upgrade.css", ROOT).href;
    link.setAttribute("data-shell-style", "lesson-upgrade");
    d.head.appendChild(link);
  }

  function start() {
    mountLessonStyles();
    mountTheme();
    mountChrome();
    if ("serviceWorker" in navigator && !d.querySelector('script[src$="/sw-register.js"]') && location.protocol !== "file:") {
      var register = d.createElement("script");
      register.src = new URL("assets/js/sw-register.js",ROOT).href;
      d.head.appendChild(register);
    }
    var bootMotion = function () {
      if (navigator.onLine === false && d.querySelector(".exam-body")) return;
      import(new URL("assets/js/motion/site-motion.js", ROOT).href)
        .then(function (m) { m.initSiteMotion({ decorateHero: false }); })
        .catch(function () {});
    };
    if (window.requestIdleCallback) window.requestIdleCallback(bootMotion, { timeout: 900 });
    else setTimeout(bootMotion, 120);
    if (!KIND) { d.documentElement.dataset.shellReady = "true"; return; }
    var hashReady = (KIND === "lecture" || KIND === "subject") && !window.zsbHashScroll
      ? import(new URL("assets/js/hash-scroll.js", ROOT).href).catch(function () {})
      : Promise.resolve();
    hashReady
      .then(function () { return import(new URL("assets/js/shell/" + KIND + ".js", ROOT).href); })
      .then(function (m) { return m.mount(window.ZSBShell); })
      .then(function () { d.documentElement.dataset.shellReady = "true"; })
      .catch(function (error) {
        d.documentElement.classList.add("shell-failed");
        var pending = d.querySelectorAll('[aria-busy="true"]');
        for (var i = 0; i < pending.length; i++) pending[i].setAttribute("aria-busy", "false");
        if (window.console) console.warn("外壳模块加载失败", error);
      });
  }
  if (d.readyState === "loading") d.addEventListener("DOMContentLoaded", start);
  else start();
})();
