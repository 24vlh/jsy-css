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

  const reader = panel.querySelector("[data-reader]");
  const position = reader?.querySelector("[data-position]");
  if (reader) {
    const size = reader.querySelector("#text-size");
    const length = reader.querySelector("#line-length");
    const resume = reader.querySelector("[data-resume]");
    const count = reader.querySelector("[data-count]");
    const toggle = reader.querySelector("[data-focus]");
    const sheet = layout.closest(".jsy-document");
    const template = reader.querySelector("template");
    const sections = entries.map(({ link, target }) => {
      const tools = template.content.firstElementChild.cloneNode(true);
      const title = link.textContent;
      const mark = tools.querySelector("input");
      const save = tools.querySelector("button");
      mark.setAttribute("aria-label", `Read · ${title}`);
      save.setAttribute("aria-label", `Save place · ${title}`);
      const badge = document.createElement("span");
      badge.className = "jsy-document__read";
      badge.textContent = "Read";
      link.append(badge);
      target.closest("section").append(tools);
      mark.addEventListener("change", updateRead);
      save.addEventListener("click", () =>
        bookmark(save.getAttribute("aria-pressed") === "true" ? null : save),
      );
      return { title, link, mark, save, badge };
    });
    function updateRead() {
      let total = 0;
      for (const { mark, badge } of sections) {
        badge.hidden = !mark.checked;
        if (mark.checked) total++;
      }
      count.textContent = `${total} read`;
    }
    function bookmark(selected) {
      for (const { save, link, title } of sections) {
        save.setAttribute("aria-pressed", String(save === selected));
        save.textContent = save === selected ? "✓ Save place" : "Save place";
        if (save === selected) {
          resume.href = link.hash;
          resume.textContent = `Resume · ${title}`;
        }
      }
      resume.hidden = !selected;
      if (!selected) resume.removeAttribute("href");
    }
    function focusMode(on) {
      const current = entries.find(({ link }) => link.hasAttribute("aria-current"));
      const follow =
        current &&
        current.target.getBoundingClientRect().top < innerHeight / 2 &&
        (on || !panel.contains(document.activeElement));
      sheet.classList.toggle("jsy-document--focus", on);
      toggle.setAttribute("aria-pressed", String(on));
      if (on) contents.open = false;
      if (follow && current !== entries[0]) {
        if (on) current.target.focus({ preventScroll: true });
        current.target.scrollIntoView();
      } else if (document.activeElement === toggle) {
        toggle.scrollIntoView({ block: "nearest" });
      }
    }
    toggle.addEventListener("click", () => {
      focusMode(toggle.getAttribute("aria-pressed") !== "true");
    });
    document.addEventListener("keydown", (event) => {
      if (
        event.key !== "Escape" ||
        event.defaultPrevented ||
        document.querySelector("dialog[open]")
      )
        return;
      if (toggle.getAttribute("aria-pressed") === "true") focusMode(false);
    });
    function apply() {
      if (size.value) body.dataset.jsyScale = size.value;
      else delete body.dataset.jsyScale;
      body.style.setProperty("--jsy-reading-measure", length.value);
    }
    reader.addEventListener("change", apply);
    reader.addEventListener("reset", () => {
      for (const { mark } of sections) mark.checked = false;
      updateRead();
      bookmark(null);
      focusMode(false);
      requestAnimationFrame(apply);
    });
    reader.hidden = false;
    updateRead();
    apply();
  }

  let sticky;
  let active;
  function markSection() {
    const inset =
      Number.parseFloat(getComputedStyle(document.documentElement).scrollPaddingTop) || 0;
    const line = inset + Math.min((innerHeight - inset) / 4, 160);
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
    if (position)
      position.textContent = `Section ${entries.indexOf(current) + 1} of ${entries.length}`;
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
  // The new size opens or closes the contents, which changes the size of the page. In the same drawing the browser
  // would report that as a loop, so it happens in the next one.
  const observer = new ResizeObserver(() => requestAnimationFrame(resize));
  observer.observe(layout);
  observer.observe(body);
  window.addEventListener("scroll", markSection, { passive: true });
  window.addEventListener("hashchange", markSection);
  window.addEventListener("resize", resize);
}
