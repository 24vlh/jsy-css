// The menu uses a native disclosure even when this optional rail switch is absent.
for (const shell of document.querySelectorAll("#sample .jsy-shell")) {
  const button = shell.querySelector("[data-rail]");
  if (!button) continue;
  const sidebar = shell.querySelector(".jsy-shell__sidebar");
  const navigation = sidebar.querySelector(".jsy-navigation");
  function setRail(enabled) {
    navigation.classList.toggle("jsy-navigation--rail", enabled);
    if (enabled) sidebar.style.setProperty("--jsy-sidebar-size", "8em");
    else sidebar.style.removeProperty("--jsy-sidebar-size");
    button.setAttribute("aria-pressed", String(enabled));
  }
  button.addEventListener("click", () => {
    sidebar.open = true;
    setRail(button.getAttribute("aria-pressed") !== "true");
  });
  button.hidden = false;
  button.form?.addEventListener("reset", () => setRail(false));
}
