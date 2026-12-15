// Only command groups opt in. Fields and other controls retain their own arrow keys.
for (const bar of document.querySelectorAll("#sample .jsy-toolbar[data-commands]")) {
  const items = Array.from(bar.querySelectorAll("a[href],button:enabled"));
  function stop(current) {
    for (const item of items) item.tabIndex = item === current ? 0 : -1;
  }
  bar.addEventListener("focusin", (event) => {
    if (items.includes(event.target)) stop(event.target);
  });
  bar.addEventListener("keydown", (event) => {
    const index = items.indexOf(event.target);
    if (index < 0 || event.altKey || event.metaKey || event.ctrlKey || event.shiftKey) return;
    const rtl = bar.matches(":dir(rtl)");
    let next;
    if (event.key === "Home") next = 0;
    else if (event.key === "End") next = items.length - 1;
    else if (event.key === (rtl ? "ArrowLeft" : "ArrowRight")) next = (index + 1) % items.length;
    else if (event.key === (rtl ? "ArrowRight" : "ArrowLeft"))
      next = (index + items.length - 1) % items.length;
    else return;
    event.preventDefault();
    items[next].focus();
  });
  stop(items[0]);
  bar.setAttribute("role", "toolbar");
  bar.setAttribute("aria-label", bar.dataset.commands);
}
