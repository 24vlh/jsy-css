for (const lesson of document.querySelectorAll(".jsy-video")) {
  const video = lesson.querySelector("video");
  const source = video.getAttribute("src");
  const message = lesson.querySelector(".jsy-video__state");
  if (!message) continue;
  const failure = lesson.querySelector("[data-failure]");
  const interrupt = lesson.closest("[data-recovery]")?.querySelector("[data-interrupt]");
  const times = [];

  function reportPlayback(text) {
    if (message.textContent !== text) message.textContent = text;
  }

  video.addEventListener("waiting", () => {
    if (!video.error) reportPlayback("Loading…");
  });
  video.addEventListener("canplay", () => {
    if (video.paused && message.textContent === "Loading…") reportPlayback("Ready");
  });
  const captions = video.querySelector('track[kind="captions"]');
  function captionFailure() {
    lesson.querySelector("[data-caption-error]").hidden = false;
  }
  captions.addEventListener("error", captionFailure);
  if (captions.readyState === HTMLTrackElement.ERROR) captionFailure();
  video.addEventListener("playing", () => reportPlayback("Playing"));
  function reportPause() {
    if (!video.error && !video.ended) reportPlayback("Paused");
  }
  video.addEventListener("pause", reportPause);
  video.addEventListener("seeked", () => {
    if (video.paused) reportPause();
  });
  video.addEventListener("ended", () => reportPlayback("Finished"));
  function unavailable() {
    reportPlayback("");
    failure.hidden = false;
    for (const button of times) button.disabled = true;
    if (interrupt) {
      if (interrupt.matches(":focus")) failure.querySelector("button").focus();
      interrupt.hidden = true;
    }
  }
  video.addEventListener("error", unavailable);
  failure.querySelector("[data-retry]").addEventListener("click", () => {
    video.focus();
    failure.hidden = true;
    reportPlayback("Loading…");
    video.preload = "auto";
    video.src = source;
    video.load();
  });
  video.addEventListener("loadedmetadata", () => {
    if (video.paused && message.textContent === "Loading…") reportPlayback("Ready");
    if (interrupt) interrupt.hidden = false;
    for (const button of times) button.disabled = false;
  });
  if (interrupt) {
    interrupt.hidden = false;
    interrupt.addEventListener("click", () => {
      // A deliberately invalid local clip exercises the same error path as a failed load.
      video.preload = "auto";
      video.src = "data:video/webm;base64,AA==";
      video.load();
    });
  }

  for (const time of lesson.querySelectorAll("time[data-at]")) {
    const button = document.createElement("button");
    button.type = "button";
    button.className = time.className;
    button.dir = "ltr";
    button.setAttribute("aria-label", `Seek to ${time.textContent}`);
    time.replaceWith(button);
    time.removeAttribute("class");
    button.append(time);
    times.push(button);
    button.addEventListener("click", () => {
      video.focus();
      video.currentTime = Number(time.dataset.at);
      if (video.readyState === 0) video.preload = "auto";
    });
  }
  if (video.error) unavailable();
}

for (const root of document.querySelectorAll(".jsy-playlist")) {
  const links = Array.from(root.querySelectorAll(".jsy-playlist__entry"));
  const lessons = Array.from(root.querySelectorAll(".jsy-video"));
  const back = root.querySelector("[data-back]");
  const forward = root.querySelector("[data-forward]");
  const position = root.querySelector(".jsy-playlist__position");
  // Without controls every entry leads to the page of its film.
  if (!position) continue;
  let current;

  function select(index) {
    if (!links[index] || current === index) return;
    current = index;
    for (const [i, lesson] of lessons.entries()) {
      if (i !== index) {
        lesson.querySelector("video").pause();
        links[i].removeAttribute("aria-current");
      } else {
        links[i].setAttribute("aria-current", "true");
        const video = lesson.querySelector("video");
        if (video.preload === "none") video.preload = "metadata";
      }
      lesson.hidden = i !== index;
    }
    position.textContent = `${index + 1} of ${lessons.length}`;
    back.setAttribute("aria-disabled", String(index === 0));
    forward.setAttribute("aria-disabled", String(index === lessons.length - 1));
  }

  function followFragment() {
    const index = links.findIndex((link) => link.hash === location.hash);
    if (index !== -1) select(index);
    else if (current === undefined) select(0);
  }
  followFragment();
  window.addEventListener("hashchange", followFragment);
  for (const [index, link] of links.entries()) {
    link.addEventListener("click", (event) => {
      if (event.altKey || event.ctrlKey || event.shiftKey || event.metaKey) return;
      // Reveal the destination before the browser follows the fragment and focuses the video.
      select(index);
    });
  }
  back.addEventListener("click", () => {
    if (current > 0) links[current - 1].click();
  });
  forward.addEventListener("click", () => {
    if (current < links.length - 1) links[current + 1].click();
  });
  root.querySelector(".jsy-playlist__controls").hidden = false;
}
