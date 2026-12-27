// A longer menu opens and closes without a script. This one looks after it while the window changes:
// a narrow window folds the menu away, and a wide one shows it beside the work without its button.
for (const button of document.querySelectorAll(".jsy-shell__menu")) {
  const menu = document.getElementById(button.getAttribute("popovertarget"));
  const header = button.closest(".jsy-shell__header");
  const isLost = focusPlace(button, menu, ...header.querySelectorAll(".jsy-shell__rail"));
  new ResizeObserver(() => {
    const narrow = button.checkVisibility();
    // Beside the work the menu no longer lies on top of the page.
    if (!narrow && menu.matches(":popover-open")) menu.hidePopover();
    if (!isLost()) return;
    const current = menu.querySelector("[aria-current]") ?? menu.querySelector("a");
    // Somebody may have read further down. The page stays where it is.
    (narrow ? button : current).focus({ preventScroll: true });
  }).observe(header);
}
