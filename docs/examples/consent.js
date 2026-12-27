// The answer lives in this page only. A website stores it with its version and the date, reads it
// before anything else and asks again when a purpose is added.
(() => {
  for (const root of document.querySelectorAll("[data-consent]")) {
    const notice = root.querySelector(".jsy-consent");
    const form = notice.querySelector("form");
    const details = notice.querySelector("details");
    const heading = notice.querySelector(".jsy-consent__title");
    const reopen = root.querySelector("[data-reopen]");
    const status = root.querySelector("output");
    const switches = Array.from(form.querySelectorAll('[name="purpose"]'));
    const gates = Array.from(root.querySelectorAll(".jsy-gate"));
    let allowed = new Set();

    function apply(purposes) {
      allowed = purposes;
      for (const input of switches) input.checked = allowed.has(input.value);
      for (const gate of gates) {
        const open = allowed.has(gate.dataset.purpose);
        if (open === (gate.dataset.jsyState === "open")) continue;
        gate.dataset.jsyState = open ? "open" : "waiting";
        // The content exists only while its purpose is allowed. Refusing later takes it away again.
        if (open) gate.append(gate.querySelector("template").content.cloneNode(true));
        else gate.querySelector("template").nextElementSibling.remove();
      }
      const names = switches
        .filter((input) => input.checked)
        .map((input) => input.closest("label").querySelector("strong").textContent.toLowerCase());
      status.textContent = names.length ? `Allowed: ${names.join(" and ")}` : "Only what is needed";
      reopen.hidden = false;
    }
    function close() {
      const inside = notice.contains(document.activeElement);
      notice.hidden = true;
      // The way back takes the focus, so the keyboard goes on from a place that exists.
      if (inside) reopen.focus({ preventScroll: true });
    }
    form.addEventListener("submit", (event) => {
      event.preventDefault();
      const answer = event.submitter?.value;
      const all = switches.map((input) => input.value);
      const chosen = switches.filter((input) => input.checked).map((input) => input.value);
      apply(new Set(answer === "all" ? all : answer === "chosen" ? chosen : []));
      close();
    });
    reopen.addEventListener("click", () => {
      notice.hidden = false;
      details.open = true;
      heading.focus({ preventScroll: true });
    });
    for (const gate of gates) {
      const allow = gate.querySelector("[data-allow]");
      allow.addEventListener("click", () => {
        apply(new Set([...allowed, gate.dataset.purpose]));
        gate.querySelector("iframe")?.focus();
      });
      allow.hidden = false;
    }
  }
})();
