// Four known events, one entry per event and at most three visible at a time.
document.querySelectorAll(".jsy-toast-region").forEach((region) => {
  const stack = region.querySelector(".jsy-toast-region__stack");
  const notices = Array.from(stack.children);
  const controls = document.querySelector("[data-posts]");
  const pause = controls?.querySelector("[data-pause]");
  const empty = document.querySelector("[data-empty]");
  const problem = document.querySelector("[data-problem]");
  const overflow = region.querySelector("[data-overflow]");
  const polite = region.querySelector('[role="status"]');
  const alert = region.querySelector('[role="alert"]');
  const place = document.createComment("");
  const floating = region.classList.contains("jsy-toast-region--viewport");
  // A page can have several regions. Each one shows its own messages.
  const own = (id) => notices.find((notice) => notice.id === id);
  const queue = [];
  const timers = new Map();
  const visible = new Set();

  function updateTimers() {
    const paused =
      pause?.checked ||
      document.hidden ||
      !document.hasFocus() ||
      stack.matches(":hover, :focus-within");
    for (const [notice, timer] of timers) {
      if (paused || !visible.has(notice)) {
        if (timer.id) {
          clearTimeout(timer.id);
          timer.remaining -= performance.now() - timer.start;
          timer.id = null;
        }
      } else if (!timer.id) {
        timer.start = performance.now();
        timer.id = setTimeout(() => dismiss(notice), timer.remaining);
      }
    }
  }

  const observer = new IntersectionObserver(
    (entries) => {
      for (const entry of entries) {
        if (entry.intersectionRatio >= 0.75) visible.add(entry.target);
        else visible.delete(entry.target);
      }
      updateTimers();
    },
    { threshold: 0.75 },
  );

  function display() {
    for (const notice of queue.slice(0, 3)) {
      if (!notice.hidden) continue;
      stack.append(notice);
      notice.hidden = false;
      if (notice.dataset.timeout) {
        timers.set(notice, { remaining: Number(notice.dataset.timeout) });
        observer.observe(notice);
      }
    }
    if (overflow) {
      overflow.hidden = queue.length <= 3;
      overflow.textContent = overflow.hidden
        ? ""
        : `${queue.length - 3} waiting. Close a message to see the next one.`;
    }
    if (empty) empty.hidden = queue.length > 0;
  }

  // An open modal dialog makes the rest of the page silent and out of reach. The messages float
  // inside it until it closes.
  function follow() {
    const dialog = Array.from(document.querySelectorAll("dialog:modal")).at(-1);
    if ((region.closest("dialog") ?? undefined) === dialog) return;
    if (dialog) dialog.append(region);
    else place.after(region);
    region.classList.toggle("jsy-toast-region--viewport", floating || Boolean(dialog));
  }

  function post(notice) {
    if (!notice || queue.includes(notice)) return;
    follow();
    if (notice.hasAttribute("data-urgent") && problem) problem.hidden = false;
    queue.push(notice);
    display();
    const channel = notice.hasAttribute("data-urgent") ? alert : polite;
    channel.textContent = `${notice.querySelector("strong").textContent}. ${notice.querySelector("p").textContent}`;
  }

  function dismiss(notice) {
    const index = queue.indexOf(notice);
    if (index < 0) return;
    const focused = notice.contains(document.activeElement);
    queue.splice(index, 1);
    notice.hidden = true;
    clearTimeout(timers.get(notice)?.id);
    timers.delete(notice);
    observer.unobserve(notice);
    visible.delete(notice);
    display();
    if (focused) {
      const next = queue[index] ?? queue[index - 1];
      const target =
        next?.querySelector("[data-dismiss]") ??
        region.closest("dialog")?.querySelector("button") ??
        controls?.querySelector(`[data-post="${notice.id}"]`) ??
        document.querySelector("[data-check]");
      target.focus();
    }
  }

  for (const notice of notices) {
    notice.hidden = true;
    const close = notice.querySelector("[data-dismiss]");
    close.hidden = false;
    close.setAttribute("aria-label", `Dismiss ${notice.querySelector("strong").textContent}`);
    close.addEventListener("click", () => dismiss(notice));
  }
  for (const button of controls?.querySelectorAll("[data-post]") ?? [])
    button.addEventListener("click", () => post(own(button.dataset.post)));
  function clear() {
    for (const notice of [...queue]) dismiss(notice);
    polite.textContent = "";
    if (alert) alert.textContent = "";
  }
  region.addEventListener("notify", ({ detail }) => post(own(detail)));
  region.addEventListener("clear", clear);
  for (const button of document.querySelectorAll("[data-notify]"))
    button.addEventListener("click", () => post(own(button.dataset.notify)));
  region.before(place);
  // Both events stay at their dialog, so listen on the way down.
  for (const name of ["toggle", "close"])
    document.addEventListener(
      name,
      ({ target }) => target.localName === "dialog" && follow(),
      true,
    );
  const example = document.querySelector("[data-dialog]");
  if (example) example.hidden = false;
  controls?.addEventListener("reset", clear);
  pause?.addEventListener("change", updateTimers);
  for (const name of ["pointerenter", "pointerleave", "focusin", "focusout"])
    stack.addEventListener(name, () => queueMicrotask(updateTimers));
  document.addEventListener("visibilitychange", updateTimers);
  window.addEventListener("blur", updateTimers);
  window.addEventListener("focus", updateTimers);
  if (problem) problem.hidden = true;
  if (controls) controls.hidden = false;
  display();
});
