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
  const plan = document.querySelector("#memory .jsy-plan");
  function recordActivity(source, text) {
    const entry = document.createElement("li");
    const time = document.createElement("time");
    const now = new Date();
    time.dateTime = now.toISOString();
    time.textContent = now.toLocaleTimeString();
    entry.dataset.source = source;
    const message = document.createElement("strong");
    message.textContent = text;
    entry.append(time, " ", message);
    events.prepend(entry);
    events.hidden = false;
    document.getElementById("activity-empty").hidden = true;
    document.getElementById("event").textContent = text;
  }
  document.querySelector("#snapshots").addEventListener("filed", ({ detail }) => {
    recordActivity("Copy", `Copied to ${detail.destination} · ${detail.names.join(", ")}.`);
  });
  plan.addEventListener("result", ({ detail }) => {
    const action = detail.verified ? "Memory limit verified" : "Memory change failed";
    recordActivity("Memory", `${action} · Build runner · ${detail.observed}.`);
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
      recordActivity(source, `${source} ${name}.`);
      summary();
    });
    action.hidden = false;
  }
  summary();
  count.hidden = false;
  document.querySelector("#environments .jsy-toolbar").hidden = false;
})();
