(() => {
  const order = document.querySelector("[data-order]");
  const departure = document.querySelector("[data-date-time]");
  const preview = document.querySelector("[data-preview]");
  const region = document.querySelector(".jsy-toast-region");
  // The full departure appears once in the round summary.
  departure.querySelector("output").hidden = true;

  function invalidate() {
    preview.hidden = true;
    region.dispatchEvent(new Event("clear"));
  }
  order.addEventListener("reordered", invalidate);
  order.addEventListener("reset", invalidate);
  departure.addEventListener("input", invalidate);
  departure.addEventListener("reset", invalidate);
  departure.addEventListener("submit", invalidate, { capture: true });
  departure.addEventListener("checked", ({ detail }) => {
    const stops = Array.from(order.querySelectorAll("li strong"), (station) => {
      const item = document.createElement("li");
      item.textContent = station.textContent;
      return item;
    });
    preview.querySelector("strong").textContent = detail.summary;
    preview.querySelector("ol").replaceChildren(...stops);
    preview.hidden = false;
    region.querySelector("p").textContent =
      `${stops.length} visits, starting at ${stops[0].textContent}.`;
    region.dispatchEvent(new CustomEvent("notify", { detail: "ready" }));
  });
})();
