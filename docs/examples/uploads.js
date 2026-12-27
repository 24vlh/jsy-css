// The transfer is simulated with a timer. No file is read beyond its name, size and picture.
(() => {
  const limit = 200e6;
  const speed = 5.8e6;
  const size = (bytes) =>
    bytes < 1e6 ? `${Math.ceil(bytes / 1e3)} KB` : `${(bytes / 1e6).toFixed(1)} MB`;
  const files = (count) => (count === 1 ? "1 file" : `${count} files`);

  for (const form of document.querySelectorAll("[data-uploads]")) {
    const picker = form.querySelector('input[type="file"]');
    const area = picker.closest("label");
    const queue = form.querySelector("[data-queue]");
    const list = queue.querySelector("ul");
    const all = queue.querySelector("[data-all]");
    const status = form.querySelector("output");
    const row = form.querySelector("template").content.firstElementChild;
    let timer;

    const name = (item) => item.querySelector("bdi").textContent;
    const state = (item) => item.dataset.jsyState;
    const items = (...states) => [...list.children].filter((item) => states.includes(state(item)));

    // One place writes the words and the buttons of a file, whatever happened to it.
    function show(item, next, words, tone) {
      const [again, drop] = item.querySelectorAll("button");
      const bar = item.querySelector("progress");
      item.dataset.jsyState = next;
      bar.hidden = next !== "sending";
      bar.value = (100 * item.dataset.sent) / item.dataset.size || 0;
      const line = document.createElement("span");
      line.textContent = words;
      if (tone) line.className = `jsy-status jsy-status--${tone}`;
      item.querySelector(".jsy-upload__detail").replaceChildren(line);
      const stopped = next === "failed" || next === "cancelled";
      // The button that had the focus may go. The other one takes it over.
      if (again === document.activeElement && !stopped) drop.focus();
      again.hidden = !stopped;
      again.setAttribute("aria-label", `Try again: ${name(item)}`);
      drop.hidden = false;
      const verb = next === "waiting" || next === "sending" ? "Cancel" : "Remove";
      drop.setAttribute("aria-label", `${verb} ${name(item)}`);
    }

    function summarise() {
      const open = items("waiting", "sending");
      const wrong = items("failed", "refused").length;
      const wanted = [...open, ...items("done", "failed")];
      const sum = (key) => wanted.reduce((n, item) => n + Number(item.dataset[key]), 0);
      const rest = (list) =>
        list.reduce((n, { dataset }) => n + (dataset.size - dataset.sent), 0) / speed;
      // All together never end before the longest of those that share the connection now.
      const active = items("sending");
      const left = Math.max(rest(open), ...active.map((item) => rest([item]) * active.length));
      queue.hidden = list.children.length === 0;
      queue.querySelector("[data-count]").textContent =
        `${items("done").length} of ${wanted.length} uploaded`;
      queue.querySelector("[data-left]").textContent = open.length
        ? `About ${Math.ceil(left)} seconds left`
        : wrong
          ? `${files(wrong)} ${wrong === 1 ? "needs" : "need"} you`
          : "Nothing is on its way";
      queue.querySelector("progress").value = (100 * sum("sent")) / sum("size") || 0;
      all.textContent = open.length ? "Cancel all" : "Clear the list";
    }

    // Two files travel at a time and share the connection.
    function step() {
      for (const item of items("waiting").slice(0, 2 - items("sending").length))
        show(item, "sending", "Starting");
      const active = items("sending");
      for (const item of active) {
        const { dataset } = item;
        const pace = speed / active.length;
        dataset.sent = Math.min(dataset.size, Number(dataset.sent) + pace / 4);
        const rest = dataset.size - dataset.sent;
        if (rest === 0) {
          show(item, "done", `Uploaded · ${size(dataset.size)}`, "positive");
          status.textContent = `${name(item)} is uploaded`;
          continue;
        }
        const seconds = Math.ceil(rest / pace);
        show(
          item,
          "sending",
          `${(dataset.sent / 1e6).toFixed(1)} of ${size(dataset.size)} · ${size(pace)}/s · ${seconds} ${seconds === 1 ? "second" : "seconds"} left`,
        );
      }
      if (!items("waiting", "sending").length) {
        clearInterval(timer);
        timer = undefined;
        if (list.children.length) status.textContent = "No more files on their way";
      }
      summarise();
    }
    function start() {
      timer ??= setInterval(step, 250);
      summarise();
    }

    function cancel(item) {
      const share = Math.floor((100 * item.dataset.sent) / item.dataset.size);
      show(item, "cancelled", share ? `Cancelled at ${share}%` : "Cancelled", "none");
    }
    function remove(item) {
      const next = item.nextElementSibling ?? item.previousElementSibling;
      status.textContent = `${name(item)} is off the list`;
      item.remove();
      (next?.querySelector("[data-drop]") ?? picker).focus();
      summarise();
    }

    function add(file) {
      const item = document.importNode(row, true);
      const picture = file.type.startsWith("image/");
      item.dataset.size = file.size;
      item.querySelector("bdi").textContent = file.name;
      item.querySelector("progress").setAttribute("aria-label", file.name);
      if (picture) {
        const image = new Image();
        image.alt = "";
        image.src = URL.createObjectURL(file);
        // The sign for a file stays when the browser cannot show the picture.
        const place = item.querySelector(".jsy-upload__preview");
        image
          .decode()
          .then(() => place.replaceChildren(image))
          .catch(() => {})
          .finally(() => URL.revokeObjectURL(image.src));
      }
      list.append(item);
      if (!picture && !file.type.startsWith("video/"))
        show(item, "refused", "This is neither a picture nor a film", "negative");
      else if (file.size > limit)
        show(item, "refused", `${size(file.size)} is too large. Choose up to 200 MB`, "negative");
      else if (!file.size) show(item, "refused", "This file is empty", "negative");
      else show(item, "waiting", `Waiting · ${size(file.size)}`, "waiting");
    }

    picker.addEventListener("change", () => {
      const chosen = [...picker.files];
      for (const file of chosen) add(file);
      // The same file can be chosen again after it was removed.
      picker.value = "";
      status.textContent = `${files(chosen.length)} added`;
      start();
    });
    for (const kind of ["dragenter", "dragover"])
      area.addEventListener(kind, () => area.setAttribute("data-dragging", ""));
    for (const kind of ["dragleave", "drop"])
      area.addEventListener(kind, () => area.removeAttribute("data-dragging"));

    list.addEventListener("click", (event) => {
      const button = event.target.closest("button");
      const item = button?.closest("li");
      if (button?.matches("[data-drop]")) {
        if (!items("waiting", "sending").includes(item)) return remove(item);
        cancel(item);
        item.querySelector("[data-again]").focus();
        status.textContent = `${name(item)} is cancelled`;
        summarise();
      } else if (button?.matches("[data-again]")) {
        show(item, "waiting", `Waiting · ${size(item.dataset.size)}`, "waiting");
        start();
      }
    });
    all.addEventListener("click", () => {
      const open = items("waiting", "sending");
      if (open.length) open.forEach(cancel);
      else list.replaceChildren();
      status.textContent = open.length ? `${files(open.length)} cancelled` : "The list is empty";
      summarise();
      if (queue.hidden) picker.focus();
    });

    form.querySelector("[data-plain]").hidden = true;
    all.hidden = false;
    for (const item of list.children) {
      const line = item.querySelector(".jsy-upload__detail");
      const tone = { done: "positive", failed: "negative", waiting: "waiting" }[state(item)];
      show(item, state(item), line.textContent, tone);
    }
    summarise();
    // The transfer waits until someone looks at it.
    new IntersectionObserver((entries, observer) => {
      if (!entries.some((entry) => entry.isIntersecting)) return;
      observer.disconnect();
      start();
    }).observe(list);
  }
})();
