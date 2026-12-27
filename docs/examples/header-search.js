// Below 44em a sign opens the search over the header. Its last sign and Escape empty and close it.
for (const sign of document.querySelectorAll(".jsy-shell__find")) {
  const search = document.getElementById(sign.getAttribute("popovertarget"));
  const input = search.querySelector(".jsy-search__input");

  // With room there is no sign, and the field has the focus.
  const lead = () => (sign.checkVisibility() ? sign : input).focus({ preventScroll: true });

  function leave() {
    input.form.reset();
    if (search.matches(":popover-open")) search.hidePopover();
    lead();
  }
  // The window gets narrow or wide while somebody is here.
  const isLost = focusPlace(sign, search);
  new ResizeObserver(() => {
    if (isLost()) lead();
  }).observe(sign.closest(".jsy-shell__header"));

  sign.addEventListener("click", (event) => {
    event.preventDefault();
    search.showPopover({ source: sign });
    input.focus();
  });
  search.querySelector(".jsy-search__clear").addEventListener("click", leave);
  search.addEventListener("keydown", (event) => {
    if (event.key !== "Escape" || event.defaultPrevented || event.isComposing) return;
    if (!input.value && !search.matches(":popover-open")) return;
    event.preventDefault();
    leave();
  });
}
