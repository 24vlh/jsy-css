// The reading key stays available while the rest of the page remains interactive.
(() => {
  const button = document.getElementById("key-button");
  const key = document.getElementById("reading-key");
  const preview = document.getElementById("report-preview");
  button.addEventListener("click", () => {
    if (key.open) key.querySelector("button").focus();
    else key.show();
  });
  button.hidden = false;
  key.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && !event.defaultPrevented) {
      event.preventDefault();
      key.close();
    }
  });
  const trigger = document.querySelector('[commandfor="report-preview"]');
  trigger.addEventListener("click", () => {
    if (key.open) key.close();
    if (!("commandForElement" in trigger)) preview.showModal();
  });
})();
