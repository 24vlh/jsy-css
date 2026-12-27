// The event moves with today's date, so the preview always works. No server is asked and the
// number of viewers is invented.
(() => {
  const minute = 60_000;
  const day = 24 * 60 * minute;
  for (const root of document.querySelectorAll("[data-live]")) {
    const event = root.querySelector(".jsy-live");
    const select = root.querySelector("select");
    const label = event.querySelector("[data-label]");
    const status = event.querySelector("output");
    const time = event.querySelector("[data-start]");
    const countdown = event.querySelector("[data-countdown]");
    const calendar = event.querySelector("[data-calendar]");
    const viewers = event.querySelector("[data-viewers]");
    const names = {
      planned: "Planned",
      soon: "Starts soon",
      live: "Live",
      ended: "Ended",
      recording: "Recording",
    };
    const length = 60 * minute;
    let start;
    let shown;

    // The reader's own zone comes first. The hour at the harbour stands below it.
    function writeStart() {
      const date = new Date(start);
      const zone = Intl.DateTimeFormat().resolvedOptions().timeZone;
      const place = zone.split("/").at(-1).replaceAll("_", " ");
      const reader = new Intl.DateTimeFormat("en-GB", { dateStyle: "full", timeStyle: "short" });
      const harbour = new Intl.DateTimeFormat("en-GB", { timeStyle: "short", timeZone: "UTC" });
      time.dateTime = date.toISOString();
      time.textContent = reader.format(date);
      event.querySelector("[data-zone]").textContent =
        `Your time, ${place}. ${harbour.format(date)} UTC at the harbour.`;
      calendar.href = invitation(date);
    }
    function invitation(date) {
      const stamp = (value) => value.toISOString().replaceAll(/[-:]|\.\d{3}/g, "");
      const lines = [
        "BEGIN:VCALENDAR",
        "VERSION:2.0",
        "PRODID:Coastal field notes",
        "BEGIN:VEVENT",
        "UID:night-watch",
        `DTSTAMP:${stamp(new Date())}`,
        `DTSTART:${stamp(date)}`,
        `DTEND:${stamp(new Date(date.getTime() + length))}`,
        `SUMMARY:${event.querySelector(".jsy-live__title").textContent}`,
        "END:VEVENT",
        "END:VCALENDAR",
      ];
      return `data:text/calendar;charset=utf-8,${encodeURIComponent(`${lines.join("\r\n")}\r\n`)}`;
    }
    // Far away days and hours are enough. Close to the start the seconds count.
    function writeCountdown(left) {
      const seconds = Math.max(0, Math.floor(left / 1000));
      const parts =
        left > day
          ? [
              [Math.floor(seconds / 86_400), "days"],
              [Math.floor(seconds / 3600) % 24, "hours"],
              [Math.floor(seconds / 60) % 60, "minutes"],
            ]
          : [
              [Math.floor(seconds / 3600), "hours"],
              [Math.floor(seconds / 60) % 60, "minutes"],
              [seconds % 60, "seconds"],
            ].slice(left < 60 * minute ? 1 : 0);
      while (countdown.children.length > parts.length) countdown.lastElementChild.remove();
      while (countdown.children.length < parts.length) {
        const unit = document.createElement("span");
        unit.className = "jsy-live__unit";
        unit.append(document.createElement("strong"), document.createElement("span"));
        countdown.append(unit);
      }
      for (const [index, [value, name]] of parts.entries()) {
        const [number, word] = countdown.children[index].children;
        const text = String(value).padStart(2, "0");
        if (number.textContent !== text) number.textContent = text;
        word.textContent = value === 1 ? name.slice(0, -1) : name;
      }
    }
    function stateAt(now) {
      if (now < start - 15 * minute) return "planned";
      if (now < start) return "soon";
      if (now < start + length) return "live";
      return now < start + length + day / 2 ? "ended" : "recording";
    }
    function tick() {
      const now = Date.now();
      const state = stateAt(now);
      if (state !== shown) {
        // Only a new state is announced, never the seconds.
        if (shown) status.textContent = `${names[state]}: ${event.querySelector("h3").textContent}`;
        shown = state;
        event.dataset.jsyState = state;
        label.dataset.jsyState = state;
        label.textContent = names[state];
        select.value = state;
      }
      if (now < start) writeCountdown(start - now);
      if (state === "live") {
        const minutes = Math.floor((now - start) / minute);
        event.querySelector("[data-since]").textContent =
          minutes === 1 ? "one minute" : minutes ? `${minutes} minutes` : "a few seconds";
        viewers.textContent = String(214 + (Math.floor(now / 5000) % 7));
      }
    }
    const distance = {
      planned: 2 * day + 90 * minute,
      soon: 9 * minute,
      live: -12 * minute,
      ended: -length - 5 * minute,
      recording: -day,
    };
    function preview() {
      start = Math.round((Date.now() + distance[select.value]) / 1000) * 1000;
      writeStart();
      tick();
    }
    select.addEventListener("change", preview);
    countdown.hidden = false;
    preview();
    select.closest("label").hidden = false;
    setInterval(tick, 1000);
  }
})();
