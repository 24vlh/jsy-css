// Navigation stays in ordinary links. Only the guide owns this per-tab state.
(() => {
  const sidebar = document.querySelector(".sidebar");
  const browse = document.querySelector(".guide-browse");
  const active = sidebar.querySelector("[aria-current]");
  const sections = [...sidebar.querySelectorAll("details")];
  const mobile = matchMedia("(max-width: 56rem)");
  const variants = document.querySelector(".guide-variants");
  const standalone = document.querySelector(".guide-standalone");
  const key = "jsy-guide-navigation";
  let scroll = 0;

  function snapshot() {
    return {
      expanded: sections.filter((group) => group.open).map((group) => group.dataset.section),
      scroll: sidebar.hidden ? scroll : sidebar.scrollTop,
    };
  }
  function restore(saved) {
    if (saved) {
      for (const group of sections) group.open = saved.expanded.includes(group.dataset.section);
      scroll = saved.scroll;
      sidebar.scrollTop = scroll;
    }
  }
  function reveal() {
    const row = active.getBoundingClientRect();
    const box = sidebar.getBoundingClientRect();
    if (row.top < box.top || row.bottom > box.bottom) {
      sidebar.scrollTop += row.top - box.top - (box.height - row.height) / 2;
    }
  }

  function showMenu(open) {
    if (!sidebar.hidden) scroll = sidebar.scrollTop;
    sidebar.hidden = mobile.matches && !open;
    browse.setAttribute("aria-expanded", String(mobile.matches && open));
    if (!sidebar.hidden) sidebar.scrollTop = scroll;
  }
  browse.addEventListener("click", () => {
    showMenu(sidebar.hidden);
    if (!sidebar.hidden) {
      active.closest("details").open = true;
      reveal();
      active.focus({ preventScroll: true });
    }
  });
  mobile.addEventListener("change", () => {
    const inside = sidebar.contains(document.activeElement);
    showMenu(false);
    if (inside && mobile.matches) browse.focus();
    if (!mobile.matches) reveal();
  });
  function dismiss({ target }) {
    if (mobile.matches && !sidebar.contains(target) && !browse.contains(target)) showMenu(false);
    if (variants?.open && !variants.contains(target)) variants.open = false;
  }
  document.addEventListener("pointerdown", dismiss);
  document.addEventListener("focusin", dismiss);
  document.addEventListener("keydown", (event) => {
    if (event.key !== "Escape" || event.defaultPrevented || document.querySelector(":modal"))
      return;
    if (mobile.matches && !sidebar.hidden) {
      showMenu(false);
      browse.focus();
    } else if (variants?.open) {
      variants.open = false;
      variants.querySelector("summary").focus();
    } else return;
    event.preventDefault();
  });

  // Save only the open sections and scroll position. Never store example input.
  document.addEventListener("click", (event) => {
    const link = event.target.closest("a[href]");
    if (
      !link ||
      link.hasAttribute("download") ||
      event.defaultPrevented ||
      event.button ||
      event.altKey ||
      event.ctrlKey ||
      event.shiftKey ||
      event.metaKey ||
      link.origin !== location.origin ||
      !link.pathname.endsWith(".html")
    )
      return;
    const saved = snapshot();
    history.replaceState({ ...history.state, guide: saved }, "");
    if (link.pathname === location.pathname && link.hash) {
      if (mobile.matches) showMenu(false);
      if (variants) variants.open = false;
      return;
    }
    // Keyboard and assistive activation have no click count. Only those
    // readers need the next Tab to continue from the new topic heading.
    // Enter on a link counts as one click in Firefox. No kind of pointer stands behind it.
    const byKeyboard = ({ detail, pointerType }) => detail === 0 || pointerType === "";
    const fromGuide = link.closest(
      ".sidebar, .guide-location, .guide-directory, .guide-search, .masthead",
    );
    try {
      sessionStorage.setItem(
        key,
        JSON.stringify({
          ...saved,
          to: link.pathname,
          activation: fromGuide ? (byKeyboard(event) ? "keyboard" : "pointer") : null,
        }),
      );
    } catch {
      // Storage can be disabled or unavailable for a local file.
    }
  });
  let incoming;
  try {
    const saved = JSON.parse(sessionStorage.getItem(key));
    sessionStorage.removeItem(key);
    if (saved?.to === location.pathname && Array.isArray(saved.expanded)) incoming = saved;
  } catch {
    // The static catalogue still opens the current section.
  }
  const returning = history.state?.guide;
  const saved = returning ?? incoming;
  restore(saved);
  if (!returning) active.closest("details").open = true;
  showMenu(false);
  if (!returning && !sidebar.hidden) reveal();
  // The fallback font can wrap a different number of rows or limit scrollTop.
  // Reapply the requested offset once, provided the reader has not moved on.
  const initial = sidebar.scrollTop;
  document.fonts.ready.then(() => {
    if (sidebar.hidden || sidebar.scrollTop !== initial) return;
    if (saved) sidebar.scrollTop = saved.scroll;
    if (!returning) reveal();
    remember();
  });
  // Keep history entries independent. Back and Forward should restore even
  // a section the reader deliberately collapsed or scrolled out of view.
  function remember() {
    history.replaceState({ ...history.state, guide: snapshot() }, "");
  }
  remember();
  sidebar.addEventListener("toggle", remember, true);
  sidebar.addEventListener("scrollend", remember);
  if (incoming?.activation === "keyboard" && !returning && !location.hash) {
    document.getElementById("guide-topic-title").focus({ preventScroll: true });
  }
  if (incoming?.activation === "pointer" && !returning && location.hash) {
    // Let the browser scroll to All pages or its section without focusing
    // a static heading during cross-document fragment navigation.
    const heading = document.getElementById(location.hash.slice(1));
    if (heading?.matches(".guide-directory :is(h2,h3)[tabindex='-1']")) {
      heading.removeAttribute("tabindex");
      window.addEventListener(
        "keydown",
        () => {
          heading.tabIndex = -1;
        },
        { once: true },
      );
    }
  }
  window.addEventListener("pageshow", ({ persisted }) => {
    if (persisted) {
      showMenu(false);
      restore(history.state?.guide);
    }
  });

  if (standalone) {
    function followSection() {
      const target = location.hash && document.getElementById(location.hash.slice(1));
      standalone.hash = target && preview.contains(target) ? location.hash : "";
    }
    followSection();
    window.addEventListener("hashchange", followSection);
    standalone.addEventListener("click", followSection);
    document.getElementById("options").addEventListener("previewchange", followSection);
  }
})();
