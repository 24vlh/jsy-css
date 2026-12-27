// Every entry is in the page. A real log asks its server for the older days.
(() => {
  for (const root of document.querySelectorAll("[data-activity]")) {
    const filter = root.querySelector("[data-filter]");
    const days = [...root.querySelectorAll("[data-day]")];
    const older = root.querySelector("[data-older]");
    const none = root.querySelector("[data-none]");
    const status = root.querySelector("output");
    const { who, kind } = filter.elements;
    let shown = 2;

    function render() {
      let left = 0;
      for (const [index, day] of days.entries()) {
        const list = day.nextElementSibling;
        let some = 0;
        for (const entry of list.children) {
          entry.hidden =
            (who.value !== "" && entry.dataset.who !== who.value) ||
            (kind.value !== "" && entry.dataset.kind !== kind.value);
          if (!entry.hidden) some += 1;
        }
        const seen = index < shown && some > 0;
        day.hidden = !seen;
        list.hidden = !seen;
        if (seen) left += some;
      }
      none.hidden = left > 0;
      older.hidden = shown >= days.length;
      return left;
    }
    function tell(left) {
      status.textContent = left === 1 ? "1 entry" : `${left} entries`;
    }
    filter.addEventListener("change", () => tell(render()));
    root.querySelector("[data-clear]").addEventListener("click", () => {
      filter.reset();
      tell(render());
      // The pressed button is gone. The first filter is the closest place to go on.
      who.focus();
    });
    older.querySelector("button").addEventListener("click", () => {
      const day = days[shown];
      shown += 1;
      tell(render());
      if (day.hidden) return;
      day.tabIndex = -1;
      day.focus();
    });
    filter.hidden = false;
    render();
  }
})();
