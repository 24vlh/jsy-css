// The examples on a page share one simulated connection. Returning to the same
// machine starts a new session so an earlier review can never become current again.
(() => {
  const regions = [...document.querySelectorAll("[data-simulation], [data-explorer]")];
  const machine = document.getElementById("schedule") ? "Gateway" : "Workstation";
  const workspace = machine === "Gateway" ? "Reporting" : "Development";
  const target = `${machine} 01 · ${workspace}`;
  let epoch = 0;

  function connect(reason, origin) {
    const current =
      {
        machine: `${machine} 02 · ${workspace}`,
        workspace: `${machine} 01 · Training`,
        unknown: "Identity unavailable",
      }[reason] ?? target;
    const writable = reason !== "access";
    const allowed = current === target && writable;
    const description = `${current} · ${!writable ? "read only" : allowed ? "write access" : "target unverified"}`;
    epoch++;
    for (const root of regions) {
      const context = root.querySelector("[data-context]");
      context.dataset.epoch = epoch;
      context.dataset.allowed = allowed;
      context.dataset.targetName = target;
      for (const name of root.querySelectorAll("[data-target-label]")) name.textContent = target;
      root.querySelector("[data-observed]").textContent = description;
      const status = context.querySelector("[data-identity]");
      status.textContent = allowed ? "Target verified" : `Blocked · ${description}`;
      status.classList.toggle("jsy-status--positive", allowed);
      status.classList.toggle("jsy-status--warning", !allowed);
      root.querySelector("[data-switches]").hidden = !allowed;
      for (const button of root.querySelectorAll("[data-restore-target]")) button.hidden = allowed;
      context.hidden = false;
      context.dispatchEvent(
        new CustomEvent("contextchange", { detail: { local: origin === root } }),
      );
    }
  }

  for (const root of regions) {
    root.addEventListener("click", (event) => {
      const change = event.target.closest("[data-switch]");
      if (change) connect(change.dataset.switch, root);
      if (event.target.closest("[data-restore-target]")) connect(undefined, root);
    });
    root.querySelector("form").addEventListener("reset", () => connect());
  }
  document.getElementById("gateway")?.addEventListener("gatewayaccess", (event) => {
    connect(event.detail);
  });
  connect();
})();
