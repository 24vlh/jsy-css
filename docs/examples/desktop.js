// All changes last only as long as this document. The sample never starts a process.
(() => {
  const nav = document.querySelector(".jsy-navigation");
  const links = Array.from(nav.querySelectorAll("a"));
  const views = links.map((link) => document.getElementById(link.hash.slice(1)));
  const skip = document.querySelector('a[href="#desktop-content"]');
  function route(focus) {
    const target = location.hash ? document.getElementById(location.hash.slice(1)) : null;
    const index = Math.max(
      0,
      views.findIndex((view) => view.contains(target)),
    );
    for (const [n, link] of links.entries()) {
      views[n].hidden = n !== index;
      if (n === index) link.setAttribute("aria-current", "location");
      else link.removeAttribute("aria-current");
    }
    skip.hash = links[index].hash;
    if (focus && !target?.matches("article"))
      (target?.matches("#copy-title") ? target : views[index]).focus();
  }
  window.addEventListener("hashchange", () => {
    // The views stay on this page, so the menu of a narrow window closes when one is chosen.
    if (nav.parentElement.matches(":popover-open")) nav.parentElement.hidePopover();
    route(true);
  });
  route(false);

  const items = Array.from(document.querySelectorAll("#environment-list .jsy-collection__item"));
  const count = document.getElementById("running");
  const plan = document.querySelector("#memory .jsy-plan");
  const memoryAction = document.querySelector('#env-build [href="#memory"]');
  plan.addEventListener("result", ({ detail }) => {
    memoryAction.textContent = detail.observed === null ? "Inspect memory change" : "Change memory";
  });
  function summary() {
    const active = items.filter((item) => item.querySelector(".jsy-status--positive")).length;
    count.textContent = `${active} of ${items.length} running`;
  }
  for (const item of items) {
    const record = document.getElementById(item.hash.slice(1));
    const action = record.querySelector("[data-power]");
    const name = record.querySelector("h3").textContent;
    action.addEventListener("click", () => {
      const running = !item.querySelector(".jsy-status--positive");
      for (const row of [item, record]) {
        const status = row.querySelector(".jsy-status");
        status.classList.toggle("jsy-status--positive", running);
        status.textContent = running ? "Running" : "Stopped";
      }
      action.textContent = running ? "Stop sample" : "Start sample";
      if (record.id === "env-build") {
        plan.dataset.blocked = running
          ? "Stop Build runner in Environments before changing its limit."
          : "";
        plan.dispatchEvent(new Event("prerequisites"));
      }
      const source = running ? "Started" : "Stopped";
      record.dispatchEvent(new CustomEvent("power", { bubbles: true, detail: { source, name } }));
      summary();
    });
    action.hidden = false;
  }
  summary();
  count.hidden = false;
  document.querySelector("#environments .jsy-toolbar").hidden = false;
})();
