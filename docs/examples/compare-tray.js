// A press on Compare puts a station into the tray and a second press takes it out again.
document.querySelectorAll("[data-compare]").forEach((region) => {
  const tray = region.querySelector(".jsy-selection__bar");
  const items = tray.querySelector("ul");
  const status = region.querySelector("output");
  const compare = tray.querySelector("[data-open]");
  const buttons = Array.from(region.querySelectorAll("[data-name]"));
  const limit = 3;
  let chosen = [];

  function render(message) {
    const places = chosen.map((button) => {
      const place = document.createElement("li");
      const chip = document.createElement("button");
      chip.type = "button";
      chip.className = "jsy-chip";
      chip.textContent = button.dataset.name;
      chip.setAttribute("aria-label", `Remove ${button.dataset.name}`);
      chip.addEventListener("click", () => {
        toggle(button);
        button.focus();
      });
      place.append(chip);
      return place;
    });
    if (chosen.length < limit) {
      const place = document.createElement("li");
      place.className = "jsy-selection__slot";
      place.textContent = chosen.length > 1 ? "Room for one more" : "Choose one more";
      places.push(place);
    }
    items.replaceChildren(...places);
    compare.disabled = chosen.length < 2;
    compare.textContent = chosen.length < 2 ? "Compare" : `Compare ${chosen.length}`;
    tray.hidden = !chosen.length;
    for (const button of buttons) {
      const on = chosen.includes(button);
      button.setAttribute("aria-pressed", String(on));
      button.disabled = !on && chosen.length === limit;
    }
    status.textContent = message;
  }
  function toggle(button) {
    const { name } = button.dataset;
    const on = !chosen.includes(button);
    chosen = on ? [...chosen, button] : chosen.filter((one) => one !== button);
    render(`${name} ${on ? "added" : "removed"}. ${chosen.length} of ${limit} places in use.`);
  }
  for (const button of buttons) {
    button.addEventListener("click", () => toggle(button));
    button.hidden = false;
  }
  compare.addEventListener("click", () => {
    status.textContent = `Comparing ${chosen.map(({ dataset }) => dataset.name).join(" and ")}.`;
  });
});
