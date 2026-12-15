// The preview switches between local fixtures. It sends no requests.
(() => {
  const form = document.getElementById("report-states");
  const select = form.querySelector("select");
  const region = form.querySelector("#report-content");
  const messages = region.querySelectorAll("[data-state]");
  function render() {
    const state = select.value;
    region.setAttribute("aria-busy", String(state === "loading"));
    region.querySelector(".jsy-table-scroll").hidden = state !== "ready" && state !== "unavailable";
    region.querySelector("#missing").hidden = state !== "unavailable";
    region.querySelector("#height").hidden = state === "unavailable";
    for (const message of messages) message.hidden = message.dataset.state !== state;
    const message = region.querySelector("[data-state]:not([hidden])");
    form.querySelector("output").textContent = message
      ? (message.querySelector("strong") ?? message).textContent.trim()
      : "Three readings loaded";
  }
  select.addEventListener("change", render);
  form.addEventListener("reset", () => requestAnimationFrame(render));
  for (const button of region.querySelectorAll("button")) {
    button.addEventListener("click", () => {
      select.value = "ready";
      select.focus();
      render();
    });
    button.hidden = false;
  }
  select.closest("label").hidden = false;
  region.querySelector("#message-examples").hidden = true;
  render();
})();
