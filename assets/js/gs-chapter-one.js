(() => {
  const page = document.querySelector(".gs1-page");
  if (!page) return;

  const content = page.querySelector(".study-content");
  const progress = page.querySelector("#readingProgressBar");
  const index = page.querySelector(".study-index");
  const sections = [...content.querySelectorAll(":scope > [data-point]")];
  const indexLinks = [...index.querySelectorAll("[data-index-point]")];
  const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)");
  let currentPoint;
  let readingFrame;

  function updateReading() {
    readingFrame = null;
    const distance = document.documentElement.scrollHeight - innerHeight;
    const fraction = distance > 0 ? Math.max(0, Math.min(1, scrollY / distance)) : 0;
    progress.style.width = (fraction * 100) + "%";

    if (index.classList.contains("lx-hidden")) return;
    const readingLine = index.getBoundingClientRect().top + 130;
    const active = sections.findLast(section => section.getBoundingClientRect().top <= readingLine) || sections[0];
    if (currentPoint === active.dataset.point) return;
    currentPoint = active.dataset.point;
    for (const link of indexLinks) {
      const selected = link.dataset.indexPoint === currentPoint;
      link.classList.toggle("is-active", selected);
      if (selected) link.setAttribute("aria-current", "location");
      else link.removeAttribute("aria-current");
    }

    const rail = index.querySelector(".index-list");
    const link = indexLinks.find(item => item.dataset.indexPoint === currentPoint);
    if (link && rail.scrollWidth > rail.clientWidth) {
      const offset = link.getBoundingClientRect().left - rail.getBoundingClientRect().left;
      rail.scrollTo({
        left: rail.scrollLeft + offset - (rail.clientWidth - link.clientWidth) / 2,
        behavior: reducedMotion.matches ? "instant" : "smooth"
      });
    }
  }

  function scheduleReading() {
    if (readingFrame == null) readingFrame = requestAnimationFrame(updateReading);
  }

  addEventListener("scroll", scheduleReading, { passive: true });
  addEventListener("resize", scheduleReading);
  addEventListener("load", scheduleReading, { once: true });
  if ("ResizeObserver" in window) new ResizeObserver(scheduleReading).observe(content);
  scheduleReading();

  for (const section of content.querySelectorAll(':scope > .topic-section[id^="point-"]')) {
    const number = section.id.slice("point-".length);
    const nav = document.createElement("nav");
    nav.className = "gs1-point-jumps";
    nav.setAttribute("aria-label", "本考点内容");
    nav.setAttribute("data-pagefind-ignore", "");

    const links = [
      ["讲义原文", section.querySelector(".wy-entry[id]")?.id],
      ["必背结论", "memory-" + number],
      ["解题套路", "method-" + number],
      ["易错点", "mistakes-" + number],
      ["专项练习", number === "1" ? "gs1-1-2" : "practice-" + number]
    ];
    for (const [label, id] of links) {
      const target = id && document.getElementById(id);
      if (!target || !section.contains(target)) continue;
      const link = document.createElement("a");
      link.href = "#" + id;
      link.textContent = label;
      nav.append(link);
    }
    section.querySelector(":scope > .topic-header").append(nav);
  }

  const mapSection = page.querySelector("#mindmap");
  const preview = mapSection.querySelector("#mindmapImg");
  const openMap = mapSection.querySelector("#mindmapZoom");
  const dialog = page.querySelector("#mapDialog");
  const closeMap = dialog.querySelector("#closeDialog");
  const imageSlot = dialog.querySelector("#mapZoomSlot");

  function loadPreview() {
    if (!preview.hasAttribute("src")) preview.src = preview.dataset.src;
  }

  preview.addEventListener("load", () => { preview.hidden = false; });
  if ("IntersectionObserver" in window) {
    const observer = new IntersectionObserver(entries => {
      if (!entries.some(entry => entry.isIntersecting)) return;
      loadPreview();
      observer.disconnect();
    }, { rootMargin: "250px 0px" });
    observer.observe(openMap);
  } else {
    loadPreview();
  }

  openMap.setAttribute("aria-haspopup", "dialog");
  openMap.addEventListener("click", () => {
    loadPreview();
    const image = preview.cloneNode();
    image.removeAttribute("id");
    image.hidden = false;
    image.addEventListener("error", () => {
      const message = document.createElement("p");
      message.textContent = "导图暂时无法加载。";
      image.replaceWith(message);
    }, { once: true });
    imageSlot.replaceChildren(image);
    if (typeof dialog.showModal === "function") dialog.showModal();
    else dialog.setAttribute("open", "");
    closeMap.focus();
  });

  function clearMap() {
    imageSlot.replaceChildren();
    openMap.focus({ preventScroll: true });
  }

  function dismissMap() {
    if (typeof dialog.close === "function") {
      dialog.close();
    } else {
      dialog.removeAttribute("open");
      clearMap();
    }
  }

  closeMap.addEventListener("click", dismissMap);
  dialog.addEventListener("click", event => { if (event.target === dialog) dismissMap(); });
  dialog.addEventListener("close", clearMap);
  dialog.addEventListener("keydown", event => {
    if (event.key === "Escape" && typeof dialog.showModal !== "function") dismissMap();
  });

  content.querySelectorAll(".pvideo-open[data-src]").forEach(link => {
    link.addEventListener("click", event => {
      if (event.button !== 0 || event.ctrlKey || event.metaKey || event.altKey || event.shiftKey) return;
      event.preventDefault();
      const video = document.createElement("video");
      video.className = "pvideo-player";
      video.controls = true;
      video.playsInline = true;
      video.preload = "none";
      if (link.dataset.poster) video.poster = link.dataset.poster;
      video.src = link.dataset.src;
      const spanText = Array.from(link.querySelectorAll("span"), span => span.textContent.trim());
      const label = link.getAttribute("aria-label") || spanText.join(" ").trim() || link.textContent.trim();
      video.setAttribute("aria-label", label);
      link.replaceWith(video);
      window.zsbLecturePlayer?.enhance(video);
      video.focus({ preventScroll: true });
      video.play()?.catch(() => {});
    }, { capture: true }); // 先创建播放器，再由共享脚本挂载字幕。
  });
})();
