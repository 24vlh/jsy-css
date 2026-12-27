// Earlier days of a log. They are in this file and a timer stands for the server.
(() => {
  const list = document.querySelector("[data-days]");
  const page = list.closest(".jsy");
  const find = (selector) => page.querySelector(selector);
  const end = find(".jsy-more");
  const button = find("[data-more]");
  const failure = find("[data-failure]");
  const status = end.querySelector("output");
  const answer = find("[data-answer]");
  const automatic = find("[data-automatic]");
  const step = 2;
  const earlier = [
    ["2026-05-14", "Thursday, 14 May", ["18:20", "Fog over Outer pier", "The light ran all day."]],
    ["2026-05-13", "Wednesday, 13 May", ["11:45", "Gauge cleaned", "North basin reads 4 cm less."]],
    [
      "2026-05-12",
      "Tuesday, 12 May",
      ["16:00", "School visit", "Twenty-two children and one seal."],
    ],
    [
      "2026-05-11",
      "Monday, 11 May",
      ["07:30", "The log begins", "Six stations report from today."],
    ],
  ];
  const total = list.children.length + earlier.length;
  // After two loads by itself the list waits for a press, so the end of the page can be reached.
  const patience = 2;
  let loads = 0;

  function day([date, name, [time, title, text]]) {
    const section = list.firstElementChild.cloneNode(true);
    const item = section.querySelector("li");
    section.setAttribute("aria-label", name);
    section.querySelector("h4").textContent = name;
    item.querySelector("time").dateTime = `${date}T${time}`;
    item.querySelector("time").textContent = time;
    item.querySelector("strong").textContent = title;
    item.querySelector("div").textContent = text;
    section.querySelector("ol").replaceChildren(item);
    return section;
  }
  function render() {
    const shown = list.children.length;
    find("[data-count]").textContent = `${shown} of ${total} days`;
    find("progress").value = shown;
    button.hidden = !earlier.length;
  }
  function append() {
    const days = earlier.splice(0, step).map(day);
    list.append(...days);
    render();
    return days;
  }

  function load(pressed) {
    if (button.getAttribute("aria-busy") === "true" || !earlier.length) return;
    const mode = answer.value;
    // A busy button keeps the focus. Disabling it would lose the place.
    button.setAttribute("aria-busy", "true");
    failure.hidden = true;
    status.textContent = "Loading earlier days";
    setTimeout(
      () => {
        button.setAttribute("aria-busy", "false");
        if (mode === "fail") {
          answer.value = "quick";
          failure.hidden = false;
          button.textContent = "Try again";
          status.textContent = failure.textContent;
          return;
        }
        button.textContent = "Show two earlier days";
        const days = append();
        for (const added of days) added.classList.add("jsy-more-entry");
        status.textContent = `${days.length} earlier days added. ${find("[data-count]").textContent}.`;
        // Reload and Back show the same length again.
        const url = new URL(location.href);
        url.searchParams.set("days", list.children.length);
        history.replaceState(null, "", url);
        if (!pressed) {
          // Look again, because the end of a short list may still be in view.
          watcher.unobserve(end);
          watcher.observe(end);
          return;
        }
        // Reading goes on at the first new day, not at the button far below it.
        const heading = days[0].querySelector("h4");
        heading.tabIndex = -1;
        heading.focus();
      },
      mode === "slow" ? 2000 : 300,
    );
  }
  button.addEventListener("click", () => {
    loads = 0;
    load(true);
  });

  const watcher = new IntersectionObserver(
    ([entry]) => {
      if (!entry.isIntersecting || !automatic.checked || loads >= patience) return;
      loads++;
      load(false);
    },
    { rootMargin: "0px 0px 200px" },
  );
  automatic.addEventListener("change", () => {
    loads = 0;
    watcher.unobserve(end);
    if (automatic.checked) watcher.observe(end);
  });

  const wanted = Number(new URLSearchParams(location.search).get("days"));
  while (list.children.length < wanted && earlier.length) append();
  render();
  find("[data-plain]").hidden = true;
  find("[data-extra]").hidden = false;
})();
