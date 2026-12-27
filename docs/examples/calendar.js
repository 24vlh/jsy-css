// The examples stand still on Monday, 16 March 2026. Days are plain dates without a time zone.
(() => {
  const today = "2026-03-16";
  const at = (day) => new Date(`${day}T00:00Z`);
  const plain = (date) => date.toISOString().slice(0, 10);
  const say = (day, options) =>
    new Intl.DateTimeFormat("en-GB", { ...options, timeZone: "UTC" }).format(at(day));
  const long = (day) => say(day, { day: "numeric", month: "long", year: "numeric" });
  const month = (day) => say(day, { month: "long", year: "numeric" });
  const weekday = (day) => (at(day).getUTCDay() + 6) % 7;

  function add(day, days, months = 0) {
    const date = at(day);
    if (months) {
      date.setUTCDate(1);
      date.setUTCMonth(date.getUTCMonth() + months);
      // 31 March and one month later is the last day of April.
      const last = new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth() + 1, 0));
      date.setUTCDate(Math.min(Number(day.slice(8)), last.getUTCDate()));
    }
    date.setUTCDate(date.getUTCDate() + days);
    return plain(date);
  }
  // The rows of a month. Days of other months stay empty.
  function weeks(day, cell) {
    const first = `${day.slice(0, 8)}01`;
    const after = add(first, 0, 1);
    const rows = [];
    for (let start = add(first, -weekday(first)); start < after; start = add(start, 7)) {
      const row = document.createElement("tr");
      for (let i = 0; i < 7; i++) {
        const date = add(start, i);
        const box = document.createElement("td");
        if (date >= first && date < after) cell(box, date);
        row.append(box);
      }
      rows.push(row);
    }
    return rows;
  }

  // One month as a grid. It knows its limits, and the caller decides what a choice means.
  function calendar(root, choose) {
    const { min = "0000-01-01", max = "9999-12-31" } = root.dataset;
    const marks = JSON.parse(root.dataset.marks ?? "{}");
    const table = root.querySelector("table");
    const body = table.tBodies[0];
    const title = root.querySelector(".jsy-calendar__title");
    const buttons = root.querySelectorAll("[data-turn]");
    let focus = today;
    let pointed;
    let from = "";
    let to = "";

    const button = (day) => body.querySelector(`[data-day="${day}"]`);
    const within = (day) => [min, day, max].sort()[1];

    function paint() {
      const end = to || from;
      // Before the second choice, the days up to the pointer show what would be chosen.
      const maybe = pointed ?? focus;
      for (const day of body.querySelectorAll("button")) {
        const date = day.dataset.day;
        const cell = day.parentElement;
        const parts = [];
        if (from && date === from) parts.push("start");
        if (from && date === end) parts.push("end");
        if (date > from && date < end) parts.push("middle");
        if (from && !to && ((date > from && date <= maybe) || (date < from && date >= maybe)))
          parts.push("preview");
        day.setAttribute("aria-pressed", String(Boolean(from) && date >= from && date <= end));
        if (parts.length) cell.dataset.jsyRange = parts.join(" ");
        else delete cell.dataset.jsyRange;
        day.tabIndex = date === focus ? 0 : -1;
      }
    }
    function draw(turn) {
      title.textContent = month(focus);
      if (turn) body.dataset.jsyTurn = turn;
      else delete body.dataset.jsyTurn;
      body.replaceChildren(
        ...weeks(focus, (cell, date) => {
          const day = document.createElement("button");
          day.type = "button";
          day.className = "jsy-calendar__day";
          day.dataset.day = date;
          day.textContent = String(Number(date.slice(8)));
          day.disabled = date < min || date > max;
          if (date === today) day.setAttribute("aria-current", "date");
          const name = say(date, { weekday: "long", day: "numeric", month: "long" });
          day.setAttribute("aria-label", marks[date] ? `${name}, ${marks[date]}` : name);
          if (marks[date]) {
            const mark = document.createElement("span");
            mark.className = "jsy-calendar__mark";
            day.append(mark);
          }
          cell.append(day);
        }),
      );
      const edges = [min.slice(0, 7) >= focus.slice(0, 7), max.slice(0, 7) <= focus.slice(0, 7)];
      buttons.forEach((item, i) => {
        item.setAttribute("aria-disabled", String(edges[i]));
      });
      paint();
    }
    function go(day, enter) {
      const next = within(day);
      const turn = next.slice(0, 7) === focus.slice(0, 7) ? "" : next < focus ? "back" : "forward";
      focus = next;
      pointed = undefined;
      if (turn || !button(focus)) draw(turn);
      else paint();
      if (enter) button(focus).focus();
    }

    for (const item of buttons) {
      item.addEventListener("click", () => {
        if (item.getAttribute("aria-disabled") !== "true")
          go(add(focus, 0, Number(item.dataset.turn)));
      });
    }
    body.addEventListener("click", (event) => {
      const day = event.target.closest("button")?.dataset.day;
      if (!day) return;
      go(day, true);
      choose(day);
    });
    // The arrow keys start from the day that has the focus, however it got there.
    body.addEventListener("focusin", (event) => {
      focus = event.target.dataset.day;
      paint();
    });
    body.addEventListener("pointerover", (event) => {
      const day = event.target.closest("button:enabled")?.dataset.day;
      if (!day || !from || to) return;
      pointed = day;
      paint();
    });
    body.addEventListener("keydown", (event) => {
      const step = getComputedStyle(table).direction === "rtl" ? -1 : 1;
      const far = event.shiftKey ? 12 : 1;
      const moves = {
        ArrowRight: [step],
        ArrowLeft: [-step],
        ArrowDown: [7],
        ArrowUp: [-7],
        Home: [-weekday(focus)],
        End: [6 - weekday(focus)],
        PageDown: [0, far],
        PageUp: [0, -far],
      };
      if (!Object.hasOwn(moves, event.key)) return;
      event.preventDefault();
      go(add(focus, ...moves[event.key]), true);
    });
    draw();
    return {
      enter: () => button(focus).focus(),
      set(first, last, show = last || first) {
        from = first;
        to = last;
        go(show || focus);
        paint();
      },
    };
  }

  // One date: the calendar fills the field and closes. The field can still be typed in.
  for (const field of document.querySelectorAll("[data-pick-date]")) {
    const input = field.querySelector('input[type="date"]');
    const panel = field.querySelector("[popover]");
    const grid = calendar(panel.querySelector(".jsy-calendar"), (day) => {
      input.value = day;
      grid.set(day, day);
      panel.hidePopover();
    });
    panel.addEventListener("toggle", (event) => {
      if (event.newState !== "open") return;
      grid.set(input.value, input.value);
      grid.enter();
    });
    field.querySelector("[popovertarget]").hidden = false;
  }

  // A period: the first choice starts it, the second one ends it.
  for (const form of document.querySelectorAll("[data-pick-period]")) {
    const [start, end] = form.querySelectorAll('input[type="date"]');
    const panel = form.querySelector("[popover]");
    const presets = [...form.querySelectorAll("[data-from]")];
    const lines = form.querySelectorAll("output");

    const grid = calendar(panel.querySelector(".jsy-calendar"), (day) => {
      const complete = start.value && end.value;
      if (complete || !start.value) set(day, "", day);
      else set(...[start.value, day].sort(), day);
    });
    function set(first, last, show) {
      start.value = first;
      end.value = last;
      grid.set(first, last, show);
      const days = first && last ? (at(last) - at(first)) / 864e5 + 1 : 0;
      const words = days
        ? `${long(first)} to ${long(last)}, ${days} ${days === 1 ? "day" : "days"}`
        : first
          ? "Choose the last day"
          : "Choose the first day";
      for (const line of lines) line.textContent = words;
      for (const item of presets) {
        const [a, b] = period(item);
        item.setAttribute("aria-pressed", String(a === first && b === last));
      }
    }
    // Words such as "last month" become two dates that everybody can check.
    function period({ dataset }) {
      const first = `${today.slice(0, 8)}01`;
      return {
        today: [today, today],
        week: [add(today, -6), today],
        month: [add(today, -29), today],
        this: [first, today],
        last: [add(first, 0, -1), add(first, -1)],
      }[dataset.from];
    }
    for (const item of presets) item.addEventListener("click", () => set(...period(item)));
    for (const input of [start, end]) {
      input.addEventListener("change", () => {
        if (!start.value || !end.value || start.value <= end.value)
          set(start.value, end.value, input.value);
        else set(input.value, input.value);
      });
    }
    panel.addEventListener("toggle", (event) => {
      if (event.newState === "open") grid.enter();
    });
    for (const item of form.querySelectorAll("[data-needs-script]")) item.hidden = false;
    set(start.value, end.value);
  }

  // The plan reads its entries from the page and draws any other month from the same list.
  for (const plan of document.querySelectorAll("[data-plan]")) {
    const title = plan.querySelector(".jsy-calendar__title");
    const body = plan.querySelector("tbody");
    const none = plan.querySelector("[data-none]");
    const form = plan.querySelector("form");
    const status = plan.querySelector("output");
    const states = { published: "Published", planned: "Planned", draft: "Draft" };
    const entries = [...body.querySelectorAll("a")].map((link) => ({
      day: link.closest("td").querySelector("time").dateTime,
      time: link.querySelector("small").textContent.slice(0, 5),
      title: link.firstElementChild.textContent,
      state: link.dataset.jsyState,
    }));
    entries.push(
      { day: "2026-02-26", time: "09:00", title: "Ice on the quay", state: "published" },
      { day: "2026-04-02", time: "09:00", title: "Spring tide, step by step", state: "planned" },
      { day: "2026-04-21", time: "09:00", title: "A new gauge", state: "draft" },
    );
    let shown = today;

    function draw(turn) {
      title.textContent = month(shown);
      body.dataset.jsyTurn = turn;
      body.replaceChildren(
        ...weeks(shown, (cell, date) => {
          const day = document.createElement("time");
          day.className = "jsy-calendar__date";
          day.dateTime = date;
          if (date === today) day.setAttribute("aria-current", "date");
          const name = document.createElement("span");
          name.className = "jsy-calendar__weekday";
          name.textContent = `${say(date, { weekday: "short" })} `;
          day.append(name, String(Number(date.slice(8))));
          cell.append(day);
          const here = entries.filter((entry) => entry.day === date);
          if (!here.length) return;
          const list = document.createElement("ul");
          list.className = "jsy-calendar__entries";
          for (const entry of here.sort((a, b) => a.time.localeCompare(b.time))) {
            const item = document.createElement("li");
            const link = document.createElement("a");
            link.className = "jsy-calendar__entry";
            link.href = "./articles.html";
            link.dataset.jsyState = entry.state;
            const words = document.createElement("span");
            words.textContent = entry.title;
            const detail = document.createElement("small");
            detail.textContent = `${entry.time} · ${states[entry.state]}`;
            link.append(words, detail);
            item.append(link);
            list.append(item);
          }
          cell.append(list);
        }),
      );
      none.hidden = entries.some(({ day }) => day.slice(0, 7) === shown.slice(0, 7));
    }
    for (const item of plan.querySelectorAll("[data-month]")) {
      item.hidden = false;
      item.addEventListener("click", () => {
        const next = item.dataset.month === "0" ? today : add(shown, 0, Number(item.dataset.month));
        const turn = next < shown ? "back" : "forward";
        shown = next;
        draw(turn);
      });
    }
    form.addEventListener("submit", (event) => {
      event.preventDefault();
      const { title: words, day, time } = Object.fromEntries(new FormData(form));
      entries.push({ day, time, title: words.trim(), state: "planned" });
      shown = day;
      draw("forward");
      status.textContent = `${words.trim()} appears on ${long(day)} at ${time}`;
      form.reset();
      form.elements.title.focus();
    });
    form.hidden = false;
  }
})();
