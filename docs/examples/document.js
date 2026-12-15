// The links own navigation. Only mark position and adapt the optional controls.
for (const layout of document.querySelectorAll(".jsy-document__layout")) {
  const panel = layout.querySelector(".jsy-document__index");
  const body = layout.querySelector(".jsy-document__body");
  const contents = panel.querySelector(".jsy-contents");
  const entries = Array.from(contents.querySelectorAll('a[href^="#"]'), (link) => ({
    link,
    target: document.getElementById(link.hash.slice(1)),
  })).filter(({ target }) => target && body.contains(target));
  if (!entries.length) continue;

  const settings = panel.querySelector("[data-reading-settings]");
  if (settings) {
    const size = settings.querySelector("#text-size");
    const length = settings.querySelector("#line-length");
    function apply() {
      if (size.value) body.dataset.jsyScale = size.value;
      else delete body.dataset.jsyScale;
      body.style.setProperty("--jsy-reading-measure", length.value);
    }
    settings.addEventListener("change", apply);
    settings.hidden = false;
    apply();
  }

  let sticky;
  let active;
  function markSection() {
    const line = Math.min(innerHeight / 4, 160);
    const atEnd = scrollY > 0 && scrollY + innerHeight >= document.documentElement.scrollHeight - 1;
    let current = entries[0];
    for (const entry of entries) {
      const top = entry.target.getBoundingClientRect().top;
      if (top <= line || atEnd) current = entry;
      // The final headings may not have enough room below to reach the reading line.
      if (atEnd && entry.link.hash === location.hash && top >= 0 && top < innerHeight) break;
    }
    if (active === current.link) return;
    active?.removeAttribute("aria-current");
    active = current.link;
    active.setAttribute("aria-current", "location");
  }
  function resize() {
    const wide = getComputedStyle(panel).position === "sticky";
    if (contents.hasAttribute("data-responsive") && wide !== sticky) {
      if (wide || !contents.contains(document.activeElement)) contents.open = wide;
      sticky = wide;
    }
    markSection();
  }
  resize();
  const observer = new ResizeObserver(resize);
  observer.observe(layout);
  observer.observe(body);
  window.addEventListener("scroll", markSection, { passive: true });
  window.addEventListener("hashchange", markSection);
  window.addEventListener("resize", resize);
}
