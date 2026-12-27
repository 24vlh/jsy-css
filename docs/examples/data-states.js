// The preview switches between the states by hand. It sends no requests.
(() => {
  const form = document.getElementById("report-states");
  const select = form.elements.state;
  const area = form.querySelector(".jsy-state");
  const status = form.querySelector("output");
  const words = {
    loading: "Loading readings",
    refreshing: "Refreshing readings",
    ready: "Three readings loaded",
  };
  function render() {
    const state = select.value;
    area.dataset.jsyState = state;
    area.setAttribute("aria-busy", String(state === "loading" || state === "refreshing"));
    // Say a message that appears. The area itself is no live region, so a table is never read out.
    const message = [...area.querySelectorAll("h4, .jsy-notice__title")].find((element) =>
      element.checkVisibility(),
    );
    status.textContent = words[state] ?? message.textContent;
  }
  select.addEventListener("change", render);
  for (const button of area.querySelectorAll("button")) {
    button.addEventListener("click", () => {
      select.value = "loading";
      render();
      // The pressed button is gone, so the area takes the focus until the answer arrives.
      area.tabIndex = -1;
      area.focus({ preventScroll: true });
      setTimeout(() => {
        select.value = "ready";
        render();
      }, 900);
    });
  }
  select.closest("label").hidden = false;
})();
