// The entries are in the HTML and every change shows at once. A server gets the same address.
document.querySelectorAll("form.jsy-filter-bar:has(dialog)").forEach((form) => {
  const sample = form.closest(".jsy");
  const find = (selector) => sample.querySelector(selector);
  const entries = Array.from(find("[data-entries]").children);
  const groups = find(".jsy-filter-bar__groups");
  const opener = find(".jsy-filter-bar__open");
  const drawer = find(".jsy-filter-bar__drawer");
  const chips = find("[data-chips]");
  const count = find(".jsy-filter-bar__count");
  const none = find("[data-none]");
  const loosen = find("[data-loosen]");
  const { order } = form.elements;
  const names = ["kind", "station", "year"];
  const inputs = Array.from(groups.querySelectorAll("input"));
  const words = (total) => `${total} ${total === 1 ? "entry" : "entries"}`;
  const label = (input) => input.nextElementSibling.textContent;

  // Answers to one question add up. Different questions narrow the list.
  const answers = () => inputs.filter((input) => input.checked && input.value);
  function matches(chosen) {
    return entries.filter(({ dataset }) =>
      names.every((name) => {
        const values = chosen.filter((input) => input.name === name).map(({ value }) => value);
        return !values.length || values.includes(dataset[name]);
      }),
    );
  }

  function chip(input) {
    const button = document.createElement("button");
    button.type = "button";
    button.className = "jsy-chip";
    button.textContent = label(input);
    button.setAttribute("aria-label", `Remove ${label(input)}`);
    button.addEventListener("click", () => {
      const place = Array.from(chips.children).indexOf(button);
      remove(input);
      // The next filter takes the place of the removed one.
      if (chips.hidden) count.focus();
      else chips.children[Math.min(place, chips.childElementCount - 2)].focus();
    });
    return button;
  }

  function render() {
    const chosen = answers();
    const shown = matches(chosen);
    const direction = order.value === "old" ? 1 : -1;
    const sorted = shown.toSorted((a, b) =>
      order.value === "title"
        ? a.querySelector("a").textContent.localeCompare(b.querySelector("a").textContent, "en")
        : direction * a.dataset.date.localeCompare(b.dataset.date),
    );
    for (const entry of entries) entry.hidden = !shown.includes(entry);
    find("[data-entries]").append(...sorted);

    // Each number says what this answer would leave together with the other questions.
    for (const input of inputs) {
      const others = chosen.filter(({ name }) => name !== input.name);
      const total = matches(input.value ? [...others, input] : others).length;
      input.closest("label").querySelector("small").textContent = total;
      input.disabled = !total && !input.checked;
    }
    for (const group of groups.children) {
      const own = chosen.filter((input) => group.contains(input));
      const answer = group.querySelector("[data-answer]");
      const single = own[0]?.type === "radio";
      answer.className = single ? "jsy-filter-bar__value" : "jsy-count jsy-count--new";
      answer.textContent = single ? label(own[0]) : own.length;
      answer.hidden = !own.length;
    }
    for (const old of chips.querySelectorAll(".jsy-chip")) old.remove();
    chips.prepend(...chosen.map(chip));
    chips.hidden = !chosen.length;
    const active = find("[data-active]");
    active.textContent = chosen.length;
    active.hidden = !chosen.length;

    count.textContent = words(shown.length);
    find("[data-show]").textContent = shown.length
      ? `Show ${words(shown.length)}`
      : "Show the empty list";
    none.hidden = shown.length > 0;
    if (shown.length) return;
    // Offer the one filter whose removal brings back the most.
    const [best] = chosen
      .map((input) => ({ input, total: matches(chosen.filter((one) => one !== input)).length }))
      .sort((a, b) => b.total - a.total);
    loosen.hidden = !best?.total;
    if (best) loosen.textContent = `Show ${best.total} without “${label(best.input)}”`;
    loosen.onclick = () => {
      remove(best.input);
      count.focus();
    };
  }

  // Only the own names change. Other parts of the address stay.
  function write() {
    const url = new URL(location.href);
    for (const name of [...names, "order"]) url.searchParams.delete(name);
    for (const { name, value } of answers()) url.searchParams.append(name, value);
    if (order.value) url.searchParams.set("order", order.value);
    history.replaceState(null, "", url);
  }
  function read() {
    const search = new URLSearchParams(location.search);
    for (const input of inputs)
      input.checked = input.value
        ? search.getAll(input.name).includes(input.value)
        : !search.get(input.name);
    order.value = search.get("order") ?? "";
    if (order.selectedIndex < 0) order.value = "";
  }

  function change() {
    render();
    write();
    form.querySelector("output").textContent = count.textContent;
  }
  function remove(input) {
    input.checked = false;
    if (input.type === "radio")
      inputs.find(({ name, value }) => name === input.name && !value).checked = true;
    change();
  }

  form.addEventListener("change", change);
  form.addEventListener("submit", (event) => {
    event.preventDefault();
    if (!drawer.open) return;
    drawer.close();
    count.focus();
  });
  for (const button of sample.querySelectorAll("[data-clear]"))
    button.addEventListener("click", () => {
      for (const input of inputs) input.checked = !input.value;
      change();
      if (!drawer.open) count.focus();
    });

  // The same questions move into the drawer and back. Their answers stay.
  opener.addEventListener("click", () => {
    drawer.querySelector(".jsy-dialog__body").append(groups);
    drawer.showModal();
  });
  drawer.addEventListener("close", () => opener.before(groups));
  drawer.querySelector("[data-close]").addEventListener("click", () => drawer.close());
  // A wider window has room for the questions themselves.
  new ResizeObserver(() => {
    if (drawer.open && !opener.checkVisibility()) drawer.close();
  }).observe(form);

  opener.hidden = false;
  find("[data-apply]").hidden = true;
  read();
  render();
});
