document.querySelectorAll("[data-feed]").forEach((form) => {
  const root = form.closest("section");
  const find = (selector) => root.querySelector(selector);
  const { machine, query, source, seconds } = form.elements;
  const stream = find("[data-stream]");
  const pause = find("[data-hold]");
  const box = find(".jsy-log");
  const copy = find("[data-copy-lines]");
  const manual = find("textarea");
  const notice = find("[data-copied]");
  const limit = 60;
  const initial = [...box.children].map((row, i) => ({
    sequence: i + 1,
    source: row.querySelector("strong").textContent,
    text: row.querySelector("span").textContent.slice(machine.value.length + 1),
  }));
  let timer;
  let latest;
  let held;
  let visible;
  let copyId = 0;
  let settling;

  function time(sequence) {
    const value = (10 * 3600 + 30 * 60 + (sequence - 3) * 5) % 86400;
    return [Math.floor(value / 3600), Math.floor(value / 60) % 60, value % 60]
      .map((part) => String(part).padStart(2, "0"))
      .join(":");
  }

  function scroll() {
    if (!held) box.scrollTo({ top: box.scrollHeight, behavior: "instant" });
  }

  // A keyboard scroll can deliver another position after Resume. Keep following
  // through that animation, but yield immediately to a new gesture or selection.
  function release() {
    cancelAnimationFrame(settling);
    settling = undefined;
  }

  function settle() {
    release();
    scroll();
    // A movement that a key or a wheel began goes on for a moment, and between its steps nothing happens.
    let quiet = 10;
    settling = requestAnimationFrame(function wait() {
      quiet -= 1;
      if (quiet) settling = requestAnimationFrame(wait);
      else release();
    });
  }

  function render() {
    const lines = held ?? latest;
    const end = lines.at(-1).sequence;
    const term = query.value.trim().toLowerCase();
    visible = lines.filter(
      (line) =>
        (!source.value || source.value === line.source) &&
        (!Number(seconds.value) || (end - line.sequence) * 5 < Number(seconds.value)) &&
        line.fields.join(" ").toLowerCase().includes(term),
    );
    box.replaceChildren(
      ...visible.map(({ sequence, fields }) => {
        const row = document.createElement("div");
        row.className = "jsy-log__entry";
        row.dataset.sequence = sequence;
        row.append(
          ...["time", "strong", "span"].map((tag, index) => {
            const node = document.createElement(tag);
            node.textContent = fields[index];
            return node;
          }),
        );
        return row;
      }),
    );
    box.hidden = !visible.length;
    find("[data-log-empty]").hidden = Boolean(visible.length);
    copy.disabled = !visible.length;
    find("[data-log-count]").textContent =
      `${visible.length} of ${lines.length} shown · ${end - lines.length} older messages discarded`;
    scroll();
  }

  function waiting() {
    find("[data-hold-state]").hidden = !held;
    pause.textContent = held ? "Resume view" : "Pause view";
    if (held)
      find("[data-waiting]").textContent =
        `${latest.at(-1).sequence - held.at(-1).sequence} new since pause`;
  }

  function hold() {
    release();
    held = latest;
    waiting();
  }

  function selecting() {
    const selection = document.getSelection();
    return (
      selection?.rangeCount && !selection.isCollapsed && selection.getRangeAt(0).intersectsNode(box)
    );
  }

  function receive(batch) {
    if (latest.length && !held && selecting()) hold();
    const lines = new Map(latest.map((line) => [line.sequence, line]));
    for (const { sequence, source, text } of batch) {
      lines.set(sequence, {
        sequence,
        source,
        fields: [time(sequence), source, `${machine.value} ${text}`],
      });
    }
    latest = [...lines.values()].sort((a, b) => a.sequence - b.sequence).slice(-limit);
    if (held) waiting();
    else render();
  }

  function batch() {
    const last = latest.at(-1).sequence;
    const incoming = ["Monitor", "Archive", "Monitor"].map((source, i) => {
      const sequence = last + i + 1;
      const text = source === "Archive" ? "inventory checked" : "sample received";
      return { sequence, source, text: `${text} · message ${sequence}` };
    });
    // The sample transport deliberately overlaps two messages and delivers them out of order.
    receive([incoming[1], incoming[0], ...incoming]);
  }

  function connect(on) {
    clearInterval(timer);
    timer = on ? setInterval(batch, 3000) : undefined;
    stream.textContent = on ? "Disconnect" : "Start feed";
    const status = find("[data-connection]");
    status.textContent = on ? "Connected" : "Feed off";
    status.classList.toggle("jsy-status--positive", on);
  }

  function clearCopy() {
    copyId++;
    manual.parentElement.hidden = notice.hidden = true;
    manual.value = notice.textContent = "";
  }

  function clearFilters() {
    query.value = source.value = "";
    seconds.value = "0";
    clearCopy();
  }

  function reset() {
    release();
    clearFilters();
    held = null;
    latest = [];
    waiting();
    receive(initial);
  }

  copy.addEventListener("click", async () => {
    clearCopy();
    const id = copyId;
    const text = visible.map((line) => line.fields.join(" ")).join("\n");
    const count = visible.length;
    try {
      await navigator.clipboard.writeText(text);
      if (id !== copyId) return;
      notice.hidden = false;
      notice.textContent = `Copied ${count} matching ${count === 1 ? "message" : "messages"}.`;
    } catch {
      if (id !== copyId) return;
      manual.value = text;
      manual.parentElement.hidden = false;
      if (find(".jsy-actions").contains(document.activeElement)) manual.select();
    }
  });
  form.addEventListener("submit", (event) => event.preventDefault());
  form.addEventListener("reset", () => {
    connect(false);
    requestAnimationFrame(reset);
  });
  machine.addEventListener("change", reset);
  for (const field of [query, source, seconds])
    field.addEventListener("input", () => {
      clearCopy();
      render();
    });
  find("[data-clear-log]").addEventListener("click", () => {
    clearFilters();
    render();
    query.focus();
  });
  pause.addEventListener("click", () => {
    if (!held) return hold();
    if (selecting()) document.getSelection().removeAllRanges();
    held = null;
    waiting();
    render();
    settle();
  });
  stream.addEventListener("click", () => connect(!timer));
  find("[data-batch]").addEventListener("click", batch);
  // In a narrow panel the other actions stand in a menu. One press uses it and closes it.
  find("[popover]").addEventListener("click", ({ currentTarget }) => currentTarget.hidePopover());
  for (const event of ["pointerdown", "wheel", "keydown"])
    box.addEventListener(event, release, { passive: true });
  box.addEventListener("scroll", () => {
    if (held) return;
    const gap = box.scrollHeight - box.clientHeight - box.scrollTop;
    if (settling !== undefined) {
      if (gap > 1) settle();
    } else if (gap > 8) hold();
  });
  document.addEventListener("selectionchange", () => {
    if (!held && selecting()) hold();
  });
  window.addEventListener("hashchange", scroll);
  window.addEventListener("pagehide", () => connect(false));
  // Local session events belong to the first machine only.
  function append(source, text) {
    if (!machine.selectedIndex) receive([{ sequence: latest.at(-1).sequence + 1, source, text }]);
  }
  document.addEventListener("power", ({ detail }) =>
    append("Monitor", `${detail.source} ${detail.name}`),
  );
  document
    .querySelector(".jsy-plan")
    ?.addEventListener("result", ({ detail }) =>
      append(
        "Review",
        `Review ${detail.id} · ${detail.observed === null ? "awaiting inspection" : `read back ${detail.observed}`}`,
      ),
    );
  document.addEventListener("filed", ({ detail }) => append("Archive", detail.title));
  form.hidden = false;
  connect(false);
  reset();
});
