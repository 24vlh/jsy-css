// The header opens, searches and closes without this file. The script adds what a browser cannot
// do alone: the page rests behind the menu, an open section closes by itself, the appearance
// changes and a header that stays makes room for reading.
for (const header of document.querySelectorAll(".jsy-masthead")) {
  const menu = header.querySelector(".jsy-masthead__menu");
  const toggle = header.querySelector(".jsy-masthead__toggle");
  const links = header.querySelector(".jsy-masthead__links");
  const sections = Array.from(links?.querySelectorAll("details") ?? []);
  const isMenu = () => Boolean(menu?.matches(":popover-open"));

  function closeSections(except) {
    for (const section of sections) if (section !== except) section.open = false;
  }
  links?.addEventListener("keydown", (event) => {
    if (event.key !== "Escape" || isMenu()) return;
    const section = sections.find((item) => item.open);
    if (!section) return;
    closeSections();
    section.querySelector("summary").focus();
    event.preventDefault();
  });
  function leave({ target }) {
    if (!isMenu()) closeSections(sections.find((section) => section.contains(target)));
  }
  document.addEventListener("pointerdown", leave);
  document.addEventListener("focusin", leave);

  if (menu?.showPopover) {
    // Everything beside the open menu rests, so Tab and a screen reader stay inside.
    const resting = [];
    function rest() {
      for (let part = menu; part !== document.body; part = part.parentElement) {
        for (const other of part.parentElement.children) {
          if (other === part || other.inert) continue;
          other.inert = true;
          resting.push(other);
        }
      }
    }
    function wake() {
      while (resting.length) resting.pop().inert = false;
    }
    menu.addEventListener("beforetoggle", ({ target, newState }) => {
      if (target !== menu) return;
      const title = menu.querySelector(".jsy-masthead__title").id;
      const names = { role: "dialog", "aria-modal": "true", "aria-labelledby": title };
      for (const [name, value] of Object.entries(names)) {
        if (newState === "open") menu.setAttribute(name, value);
        else menu.removeAttribute(name);
      }
      // The browser returns the focus to the button, so the button wakes up first.
      if (newState === "closed") wake();
    });
    menu.addEventListener("toggle", ({ target, newState }) => {
      if (target === menu && newState === "open") rest();
    });
    // The width of the header decides, also when only the text grows. The focus never gets lost.
    const isLost = focusPlace(header);
    new ResizeObserver(() => {
      const roomy = !toggle.checkVisibility();
      if (roomy && isMenu()) menu.hidePopover();
      if (isLost()) (roomy ? links.querySelector("a, summary") : toggle).focus();
    }).observe(header);
  }
  // A link inside this page closes what covers its target. Other clicks stay with the browser.
  header.addEventListener("click", (event) => {
    if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
    if (!event.target.closest(".jsy-masthead__links a[href]")) return;
    closeSections();
    if (isMenu()) menu.hidePopover();
  });

  const appearance = header.querySelector("[data-appearance]");
  if (appearance) {
    const surface = header.closest("[data-jsy-appearance]");
    const show = () => {
      for (const radio of appearance.querySelectorAll("input"))
        radio.checked = radio.value === surface.dataset.jsyAppearance;
    };
    // A website also stores the answer and applies it before the first picture.
    appearance.addEventListener("change", ({ target }) => {
      surface.dataset.jsyAppearance = target.value;
    });
    header.addEventListener("beforetoggle", show, true);
    show();
    appearance.hidden = false;
  }

  // Scrolling down hides the header, scrolling up brings it back. A trembling finger does neither.
  if (header.dataset.jsyAway) {
    let last = scrollY;
    document.addEventListener(
      "scroll",
      () => {
        const now = Math.max(0, scrollY);
        if (Math.abs(now - last) < 8) return;
        header.dataset.jsyAway = String(now > last && now > header.offsetHeight);
        last = now;
      },
      { passive: true },
    );
  }
}
