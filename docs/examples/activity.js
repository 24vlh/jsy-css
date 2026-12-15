// The page keeps one timeline entry per attempt, even if inspection comes later.
(() => {
  const events = document.getElementById("events");
  const latest = document.getElementById("event");
  const plan = document.querySelector(".jsy-plan");
  const memory = document.getElementById("memory");

  function record(source, text, previous) {
    const entry = previous ?? document.createElement("li");
    if (!previous) {
      const now = new Date();
      const time = document.createElement("time");
      time.dateTime = now.toISOString();
      time.textContent = now.toLocaleTimeString();
      entry.dataset.source = source;
      entry.append(time);
      events.prepend(entry);
    }
    const message = document.createElement("strong");
    message.textContent = text;
    entry.replaceChildren(entry.firstElementChild, " ", message);
    if (latest) latest.textContent = text;
    return entry;
  }

  function link(hash, text) {
    const anchor = document.createElement("a");
    anchor.className = "jsy-link jsy-link--action";
    anchor.href = hash;
    anchor.textContent = text;
    return anchor;
  }

  document.addEventListener("power", ({ detail }) => {
    record(detail.source, `${detail.source} ${detail.name}.`);
  });

  plan.addEventListener("result", ({ detail }) => {
    const { id, before, after, observed, connection } = detail;
    const target = plan.querySelector("#plan-heading").textContent;
    const outcome =
      observed === null
        ? "Pending inspection"
        : observed === after
          ? "Change verified"
          : "Write failed";
    const previous = events.querySelector(`[data-review-id="${id}"]`);
    const entry = record(
      memory ? "Memory" : "Schedule",
      `${outcome} · ${target} · ${before} → ${after}`,
      previous,
    );
    entry.dataset.reviewId = id;
    const line = document.createElement("div");
    line.textContent = `Review ${id} · `;
    if (observed === null)
      line.append(link(memory ? "#memory" : "#schedule", "Inspect this attempt"));
    else line.append(`Read back ${observed}`);
    entry.append(line);
    const machine = document.createElement("small");
    machine.textContent = connection;
    entry.append(machine);
  });

  function transfer({ detail }) {
    const previous = events.querySelector(`[data-transfer-id="${detail.id}"]`);
    const entry = record("Copy", detail.title, previous);
    entry.dataset.transferId = detail.id;
    const reference = document.createElement("small");
    reference.textContent = detail.reference;
    entry.append(reference);
    for (const item of detail.items) {
      const line = document.createElement("div");
      line.append(link(`#${item.id}`, item.source), item.outcome);
      entry.append(line);
    }
    if (detail.pending) entry.append(link("#copy-title", "View transfer"));
  }
  document.addEventListener("transferprogress", transfer);
  document.addEventListener("filed", transfer);
})();
