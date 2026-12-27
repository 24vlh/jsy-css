// The choice belongs to the page. An application sends it to its server and keeps it there.
for (const button of document.querySelectorAll("[data-follow]")) {
  button.hidden = false;
  button.addEventListener("click", () => {
    const on = button.getAttribute("aria-pressed") !== "true";
    button.setAttribute("aria-pressed", String(on));
    button.querySelector("[data-on]").hidden = !on;
    button.querySelector("[data-off]").hidden = on;
  });
}
