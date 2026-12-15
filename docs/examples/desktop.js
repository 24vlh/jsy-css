// All changes last only as long as this document. The sample never starts a process.
(() => {
  const nav = document.querySelector(".jsy-navigation");
  const links = Array.from(nav.querySelectorAll("a"));
  const views = links.map((link) => document.getElementById(link.hash.slice(1)));
  const skip = document.querySelector('a[href="#desktop-content"]');
  function route(focus) {
    const index = Math.max(
      0,
      links.findIndex((link) => link.hash === location.hash),
    );
    for (const [n, link] of links.entries()) {
      views[n].hidden = n !== index;
      if (n === index) link.setAttribute("aria-current", "location");
      else link.removeAttribute("aria-current");
    }
    skip.hash = links[index].hash;
    if (focus) views[index].focus();
  }
  window.addEventListener("hashchange", () => route(true));
  route(false);

  const items = Array.from(document.querySelectorAll(".jsy-workspace__item"));
  const count = document.getElementById("running");
  const events = document.getElementById("events");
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
      const entry = document.createElement("li");
      entry.textContent = `${running ? "Started" : "Stopped"} ${name}.`;
      events.prepend(entry);
      events.hidden = false;
      document.getElementById("activity-empty").hidden = true;
      document.getElementById("event").textContent = entry.textContent;
      summary();
    });
    action.hidden = false;
  }
  summary();
  count.hidden = false;
  document.querySelector("#environments .jsy-toolbar").hidden = false;
})();
