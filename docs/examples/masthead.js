// The site links stay visible without scripting. The compact toggle only hides
// them once the disclosure can respond to keyboard and pointer input.
for (const header of document.querySelectorAll(".jsy-masthead")) {
  const toggle = header.querySelector(".jsy-masthead__toggle");
  const links = header.querySelector(".jsy-masthead__links");
  if (!toggle || !links) continue;
  const more = links.querySelector("details");
  const summary = more?.querySelector("summary");
  const expanded = () => toggle.getAttribute("aria-expanded") === "true";

  function closeMenu() {
    if (expanded() && links.contains(document.activeElement)) toggle.focus({ preventScroll: true });
    if (more) more.open = false;
    toggle.setAttribute("aria-expanded", "false");
  }
  toggle.addEventListener("click", () => {
    if (expanded()) closeMenu();
    else toggle.setAttribute("aria-expanded", "true");
  });
  header.addEventListener("keydown", (event) => {
    if (event.key !== "Escape") return;
    if (more?.open) {
      more.open = false;
      summary.focus();
    } else if (expanded()) {
      closeMenu();
      toggle.focus();
    } else return;
    event.preventDefault();
  });
  // Let the browser handle the destination, modifier keys and fragment focus.
  links.addEventListener("click", (event) => {
    if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
    if (event.target.closest("a[href]")) closeMenu();
  });
  document.addEventListener("click", (event) => {
    if (!header.contains(event.target)) closeMenu();
    else if (more && !more.contains(event.target)) more.open = false;
  });
  document.addEventListener("focusin", (event) => {
    if (!expanded() && more?.open && !more.contains(event.target)) more.open = false;
  });

  // Use the CSS container decision even when text size changes independently
  // of the viewport. Keep a focused link available across the switch.
  toggle.hidden = false;
  const observer = new ResizeObserver(() => {
    if (getComputedStyle(links).display === "flex") {
      toggle.setAttribute("aria-expanded", "false");
      if (document.activeElement === toggle) links.querySelector("a, summary")?.focus();
    } else if (links.contains(document.activeElement)) toggle.setAttribute("aria-expanded", "true");
  });
  observer.observe(header);
}
