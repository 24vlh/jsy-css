// A change that takes a moment. The delay stands in for a device or a server.
for (const input of document.querySelectorAll("[data-slow]")) {
  const label = input.closest("label");
  const status = label.closest("[data-slow-group]").querySelector("output");
  const error = label.querySelector(".jsy-field__error");
  const name = label.querySelector("[data-name]").textContent;
  // While the change is on its way, another press waits. The switch keeps the focus.
  input.addEventListener("click", (event) => {
    if (input.getAttribute("aria-busy") === "true") event.preventDefault();
  });
  input.addEventListener("change", () => {
    const wanted = input.checked;
    input.setAttribute("aria-busy", "true");
    if (error) error.textContent = "";
    status.textContent = `${name}: changing`;
    setTimeout(() => {
      input.removeAttribute("aria-busy");
      const failed = input.dataset.slow === "fails";
      if (failed) {
        // Show what is true, then say why.
        input.checked = !wanted;
        error.textContent = "The camera did not answer. Check its power and try again.";
      }
      status.textContent = failed
        ? `${name} is still ${wanted ? "off" : "on"}. ${error.textContent}`
        : `${name} is ${wanted ? "on" : "off"}`;
    }, 1400);
  });
}
