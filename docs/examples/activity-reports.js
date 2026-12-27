(() => {
  const root = document.getElementById("search-events").closest(".jsy");
  const get = (id) => root.querySelector(`#${id}`);
  const query = get("search-events");
  const list = get("event-list");
  const pause = get("pause-feed");
  const preview = get("excerpt");
  const code = preview.querySelector("code");
  const copy = get("copy-events");
  const status = get("copy-result");
  const checked = new Map();
  const messages = [
    "Weekly delivery requested",
    "Water levels verified",
    "Tide watch busy",
    "Wind forecast reply missing",
    "Tide watch available",
    "Weekly delivery verified",
  ];
  let serial = 0;
  function event() {
    const number = serial++;
    const time = new Date(Date.UTC(2026, 0, 1, 9, 10, Math.floor(number / 2)))
      .toISOString()
      .slice(11, 19);
    return {
      id: `E${101 + number}`,
      time,
      message: messages[number % messages.length],
      account: "sample-account-marker",
      location: "sample-path-marker",
    };
  }
  let feed = [event(), event(), event(), event()];
  let shown = feed;
  let revision = 1;
  let paused = false;
  let excerpt;
  let pending = false;
  const fresh = () => excerpt && excerpt.revision === revision;
  function statusLine() {
    const delta = revision - shownRevision;
    get("feed-status").textContent = paused
      ? `Paused · ${delta} waiting`
      : `Report ${revision} · Following`;
    pause.textContent = paused ? "Resume" : "Pause";
    const visible = Array.from(list.children).filter((row) => !row.hidden);
    get("matches").textContent = visible.length
      ? `${visible.length} of ${shown.length} shown`
      : "No matches in this report";
    const outside = checked.size - visible.filter((row) => checked.has(row.dataset.event)).length;
    get("event-count").textContent = `${checked.size} checked · ${outside} outside this view`;
    get("clear-excerpt").disabled = get("preview-events").disabled = !checked.size;
    get("preview-events").textContent = excerpt ? "Review again" : "Review excerpt";
    copy.disabled = !fresh() || pending;
    if (excerpt && !fresh())
      status.textContent = "The report changed. Review the checked events again before copying.";
  }
  function invalidate() {
    excerpt = null;
    code.textContent = status.textContent = "";
    preview.hidden = true;
    statusLine();
  }
  function filter() {
    const term = query.value.trim().toLowerCase();
    for (const row of list.children) row.hidden = !row.textContent.toLowerCase().includes(term);
    statusLine();
  }
  let shownRevision = revision;
  function refresh() {
    // Retain the same elements for surviving IDs so the selection never moves to a neighbour.
    const offset = (row) => row.getBoundingClientRect().top - list.getBoundingClientRect().top;
    const anchor = Array.from(list.children).find(
      (row) =>
        !row.hidden &&
        offset(row) + row.offsetHeight > 0 &&
        feed.some((item) => item.id === row.dataset.event),
    );
    const position = anchor && offset(anchor);
    shown = feed;
    shownRevision = revision;
    for (const node of Array.from(list.children))
      if (!shown.some((item) => item.id === node.dataset.event)) node.remove();
    for (const item of shown) {
      if (list.querySelector(`[data-event="${item.id}"]`)) continue;
      const row = get("event-row").content.firstElementChild.cloneNode(true);
      row.dataset.event = item.id;
      row.querySelector("strong").textContent = item.id;
      row.querySelector("time").textContent = item.time;
      row.querySelector("span").textContent = item.message;
      const input = row.querySelector("input");
      input.checked = checked.has(item.id);
      input.onchange = () => {
        if (input.checked) checked.set(item.id, item);
        else checked.delete(item.id);
        invalidate();
      };
      list.append(row);
    }
    filter();
    if (anchor) list.scrollTop += offset(anchor) - position;
  }
  query.oninput = filter;
  pause.onclick = () => {
    paused = !paused;
    if (paused) statusLine();
    else refresh();
  };
  get("receive-event").onclick = () => {
    feed = [...feed.slice(1), event()];
    revision++;
    if (paused) statusLine();
    else refresh();
  };
  get("clear-excerpt").onclick = () => {
    checked.clear();
    for (const input of list.querySelectorAll("input")) input.checked = false;
    invalidate();
    query.focus();
  };
  get("preview-events").onclick = () => {
    // Only the three public fields enter the review and the clipboard.
    const lines = Array.from(
      checked.values(),
      ({ time, id, message }) => `${time} · ${id} · ${message}`,
    );
    excerpt = { revision, text: lines.join("\n") };
    get("excerpt-version").textContent = `Harbour · Report ${revision} · ${lines.length} selected`;
    code.textContent = excerpt.text;
    preview.hidden = false;
    status.textContent = "";
    statusLine();
    copy.focus();
  };
  copy.onclick = async () => {
    if (!fresh() || pending) return;
    const reviewed = excerpt;
    pending = true;
    statusLine();
    try {
      await navigator.clipboard.writeText(reviewed.text);
      if (excerpt === reviewed && fresh()) status.textContent = "Reviewed excerpt copied.";
    } catch {
      if (excerpt === reviewed && fresh()) {
        code.focus();
        window.getSelection().selectAllChildren(code);
        status.textContent =
          "Clipboard unavailable. Use your device’s Copy command on the selected text.";
      }
    } finally {
      pending = false;
      statusLine();
    }
  };
  get("feed-help").hidden = true;
  get("feed-tools").hidden = false;
  refresh();
})();
